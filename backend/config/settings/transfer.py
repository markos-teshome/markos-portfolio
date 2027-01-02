"""
Only for scripts/prepare_neon.py, which runs on the owner's computer. `default` is Neon, `copy` is a
SQLite file: a snapshot of the local database, or a new backup. Never used to run the site.
"""
import os
import secrets

from config import env

from .base import *  # noqa: F403

LOCAL_TEST = os.environ.get("TRANSFER_LOCAL_TEST") == "yes"
DEBUG = False
SECRET_KEY = secrets.token_urlsafe(50)  # Nothing that is stored depends on it.
ADMIN_PATH = "unused/"
ALLOWED_HOSTS: list[str] = []
CORS_ALLOWED_ORIGINS = ["https://unused.invalid"]
PUBLIC_BASE_URL = "https://unused.invalid"
DATABASES = {
    "default": env.postgres(env.required("DATABASE_URL"), local_test=LOCAL_TEST),
    "copy": {"ENGINE": "django.db.backends.sqlite3", "NAME": env.required("TRANSFER_SQLITE")},
}
CACHES = {"default": {"BACKEND": "django.core.cache.backends.db.DatabaseCache", "LOCATION": "cache"}}
MEDIA_S3 = env.object_storage(local_test=LOCAL_TEST)
LOGGING["root"]["level"] = "WARNING"  # type: ignore[index]  # noqa: F405
