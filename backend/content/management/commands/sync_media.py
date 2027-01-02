from django.core.management.base import BaseCommand

from content.media import sync_public_files
from content.models import MEDIA_MODELS
from content.storage import public_files


class Command(BaseCommand):
    help = "Repairs the public copies of files, for example after restoring a backup."

    def handle(self, **options):
        for model in MEDIA_MODELS:
            for record in model.objects.exclude(public_token=""):
                if not public_files().exists(f"{record.public_token}/{record.public_name}"):
                    # The copy is gone. Without a token, the next line makes a new one.
                    model.objects.filter(pk=record.pk).update(public_token="")
        self.stdout.write(str(sync_public_files()))
