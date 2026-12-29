"""Forms for all content. English and Amharic sit side by side."""
from django import forms
from django.contrib import admin, messages
from django.contrib.admin.widgets import AdminTextareaWidget, AdminTextInputWidget
from django.db import models as db
from django.shortcuts import redirect
from django.urls import reverse
from django.utils.html import format_html

from . import models
from .models import CASE_STUDY
from .publishing import blockers, notices
from .translation import LinesField


class PrivateFileInput(forms.ClearableFileInput):
    """The standard one links to a public address, which private files do not have."""

    template_name = "dashboard/private_file_input.html"

    def is_initial(self, value):
        return bool(value)


def pair(name):
    return (name, f"{name}_am")


def pairs(*names):
    return [pair(name) for name in names]


class FormMixin:
    """Shared by pages and inline rows."""

    class Media:
        css = {"all": ["dashboard/dashboard.css"]}
        js = ["dashboard/ordering.js"]

    def formfield_for_dbfield(self, db_field, request, **kwargs):
        if isinstance(db_field, db.FileField):
            kwargs["widget"] = PrivateFileInput(
                attrs={"accept": "application/pdf" if db_field.name == "pdf" else "image/jpeg,image/png,image/webp"}
            )
        field = super().formfield_for_dbfield(db_field, request, **kwargs)
        if field is None:
            return None
        inline = isinstance(self, admin.TabularInline)
        if isinstance(db_field, db.TextField):
            rows = 2 if inline else 6 if isinstance(db_field, LinesField) else 4
            field.widget = AdminTextareaWidget(attrs={"rows": rows, "class": "wide-text"})
        elif type(db_field) is db.CharField and isinstance(field.widget, AdminTextInputWidget):
            field.widget.attrs["class"] = "row-text" if inline else "wide-text"
        if db_field.name.endswith("_am"):
            field.widget.attrs["lang"] = "am"
        if db_field.name.startswith("suffix"):
            field.strip = False  # " of 114" needs its first space.
        if db_field.name == "order":
            field.widget.attrs.update({"class": "order-field", "aria-label": "Order"})
        return field


class AmharicFilter(admin.SimpleListFilter):
    title = "Amharic"
    parameter_name = "amharic"

    def lookups(self, request, model_admin):
        return [("missing", "Missing"), ("outdated", "Outdated"), ("done", "Complete")]

    def queryset(self, request, queryset):
        if self.value() is None:
            return queryset
        keep = []
        for item in queryset:
            state = item.amharic_state()
            if (self.value() == "done" and not any(state.values())) or state.get(self.value()):
                keep.append(item.pk)
        return queryset.filter(pk__in=keep)


class ContentAdmin(FormMixin, admin.ModelAdmin):
    save_on_top = True

    @admin.display(description="Amharic")
    def amharic(self, item):
        state = item.amharic_state()
        parts = [f"{len(state[name])} {name}" for name in ("missing", "outdated") if state[name]]
        return ", ".join(parts) or "Complete"


class SingletonAdmin(ContentAdmin):
    """Goes straight to the only record."""

    def changelist_view(self, request, extra_context=None):
        name = f"admin:content_{self.model._meta.model_name}"
        if self.model.objects.exists():
            return redirect(reverse(f"{name}_change", args=[1]))
        return redirect(reverse(f"{name}_add")) if self.has_add_permission(request) else super().changelist_view(request)

    def has_add_permission(self, request):
        return super().has_add_permission(request) and not self.model.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


