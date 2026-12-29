from datetime import timedelta

from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from content.models import WebsiteSettings
from inbox.models import ContactMessage


class Command(BaseCommand):
    help = "Deletes contact messages older than the period in Website settings. Only counts them unless --delete is given."

    def add_arguments(self, parser):
        parser.add_argument("--dry-run", action="store_true", help="Only count. This is the default.")
        parser.add_argument("--delete", action="store_true", help="Really delete.")
        parser.add_argument("--days", type=int, help="Use another period than the one in Website settings.")

    def handle(self, dry_run, delete, days, **options):
        if dry_run and delete:
            raise CommandError("Choose either --dry-run or --delete.")
        if days is None:
            website = WebsiteSettings.objects.first()
            if website is None:
                raise CommandError("Website settings do not exist yet. Give --days.")
            days = website.message_retention_days
        if days < 7:
            raise CommandError("The period must be at least 7 days.")
        old = ContactMessage.objects.filter(received_at__lt=timezone.now() - timedelta(days=days))
        count = old.count()
        if delete:
            old.delete()
        self.stdout.write(f"{'Deleted' if delete else 'Would delete'} {count} message(s) older than {days} days.")
