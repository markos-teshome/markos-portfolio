"""The Studio: menu, overview, media library, translation page, publishing buttons and forms."""
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory

from django.contrib.admin.models import LogEntry
from django.contrib.auth.models import Permission
from django.core.files.base import ContentFile
from django.core.management import call_command
from django.test import override_settings
from django.urls import reverse
from PIL import Image

from content import models as m
from inbox.models import ContactMessage

from .helpers import ALT, SiteTestCase, make_project, upload
from .test_dashboard import PROJECT, empty_rows

JOB = {
    "role": "Engineer", "organisation": "Example PLC", "key": "example", "start": "2026-01", "summary": "Works on APIs.",
    "order": "", **empty_rows("achievements", "technology_uses", "project_uses"),
}


def message(**fields):
    number = ContactMessage.objects.count()
    return ContactMessage.objects.create(**{
        "name": "Ada", "email": "ada@example.com", "inquiry_type": "other", "subject": "Hello", "message": "Private words",
        "fingerprint": str(number), "window": str(number), **fields,
    })


class StudioTestCase(SiteTestCase):
    superuser = True

    def setUp(self):
        super().setUp()
        self.user = self.staff(superuser=self.superuser)

    def page(self, name, *args, **query):
        return self.client.get(reverse(f"admin:{name}", args=args), query)

    def allow(self, *names):
        self.user.user_permissions.add(*Permission.objects.filter(codename__in=names))


class NavigationTests(StudioTestCase):
    def menu(self, response):
        return {item["label"]: item for group in response.context["studio_menu"] for item in group["items_list"]}

    def test_every_entry_opens_and_marks_itself(self):
        for name, model in (("Profile", m.Profile), ("Website Settings", m.WebsiteSettings)):
            self.assertFalse(model.objects.exists(), name)
        entries = self.menu(self.page("index"))
        self.assertEqual(len(entries), 32)  # The three Amharic entries are hidden.
        for label, entry in entries.items():
            if entry["kind"] != "link":
                continue
            response = self.client.get(entry["url"], follow=True)
            self.assertEqual(response.status_code, 200, label)
            if response.context.get("studio_menu"):  # The two-factor pages have no menu.
                current = [name for name, item in self.menu(response).items() if item["current"]]
                self.assertEqual(current, [label])

    def test_details_belong_to_their_list(self):
        project = make_project()
        picture = m.Picture.objects.create(title="Logo", image=upload())
        for model, item, label in (("project", project, "All Projects"), ("picture", picture, "Pictures")):
            menu = self.menu(self.page(f"content_{model}_change", item.pk))
            self.assertTrue(menu[label]["current"], label)

    def test_public_site_does_not_mention_the_dashboard(self):
        make_project()
        for section in ("projects", "settings", "profile"):
            self.assertNotContains(self.client.get(f"/api/v1/{section}/"), "studio", status_code=self.client.get(f"/api/v1/{section}/").status_code)


class PermissionTests(StudioTestCase):
    superuser = False

    def test_menu_and_numbers_follow_permissions(self):
        message()
        make_project()
        self.allow("view_project")
        response = self.page("index")
        labels = {item["label"] for group in response.context["studio_menu"] for item in group["items_list"]}
        self.assertIn("All Projects", labels)
        self.assertFalse(labels & {"Add Project", "Contact Inbox", "Dashboard Users", "Pictures", "Profile"})
        self.assertNotContains(response, "unread messages")
        self.assertNotContains(response, "Add New Project")

    def test_new_pages_refuse_people_without_permission(self):
        project = make_project()
        self.assertEqual(self.page("library").status_code, 403)
        self.assertEqual(self.page("translate", "project", project.pk).status_code, 404)
        self.allow("view_project")
        url = reverse("admin:translate", args=["project", project.pk])
        self.assertNotContains(self.client.get(url), "Save and continue")
        self.assertEqual(self.client.post(url, {f"project-{project.pk}-title": "Changed"}).status_code, 403)
        self.assertEqual(m.Project.objects.get().title, "Project demo")
        self.allow("view_picture")
        self.assertEqual(self.client.post(reverse("admin:library"), {"files": [upload()]}).status_code, 403)
        self.assertFalse(m.Picture.objects.exists())

    def test_activity_shows_only_your_own_changes(self):
        other = type(self.user).objects.create_user("other", is_staff=True)
        for user, name in ((self.user, "Mine"), (other, "Theirs")):
            LogEntry.objects.create(user=user, object_repr=name, action_flag=2, change_message="")
        response = self.page("activity")
        self.assertContains(response, "Mine")
        self.assertNotContains(response, "Theirs")


