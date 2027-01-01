"""
Everything shown on the website. Field values match frontend/src/types/content.ts.

Two rules apply everywhere: new items start as drafts, and links and files start hidden.
Text rows inside an item (achievements, challenges, architecture) follow the item they belong to.
"""
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models, transaction
from django.db.models import Max, Q

from . import media
from .translation import LinesField, Translatable, translatable
from .validators import (
    alt_problem,
    check_period,
    validate_partial_date,
    validate_public_url,
    validate_social_url,
    validate_video_url,
)

# --- Building blocks ------------------------------------------------------


def text(label, max_length=200, required=False, **kwargs):
    if not required:
        kwargs.setdefault("blank", True)
        kwargs.setdefault("default", "")
    return models.CharField(label, max_length=max_length, **kwargs)


def long_text(label, required=False, **kwargs):
    if not required:
        kwargs.setdefault("blank", True)
        kwargs.setdefault("default", "")
    return models.TextField(label, **kwargs)


def line_list(label, **kwargs):
    return LinesField(label, blank=True, default="", **kwargs)


def link(label, validator=validate_public_url, **kwargs):
    return models.CharField(label, max_length=500, validators=[validator], **kwargs)


def partial_date(label, required=False, help_text="A year or a year and month: 2026 or 2026-06."):
    optional = {} if required else {"blank": True, "default": ""}
    return models.CharField(label, max_length=7, validators=[validate_partial_date], help_text=help_text, **optional)


def key(help_text="Used in links and in the code. Cannot be changed after publishing."):
    return models.SlugField("ID", max_length=80, unique=True, help_text=help_text)


class Dated(models.Model):
    created_at = models.DateTimeField("created", auto_now_add=True)
    updated_at = models.DateTimeField("last changed", auto_now=True)

    class Meta:
        abstract = True


class Ordered(Translatable, Dated):
    """Lower numbers come first. A new item without a number goes last."""

    parent_field: str | None = None

    order = models.PositiveIntegerField("order", blank=True, help_text="Lower numbers come first.")

    class Meta:
        abstract = True
        ordering = ["order", "id"]

    def save(self, *args, **kwargs):
        if self.order is None:
            siblings = type(self)._base_manager.all()
            if self.parent_field:
                siblings = siblings.filter(**{f"{self.parent_field}_id": getattr(self, f"{self.parent_field}_id")})
            self.order = (siblings.aggregate(last=Max("order"))["last"] or 0) + 10
        super().save(*args, **kwargs)

    @property
    def parent(self):
        return getattr(self, self.parent_field) if self.parent_field else None


class Publishable(Ordered):
    published = models.BooleanField("published", default=False, db_index=True, help_text="Off = draft, only visible here.")

    class Meta(Ordered.Meta):
        abstract = True


class Singleton(Translatable, Dated):
    """Exactly one record. It can be edited but not added twice or deleted."""

    class Meta:
        abstract = True

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise ValidationError("This record is required by the website and cannot be deleted.")

    def __str__(self):
        return str(self._meta.verbose_name).capitalize()


def only_one(name):
    return models.CheckConstraint(condition=Q(pk=1), name=f"only_one_{name}")


# --- Files ----------------------------------------------------------------


class MediaQuerySet(models.QuerySet):
    def for_publishing(self):
        return self.select_related(*self.model.media_owners)


