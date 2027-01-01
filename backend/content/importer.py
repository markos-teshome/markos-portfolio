"""
Brings the content of the React source into the database. Only adds records that do not exist
yet, matched by ID, so edits made in the dashboard are never overwritten.
"""
from collections import Counter

from django.core.exceptions import ValidationError
from django.db import models as db

from . import models as m
from .models import CASE_STUDY
from .translation import LinesField

SECTIONS = {
    "settings", "profile", "contact", "highlights", "categories", "projects", "experience", "education",
    "technologyGroups", "technologies", "awards", "certifications", "leadership", "services", "resumes",
    "socialLinks", "research",
}
CONTROLS = {"published", "order", "visible"}


class Report:
    def __init__(self):
        self.added, self.kept, self.notes = Counter(), Counter(), []
        self.translated = 0

    def note(self, text):
        self.notes.append(text)


class Source:
    """One record of the export with its Amharic. Remembers what was read, to report the rest."""

    def __init__(self, path, data, amharic, report):
        self.path, self.data, self.report = path, dict(data), report
        self.amharic = dict(amharic or {})
        self.unread, self.unread_amharic = set(self.data), set(self.amharic)

    def get(self, name, default=None):
        self.unread.discard(name)
        return self.data.get(name, default)

    def translation(self, name):
        self.unread_amharic.discard(name)
        return self.amharic.get(name)

    def fill(self, record, names):
        """Copies fields, given as {"database_field": "exportedName"}."""
        for field_name, exported in names.items():
            value, amharic = self.get(exported), self.translation(exported)
            as_lines = isinstance(record._meta.get_field(field_name), LinesField)
            if value is not None:
                setattr(record, field_name, "\n".join(value) if as_lines else value)
            if amharic is None:
                continue
            if field_name not in record.translated or value is None:
                self.report.note(f"{self.path}.{exported}: Amharic without a matching English field, not imported.")
                continue
            if as_lines and len(amharic) != len(value):
                self.report.note(f"{self.path}.{exported}: Amharic has {len(amharic)} lines, English {len(value)}. Not imported.")
                continue
            setattr(record, f"{field_name}_am", "\n".join(amharic) if as_lines else amharic)
            self.report.translated += 1

    def child(self, name) -> "Source":
        return Source(f"{self.path}.{name}", self.get(name) or {}, self.translation(name), self.report)

    def children(self, name) -> "list[Source]":
        return read_list(f"{self.path}.{name}", self.get(name) or [], self.translation(name), self.report)

    def finish(self):
        for name in sorted(self.unread - CONTROLS):
            self.report.note(f"{self.path}.{name}: this field is not supported and was not imported.")
        for name in sorted(self.unread_amharic):
            self.report.note(f"{self.path}.{name}: Amharic was not used.")


def read_list(path, items, amharic, report):
    """Amharic lists are keyed by id, slug or name, or are in the same order as the English."""
    if isinstance(amharic, list):
        if len(amharic) != len(items):
            report.note(f"{path}: Amharic has {len(amharic)} rows, English {len(items)}. Not imported.")
            amharic = [None] * len(items)
        return [Source(f"{path}.{i}", item, amharic[i], report) for i, item in enumerate(items)]
    amharic = dict(amharic or {})
    ids = [item.get("slug") or item.get("id") or item.get("name") or str(i) for i, item in enumerate(items)]
    for repeated in [name for name, count in Counter(ids).items() if count > 1]:
        raise ValidationError(f"{path}: the ID “{repeated}” is used more than once.")
    sources = [Source(f"{path}.{name}", item, amharic.pop(name, None), report) for name, item in zip(ids, items)]
    for name in amharic:
        report.note(f"{path}.{name}: Amharic for an item that does not exist.")
    return sources


