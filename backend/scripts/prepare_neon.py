"""
Moves the local portfolio to Neon, once, and looks after Neon from this computer afterwards.

    python scripts/prepare_neon.py --check-values   Looks for mistakes in the six values. Connects to nothing.
    python scripts/prepare_neon.py --dry-run        Checks everything. Changes nothing, and cannot.
    python scripts/prepare_neon.py --apply          Copies content and files into an empty Neon project.
    python scripts/prepare_neon.py --verify         Compares Neon with this computer. Read-only.
    python scripts/prepare_neon.py --create-admin   Creates the first administrator of the live site.
    python scripts/prepare_neon.py --backup         Saves the live database and files in one zip file here.
    python scripts/prepare_neon.py --manage NAME    Runs one maintenance command on Neon. Names: see MAINTENANCE.

The secret values are asked for, without showing them, or read from a file given with --values. That
file must be outside the project. Nothing here deletes anything from this computer or from Neon,
except `--manage purge_messages --delete`, which deletes old messages.
"""
import argparse
import getpass
import hashlib
import os
import re
import shutil
import sqlite3
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from contextlib import closing
from datetime import datetime
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
PROJECT = BACKEND.parent
VALUES = {  # Name: whether it is secret.
    "DATABASE_URL": True,
    "AWS_ENDPOINT_URL_S3": False,
    "AWS_REGION": False,
    "AWS_ACCESS_KEY_ID": True,
    "AWS_SECRET_ACCESS_KEY": True,
    "MEDIA_BUCKET": False,
}
SUGGESTED = {"AWS_REGION": "eu-central-1", "MEDIA_BUCKET": "portfolio-media"}  # Used when the answer is empty.
MAINTENANCE = ("showmigrations", "migrate", "createcachetable", "purge_messages", "sync_media", "changepassword", "two_factor_disable")
READ_ONLY_MAINTENANCE = ("showmigrations",)

# Parents before the rows that point to them. tests/test_transfer.py fails if a model is missing here.
CONTENT = (
    "WebsiteSettings", "ContactInformation", "Picture", "Profile", "ProfileLanguage", "SocialLink",
    "ProjectCategory", "TechnologyGroup", "Technology", "Technology.implied_by",
    "Project", "ProjectCategoryUse", "ProjectTechnology", "ProjectArchitecture", "ProjectChallenge", "ProjectLink",
    "ProjectImage", "ProjectVideo",
    "Experience", "ExperienceAchievement", "ExperienceTechnology", "ExperienceProject",
    "Education", "Award", "Certification", "Leadership", "LeadershipImage", "Resume", "Service", "Highlight",
    "ResearchContent", "ResearchInterest", "ResearchExploration",
)
# The address of an approved copy. Each place makes its own copies and addresses.
NOT_COPIED = {"public_token"}


class Stop(Exception):
    """A reason not to go on, in words the owner can act on."""


def say(text=""):
    print(text, flush=True)


# --- Values ---------------------------------------------------------------


def read_values(path: str | None) -> dict[str, str]:
    values = {}
    if path:
        file = Path(path).expanduser().resolve()
        if PROJECT in file.parents:
            raise Stop("Keep the file with the values outside the project folder, so that it can never be committed.")
        if not file.is_file():
            raise Stop("The file given with --values does not exist.")
        if "onedrive" in str(file).lower():
            say("Warning: this file is inside OneDrive, so a copy of the passwords is in the cloud. Move it.")
        for line in file.read_text(encoding="utf-8-sig").splitlines():
            name, separator, value = line.strip().partition("=")
            if separator and not name.startswith("#") and name.strip() in VALUES:
                values[name.strip()] = value.strip().strip("\"'")
    elif not sys.stdin.isatty():
        raise Stop("Run this in a PowerShell window, so that it can ask for the values. Or use --values.")
    for name, secret in VALUES.items():
        if not values.get(name):
            if path:
                raise Stop(f"The file does not contain {name}.")
            values[name] = ask_value(name, secret)
    return values