class OverviewTests(StudioTestCase):
    def test_numbers_come_from_the_database(self):
        make_project("one")
        make_project("two", published=False)
        message()
        message(status="read")
        stats = {stat["label"]: stat["count"] for stat in self.page("index").context["stats"]}
        self.assertEqual(
            (stats["projects in total"], stats["published projects"], stats["draft projects"], stats["unread messages"]), (2, 1, 1, 1)
        )
        self.assertEqual(stats["awards"], 0)

    def test_message_contents_stay_in_the_inbox(self):
        item = message(subject="Secret subject")
        self.client.post(reverse("admin:inbox_contactmessage_change", args=[item.pk]), {"_mark_replied": "1"})
        for name in ("index", "activity", "all-content"):
            response = self.page(name)
            for private in ("Secret subject", "Private words", "ada@example.com"):
                self.assertNotContains(response, private)

    def test_search(self):
        make_project("bus", title="Bus Finder")
        make_project("map", title="Map")
        response = self.page("all-content", q="bus finder")
        self.assertContains(response, "Bus Finder</a>")
        self.assertNotContains(response, ">Map</a>")


class ProjectEditorTests(StudioTestCase):
    def add(self, **data):
        return self.client.post(reverse("admin:content_project_add"), {**PROJECT, **data}, follow=True)

    def test_every_field_is_on_one_of_the_seven_tabs(self):
        response = self.page("content_project_add")
        tabs = response.context["studio_tabs"]
        self.assertEqual([tab["id"] for tab in tabs], ["basic", "details", "technologies", "media", "links", "publishing"])
        self.assertEqual(sum(len(tab["fieldsets"]) for tab in tabs), len(list(response.context["adminform"])))
        self.assertEqual(sum(len(tab["inlines"]) for tab in tabs), len(response.context["inline_admin_formsets"]))
        for name in response.context["adminform"].form.fields:
            self.assertContains(response, f'name="{name}"', count=1)

    def test_a_mistake_is_counted_on_its_tab(self):
        response = self.add(**{"title": "", "links-TOTAL_FORMS": "1", "links-0-type": "live", "links-0-url": "http://x"})
        self.assertEqual({tab["id"]: tab["errors"] for tab in response.context["studio_tabs"] if tab["errors"]}, {"basic": 1, "links": 1})

    def test_publish_and_unpublish_buttons(self):
        category = m.ProjectCategory.objects.create(key="web", name="Web", published=True)
        rows = {"category_uses-TOTAL_FORMS": "1", "category_uses-0-category": category.pk}
        self.add(**rows)
        project = m.Project.objects.get()
        self.assertFalse(project.published)
        use = project.category_uses.get()
        url = reverse("admin:content_project_change", args=[project.pk])
        data = {**PROJECT, **rows, "category_uses-INITIAL_FORMS": "1", "category_uses-0-id": use.pk, "category_uses-0-project": project.pk}
        self.assertContains(self.client.post(url, {**data, "_publish": "Publish"}, follow=True), "is published.")
        self.assertEqual([p["slug"] for p in self.get("projects")], ["new-app"])
        self.assertContains(self.client.post(url, {**data, "_unpublish": "Unpublish"}, follow=True), "draft again")
        self.assertEqual(self.get("projects"), [])

    def test_publish_button_cannot_skip_the_checks(self):
        response = self.add(_publish="Publish")
        self.assertContains(response, "Choose at least one category")
        self.assertNotContains(response, "is published.")
        self.assertFalse(m.Project.objects.get().published)

    def test_all_link_types_with_their_own_visibility(self):
        types = m.ProjectLink.Type.values
        self.assertEqual(len(types), 13)
        rows = {"links-TOTAL_FORMS": str(len(types))}
        for index, kind in enumerate(types):
            rows |= {f"links-{index}-type": kind, f"links-{index}-url": f"https://example.com/{kind}", f"links-{index}-label": "Label"}
            if index % 2:
                rows[f"links-{index}-visible"] = "on"
        self.add(**rows)
        project = m.Project.objects.get()
        self.assertEqual([link.type for link in project.links.all()], types)
        self.assertEqual(project.links.filter(visible=True).count(), 6)

    def test_first_published_screenshot_is_the_cover(self):
        project = make_project()
        images = [m.ProjectImage.objects.create(project=project, image=upload(), alt=f"{ALT} {i}", published=i > 0) for i in range(3)]
        self.assertEqual(self.get("projects")[0]["images"][0]["alt"], f"{ALT} 1")
        images[2].order = 1
        images[2].save()
        self.assertEqual(self.get("projects")[0]["images"][0]["alt"], f"{ALT} 2")
        self.assertContains(self.page("content_project_changelist"), f"private-image/projectimage/{images[2].pk}/")