class Importer:
    def __init__(self, export):
        self.english, self.amharic = export["english"], export.get("amharic") or {}
        self.report = Report()

    def run(self) -> Report:
        for name in sorted(SECTIONS - set(self.english)):
            self.report.note(f"{name}: missing from the export.")
        for name in sorted((set(self.english) | set(self.amharic)) - SECTIONS):
            self.report.note(f"{name}: this section is not supported and was not imported.")
        # Items come after the ones they refer to.
        self.simple("categories", m.ProjectCategory, {"name": "name"})
        self.simple("technologyGroups", m.TechnologyGroup, {"name": "name"})
        self.technologies()
        self.projects()
        self.experience()
        self.simple("highlights", m.Highlight, same("value", "suffix", "label", "detail", "icon"))
        self.simple("services", m.Service, same("title", "description", "deliverables", "icon"))
        self.simple("socialLinks", m.SocialLink, same("label", "handle", "url"))
        self.resumes()
        self.awards()
        self.certifications()
        self.leadership()
        self.single_records()
        return self.report

    # --- Helpers ---

    def items(self, section):
        return read_list(section, self.english.get(section) or [], self.amharic.get(section), self.report)

    def save(self, record, path):
        try:
            record.full_clean()
        except ValidationError as error:
            details = "; ".join(f"{name}: {' '.join(texts)}" for name, texts in error.message_dict.items())
            raise ValidationError(f"{path}: {details}") from error
        record.save()
        self.report.added[record._meta.object_name] += 1
        return record

    def exists(self, model, **lookup):
        if model.objects.filter(**lookup).exists():
            self.report.kept[model._meta.object_name] += 1
            return True
        return False

    def publishable(self, model, item, position, names, **extra):
        """In the export, a missing `published` means public, as on the current website."""
        record = model(published=item.get("published", True) is not False, order=(position + 1) * 10, **extra)
        item.fill(record, names)
        return record

    def simple(self, section, model, names):
        for position, item in enumerate(self.items(section)):
            if not self.exists(model, key=item.get("id")):
                self.save(self.publishable(model, item, position, names, key=item.get("id")), item.path)
                item.finish()

    def related(self, model, item, name, **lookup):
        value = item.get(name)
        if not value:
            return None
        field = "slug" if model is m.Project else "key"
        found = model.objects.filter(**{field: value}).first()
        if not found:
            self.report.note(f"{item.path}.{name}: “{value}” does not exist, so the reference was left empty.")
        return found

    def no_images(self, item, *names):
        """Files are uploaded in the dashboard, where they are checked and need a description."""
        for name in names:
            if item.get(name):
                self.report.note(f"{item.path}.{name}: pictures are not imported. Upload them in the dashboard.")
            item.translation(name)

    def technology(self, name):
        found = m.Technology.objects.filter(name=name).first()
        if found:
            return found
        # Named on a project but not in the skills list, so it stays out of the skills section.
        last = m.Technology.objects.aggregate(last=db.Max("order"))["last"] or 0
        return self.save(m.Technology(name=name, published=True, show_in_skills=False, order=last + 10), f"technologies.{name}")

    # --- Sections ---

    def technologies(self):
        implied = []
        for position, item in enumerate(self.items("technologies")):
            if self.exists(m.Technology, name=item.get("name")):
                continue
            record = self.publishable(m.Technology, item, position, same("name", "exploring"))
            record.group = self.related(m.TechnologyGroup, item, "group")
            implied.append((self.save(record, item.path), item.get("impliedBy") or []))
            item.finish()
        for record, names in implied:
            record.implied_by.set([self.technology(name) for name in names])

    def projects(self):
        names = {**same("slug", "title", "summary", "featured", "art", "features", "achievement", "context", "status",
                        "start", "end", "team", *CASE_STUDY), "short_title": "shortTitle"}
        for position, item in enumerate(self.items("projects")):
            if self.exists(m.Project, slug=item.get("slug")):
                continue
            project = self.save(self.publishable(m.Project, item, position, names), item.path)
            for key in item.get("categories") or []:
                category = m.ProjectCategory.objects.filter(key=key).first()
                if category:
                    self.save(m.ProjectCategoryUse(project=project, category=category), item.path)
                else:
                    self.report.note(f"{item.path}.categories: “{key}” does not exist.")
            for name in item.get("technologies") or []:
                self.save(m.ProjectTechnology(project=project, technology=self.technology(name)), item.path)
            for row in sorted(item.children("links"), key=lambda row: row.get("order", 10**6)):
                link = m.ProjectLink(project=project, visible=row.get("visible", True) is not False)
                row.fill(link, same("type", "url", "label"))
                self.save(link, row.path)
                row.finish()
            for row in item.children("architecture"):
                self.row(m.ProjectArchitecture(project=project), row, "layer", "tech", "purpose")
            for row in item.children("challenges"):
                self.row(m.ProjectChallenge(project=project), row, "challenge", "response")
            if item.data.get("video"):
                self.row(m.ProjectVideo(project=project, published=True), item.child("video"), "url", "title")
            item.get("video")
            self.no_images(item, "images")
            item.finish()

    def row(self, record, source, *names):
        source.fill(record, same(*names))
        self.save(record, source.path)
        source.finish()

    def experience(self):
        names = {**same("organisation", "website", "role", "location", "start", "end", "summary"),
                 "employment_type": "employmentType", "work_mode": "workMode", "certificate_url": "certificateUrl",
                 "non_technical": "nonTechnical"}
        for position, item in enumerate(self.items("experience")):
            if self.exists(m.Experience, key=item.get("id")):
                continue
            record = self.publishable(m.Experience, item, position, names, key=item.get("id"))
            # The local site shows a certificate link whenever it is filled in, so it was approved.
            record.certificate_visible = bool(record.certificate_url)
            role = self.save(record, item.path)
            for row in item.children("achievements"):
                self.row(m.ExperienceAchievement(experience=role), row, "text", "highlight")
            for name in item.get("technologies") or []:
                self.save(m.ExperienceTechnology(experience=role, technology=self.technology(name)), item.path)
            for slug in item.get("relatedProjects") or []:
                project = m.Project.objects.filter(slug=slug).first()
                if project:
                    self.save(m.ExperienceProject(experience=role, project=project), item.path)
                else:
                    self.report.note(f"{item.path}.relatedProjects: “{slug}” does not exist.")
            self.no_images(item, "logo")
            item.finish()

    def resumes(self):
        for position, item in enumerate(self.items("resumes")):
            key = item.get("id")
            if self.exists(m.Resume, key=key):
                continue
            record = self.publishable(m.Resume, item, position, same("title", "description"), key=key)
            if item.get("path") != record.path:
                self.report.note(f"{item.path}.path: expected {record.path}.")
            item.get("pdf")  # A file name only. PDFs are uploaded and approved in the dashboard.
            self.save(record, item.path)
            item.finish()

    def awards(self):
        for position, item in enumerate(self.items("awards")):
            if self.exists(m.Award, key=item.get("id")):
                continue
            names = {**same("title", "organisation", "date", "description"), "verify_url": "verifyUrl"}
            record = self.publishable(m.Award, item, position, names, key=item.get("id"))
            record.verification_visible = bool(record.verify_url)
            record.related_project = self.related(m.Project, item, "relatedProject")
            self.no_images(item, "image", "certificate")
            self.save(record, item.path)
            item.finish()

    def certifications(self):
        names = {**same("name", "issuer", "category", "issued", "expires"), "credential_id": "credentialId",
                 "verify_url": "verifyUrl"}
        for position, item in enumerate(self.items("certifications")):
            if self.exists(m.Certification, key=item.get("id")):
                continue
            record = self.publishable(m.Certification, item, position, names, key=item.get("id"))
            record.verification_visible = bool(record.verify_url or record.credential_id)
            self.no_images(item, "image")
            self.save(record, item.path)
            item.finish()

    def leadership(self):
        names = same("title", "organisation", "start", "end", "description", "activities", "theme", "featured")
        for position, item in enumerate(self.items("leadership")):
            if self.exists(m.Leadership, key=item.get("id")):
                continue
            record = self.publishable(m.Leadership, item, position, names, key=item.get("id"))
            impact = item.child("impact")
            impact.fill(record, {"impact_value": "value", "impact_label": "label"})
            impact.finish()
            self.no_images(item, "images")
            self.save(record, item.path)
            item.finish()

    def single(self, section, model):
        """The source of a one-record section, or None when the record already exists."""
        if section not in self.english or self.exists(model, pk=1):
            return None
        return Source(section, self.english[section], self.amharic.get(section), self.report)

    def single_records(self):
        if item := self.single("settings", m.WebsiteSettings):
            self.row_with(m.WebsiteSettings(), item, {
                "closing_line": "closingLine", "homepage_projects": "homepageProjects",
                "other_training_providers": "otherTrainingProviders",
            })
        if item := self.single("contact", m.ContactInformation):
            self.row_with(m.ContactInformation(), item, same("email", "location", "availability"))
        if item := self.single("education", m.Education):
            record = m.Education(final_project=self.related(m.Project, item, "finalProjectSlug"))
            self.row_with(record, item, {
                **same("degree", "university", "institute", "faculty", "start", "end", "cgpa", "rank", "coursework", "ambition"),
                "short_degree": "shortDegree", "exit_exam": "exitExam",
            })
        if item := self.single("profile", m.Profile):
            record = m.Profile()
            about = item.child("about")
            about.fill(record, {"about_lead": "lead", "about_short": "short", "about_long": "long"})
            about.finish()
            languages = item.children("languages")
            self.no_images(item, "aboutImage", "portrait")
            self.row_with(record, item, {
                **same("role", "headline", "identities", "intro", "ambition", "focus", "exploring"),
                "full_name": "fullName", "preferred_name": "preferredName", "native_name": "nativeName",
                "resume_summary": "resumeSummary", "academic_summary": "academicSummary",
            })
            for row in languages:
                self.row(m.ProfileLanguage(profile=record), row, "name", "level")
        if item := self.single("research", m.ResearchContent):
            record = m.ResearchContent()
            interests, explorations = item.children("interests"), item.children("explorations")
            self.row_with(record, item, same("statement", "topics"))
            for position, row in enumerate(interests):
                self.save(self.publishable(m.ResearchInterest, row, position, same("title", "description"),
                                           research=record, key=row.get("id")), row.path)
                row.finish()
            for position, row in enumerate(explorations):
                entry = self.publishable(m.ResearchExploration, row, position, same("title", "description"),
                                         research=record, key=row.get("id"))
                entry.project = self.related(m.Project, row, "projectSlug")
                self.save(entry, row.path)
                row.finish()

    def row_with(self, record, item, names):
        item.fill(record, names)
        self.save(record, item.path)
        item.finish()


def same(*names):
    return {name: name for name in names}
