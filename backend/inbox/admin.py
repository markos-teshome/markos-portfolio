from django.contrib import admin
from django.utils.html import format_html

from .models import ContactMessage


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ["subject", "name", "inquiry_type", "status", "suspicious", "received_at"]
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
        self.message_user(request, f"{count} message(s) marked as {status}.")

    @admin.action(description="Mark as read", permissions=["change"])
    def mark_read(self, request, queryset):
        self._mark(request, queryset, "read")

    @admin.action(description="Mark as replied", permissions=["change"])
    def mark_replied(self, request, queryset):
        self._mark(request, queryset, "replied")

    @admin.action(description="Archive", permissions=["change"])
    def mark_archived(self, request, queryset):
        self._mark(request, queryset, "archived")