def ask_value(name: str, secret: bool) -> str:
    """Asks until there is an answer. A secret is never shown, only how long it is."""
    while True:
        if not secret:
            suggestion = SUGGESTED.get(name, "")
            value = input(f"{name}{f' (Enter = {suggestion})' if suggestion else ''}: ").strip() or suggestion
        else:
            value = getpass.getpass(f"{name} (stays invisible, paste with a right-click, then Enter): ").strip()
            if value.isprintable() and value:
                say(f"  Received, {len(value)} characters.")
        if value and value.isprintable():
            return value
        say("  Nothing usable arrived. Copy the value again and paste it with a right-click.")


def value_problems(values: dict[str, str]) -> list[str]:
    """Mistakes that can be seen without connecting. Names the value, never its content."""
    problems = []
    placeholders = {"DATABASE_URL": r"USER:PASSWORD@|@HOST\b|/DATABASE\b", "AWS_ENDPOINT_URL_S3": r"//ENDPOINT\b", "AWS_REGION": r"^REGION$",
                    "AWS_ACCESS_KEY_ID": r"^KEY-ID$", "AWS_SECRET_ACCESS_KEY": r"^SECRET-KEY$"}
    for name, value in values.items():
        if name in placeholders and re.search(placeholders[name], value):
            problems.append(f"{name} still has the example text. Put your own value there.")
        elif re.search(r"\s|^psql|[\"']", value):
            problems.append(f"{name} has a space, a quote or the word psql in it. Copy only the value.")
        elif name == "DATABASE_URL" and "****" in value:
            problems.append(f"{name} has stars instead of the password. Choose “Show password” in Neon, then copy again.")
    region = re.search(r"\.([a-z]+-[a-z]+-\d)\.aws\.neon\.tech", values["DATABASE_URL"])
    if region and values["AWS_REGION"] != "REGION" and region[1] != values["AWS_REGION"]:
        problems.append(f"AWS_REGION is not the region of the database, which is {region[1]}.")
    return problems


def sanitize(text: str, values: dict[str, str]) -> str:
    for name, secret in VALUES.items():
        if secret and values.get(name):
            text = text.replace(values[name], "[hidden]")
    return re.sub(r"(postgres(?:ql)?://)\S+", r"\1[hidden]", re.sub(r"(password|user)=\S+", r"\1=[hidden]", text))


def confirm(question: str, expected: str) -> None:
    say(question)
    if input(f"Type {expected} to continue, or anything else to stop: ").strip() != expected:
        raise Stop("Stopped. Nothing was changed.")


# --- Start ----------------------------------------------------------------


def snapshot(source: Path, target: Path) -> None:
    """A consistent copy, also while the local site is running. The original is opened read-only."""
    database = source / "db.sqlite3"
    if not database.is_file():
        raise Stop(f"There is no db.sqlite3 in {source}.")
    with closing(sqlite3.connect(f"{database.as_uri()}?mode=ro", uri=True)) as original, closing(sqlite3.connect(target)) as copy:
        original.backup(copy)
        if copy.execute("PRAGMA quick_check").fetchone()[0] != "ok" or copy.execute("PRAGMA foreign_key_check").fetchone():
            raise Stop("The local database is damaged. Restore a backup first.")


def start_django(values: dict[str, str], sqlite: Path, read_only: bool, local_test: bool):
    # A variable left over from another window must not change where this goes.
    for name in [*VALUES, "DATA_DIR"]:
        os.environ.pop(name, None)
    os.environ.update(values, TRANSFER_SQLITE=str(sqlite), DJANGO_SETTINGS_MODULE="config.settings.transfer",
                      TRANSFER_LOCAL_TEST="yes" if local_test else "no")
    sys.path.insert(0, str(BACKEND))
    import django
    from django.conf import settings

    host, endpoint = settings.DATABASES["default"]["HOST"], urllib.parse.urlsplit(settings.MEDIA_S3["endpoint"]).hostname or ""
    if local_test:
        if {host, endpoint} - {"127.0.0.1", "localhost"}:
            raise Stop("--local-test only works with servers on this computer.")
    elif not host.endswith(".neon.tech") or not endpoint.endswith(".neon.tech"):
        raise Stop("DATABASE_URL and AWS_ENDPOINT_URL_S3 must both be addresses at neon.tech.")
    django.setup()

    if read_only:
        from django.db.backends.signals import connection_created

        def forbid_writing(connection, **kwargs):
            if connection.alias == "default":
                with connection.cursor() as cursor:
                    cursor.execute("SET default_transaction_read_only = on")

        connection_created.connect(forbid_writing, weak=False, dispatch_uid="read-only")


