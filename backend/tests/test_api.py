import json

from content import models as m
from content.importer import Importer
from content.serializers import LISTS, OBJECTS

from .helpers import ALT, SiteTestCase, make_project, upload

SINGLES = {
    "settings": {"closingLine": "Hello."},
    "profile": {
        "fullName": "Ada Example", "preferredName": "Ada", "nativeName": "አዳ", "role": "Engineer", "headline": "Engineer",
        "identities": [], "languages": [{"name": "Amharic", "level": "Native"}], "intro": "Intro", "resumeSummary": "R",
        "academicSummary": "A", "about": {"lead": "Lead", "short": ["One"], "long": ["One", "Two"]}, "ambition": "More",
    },
    "contact": {"email": "ada@example.com", "location": "Addis Ababa", "availability": None},
    "education": {
        "degree": "BSc", "shortDegree": "BSc", "university": "U", "institute": "I", "faculty": "F", "start": "2022",
        "end": "2026-06", "cgpa": "4", "exitExam": "80%", "rank": "1", "coursework": [], "finalProjectSlug": "", "ambition": "MSc",
    },
    "research": {"statement": "S", "topics": ["T"], "interests": [], "explorations": []},
}


def import_singles(amharic=None):
    english = json.loads(json.dumps({key: {k: v for k, v in value.items() if v is not None} for key, value in SINGLES.items()}))
    return Importer({"english": english, "amharic": amharic or {}}).run()


class SectionTests(SiteTestCase):
    def test_all_17_sections_in_both_languages(self):
        import_singles()
        names = [*OBJECTS, *LISTS]
        self.assertEqual(len(names), 17)
        for name in names:
            for lang in ("en", "am"):
                self.assertIsInstance(self.get(name, lang), dict if name in OBJECTS else list)

    def test_missing_required_record_is_an_error_not_an_empty_object(self):
        self.assertEqual(self.client.get("/api/v1/profile/").status_code, 503)

    def test_writes_are_rejected_everywhere(self):
        for name in [*OBJECTS, *LISTS]:
            for method in ("post", "put", "patch", "delete"):
                response = getattr(self.client, method)(f"/api/v1/{name}/", {}, content_type="application/json")
                self.assertEqual(response.status_code, 405, (name, method))

    def test_required_fields_stay_and_empty_optional_fields_are_left_out(self):
        make_project()
        self.assertEqual(
            self.get("projects")[0],
            {"slug": "demo", "title": "Project demo", "categories": ["web"], "summary": "What it does.",
             "featured": False, "art": "modules", "technologies": [], "features": []},
        )
        import_singles()
        self.assertIsNone(self.get("contact-information")["availability"])

    def test_field_by_field_english_fallback(self):
        project = make_project(title_am="ፕሮጀክት", features="One\nTwo", features_am="አንድ")
        data = self.get("projects", "am")[0]
        self.assertEqual((data["title"], data["summary"]), ("ፕሮጀክት", "What it does."))
        self.assertEqual(data["features"], ["One", "Two"], "a list that does not match is not used")
        project.features_am = "አንድ\nሁለት"
        project.save()
        self.assertEqual(self.get("projects", "am")[0]["features"], ["አንድ", "ሁለት"])
        self.assertEqual(self.get("projects", "xx")[0]["title"], "Project demo")

    def test_experience_is_newest_first_with_null_for_a_current_job(self):
        for key, start, end in (("old", "2023", "2024"), ("now", "2026-06", ""), ("mid", "2025-05", "2025-06")):
            m.Experience.objects.create(key=key, organisation=key, role="Dev", start=start, end=end, summary="S", published=True)
        data = self.get("experience")
        self.assertEqual([job["id"] for job in data], ["now", "mid", "old"])
        self.assertIsNone(data[0]["end"])
        self.assertEqual((data[0]["achievements"], data[0]["relatedProjects"]), ([], []))

    def test_order_decides_the_sequence(self):
        for slug, order in (("c", 30), ("a", 10), ("b", 20)):
            make_project(slug, order=order)
        self.assertEqual([p["slug"] for p in self.get("projects")], ["a", "b", "c"])


