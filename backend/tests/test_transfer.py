"""
scripts/prepare_neon.py from beginning to end, as a separate program, with a disposable PostgreSQL
server and a local copy of the S3 interface. Skipped without TEST_POSTGRES_URL. Never a real service.
"""
import hashlib
import os
import re
import subprocess
import sys
import tempfile
import threading
import uuid
import zipfile
from pathlib import Path
from unittest import skipUnless

from django.apps import apps
from django.conf import settings
from django.test import SimpleTestCase

sys.path.insert(0, str(settings.BACKEND_DIR / "scripts"))
import prepare_neon  # noqa: E402

SERVER = os.environ.get("TEST_POSTGRES_URL", "")
SECRET = "nsk_live_this-must-never-be-shown"


class CoverageTests(SimpleTestCase):
    def test_every_kind_of_content_is_copied(self):
        copied = {prepare_neon.model(name)._meta.label for name in prepare_neon.CONTENT}
        existing = {model._meta.label for model in apps.get_app_config("content").get_models(include_auto_created=True)}
        self.assertEqual(copied, existing)

    def test_secrets_are_removed_from_messages(self):
        values = {"DATABASE_URL": "postgresql://u:pw@h/d", "AWS_SECRET_ACCESS_KEY": SECRET}
        text = prepare_neon.sanitize(f"bad postgresql://u:pw@h/d {SECRET} user=u password=pw", values)
        for secret in ("pw", SECRET, "user=u"):
            self.assertNotIn(secret, text)


class CheckValuesTests(SimpleTestCase):
    GOOD = {"DATABASE_URL": "postgresql://u:hidden-pw@ep-a-1.eu-central-1.aws.neon.tech/neondb?sslmode=require", "AWS_REGION": "eu-central-1",
            "AWS_ENDPOINT_URL_S3": "https://br-a.storage.eu-central-1.aws.neon.tech", "AWS_ACCESS_KEY_ID": "hidden-id",
            "AWS_SECRET_ACCESS_KEY": "hidden-key", "MEDIA_BUCKET": "portfolio-media"}

    def check(self, text, ok):
        with tempfile.TemporaryDirectory() as folder:
            file = Path(folder) / "values.env"
            file.write_text(text, encoding="utf-8")
            result = subprocess.run([sys.executable, "scripts/prepare_neon.py", "--check-values", "--values", str(file)], cwd=settings.BACKEND_DIR,
                                    capture_output=True, text=True, encoding="utf-8", timeout=120, env={**os.environ, "PYTHONIOENCODING": "utf-8"})
        output = result.stdout + result.stderr
        self.assertEqual(result.returncode == 0, ok, output)
        for secret in ("hidden-pw", "hidden-id", "hidden-key", "Traceback"):
            self.assertNotIn(secret, output)
        return output

    def test_complete_values_are_accepted_without_connecting(self):
        # None of these addresses exist, so this could not pass if the script tried to connect.
        self.assertIn("Nothing was contacted", self.check("\n".join(f"{k}={v}" for k, v in self.GOOD.items()), True))

    def test_typed_values_are_not_shown(self):
        from contextlib import redirect_stdout
        from io import StringIO
        from unittest import mock

        shown = StringIO()
        with redirect_stdout(shown), mock.patch("getpass.getpass", side_effect=["\x16", "", " hidden-key "]), mock.patch("builtins.input", return_value=""):
            self.assertEqual(prepare_neon.ask_value("AWS_SECRET_ACCESS_KEY", True), "hidden-key")
            self.assertEqual(prepare_neon.ask_value("AWS_REGION", False), "eu-central-1")
        self.assertIn("10 characters", shown.getvalue())
        self.assertNotIn("hidden-key", shown.getvalue())

    def test_mistakes_are_named(self):
        self.assertIn("DATABASE_URL still has", self.check((settings.BACKEND_DIR / "deploy/neon-values.env.example").read_text(encoding="utf-8"), False))
        address = self.GOOD["DATABASE_URL"]
        for changes, expected in (
            ({"DATABASE_URL": address.replace("ep-a-1.", "ep-a-1-pooler.")}, "DATABASE_URL_UNPOOLED"),
            ({"DATABASE_URL": address.replace(":hidden-pw", "")}, "no password"),
            ({"DATABASE_URL": address.replace("hidden-pw", "********")}, "stars"),
            ({"DATABASE_URL": f"psql '{address}'"}, "psql"),
            ({"AWS_REGION": "us-east-1"}, "eu-central-1"),
            ({"AWS_SECRET_ACCESS_KEY": ""}, "AWS_SECRET_ACCESS_KEY"),
        ):
            with self.subTest(expected=expected):
                self.assertIn(expected, self.check("\n".join(f"{k}={v}" for k, v in {**self.GOOD, **changes}.items()), False))


