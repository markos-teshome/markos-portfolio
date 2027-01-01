"""Forms for all content. The Amharic fields are only shown when settings.STUDIO_AMHARIC is on."""
from django import forms
from django.conf import settings
from django.contrib import admin, messages
from django.contrib.admin.utils import flatten
from django.contrib.admin.widgets import AdminTextareaWidget, AdminTextInputWidget
from django.db import models as db
from django.shortcuts import redirect
from django.template.defaultfilters import filesizeformat
from django.urls import reverse
from django.utils.html import format_html, format_html_join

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


def amharic(*names):
    """The Translation tab. dashboard/studio.js shows the English text beside each box."""
    return ("Amharic", {"classes": ["translation"], "fields": ["amharic_summary", *(f"{name}_am" for name in names)]})


def is_amharic(name):
    return name.endswith("_am") or name in ("amharic", "amharic_summary")


def without_amharic(fields):
    result = []
    for entry in fields:
        if isinstance(entry, str):
            result += [] if is_amharic(entry) else [entry]
        elif kept := [name for name in entry if not is_amharic(name)]:
            result.append(tuple(kept) if len(kept) > 1 else kept[0])
    return result


class CurrentForm(forms.ModelForm):
    """“Current” is stored as an empty end date. The checkbox makes that explicit."""

    current = forms.BooleanField(
        label="I currently work here", required=False, help_text="The website shows “Present” instead of an end date."
    )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        if self.instance.pk and "current" in self.fields:
            self.initial.setdefault("current", not self.instance.end)
        if "end" in self.fields:
            self.fields["end"].help_text = "The month it ended, such as 2026-09."

    def clean(self):
        data = super().clean()
        if data.get("current"):
            data["end"] = ""
        elif "end" in data and not data["end"]:
            self.add_error("end", f"Enter an end date, or tick “{self.fields['current'].label}”.")
        return data


class CurrentRoleForm(CurrentForm):
    current = forms.BooleanField(
        label="I currently hold this role", required=False, help_text="The website shows “Present” instead of an end date."
    )


class FormMixin:
    """Shared by pages and inline rows."""

    class Media:
        js = ["dashboard/ordering.js"]

    def get_fieldsets(self, request, obj=None):
        fieldsets = super().get_fieldsets(request, obj)
        if settings.STUDIO_AMHARIC:
            return fieldsets
        shown = [(name, {**options, "fields": without_amharic(options["fields"])}) for name, options in fieldsets]
        return [(name, options) for name, options in shown if options["fields"]]

    def formfield_for_dbfield(self, db_field, request, **kwargs):
        if isinstance(db_field, db.FileField):
            kwargs["widget"] = PrivateFileInput(
                attrs={"accept": "application/pdf" if db_field.name == "pdf" else "image/jpeg,image/png,image/webp"}
            )
        field = super().formfield_for_dbfield(db_field, request, **kwargs)
        if field is None:
            return None
        if hasattr(field.widget, "can_delete_related"):
            # The buttons beside a choice act on the shared item itself, for example on a technology that
            # other projects use. Adding and editing stay. Deleting is only possible on its own page.
            field.widget.can_delete_related = field.widget.can_view_related = False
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


def pill(tone, text):
    return format_html('<span class="pill pill-{}">{}</span>', tone, text)


