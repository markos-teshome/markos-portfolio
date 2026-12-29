"""Numbers on the first page, and the list of Amharic texts that need attention."""
from django.apps import apps
from django.urls import reverse

from content.models import Publishable
from content.translation import Translatable
from inbox.models import ContactMessage


def content_models(base):
    return [model for model in apps.get_app_config("content").get_models() if issubclass(model, base)]


def amharic_report() -> list[dict]:
    """One entry for each page in the dashboard with missing or outdated Amharic, inner rows included."""
    found = {}
    for model in content_models(Translatable):
        if not model.translated:
            continue
        parent = getattr(model, "parent_field", None)
        for record in model.objects.select_related(*([parent] if parent else [])):
            state = record.amharic_state()
            if not (state["missing"] or state["outdated"]):
                continue
            target = record.parent if parent else record
            entry = found.setdefault(
                (type(target), target.pk),
                {"item": target, "kind": target._meta.verbose_name, "missing": [], "outdated": [], "rows": [],
                 "key": f"{target._meta.model_name}:{target.pk}",
                 "url": reverse(f"admin:content_{target._meta.model_name}_change", args=[target.pk])},
            )
            entry["rows"].append(record)
            for state_name in ("missing", "outdated"):
                for name in state[state_name]:
                    label = str(model._meta.get_field(name).verbose_name)
                    entry[state_name].append(f"{model._meta.verbose_name}: {label}" if parent else label)
    return sorted(found.values(), key=lambda entry: (not entry["outdated"], entry["kind"], str(entry["item"])))


def tiles(request) -> list[dict]:
    result = []
    if request.user.has_perm("inbox.view_contactmessage"):
        unread = ContactMessage.objects.filter(status="new").count()
        url = reverse("admin:inbox_contactmessage_changelist")
        result.append({"count": unread, "label": "unread messages", "url": f"{url}?status__exact=new"})
    for model in content_models(Publishable):
        if model.__name__.startswith("Research") or not request.user.has_perm(
            f"content.view_{model._meta.model_name}"
        ):
            continue
        drafts = model.objects.filter(published=False).count()
        if drafts:
            url = reverse(f"admin:content_{model._meta.model_name}_changelist")
            result.append({"count": drafts, "label": f"draft {model._meta.verbose_name_plural}",
                           "url": f"{url}?published__exact=0"})
    if request.user.has_perm("content.view_project"):
        report = amharic_report()
        url = reverse("admin:translations")
        for name, label in (("missing", "pages with missing Amharic"), ("outdated", "pages with outdated Amharic")):
            result.append({"count": sum(1 for entry in report if entry[name]), "label": label, "url": f"{url}?show={name}"})
    return result