class ExperienceEditorTests(StudioTestCase):
    def save(self, item=None, **data):
        name, args = ("change", [item.pk]) if item else ("add", [])
        return self.client.post(reverse(f"admin:content_experience_{name}", args=args), {**JOB, **data})

    def test_current_position(self):
        self.assertContains(self.save(), "Enter an end date, or tick")
        self.assertEqual(self.save(current="on", published="on").status_code, 302)
        job = m.Experience.objects.get()
        self.assertEqual((job.end, self.get("experience")[0]["end"]), ("", None))
        page = self.page("content_experience_change", job.pk)
        self.assertTrue(page.context["adminform"].form["current"].value())
        self.save(job, end="2026-05", published="on")
        self.assertEqual(self.get("experience")[0]["end"], "2026-05")
        self.assertFalse(self.page("content_experience_change", job.pk).context["adminform"].form["current"].value())

    def test_the_checkbox_wins_over_a_date(self):
        self.save(current="on", end="2026-05")
        self.assertEqual(m.Experience.objects.get().end, "")


class CredentialTests(StudioTestCase):
    def test_certificate_stays_private_until_approved(self):
        picture = m.Picture.objects.create(title="Scan", image=upload(), alt=ALT)
        data = {"name": "Course", "issuer": "School", "key": "course", "category": "ai", "order": "", "image": picture.pk,
                "verify_url": "https://example.com/verify/1", "credential_id": "ID-1", "published": "on"}
        self.assertEqual(self.client.post(reverse("admin:content_certification_add"), data).status_code, 302)
        public = self.get("certifications")[0]
        self.assertFalse({"image", "verifyUrl", "credentialId"} & set(public))
        self.assertEqual(self.public_files(), [])
        page = self.page("content_certification_change", m.Certification.objects.get().pk)
        self.assertContains(page, f"private-image/picture/{picture.pk}/")
        self.assertContains(page, "Private draft")