class PublishableAdmin(ContentAdmin):
    """Draft, publish, order and preview."""

    list_filter = ["published", AmharicFilter]
    list_editable = ["order"]
    list_per_page = 200
    readonly_fields = ["created_at", "updated_at"]
    actions = ["publish", "unpublish"]
    stable_field = "key"
    # The field the ID or address is suggested from.
    stable_source: str | None = None

    def _is_fixed(self, item):
        return bool(item and item.published)

    def get_readonly_fields(self, request, obj=None):
        fields = [*super().get_readonly_fields(request, obj)]
        if self._is_fixed(obj) and hasattr(self.model, self.stable_field):
            fields.append(self.stable_field)
        return fields

    def get_prepopulated_fields(self, request, obj=None):
        return {self.stable_field: (self.stable_source,)} if self.stable_source and not self._is_fixed(obj) else {}

    def save_model(self, request, obj, form, change):
        before = self.model.objects.filter(pk=obj.pk).values_list("published", flat=True).first() if change else False
        form.starts_publishing = obj.published and not before
        super().save_model(request, obj, form, change)

    def save_related(self, request, form, formsets, change):
        super().save_related(request, form, formsets, change)
        item = self.model.objects.get(pk=form.instance.pk)
        if form.starts_publishing and (problems := blockers(item)):
            # Checked after the rows are saved. Nothing is lost and nothing was public in between.
            self.model.objects.filter(pk=item.pk).update(published=False)
            item.published = form.instance.published = False
            self.message_user(request, f"Saved as a draft. To publish it: {' '.join(problems)}", messages.ERROR)
        for notice in notices(item):
            self.message_user(request, notice, messages.WARNING)

    @admin.action(description="Publish", permissions=["change"])
    def publish(self, request, queryset):
        done = 0
        for item in queryset.filter(published=False):
            if problems := blockers(item):
                self.message_user(request, f"“{item}” is still a draft: {' '.join(problems)}", messages.ERROR)
                continue
            item.published = True
            item.save()
            self.log_change(request, item, "Published.")
            done += 1
        if done:
            self.message_user(request, f"{done} published.", messages.SUCCESS)

    @admin.action(description="Unpublish (back to draft)", permissions=["change"])
    def unpublish(self, request, queryset):
        done = 0
        for item in queryset.filter(published=True):
            item.published = False
            item.save()
            self.log_change(request, item, "Unpublished.")
            for notice in notices(item):
                self.message_user(request, f"{item}: {notice}", messages.WARNING)
            done += 1
        self.message_user(request, f"{done} moved back to draft.", messages.SUCCESS)


STATE = ("published", "order")
DATES = ("Record", {"classes": ["collapse"], "fields": [("created_at", "updated_at")]})


def small_image(image):
    if not image or not image.folder:
        return "-"
    url = reverse("admin:private-image", args=[image._meta.model_name, image.pk])
    return format_html('<img class="thumb" src="{}?size=small" alt="{}" loading="lazy">', url, image.alt)


class ThumbnailMixin:
    @admin.display(description="preview")
    def thumbnail(self, image):
        return small_image(image)

    @admin.display(description="public now", boolean=True)
    def is_public(self, image):
        return bool(image.public_token)


class Rows(FormMixin, admin.TabularInline):
    extra = 0


class StackedRows(ThumbnailMixin, FormMixin, admin.StackedInline):
    extra = 0


# --- Projects -------------------------------------------------------------


class CategoryRows(Rows):
    model = models.ProjectCategoryUse
    autocomplete_fields = ["category"]
    fields = ["category", "order"]


class ProjectTechnologyRows(Rows):
    model = models.ProjectTechnology
    autocomplete_fields = ["technology"]
    fields = ["technology", "order"]


class LinkRows(Rows):
    model = models.ProjectLink
    fields = ["type", "url", "label", "label_am", "visible", "order"]
    verbose_name_plural = "links and repositories (hidden until you tick “public”)"


class ImageRows(StackedRows):
    model = models.ProjectImage
    verbose_name_plural = "screenshots"
    readonly_fields = ["thumbnail", "is_public"]
    fields = [("thumbnail", "is_public"), "image", pair("alt"), pair("caption"), ("device", "published", "order")]


class VideoRow(StackedRows):
    model = models.ProjectVideo
    fields = ["url", pair("title"), "published"]