def show_destination():
    from django.conf import settings

    database, storage = settings.DATABASES["default"], settings.MEDIA_S3
    say("Destination")
    say(f"  Database server  {database['HOST']}")
    say(f"  Database name    {database['NAME']}")
    say(f"  File storage     {urllib.parse.urlsplit(storage['endpoint']).hostname}")
    say(f"  Bucket           {storage['bucket']}")
    say()


# --- Content --------------------------------------------------------------


def model(name: str):
    from content import models

    parent, _, relation = name.partition(".")
    found = getattr(models, parent)
    return getattr(found, relation).through if relation else found


def rows(name: str, alias: str) -> dict:
    """Every stored value of every row, by ID."""
    fields = [field.attname for field in model(name)._meta.concrete_fields if field.attname not in NOT_COPIED]
    return {row["pk"]: {**row, "pk": None} for row in model(name)._base_manager.using(alias).order_by("pk").values("pk", *fields)}


def differences(first: str = "copy", second: str = "default") -> list[str]:
    found = []
    for name in CONTENT:
        here, there = rows(name, first), rows(name, second)
        changed = sum(1 for pk in here.keys() & there.keys() if here[pk] != there[pk])
        if missing := len(here.keys() - there.keys()):
            found.append(f"{name}: {missing} missing in the destination")
        if extra := len(there.keys() - here.keys()):
            found.append(f"{name}: {extra} only in the destination")
        if changed:
            found.append(f"{name}: {changed} different")
    return found


def copy_rows(names, first: str, second: str) -> int:
    """Raw copies: same IDs, dates and order, and no signal or save method that could change a value."""
    total = 0
    for name in names:
        for record in model(name)._base_manager.using(first).order_by("pk"):
            for field in NOT_COPIED:
                if hasattr(record, field):
                    setattr(record, field, "")
            record.save_base(raw=True, using=second, force_insert=True)
            total += 1
    return total


def source_problems() -> list[str]:
    """What SQLite accepts and PostgreSQL would refuse, and a database older than the program."""
    from django.db import connections
    from django.db.migrations.executor import MigrationExecutor
    from django.db.models import CharField

    executor = MigrationExecutor(connections["copy"])
    if executor.migration_plan(executor.loader.graph.leaf_nodes()):
        return ["The local database is older than the program. Run: manage.py migrate"]
    problems = []
    for name in CONTENT:
        limits = {f.attname: f.max_length for f in model(name)._meta.concrete_fields if isinstance(f, CharField) and f.max_length}
        for pk, row in rows(name, "copy").items():
            for field, value in row.items():
                if isinstance(value, str) and "\x00" in value:
                    problems.append(f"{name} {pk}, {field}: contains a character that PostgreSQL cannot store")
                if field in limits and len(str(value or "")) > limits[field]:
                    problems.append(f"{name} {pk}, {field}: longer than {limits[field]} characters")
    return problems


def excluded() -> list[tuple[str, int]]:
    from django.apps import apps

    labels = (("Contact messages", "inbox.ContactMessage"), ("User accounts", "auth.User"), ("Sessions", "sessions.Session"),
              ("Two-factor apps", "otp_totp.TOTPDevice"), ("Backup codes", "otp_static.StaticToken"), ("Change history entries", "admin.LogEntry"))
    return [(label, apps.get_model(name)._base_manager.using("copy").count()) for label, name in labels]


# --- Files ----------------------------------------------------------------