class ContentAdmin(FormMixin, admin.ModelAdmin):
    save_on_top = True
    # (ID, label, names of field sections, prefixes of row sections). Without tabs, the form is one page.
    tabs: list[tuple[str, str, list[str], list[str]]] = []

    def get_list_display(self, request):
        columns = super().get_list_display(request)
        return columns if settings.STUDIO_AMHARIC else without_amharic(columns)

    def get_list_filter(self, request):
        filters = super().get_list_filter(request)
        return filters if settings.STUDIO_AMHARIC else [entry for entry in filters if entry is not AmharicFilter]

    @admin.display(description="Amharic")
    def amharic(self, item):
        state = item.amharic_state()
        parts = [pill(name, f"{len(state[name])} {name}") for name in ("missing", "outdated") if state[name]]
        return format_html_join(" ", "{}", ((part,) for part in parts)) if parts else pill("done", "Complete")

    @admin.display(description="state")
    def amharic_summary(self, item):
        if not item or not item.pk:
            return "Save the item first. Then the missing texts are listed here."
        from dashboard.overview import translation_entries

        entry = next((entry for entry in translation_entries() if entry["item"] == item), None)
        if not entry:
            return "There is no text to translate yet."
        return format_html(
            '{} of {} texts complete, {} missing, {} outdated. '
            '<a href="{}">Open the translation page</a> for all of them, including captions, links and rows.',
            entry["done"], entry["total"], len(entry["missing"]), len(entry["outdated"]), entry["url"],
        )

    def get_readonly_fields(self, request, obj=None):
        return [*super().get_readonly_fields(request, obj), "amharic_summary"]

    def get_form(self, request, obj=None, change=False, **kwargs):
        form = super().get_form(request, obj, change, **kwargs)
        state = obj.amharic_state() if obj else {}
        for name in self.model.translated:
            if field := form.base_fields.get(f"{name}_am"):
                field.widget.attrs["data-amharic"] = next(
                    (key for key in ("missing", "outdated") if name in state.get(key, ())), ""
                )
        return form

    def render_change_form(self, request, context, *args, **kwargs):
        if self.tabs:
            context["studio_tabs"] = self._build_tabs(context["adminform"], context["inline_admin_formsets"])
        return super().render_change_form(request, context, *args, **kwargs)

    def _build_tabs(self, adminform, inlines):
        sections = {section.name: section for section in adminform}
        rows = {inline.formset.prefix: inline for inline in inlines}
        result = []
        for key, label, names, prefixes in self.tabs:
            shown = [sections[name] for name in names if name in sections]
            shown_rows = [rows[prefix] for prefix in prefixes if prefix in rows]
            errors = sum(field in adminform.form.errors for section in shown for field in flatten(section.fields))
            errors += sum(inline.formset.total_error_count() for inline in shown_rows if inline.formset.is_bound)
            if shown or shown_rows:
                result.append({"id": key, "label": label, "fieldsets": shown, "inlines": shown_rows, "errors": errors})
        return result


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
    readonly_fields = ["checklist", "created_at", "updated_at"]
    actions = ["publish", "unpublish"]
    stable_field = "key"
    # The field the ID or address is suggested from.
    stable_source: str | None = None

    @admin.display(description="before publishing")
    def checklist(self, item):
        """What the website still needs, worked out from what is saved."""
        if not item or not item.pk:
            return "Save a draft first. What is still needed is then listed here."
        problems, hints = ([] if item.published else blockers(item)), notices(item)
        lines = [("todo", text) for text in problems] + [("hint", text) for text in hints]
        if not problems:
            lines.insert(0, ("ok", "It is on the website." if item.published else "Ready to publish."))
        return format_html('<ul class="checklist">{}</ul>', format_html_join("", '<li class="{}">{}</li>', lines))

    def changeform_view(self, request, object_id=None, form_url="", extra_context=None):
        """“Publish” and “Unpublish” save the form with the published box on or off."""
        if request.method == "POST" and ("_publish" in request.POST or "_unpublish" in request.POST):
            data = request.POST.copy()
            data.pop("published", None)
            if "_publish" in data:
                data["published"] = "on"
            data["_continue"] = "1"
            request.POST = data
        item = self.get_queryset(request).filter(pk=object_id).first() if str(object_id or "").isdigit() else None
        extra = {"studio_publishing": True, "studio_item": item, **(extra_context or {})}
        return super().changeform_view(request, object_id, form_url, extra)

    @admin.display(description="state", ordering="published")
    def state(self, item):
        return pill("published", "Published") if item.published else pill("draft", "Draft")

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
        form.stops_publishing = before and not obj.published
        super().save_model(request, obj, form, change)

    def save_related(self, request, form, formsets, change):
        super().save_related(request, form, formsets, change)
        item = self.model.objects.get(pk=form.instance.pk)
        if form.starts_publishing and (problems := blockers(item)):
            # Checked after the rows are saved. Nothing is lost and nothing was public in between.
            self.model.objects.filter(pk=item.pk).update(published=False)
            item.published = form.instance.published = False
            self.message_user(request, f"Saved as a draft. To publish it: {' '.join(problems)}", messages.ERROR)
        elif form.starts_publishing:
            self.message_user(request, f"“{item}” is published.", messages.SUCCESS)
        elif form.stops_publishing:
            self.message_user(request, f"“{item}” is a draft again and no longer on the website.", messages.SUCCESS)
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
PUBLISHING = ("Publishing", {"fields": ["published", "checklist"]})