class UploadedImage(models.Model):
    """The upload stays private. `public_token` is set while an approved copy is public."""

    media_kind = "image"
    media_owners: tuple[str, ...] = ()

    image = models.ImageField(
        "picture",
        upload_to=media.image_path,
        storage=media.PrivateStorage(),
        validators=[media.validate_image],
        max_length=200,
        help_text="JPEG, PNG or WebP, up to 10 MB. Location and camera details are removed from the public copy.",
    )
    folder = models.CharField(max_length=32, editable=False, default="")
    width = models.PositiveIntegerField(editable=False, default=0)
    height = models.PositiveIntegerField(editable=False, default=0)
    public_token = models.CharField(max_length=32, editable=False, default="", db_index=True)
    alt = text("description for screen readers", 250, help_text="Say what the picture shows. Required to publish.")
    caption = text("caption", 250)

    class Meta:
        abstract = True

    def clean(self):
        super().clean()
        if self.published and (problem := alt_problem(self.alt)):
            raise ValidationError({"alt": problem})

    def save(self, *args, **kwargs):
        if self.image and not self.image._committed:
            replaced = (self.folder, self.public_token)
            media.prepare_image(self)
            self.public_token = ""
            if replaced[0]:
                transaction.on_commit(lambda: media.delete_private(f"images/{replaced[0]}"), robust=True)
                transaction.on_commit(lambda: media.delete_public(replaced[1]), robust=True)
        super().save(*args, **kwargs)

    def should_be_public(self) -> bool:
        return bool(self.published and self.folder and not alt_problem(self.alt) and self.has_public_owner())

    def has_public_owner(self) -> bool:
        raise NotImplementedError

    def used_by(self) -> list:
        """The items that show this picture, drafts included."""
        return [self.parent] if self.parent else []

    @property
    def file_size(self) -> int:
        """Bytes of the private original, or 0 when the file is gone."""
        try:
            return self.image.size
        except OSError:
            return 0

    @property
    def public_name(self) -> str:
        return f"{media.public_widths(self.width)[-1]}.webp"


@translatable("alt", "caption")
class Picture(UploadedImage, Publishable):
    """A single picture used by a logo, award, certificate or the profile."""

    title = text("name", 120, required=True, help_text="For finding it here. Not shown on the website.")
    objects = MediaQuerySet.as_manager()

    class Meta(Publishable.Meta):
        verbose_name = "picture"

    def __str__(self):
        return self.title

    def has_public_owner(self):
        owners = (
            self.logo_of.filter(published=True),
            self.photo_of_award.filter(published=True),
            self.certificate_of_award.filter(published=True),
            self.image_of_certification.filter(published=True),
            self.about_image_of.all(),
            self.portrait_of.all(),
        )
        return any(owner.exists() for owner in owners)

    def used_by(self):
        uses = (self.logo_of, self.photo_of_award, self.certificate_of_award, self.image_of_certification,
                self.portrait_of, self.about_image_of)
        return list(dict.fromkeys(item for use in uses for item in use.all()))


# --- Technologies and categories ------------------------------------------


@translatable("name")
class ProjectCategory(Publishable):
    key = key()
    name = text("name", 80, required=True)

    class Meta(Publishable.Meta):
        verbose_name = "project category"
        verbose_name_plural = "project categories"

    def __str__(self):
        return self.name


@translatable("name")
class TechnologyGroup(Publishable):
    key = key()
    name = text("name", 80, required=True)

    class Meta(Publishable.Meta):
        verbose_name = "technology group"

    def __str__(self):
        return self.name


class Technology(Publishable):
    name = text("name", 80, required=True, unique=True)
    show_in_skills = models.BooleanField(
        "show in the skills section", default=True, help_text="Off = only shown on projects and roles that use it."
    )
    group = models.ForeignKey(
        TechnologyGroup, models.PROTECT, null=True, blank=True, related_name="technologies", verbose_name="group"
    )
    implied_by = models.ManyToManyField(
        "self",
        symmetrical=False,
        blank=True,
        related_name="implies",
        verbose_name="also shown by",
        help_text="Technologies whose use also proves this one. Example: Django for Python.",
    )
    exploring = models.BooleanField("still studying it", default=False)

    class Meta(Publishable.Meta):
        verbose_name = "technology"
        verbose_name_plural = "technologies"

    def __str__(self):
        return self.name

    def clean(self):
        super().clean()
        if self.show_in_skills and not self.group_id:
            raise ValidationError({"group": "Choose a group, or turn off “show in the skills section”."})


# --- Projects -------------------------------------------------------------

CASE_STUDY = ("overview", "problem", "objectives", "solution", "responsibilities", "results", "lessons")