def expected_files(alias: str) -> dict[str, str]:
    """Every private file a record needs, with the record it belongs to."""
    from content.media import public_widths
    from content.models import MEDIA_MODELS

    files = {}
    for media_model in MEDIA_MODELS:
        for record in media_model._base_manager.using(alias):
            label = f"{media_model.__name__} {record.pk}"
            if record.media_kind == "pdf":
                if record.pdf:
                    files[record.pdf.name] = label
            elif record.folder:
                files[record.image.name] = label
                files.update({f"images/{record.folder}/{width}.webp": label for width in public_widths(record.width)})
    return {name.replace("\\", "/"): label for name, label in files.items()}


def local_files(source: Path) -> dict[str, tuple[Path, int, str]]:
    found, missing = {}, []
    for name, label in expected_files("copy").items():
        path = source / "private" / name
        if path.is_file():
            data = path.read_bytes()
            found[name] = (path, len(data), hashlib.sha256(data).hexdigest())
        else:
            missing.append(label)
    if missing:
        raise Stop(f"Files are missing on this computer for: {', '.join(sorted(set(missing)))}. Restore them, or remove those pictures.")
    return found


def bucket_is_private() -> bool:
    """Asks without a password. A private bucket refuses, whether or not the file exists."""
    from django.conf import settings

    storage = settings.MEDIA_S3
    try:
        with urllib.request.urlopen(f"{storage['endpoint']}/{storage['bucket']}/originals/privacy-check", timeout=20):
            return False
    except urllib.error.HTTPError as error:
        return error.code in (401, 403)
    except OSError:
        raise Stop("The file storage did not answer. Try again.") from None


def remote_files(files: dict) -> tuple[list[str], list[str]]:
    """What still has to be copied, and what in the bucket is not ours or is different."""
    from content.storage import private_files

    storage = private_files()
    there = {item["name"]: item["size"] for item in storage.objects()}
    wrong = [name for name in there if name not in files]
    for name in there.keys() & files.keys():
        if there[name] != files[name][1] or hashlib.sha256(storage.read(name)).hexdigest() != files[name][2]:
            wrong.append(name)
    return [name for name in files if name not in there], wrong


# --- Destination ----------------------------------------------------------


def target_state() -> str:
    """empty, ready (tables but no content) or copied. Anything else stops here."""
    from django.apps import apps
    from django.db import connection
    from django.db.migrations.recorder import MigrationRecorder

    tables = set(connection.introspection.table_names())
    if not tables:
        return "empty"
    known = {table for config in apps.get_models(include_auto_created=True) for table in [config._meta.db_table]}
    if strangers := tables - known - {"django_migrations", "cache"}:
        raise Stop(f"This database already has {len(strangers)} table(s) that do not belong to the portfolio. Use a new, empty one.")
    from django.db.migrations.loader import MigrationLoader

    applied = set(MigrationRecorder(connection).applied_migrations())
    if applied - set(MigrationLoader(None).disk_migrations):
        raise Stop("This database was prepared by a newer version of the program.")
    if not all(model(name)._meta.db_table in tables for name in CONTENT):
        return "ready"
    if not any(model(name)._base_manager.using("default").exists() for name in CONTENT):
        return "ready"
    if found := differences():
        raise Stop("This database already has other content, so nothing was copied:\n  " + "\n  ".join(found[:12]))
    return "copied"


def check_destination(files: dict) -> tuple[str, list[str]]:
    from django.db import connection

    from content.storage import public_files

    connection.ensure_connection()
    say(f"Connected to PostgreSQL {connection.pg_version // 10000}.")
    state = target_state()
    to_copy, wrong = remote_files(files)
    if wrong:
        raise Stop(f"The bucket already has {len(wrong)} other file(s) under originals/. Use a new, empty bucket.")
    if state != "copied" and public_files().objects():
        raise Stop("The bucket already has files under approved/, but the database is empty. Use a new, empty bucket.")
    if not bucket_is_private():
        raise Stop("This bucket can be read without a password. Make it private in the Neon console, then try again.")
    say("The bucket is private and has no files from elsewhere.")
    return state, to_copy