def small_image(image):
    if not image or not image.folder:
        return "-"
    url = reverse("admin:private-image", args=[image._meta.model_name, image.pk])
    return format_html('<img class="thumb" src="{}?size=small" alt="{}" loading="lazy">', url, image.alt)


class ThumbnailMixin:
    @admin.display(description="preview")
    def thumbnail(self, image):
        return small_image(image)

    @admin.display(description="visibility")
    def is_public(self, image):
        return pill("published", "Public now") if image.public_token else pill("draft", "Private")

    @admin.display(description="file")
    def file_details(self, image):
        if not image or not image.pk:
            return "-"
        return f"{image.width} x {image.height} pixels, {filesizeformat(image.file_size)}"

    @admin.display(description="used by")
    def used_in(self, image):
        links = [
            (reverse(f"admin:content_{user._meta.model_name}_change", args=[user.pk]), user)
            for user in (image.used_by() if image and image.pk else [])
        ]
        return format_html_join(", ", '<a href="{}">{}</a>', links) or "Nothing yet"

    def get_deleted_objects(self, objs, request):
        """A picture that something still shows cannot be deleted from its own page or from the list."""
        deleted, count, permissions, protected = super().get_deleted_objects(objs, request)
        for image in objs:
            if isinstance(image, models.Picture) and (users := image.used_by()):
                protected.append(f"“{image}” is used by: {', '.join(map(str, users))}. Remove it there first.")
            elif image.public_token:
                protected.append(f"“{image}” is public on the website. Unpublish it first.")
        return deleted, count, permissions, protected


class PicturePreviewMixin:
    """Shows the chosen pictures on the page of the item that uses them."""

    picture_fields: list[str] = []

    @admin.display(description="saved picture")
    def pictures(self, item):
        chosen = [image for name in self.picture_fields if item and (image := getattr(item, name, None))]
        if not chosen:
            return "None. Use + beside the box to upload one. It stays private until you publish the picture."
        return format_html_join(" ", '<span class="picked">{} {} {}</span>', (
            (small_image(image), image.title, pill("published", "Published") if image.published else pill("draft", "Private draft"))
            for image in chosen
        ))

    def get_readonly_fields(self, request, obj=None):
        return [*super().get_readonly_fields(request, obj), "pictures"]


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


class LinkRows(FormMixin, admin.StackedInline):
    model = models.ProjectLink
    extra = 0
    classes = ["link-rows"]
    fields = [("type", "url"), pair("label"), ("visible", "order")]
    verbose_name_plural = "links and repositories"