@translatable("title", "short_title", "summary", "context", "team", "achievement", "features", *CASE_STUDY)
class Project(Publishable):
    class Status(models.TextChoices):
        LIVE = "live", "Live"
        COMPLETED = "completed", "Completed"
        IN_DEVELOPMENT = "in-development", "In development"

    class Art(models.TextChoices):
        INTERSECTION = "intersection", "Road intersection"
        FIDEL = "fidel", "Ethiopic letters"
        TRANSIT = "transit", "Transit map"
        TOKENS = "tokens", "Language model tokens"
        MARKET = "market", "Marketplace"
        BOARD = "board", "Task board"
        RIVER = "river", "River"
        CHAT = "chat", "Chat"
        MATCH = "match", "Matching people"
        MODULES = "modules", "Course modules"

    slug = models.SlugField(
        "address",
        max_length=80,
        unique=True,
        help_text="The last part of the page address. Cannot be changed after publishing.",
    )
    title = text("title", 120, required=True)
    short_title = text("short title", 80, help_text="For cards and menus, when the title is long.")
    summary = long_text("summary", required=True, help_text="One or two sentences, shown on the card.")
    status = models.CharField("status", max_length=20, choices=Status, blank=True, default="")
    featured = models.BooleanField("featured on the homepage", default=False)
    art = models.CharField(
        "illustration", max_length=20, choices=Art, default=Art.MODULES, help_text="Shown until there is a screenshot."
    )
    start = partial_date("start")
    end = partial_date("end")
    context = text("context", help_text="Example: Internship at Example PLC.")
    team = long_text("team", help_text="Say who else worked on it. University projects are team projects.")
    achievement = text("achievement", 250)
    features = line_list("features")
    overview = line_list("overview", help_text="One paragraph per line.")
    problem = line_list("problem", help_text="One paragraph per line.")
    objectives = line_list("objectives")
    solution = line_list("solution", help_text="One paragraph per line.")
    responsibilities = line_list("my responsibilities")
    results = line_list("results")
    lessons = line_list("lessons learned")
    categories = models.ManyToManyField(ProjectCategory, through="ProjectCategoryUse", related_name="projects")
    technologies = models.ManyToManyField(Technology, through="ProjectTechnology", related_name="projects")

    class Meta(Publishable.Meta):
        verbose_name = "project"

    def __str__(self):
        return self.title

    def clean(self):
        super().clean()
        check_period(self.start, self.end)


class ProjectRow(Ordered):
    parent_field = "project"

    class Meta(Ordered.Meta):
        abstract = True


class ProjectCategoryUse(ProjectRow):
    project = models.ForeignKey(Project, models.CASCADE, related_name="category_uses")
    category = models.ForeignKey(ProjectCategory, models.PROTECT, related_name="uses")

    class Meta(ProjectRow.Meta):
        verbose_name = "category"
        verbose_name_plural = "categories"
        constraints = [models.UniqueConstraint(fields=["project", "category"], name="project_category_once")]

    def __str__(self):
        return str(self.category)


class ProjectTechnology(ProjectRow):
    project = models.ForeignKey(Project, models.CASCADE, related_name="technology_uses")
    technology = models.ForeignKey(Technology, models.PROTECT, related_name="project_uses")

    class Meta(ProjectRow.Meta):
        verbose_name = "technology"
        verbose_name_plural = "technologies"
        constraints = [models.UniqueConstraint(fields=["project", "technology"], name="project_technology_once")]

    def __str__(self):
        return str(self.technology)


@translatable("layer", "purpose")
class ProjectArchitecture(ProjectRow):
    project = models.ForeignKey(Project, models.CASCADE, related_name="architecture")
    layer = text("layer", 80, required=True, help_text="Example: Web")
    tech = text("technologies", required=True)
    purpose = text("purpose", required=True)

    class Meta(ProjectRow.Meta):
        verbose_name = "architecture layer"

    def __str__(self):
        return self.layer


@translatable("challenge", "response")
class ProjectChallenge(ProjectRow):
    project = models.ForeignKey(Project, models.CASCADE, related_name="challenges")
    challenge = long_text("challenge", required=True)
    response = long_text("how it was handled", required=True)

    class Meta(ProjectRow.Meta):
        verbose_name = "challenge"

    def __str__(self):
        return self.challenge[:60]


