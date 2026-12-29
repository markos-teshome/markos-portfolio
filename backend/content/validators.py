"""Checks shared by the admin forms, the importer and the API."""
import ipaddress
import re
from urllib.parse import urlsplit

from django.core.exceptions import ValidationError

PARTIAL_DATE = re.compile(r"^(19|20)\d{2}(-(0[1-9]|1[0-2]))?$")
FILENAME = re.compile(r"\.(jpe?g|png|webp|gif|heic)$", re.IGNORECASE)
VAGUE_ALT = {"image", "photo", "picture", "screenshot", "screen shot", "project image", "certificate", "untitled"}


def validate_partial_date(value: str) -> None:
    if not PARTIAL_DATE.match(value):
        raise ValidationError("Write a year, such as 2026, or a year and month, such as 2026-06.")


def month_index(value: str, end: bool = False) -> int:
    """Months since year 0. A year on its own means its first or last month, as on the website."""
    year, _, month = value.partition("-")
    return int(year) * 12 + (int(month) if month else (12 if end else 1)) - 1


def check_period(start: str, end: str) -> None:
    if start and end and PARTIAL_DATE.match(start) and PARTIAL_DATE.match(end):
        if month_index(end, end=True) < month_index(start):
            raise ValidationError({"end": "The end is before the start."})


def validate_public_url(value: str) -> None:
    """Public https addresses only: no other protocols, credentials or local addresses."""
    message = "Use a full public address that starts with https:// and has no user name or password in it."
    if re.search(r"[\s\\\x00-\x1f\x7f]", value):
        raise ValidationError(message)
    try:
        parts = urlsplit(value)
        host = parts.hostname or ""
        _ = parts.port  # Raises for an invalid port.
    except ValueError as error:
        raise ValidationError(message) from error
    if parts.scheme != "https" or "@" in parts.netloc or "." not in host:
        raise ValidationError(message)
    if host.endswith((".local", ".localhost", ".internal")):
        raise ValidationError(message)
    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        return
    if not address.is_global:
        raise ValidationError(message)


YOUTUBE_HOSTS = {"youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtube-nocookie.com"}


def validate_video_url(value: str) -> None:
    validate_public_url(value)
    parts = urlsplit(value)
    if parts.hostname not in YOUTUBE_HOSTS and not parts.path.lower().endswith((".mp4", ".webm")):
        raise ValidationError("Use a YouTube address, or an address that ends in .mp4 or .webm.")


def validate_social_url(value: str) -> None:
    if value.startswith("mailto:"):
        from django.core.validators import validate_email

        validate_email(value.removeprefix("mailto:"))
        return
    validate_public_url(value)


def alt_problem(alt: str) -> str | None:
    """Why this text would not help somebody who cannot see the picture, or None."""
    text = alt.strip()
    if not text:
        return "Describe what the picture shows before publishing it."
    if len(text) < 8 or text.lower() in VAGUE_ALT or FILENAME.search(text):
        return 'Say what the picture shows, such as "Dashboard listing traffic citations by date".'
    return None
