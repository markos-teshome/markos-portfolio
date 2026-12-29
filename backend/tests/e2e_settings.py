"""For the browser tests: a disposable database, and an email server that does not exist."""
from config.settings.test import *  # noqa: F403

EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
EMAIL_HOST = "127.0.0.1"
EMAIL_PORT = 9  # Nothing listens here, so every notification fails.
EMAIL_TIMEOUT = 2
CONTACT_NOTIFY_EMAIL = "owner@example.com"
CONTACT_RATE = "4/hour"
