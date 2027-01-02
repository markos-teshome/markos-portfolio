"""Private pages. The admin site only calls them for staff who passed two-factor sign-in."""
import re
from io import BytesIO
from pathlib import Path
from urllib.parse import urlencode

from django import forms
from django.apps import apps
from django.conf import settings
from django.contrib import admin, messages
from django.core.cache import cache
from django.core.exceptions import PermissionDenied, ValidationError
from django.core.paginator import Paginator
from django.db import transaction
from django.db.models import TextField
from django.forms import modelform_factory
from django.http import FileResponse, Http404, HttpResponse
from django.shortcuts import get_object_or_404, redirect
from django.template.response import TemplateResponse
from django.urls import reverse
from django.utils.crypto import salted_hmac
from django.utils.html import format_html, format_html_join
from rest_framework.throttling import BaseThrottle
from two_factor.views import LoginView

from content import serializers
from content.media import public_widths
from content.models import LeadershipImage, Picture, ProjectImage, Resume
from content.publishing import blockers, notices
from content.storage import private_files
from content.translation import LinesField, Translatable, same_newlines

from .overview import CATEGORIES, content_models, may, translation_progress, visible_log, visible_translations

IMAGE_MODELS = {model._meta.model_name: model for model in (Picture, ProjectImage, LeadershipImage)}
MAX_FILES = 20


class ThrottledLoginView(LoginView):
    """Slows down password and code guessing."""

    def post(self, *args, **kwargs):
        address = BaseThrottle().get_ident(self.request)
        key = f"login:{salted_hmac('login-rate', address, algorithm='sha256').hexdigest()}"
        cache.add(key, 0, timeout=15 * 60)
        try:
            attempts = cache.incr(key)
        except ValueError:  # Expired between the two calls.
            attempts = 1
        if attempts > settings.LOGIN_ATTEMPTS:
            return HttpResponse("Too many attempts. Wait 15 minutes and try again.", status=429, content_type="text/plain")
        return super().post(*args, **kwargs)


def _may(request, action, model):
    if not may(request, action, model):
        raise PermissionDenied


def _page(request, template, title, **context):
    return TemplateResponse(request, template, {**admin.site.each_context(request), "title": title, **context})


def connection(request):
    """
    Helps to set TRUSTED_PROXIES. Hosting providers rarely document how many proxies they use, and a
    number that is too high would let visitors invent an address and escape the limits.
    """
    header = request.META.get("HTTP_X_FORWARDED_FOR", "")
    entries = [part.strip() for part in header.split(",") if part.strip()]
    lines = [
        f"TRUSTED_PROXIES is {settings.REST_FRAMEWORK['NUM_PROXIES']}.",
        f"With it, the server takes this as your address: {BaseThrottle().get_ident(request)}",
        "", "Addresses received, counted from the right:",
        *[f"  {number}. {entry}" for number, entry in reversed(list(enumerate(reversed(entries), 1)))],
        "", "Look up your own address, for example with a search for “what is my ip”.",
        "TRUSTED_PROXIES must be the number in front of it. If it is not in the list, leave 1.",
    ]
    response = HttpResponse("\n".join(lines), content_type="text/plain; charset=utf-8")
    response["Cache-Control"] = "no-store, private"
    return response


def activity(request):
    entries = Paginator(visible_log(request), 40).get_page(request.GET.get("page"))
    return _page(request, "dashboard/activity.html", "Recent activity", entries=entries)


# --- All content ----------------------------------------------------------


def all_content(request):
    """Every item with its state, and the search box at the top of each page."""
    query, chosen = request.GET.get("q", "").strip()[:100], request.GET.get("category")
    entries = []
    for name, (_, names) in CATEGORIES.items():
        if chosen in CATEGORIES and chosen != name:
            continue
        for model in content_models(Translatable):
            if model._meta.model_name not in names or not may(request, "view", model):
                continue
            records = model.objects.all()
            model_admin = admin.site.get_model_admin(model)
            if query and model_admin.search_fields:
                records, _ = model_admin.get_search_results(request, records, query)
            elif query:
                records = [record for record in records if query.lower() in str(record).lower()]
            entries += [
                {"item": record, "kind": model._meta.verbose_name, "published": getattr(record, "published", True),
                 "always": not hasattr(record, "published"), "updated_at": record.updated_at,
                 "url": reverse(f"admin:content_{model._meta.model_name}_change", args=[record.pk])}
                for record in records
            ]
    if query:
        entries = list({entry["url"]: entry for entry in entries}.values())
    else:
        entries.sort(key=lambda entry: entry["updated_at"], reverse=True)
    return _page(
        request, "dashboard/all_content.html", f"Search: {query}" if query else "All content",
        entries=Paginator(entries, 50).get_page(request.GET.get("page")), query=query, chosen=chosen,
        categories=[(key, label) for key, (label, _) in CATEGORIES.items()],
    )


