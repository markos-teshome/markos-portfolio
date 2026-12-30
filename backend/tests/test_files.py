from io import BytesIO, StringIO
from pathlib import Path

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import override_settings
from PIL import Image
from pypdf import PdfReader, PdfWriter
from pypdf.annotations import Link

from content import models as m
from content.media import PHONE, sync_public_files

from .helpers import ALT, SiteTestCase, image_bytes, make_project, upload


def pdf_bytes(link=None):
    writer = PdfWriter()
    writer.add_blank_page(300, 300)
    writer.add_metadata({"/Author": "Private Person"})
    if link:
        writer.add_annotation(0, Link(rect=(0, 0, 50, 50), url=link))
    output = BytesIO()
    writer.write(output)
    return output.getvalue()


class ImageTests(SiteTestCase):
    def path_of(self, url):
        return url.removeprefix(settings.PUBLIC_BASE_URL)

    def check(self, file):
        m.Picture(title="T", image=file, order=1).full_clean()

    def test_accepts_only_real_pictures(self):
        for kind in ("JPEG", "PNG", "WEBP"):
            self.check(upload(data=image_bytes((50, 50), kind)))
        gif = image_bytes((50, 50), "GIF")
        for data in (b"", b"<svg onload=alert(1)>", b"\x89PNG\r\n\x1a\nbroken", gif, image_bytes()[:200]):
            with self.assertRaises(ValidationError):
                self.check(upload(data=data))

    def test_size_limits(self):
        with self.assertRaises(ValidationError):
            self.check(upload(data=image_bytes((12_001, 1))))
        with override_settings(MAX_UPLOAD_BYTES=100), self.assertRaises(ValidationError):
            self.check(upload())

    def test_versions_have_no_metadata_and_are_never_enlarged(self):
        exif = Image.Exif()
        exif[0x0112] = 6  # Turned on its side by the camera.
        exif[0x010F] = "SecretCamera"
        data = image_bytes((1000, 500), "JPEG", exif=exif)
        image = m.Picture.objects.create(title="T", image=upload("holiday at home.jpg", data))
        self.assertEqual((image.width, image.height), (500, 1000))
        folder = Path(settings.PRIVATE_MEDIA_ROOT) / "images" / image.folder
        self.assertEqual(sorted(file.name for file in folder.iterdir()), ["480.webp", "500.webp", "original.jpg"])
        for file in folder.glob("*.webp"):
            self.assertNotIn(b"SecretCamera", file.read_bytes())
            with Image.open(file) as version:
                self.assertEqual(version.format, "WEBP")
                self.assertFalse(version.getexif())
        wide = m.Picture.objects.create(title="W", image=upload(data=image_bytes((3000, 300))))
        names = {file.name for file in (folder.parent / wide.folder).glob("*.webp")}
        self.assertEqual(names, {"480.webp", "960.webp", "1600.webp"})

    def test_description_is_required_to_publish(self):
        for alt in ("", "image", "IMG_1234.jpg", "photo"):
            with self.assertRaises(ValidationError, msg=alt):
                m.Picture(title="T", image=upload(), order=1, alt=alt, published=True).full_clean()

    def test_public_only_while_picture_and_project_are_published(self):
        project = make_project(published=False)
        image = m.ProjectImage.objects.create(project=project, image=upload(), alt=ALT, published=True, device="mobile")
        self.assertEqual(self.public_files(), [])
        project.published = True
        project.save()
        data = self.get("projects")[0]["images"][0]
        self.assertEqual({key: data[key] for key in ("alt", "device")}, {"alt": ALT, "device": "mobile"})
        self.assertNotIn(image.folder, data["src"], "the private folder name must stay private")
        path = self.path_of(data["src"])
        response = self.client.get(path)
        self.assertEqual((response.status_code, response["Content-Type"]), (200, "image/webp"))
        response.close()
        for name in ("original.png", "..%2Foriginal.png", "db.sqlite3"):
            self.assertEqual(self.client.get(path.rsplit("/", 1)[0] + "/" + name).status_code, 404)

        project.published = False
        project.save()
        self.assertEqual(self.client.get(path).status_code, 404)
        self.assertEqual(self.public_files(), [])
        project.published = True
        project.save()
        new = self.path_of(self.get("projects")[0]["images"][0]["src"])
        self.assertNotEqual(new, path)
        self.assertEqual(self.client.get(path).status_code, 404)

    def test_replacing_and_deleting_removes_old_files(self):
        project = make_project()
        image = m.ProjectImage.objects.create(project=project, image=upload(), alt=ALT, published=True)
        first, folder = self.path_of(self.get("projects")[0]["images"][0]["src"]), image.folder
        image = m.ProjectImage.objects.get()
        image.image = upload(data=image_bytes((700, 700)))
        image.save()
        self.assertEqual(self.client.get(first).status_code, 404)
        self.assertFalse((Path(settings.PRIVATE_MEDIA_ROOT) / "images" / folder).exists())
        self.assertTrue(self.get("projects")[0]["images"][0]["src"].endswith("/700.webp"))
        project.delete()
        self.assertEqual(self.public_files(), [])
        self.assertEqual([p for p in Path(settings.PRIVATE_MEDIA_ROOT).rglob("*") if p.is_file()], [])

    def test_shared_picture_needs_a_published_owner(self):
        logo = m.Picture.objects.create(title="Logo", image=upload(), alt="Example company logo", published=True)
        self.assertEqual(self.public_files(), [])
        job = m.Experience.objects.create(key="j", organisation="O", role="R", start="2025", summary="S", logo=logo, published=True)
        self.assertIn("logo", self.get("experience")[0])
        job.logo = None
        job.save()
        self.assertEqual(self.public_files(), [])

    def test_revoked_even_when_the_file_cannot_be_deleted(self):
        project = make_project()
        m.ProjectImage.objects.create(project=project, image=upload(), alt=ALT, published=True)
        path = self.path_of(self.get("projects")[0]["images"][0]["src"])
        m.ProjectImage.objects.update(public_token="")  # The copy is still on disk.
        self.assertTrue(self.public_files())
        self.assertEqual(self.client.get(path).status_code, 404)

    def test_unrelated_folders_are_never_removed(self):
        keep = Path(settings.MEDIA_ROOT) / "keep-me"
        keep.mkdir(parents=True)
        sync_public_files()
        self.assertTrue(keep.exists())


