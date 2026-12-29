import tempfile
from io import BytesIO
from pathlib import Path

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TransactionTestCase, override_settings
from django_otp import DEVICE_ID_SESSION_KEY
from django_otp.plugins.otp_totp.models import TOTPDevice
from PIL import Image

from content import models as m

ALT = "Dashboard listing traffic citations"


def image_bytes(size=(1200, 800), kind="PNG", **options):
    output = BytesIO()
    Image.new("RGB", size, "teal").save(output, kind, **options)
    return output.getvalue()


def upload(name="shot.png", data=None, content_type="image/png"):
    return SimpleUploadedFile(name, image_bytes() if data is None else data, content_type)


def make_project(slug="demo", published=True, **fields):
    project = m.Project(slug=slug, title=fields.pop("title", f"Project {slug}"), summary="What it does.",
                        published=published, **fields)
    project.save()
    category, _ = m.ProjectCategory.objects.get_or_create(key="web", defaults={"name": "Web", "published": True})
    m.ProjectCategoryUse.objects.create(project=project, category=category)
    return project


class SiteTestCase(TransactionTestCase):
    """Real commits, because public files are updated after a commit, and an empty folder for files."""

    def setUp(self):
        from django.core.cache import cache

        cache.clear()
        folder = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        self.addCleanup(folder.cleanup)
        root = Path(folder.name)
        overrides = override_settings(PRIVATE_MEDIA_ROOT=root / "private", MEDIA_ROOT=root / "public")
        overrides.enable()
        self.addCleanup(overrides.disable)

    def get(self, section, lang="en", **options):
        response = self.client.get(f"/api/v1/{section}/?lang={lang}", **options)
        self.assertEqual(response.status_code, 200, response.content)
        return response.json()

    def staff(self, verified=True, superuser=True):
        user = get_user_model().objects.create_user(
            "editor", password="a-long-test-password", is_staff=True, is_superuser=superuser
        )
        self.client.force_login(user)
        if verified:
            device = TOTPDevice.objects.create(user=user, name="default", confirmed=True)
            session = self.client.session
            session[DEVICE_ID_SESSION_KEY] = device.persistent_id
            session.save()
        return user

    def public_files(self):
        root = Path(settings.MEDIA_ROOT)
        return [path for path in root.rglob("*") if path.is_file()] if root.exists() else []