@translatable("label")
class ProjectLink(ProjectRow):
    class Type(models.TextChoices):
        LIVE = "live", "Live website"
        DEMO = "demo", "Demo"
        GITHUB = "github", "GitHub repository"
        FRONTEND_REPO = "frontend-repo", "Frontend repository"
        BACKEND_REPO = "backend-repo", "Backend repository"
        MOBILE_REPO = "mobile-repo", "Mobile repository"
        API_DOCS = "api-docs", "API documentation"
        GOOGLE_PLAY = "google-play", "Google Play"
        APP_STORE = "app-store", "App Store"
        YOUTUBE = "youtube", "YouTube"
        PAPER = "paper", "Paper"
        DOCS = "docs", "Documentation"
        CUSTOM = "custom", "Other (needs a label)"

    project = models.ForeignKey(Project, models.CASCADE, related_name="links")
    type = models.CharField("type", max_length=20, choices=Type)
    url = link("address")
    label = text("label", 60, help_text="Only to replace the usual label.")
    visible = models.BooleanField("public", default=False)

    class Meta(ProjectRow.Meta):
        verbose_name = "link"

    def __str__(self):
        return self.get_type_display()

    def clean(self):
        super().clean()
        if self.type == self.Type.CUSTOM and not self.label.strip():
            raise ValidationError({"label": "This type of link needs a label."})


@translatable("alt", "caption")
class ProjectImage(UploadedImage, Publishable):
    class Device(models.TextChoices):
        DESKTOP = "desktop", "Computer"
        MOBILE = "mobile", "Phone"

    parent_field = "project"
    media_owners = ("project",)

    project = models.ForeignKey(Project, models.CASCADE, related_name="images")
    device = models.CharField(
        "frame", max_length=10, choices=Device, default=Device.DESKTOP, help_text="The frame drawn around it."
    )
    objects = MediaQuerySet.as_manager()

    class Meta(Publishable.Meta):
        verbose_name = "project screenshot"

    def __str__(self):
        return self.alt or f"Screenshot {self.pk or ''}".strip()

    def has_public_owner(self):
        return self.project.published


@translatable("title")
class ProjectVideo(Translatable, Dated):
    """The website shows one video for each project."""

    parent_field = "project"

    project = models.OneToOneField(Project, models.CASCADE, related_name="video")
    url = link("address", validate_video_url, help_text="YouTube, or a public .mp4 or .webm address.")
    title = text("title", 120, required=True)
    published = models.BooleanField("published", default=False)

    class Meta:
        verbose_name = "video"

    def __str__(self):
        return self.title

    @property
    def parent(self):
        return self.project


# --- Experience -----------------------------------------------------------


@translatable("organisation", "role", "location", "summary")
class Experience(Publishable):
    class EmploymentType(models.TextChoices):
        INTERNSHIP = "internship", "Internship"
        CONTRACT = "contract", "Contract"
        FULL_TIME = "full-time", "Full-time"
        PART_TIME = "part-time", "Part-time"
        FOUNDER = "founder", "Founder"
        VOLUNTEER = "volunteer", "Volunteer"

    class WorkMode(models.TextChoices):
        REMOTE = "remote", "Remote"
        ONSITE = "onsite", "On site"
        HYBRID = "hybrid", "Hybrid"

    key = key()
    organisation = text("organization", 150, required=True)
    logo = models.ForeignKey(
        Picture, models.SET_NULL, null=True, blank=True, related_name="logo_of",
        help_text="Only with the organization's permission. Initials are shown otherwise.",
    )
    website = link("website", blank=True, default="")
    role = text("role", 120, required=True)
    employment_type = models.CharField("employment type", max_length=20, choices=EmploymentType, blank=True, default="")
    work_mode = models.CharField("work mode", max_length=10, choices=WorkMode, blank=True, default="")
    location = text("location", 120)
    start = partial_date("start", required=True)
    end = partial_date("end", help_text="Leave empty for a job you still have.")
    summary = long_text("summary", required=True)
    technologies = models.ManyToManyField(Technology, through="ExperienceTechnology", related_name="experience")
    related_projects = models.ManyToManyField(Project, through="ExperienceProject", related_name="experience")
    certificate_url = link("certificate link", blank=True, default="")
    certificate_visible = models.BooleanField("show the certificate link publicly", default=False)
    non_technical = models.BooleanField(
        "not a software role", default=False, help_text="Left out of the software roles in the resume."
    )

    class Meta(Publishable.Meta):
        verbose_name = "job"
        verbose_name_plural = "jobs"

    def __str__(self):
        return f"{self.role}, {self.organisation}"

    def clean(self):
        super().clean()
        check_period(self.start, self.end)