def sequence_problems() -> list[str]:
    from django.db import connection

    found = []
    with connection.cursor() as cursor:
        for name in CONTENT:
            table = model(name)._meta.db_table
            column = model(name)._meta.pk.column
            cursor.execute("SELECT pg_get_serial_sequence(%s, %s)", [f'"{table}"', column])
            if sequence := cursor.fetchone()[0]:
                cursor.execute(f"SELECT last_value, (SELECT COALESCE(MAX({connection.ops.quote_name(column)}), 0) FROM "
                               f"{connection.ops.quote_name(table)}) FROM {sequence}")
                last, highest = cursor.fetchone()
                if last < highest:
                    found.append(f"{name}: the next new item would get a number that is already used")
    return found


# --- Actions --------------------------------------------------------------


def describe_source(files: dict) -> None:
    say("From this computer")
    counts = {name: len(rows(name, "copy")) for name in CONTENT}
    for name, count in counts.items():
        if count:
            say(f"  {name.ljust(26)}{count}")
    say(f"  {'Total'.ljust(26)}{sum(counts.values())}")
    say(f"  {'Private files'.ljust(26)}{len(files)}, {sum(item[1] for item in files.values()) / 1e6:.1f} MB")
    say()
    say("Left on this computer, not copied")
    for label, count in excluded():
        say(f"  {label.ljust(26)}{count}")
    say()


def prepare(source: Path):
    if problems := source_problems():
        raise Stop("The local content needs a correction first:\n  " + "\n  ".join(problems[:20]))
    files = local_files(source)
    describe_source(files)
    show_destination()
    return files


def dry_run(source: Path) -> None:
    files = prepare(source)
    state, to_copy = check_destination(files)
    if state == "copied":
        say("The content is already there and identical.")
    say(f"--apply would copy {0 if state == 'copied' else 'all'} records and {len(to_copy)} file(s).")
    say("Dry run finished. Nothing was changed.")


def apply(source: Path) -> None:
    from django.conf import settings
    from django.core.management import call_command
    from django.core.management.color import no_style
    from django.db import connection, transaction

    from content.media import sync_public_files
    from content.storage import private_files

    files = prepare(source)
    state, to_copy = check_destination(files)
    name = settings.DATABASES["default"]["NAME"]
    confirm("This writes to the destination above. This computer is only read.", f"COPY TO {name}")

    say("1. Tables")
    call_command("migrate", interactive=False, verbosity=0)
    call_command("createcachetable", verbosity=0)

    say(f"2. Private files: {len(to_copy)} to copy, {len(files) - len(to_copy)} already there")
    for number, item in enumerate(to_copy, 1):
        private_files().write(item, files[item][0].read_bytes())
        if number % 10 == 0 or number == len(to_copy):
            say(f"   {number} of {len(to_copy)}")
    missing, wrong = remote_files(files)
    if missing or wrong:
        raise Stop("Some files did not arrive correctly. Run --apply again.")

    if state == "copied":
        say("3. Content: already there")
    else:
        say("3. Content, all or nothing")
        with transaction.atomic():
            total = copy_rows(CONTENT, "copy", "default")
            with connection.cursor() as cursor:
                for statement in connection.ops.sequence_reset_sql(no_style(), [model(item) for item in CONTENT]):
                    cursor.execute(statement)
            if found := differences():
                raise Stop("The copy was not identical and was undone:\n  " + "\n  ".join(found))
        say(f"   {total} records")

    say("4. Approved public copies")
    result = sync_public_files()
    say(f"   {result['published']} made")
    if result["failed"]:
        raise Stop(f"{result['failed']} approved copies could not be made. The content is safe. Run --apply again.")
    say()
    verify(source, files)
    say("Next: --create-admin")