class ImageRows(StackedRows):
    model = models.ProjectImage
    verbose_name_plural = "screenshots"
    classes = ["image-rows"]
    readonly_fields = ["thumbnail", "is_public", "file_details"]
    fields = [("thumbnail", "is_public", "file_details"), "image", pair("alt"), pair("caption"), ("device", "published", "order")]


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
    list_display = ["title", "cover", "state", "homepage", "status", "amharic", "order"]
    list_filter = ["published", "featured", "status", "categories", AmharicFilter]
    search_fields = ["title", "slug", "summary", "features"]
    inlines = [
        CategoryRows, ProjectTechnologyRows, LinkRows, ImageRows, VideoRow, ArchitectureRows, ChallengeRows,
    ]
    fieldsets = [
        ("Basic information", {"fields": ["title", "slug", "short_title", "summary", ("status", "start", "end"),
                                          ("featured", "order")]}),
        ("Introduction", {"fields": ["context", "team", "achievement", "features"]}),
        ("Case study", {"fields": [*CASE_STUDY], "description": "Sections you leave empty are not shown."}),
        ("Illustration", {"fields": ["art"], "description":
                          "The card shows the first published screenshot. This drawing is used while there is none."}),
        amharic("title", "short_title", "summary", "context", "team", "achievement", "features", *CASE_STUDY),
        PUBLISHING,
        DATES,
    ]
    tabs = [
        ("basic", "Basic information", ["Basic information"], ["category_uses"]),
        ("details", "Project details", ["Introduction", "Case study"], ["challenges"]),
        ("technologies", "Technologies", [], ["technology_uses", "architecture"]),
        ("media", "Images and videos", ["Illustration"], ["images", "video"]),
        ("links", "Project links", [], ["links"]),
        ("translation", "Translation", ["Amharic"], []),
        ("publishing", "Publishing", ["Publishing", "Record"], []),
    ]

    def get_queryset(self, request):
        return super().get_queryset(request).prefetch_related("images")

    @admin.display(description="homepage", boolean=True, ordering="featured")
    def homepage(self, project):
        return project.featured

    @admin.display(description="cover")
    def cover(self, project):
        images = sorted((image for image in project.images.all() if image.published), key=lambda i: (i.order, i.pk))
        return small_image(images[0]) if images else "Illustration"


@admin.register(models.ProjectCategory, models.TechnologyGroup)
class NamedAdmin(PublishableAdmin):
    stable_source = "name"
    list_display = ["name", "state", "amharic", "order"]
    search_fields = ["name", "key"]
    fieldsets = [(None, {"fields": [STATE, pair("name"), "key"]}), DATES]


@admin.register(models.Technology)
class TechnologyAdmin(PublishableAdmin):
    list_display = ["name", "group", "state", "show_in_skills", "exploring", "order"]
    list_filter = ["published", "group", "show_in_skills", "exploring"]
    list_select_related = ["group"]
    search_fields = ["name"]
    autocomplete_fields = ["implied_by"]
    fieldsets = [(None, {"fields": [STATE, "name", "group", ("show_in_skills", "exploring"), "implied_by"]}), DATES]


# --- Experience -----------------------------------------------------------


class AchievementRows(Rows):
    model = models.ExperienceAchievement
    fields = ["text", "text_am", "highlight", "order"]
    verbose_name_plural = "responsibilities and achievements (one on each row)"


class ExperienceTechnologyRows(Rows):
    model = models.ExperienceTechnology
    autocomplete_fields = ["technology"]
    fields = ["technology", "order"]


class ExperienceProjectRows(Rows):
    model = models.ExperienceProject
    autocomplete_fields = ["project"]
    fields = ["project", "order"]


