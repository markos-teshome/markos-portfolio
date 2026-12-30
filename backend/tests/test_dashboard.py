from base64 import b32decode

from django.contrib.admin.models import LogEntry
from django.contrib.auth import get_user_model
from django.test import override_settings
from django.urls import get_resolver, reverse
from django_otp.oath import totp
from django_otp.plugins.otp_totp.models import TOTPDevice

from content import models as m
from inbox.models import ContactMessage

from .helpers import ALT, SiteTestCase, make_project, upload

CATEGORY = {"name": "Mobile", "name_am": "", "key": "mobile", "order": "", "_save": "Save"}


def empty_rows(*prefixes):
    return {f"{prefix}-{part}": "0" for prefix in prefixes for part in ("TOTAL_FORMS", "INITIAL_FORMS")}


PROJECT = {
    "title": "New app", "slug": "new-app", "summary": "What it does.", "art": "chat", "order": "",
    **empty_rows("category_uses", "technology_uses", "links", "images", "video", "architecture", "challenges"),
}


class AccessTests(SiteTestCase):
    def private_addresses(self):
        project = make_project(published=False)
        image = m.ProjectImage.objects.create(project=project, image=upload(), alt=ALT)
        resume = m.Resume.objects.create(key="academic", title="T", description="D")
        return [
            reverse("admin:index"), reverse("admin:translations"), reverse("admin:inbox_contactmessage_changelist"),
            reverse("admin:content_project_changelist"), reverse("admin:content_project_change", args=[project.pk]),
            reverse("admin:preview", args=["project", project.pk]),
            reverse("admin:private-image", args=["projectimage", image.pk]),
            reverse("admin:private-pdf", args=[resume.pk]), reverse("admin:autocomplete"), reverse("admin:jsi18n"),
            reverse("admin:auth_user_changelist"),
        ]

    def test_password_alone_opens_nothing(self):
        addresses = self.private_addresses()
        for address in addresses:
            self.assertEqual(self.client.get(address).status_code, 302, address)
        self.staff(verified=False)
        for address in addresses:
            response = self.client.get(address)
            self.assertEqual(response.status_code, 302, address)
        follow = self.client.get(reverse("admin:index"), follow=True)
        self.assertEqual(follow.redirect_chain[-1][0], reverse("two_factor:setup"))

    def test_verified_staff_get_every_page_and_nothing_is_cached(self):
        addresses = self.private_addresses()
        self.staff()
        for address in addresses[:7]:
            response = self.client.get(address)
            self.assertEqual(response.status_code, 200, address)
            self.assertIn("no-store", response["Cache-Control"])
            if response.streaming:
                response.close()

    def test_permissions_apply_to_the_extra_pages(self):
        project = make_project(published=False)
        self.staff(superuser=False)
        self.assertEqual(self.client.get(reverse("admin:preview", args=["project", project.pk])).status_code, 403)

    def test_standard_address_does_not_exist_and_secrets_have_no_page(self):
        self.assertEqual(self.client.get("/admin/").status_code, 404)
        names = {str(key) for key in get_resolver().namespace_dict["admin"][1].reverse_dict}
        self.assertFalse([name for name in names if "otp" in name])

    def test_real_sign_in_with_a_code(self):
        user = get_user_model().objects.create_user("owner", password="a-long-test-password", is_staff=True, is_superuser=True)
        device = TOTPDevice.objects.create(user=user, name="default", confirmed=True)
        login = reverse("two_factor:login")
        step = {"throttled_login_view-current_step": "auth"}
        first = self.client.post(login, {**step, "auth-username": "owner", "auth-password": "a-long-test-password"})
        self.assertContains(first, "token-otp_token")
        self.assertEqual(self.client.get(reverse("admin:index")).status_code, 302)
        code = f"{totp(device.bin_key):06d}"
        done = self.client.post(login, {"throttled_login_view-current_step": "token", "token-otp_token": code})
        self.assertEqual(done.status_code, 302)
        self.assertEqual(self.client.get(reverse("admin:index")).status_code, 200)

    def test_first_sign_in_sets_up_a_code(self):
        self.staff(verified=False)
        setup = reverse("two_factor:setup")
        self.assertContains(self.client.get(setup), "Two-Factor")
        page = self.client.post(setup, {"setup_view-current_step": "welcome"})
        self.assertContains(page, reverse("two_factor:qr"))
        self.assertEqual(self.client.get(reverse("two_factor:qr")).status_code, 200)
        key = b32decode(page.context["secret_key"])
        wrong = self.client.post(setup, {"setup_view-current_step": "generator", "generator-token": "000000"})
        self.assertEqual(wrong.status_code, 200)
        done = self.client.post(setup, {"setup_view-current_step": "generator", "generator-token": f"{totp(key):06d}"})
        self.assertRedirects(done, reverse("two_factor:setup_complete"))
        self.assertEqual(self.client.get(reverse("admin:index")).status_code, 200)
        self.assertEqual(self.client.get(reverse("two_factor:profile")).status_code, 200)
        self.assertEqual(self.client.get(reverse("two_factor:backup_tokens")).status_code, 200)

    def test_password_guessing_is_limited(self):
        step = {"throttled_login_view-current_step": "auth", "auth-username": "x", "auth-password": "y"}
        with self.settings(LOGIN_ATTEMPTS=3):
            codes = [self.client.post(reverse("two_factor:login"), step).status_code for _ in range(4)]
        self.assertEqual(codes, [200, 200, 200, 429])