@skipUnless(SERVER, "needs TEST_POSTGRES_URL, a disposable server on this computer")
class TransferTests(SimpleTestCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        import boto3
        from moto.server import DomainDispatcherApplication, create_backend_app
        from werkzeug.serving import WSGIRequestHandler, make_server

        cls.private = True
        moto = DomainDispatcherApplication(create_backend_app)

        def app(environ, start_response):
            """Like a private bucket: nothing without a signature."""
            if cls.private and "HTTP_AUTHORIZATION" not in environ:
                start_response("403 Forbidden", [("Content-Type", "text/plain")])
                return [b"AccessDenied"]
            return moto(environ, start_response)

        class Quiet(WSGIRequestHandler):
            def log(self, *args):
                pass

        server = make_server("127.0.0.1", 0, app, threaded=True, request_handler=Quiet)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        cls.addClassCleanup(server.shutdown)
        cls.endpoint = f"http://127.0.0.1:{server.server_port}"
        cls.s3 = boto3.client("s3", endpoint_url=cls.endpoint, region_name="us-east-2", aws_access_key_id="key",
                              aws_secret_access_key=SECRET)
        folder = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        cls.addClassCleanup(folder.cleanup)
        cls.folder = Path(folder.name)
        cls.source = cls.folder / "var"
        cls.source.mkdir()
        subprocess.run([sys.executable, "tests/transfer_source.py"], cwd=settings.BACKEND_DIR, check=True, capture_output=True,
                       env={**{k: v for k, v in os.environ.items() if k != "TEST_POSTGRES_URL"}, "TEST_DATA_DIR": str(cls.source)}, timeout=180)

    def connect(self, name=None):
        import psycopg

        return psycopg.connect(re.sub(r"/[^/]*$", f"/{name or self.name}", SERVER), autocommit=True)

    def sql(self, statement):
        with self.connect() as connection:
            cursor = connection.execute(statement)
            return cursor.fetchall() if cursor.description else None

    def setUp(self):
        self.name = f"portfolio_{uuid.uuid4().hex[:10]}"
        with self.connect("postgres") as connection:
            connection.execute(f"CREATE DATABASE {self.name}")
        self.addCleanup(self.drop)
        self.bucket = self.name.replace("_", "-")
        self.s3.create_bucket(Bucket=self.bucket, CreateBucketConfiguration={"LocationConstraint": "us-east-2"})
        self.values = self.folder / f"{self.name}.env"
        self.values.write_text("\n".join((
            f"DATABASE_URL={re.sub(r'/[^/]*$', f'/{self.name}', SERVER)}", f"AWS_ENDPOINT_URL_S3={self.endpoint}", "AWS_REGION=us-east-2",
            "AWS_ACCESS_KEY_ID=key", f"AWS_SECRET_ACCESS_KEY={SECRET}", f"MEDIA_BUCKET={self.bucket}")))

    def drop(self):
        with self.connect("postgres") as connection:
            connection.execute(f"DROP DATABASE {self.name} WITH (FORCE)")

    def run_script(self, *arguments, answers="", ok=True, source=None):
        result = subprocess.run(
            [sys.executable, "scripts/prepare_neon.py", "--local-test", "--values", str(self.values), "--source", str(source or self.source), *arguments],
            cwd=settings.BACKEND_DIR, input=answers, capture_output=True, text=True, encoding="utf-8", timeout=180,
            env={**os.environ, "PYTHONIOENCODING": "utf-8"},
        )
        output = result.stdout + result.stderr
        self.assertEqual(result.returncode == 0, ok, output)
        for private in (SECRET, "tester@", "Private Visitor", "A private message", "Traceback"):
            self.assertNotIn(private, output)
        return output

    def apply(self, **options):
        return self.run_script("--apply", answers=f"COPY TO {self.name}\n", **options)

    def keys(self, prefix=""):
        return [item["Key"] for item in self.s3.list_objects_v2(Bucket=self.bucket, Prefix=prefix).get("Contents", [])]

    def fingerprint(self):
        return {str(item): hashlib.sha256(item.read_bytes()).hexdigest() for item in self.source.rglob("*") if item.is_file()}

    def test_from_dry_run_to_backup(self):
        self.sql("CREATE SCHEMA neon_auth")  # Neon can add this to a database created through Vercel.
        self.sql("CREATE TABLE neon_auth.users (id int)")
        before = self.fingerprint()
        output = self.run_script("--dry-run")
        self.assertRegex(output, r"Contact messages +1\b")
        self.assertRegex(output, r"User accounts +1\b")
        self.assertEqual(self.sql("SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'"), [(0,)])
        self.assertEqual(self.keys(), [])

        self.run_script("--apply", answers="yes\n", ok=False)
        self.assertEqual(self.keys(), [])

        self.assertIn("Everything is correct.", self.apply())
        self.assertEqual(self.fingerprint(), before, "the local site must not change")
        self.assertEqual(self.sql('SELECT title_am, published, "order" FROM content_project WHERE slug = \'public\''), [("ሰላም", True, 30)])
        self.assertEqual(self.sql("SELECT published FROM content_project WHERE slug = 'draft'"), [(False,)])
        self.assertEqual(self.sql("SELECT visible FROM content_projectlink"), [(False,)])
        self.assertEqual(self.sql("SELECT pdf_approved FROM content_resume"), [(True,)])
        self.assertEqual(self.sql("SELECT count(*) FROM content_technology_implied_by"), [(1,)])
        for table in ("auth_user", "otp_totp_totpdevice", "django_session", "inbox_contactmessage", "django_admin_log"):
            self.assertEqual(self.sql(f"SELECT count(*) FROM {table}"), [(0,)], table)
        self.assertEqual(len({key.split("/")[1] for key in self.keys("approved/")}), 3, "screenshot, portrait and PDF")

        # Running it again is safe, and repairs a last step that was interrupted.
        self.sql("UPDATE content_projectimage SET public_token = ''")
        self.assertIn("already there", self.apply())
        self.run_script("--verify")

        self.assertIn("Created", self.run_script(
            "--create-admin", answers=f"live-editor\na-very-long-password-9\na-very-long-password-9\nCREATE ON {self.name}\n"))
        self.assertEqual(self.sql("SELECT username, is_superuser, is_staff FROM auth_user"), [("live-editor", True, True)])
        self.assertIn("already an administrator", self.run_script("--create-admin", ok=False))

        # A new item gets a free number, and old messages can be counted and deleted.
        last = self.sql("SELECT max(id) FROM content_project")[0][0]
        self.assertGreater(self.sql("SELECT nextval(pg_get_serial_sequence('content_project', 'id'))")[0][0], last)
        self.sql("INSERT INTO inbox_contactmessage (name, email, inquiry_type, subject, message, status, suspicious, received_at, fingerprint, \"window\")"
                 " VALUES ('Private Visitor', 'v@example.com', 'other', 'S', 'A private message', 'new', false, now() - interval '400 days', 'f', 'w')")
        self.assertIn("Would delete 1", self.run_script("--manage", "purge_messages"))
        self.assertEqual(self.sql("SELECT count(*) FROM inbox_contactmessage"), [(1,)])

        folder = self.folder / f"backup-{self.name}"
        self.run_script("--backup", str(folder))
        restored = self.folder / f"restored-{self.name}"
        with zipfile.ZipFile(next(folder.glob("production-*.zip"))) as archive:
            archive.extractall(restored)
        result = subprocess.run(
            [sys.executable, "manage.py", "shell", "-v0", "-c",
             "from django.core.management import call_command as c; c('sync_media')\n"
             "from content.models import *; from inbox.models import *; from django.contrib.auth.models import User\n"
             "print(Project.objects.count(), ContactMessage.objects.count(), User.objects.count(), Resume.objects.get().public_token != '')"],
            cwd=settings.BACKEND_DIR, capture_output=True, text=True, timeout=120,
            env={**{k: v for k, v in os.environ.items() if k != "TEST_POSTGRES_URL"}, "DJANGO_SETTINGS_MODULE": "config.settings.test", "TEST_DATA_DIR": str(restored)})
        self.assertTrue(result.stdout.strip().endswith("2 1 0 True"), result.stdout + result.stderr)
        self.assertIn("'published': 3", result.stdout)

        self.run_script("--manage", "purge_messages", "--delete", answers=f"RUN ON {self.name}\n")
        self.assertEqual(self.sql("SELECT count(*) FROM inbox_contactmessage"), [(0,)])

        # Once the live site has been edited, it is never overwritten.
        self.sql("UPDATE content_project SET title = 'Edited live' WHERE slug = 'public'")
        self.assertIn("Project: 1 different", self.run_script("--verify", ok=False))
        self.assertIn("nothing was copied", self.apply(ok=False))
        self.assertEqual(self.sql("SELECT title FROM content_project WHERE slug = 'public'"), [("Edited live",)])

    def test_a_failure_in_the_middle_leaves_no_content_and_can_be_repeated(self):
        self.run_script("--manage", "migrate", answers=f"RUN ON {self.name}\n")
        self.sql("CREATE FUNCTION fail() RETURNS trigger AS $$ BEGIN RAISE 'stopped on purpose'; END $$ LANGUAGE plpgsql")
        self.sql("CREATE TRIGGER fail BEFORE INSERT ON content_researchinterest EXECUTE FUNCTION fail()")
        self.assertIn("stopped on purpose", self.apply(ok=False))
        self.assertEqual(self.sql("SELECT count(*) FROM content_project"), [(0,)])
        self.assertTrue(self.keys("originals/"))
        self.sql("DROP TRIGGER fail ON content_researchinterest")
        self.s3.delete_object(Bucket=self.bucket, Key=self.keys("originals/")[0])
        self.assertIn("1 to copy", self.apply())

    def test_refuses_what_is_not_empty_or_not_private(self):
        self.sql("CREATE TABLE somebody_else (id int)")
        self.assertIn("do not belong to the portfolio", self.run_script("--dry-run", ok=False))
        self.sql("DROP TABLE somebody_else")
        self.s3.put_object(Bucket=self.bucket, Key="originals/other.png", Body=b"x")
        self.assertIn("already has 1 other file", self.apply(ok=False))
        self.s3.delete_object(Bucket=self.bucket, Key="originals/other.png")
        type(self).private = False
        try:
            self.assertIn("read without a password", self.apply(ok=False))
        finally:
            type(self).private = True
        self.assertEqual(self.sql("SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'"), [(0,)])

    def test_reading_modes_cannot_write_and_wrong_places_are_refused(self):
        self.values.write_text(self.values.read_text().replace("127.0.0.1", "db.example.com", 1))
        self.assertIn("only works with servers on this computer", self.run_script("--dry-run", ok=False))
        inside = settings.BACKEND_DIR / "var" / "never-written.env"
        self.assertIn("outside the project", self.run_script("--values", str(inside), "--dry-run", ok=False))