@admin.register(models.Experience)
class ExperienceAdmin(PicturePreviewMixin, PublishableAdmin):
    stable_source = "organisation"
    form = CurrentForm
    ordering = ["-start", "order"]
    list_display = ["role", "organisation", "start", "until", "state", "amharic", "order"]
    list_filter = ["published", "non_technical", "employment_type", AmharicFilter]
    search_fields = ["role", "organisation", "summary"]
    autocomplete_fields = ["logo"]
    picture_fields = ["logo"]
    inlines = [AchievementRows, ExperienceTechnologyRows, ExperienceProjectRows]
    fieldsets = [
        ("Position", {"fields": ["role", "organisation", "key", ("employment_type", "work_mode"), "location",
                                 ("start", "end", "current"), ("non_technical", "order")],
                      "description": "The website sorts jobs by start date, newest first. "
                                     "The order number only matters for jobs that start in the same month."}),
        ("Description", {"fields": ["summary"]}),
        ("Logo and website", {"fields": ["logo", "pictures", "website"]}),
        ("Certificate (private unless you tick the box)", {"fields": ["certificate_url", "certificate_visible"]}),
        amharic("role", "organisation", "location", "summary"),
        PUBLISHING,
        DATES,
    ]
    tabs = [
        ("position", "Position", ["Position"], []),
        ("work", "Work and achievements", ["Description"], ["achievements"]),
        ("stack", "Technologies and projects", [], ["technology_uses", "project_uses"]),
        ("proof", "Logo, website and certificate",
         ["Logo and website", "Certificate (private unless you tick the box)"], []),
        ("translation", "Translation", ["Amharic"], []),
        ("publishing", "Publishing", ["Publishing", "Record"], []),
    ]

    @admin.display(description="end", ordering="end")
    def until(self, job):
        return job.end or pill("done", "Current")


class LeadershipImageRows(StackedRows):
    model = models.LeadershipImage
    classes = ["image-rows"]
    readonly_fields = ["thumbnail", "is_public", "file_details"]
    fields = [("thumbnail", "is_public", "file_details"), "image", pair("alt"), pair("caption"), ("published", "order")]


@admin.register(models.Leadership)
class LeadershipAdmin(PublishableAdmin):
    stable_source = "organisation"
    form = CurrentRoleForm
    list_display = ["title", "organisation", "start", "until", "state", "featured", "amharic", "order"]
    list_filter = ["published", "featured", "theme", AmharicFilter]
    search_fields = ["title", "organisation", "description"]
    inlines = [LeadershipImageRows]
    fieldsets = [
        ("Role", {"fields": [pair("title"), pair("organisation"), "key", ("start", "end", "current"), "theme"]}),
        ("Description", {"fields": pairs("description", "activities")}),
        ("Verified figure", {"fields": pairs("impact_value", "impact_label")}),
        ("Publishing", {"fields": [("published", "featured", "order"), "checklist"]}),
        DATES,
    ]

    @admin.display(description="end", ordering="end")
    def until(self, role):
        return role.end or pill("done", "Current")


# --- Media ----------------------------------------------------------------


@admin.register(models.Picture)
class PictureAdmin(ThumbnailMixin, PublishableAdmin):
    list_display = ["title", "thumbnail", "state", "is_public", "used_in", "amharic", "order"]
    search_fields = ["title", "alt", "caption"]
    readonly_fields = ["thumbnail", "is_public", "file_details", "used_in", "created_at", "updated_at"]
    fieldsets = [
        ("Picture", {"fields": ["title", ("thumbnail", "is_public", "file_details"), "used_in", "image", pair("alt"),
                                pair("caption"), STATE],
                "description": "For logos, awards, certificates and profile photos. A picture becomes public when it is "
                               "published and a published item uses it. Add project screenshots on the project itself."}),
        DATES,
    ]


@admin.register(models.ProjectImage, models.LeadershipImage)
class OwnedImageAdmin(ThumbnailMixin, PublishableAdmin):
    """An overview. New pictures are added on the project or leadership page."""

    list_display = ["__str__", "thumbnail", "owner", "state", "is_public", "amharic", "order"]
    readonly_fields = ["thumbnail", "is_public", "file_details", "owner", "created_at", "updated_at"]

    def get_search_fields(self, request):
        return ["alt", "caption", f"{self.model.parent_field}__title"]

    def get_queryset(self, request):
        return super().get_queryset(request).select_related(*self.model.media_owners)

    def get_fieldsets(self, request, obj=None):
        device = ["device"] if self.model is models.ProjectImage else []
        fields = ["owner", ("thumbnail", "is_public", "file_details"), "image", pair("alt"), pair("caption"), *device, STATE]
        return [("Picture", {"fields": fields}), DATES]

    @admin.display(description="belongs to")
    def owner(self, image):
        return image.parent

    def has_add_permission(self, request):
        return False