class ExperienceRow(Ordered):
    parent_field = "experience"

    class Meta(Ordered.Meta):
        abstract = True


@translatable("text")
class ExperienceAchievement(ExperienceRow):
    experience = models.ForeignKey(Experience, models.CASCADE, related_name="achievements")
    text = text("achievement", 250, required=True)
    highlight = models.BooleanField("always shown", default=False, help_text="Shown without opening the details.")

    class Meta(ExperienceRow.Meta):
        verbose_name = "achievement"

    def __str__(self):
        return self.text[:60]


class ExperienceTechnology(ExperienceRow):
    experience = models.ForeignKey(Experience, models.CASCADE, related_name="technology_uses")
    technology = models.ForeignKey(Technology, models.PROTECT, related_name="experience_uses")

    class Meta(ExperienceRow.Meta):
        verbose_name = "technology"
        verbose_name_plural = "technologies"
        constraints = [models.UniqueConstraint(fields=["experience", "technology"], name="experience_technology_once")]

    def __str__(self):
        return str(self.technology)


class ExperienceProject(ExperienceRow):
    experience = models.ForeignKey(Experience, models.CASCADE, related_name="project_uses")
    project = models.ForeignKey(Project, models.CASCADE, related_name="experience_uses")

    class Meta(ExperienceRow.Meta):
        verbose_name = "related project"
        constraints = [models.UniqueConstraint(fields=["experience", "project"], name="experience_project_once")]

    def __str__(self):
        return str(self.project)


# --- Credentials ----------------------------------------------------------


@translatable("title", "organisation", "description")
class Award(Publishable):
    key = key()
    title = text("title", 150, required=True)
    organisation = text("organization", 150, required=True)
    date = partial_date("date", required=True)
    description = long_text("description")
    related_project = models.ForeignKey(Project, models.SET_NULL, null=True, blank=True, related_name="awards")
    image = models.ForeignKey(Picture, models.SET_NULL, null=True, blank=True, related_name="photo_of_award")
    certificate = models.ForeignKey(
        Picture, models.SET_NULL, null=True, blank=True, related_name="certificate_of_award",
        help_text="Cover ID numbers, QR codes and signatures first. Shown once the picture itself is published.",
    )
    verify_url = link("verification link", blank=True, default="")
    verification_visible = models.BooleanField("show the verification link publicly", default=False)

    class Meta(Publishable.Meta):
        verbose_name = "award"

    def __str__(self):
        return self.title


@translatable("name", "issuer")
class Certification(Publishable):
    class Category(models.TextChoices):
        SOFTWARE = "software", "Software"
        AI = "ai", "Artificial intelligence"
        LEADERSHIP = "leadership", "Leadership"
        DIGITAL_SKILLS = "digital-skills", "Digital skills"
        ACCESSIBILITY = "accessibility", "Accessibility"

    key = key()
    name = text("name", 200, required=True)
    issuer = text("issuer", 150, required=True)
    category = models.CharField("category", max_length=20, choices=Category)
    issued = partial_date("issued")
    expires = partial_date("expires")
    credential_id = text("credential ID", 120)
    verify_url = link("verification link", blank=True, default="")
    verification_visible = models.BooleanField("show the credential ID and link publicly", default=False)
    image = models.ForeignKey(
        Picture, models.SET_NULL, null=True, blank=True, related_name="image_of_certification",
        help_text="Cover ID numbers, QR codes and signatures first. Shown once the picture itself is published.",
    )

    class Meta(Publishable.Meta):
        verbose_name = "certificate"

    def __str__(self):
        return self.name

    def clean(self):
        super().clean()
        try:
            check_period(self.issued, self.expires)
        except ValidationError as error:
            raise ValidationError({"expires": "The expiry date is before the issue date."}) from error


