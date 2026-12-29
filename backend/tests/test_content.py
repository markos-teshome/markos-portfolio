import json
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory

from django.core.exceptions import ValidationError
from django.core.management import CommandError, call_command
from django.db import IntegrityError, transaction

from content import models as m
from content.publishing import blockers
from content.validators import validate_partial_date, validate_public_url, validate_video_url

from .helpers import SiteTestCase, make_project


class ValidationTests(SiteTestCase):
    def test_links(self):
        validate_public_url("https://example.com/path?x=1#y")
        for url in ("http://example.com", "javascript:alert(1)", "data:text/html,x", "https://user:pw@example.com",
                    "https://user@example.com", "https://localhost/", "https://127.0.0.1/", "https://10.0.0.4/x",
                    "https://exa mple.com", "https://example.com\\@evil.example", "//example.com", "https://", "nope"):
            with self.assertRaises(ValidationError, msg=url):
                validate_public_url(url)
        validate_video_url("https://youtu.be/dQw4w9WgXcQ")
        with self.assertRaises(ValidationError):
            validate_video_url("https://example.com/page")

    def test_link_types(self):
        project = make_project()
        with self.assertRaises(ValidationError):
            m.ProjectLink(project=project, type="other", url="https://example.com", order=1).full_clean()
        with self.assertRaises(ValidationError):
            m.ProjectLink(project=project, type="custom", url="https://example.com", order=1).full_clean()
        self.assertFalse(m.ProjectLink.objects.create(project=project, type="live", url="https://example.com").visible)

    def test_dates(self):
        for value in ("2026", "2026-06"):
            validate_partial_date(value)
        for value in ("2026-13", "2026-6", "26", "2026-06-01", "June 2026"):
            with self.assertRaises(ValidationError, msg=value):
                validate_partial_date(value)
        job = {"key": "k", "organisation": "O", "role": "R", "summary": "S", "order": 1}
        with self.assertRaises(ValidationError):
            m.Experience(**job, start="2025-05", end="2025-04").full_clean()
        m.Experience(**job, start="2025-05", end="2025").full_clean()  # A year on its own lasts until December.

    def test_one_record_per_singleton(self):
        m.WebsiteSettings(closing_line="First").save()
        with self.assertRaises(IntegrityError), transaction.atomic():
            m.WebsiteSettings(closing_line="Second").save()  # Never replaces the existing record.
        self.assertEqual(m.WebsiteSettings.objects.get().closing_line, "First")
        with self.assertRaises(IntegrityError), transaction.atomic():
            m.WebsiteSettings.objects.bulk_create([m.WebsiteSettings(pk=2, closing_line="Third")])
        with self.assertRaises(ValidationError):
            m.WebsiteSettings.objects.get().delete()

    def test_new_items_are_drafts_at_the_end(self):
        make_project("a")
        item = m.Project.objects.create(slug="b", title="B", summary="S")
        self.assertFalse(item.published)
        self.assertGreater(item.order, m.Project.objects.get(slug="a").order)

    def test_publishing_needs_published_dependencies(self):
        project = make_project(published=False)
        self.assertEqual(blockers(project), [])
        m.ProjectTechnology.objects.create(project=project, technology=m.Technology.objects.create(name="Go", show_in_skills=False))
        self.assertIn("Go", blockers(project)[0])


class AmharicTests(SiteTestCase):
    def test_flags(self):
        category = m.ProjectCategory.objects.create(key="k", name="Web")
        self.assertEqual(category.amharic_state(), {"missing": ["name"], "outdated": []})
        category.name_am = "ድር"
        category.save()
        self.assertEqual(category.amharic_state(), {"missing": [], "outdated": []})
        category.name = "Web development"
        category.save()
        self.assertEqual(category.amharic_state(), {"missing": [], "outdated": ["name"]})
        category.accept_amharic()
        category.refresh_from_db()
        self.assertEqual(category.amharic_state(), {"missing": [], "outdated": []})

    def test_a_text_can_stay_english_until_it_changes(self):
        category = m.ProjectCategory.objects.create(key="k", name="SaaS")
        category.accept_amharic()
        self.assertEqual(category.amharic_state()["missing"], [])
        category.name = "Software"
        category.save()
        self.assertEqual(category.amharic_state()["missing"], ["name"])


class ImportTests(SiteTestCase):
    export = {
        "version": 1,
        "english": {
            "categories": [{"id": "web", "name": "Web"}],
            "projects": [
                {"slug": "one", "title": "One", "summary": "S", "categories": ["web"], "technologies": ["Go"],
                 "features": ["a", "b"], "featured": True, "art": "river", "surprise": 1,
                 "links": [{"type": "live", "url": "https://example.com/"},
                           {"type": "github", "url": "https://example.com/hidden", "visible": False}]},
                {"slug": "two", "title": "Two", "summary": "S", "categories": [], "technologies": [], "features": [],
                 "featured": False, "art": "river", "published": False},
            ],
        },
        "amharic": {"projects": {"one": {"title": "አንድ", "features": ["ሀ"]}, "gone": {"title": "የለም"}}},
    }

    def run_import(self, export=None, **options):
        output = StringIO()
        with TemporaryDirectory() as folder:
            path = Path(folder) / "content.json"
            path.write_text(json.dumps(export or self.export), encoding="utf-8")
            call_command("import_content", file=path, stdout=output, **options)
        return output.getvalue()

    def test_dry_run_stores_nothing(self):
        self.assertIn("nothing was stored", self.run_import(dry_run=True))
        self.assertFalse(m.Project.objects.exists())

    def test_import_respects_drafts_and_hidden_links_and_reports_problems(self):
        output = self.run_import()
        self.assertEqual([p["slug"] for p in self.get("projects")], ["one"])
        self.assertEqual(len(self.get("projects")[0]["links"]), 1)
        self.assertEqual(m.ProjectLink.objects.count(), 2)
        self.assertEqual(self.get("projects", "am")[0]["title"], "አንድ")
        for text in ("surprise", "projects.gone", "features: Amharic has 1", "profile: missing"):
            self.assertIn(text, output)

    def test_second_import_keeps_edits(self):
        self.run_import()
        m.Project.objects.filter(slug="one").update(title="Edited", published=False)
        self.run_import()
        project = m.Project.objects.get(slug="one")
        self.assertEqual((project.title, project.published, m.Project.objects.count()), ("Edited", False, 2))

    def test_a_bad_record_stops_the_whole_import(self):
        broken = json.loads(json.dumps(self.export))
        broken["english"]["projects"][1]["art"] = "unknown"
        with self.assertRaises(CommandError):
            self.run_import(broken)
        self.assertFalse(m.ProjectCategory.objects.exists())
