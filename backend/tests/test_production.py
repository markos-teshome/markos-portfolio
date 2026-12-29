import os
import subprocess
import sys

from django.conf import settings
from django.test import SimpleTestCase

GOOD = {
    "SECRET_KEY": "k9" * 30 + "xYz!", "ADMIN_PATH": "private-desk", "ALLOWED_HOSTS": "api.example.com",
    "CORS_ALLOWED_ORIGINS": "https://example.com", "CSRF_TRUSTED_ORIGINS": "https://api.example.com",
    "PUBLIC_BASE_URL": "https://api.example.com", "DATABASE_URL": "postgresql://u:p@127.0.0.1:5432/none",
}


class ProductionSettingsTests(SimpleTestCase):
    def start(self, **changes):
        clean = {key: value for key, value in os.environ.items() if key not in GOOD}
        env = {**clean, **GOOD, **changes, "DJANGO_SETTINGS_MODULE": "config.settings.production"}
        return subprocess.run([sys.executable, "manage.py", "check", "--deploy"], cwd=settings.BACKEND_DIR, env=env,
                              capture_output=True, text=True, timeout=60)

    def test_complete_settings_pass_the_deployment_check(self):
        result = self.start()
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_refuses_unsafe_settings(self):
        for name, value in (("SECRET_KEY", ""), ("ALLOWED_HOSTS", "*"), ("CORS_ALLOWED_ORIGINS", "http://example.com"),
                            ("ADMIN_PATH", "admin"), ("DATABASE_URL", "sqlite:///x.sqlite3")):
            self.assertNotEqual(self.start(**{name: value}).returncode, 0, name)
