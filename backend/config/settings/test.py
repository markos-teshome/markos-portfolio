"""Automated tests: a throwaway database and folder, and nothing read from backend/.env."""
import os
import tempfile
from pathlib import Path

os.environ["DATA_DIR"] = os.environ.get("TEST_DATA_DIR") or tempfile.mkdtemp(prefix="portfolio-test-")

from config import env  # noqa: E402

from .base import *  # noqa: E402, F403
from .base import DATA_DIR  # noqa: E402

DEBUG = False
SECRET_KEY = "only-for-automated-tests"
ADMIN_PATH = "studio/"
ALLOWED_HOSTS = ["127.0.0.1", "localhost", "testserver"]
PUBLIC_BASE_URL = os.environ.get("TEST_BASE_URL", "http://testserver")
CORS_ALLOWED_ORIGINS = ["http://localhost:5173", "http://localhost:4174"]
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": Path(DATA_DIR) / "db.sqlite3",
        "OPTIONS": {"timeout": 20, "transaction_mode": "IMMEDIATE"},
        "TEST": {"NAME": ":memory:"},
    }
}
if os.environ.get("TEST_POSTGRES_URL"):
    # The same tests on a disposable PostgreSQL server on this computer. Never a real one.
    DATABASES["default"] = env.postgres(os.environ["TEST_POSTGRES_URL"], local_test=True)
    if DATABASES["default"]["HOST"] not in ("127.0.0.1", "localhost"):
        raise RuntimeError("TEST_POSTGRES_URL must point to this computer.")
    DATABASES["default"]["CONN_MAX_AGE"] = 0
EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]
WHITENOISE_USE_FINDERS = True
WHITENOISE_AUTOREFRESH = True