# --- Credentials ----------------------------------------------------------


@admin.register(models.Award)
class AwardAdmin(PicturePreviewMixin, PublishableAdmin):
    stable_source = "title"
    picture_fields = ["image", "certificate"]
    list_filter = ["published", AmharicFilter]
    list_display = ["title", "organisation", "date", "state", "amharic", "order"]
    search_fields = ["title", "organisation"]
    autocomplete_fields = ["related_project", "image", "certificate"]
    fieldsets = [
        ("Award or recognition", {"fields": [pair("title"), pair("organisation"), "key", "date", pair("description"),
                                             "related_project"],
                                  "description": "For competitions, academic recognition and leadership recognition."}),
        ("Photo and certificate", {"fields": ["image", "certificate", "pictures"]}),
        ("Verification (private unless you tick the box)", {"fields": ["verify_url", "verification_visible"]}),
        ("Publishing", {"fields": [STATE, "checklist"]}),
        DATES,
    ]


@admin.register(models.Certification)
class CertificationAdmin(PicturePreviewMixin, PublishableAdmin):
    stable_source = "name"
    list_display = ["name", "issuer", "category", "issued", "state", "amharic", "order"]
    picture_fields = ["image"]
    list_filter = ["published", "category", AmharicFilter]
    search_fields = ["name", "issuer"]
    autocomplete_fields = ["image"]
    fieldsets = [
        ("Certificate", {"fields": [pair("name"), pair("issuer"), "key", "category", ("issued", "expires")]}),
        ("Picture of the certificate", {"fields": ["image", "pictures"]}),
        ("Verification (private unless you tick the box)",
         {"fields": ["credential_id", "verify_url", "verification_visible"]}),
        ("Publishing", {"fields": [STATE, "checklist"]}),
        DATES,
    ]


@admin.register(models.Resume)
class ResumeAdmin(PublishableAdmin):
    list_display = ["title", "key", "state", "pdf_state", "amharic", "order"]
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
    list_display = ["title", "icon", "state", "amharic", "order"]
    search_fields = ["title"]
    fieldsets = [(None, {"fields": [STATE, pair("title"), "key", "icon", *pairs("description", "deliverables")]}), DATES]


@admin.register(models.Highlight)
class HighlightAdmin(PublishableAdmin):
    stable_source = "label"
    list_display = ["label", "value", "suffix", "state", "amharic", "order"]
    fieldsets = [(None, {"fields": [STATE, *pairs("value", "suffix", "label", "detail"), "key", "icon"]}), DATES]


@admin.register(models.SocialLink)
class SocialLinkAdmin(PublishableAdmin):
    list_display = ["label", "handle", "url", "state", "order"]
    fieldsets = [(None, {"fields": [STATE, "key", pair("label"), "handle", "url"]}), DATES]


class LanguageRows(Rows):
    model = models.ProfileLanguage
    fields = ["name", "name_am", "level", "level_am", "order"]


@admin.register(models.Profile)
class ProfileAdmin(PicturePreviewMixin, SingletonAdmin):
    picture_fields = ["portrait", "about_image"]
    autocomplete_fields = ["portrait", "about_image"]
    inlines = [LanguageRows]
    fieldsets = [
        ("Name and title", {"fields": pairs("full_name", "preferred_name", "native_name", "role", "identities")}),
        ("Homepage", {
            "description": "The intro stands under your name and role at the top of the homepage. The headline opens the section below it. In the headline and the about lead, put asterisks around the words to stress, like *these words*."
            " Focus and Exploring are the two lines under the photo. An empty one is hidden.",
            "fields": [*pairs("headline", "intro"), "focus", "exploring", *pairs("about_lead", "about_short")],
        }),
        ("About page", {"fields": pairs("about_long", "ambition")}),
        ("Resumes", {"fields": pairs("resume_summary", "academic_summary")}),
        ("Photos", {"fields": ["portrait", "about_image", "pictures"]}),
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