# --- Translations ---------------------------------------------------------

SHOW = {
    "missing": lambda entry: entry["missing"],
    "outdated": lambda entry: entry["outdated"],
    "done": lambda entry: not entry["missing"] and not entry["outdated"],
}


def _filtered(request, entries):
    show, chosen = request.GET.get("show"), request.GET.get("category")
    if chosen in CATEGORIES:
        entries = [entry for entry in entries if entry["category"] == chosen]
    if show in SHOW:
        entries = [entry for entry in entries if SHOW[show](entry)]
    return entries


def _filter_query(request, **changes) -> str:
    values = {name: request.GET.get(name, "") for name in ("show", "category")} | changes
    query = urlencode({name: value for name, value in values.items() if value})
    return f"?{query}" if query else ""


def translations(request):
    entries = visible_translations(request)
    if request.method == "POST":
        entry = next((entry for entry in entries if entry["key"] == request.POST.get("item")), None)
        if entry:
            _may(request, "change", type(entry["item"]))
            for row in entry["rows"]:
                row.accept_amharic()
            admin.site.get_model_admin(type(entry["item"])).log_change(request, entry["item"], "Amharic marked as checked.")
            messages.success(request, f"The Amharic of “{entry['item']}” is marked as checked.")
        return redirect(request.get_full_path())
    by_category = [
        {"key": key, "label": label, "current": request.GET.get("category") == key,
         "url": _filter_query(request, category=key) or "?",
         **translation_progress([entry for entry in entries if entry["category"] == key])}
        for key, (label, _) in CATEGORIES.items() if any(entry["category"] == key for entry in entries)
    ]
    progress = translation_progress(entries)
    chosen = request.GET.get("category")
    counts = translation_progress([entry for entry in entries if chosen not in CATEGORIES or entry["category"] == chosen])
    show = request.GET.get("show", "")
    filters = [
        {"label": label, "count": count, "current": show == key, "url": _filter_query(request, show=key) or "?"}
        for key, label, count in (
            ("", "All", counts["items"]), ("missing", "Missing", counts["missing"]),
            ("outdated", "Outdated", counts["outdated"]), ("done", "Complete", counts["complete"]),
        )
    ]
    return _page(
        request, "dashboard/translations.html", "Amharic translations", report=_filtered(request, entries),
        progress=progress, by_category=by_category, filters=filters, query=_filter_query(request),
        all_categories=_filter_query(request, category="") or "?", chosen=chosen,
    )


def _pair_form(record, data=None):
    """English and Amharic of one record, with the checks of the model."""
    names = [name for name in record.translated if getattr(record, name).strip() or getattr(record, f"{name}_am").strip()]
    form_class = modelform_factory(
        type(record), fields=[column for name in names for column in (name, f"{name}_am")],
        formfield_callback=_text_box,
    )
    form = form_class(data, instance=record, prefix=f"{record._meta.model_name}-{record.pk}")
    state = record.amharic_state()
    form.pairs = [
        {"label": record._meta.get_field(name).verbose_name, "english": form[name], "amharic": form[f"{name}_am"],
         "name": name, "check": f"checked-{form.prefix}-{name}",
         "state": next((key for key in ("missing", "outdated") if name in state[key]), "done")}
        for name in names
    ]
    return form


def _text_box(field, **kwargs):
    long = isinstance(field, TextField)
    rows = 7 if isinstance(field, LinesField) else 4 if long else 2
    attrs = {"rows": rows, "class": "translation-box"} | ({"lang": "am"} if field.name.endswith("_am") else {})
    form_field = field.formfield(widget=forms.Textarea(attrs=attrs), **kwargs)
    form_field.has_changed = lambda initial, data: same_newlines(initial or "") != same_newlines(data or "")
    if field.name.startswith("suffix"):
        form_field.strip = False
    if not long:
        clean = form_field.clean  # One line in the database, so one line here.
        form_field.clean = lambda value: clean(re.sub(r"[\r\n]+", " ", value or ""))
    return form_field


