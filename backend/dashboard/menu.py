"""The sidebar. An entry is only shown to people who may open it."""
from dataclasses import dataclass

from django.apps import apps
from django.conf import settings
from django.urls import reverse


@dataclass(frozen=True)
class Item:
    label: str
    icon: str
    url: str = ""  # A page of the dashboard, by name.
    model: str = ""  # Or the list of a model, which also decides who sees the entry.
    query: str = ""
    action: str = "view"
    also: str = ""  # A second model whose pages belong to this entry.
    kind: str = "link"


MENU = (
    ("Overview", (
        Item("Dashboard", "layout-dashboard", "index"),
        Item("View Portfolio", "external-link", kind="site"),
        Item("Recent Activity", "history", "activity"),
    )),
    ("Personal Brand", (
        Item("Profile", "user", model="content.Profile"),
        Item("Contact Information", "mail", model="content.ContactInformation"),
        Item("Social Links", "share-2", model="content.SocialLink"),
        Item("Website Settings", "settings", model="content.WebsiteSettings"),
        Item("Professional Highlights", "sparkles", model="content.Highlight"),
    )),
    ("Project Management", (
        Item("All Projects", "folder-kanban", model="content.Project"),
        Item("Add Project", "plus", "content_project_add", model="content.Project", action="add"),
        Item("Project Categories", "tags", model="content.ProjectCategory"),
        Item("Technologies", "cpu", model="content.Technology"),
        Item("Technology Groups", "layers", model="content.TechnologyGroup"),
        Item("Project Screenshots", "images", model="content.ProjectImage"),
    )),
    ("Professional Experience", (
        Item("Jobs", "briefcase", model="content.Experience"),
        Item("Leadership Roles", "users", model="content.Leadership"),
    )),
    ("Academic", (
        Item("Education", "graduation-cap", model="content.Education"),
        Item("Research Interests", "microscope", model="content.ResearchContent"),
        Item("Awards", "trophy", model="content.Award"),
        Item("Certifications", "badge-check", model="content.Certification"),
        Item("Resumes", "file-text", model="content.Resume"),
    )),
    ("Media", (
        Item("Pictures", "image", "library", "content.Picture", "kind=picture", also="content.Picture"),
        Item("Project Gallery", "images", "library", "content.ProjectImage", "kind=projectimage"),
        Item("Leadership Photos", "users", "library", "content.LeadershipImage", "kind=leadershipimage",
             also="content.LeadershipImage"),
    )),
    ("Communication", (Item("Contact Inbox", "inbox", model="inbox.ContactMessage"),)),
    ("Content Management", (
        Item("Services", "wrench", model="content.Service"),
        Item("All Content", "file-pen", "all-content"),
        Item("Amharic Translations", "languages", "translations"),
        Item("Missing Translations", "triangle-alert", "translations", query="show=missing"),
        Item("Outdated Translations", "clock-alert", "translations", query="show=outdated"),
    )),
    ("Account", (
        Item("Dashboard Users", "user-cog", model="auth.User"),
        Item("Permission Groups", "lock", model="auth.Group"),
        Item("Account Security", "shield-check", "two_factor:profile"),
        Item("Change Password", "key-round", "password_change"),
        Item("Log Out", "log-out", kind="logout"),
    )),
)
# Open the first time. Afterwards the browser remembers what you opened and closed.
OPEN_AT_FIRST = {"Overview", "Project Management"}
AMHARIC_PAGE = "translations"  # Only listed when settings.STUDIO_AMHARIC is on.
CONTENT_PAGES = {"all-content", "translations"}


def model_url(label: str) -> str:
    app, name = label.lower().split(".")
    return reverse(f"admin:{app}_{name}_changelist")


def _match(request, address: str, query: str = "") -> tuple[int, int]:
    """How precisely an address describes the current page. (0, 0) is not at all."""
    path = request.path
    if path != address and (address == reverse("admin:index") or not path.startswith(address)):
        return (0, 0)
    pairs = [pair.split("=") for pair in query.split("&") if pair]
    if any(request.GET.get(name) != value for name, value in pairs):
        return (0, 0)
    return (len(address), len(pairs))


def _entry(request, item: Item, site) -> dict | None:
    user = request.user
    entry = {"label": item.label, "icon": item.icon, "kind": item.kind, "current": False, "score": (0, 0), "count": 0}
    if item.url == AMHARIC_PAGE and not settings.STUDIO_AMHARIC:
        return None
    if item.kind == "logout":
        return entry
    if item.kind == "site":
        return {**entry, "url": site.site_url}
    if item.model:
        app, name = item.model.lower().split(".")
        if not user.has_perm(f"{app}.{item.action}_{name}"):
            return None
    elif item.url in CONTENT_PAGES and not user.has_module_perms("content"):
        return None
    if item.url:
        address = reverse(item.url if ":" in item.url else f"admin:{item.url}")
    else:
        address = model_url(item.model)
    scores = [_match(request, address, item.query)]
    if item.also:
        scores.append(_match(request, model_url(item.also)))
    if item.model == "inbox.ContactMessage":
        entry["count"] = apps.get_model(item.model).objects.filter(status="new").count()
    return {**entry, "url": f"{address}?{item.query}" if item.query else address, "score": max(scores)}


def build_menu(request, site) -> list[dict]:
    groups = []
    for heading, items in MENU:
        entries = [entry for item in items if (entry := _entry(request, item, site))]
        if entries:
            groups.append({"name": heading, "items_list": entries, "open": heading in OPEN_AT_FIRST})

    known = {item.model.lower() for _, items in MENU for item in items}
    others = [  # A model added later still shows up.
        {"label": model["name"], "icon": "list", "kind": "link", "url": model["admin_url"], "current": False,
         "score": _match(request, model["admin_url"]), "count": 0}
        for app in site._build_app_dict(request).values() for model in app["models"]
        if model["admin_url"] and model["model"]._meta.label_lower not in known
    ]
    if others:
        groups.append({"name": "Other", "items_list": others, "open": True})

    best = max((entry for group in groups for entry in group["items_list"]), key=lambda entry: entry["score"], default=None)
    if best and best["score"] > (0, 0):
        best["current"] = True
        next(group for group in groups if best in group["items_list"])["open"] = True
    for index, group in enumerate(groups):
        group["id"] = f"menu-{index}"
        group["count"] = sum(entry["count"] for entry in group["items_list"])
    return groups
