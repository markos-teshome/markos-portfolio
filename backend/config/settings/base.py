"""Settings shared by every environment. Nothing here is secret."""
from pathlib import Path

from django.utils.csp import CSP

from config import env

BACKEND_DIR = Path(__file__).resolve().parents[2]

# Everything that must never be published or committed lives in one ignored folder.
DATA_DIR = Path(env.text("DATA_DIR", str(BACKEND_DIR / "var"))).resolve()
PRIVATE_MEDIA_ROOT = DATA_DIR / "private"
MEDIA_ROOT = DATA_DIR / "public"
MEDIA_S3: dict | None = None  # Production keeps files in a private bucket instead. See content/storage.py.

INSTALLED_APPS = [
    "dashboard",  # First, so its templates replace those of the admin and two-factor packages.
    "dashboard.apps.DashboardAdminConfig",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "corsheaders",
    "rest_framework",
    "django_otp",
    "django_otp.plugins.otp_static",
    "django_otp.plugins.otp_totp",
    "two_factor",
    "content",
    "inbox",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.middleware.csp.ContentSecurityPolicyMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django_otp.middleware.OTPMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "config.health.FileStorageErrors",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.template.context_processors.csp",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 12}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LOGIN_URL = "two_factor:login"
LOGIN_REDIRECT_URL = "admin:index"
LOGOUT_REDIRECT_URL = "two_factor:login"
OTP_TOTP_ISSUER = "Markos portfolio"
SESSION_COOKIE_AGE = 60 * 60 * 12
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Lax"
CSRF_COOKIE_SAMESITE = "Lax"

LANGUAGE_CODE = "en"
TIME_ZONE = "Africa/Addis_Ababa"
USE_I18N = True
USE_TZ = True
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

STATIC_URL = "/static/"
STATIC_ROOT = BACKEND_DIR / "staticfiles"

# Uploads. Originals are never under MEDIA_ROOT, which holds only approved copies.
# The website is in English only. True brings the Amharic fields, statistics and pages of the dashboard back.
# The texts stay in the database either way.
STUDIO_AMHARIC = False

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
MAX_IMAGE_PIXELS = 40_000_000
MAX_IMAGE_SIDE = 12_000
IMAGE_WIDTHS = (480, 960, 1600)
FILE_UPLOAD_PERMISSIONS = 0o600
# The project form has many rows, and each one sends several fields.
DATA_UPLOAD_MAX_NUMBER_FIELDS = 5000

REST_FRAMEWORK = {
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_PARSER_CLASSES": ["rest_framework.parsers.JSONParser"],
    "DEFAULT_AUTHENTICATION_CLASSES": [],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.AllowAny"],
    "UNAUTHENTICATED_USER": None,
    # How many trusted proxies stand in front of the app. 0 ignores X-Forwarded-For.
    "NUM_PROXIES": env.number("TRUSTED_PROXIES", 0),
}

CORS_URLS_REGEX = r"^/api/"
CORS_ALLOW_METHODS = ("GET", "HEAD", "OPTIONS", "POST")
CORS_ALLOW_HEADERS = ("accept", "content-type")

# Contact form
CONTACT_RATE = env.text("CONTACT_RATE", "8/hour")
CONTACT_MAX_BODY_BYTES = 32 * 1024
CONTACT_DUPLICATE_MINUTES = 10
CONTACT_NOTIFY_EMAIL = env.text("CONTACT_NOTIFY_EMAIL")
LOGIN_ATTEMPTS = 20  # Per address, every 15 minutes.
DEFAULT_FROM_EMAIL = env.text("DEFAULT_FROM_EMAIL", "portfolio@localhost")
EMAIL_TIMEOUT = 5

SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = "same-origin"
X_FRAME_OPTIONS = "DENY"
SECURE_CSP = {
    "default-src": [CSP.SELF],
    "img-src": [CSP.SELF, "data:"],
    "style-src": [CSP.SELF, CSP.UNSAFE_INLINE],
    "object-src": [CSP.NONE],
    "base-uri": [CSP.SELF],
    "form-action": [CSP.SELF],
    "frame-ancestors": [CSP.NONE],
}

# Requests are logged by address and status only. Bodies and form contents never are, and
# Django's error emails, which would include them, are switched off.
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {"plain": {"format": "{asctime} {levelname} {name}: {message}", "style": "{"}},
    "handlers": {"console": {"class": "logging.StreamHandler", "formatter": "plain"}},
    "root": {"handlers": ["console"], "level": "INFO"},
    "loggers": {"django": {"handlers": ["console"], "level": "INFO", "propagate": False}},
}
