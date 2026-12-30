"""Everything counted on the first page and on the translation page. All of it comes from the database."""
from django.apps import apps
from django.conf import settings
from django.contrib.admin.models import LogEntry
from django.urls import reverse

from content.models import Project, Publishable
from content.translation import Translatable
from inbox.models import ContactMessage

# How the translation page and the content list group the items.
CATEGORIES = {
    "projects": ("Projects", {"project"}),
    "experience": ("Experience and leadership", {"experience", "leadership"}),
    "academic": ("Education and research", {"education", "researchcontent"}),
    "credentials": ("Awards, certificates and resumes", {"award", "certification", "resume"}),
    "profile": ("Profile and website", {"profile", "contactinformation", "websitesettings", "sociallink", "highlight", "service"}),
    "lists": ("Categories and technologies", {"projectcategory", "technologygroup", "technology"}),
    "media": ("Pictures", {"picture"}),
}


def content_models(base):
    return [model for model in apps.get_app_config("content").get_models() if issubclass(model, base)]


def category_of(model_name: str) -> str:
    return next((key for key, (_, names) in CATEGORIES.items() if model_name in names), "lists")


def may(request, action: str, model) -> bool:
    return request.user.has_perm(f"{model._meta.app_label}.{action}_{model._meta.model_name}")


def translation_entries() -> list[dict]:
    """One entry for each page in the dashboard that has text, with the rows inside it included."""
    found = {}
    for model in content_models(Translatable):
        if not model.translated:
            continue
        parent = getattr(model, "parent_field", None)
        for record in model.objects.select_related(*([parent] if parent else [])):
            total = sum(1 for name in model.translated if getattr(record, name).strip())
            if not total:
                continue
            target = record.parent if parent else record
            name = target._meta.model_name
            entry = found.setdefault(
                (type(target), target.pk),
                {"item": target, "kind": target._meta.verbose_name, "model": name, "category": category_of(name),
                 "missing": [], "outdated": [], "rows": [], "total": 0, "key": f"{name}:{target.pk}",
                 "url": reverse("admin:translate", args=[name, target.pk]),
                 "edit_url": reverse(f"admin:content_{name}_change", args=[target.pk])},
            )
            state = record.amharic_state()
            entry["rows"].append(record)
            entry["total"] += total
            for state_name in ("missing", "outdated"):
                for field in state[state_name]:
                    label = str(model._meta.get_field(field).verbose_name)
                    entry[state_name].append(f"{model._meta.verbose_name}: {label}" if parent else label)
    for entry in found.values():
        entry["done"] = entry["total"] - len(entry["missing"]) - len(entry["outdated"])
        entry["percent"] = percent(entry["done"], entry["total"])
    return sorted(
        found.values(),
        key=lambda entry: (not entry["outdated"], not entry["missing"], entry["kind"], str(entry["item"])),
    )


def percent(done: int, total: int) -> int:
    """Rounded down, so 100% always means nothing is left."""
    return done * 100 // total if total else 100


def translation_progress(entries: list[dict]) -> dict:
    total, done = sum(entry["total"] for entry in entries), sum(entry["done"] for entry in entries)
    return {
        "items": len(entries), "total": total, "done": done, "percent": percent(done, total),
        "missing": sum(1 for entry in entries if entry["missing"]),
        "outdated": sum(1 for entry in entries if entry["outdated"]),
        "complete": sum(1 for entry in entries if not entry["missing"] and not entry["outdated"]),
    }


def visible_translations(request) -> list[dict]:
    return [entry for entry in translation_entries() if may(request, "view", type(entry["item"]))]


def visible_log(request):
    """Everybody's changes for a superuser, your own for other editors."""
    entries = LogEntry.objects.select_related("content_type", "user").order_by("-action_time", "-id")
    return entries if request.user.is_superuser else entries.filter(user=request.user)


def _list_url(model, query: str = "") -> str:
    address = reverse(f"admin:{model._meta.app_label}_{model._meta.model_name}_changelist")
    return f"{address}?{query}" if query else address


def _stats(request, progress: dict | None) -> list[dict]:
    result = []

    def add(count, label, icon, url, tone=""):
        result.append({"count": count, "label": label, "icon": icon, "url": url, "tone": tone if count else ""})

    if may(request, "view", Project):
        published, total = Project.objects.filter(published=True).count(), Project.objects.count()
        add(total, "projects in total", "folder-kanban", _list_url(Project))
        add(published, "published projects", "globe", _list_url(Project, "published__exact=1"))
        add(total - published, "draft projects", "file-pen", _list_url(Project, "published__exact=0"), "notice")
    for name, label, icon in (
        ("Experience", "professional experiences", "briefcase"), ("Certification", "certificates", "badge-check"),
        ("Award", "awards", "trophy"), ("Technology", "technologies", "cpu"),
    ):
        model = apps.get_model("content", name)
        if may(request, "view", model):
            add(model.objects.count(), label, icon, _list_url(model))
    if may(request, "view", ContactMessage):
        unread = ContactMessage.objects.filter(status="new").count()
        add(unread, "unread messages", "inbox", _list_url(ContactMessage, "status__exact=new"), "notice")
    if progress:
        url = reverse("admin:translations")
        add(progress["missing"], "items with missing Amharic", "triangle-alert", f"{url}?show=missing", "notice")
        add(progress["outdated"], "outdated translations", "clock-alert", f"{url}?show=outdated", "notice")
    return result


def _quick_actions(request, site_url: str) -> list[dict]:
    actions = [
        ("Add New Project", "plus", "Project", "add", "admin:content_project_add"),
        ("Add Experience", "briefcase", "Experience", "add", "admin:content_experience_add"),
        ("Upload Image", "image-up", "Picture", "add", "admin:library"),
        ("Add Certificate", "badge-check", "Certification", "add", "admin:content_certification_add"),
        ("Update Profile", "user", "Profile", "change", "admin:content_profile_changelist"),
        ("Update Resume", "file-text", "Resume", "change", "admin:content_resume_changelist"),
    ]
    allowed = [
        {"label": label, "icon": icon, "url": reverse(name)}
        for label, icon, model, action, name in actions if may(request, action, apps.get_model("content", model))
    ]
    return [*allowed, {"label": "View Website", "icon": "external-link", "url": site_url, "external": True}]


def _drafts(request) -> list[dict]:
    result = []
    for model in content_models(Publishable):
        if model is Project or model.__name__.startswith("Research") or not may(request, "view", model):
            continue
        if count := model.objects.filter(published=False).count():
            name = model._meta.verbose_name if count == 1 else model._meta.verbose_name_plural
            result.append({"count": count, "label": f"draft {name}", "url": _list_url(model, "published__exact=0")})
    return result


def overview(request) -> dict:
    from django.contrib import admin

    entries = visible_translations(request) if settings.STUDIO_AMHARIC else []
    progress = translation_progress(entries) if entries else None
    projects = Project.objects.order_by("-updated_at")[:5] if may(request, "view", Project) else []
    return {
        "stats": _stats(request, progress),
        "quick_actions": _quick_actions(request, admin.site.site_url),
        "progress": progress,
        "drafts": _drafts(request),
        "recent_projects": projects,
        "log": visible_log(request)[:7],
    }
