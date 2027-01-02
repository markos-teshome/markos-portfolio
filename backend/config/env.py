"""Reads settings from the environment, and from backend/.env during development."""
import os
from pathlib import Path

import certifi
import dj_database_url
from django.core.exceptions import ImproperlyConfigured


def load_env_file(path: Path) -> None:
    """Real environment variables win over the file."""
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip("\"'"))


def text(name: str, default: str = "") -> str:
    return os.environ.get(name, "").strip() or default


def required(name: str) -> str:
    value = text(name)
    if not value:
        raise ImproperlyConfigured(f"Set the environment variable {name}.")
    return value


def split(value: str) -> list[str]:
    return [item.strip() for item in value.split(",") if item.strip()]


def number(name: str, default: int) -> int:
    value = text(name)
    try:
        return int(value) if value else default
    except ValueError as error:
        raise ImproperlyConfigured(f"{name} must be a whole number.") from error


def postgres(url: str, local_test: bool = False) -> dict:
    """Connection settings for Neon. Everything the provider put in the address is kept."""
    try:
        database = dj_database_url.parse(url, conn_max_age=60, conn_health_checks=True)
    except Exception:  # The original error could repeat the address, which holds the password.
        raise ImproperlyConfigured("DATABASE_URL is not a valid database address.") from None
    if database["ENGINE"] != "django.db.backends.postgresql" or not database["HOST"] or not database["NAME"]:
        raise ImproperlyConfigured("DATABASE_URL must be a PostgreSQL address that starts with postgresql://")
    options = database.setdefault("OPTIONS", {})
    options.setdefault("connect_timeout", 15)  # A sleeping database needs a moment.
    if local_test:
        return database
    if options.get("sslmode") not in ("require", "verify-ca", "verify-full"):
        raise ImproperlyConfigured("DATABASE_URL must end with ?sslmode=require, as Neon shows it.")
    if "-pooler" in database["HOST"].split(".")[0]:
        raise ImproperlyConfigured("DATABASE_URL must be the direct address. Turn “Connection pooling” off in Neon, or use DATABASE_URL_UNPOOLED from Vercel.")
    if not database["PASSWORD"]:
        raise ImproperlyConfigured("DATABASE_URL has no password. Copy it from Neon with the password shown, not from a database with OIDC tokens.")
    if options["sslmode"] != "require":
        options.setdefault("sslrootcert", certifi.where())  # The PostgreSQL driver has no list of certificates of its own.
    return database


def object_storage(local_test: bool = False) -> dict:
    """The private bucket. The names of the first four are those Neon shows."""
    endpoint = required("AWS_ENDPOINT_URL_S3").rstrip("/")
    if not endpoint.startswith("https://") and not local_test:
        raise ImproperlyConfigured("AWS_ENDPOINT_URL_S3 must start with https://")
    return {
        "endpoint": endpoint,
        "region": required("AWS_REGION"),
        "access_key": required("AWS_ACCESS_KEY_ID"),
        "secret_key": required("AWS_SECRET_ACCESS_KEY"),
        "bucket": required("MEDIA_BUCKET"),
    }


def admin_path(value: str) -> str:
    """The admin address without slashes at the start and with one at the end."""
    path = value.strip("/")
    if not path or path == "admin":
        raise ImproperlyConfigured('ADMIN_PATH must be set to something other than "admin".')
    return f"{path}/"