class RestoreTests(SiteTestCase):
    def test_public_copies_are_made_again_after_a_restore(self):
        import shutil

        image = m.ProjectImage.objects.create(project=make_project(), image=upload(), alt=ALT, published=True)
        image.refresh_from_db()
        shutil.rmtree(settings.MEDIA_ROOT)  # A backup holds the private files only.
        call_command("sync_media", stdout=StringIO())
        source = self.get("projects")[0]["images"][0]["src"]
        self.assertNotIn(image.public_token, source)
        response = self.client.get(source.removeprefix("http://testserver"))
        self.assertEqual(response.status_code, 200)
        response.close()


class ResumeTests(SiteTestCase):
    def resume(self, **fields):
        return m.Resume(key="engineering", title="T", description="D", published=True, order=1, **fields)

    def pdf(self, **options):
        return SimpleUploadedFile("cv.pdf", pdf_bytes(**options), "application/pdf")

    def test_pdf_is_private_until_approved(self):
        resume = self.resume(pdf=self.pdf())
        resume.save()
        self.assertEqual((self.get("resumes")[0]["pdf"], self.public_files()), ("", []))
        resume = m.Resume.objects.get()
        resume.pdf_approved = True
        resume.full_clean()
        resume.save()
        url = self.get("resumes")[0]["pdf"]
        self.assertTrue(url.endswith("/Markos_Teshome_CV.pdf"))
        response = self.client.get(url.removeprefix(settings.PUBLIC_BASE_URL))
        public = PdfReader(BytesIO(b"".join(response.streaming_content)))
        response.close()
        self.assertNotIn("/Author", public.metadata or {})

        resume = m.Resume.objects.get()
        resume.pdf = self.pdf()
        resume.save()
        resume.refresh_from_db()
        self.assertFalse(resume.pdf_approved, "a new file needs a new approval")
        self.assertEqual((self.get("resumes")[0]["pdf"], self.public_files()), ("", []))

    def test_refuses_other_files_and_private_links(self):
        with self.assertRaises(ValidationError):
            self.resume(pdf=SimpleUploadedFile("cv.pdf", b"not a pdf")).full_clean()
        for link in ("tel:+251900000000", "https://drive.google.com/file/d/x"):
            with self.assertRaises(ValidationError, msg=link):
                self.resume(pdf=self.pdf(link=link), pdf_approved=True).full_clean()

    def test_phone_pattern(self):
        for text in ("+251 911 234 567", "0911234567", "0911 23 45 67", "+1 (614) 555-0100"):
            self.assertTrue(PHONE.search(text), text)
        for text in ("2022 to 2026", "CGPA 3.85/4.00", "12,000+ students", "June 2026"):
            self.assertFalse(PHONE.search(text), text)