class ArchitectureRows(Rows):
    model = models.ProjectArchitecture
    fields = ["layer", "layer_am", "tech", "purpose", "purpose_am", "order"]


class ChallengeRows(Rows):
    model = models.ProjectChallenge
    fields = ["challenge", "challenge_am", "response", "response_am", "order"]


@admin.register(models.Project)
class ProjectAdmin(PublishableAdmin):
    stable_field, stable_source = "slug", "title"
    list_display = ["title", "published", "featured", "status", "amharic", "order", "updated_at"]
    list_filter = ["published", "featured", "status", "categories", AmharicFilter]
    search_fields = ["title", "slug", "summary", "features"]
    inlines = [
        CategoryRows, ProjectTechnologyRows, LinkRows, ImageRows, VideoRow, ArchitectureRows, ChallengeRows,
    ]
    fieldsets = [
        (None, {"fields": [("published", "featured", "order"), pair("title"), "slug", pair("short_title"),
                           pair("summary"), ("status", "art"), ("start", "end")]}),
        ("Card and introduction", {"fields": pairs("context", "achievement", "team", "features")}),
        ("Case study (open to edit)", {"classes": ["collapse"], "fields": pairs(*CASE_STUDY), "description": "Sections you leave empty are not shown."}),
        DATES,
    ]


@admin.register(models.ProjectCategory, models.TechnologyGroup)
class NamedAdmin(PublishableAdmin):
    stable_source = "name"
    list_display = ["name", "published", "amharic", "order"]
    search_fields = ["name", "key"]
    fieldsets = [(None, {"fields": [STATE, pair("name"), "key"]}), DATES]


@admin.register(models.Technology)
class TechnologyAdmin(PublishableAdmin):
    list_display = ["name", "group", "published", "show_in_skills", "exploring", "order"]
    list_filter = ["published", "group", "show_in_skills", "exploring"]
    list_select_related = ["group"]
    search_fields = ["name"]
    autocomplete_fields = ["implied_by"]
    fieldsets = [(None, {"fields": [STATE, "name", "group", ("show_in_skills", "exploring"), "implied_by"]}), DATES]


# --- Experience -----------------------------------------------------------


class AchievementRows(Rows):
    model = models.ExperienceAchievement
    fields = ["text", "text_am", "highlight", "order"]


class ExperienceTechnologyRows(Rows):
    model = models.ExperienceTechnology
    autocomplete_fields = ["technology"]
    fields = ["technology", "order"]


class ExperienceProjectRows(Rows):
    model = models.ExperienceProject
    autocomplete_fields = ["project"]
    fields = ["project", "order"]


@admin.register(models.Experience)
class ExperienceAdmin(PublishableAdmin):
    stable_source = "organisation"
    ordering = ["-start", "order"]
    list_display = ["role", "organisation", "start", "end", "published", "amharic", "order"]
    list_filter = ["published", "non_technical", "employment_type", AmharicFilter]
    search_fields = ["role", "organisation", "summary"]
    autocomplete_fields = ["logo"]
    inlines = [AchievementRows, ExperienceTechnologyRows, ExperienceProjectRows]
    fieldsets = [
        (None, {"fields": [STATE, pair("role"), pair("organisation"), "key", ("start", "end"),
                           ("employment_type", "work_mode"), pair("location"), pair("summary"), "non_technical"],
                "description": "The website sorts jobs by start date, newest first. "
                               "The order number only matters for jobs that start in the same month."}),
        ("Logo and website", {"fields": ["logo", "website"]}),
        ("Certificate (private unless you tick the box)", {"fields": ["certificate_url", "certificate_visible"]}),
        DATES,
    ]


class LeadershipImageRows(StackedRows):
    model = models.LeadershipImage
    readonly_fields = ["thumbnail", "is_public"]
    fields = [("thumbnail", "is_public"), "image", pair("alt"), pair("caption"), ("published", "order")]


