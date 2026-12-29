"""Reads settings from the environment, and from backend/.env during development."""
import os
from pathlib import Path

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


def admin_path(value: str) -> str:
    """The admin address without slashes at the start and with one at the end."""
    path = value.strip("/")
    if not path or path == "admin":
        raise ImproperlyConfigured('ADMIN_PATH must be set to something other than "admin".')
    return f"{path}/"