def translate(request, model, pk):
    """English and Amharic side by side for one item and the rows inside it."""
    entries = visible_translations(request)
    entry = next((entry for entry in entries if entry["key"] == f"{model}:{pk}"), None)
    if entry is None:
        raise Http404
    item = entry["item"]
    data = request.POST if request.method == "POST" else None
    if data is not None:
        _may(request, "change", type(item))
    rows = [row for row in entry["rows"] if may(request, "change" if data is not None else "view", type(row))]
    pair_forms = [_pair_form(row, data) for row in rows]
    if data is not None and all([form.is_valid() for form in pair_forms]):
        with transaction.atomic():
            changed = [form for form in pair_forms if form.has_changed()]
            for form in changed:
                form.save()
            checked = 0
            for form in pair_forms:
                names = [pair["name"] for pair in form.pairs if pair["check"] in data]
                form.instance.accept_amharic(names)
                checked += len(names)
            if changed or checked:
                admin.site.get_model_admin(type(item)).log_change(request, item, "Texts edited on the translation page.")
        messages.success(request, f"“{item}” is saved." if changed or checked else "Nothing was changed.")
        if "_next" in data:
            # The entries were read before saving, so the order the editor was looking at is kept.
            waiting = [other for other in _filtered(request, entries) if other["missing"] or other["outdated"]]
            place = next((index for index, other in enumerate(waiting) if other["key"] == entry["key"]), -1)
            following = [other for other in waiting[place + 1:] + waiting[: max(place, 0)] if other["key"] != entry["key"]]
            if following:
                return redirect(following[0]["url"] + _filter_query(request))
            messages.info(request, "There is nothing else to review in this list.")
            return redirect(reverse("admin:translations") + _filter_query(request))
        return redirect(request.get_full_path())
    return _page(
        request, "dashboard/translate.html", f"Translate: {item}", item=item, entry=entry, pair_forms=pair_forms,
        may_change=may(request, "change", type(item)), query=_filter_query(request),
        published=getattr(item, "published", True), errors=any(form.errors for form in pair_forms),
        form_errors=[error for form in pair_forms for error in form.non_field_errors()],
        previewable=type(item) in serializers.BUILDERS,
    )


# --- Media library --------------------------------------------------------


def _upload(request, model, owners):
    """Several pictures at once. They all start as private drafts."""
    _may(request, "add", model)
    owner = None
    if owners is not None:
        _may(request, "change", owners.model)
        owner = owners.filter(pk=request.POST.get("owner") or None).first() if request.POST.get("owner", "").isdigit() else None
        if owner is None:
            messages.error(request, f"Choose which {owners.model._meta.verbose_name} the pictures belong to.")
            return
    files = request.FILES.getlist("files")
    if not 0 < len(files) <= MAX_FILES:
        messages.error(request, f"Choose between 1 and {MAX_FILES} pictures.")
        return
    done = 0
    for file in files:
        image = model(image=file)
        if owner:
            setattr(image, model.parent_field, owner)
        else:
            image.title = Path(file.name).stem[:120] or "Picture"
        if model is ProjectImage and request.POST.get("device") in ProjectImage.Device.values:
            image.device = request.POST["device"]
        try:
            image.full_clean()
        except ValidationError as error:
            messages.error(request, f"{file.name}: {' '.join(error.messages)}")
            continue
        image.save()
        admin.site.get_model_admin(model).log_addition(request, image, "Uploaded in the media library.")
        done += 1
    if done:
        messages.success(
            request, f"{done} uploaded as private draft(s). Describe each one and tick “published” when it may be shown."
        )