@translatable("title", "organisation", "description", "impact_value", "impact_label", "activities")
class Leadership(Publishable):
    class Theme(models.TextChoices):
        YOUTH = "youth", "Youth"
        REPRESENTATION = "representation", "Representation"
        COMMUNITY = "community", "Community"
        ENTREPRENEURSHIP = "entrepreneurship", "Entrepreneurship"

    key = key()
    title = text("title", 150, required=True)
    organisation = text("organization", 150, required=True)
    start = partial_date("start", required=True)
    end = partial_date("end", help_text="Leave empty for a role you still have.")
    description = long_text("description", required=True)
    impact_value = text("verified figure", 30, help_text="Example: 12,000+")
    impact_label = text("what the figure counts", 120)
    activities = line_list("activities")
    theme = models.CharField("theme", max_length=20, choices=Theme)
    featured = models.BooleanField("featured", default=False)

    class Meta(Publishable.Meta):
        verbose_name = "leadership role"

    def __str__(self):
        return f"{self.title}, {self.organisation}"

    def clean(self):
        super().clean()
        check_period(self.start, self.end)
        if bool(self.impact_value.strip()) != bool(self.impact_label.strip()):
            raise ValidationError("Fill in both the figure and what it counts, or neither.")


@translatable("alt", "caption")
class LeadershipImage(UploadedImage, Publishable):
    parent_field = "leadership"
    media_owners = ("leadership",)

    leadership = models.ForeignKey(Leadership, models.CASCADE, related_name="images")
    objects = MediaQuerySet.as_manager()

    class Meta(Publishable.Meta):
        verbose_name = "leadership photo"

    def __str__(self):
        return self.alt or f"Photo {self.pk or ''}".strip()

    def has_public_owner(self):
        return self.leadership.published


@translatable("title", "description")
class Resume(Publishable):
    class Key(models.TextChoices):
        ENGINEERING = "engineering", "Engineering"
        ACADEMIC = "academic", "Academic"

    PATHS = {"engineering": "/resume", "academic": "/academic-cv"}
    media_kind = "pdf"
    media_owners = ()

    key = models.CharField("which resume", max_length=20, choices=Key, unique=True)
    title = text("title", 120, required=True)
    description = text("description", 200, required=True)
    pdf = models.FileField(
        "PDF",
        upload_to=media.pdf_path,
        storage=media.PrivateStorage(),
        validators=[media.validate_pdf],
        blank=True,
        max_length=200,
        help_text="Optional. The printable page is always available. Stays private until you approve it below.",
    )
    pdf_approved = models.BooleanField(
        "I read this PDF. It has no phone number, home address or private links, and may be public",
        default=False,
    )
    public_token = models.CharField(max_length=32, editable=False, default="", db_index=True)
    objects = MediaQuerySet.as_manager()

    class Meta(Publishable.Meta):
        verbose_name = "resume"

    def __str__(self):
        return self.title

    @property
    def path(self):
        return self.PATHS[self.key]

    @property
    def public_name(self):
        return "Markos_Teshome_CV.pdf" if self.key == "engineering" else "Markos_Academic_CV.pdf"

    def clean(self):
        super().clean()
        if self.pdf_approved:
            if not self.pdf:
                raise ValidationError({"pdf_approved": "Upload a PDF first."})
            stored = self.pdf._committed
            try:
                problems = media.pdf_privacy_problems(self.pdf)
            finally:
                if stored:
                    self.pdf.close()  # Windows cannot delete a file that is still open.
            if problems:
                raise ValidationError({"pdf_approved": problems})

    def save(self, *args, **kwargs):
        old = type(self).objects.filter(pk=self.pk).first() if self.pk else None
        new_upload = bool(self.pdf) and not self.pdf._committed
        if new_upload and old and old.pdf_approved:
            self.pdf_approved = False  # The approval was for the previous file.
        if old and old.pdf and (new_upload or not self.pdf):
            self.public_token = ""
            transaction.on_commit(lambda: media.delete_private(old.pdf.name), robust=True)
            transaction.on_commit(lambda: media.delete_public(old.public_token), robust=True)
        super().save(*args, **kwargs)

    def should_be_public(self):
        return bool(self.published and self.pdf and self.pdf_approved)