class LibraryTests(StudioTestCase):
    def test_several_uploads_start_private(self):
        project = make_project()
        url = reverse("admin:library") + "?kind=projectimage"
        response = self.client.post(url, {"files": [upload("a.png"), upload("b.png")], "owner": project.pk, "device": "mobile"}, follow=True)
        self.assertContains(response, "2 uploaded as private draft(s)")
        self.assertEqual(list(project.images.values_list("published", "device")), [(False, "mobile")] * 2)
        self.assertEqual(self.public_files(), [])
        self.assertContains(response, "1200 x 800")

    def test_bad_files_and_a_missing_project_are_refused(self):
        url = reverse("admin:library")
        response = self.client.post(url, {"files": [upload("x.png", b"not a picture"), upload("ok.png")]}, follow=True)
        self.assertContains(response, "This is not a readable JPEG")
        self.assertEqual(list(m.Picture.objects.values_list("title", flat=True)), ["ok"])
        self.assertContains(self.client.post(url + "?kind=projectimage", {"files": [upload()]}, follow=True), "Choose which project")
        self.assertFalse(m.ProjectImage.objects.exists())

    def test_search_filter_and_use(self):
        logo = m.Picture.objects.create(title="Company logo", image=upload(), alt=ALT, published=True)
        m.Picture.objects.create(title="Unused", image=upload())
        m.Experience.objects.create(key="j", role="Engineer", organisation="Example PLC", start="2026", summary="S", logo=logo)
        found = self.page("library", q="company")
        self.assertContains(found, "Engineer, Example PLC")
        self.assertNotContains(found, "Unused")
        self.assertNotContains(self.page("library", state="draft"), "Company logo")
        self.assertNotContains(self.page("library", state="public"), "Company logo", msg_prefix="its job is a draft")

    def test_pictures_in_use_cannot_be_deleted(self):
        logo = m.Picture.objects.create(title="Logo", image=upload())
        free = m.Picture.objects.create(title="Free", image=upload())
        m.Award.objects.create(key="a", title="Prize", organisation="O", date="2026", image=logo)
        project = make_project()
        shot = m.ProjectImage.objects.create(project=project, image=upload(), alt=ALT, published=True)
        for model, item in (("picture", logo), ("projectimage", shot)):
            self.client.post(reverse(f"admin:content_{model}_delete", args=[item.pk]), {"post": "yes"})
            self.assertTrue(type(item).objects.filter(pk=item.pk).exists(), model)
        data = {"action": "delete_selected", "_selected_action": [logo.pk, free.pk], "post": "yes", "index": "0"}
        self.assertContains(self.client.post(reverse("admin:content_picture_changelist"), data), "is used by: Prize")
        self.assertEqual(m.Picture.objects.count(), 2)
        self.client.post(reverse("admin:content_picture_delete", args=[free.pk]), {"post": "yes"})
        self.assertEqual(m.Picture.objects.get(), logo)


class EnglishOnlyTests(StudioTestCase):
    """The normal state: Amharic is out of sight, and what was written stays as it is."""

    def test_nothing_in_the_dashboard_mentions_amharic(self):
        project = make_project(title_am="አዲስ")
        for url in (
            reverse("admin:index"), reverse("admin:content_project_changelist"), reverse("admin:content_highlight_changelist"),
            reverse("admin:content_picture_changelist"), reverse("admin:content_project_change", args=[project.pk]),
            reverse("admin:content_project_add"), reverse("admin:content_profile_add"), reverse("admin:content_education_add"),
            reverse("admin:content_experience_add"), reverse("admin:content_leadership_add"),
        ):
            html = self.client.get(url).content.decode()
            self.assertNotIn("_am\"", html, url)
            self.assertNotIn("Amharic", html, url)
            self.assertNotRegex(html, r"[Tt]ranslation", url)

    def test_saving_a_form_keeps_the_hidden_amharic(self):
        project = make_project(title_am="አዲስ", summary_am="ማጠቃለያ")
        address = reverse("admin:content_project_change", args=[project.pk])
        response = self.client.post(address, {**PROJECT, "title": "Another title", "slug": project.slug})
        self.assertEqual(response.status_code, 302, response.context and response.context["errors"])
        project.refresh_from_db()
        self.assertEqual((project.title, project.title_am, project.summary_am), ("Another title", "አዲስ", "ማጠቃለያ"))


