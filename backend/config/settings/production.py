"""Production. Refuses to start when anything important is missing."""
from django.core.exceptions import ImproperlyConfigured

from config import env

from .base import *  # noqa: F403

DEBUG = False
SECRET_KEY = env.required("SECRET_KEY")
if len(SECRET_KEY) < 50 or "change-me" in SECRET_KEY:
    raise ImproperlyConfigured("SECRET_KEY must be a random value of at least 50 characters.")
ADMIN_PATH = env.admin_path(env.required("ADMIN_PATH"))
ALLOWED_HOSTS = env.split(env.required("ALLOWED_HOSTS"))
CORS_ALLOWED_ORIGINS = env.split(env.required("CORS_ALLOWED_ORIGINS"))
CSRF_TRUSTED_ORIGINS = env.split(env.required("CSRF_TRUSTED_ORIGINS"))
PUBLIC_BASE_URL = env.required("PUBLIC_BASE_URL").rstrip("/")
if "*" in ALLOWED_HOSTS:
    raise ImproperlyConfigured("List the exact hosts in ALLOWED_HOSTS.")
for origin in [*CORS_ALLOWED_ORIGINS, *CSRF_TRUSTED_ORIGINS, PUBLIC_BASE_URL]:
    if not origin.startswith("https://"):
        raise ImproperlyConfigured(f"{origin} must start with https://")

DATABASES = {"default": env.postgres(env.required("DATABASE_URL"))}
MEDIA_S3 = env.object_storage()  # Nothing durable is ever written to the disk of the server.

# Shared by all worker processes, so rate limits count every request. Run `createcachetable` once.
CACHES = {"default": {"BACKEND": "django.core.cache.backends.db.DatabaseCache", "LOCATION": "cache"}}
STORAGES = {
    "default": {"BACKEND": "content.media.PrivateStorage"},
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
}

SECURE_SSL_REDIRECT = True
SECURE_REDIRECT_EXEMPT = [r"^healthz/$"]  # The host asks over plain http, inside its own network.
SECURE_HSTS_SECONDS = env.number("HSTS_SECONDS", 3600)  # Raise to 31536000 once HTTPS is proven.
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SESSION_COOKIE_NAME = "__Host-session"
CSRF_COOKIE_NAME = "__Host-csrf"
# The server itself only speaks http, so a proxy must stand in front and say how the visitor connected.
# The server is not reachable from the internet in any other way.
if env.number("TRUSTED_PROXIES", 0) < 1:
    raise ImproperlyConfigured("TRUSTED_PROXIES must be at least 1.")
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

if env.text("EMAIL_HOST"):
    EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
    EMAIL_HOST = env.text("EMAIL_HOST")
    EMAIL_PORT = env.number("EMAIL_PORT", 587)
    EMAIL_HOST_USER = env.text("EMAIL_HOST_USER")
    EMAIL_HOST_PASSWORD = env.text("EMAIL_HOST_PASSWORD")
    EMAIL_USE_TLS = True
else:
    EMAIL_BACKEND = "django.core.mail.backends.dummy.EmailBackend"
