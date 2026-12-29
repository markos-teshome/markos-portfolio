from django.db import models


class ContactMessage(models.Model):
    """A message from the contact form. Never available through the public API."""

    class InquiryType(models.TextChoices):
        EMPLOYMENT = "employment", "Employment"
        FREELANCE = "freelance", "Freelance project"
        ACADEMIC = "academic", "Academic collaboration"
        RESEARCH = "research", "Research collaboration"
        NETWORKING = "networking", "Networking"
        OTHER = "other", "Something else"

    class Status(models.TextChoices):
        NEW = "new", "New"
        READ = "read", "Read"
        REPLIED = "replied", "Replied"
        ARCHIVED = "archived", "Archived"

    name = models.CharField("name", max_length=100)
    email = models.EmailField("email")
    inquiry_type = models.CharField("about", max_length=20, choices=InquiryType)
    subject = models.CharField("subject", max_length=150)
    message = models.TextField("message", max_length=3000)
    status = models.CharField("status", max_length=10, choices=Status, default=Status.NEW, db_index=True)
    suspicious = models.BooleanField("looks like spam", default=False)
    received_at = models.DateTimeField("received", auto_now_add=True, db_index=True)
    # Keyed fingerprints of the content, to recognise a double submit. The second is unique so
    # that two requests at the same moment cannot both be stored.
    fingerprint = models.CharField(max_length=64, editable=False, db_index=True)
    window = models.CharField(max_length=80, editable=False, unique=True)

    class Meta:
        verbose_name = "message"
        ordering = ["-received_at", "-id"]

    def __str__(self):
        # Used in the change history, so it holds nothing from the message itself.
        return f"Message {self.pk}"