# --- Services, highlights and links ---------------------------------------


@translatable("title", "description", "deliverables")
class Service(Publishable):
    class Icon(models.TextChoices):
        GLOBE = "globe", "Globe"
        LAYERS = "layers", "Layers"
        SMARTPHONE = "smartphone", "Phone"
        PLUG = "plug", "Plug"
        GRADUATION = "graduation", "Graduation cap"
        WRENCH = "wrench", "Wrench"

    key = key()
    title = text("title", 120, required=True)
    description = long_text("description", required=True)
    deliverables = line_list("what the client receives")
    icon = models.CharField("icon", max_length=20, choices=Icon)

    class Meta(Publishable.Meta):
        verbose_name = "service"

    def __str__(self):
        return self.title


@translatable("value", "suffix", "label", "detail")
class Highlight(Publishable):
    class Icon(models.TextChoices):
        GRADUATION = "graduation", "Graduation cap"
        AWARD = "award", "Award"
        USERS = "users", "People"
        BOOK = "book", "Book"

    key = key()
    value = text("figure", 30, required=True, help_text="Example: 3.85")
    suffix = text("after the figure", 30, help_text='Example: "/4.00". Start with a space if one is needed.')
    label = text("label", 80, required=True)
    detail = text("detail", 120, required=True)
    icon = models.CharField("icon", max_length=20, choices=Icon)

    class Meta(Publishable.Meta):
        verbose_name = "highlight"

    def __str__(self):
        return f"{self.value} {self.label}"


@translatable("label")
class SocialLink(Publishable):
    class Key(models.TextChoices):
        GITHUB = "github", "GitHub"
        LINKEDIN = "linkedin", "LinkedIn"
        EMAIL = "email", "Email"

    key = models.CharField("which link", max_length=20, choices=Key, unique=True)
    label = text("label", 60, required=True)
    handle = text("text shown", 120, required=True)
    url = link("address", validate_social_url, help_text="https:// address, or mailto: for email.")

    class Meta(Publishable.Meta):
        verbose_name = "social link"

    def __str__(self):
        return self.label

    def clean(self):
        super().clean()
        if self.key and self.url and (self.key == "email") != self.url.startswith("mailto:"):
            raise ValidationError({"url": "Email needs a mailto: address. The other links need https://."})


# --- Single records -------------------------------------------------------


@translatable(
    "full_name", "preferred_name", "native_name", "role", "headline", "identities", "intro", "resume_summary",
    "academic_summary", "about_lead", "about_short", "about_long", "ambition",
)
class Profile(Singleton):
    full_name = text("full name", 120, required=True)
    preferred_name = text("preferred name", 60, required=True)
    native_name = text("name in the other script", 120, required=True)
    role = text("job title", 80, required=True)
    headline = text("headline", 120, required=True)
    identities = line_list("short descriptions of yourself")
    intro = long_text("introduction", required=True)
    resume_summary = long_text("summary on the engineering resume", required=True)
    academic_summary = long_text("summary on the academic CV", required=True)
    about_lead = long_text("about: opening sentence", required=True)
    about_short = line_list("about: homepage", help_text="One paragraph per line.")
    about_long = line_list("about: full page", help_text="One paragraph per line.")
    ambition = long_text("ambition", required=True)
    focus = text("focus", 60)
    exploring = text("currently exploring", 60)
    portrait = models.ForeignKey(
        Picture, models.SET_NULL, null=True, blank=True, related_name="portrait_of",
        help_text="Square, at least 750 x 750 pixels. The current portrait is used until a published picture is chosen.",
    )
    about_image = models.ForeignKey(
        Picture, models.SET_NULL, null=True, blank=True, related_name="about_image_of",
        verbose_name="second photo on the About page",
    )

    class Meta:
        verbose_name = "profile"
        verbose_name_plural = "profile"
        constraints = [only_one("profile")]