class RedesignTextTests(StudioTestCase):
    def test_research_and_machine_learning_are_added_once(self):
        research = m.ResearchContent.objects.create(statement="My own statement")
        ai = m.TechnologyGroup.objects.create(key="ai", name="My AI group", published=True)
        for name in ("PyTorch", "Computer Vision"):
            m.Technology.objects.create(name=name, group=ai, exploring=True, published=True)
        call_command("apply_redesign_text", stdout=StringIO())
        research.refresh_from_db()
        ai.refresh_from_db()
        self.assertEqual((research.statement, ai.name), ("My own statement", "My AI group"))
        self.assertEqual(set(research.interests.values_list("key", flat=True)), {"computer-vision", "agriculture"})
        self.assertEqual(m.Technology.objects.get(name="PyTorch").group.key, "machine-learning")
        self.assertEqual(m.Technology.objects.get(name="Computer Vision").group, ai)

        # Later decisions in the dashboard stay.
        m.Technology.objects.filter(name="PyTorch").update(group=ai)
        research.interests.filter(key="agriculture").update(published=False)
        call_command("apply_redesign_text", stdout=StringIO())
        self.assertEqual(m.Technology.objects.get(name="PyTorch").group, ai)
        self.assertFalse(research.interests.get(key="agriculture").published)

    def test_only_untouched_texts_change(self):
        m.Highlight.objects.create(key="cgpa", value="3.85", label="Academic GPA", detail="BSc", icon="graduation")
        m.Highlight.objects.create(key="rank", value="2nd", label="My own words", detail="2026", icon="award")
        for _ in range(2):  # Running it again changes nothing more.
            call_command("apply_redesign_text", stdout=StringIO())
            labels = dict(m.Highlight.objects.values_list("key", "label"))
            self.assertEqual(labels, {"cgpa": "CGPA", "rank": "My own words"})

    def test_portrait_is_public_once_and_a_chosen_one_stays(self):
        from content.management.commands.apply_redesign_text import OLD_BIO

        required = [field.name for field in m.Profile._meta.fields if field.get_internal_type() in ("CharField", "TextField")]
        profile = m.Profile(**{name: "Text" for name in required if not name.startswith("amharic")})
        profile.about_short, profile.identities = "\n".join(OLD_BIO), "My own words"
        profile.save()
        with TemporaryDirectory() as folder:
            photo = Path(folder) / "photo.png"
            Image.new("RGB", (900, 900), "navy").save(photo)
            former = m.Picture(title="Homepage portrait", alt="At a desk", published=True)
            former.image = ContentFile(photo.read_bytes(), name="desk.png")
            former.save()
            m.Profile.objects.update(portrait=former)
            for _ in range(2):  # Running it again changes nothing more.
                call_command("apply_redesign_text", portrait=photo, stdout=StringIO())
            profile.refresh_from_db()
            former.refresh_from_db()
            self.assertEqual((len(profile.about_short.split("\n")), profile.identities), (4, "My own words"))
            self.assertIn("navy suit", self.get("profile")["portrait"]["alt"])
            self.assertEqual((former.published, former.public_token, bool(former.image)), (False, "", True))
            other = m.Picture.objects.get(title="Formal portrait")
            m.Picture.objects.filter(pk=other.pk).update(title="My choice")
            m.Profile.objects.update(portrait=other)
            call_command("apply_redesign_text", portrait=photo, stdout=StringIO())
        profile.refresh_from_db()
        self.assertEqual((profile.portrait, m.Picture.objects.count()), (other, 2))


