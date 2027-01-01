"""
Builds the exact shapes in frontend/src/types/content.ts.

Every public field is written out by hand, so a new database column never becomes public by
accident. Drafts are filtered at every level. `order`, `published` and `visible` are never sent:
lists arrive already sorted and filtered.
"""
from dataclasses import dataclass

from django.db.models import Prefetch
from django.urls import reverse

from . import media, models
from .models import CASE_STUDY


@dataclass(frozen=True)
class Context:
    language: str = "en"
    # In a private preview, approved pictures that are not public yet are shown from private storage.
    preview: bool = False


def optional(**fields) -> dict:
    """Leaves out empty fields, as the frontend expects."""
    return {name: value for name, value in fields.items() if value not in (None, "", [], {}, False)}


def live(related) -> list:
    """Published items of an already loaded relation, in order."""
    return sorted((item for item in related.all() if item.published), key=lambda item: (item.order, item.pk))


def rows(related) -> list:
    return sorted(related.all(), key=lambda item: (item.order, item.pk))


def picture(image, context: Context) -> dict | None:
    if image is None or not image.published:
        return None
    if context.preview and image.folder:
        source = reverse("admin:private-image", args=[image._meta.model_name, image.pk])
    elif image.public_token:
        source = media.public_url(image.public_token, image.public_name)
    else:
        return None
    return {"src": source, "alt": image.tr("alt", context.language), **optional(caption=image.tr("caption", context.language))}


def pictures(related, context: Context) -> list[dict]:
    return [data for image in live(related) if (data := picture(image, context))]


def public_slug(project) -> str:
    return project.slug if project and project.published else ""


# --- Lists ----------------------------------------------------------------


def highlight(item, c):
    t = lambda name: item.tr(name, c.language)  # noqa: E731
    return {"id": item.key, "value": t("value"), **optional(suffix=t("suffix")), "label": t("label"),
            "detail": t("detail"), "icon": item.icon}


def named(item, c):
    return {"id": item.key, "name": item.tr("name", c.language)}


def technology(item, c):
    implied = [other.name for other in live(item.implied_by)]
    return {"name": item.name, "group": item.group.key, **optional(impliedBy=implied, exploring=item.exploring)}


def project_link(item, c):
    return {"type": item.type, "url": item.url, **optional(label=item.tr("label", c.language))}


def project(item, c):
    t = lambda name: item.tr(name, c.language)  # noqa: E731
    video = getattr(item, "video", None)
    images = [
        {**data, "device": image.device} for image in live(item.images) if (data := picture(image, c))
    ]
    return {
        "slug": item.slug,
        "title": t("title"),
        "categories": [use.category.key for use in rows(item.category_uses) if use.category.published],
        "summary": t("summary"),
        "featured": item.featured,
        "art": item.art,
        "technologies": [use.technology.name for use in rows(item.technology_uses) if use.technology.published],
        "features": item.tr_list("features", c.language),
        **optional(
            shortTitle=t("short_title"),
            achievement=t("achievement"),
            context=t("context"),
            team=t("team"),
            status=item.status,
            start=item.start,
            end=item.end,
            images=images,
            video={"url": video.url, "title": video.tr("title", c.language)} if video and video.published else None,
            links=[project_link(link, c) for link in rows(item.links) if link.visible],
            architecture=[
                {"layer": row.tr("layer", c.language), "tech": row.tech, "purpose": row.tr("purpose", c.language)}
                for row in rows(item.architecture)
            ],
            challenges=[
                {"challenge": row.tr("challenge", c.language), "response": row.tr("response", c.language)}
                for row in rows(item.challenges)
            ],
            **{name: item.tr_list(name, c.language) for name in CASE_STUDY},
        ),
    }