def verify(source: Path, files: dict | None = None) -> None:
    from django.db import connection
    from django.db.migrations.executor import MigrationExecutor

    from content.media import public_names
    from content.models import MEDIA_MODELS
    from content.storage import public_files

    files = prepare(source) if files is None else files
    say("Checks")
    problems = []
    executor = MigrationExecutor(connection)
    if executor.migration_plan(executor.loader.graph.leaf_nodes()):
        raise Stop("The destination is not prepared yet. Run --apply.")
    if "cache" not in connection.introspection.table_names():
        problems.append("The cache table is missing. Run: --manage createcachetable")
    problems += differences() + sequence_problems()
    missing, wrong = remote_files(files)
    if missing:
        problems.append(f"{len(missing)} private file(s) are missing in the bucket")
    if wrong:
        problems.append(f"{len(wrong)} private file(s) in the bucket are different or not from this computer")
    if not bucket_is_private():
        problems.append("The bucket can be read without a password. Make it private in the Neon console now.")
    there, wanted = {item["name"] for item in public_files().objects()}, 0
    for media_model in MEDIA_MODELS:
        for record in media_model.objects.for_publishing():
            if record.should_be_public():
                wanted += 1
                if not record.public_token or any(f"{record.public_token}/{name}" not in there for name in public_names(record)):
                    problems.append(f"{media_model.__name__} {record.pk}: the approved copy is missing. Run: --manage sync_media")
            elif record.public_token:
                problems.append(f"{media_model.__name__} {record.pk}: is public but should not be. Run: --manage sync_media")
    if problems:
        raise Stop("Not identical:\n  " + "\n  ".join(problems)
                   + "\nAfter you have edited the live site, differences are normal. Right after --apply, they are not.")
    say(f"  Content: {sum(len(rows(name, 'default')) for name in CONTENT)} records, identical")
    say(f"  Private files: {len(files)}, identical (SHA-256)")
    say(f"  Approved public copies: {wanted}, complete")
    say("  New items get new numbers, and the bucket is private")
    say("Everything is correct.")


def create_admin(local_test: bool) -> None:
    from django.conf import settings
    from django.contrib.auth import get_user_model
    from django.contrib.auth.password_validation import validate_password
    from django.core.exceptions import ValidationError
    from django.db import DatabaseError

    users = get_user_model()
    show_destination()
    try:
        if users.objects.filter(is_superuser=True).exists():
            raise Stop("There is already an administrator. To set a new password: --manage changepassword NAME")
    except DatabaseError:
        raise Stop("The destination is not prepared yet. Run --apply first.") from None
    ask = input if local_test else getpass.getpass  # The test has no keyboard.
    name = input("User name for the live dashboard, not “admin”: ").strip()
    user = users(username=name, is_staff=True, is_superuser=True)
    password = ask("Password, at least 12 characters (hidden): ")
    if password != ask("The same password again: "):
        raise Stop("The two passwords are different. Nothing was created.")
    try:
        if name.lower() in ("", "admin", "administrator", "root"):
            raise ValidationError("Choose a user name that is harder to guess.")
        validate_password(password, user)
        user.set_password(password)
        user.full_clean()
    except ValidationError as error:
        raise Stop(" ".join(error.messages)) from None
    confirm("This creates the administrator at the destination above.", f"CREATE ON {settings.DATABASES['default']['NAME']}")
    user.save()
    say("Created. Sign in on the live dashboard now, and set up two-factor sign-in at once.")
    say("Until that is done, the password alone is enough to reach the two-factor setup.")


