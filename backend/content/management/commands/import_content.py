import json
from pathlib import Path

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from content.importer import Importer


class Command(BaseCommand):
    help = "Adds the content exported from the React source. Existing records are never changed."

    def add_arguments(self, parser):
        parser.add_argument("--file", type=Path, help="Default: export/content.json in the data folder.")
        parser.add_argument("--dry-run", action="store_true", help="Check everything and store nothing.")

    def handle(self, file, dry_run, **options):
        path = file or settings.DATA_DIR / "export" / "content.json"
        try:
            export = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError) as error:
            raise CommandError(f"Cannot read {path}. Run `node scripts/export_content.mjs` first.") from error
        if not isinstance(export, dict) or export.get("version") != 1 or not isinstance(export.get("english"), dict):
            raise CommandError("This is not a content export.")
        try:
            with transaction.atomic():
                report = Importer(export).run()
                if dry_run:
                    transaction.set_rollback(True)
        except ValidationError as error:
            raise CommandError(f"Nothing was imported. {' '.join(error.messages)}") from error

        for name in sorted(set(report.added) | set(report.kept)):
            self.stdout.write(f"{name:22} added {report.added[name]:3}   already there {report.kept[name]:3}")
        self.stdout.write(f"Amharic texts imported: {report.translated}")
        for note in report.notes:
            self.stdout.write(self.style.WARNING(note))
        self.stdout.write(self.style.SUCCESS("Dry run: nothing was stored." if dry_run else "Done."))