def experience(item, c):
    t = lambda name: item.tr(name, c.language)  # noqa: E731
    return {
        "id": item.key,
        "organisation": t("organisation"),
        "role": t("role"),
        "start": item.start,
        "end": item.end or None,
        "summary": t("summary"),
        "achievements": [
            {"text": row.tr("text", c.language), **optional(highlight=row.highlight)} for row in rows(item.achievements)
        ],
        "technologies": [use.technology.name for use in rows(item.technology_uses) if use.technology.published],
        "relatedProjects": [use.project.slug for use in rows(item.project_uses) if use.project.published],
        **optional(
            logo=picture(item.logo, c),
            website=item.website,
            employmentType=item.employment_type,
            workMode=item.work_mode,
            location=t("location"),
            certificateUrl=item.certificate_url if item.certificate_visible else "",
            nonTechnical=item.non_technical,
        ),
    }


def award(item, c):
    t = lambda name: item.tr(name, c.language)  # noqa: E731
    return {
        "id": item.key,
        "title": t("title"),
        "organisation": t("organisation"),
        "date": item.date,
        **optional(
            description=t("description"),
            relatedProject=public_slug(item.related_project),
            image=picture(item.image, c),
            certificate=picture(item.certificate, c),
            verifyUrl=item.verify_url if item.verification_visible else "",
        ),
    }


def certification(item, c):
    return {
        "id": item.key,
        "name": item.tr("name", c.language),
        "issuer": item.tr("issuer", c.language),
        "category": item.category,
        **optional(
            issued=item.issued,
            expires=item.expires,
            credentialId=item.credential_id if item.verification_visible else "",
            verifyUrl=item.verify_url if item.verification_visible else "",
            image=picture(item.image, c),
        ),
    }


def leadership(item, c):
    t = lambda name: item.tr(name, c.language)  # noqa: E731
    impact = {"value": t("impact_value"), "label": t("impact_label")} if item.impact_value else None
    return {
        "id": item.key,
        "title": t("title"),
        "organisation": t("organisation"),
        "start": item.start,
        "end": item.end or None,
        "description": t("description"),
        "theme": item.theme,
        **optional(
            impact=impact,
            activities=item.tr_list("activities", c.language),
            featured=item.featured,
            images=pictures(item.images, c),
        ),
    }


def service(item, c):
    return {"id": item.key, "title": item.tr("title", c.language), "description": item.tr("description", c.language),
            "deliverables": item.tr_list("deliverables", c.language), "icon": item.icon}


def resume(item, c):
    # `pdf` is required by the frontend, which shows no download button when it is empty.
    pdf = media.public_url(item.public_token, item.public_name) if item.public_token else ""
    return {"id": item.key, "title": item.tr("title", c.language), "description": item.tr("description", c.language),
            "path": item.path, "pdf": pdf}


def social_link(item, c):
    return {"id": item.key, "label": item.tr("label", c.language), "handle": item.handle, "url": item.url}


# --- Single records -------------------------------------------------------


def settings(item, c):
    return {
        "closingLine": item.tr("closing_line", c.language),
        "homepageProjects": item.homepage_projects,
        "otherTrainingProviders": item.tr_list("other_training_providers", c.language),
        "messageRetentionDays": item.message_retention_days,
    }


def profile(item, c):
    t = lambda name: item.tr(name, c.language)  # noqa: E731
    return {
        "fullName": t("full_name"),
        "preferredName": t("preferred_name"),
        "nativeName": t("native_name"),
        "role": t("role"),
        "headline": t("headline"),
        "identities": item.tr_list("identities", c.language),
        "languages": [
            {"name": row.tr("name", c.language), "level": row.tr("level", c.language)} for row in rows(item.languages)
        ],
        "intro": t("intro"),
        "resumeSummary": t("resume_summary"),
        "academicSummary": t("academic_summary"),
        "about": {
            "lead": t("about_lead"),
            "short": item.tr_list("about_short", c.language),
            "long": item.tr_list("about_long", c.language),
        },
        "ambition": t("ambition"),
        **optional(focus=item.focus, exploring=item.exploring),
        **optional(portrait=picture(item.portrait, c), aboutImage=picture(item.about_image, c)),
    }


def contact_information(item, c):
    return {"email": item.email, "location": item.tr("location", c.language),
            "availability": item.tr("availability", c.language) or None}