class DraftTests(SiteTestCase):
    def test_drafts_and_hidden_links_never_appear_anywhere(self):
        import_singles()
        secret = make_project("secret-draft", published=False, title="Secret title")
        shown = make_project("shown")
        group = m.TechnologyGroup.objects.create(key="g", name="Group", published=True)
        hidden_group = m.TechnologyGroup.objects.create(key="secret-group", name="Secret group")
        hidden = m.Technology.objects.create(name="SecretTech", group=group)
        python = m.Technology.objects.create(name="Python", group=group, published=True)
        python.implied_by.add(hidden)
        m.Technology.objects.create(name="SecretMember", group=hidden_group, published=True)
        m.ProjectTechnology.objects.create(project=shown, technology=hidden)
        m.ProjectCategoryUse.objects.create(
            project=shown, category=m.ProjectCategory.objects.create(key="secret-category", name="Secret")
        )
        m.ProjectLink.objects.create(project=shown, type="github", url="https://example.com/secret-link")
        m.ProjectVideo.objects.create(project=shown, url="https://youtu.be/secretvideo", title="Secret video")
        m.ProjectImage.objects.create(project=shown, image=upload(), alt="Secret picture of the draft")
        job = m.Experience.objects.create(
            key="job", organisation="O", role="R", start="2025", summary="S", published=True,
            certificate_url="https://example.com/secret-certificate",
        )
        m.ExperienceProject.objects.create(experience=job, project=secret)
        m.ExperienceTechnology.objects.create(experience=job, technology=hidden)
        m.Award.objects.create(key="a", title="T", organisation="O", date="2026", related_project=secret, published=True,
                               verify_url="https://example.com/secret-check")
        m.Certification.objects.create(key="c", name="N", issuer="I", category="ai", published=True,
                                       credential_id="secret-id", verify_url="https://example.com/secret-verify")
        m.Education.objects.update(final_project=secret)
        research = m.ResearchContent.objects.get()
        m.ResearchExploration.objects.create(research=research, key="e", title="E", description="D", project=secret, published=True)
        m.ResearchInterest.objects.create(research=research, key="secret-interest", title="Secret", description="Secret")
        for section in [*OBJECTS, *LISTS]:
            for lang in ("en", "am"):
                self.assertNotIn("secret", json.dumps(self.get(section, lang)).lower(), section)

    def test_control_fields_are_not_sent(self):
        import_singles()
        project = make_project()
        m.ProjectLink.objects.create(project=project, type="live", url="https://example.com/", visible=True)
        text = "".join(json.dumps(self.get(section)) for section in [*OBJECTS, *LISTS])
        for name in ("published", '"visible"', '"order"', "created_at", "amharic_checked", "folder", "public_token"):
            self.assertNotIn(name, text)


class CachingTests(SiteTestCase):
    def test_conditional_requests_and_headers(self):
        make_project(title_am="ፕሮጀክት")
        first = self.client.get("/api/v1/projects/?lang=en")
        self.assertEqual(first["Cache-Control"], "public, no-cache")
        repeat = self.client.get("/api/v1/projects/?lang=en", headers={"if-none-match": first["ETag"]})
        self.assertEqual((repeat.status_code, repeat.content), (304, b""))
        self.assertEqual(repeat["ETag"], first["ETag"])
        self.assertNotEqual(self.client.get("/api/v1/projects/?lang=am")["ETag"], first["ETag"])

    def test_every_nested_change_gives_a_new_tag(self):
        project = make_project()
        make_project("other")
        tag = lambda: self.client.get("/api/v1/projects/?lang=am")["ETag"]  # noqa: E731
        seen = [tag()]

        def changed(label):
            seen.append(tag())
            self.assertNotEqual(seen[-1], seen[-2], label)

        link = m.ProjectLink.objects.create(project=project, type="live", url="https://example.com/", visible=True)
        changed("link added")
        link.url = "https://example.com/new"
        link.save()
        changed("link edited")
        m.ProjectLink.objects.filter(pk=link.pk).update(visible=False)
        changed("link hidden")
        project.title_am = "አዲስ"
        project.save()
        changed("translation")
        m.Project.objects.filter(slug="other").update(order=1)
        changed("order")
        image = m.ProjectImage.objects.create(project=project, image=upload(), alt=ALT, published=True)
        changed("picture")
        image.delete()
        changed("picture deleted")
        m.ProjectCategory.objects.update(published=False)
        changed("category unpublished")

    def test_cors_only_for_known_origins(self):
        allowed = self.client.get("/api/v1/projects/", headers={"origin": "http://localhost:5173"})
        self.assertEqual(allowed["Access-Control-Allow-Origin"], "http://localhost:5173")
        other = self.client.get("/api/v1/projects/", headers={"origin": "https://evil.example"})
        self.assertNotIn("Access-Control-Allow-Origin", other)
        preflight = self.client.options(
            "/api/v1/contact/", headers={"origin": "http://localhost:5173", "access-control-request-method": "POST",
                                         "access-control-request-headers": "content-type"},
        )
        self.assertEqual(preflight.status_code, 200)
        self.assertIn("POST", preflight["Access-Control-Allow-Methods"])
        self.assertIn("content-type", preflight["Access-Control-Allow-Headers"])

    def test_query_count_does_not_grow_with_projects(self):
        def fill(number):
            for index in range(number):
                project = make_project(f"p{m.Project.objects.count()}")
                m.ProjectLink.objects.create(project=project, type="live", url=f"https://example.com/{index}", visible=True)
        fill(2)
        with self.assertNumQueries(7):
            self.get("projects")
        fill(5)
        with self.assertNumQueries(7):
            self.get("projects")
