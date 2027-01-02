import sqlite3
import tempfile
import zipfile
from contextlib import closing
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import connection
from django.utils import timezone


class Command(BaseCommand):
    help = "Saves the local SQLite database and private uploads in one zip file."

    def handle(self, **options):
        if connection.vendor != "sqlite":
            raise CommandError("This is for the local SQLite database. For production: scripts/prepare_neon.py --backup.")
        folder = Path(settings.DATA_DIR) / "backups"
        folder.mkdir(parents=True, exist_ok=True)
        target = folder / f"portfolio-{timezone.localtime():%Y-%m-%d-%H%M%S}.zip"
        connection.ensure_connection()
        with tempfile.TemporaryDirectory() as temporary, zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as archive:
            copy = Path(temporary) / "db.sqlite3"
            with closing(sqlite3.connect(copy)) as output:
                connection.connection.backup(output)  # Safe while the site is running.
            archive.write(copy, "db.sqlite3")
            private = Path(settings.PRIVATE_MEDIA_ROOT)
            for file in private.rglob("*") if private.exists() else []:
                if file.is_file():
                    archive.write(file, Path("private") / file.relative_to(private))
        self.stdout.write(f"Saved {target}\nIt contains messages and private files. Keep it private.")
