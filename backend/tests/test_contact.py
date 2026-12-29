import json
from datetime import timedelta
from io import StringIO
from unittest.mock import patch

from django.core import mail
from django.core.management import CommandError, call_command
from django.test import override_settings
from django.utils import timezone

from inbox.models import ContactMessage

from .helpers import SiteTestCase

VALID = {
    "name": "Ada Example", "email": "ada@example.com", "inquiryType": "freelance", "subject": "Site and app",
    "message": "I would like to talk about a project.",
}


class ContactTests(SiteTestCase):
    def send(self, **changes):
        return self.client.post("/api/v1/contact/", {**VALID, **changes}, content_type="application/json")

    def test_stores_and_answers_201(self):
        response = self.send(name="  Ada   Example ")
        self.assertEqual((response.status_code, response.json()), (201, {"status": "received"}))
        message = ContactMessage.objects.get()
        self.assertEqual((message.name, message.status, message.inquiry_type), ("Ada Example", "new", "freelance"))

    def test_limits(self):
        for changes in ({"name": "A"}, {"name": "x" * 101}, {"email": "nope"}, {"inquiryType": "sales"}, {"subject": "Hi"},
                        {"subject": "x" * 151}, {"message": " short " * 2}, {"message": "x" * 3001}, {"name": None}):
            with override_settings(CONTACT_RATE="100/min"):
                response = self.send(**changes)
            self.assertEqual((response.status_code, list(response.json())), (400, list(changes)), changes)
        self.assertFalse(ContactMessage.objects.exists())

    def test_longest_allowed_amharic_message_fits(self):
        self.assertEqual(self.send(message="ሀ" * 3000).status_code, 201)

    def test_rejects_large_bodies_other_formats_and_spam(self):
        self.assertEqual(self.send(message="x" * 40_000).status_code, 413)
        self.assertEqual(self.client.post("/api/v1/contact/", VALID).status_code, 415)
        self.assertEqual(self.client.post("/api/v1/contact/", "{", content_type="application/json").status_code, 400)
        self.assertEqual(self.send(website="https://spam.example").status_code, 400)
        self.assertFalse(ContactMessage.objects.exists())
        self.assertEqual(self.send(message="https://a.example " * 6).status_code, 201)
        self.assertTrue(ContactMessage.objects.get().suspicious)

    def test_double_submit_is_stored_once(self):
        self.assertEqual([self.send().status_code, self.send().status_code], [201, 201])
        self.assertEqual(ContactMessage.objects.count(), 1)
        self.send(message="A different message about the project.")
        self.assertEqual(ContactMessage.objects.count(), 2)

    def test_simultaneous_double_submit(self):
        self.send()
        with patch("inbox.views.ContactMessage.objects.filter") as filtered:
            filtered.return_value.exists.side_effect = [False, True]  # The first check came too early.
            self.assertEqual(self.send().status_code, 201)
        self.assertEqual(ContactMessage.objects.count(), 1)

    @override_settings(CONTACT_RATE="2/hour")
    def test_rate_limit_ignores_a_forged_address(self):
        codes = [
            self.client.post("/api/v1/contact/", VALID, content_type="application/json",
                             headers={"x-forwarded-for": f"10.0.0.{number}"}).status_code
            for number in range(3)
        ]
        self.assertEqual(codes, [201, 201, 429])

    def test_nothing_can_be_read_or_changed(self):
        self.send()
        for method in ("get", "put", "patch", "delete"):
            for path in ("/api/v1/contact/", "/api/v1/contact/1/"):
                response = getattr(self.client, method)(path)
                self.assertIn(response.status_code, (404, 405))
                self.assertNotIn(b"Ada", response.content)

    @override_settings(CONTACT_NOTIFY_EMAIL="owner@example.com")
    def test_notification_has_no_message_content(self):
        self.send()
        self.assertEqual(len(mail.outbox), 1)
        self.assertNotIn("Ada", mail.outbox[0].body + mail.outbox[0].subject)

    @override_settings(CONTACT_NOTIFY_EMAIL="owner@example.com")
    def test_email_failure_keeps_the_message_and_logs_no_content(self):
        with patch("inbox.views.send_mail", side_effect=OSError("ada@example.com refused")), self.assertLogs("inbox") as logs:
            self.assertEqual(self.send().status_code, 201)
        self.assertEqual(ContactMessage.objects.count(), 1)
        self.assertNotIn("ada", json.dumps(logs.output).lower())

    def test_database_failure_is_not_reported_as_received(self):
        self.client.raise_request_exception = False
        with patch("inbox.views.ContactMessage.objects.create", side_effect=OSError), self.assertLogs("django.request"):
            self.assertEqual(self.send().status_code, 500)

    def test_clean_up(self):
        self.send()
        ContactMessage.objects.update(received_at=timezone.now() - timedelta(days=91))
        self.send(message="A recent message that must stay.")
        for options, left in (({}, 2), ({"dry_run": True}, 2), ({"delete": True}, 1)):
            output = StringIO()
            call_command("purge_messages", days=90, stdout=output, **options)
            self.assertIn("1 message(s)", output.getvalue())
            self.assertEqual(ContactMessage.objects.count(), left)
        with self.assertRaises(CommandError):
            call_command("purge_messages", days=0, delete=True)
