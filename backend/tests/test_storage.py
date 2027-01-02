"""Uploads in a private S3 bucket, against a local copy of the S3 interface (moto). Never a real bucket."""
import contextlib
import logging
from io import StringIO
from pathlib import Path
from unittest import mock, skipUnless

from django.conf import settings
from django.core.management import call_command
from django.test import SimpleTestCase, override_settings
from django.urls import reverse

from content import media
from content import models as m
from content.storage import LocalFiles, S3Files, StorageUnavailable, private_files, public_files

from .helpers import ALT, SiteTestCase, image_bytes, make_project, upload

try:
    import boto3
    from moto.server import ThreadedMotoServer
except ImportError:  # requirements-dev.txt is optional.
    ThreadedMotoServer = None


class BucketTestCase(SiteTestCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        logging.getLogger("werkzeug").setLevel(logging.ERROR)
        cls.server = ThreadedMotoServer(ip_address="127.0.0.1", port=0, verbose=False)
        cls.server.start()
        cls.addClassCleanup(cls.server.stop)
        host, port = cls.server.get_host_and_port()
        cls.config = {"endpoint": f"http://{host}:{port}", "region": "us-east-2", "bucket": "portfolio-media",
                      "access_key": "test", "secret_key": "test"}
        cls.raw = boto3.client("s3", endpoint_url=cls.config["endpoint"], region_name="us-east-2",
                               aws_access_key_id="test", aws_secret_access_key="test")

    def setUp(self):
        super().setUp()
        with contextlib.suppress(self.raw.exceptions.BucketAlreadyOwnedByYou):
            self.raw.create_bucket(Bucket="portfolio-media", CreateBucketConfiguration={"LocationConstraint": "us-east-2"})
        for key in self.keys():
            self.raw.delete_object(Bucket="portfolio-media", Key=key)
        overrides = override_settings(MEDIA_S3=self.config)
        overrides.enable()
        self.addCleanup(overrides.disable)

    def keys(self, prefix=""):
        return [item["Key"] for item in self.raw.list_objects_v2(Bucket="portfolio-media", Prefix=prefix).get("Contents", [])]

    def source(self):
        return self.get("projects")[0]["images"][0]["src"].removeprefix(settings.PUBLIC_BASE_URL)

    def body(self, path, status=200):
        response = self.client.get(path)
        self.assertEqual(response.status_code, status)
        data = b"".join(response.streaming_content) if response.streaming else response.content
        response.close()
        return data

    def assert_nothing_on_disk(self):
        for root in (settings.PRIVATE_MEDIA_ROOT, settings.MEDIA_ROOT):
            self.assertEqual([item for item in Path(root).rglob("*") if item.is_file()], [], "a file was written to the disk")


@skipUnless(ThreadedMotoServer, "needs requirements-dev.txt")
class BucketTests(BucketTestCase):
    def add(self, **fields):
        return m.ProjectImage.objects.create(project=make_project(), image=upload(), alt=ALT, **{"published": True, **fields})

    def test_upload_publish_revoke_and_delete(self):
        image = self.add(published=False)
        folder = f"originals/images/{image.folder}/"
        self.assertEqual(self.keys(), [f"{folder}{name}" for name in ("1200.webp", "480.webp", "960.webp", "original.png")])
        head = self.raw.head_object(Bucket="portfolio-media", Key=f"{folder}1200.webp")
        self.assertEqual(head["ContentType"], "image/webp")
        self.assertEqual(image.file_size, len(image_bytes()))

        image.published = True
        image.save()
        path = self.source()
        self.assertEqual(self.body(path), self.raw.get_object(Bucket="portfolio-media", Key=f"{folder}1200.webp")["Body"].read())
        self.assertEqual(len(self.keys("approved/")), 3)
        self.assertNotIn("original", "".join(self.keys("approved/")))
        for secret in (image.folder, "originals", "portfolio-media", self.config["endpoint"], "X-Amz"):
            self.assertNotIn(secret, str(self.get("projects")))
        for name in ("original.png", "999.webp", "..%2F..%2Foriginals"):
            self.body(path.rsplit("/", 1)[0] + "/" + name, 404)

        image = m.ProjectImage.objects.get()  # Like a new request: with the token that publishing has set.
        image.published = False
        image.save()
        self.body(path, 404)
        self.assertEqual(self.keys("approved/"), [])
        image.delete()
        self.assertEqual(self.keys(), [])
        self.assert_nothing_on_disk()

    def test_replacing_removes_the_old_files(self):
        image = self.add()
        old, folder = self.source(), image.folder
        image = m.ProjectImage.objects.get()
        image.image = upload(data=image_bytes((700, 700)))
        image.save()
        self.body(old, 404)
        self.assertEqual(self.keys(f"originals/images/{folder}/"), [])
        self.assertTrue(self.source().endswith("/700.webp"))
        self.body(self.source())
        self.assert_nothing_on_disk()

    def test_files_are_still_there_for_a_new_process(self):
        from content.storage import _client

        self.add()
        _client.cache_clear()
        self.body(self.source())

    def test_missing_object_is_not_found_and_can_be_repaired(self):
        image = self.add()
        path = self.source()
        for key in self.keys("approved/"):
            self.raw.delete_object(Bucket="portfolio-media", Key=key)
        self.body(path, 404)
        call_command("sync_media", stdout=StringIO())
        self.assertNotEqual(self.source(), path)
        self.body(self.source())
        self.raw.delete_object(Bucket="portfolio-media", Key=f"originals/{image.image.name}")
        self.assertEqual(m.ProjectImage.objects.get().file_size, 0)

    def test_failed_upload_saves_nothing(self):
        with mock.patch.object(S3Files, "write", side_effect=StorageUnavailable("down")), self.assertRaises(StorageUnavailable):
            self.add()
        self.assertEqual((m.ProjectImage.objects.count(), self.keys()), (0, []))
        self.assert_nothing_on_disk()

    def test_failed_approval_leaves_no_half_copy_and_is_retried(self):
        image, write, calls = self.add(published=False), S3Files.write, []

        def fail_late(files, name, data):
            calls.append(name)
            if len(calls) == 2:
                raise StorageUnavailable("down")
            write(files, name, data)

        image.published = True
        with mock.patch.object(S3Files, "write", fail_late), self.assertLogs("content.media", "ERROR"):
            image.save()
        self.assertEqual(self.keys("approved/"), [])
        self.assertEqual(self.get("projects")[0].get("images") or [], [])
        media.sync_public_files()
        self.body(self.source())

    def test_revoked_at_once_even_when_deleting_fails(self):
        image = self.add()
        path = self.source()
        image.refresh_from_db()
        image.published = False
        with mock.patch.object(S3Files, "remove", side_effect=StorageUnavailable("down")), self.assertLogs("content.media", "WARNING"):
            image.save()
        self.assertTrue(self.keys("approved/"))
        self.body(path, 404)
        with mock.patch("content.storage.time.time", return_value=4e9):  # Much later.
            media.sync_public_files()
        self.assertEqual(self.keys("approved/"), [])

    def test_outage_is_a_503_and_never_a_local_file(self):
        self.add()
        path = self.source()
        down = {**self.config, "endpoint": "http://127.0.0.1:9", "access_key": "other"}
        with override_settings(MEDIA_S3=down), self.assertLogs("config.health", "ERROR") as log:
            text = self.body(path, 503).decode()
        for secret in ("127.0.0.1", "portfolio-media", "approved/"):
            self.assertNotIn(secret, text + "".join(log.output))
        with override_settings(MEDIA_S3={**self.config, "bucket": "not-there"}), self.assertLogs("config.health", "ERROR"):
            self.body(path, 503)  # A wrong bucket is not “file not found”.
        self.assert_nothing_on_disk()

    def test_private_previews_need_two_factor_sign_in(self):
        image = self.add(published=False)
        address = reverse("admin:private-image", args=["projectimage", image.pk])
        self.assertEqual(self.client.get(address).status_code, 302)
        self.staff()
        self.assertTrue(self.body(address).startswith(b"RIFF"))
        self.assertIn("no-store", self.client.get(address)["Cache-Control"])

    def test_pdf_stays_private_until_approved(self):
        from .test_files import pdf_bytes

        resume = m.Resume(key="engineering", title="T", description="D", published=True, order=1,
                          pdf=upload("cv.pdf", pdf_bytes(), "application/pdf"))
        resume.save()
        self.assertEqual((self.get("resumes")[0]["pdf"], self.keys("approved/")), ("", []))
        resume = m.Resume.objects.get()
        resume.pdf_approved = True
        resume.full_clean()
        resume.save()
        public = self.body(self.get("resumes")[0]["pdf"].removeprefix(settings.PUBLIC_BASE_URL))
        self.assertTrue(public.startswith(b"%PDF-"))
        self.assertNotIn(b"Private Person", public)
        resume = m.Resume.objects.get()
        resume.published = False
        resume.save()
        self.assertEqual(self.keys("approved/"), [])

    def test_lists_of_more_than_one_page(self):
        files, original = public_files(), S3Files._call
        for number in range(5):
            files.write(f"{number}/a.webp", b"x")
        with mock.patch.object(S3Files, "_call", lambda self, name, **p: original(self, name, **p, **({"MaxKeys": 2} if "list" in name else {}))):
            self.assertEqual(len(files.objects()), 5)


class PlaceTests(SimpleTestCase):
    def test_local_work_uses_folders(self):
        self.assertIsNone(settings.MEDIA_S3)
        self.assertIsInstance(private_files(), LocalFiles)

    def test_names_cannot_leave_the_prefix(self):
        files = S3Files("approved/", {"endpoint": "http://127.0.0.1:9", "region": "r", "bucket": "b", "access_key": "k", "secret_key": "s"})
        for name in ("", "../originals/x", "/x", "a//b", "a/./b", "..\\originals"):
            with self.assertRaises(ValueError, msg=name):
                files.read(name)
        files.remove("")  # Must not list or delete everything.