@override_settings(STUDIO_AMHARIC=True)
class TranslationTests(StudioTestCase):
    def fields(self, response):
        return {name: form[name].value() for form in response.context["pair_forms"] for name in form.fields}

    def post(self, item, query="", **changes):
        """What a browser sends: every box, with Windows line ends."""
        url = reverse("admin:translate", args=[item._meta.model_name, item.pk]) + query
        page = self.client.get(url)
        data = {form.add_prefix(name): str(form[name].value() or "").replace("\n", "\r\n")
                for form in page.context["pair_forms"] for name in form.fields}
        return self.client.post(url, {**data, **changes})

    def test_side_by_side_editing_with_rows(self):
        project = make_project(features="One\nTwo")
        link = m.ProjectLink.objects.create(project=project, type="custom", url="https://example.com", label="Paper", visible=True)
        self.post(project, **{f"project-{project.pk}-features_am": "አንድ\r\nሁለት", f"projectlink-{link.pk}-label_am": "ጽሑፍ"})
        public = self.get("projects", "am")[0]
        self.assertEqual((public["features"], public["links"][0]["label"]), (["አንድ", "ሁለት"], "ጽሑፍ"))
        self.assertEqual(public["title"], "Project demo", "English is the fallback")
        project.refresh_from_db()
        self.assertEqual(project.amharic_state(), {"missing": ["title", "summary"], "outdated": []})
        self.assertTrue(LogEntry.objects.filter(change_message__contains="translation page").exists())

    def test_saving_unchanged_changes_nothing(self):
        project = make_project(features="One\nTwo", features_am="አንድ\nሁለት")
        m.Project.objects.filter(pk=project.pk).update(features="One\nThree")
        project.refresh_from_db()
        self.assertEqual(project.amharic_state()["outdated"], ["features"])
        self.assertEqual(self.post(project).status_code, 302)
        project.refresh_from_db()
        self.assertEqual((project.features, project.amharic_state()["outdated"]), ("One\nThree", ["features"]))

    def test_older_fingerprints_with_windows_line_ends_still_count(self):
        import hashlib

        project = make_project(features="One\nTwo", features_am="አንድ\nሁለት")
        old = hashlib.sha256(b"One\r\nTwo").hexdigest()[:16]
        project.amharic_checked["features"] = old
        self.assertNotIn("features", project.amharic_state()["outdated"])

    def test_one_text_can_be_marked_as_checked(self):
        project = make_project()
        self.post(project, **{f"checked-project-{project.pk}-title": "on"})
        project.refresh_from_db()
        self.assertEqual(project.amharic_state()["missing"], ["summary"])

    def test_mistakes_are_shown_and_nothing_is_saved(self):
        project = make_project()
        response = self.post(project, **{f"project-{project.pk}-title": "", f"project-{project.pk}-summary_am": "ማጠቃለያ"})
        self.assertContains(response, "Nothing was saved yet")
        project.refresh_from_db()
        self.assertEqual(project.summary_am, "")

    def test_review_next_goes_through_the_list(self):
        first, second = make_project("a", title="A"), make_project("b", title="B")
        m.ProjectCategory.objects.get().accept_amharic()
        response = self.post(first, "?show=missing", _next="1")
        self.assertEqual(response.url, reverse("admin:translate", args=["project", second.pk]) + "?show=missing")
        first.accept_amharic()
        response = self.post(second, "?show=missing", **{
            "_next": "1", f"checked-project-{second.pk}-title": "on", f"checked-project-{second.pk}-summary": "on",
        })
        self.assertEqual(response.url, reverse("admin:translations") + "?show=missing")

    def test_progress_is_counted(self):
        make_project()  # Title and summary, and the name of its category.
        response = self.page("translations")
        self.assertEqual((response.context["progress"]["total"], response.context["progress"]["done"]), (3, 0))
        m.Project.objects.get().accept_amharic()
        progress = self.page("translations", category="projects").context
        self.assertEqual((progress["progress"]["percent"], [part["percent"] for part in progress["by_category"]]), (66, [100, 0]))
        self.assertEqual(len(self.page("translations", show="done").context["report"]), 1)


class InboxTests(StudioTestCase):
    def test_reply_is_a_draft_and_never_claims_delivery(self):
        item = message(subject="Hi & bye?")
        page = self.page("inbox_contactmessage_change", item.pk)
        self.assertContains(page, "mailto:ada@example.com?subject=Re%3A%20Hi%20%26%20bye%3F")
        self.assertContains(page, "cannot see whether you sent it")
        item.refresh_from_db()
        self.assertEqual(item.status, "read", "opening the draft is not a reply")

    def test_buttons_change_the_status(self):
        item = message()
        url = reverse("admin:inbox_contactmessage_change", args=[item.pk])
        for button, status in (("_mark_replied", "replied"), ("_mark_archived", "archived"), ("_mark_new", "new")):
            self.assertEqual(self.client.post(url, {button: "1"}).status_code, 302)
            item.refresh_from_db()
            self.assertEqual((item.status, item.message), (status, "Private words"))

    def test_filters_and_search(self):
        message(subject="Project one", inquiry_type="freelance")
        message(subject="Thesis", inquiry_type="academic", status="archived")
        for query in ({"q": "Thesis"}, {"status__exact": "archived"}, {"inquiry_type__exact": "academic"}):
            response = self.page("inbox_contactmessage_changelist", **query)
            self.assertContains(response, "Thesis")
            self.assertNotContains(response, "Project one")
