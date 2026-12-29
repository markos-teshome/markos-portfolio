from django.core.management.base import BaseCommand

from content.media import sync_public_files


class Command(BaseCommand):
    help = "Repairs the public copies of files. The site does this itself after every change."

    def handle(self, **options):
        self.stdout.write(str(sync_public_files()))