def education(item, c):
    t = lambda name: item.tr(name, c.language)  # noqa: E731
    return {
        "degree": t("degree"),
        "shortDegree": t("short_degree"),
        "university": t("university"),
        "institute": t("institute"),
        "faculty": t("faculty"),
        "start": item.start,
        "end": item.end,
        "cgpa": item.cgpa,
        "exitExam": item.exit_exam,
        "rank": t("rank"),
        "coursework": item.tr_list("coursework", c.language),
        "finalProjectSlug": public_slug(item.final_project),
        "ambition": t("ambition"),
    }


def research_item(item, c):
    return {"id": item.key, "title": item.tr("title", c.language), "description": item.tr("description", c.language)}


def research(item, c):
    return {
        "statement": item.tr("statement", c.language),
        "topics": item.tr_list("topics", c.language),
        "interests": [research_item(row, c) for row in live(item.interests)],
        "explorations": [
            {**research_item(row, c), **optional(projectSlug=public_slug(row.project))} for row in live(item.explorations)
        ],
    }


# --- Sections -------------------------------------------------------------


def _uses(name, model, *related):
    return Prefetch(name, queryset=model.objects.select_related(*related))


def project_query():
    return models.Project.objects.select_related("video").prefetch_related(
        "links", "images", "architecture", "challenges",
        _uses("category_uses", models.ProjectCategoryUse, "category"),
        _uses("technology_uses", models.ProjectTechnology, "technology"),
    )


def experience_query():
    return models.Experience.objects.select_related("logo").prefetch_related(
        "achievements",
        _uses("technology_uses", models.ExperienceTechnology, "technology"),
        _uses("project_uses", models.ExperienceProject, "project"),
    )


# Address -> (records, function for one record)
LISTS = {
    "highlights": (models.Highlight.objects.all, highlight),
    "project-categories": (models.ProjectCategory.objects.all, named),
    "projects": (project_query, project),
    # Newest first. `order` only decides between jobs that started in the same month.
    "experience": (lambda: experience_query().order_by("-start", "order", "id"), experience),
    "technology-groups": (models.TechnologyGroup.objects.all, named),
    "technologies": (
        lambda: models.Technology.objects.filter(show_in_skills=True, group__published=True)
        .select_related("group").prefetch_related("implied_by"),
        technology,
    ),
    "awards": (
        lambda: models.Award.objects.select_related("related_project", "image", "certificate"), award,
    ),
    "certifications": (lambda: models.Certification.objects.select_related("image"), certification),
    "leadership": (lambda: models.Leadership.objects.prefetch_related("images"), leadership),
    "services": (models.Service.objects.all, service),
    "resumes": (models.Resume.objects.all, resume),
    "social-links": (models.SocialLink.objects.all, social_link),
}

OBJECTS = {
    "settings": (models.WebsiteSettings.objects.all, settings),
    "profile": (
        lambda: models.Profile.objects.select_related("portrait", "about_image").prefetch_related("languages"), profile,
    ),
    "contact-information": (models.ContactInformation.objects.all, contact_information),
    "education": (lambda: models.Education.objects.select_related("final_project"), education),
    "research": (
        lambda: models.ResearchContent.objects.prefetch_related(
            "interests", _uses("explorations", models.ResearchExploration, "project")
        ),
        research,
    ),
}


def section(name: str, language: str = "en"):
    """The public content of one section, or None when a required record does not exist yet."""
    context = Context(language)
    if name in LISTS:
        records, build = LISTS[name]
        return [build(item, context) for item in records().filter(published=True)]
    records, build = OBJECTS[name]
    item = records().first()
    return build(item, context) if item else None


BUILDERS = {records().model: (records, build) for records, build in [*LISTS.values(), *OBJECTS.values()]}


def preview(item, language: str):
    """One record as visitors would see it if it were published now."""
    records, build = BUILDERS[type(item)]
    if isinstance(item, models.Technology):  # The list only holds technologies that have a group.
        return {"name": item.name, **optional(group=item.group and item.group.key, exploring=item.exploring)}
    return build(records().get(pk=item.pk), Context(language, preview=True))