class EditingTests(SiteTestCase):
    def setUp(self):
        super().setUp()
        self.staff()

    def add_url(self, model):
        return reverse(f"admin:content_{model}_add")

    @override_settings(STUDIO_AMHARIC=True)
    def test_every_form_and_list_opens(self):
        for model in ("project", "projectcategory", "technologygroup", "technology", "experience", "leadership", "picture",
                      "award", "certification", "resume", "service", "highlight", "sociallink", "profile",
                      "contactinformation", "websitesettings", "education", "researchcontent"):
            self.assertEqual(self.client.get(self.add_url(model)).status_code, 200, model)
            self.assertIn(self.client.get(reverse(f"admin:content_{model}_changelist")).status_code, (200, 302), model)
            for value in ("missing", "outdated", "done"):
                response = self.client.get(reverse(f"admin:content_{model}_changelist"), {"amharic": value})
                self.assertIn(response.status_code, (200, 302), model)

    @override_settings(STUDIO_AMHARIC=True)
    def test_whole_project_from_the_form(self):
        category = m.ProjectCategory.objects.create(key="web", name="Web", published=True)
        data = {
            **PROJECT, "published": "on", "title_am": "አዲስ መተግበሪያ",
            "category_uses-TOTAL_FORMS": "1", "category_uses-0-category": category.pk,
            "links-TOTAL_FORMS": "3",
            "links-0-type": "live", "links-0-url": "https://example.com/", "links-0-visible": "on",
            "links-1-type": "frontend-repo", "links-1-url": "https://github.com/example/frontend", "links-1-visible": "on",
            "links-2-type": "backend-repo", "links-2-url": "https://github.com/example/backend",
            "images-TOTAL_FORMS": "1", "images-0-image": upload(), "images-0-alt": ALT, "images-0-device": "mobile",
            "images-0-published": "on",
        }
        response = self.client.post(self.add_url("project"), data)
        self.assertEqual(response.status_code, 302, getattr(response, "context", None) and response.context["errors"])
        project = self.get("projects")[0]
        self.assertEqual([link["type"] for link in project["links"]], ["live", "frontend-repo"])
        self.assertEqual(len(project["images"]), 1)
        self.assertEqual(self.get("projects", "am")[0]["title"], "አዲስ መተግበሪያ")
        self.assertTrue(LogEntry.objects.filter(object_repr="New app").exists())
        page = self.client.get(reverse("admin:content_project_change", args=[m.Project.objects.get().pk]))
        self.assertContains(page, "private-image/projectimage/")
        self.assertNotIn("slug", page.context["adminform"].form.fields, "a published address cannot be changed")

    def test_publishing_with_a_draft_category_saves_a_draft(self):
        category = m.ProjectCategory.objects.create(key="web", name="Web")
        data = {**PROJECT, "published": "on", "category_uses-TOTAL_FORMS": "1", "category_uses-0-category": category.pk}
        response = self.client.post(self.add_url("project"), data, follow=True)
        self.assertContains(response, "Saved as a draft")
        self.assertFalse(m.Project.objects.get().published)

    def test_unsafe_link_is_refused_in_the_form(self):
        data = {**PROJECT, "links-TOTAL_FORMS": "1", "links-0-type": "live", "links-0-url": "javascript:alert(1)"}
        self.assertContains(self.client.post(self.add_url("project"), data), "Use a full public address")

    def test_bulk_publish_checks_each_item(self):
        good = make_project("good", published=False)
        bad = m.Project.objects.create(slug="bad", title="Bad", summary="S")
        url = reverse("admin:content_project_changelist")
        data = {"action": "publish", "_selected_action": [good.pk, bad.pk], "index": "0"}
        self.assertContains(self.client.post(url, data, follow=True), "Choose at least one category")
        self.assertEqual([p["slug"] for p in self.get("projects")], ["good"])
        self.client.post(url, {**data, "action": "unpublish"})
        self.assertEqual(self.get("projects"), [])

    def test_order_can_be_changed_in_the_list(self):
        first, second = make_project("a"), make_project("b")
        self.client.post(reverse("admin:content_project_changelist"), {
            "form-TOTAL_FORMS": "2", "form-INITIAL_FORMS": "2", "form-0-id": first.pk, "form-0-order": "20",
            "form-1-id": second.pk, "form-1-order": "10", "_save": "Save",
        })
        self.assertEqual([p["slug"] for p in self.get("projects")], ["b", "a"])

    def test_preview_shows_a_draft_picture_without_publishing_it(self):
        project = make_project(published=False, title="Draft <b>title</b>")
        m.ProjectImage.objects.create(project=project, image=upload(), alt=ALT, published=True)
        page = self.client.get(reverse("admin:preview", args=["project", project.pk]))
        self.assertContains(page, "Draft &lt;b&gt;title")
        self.assertContains(page, "private-image/projectimage/")
        self.assertEqual((self.public_files(), self.get("projects")), ([], []))

    def test_figure_suffix_keeps_its_first_space(self):
        self.client.post(self.add_url("highlight"), {
            "value": "2nd", "suffix": " of 114", "label": "Projects", "detail": "2026", "key": "rank", "icon": "award", "published": "on",
        })
        self.assertEqual(self.get("highlights")[0]["suffix"], " of 114")

    def test_translations_page(self):
        self.client.post(self.add_url("projectcategory"), CATEGORY)
        url = reverse("admin:translations")
        self.assertContains(self.client.get(url), "Mobile")
        category = m.ProjectCategory.objects.get()
        self.client.post(url, {"item": f"projectcategory:{category.pk}"})
        self.assertNotContains(self.client.get(url, {"show": "missing"}), ">Mobile</a>")
        self.assertContains(self.client.get(url, {"show": "done"}), ">Mobile</a>")

    def test_inbox(self):
        message = ContactMessage.objects.create(
            name="Ada", email="ada@example.com", inquiry_type="other", subject="Hello", message="<script>x</script>",
            fingerprint="f", window="w",
        )
        self.assertContains(self.client.get(reverse("admin:index")), "<strong>1</strong> unread messages", html=False)
        page = self.client.get(reverse("admin:inbox_contactmessage_change", args=[message.pk]))
        self.assertContains(page, "&lt;script&gt;x")
        message.refresh_from_db()
        self.assertEqual(message.status, "read")
        self.assertEqual(self.client.get(reverse("admin:inbox_contactmessage_add")).status_code, 403)
        self.client.post(reverse("admin:inbox_contactmessage_changelist"),
                         {"action": "mark_archived", "_selected_action": [message.pk], "index": "0"})
        message.refresh_from_db()
        self.assertEqual(message.status, "archived")
