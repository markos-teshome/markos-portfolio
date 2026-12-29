"""Private pages. The admin site only calls them for staff who passed two-factor sign-in."""
from pathlib import Path

from django.apps import apps
from django.conf import settings
from django.contrib import admin, messages
from django.core.cache import cache
from django.core.exceptions import PermissionDenied
from django.http import FileResponse, Http404, HttpResponse
from django.shortcuts import get_object_or_404, redirect
from django.template.response import TemplateResponse
from django.utils.crypto import salted_hmac
from django.utils.html import format_html, format_html_join
from rest_framework.throttling import BaseThrottle
from two_factor.views import LoginView

from content import serializers
from content.media import public_widths
from content.models import LeadershipImage, Picture, ProjectImage, Resume
from content.publishing import blockers, notices

from .overview import amharic_report

IMAGE_MODELS = {model._meta.model_name: model for model in (Picture, ProjectImage, LeadershipImage)}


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
    if not request.user.has_perm(f"{model._meta.app_label}.{action}_{model._meta.model_name}"):
        raise PermissionDenied


def translations(request):
    report = amharic_report()
    if request.method == "POST":
        entry = next((entry for entry in report if entry["key"] == request.POST.get("item")), None)
        if entry:
            _may(request, "change", type(entry["item"]))
            for row in entry["rows"]:
                row.accept_amharic()
            messages.success(request, f"The Amharic of “{entry['item']}” is marked as checked.")
        return redirect(request.get_full_path())
    report = [entry for entry in report if request.user.has_perm(f"content.view_{entry['item']._meta.model_name}")]
    show = request.GET.get("show")
    if show in ("missing", "outdated"):
        report = [entry for entry in report if entry[show]]
    context = {**admin.site.each_context(request), "title": "Amharic to check", "report": report, "show": show}
    return TemplateResponse(request, "dashboard/translations.html", context)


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
    language = "am" if request.GET.get("lang") == "am" else "en"
    publishable = hasattr(item, "published")
    context = {
        **admin.site.each_context(request),
        "title": f"Preview: {item}",
        "item": item,
        "opts": content_model._meta,
        "language": language,
        "published": item.published if publishable else True,
        "blockers": blockers(item) if publishable and not item.published else [],
        "notices": notices(item),
        "content": _render(serializers.preview(item, language)),
    }
    return TemplateResponse(request, "dashboard/preview.html", context)


def _private_file(path: Path, content_type: str, **options):
    if not path.is_file():
        raise Http404
    response = FileResponse(path.open("rb"), content_type=content_type, **options)
    response["Cache-Control"] = "no-store, private"
    return response


def private_image(request, model, pk):
    if model not in IMAGE_MODELS:
        raise Http404
    _may(request, "view", IMAGE_MODELS[model])
    image = get_object_or_404(IMAGE_MODELS[model], pk=pk)
    widths = public_widths(image.width)
    width = widths[0] if request.GET.get("size") == "small" else widths[-1]
    return _private_file(Path(settings.PRIVATE_MEDIA_ROOT) / "images" / image.folder / f"{width}.webp", "image/webp")


def private_pdf(request, pk):
    _may(request, "view", Resume)
    resume = get_object_or_404(Resume, pk=pk)
    if not resume.pdf:
        raise Http404
    path = Path(settings.PRIVATE_MEDIA_ROOT) / resume.pdf.name
    return _private_file(path, "application/pdf", as_attachment=True, filename=f"draft-{resume.key}.pdf")