@admin.register(models.Leadership)
class LeadershipAdmin(PublishableAdmin):
    stable_source = "organisation"
    list_display = ["title", "organisation", "start", "end", "published", "featured", "amharic", "order"]
    list_filter = ["published", "featured", "theme", AmharicFilter]
    search_fields = ["title", "organisation", "description"]
    inlines = [LeadershipImageRows]
    fieldsets = [
        (None, {"fields": [("published", "featured", "order"), pair("title"), pair("organisation"), "key",
                           ("start", "end"), "theme", pair("description"), pair("activities")]}),
        ("Verified figure", {"fields": pairs("impact_value", "impact_label")}),
        DATES,
    ]


# --- Media ----------------------------------------------------------------


@admin.register(models.Picture)
class PictureAdmin(ThumbnailMixin, PublishableAdmin):
    list_display = ["title", "thumbnail", "published", "is_public", "amharic", "order"]
    search_fields = ["title", "alt"]
    readonly_fields = ["thumbnail", "is_public", "created_at", "updated_at"]
    fieldsets = [
        (None, {"fields": [STATE, "title", ("thumbnail", "is_public"), "image", pair("alt"), pair("caption")],
                "description": "For logos, awards, certificates and profile photos. A picture becomes public when it is "
                               "published and a published item uses it. Add project screenshots on the project itself."}),
        DATES,
    ]


@admin.register(models.ProjectImage, models.LeadershipImage)
class OwnedImageAdmin(ThumbnailMixin, PublishableAdmin):
    """An overview. New pictures are added on the project or leadership page."""

    list_display = ["__str__", "thumbnail", "owner", "published", "is_public", "amharic", "order"]
    search_fields = ["alt"]
    readonly_fields = ["thumbnail", "is_public", "owner", "created_at", "updated_at"]

    def get_queryset(self, request):
        return super().get_queryset(request).select_related(*self.model.media_owners)

    def get_fieldsets(self, request, obj=None):
        device = ["device"] if self.model is models.ProjectImage else []
        return [(None, {"fields": [STATE, "owner", ("thumbnail", "is_public"), "image", pair("alt"), pair("caption"), *device]}), DATES]

    @admin.display(description="belongs to")
    def owner(self, image):
        return image.parent

    def has_add_permission(self, request):
        return False


# --- Credentials ----------------------------------------------------------


@admin.register(models.Award)
class AwardAdmin(PublishableAdmin):
    stable_source = "title"
    list_display = ["title", "organisation", "date", "published", "amharic", "order"]
    search_fields = ["title", "organisation"]
    autocomplete_fields = ["related_project", "image", "certificate"]
    fieldsets = [
        (None, {"fields": [STATE, pair("title"), pair("organisation"), "key", "date", pair("description"),
                           "related_project", "image", "certificate"]}),
        ("Verification (private unless you tick the box)", {"fields": ["verify_url", "verification_visible"]}),
        DATES,
    ]


@admin.register(models.Certification)
class CertificationAdmin(PublishableAdmin):
    stable_source = "name"
    list_display = ["name", "issuer", "category", "issued", "published", "amharic", "order"]
    list_filter = ["published", "category", AmharicFilter]
    search_fields = ["name", "issuer"]
    autocomplete_fields = ["image"]
    fieldsets = [
        (None, {"fields": [STATE, pair("name"), pair("issuer"), "key", "category", ("issued", "expires"), "image"]}),
        ("Verification (private unless you tick the box)",
         {"fields": ["credential_id", "verify_url", "verification_visible"]}),
        DATES,
    ]


