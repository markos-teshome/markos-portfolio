from urllib.parse import quote

from django.contrib import admin, messages
from django.shortcuts import redirect
from django.utils.html import format_html

from content.models import WebsiteSettings

from .models import ContactMessage

BUTTONS = {"_mark_replied": "replied", "_mark_archived": "archived", "_mark_new": "new"}


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ["subject", "name", "inquiry_type", "state", "spam", "received_at"]
    list_filter = ["status", "inquiry_type", "suspicious", "received_at"]
    search_fields = ["name", "email", "subject", "message"]
    date_hierarchy = "received_at"
    list_per_page = 50
    actions = ["mark_read", "mark_replied", "mark_archived"]
    readonly_fields = ["name", "reply_to", "inquiry_type", "subject", "message", "suspicious", "received_at"]
    fields = ["status", *readonly_fields]

    def has_add_permission(self, request):
        return False

    @admin.display(description="email")
    def reply_to(self, message):
        return format_html('<a href="mailto:{}">{}</a>', message.email, message.email)

    @admin.display(description="status", ordering="status")
    def state(self, message):
        return format_html('<span class="pill pill-{}">{}</span>', message.status, message.get_status_display())

    @admin.display(description="warning", ordering="suspicious")
    def spam(self, message):
        return format_html('<span class="pill pill-missing">{}</span>', "Looks like spam") if message.suspicious else ""

    def change_view(self, request, object_id, form_url="", extra_context=None):
        message = self.get_object(request, object_id)
        chosen = next((status for name, status in BUTTONS.items() if name in request.POST), None)
        if message and chosen and request.method == "POST" and self.has_change_permission(request, message):
            ContactMessage.objects.filter(pk=message.pk).update(status=chosen)
            self.log_change(request, message, f"Marked as {chosen}.")
            self.message_user(request, f"Marked as {chosen}.", messages.SUCCESS)
            # Opening a message marks it as read, so "new" only lasts when you go back to the list.
            return redirect("admin:inbox_contactmessage_changelist") if chosen == "new" else redirect(request.path)
        extra = {"title": "Message", "subtitle": None, **(extra_context or {})}
        if message:
            subject = message.subject if message.subject.lower().startswith("re:") else f"Re: {message.subject}"
            extra["email_draft"] = f"mailto:{quote(message.email, safe='@')}?subject={quote(subject)}"
            settings = WebsiteSettings.objects.first()
            extra["retention_days"] = settings and settings.message_retention_days
        return super().change_view(request, object_id, form_url, extra)

    def get_object(self, request, object_id, from_field=None):
        message = super().get_object(request, object_id, from_field)
        # Opening a new message marks it as read.
        opened = request.method == "GET" and request.resolver_match.url_name.endswith("_change")
        if message and opened and message.status == "new" and self.has_change_permission(request, message):
            message.status = "read"
            message.save(update_fields=["status"])
        return message

    def _mark(self, request, queryset, status):
        count = queryset.update(status=status)
        self.message_user(request, f"{count} message(s) marked as {status}.", messages.SUCCESS)

    @admin.action(description="Mark as read", permissions=["change"])
    def mark_read(self, request, queryset):
        self._mark(request, queryset, "read")

    @admin.action(description="Mark as replied", permissions=["change"])
    def mark_replied(self, request, queryset):
        self._mark(request, queryset, "replied")

    @admin.action(description="Archive", permissions=["change"])
    def mark_archived(self, request, queryset):
        self._mark(request, queryset, "archived")
