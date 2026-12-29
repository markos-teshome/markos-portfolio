"""Development on this computer: SQLite, debug pages, and no real email."""
from pathlib import Path

from config import env

env.load_env_file(Path(__file__).resolve().parents[2] / ".env")  # Before base, which reads some values.

from .base import *  # noqa: E402, F403
from .base import DATA_DIR  # noqa: E402

DATA_DIR.mkdir(parents=True, exist_ok=True)

DEBUG = True
SECRET_KEY = env.required("SECRET_KEY")
ADMIN_PATH = env.admin_path(env.text("ADMIN_PATH", "studio"))
ALLOWED_HOSTS = ["127.0.0.1", "localhost"]
PUBLIC_BASE_URL = env.text("PUBLIC_BASE_URL", "http://127.0.0.1:8000").rstrip("/")

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": DATA_DIR / "db.sqlite3",
        "OPTIONS": {"timeout": 20, "transaction_mode": "IMMEDIATE"},
    }
}

CORS_ALLOWED_ORIGINS = env.split(
    env.text(
        "CORS_ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
    )
)

# Prints notifications in the terminal instead of sending them.
EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