def backup(folder: Path, sqlite: Path) -> None:
    """The same kind of zip file as `manage.py backup_data`, so it can be opened with the local site."""
    from django.core.management import call_command
    from django.db import connections, transaction

    from content.storage import private_files

    show_destination()
    call_command("migrate", database="copy", interactive=False, verbosity=0)
    with transaction.atomic(using="default"):
        with connections["default"].cursor() as cursor:
            cursor.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ")  # One moment in time.
        with transaction.atomic(using="copy"):
            copy_rows(CONTENT, "default", "copy")
            from inbox.models import ContactMessage

            messages = list(ContactMessage.objects.using("default").order_by("pk"))
            for message in messages:
                message.save_base(raw=True, using="copy", force_insert=True)
        if found := differences("default", "copy"):
            raise Stop("The backup was not identical:\n  " + "\n  ".join(found))
        names = expected_files("default")
    connections["copy"].close()
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / f"production-{datetime.now():%Y-%m-%d-%H%M%S}.zip"
    unfinished = target.with_suffix(".part")
    missing = []
    with zipfile.ZipFile(unfinished, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.write(sqlite, "db.sqlite3")
        for name, label in names.items():
            try:
                archive.writestr(f"private/{name}", private_files().read(name))
            except FileNotFoundError:
                missing.append(label)
    unfinished.rename(target)
    say(f"Saved {target}")
    say(f"{len(names) - len(missing)} private files and {len(messages)} message(s). No accounts. Keep it private.")
    if missing:
        raise Stop(f"Missing in the bucket: {', '.join(sorted(set(missing)))}. The rest was saved.")


def manage(command: list[str]) -> None:
    from django.conf import settings
    from django.core.management import call_command

    show_destination()
    deletes = command[0] == "purge_messages" and "--delete" in command
    harmless = command[0] in READ_ONLY_MAINTENANCE or (command[0] == "purge_messages" and not deletes) or "--plan" in command or "--check" in command
    if not harmless:
        confirm(f"This runs “{' '.join(command)}” on the destination above.", f"RUN ON {settings.DATABASES['default']['NAME']}")
    call_command(*command)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    action = parser.add_mutually_exclusive_group(required=True)
    for name in ("check-values", "dry-run", "apply", "verify", "create-admin"):
        action.add_argument(f"--{name}", action="store_const", const=name, dest="action")
    action.add_argument("--backup", nargs="?", const=str(BACKEND / "var" / "backups"), metavar="FOLDER")
    action.add_argument("--manage", nargs=argparse.REMAINDER, metavar="NAME", help="Must come last. " + ", ".join(MAINTENANCE))
    parser.add_argument("--values", metavar="FILE", help="A file outside the project with NAME=value lines.")
    parser.add_argument("--source", metavar="FOLDER", default=str(BACKEND / "var"), help="The folder with db.sqlite3 and private.")
    parser.add_argument("--local-test", action="store_true", help=argparse.SUPPRESS)
    options = parser.parse_args()

    values: dict[str, str] = {}
    temporary = Path(tempfile.mkdtemp(prefix="portfolio-transfer-"))
    try:
        if options.manage is not None and (not options.manage or options.manage[0] not in MAINTENANCE):
            raise Stop(f"--manage needs one of: {', '.join(MAINTENANCE)}")
        if options.backup:
            folder = Path(options.backup).expanduser().resolve()
            if PROJECT in folder.parents and BACKEND / "var" not in folder.parents:
                raise Stop("Choose a folder outside the project. A backup holds private messages.")
        values = read_values(options.values)
        if found := value_problems(values):
            raise Stop("Correct these first:\n  " + "\n  ".join(found))
        source, sqlite = Path(options.source).resolve(), temporary / "db.sqlite3"
        if options.action in ("dry-run", "apply", "verify"):
            snapshot(source, sqlite)
        start_django(values, sqlite, options.action in ("dry-run", "verify") or bool(options.backup), options.local_test)
        if options.action == "check-values":
            show_destination()
            say("The six values are complete and have the right form. Nothing was contacted and nothing was changed.")
            say("Only --dry-run can tell whether Neon accepts them.")
        elif options.backup:
            backup(folder, sqlite)
        elif options.manage:
            manage(options.manage)
        elif options.action == "create-admin":
            create_admin(options.local_test)
        else:
            {"dry-run": dry_run, "apply": apply, "verify": verify}[options.action](source)
        return 0
    except Stop as reason:
        say(f"\n{sanitize(str(reason), values)}")
    except KeyboardInterrupt:
        say("\nStopped. If --apply was running, run it again: it continues where it stopped.")
    except Exception as error:  # A full report could contain addresses or content.
        say(f"\n{type(error).__name__}: {sanitize(str(error), values).strip().splitlines()[0] if str(error).strip() else 'no details'}")
        say("Nothing half-finished is used: content is copied all or nothing. Correct the cause, then run the same command again.")
    finally:
        if "django" in sys.modules:
            from django.conf import settings

            if settings.configured:
                from django.db import connections

                connections.close_all()
        shutil.rmtree(temporary, ignore_errors=True)
    return 1


if __name__ == "__main__":
    sys.exit(main())
