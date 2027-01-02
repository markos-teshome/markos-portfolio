"""
Builds a small local site in TEST_DATA_DIR for test_transfer.py: drafts, hidden links, Amharic, files,
an approved PDF, an account and a message. Run as a program, so it never touches the real database.
"""
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ["DJANGO_SETTINGS_MODULE"] = "config.settings.test"
os.environ.pop("TEST_POSTGRES_URL", None)
assert os.environ.get("TEST_DATA_DIR"), "TEST_DATA_DIR is needed"

import django  # noqa: E402

django.setup()

from django.contrib.auth import get_user_model  # noqa: E402
from django.core.management import call_command  # noqa: E402
from django_otp.plugins.otp_totp.models import TOTPDevice  # noqa: E402

from content import models as m  # noqa: E402
from inbox.models import ContactMessage  # noqa: E402
from tests.helpers import ALT, image_bytes, make_project, upload  # noqa: E402
from tests.test_files import pdf_bytes  # noqa: E402


def singleton(model, **fields):
    """Fills in what the record requires."""
    for field in model._meta.concrete_fields:
        if not field.blank and not field.has_default() and not field.primary_key and not field.is_relation and field.name not in fields:
            if field.get_internal_type() in ("CharField", "TextField", "EmailField"):
                fields[field.name] = "a@example.com" if "mail" in field.name else "Text"[: field.max_length or 4]
    return model.objects.create(**fields)


call_command("migrate", verbosity=0)
public = make_project("public", title_am="ሰላም", order=30)
draft = make_project("draft", published=False, order=10)
m.Project.objects.create(slug="gone", title="Gone", summary="S").delete()  # Leaves a gap in the IDs.
m.ProjectLink.objects.create(project=public, type="live", url="https://example.com", visible=False)
python = m.Technology.objects.create(name="Python", show_in_skills=False, published=True)
django_ = m.Technology.objects.create(name="Django", show_in_skills=False)
python.implied_by.add(django_)
m.ProjectImage.objects.create(project=public, image=upload(), alt=ALT, published=True)
m.ProjectImage.objects.create(project=draft, image=upload(data=image_bytes((500, 400), "JPEG")), alt="")
portrait = m.Picture.objects.create(title="Portrait", image=upload(), alt="Portrait in a navy suit", published=True)
singleton(m.Profile, portrait=portrait)
research = singleton(m.ResearchContent)
m.ResearchInterest.objects.create(research=research, key="nlp", title="NLP", description="D", published=True)
singleton(m.WebsiteSettings)
m.Resume.objects.create(key="engineering", title="T", description="D", published=True, pdf_approved=True,
                        pdf=upload("cv.pdf", pdf_bytes(), "application/pdf"))
user = get_user_model().objects.create_superuser("local-editor", password="a-long-test-password")
TOTPDevice.objects.create(user=user, name="default")
ContactMessage.objects.create(name="Private Visitor", email="v@example.com", inquiry_type="other", subject="Hello",
                              message="A private message.", fingerprint="f", window="w")