def library(request):
    kinds = {name: model for name, model in IMAGE_MODELS.items() if may(request, "view", model)}
    if not kinds:
        raise PermissionDenied
    kind = request.GET.get("kind") if request.GET.get("kind") in kinds else next(iter(kinds))
    model = kinds[kind]
    owners = model._meta.get_field(model.parent_field).related_model.objects.all() if model.parent_field else None
    if request.method == "POST":
        _upload(request, model, owners)
        return redirect(request.get_full_path())

    query, state = request.GET.get("q", "").strip()[:100], request.GET.get("state", "")
    records = model.objects.select_related(*model.media_owners).order_by("-created_at", "-pk")
    if query:
        records, _ = admin.site.get_model_admin(model).get_search_results(request, records, query)
    if state in ("published", "draft"):
        records = records.filter(published=state == "published")
    elif state in ("public", "private"):
        records = records.filter(public_token="") if state == "private" else records.exclude(public_token="")
    page = Paginator(records, 24).get_page(request.GET.get("page"))
    for image in page:
        image.edit_url = reverse(f"admin:content_{kind}_change", args=[image.pk])
        image.file_url = reverse("admin:private-image", args=[kind, image.pk])
        image.links = [
            {"label": str(user), "url": reverse(f"admin:content_{user._meta.model_name}_change", args=[user.pk])}
            for user in image.used_by() if may(request, "view", type(user))
        ]
    return _page(
        request, "dashboard/library.html", "Media library", kind=kind, page=page, query=query, state=state,
        tabs=[(name, other._meta.verbose_name_plural.capitalize(), other.objects.count()) for name, other in kinds.items()],
        states=(("", "Any state"), ("published", "Published"), ("draft", "Draft"), ("public", "Public now"), ("private", "Private now")),
        owners=owners, owner_name=owners and owners.model._meta.verbose_name, devices=ProjectImage.Device.choices,
        may_add=may(request, "add", model), max_files=MAX_FILES, list_url=reverse(f"admin:content_{kind}_changelist"),
    )


# --- Preview --------------------------------------------------------------


def _readable(name: str) -> str:
    return "".join(f" {letter.lower()}" if letter.isupper() else letter for letter in name).capitalize()


def _render(value):
    """Content as plain, escaped HTML. It is a check of what will be public, not of the design."""
    if isinstance(value, dict):
        if "src" in value:
            return format_html(
                '<figure><img src="{}" alt="{}"><figcaption>{} <em>{}</em></figcaption></figure>',
                value["src"], value["alt"], value.get("caption", ""), value["alt"],
            )
        rows = ((_readable(key), _render(inner)) for key, inner in value.items())
        return format_html("<dl>{}</dl>", format_html_join("", "<dt>{}</dt><dd>{}</dd>", rows))
    if isinstance(value, list):
        return format_html("<ul>{}</ul>", format_html_join("", "<li>{}</li>", ((_render(item),) for item in value)))
    if value is None:
        return "Current / empty"
    if isinstance(value, bool):
        return "Yes" if value else "No"
    if isinstance(value, str) and value.startswith("https://"):
        return format_html('<a href="{}" target="_blank" rel="noreferrer noopener">{}</a>', value, value)
    return str(value)


def preview(request, model, pk):
    try:
        content_model = apps.get_model("content", model)
    except LookupError as error:
        raise Http404 from error
    if content_model not in serializers.BUILDERS:
        raise Http404
    _may(request, "view", content_model)
    item = get_object_or_404(content_model, pk=pk)
    language = "am" if settings.STUDIO_AMHARIC and request.GET.get("lang") == "am" else "en"
    publishable = hasattr(item, "published")
    context = {
        **admin.site.each_context(request),
        "title": f"Preview: {item}",
        "item": item,
        "opts": content_model._meta,
        "language": language,
        "show_amharic": settings.STUDIO_AMHARIC,
        "published": item.published if publishable else True,
        "blockers": blockers(item) if publishable and not item.published else [],
        "notices": notices(item),
        "content": _render(serializers.preview(item, language)),
    }
    return TemplateResponse(request, "dashboard/preview.html", context)


def _private_file(name: str, content_type: str, **options):
    try:
        data = private_files().read(name)
    except FileNotFoundError as error:
        raise Http404 from error
    response = FileResponse(BytesIO(data), content_type=content_type, **options)
    response["Cache-Control"] = "no-store, private"
    return response


def private_image(request, model, pk):
    if model not in IMAGE_MODELS:
        raise Http404
    _may(request, "view", IMAGE_MODELS[model])
    image = get_object_or_404(IMAGE_MODELS[model], pk=pk)
    widths = public_widths(image.width)
    width = widths[0] if request.GET.get("size") == "small" else widths[-1]
    return _private_file(f"images/{image.folder}/{width}.webp", "image/webp")


def private_pdf(request, pk):
    _may(request, "view", Resume)
    resume = get_object_or_404(Resume, pk=pk)
    if not resume.pdf:
        raise Http404
    return _private_file(resume.pdf.name, "application/pdf", as_attachment=True, filename=f"draft-{resume.key}.pdf")