@admin.register(models.Resume)
class ResumeAdmin(PublishableAdmin):
    list_display = ["title", "key", "published", "pdf_state", "amharic", "order"]
    readonly_fields = ["pdf_state", "created_at", "updated_at"]
    fieldsets = [
        (None, {"fields": [STATE, "key", pair("title"), pair("description")]}),
        ("Downloadable PDF", {"fields": ["pdf_state", "pdf", "pdf_approved"]}),
        DATES,
    ]

    @admin.display(description="PDF")
    def pdf_state(self, resume):
        if not resume.pdf:
            return "None. Visitors use the printable page."
        state = "Public" if resume.public_token else "Private, waiting for your approval"
        return format_html('{}. <a href="{}">Download the private file</a>', state, reverse("admin:private-pdf", args=[resume.pk]))

    def save_related(self, request, form, formsets, change):
        super().save_related(request, form, formsets, change)
        if form.cleaned_data.get("pdf_approved") and not form.instance.pdf_approved:
            self.message_user(
                request, "The new PDF is private. Read it, then tick the approval box and save again.", messages.WARNING
            )


# --- Profile --------------------------------------------------------------


@admin.register(models.Service)
class ServiceAdmin(PublishableAdmin):
    stable_source = "title"
    list_display = ["title", "icon", "published", "amharic", "order"]
    search_fields = ["title"]
    fieldsets = [(None, {"fields": [STATE, pair("title"), "key", "icon", *pairs("description", "deliverables")]}), DATES]


@admin.register(models.Highlight)
class HighlightAdmin(PublishableAdmin):
    stable_source = "label"
    list_display = ["label", "value", "suffix", "published", "amharic", "order"]
    fieldsets = [(None, {"fields": [STATE, *pairs("value", "suffix", "label", "detail"), "key", "icon"]}), DATES]


@admin.register(models.SocialLink)
class SocialLinkAdmin(PublishableAdmin):
    list_display = ["label", "handle", "url", "published", "order"]
    fieldsets = [(None, {"fields": [STATE, "key", pair("label"), "handle", "url"]}), DATES]


class LanguageRows(Rows):
    model = models.ProfileLanguage
    fields = ["name", "name_am", "level", "level_am", "order"]


@admin.register(models.Profile)
class ProfileAdmin(SingletonAdmin):
    autocomplete_fields = ["portrait", "about_image"]
    inlines = [LanguageRows]
    fieldsets = [
        ("Name and title", {"fields": pairs("full_name", "preferred_name", "native_name", "role", "headline", "identities")}),
        ("Homepage", {"fields": pairs("intro", "about_lead", "about_short")}),
        ("About page", {"fields": pairs("about_long", "ambition")}),
        ("Resumes", {"fields": pairs("resume_summary", "academic_summary")}),
        ("Photos", {"fields": ["portrait", "about_image"]}),
    ]


@admin.register(models.ContactInformation)
class ContactInformationAdmin(SingletonAdmin):
    fields = ["email", *pairs("location", "availability")]


@admin.register(models.WebsiteSettings)
class WebsiteSettingsAdmin(SingletonAdmin):
    fields = [pair("closing_line"), "homepage_projects", "other_training_providers", "message_retention_days"]


@admin.register(models.Education)
class EducationAdmin(SingletonAdmin):
    autocomplete_fields = ["final_project"]
    fieldsets = [
        (None, {"fields": [*pairs("degree", "short_degree", "university", "institute", "faculty"), ("start", "end"),
                           ("cgpa", "exit_exam"), pair("rank"), "final_project", *pairs("coursework", "ambition")]}),
    ]


class InterestRows(StackedRows):
    model = models.ResearchInterest
    fields = ["key", *pairs("title", "description"), ("published", "order")]


class ExplorationRows(StackedRows):
    model = models.ResearchExploration
    autocomplete_fields = ["project"]
    fields = ["key", *pairs("title", "description"), "project", ("published", "order")]


@admin.register(models.ResearchContent)
class ResearchAdmin(SingletonAdmin):
    fields = pairs("statement", "topics")
    inlines = [InterestRows, ExplorationRows]