@translatable("name", "level")
class ProfileLanguage(Ordered):
    parent_field = "profile"

    profile = models.ForeignKey(Profile, models.CASCADE, related_name="languages")
    name = text("language", 60, required=True)
    level = text("level", 80, required=True)

    class Meta(Ordered.Meta):
        verbose_name = "spoken language"

    def __str__(self):
        return self.name


@translatable("location", "availability")
class ContactInformation(Singleton):
    email = models.EmailField("public email")
    location = text("city and country", 120, required=True, help_text="Never a street address.")
    availability = text("availability", 80, help_text="Example: Open to opportunities. Empty hides it.")

    class Meta:
        verbose_name = "contact information"
        verbose_name_plural = "contact information"
        constraints = [only_one("contact_information")]


@translatable("closing_line")
class WebsiteSettings(Singleton):
    closing_line = text("closing line", 200, required=True)
    homepage_projects = models.PositiveSmallIntegerField(
        "featured projects on the homepage", default=4, validators=[MinValueValidator(1), MaxValueValidator(12)]
    )
    other_training_providers = line_list("other training providers")
    message_retention_days = models.PositiveSmallIntegerField(
        "keep contact messages for (days)",
        default=90,
        validators=[MinValueValidator(7), MaxValueValidator(730)],
        help_text="Shown to visitors above the contact form, and used by the clean-up command.",
    )

    class Meta:
        verbose_name = "website settings"
        verbose_name_plural = "website settings"
        constraints = [only_one("website_settings")]


@translatable("degree", "short_degree", "university", "institute", "faculty", "rank", "coursework", "ambition")
class Education(Singleton):
    degree = text("degree", 150, required=True)
    short_degree = text("degree, short", 80, required=True)
    university = text("university", 120, required=True)
    institute = text("institute", 120, required=True)
    faculty = text("faculty", 120, required=True)
    start = partial_date("start", required=True)
    end = partial_date("end", required=True)
    cgpa = text("CGPA", 10, required=True)
    exit_exam = text("exit exam", 20, required=True)
    rank = text("rank", 200, required=True)
    coursework = line_list("coursework")
    final_project = models.ForeignKey(Project, models.SET_NULL, null=True, blank=True, related_name="+")
    ambition = long_text("study plans", required=True)

    class Meta:
        verbose_name = "education"
        verbose_name_plural = "education"
        constraints = [only_one("education")]

    def clean(self):
        super().clean()
        check_period(self.start, self.end)


@translatable("statement", "topics")
class ResearchContent(Singleton):
    statement = long_text("statement", required=True)
    topics = line_list("topics", help_text="One per line. Used on the academic CV.")

    class Meta:
        verbose_name = "research"
        verbose_name_plural = "research"
        constraints = [only_one("research")]


@translatable("title", "description")
class ResearchInterest(Publishable):
    parent_field = "research"

    research = models.ForeignKey(ResearchContent, models.CASCADE, related_name="interests")
    key = key()
    title = text("title", 150, required=True)
    description = long_text("description", required=True)

    class Meta(Publishable.Meta):
        verbose_name = "research interest"

    def __str__(self):
        return self.title


@translatable("title", "description")
class ResearchExploration(Publishable):
    parent_field = "research"

    research = models.ForeignKey(ResearchContent, models.CASCADE, related_name="explorations")
    key = key()
    title = text("title", 150, required=True)
    description = long_text("description", required=True)
    project = models.ForeignKey(Project, models.SET_NULL, null=True, blank=True, related_name="+")

    class Meta(Publishable.Meta):
        verbose_name = "exploration"

    def __str__(self):
        return self.title


MEDIA_MODELS = (Picture, ProjectImage, LeadershipImage, Resume)
