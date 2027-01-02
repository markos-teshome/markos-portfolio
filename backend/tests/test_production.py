import http.client
import os
import re
import socket
import subprocess
import sys
import time

import certifi
from django.conf import settings
from django.test import SimpleTestCase

from config import env as config_env

GOOD = {
    "SECRET_KEY": "k9" * 30 + "xYz!", "ADMIN_PATH": "private-desk", "ALLOWED_HOSTS": "api.example.com",
    "CORS_ALLOWED_ORIGINS": "https://example.com", "CSRF_TRUSTED_ORIGINS": "https://api.example.com",
    "PUBLIC_BASE_URL": "https://api.example.com", "DATABASE_URL": "postgresql://u:p@127.0.0.1:5432/none?sslmode=require&channel_binding=require", "TRUSTED_PROXIES": "1",
    "AWS_ENDPOINT_URL_S3": "https://storage.invalid", "AWS_REGION": "us-east-2", "AWS_ACCESS_KEY_ID": "k",
    "AWS_SECRET_ACCESS_KEY": "s", "MEDIA_BUCKET": "portfolio-media",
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
                            ("ADMIN_PATH", "admin"), ("DATABASE_URL", "sqlite:///x.sqlite3"), ("DATABASE_URL", "postgresql://u:hidden-pw@db.example.com/none"),
                            ("DATABASE_URL", "postgresql://u:hidden-pw@ep-a-pooler.example.com/none?sslmode=require"), 
                            ("DATABASE_URL", "postgresql://u@ep-a.example.com/none?sslmode=require"), ("TRUSTED_PROXIES", "0"),
                            ("AWS_ENDPOINT_URL_S3", "http://storage.invalid"), ("MEDIA_BUCKET", ""), ("AWS_SECRET_ACCESS_KEY", "")):
            with self.subTest(name=name, value=value):
                result = self.start(**{name: value})
                self.assertNotEqual(result.returncode, 0)
                self.assertNotIn("hidden-pw", result.stdout + result.stderr)


class NeonAddressTests(SimpleTestCase):
    def test_everything_from_the_provider_is_kept(self):
        options = config_env.postgres("postgresql://u:p@ep-a.example.com/db?sslmode=require&channel_binding=require")["OPTIONS"]
        self.assertEqual((options["sslmode"], options["channel_binding"]), ("require", "require"))
        self.assertNotIn("sslrootcert", options)

    def test_strict_certificate_checks_get_a_list_of_certificates(self):
        address = "postgresql://u:p@ep-a.example.com/db?sslmode=verify-full"
        self.assertEqual(config_env.postgres(address)["OPTIONS"]["sslrootcert"], certifi.where())
        self.assertEqual(config_env.postgres(f"{address}&sslrootcert=system")["OPTIONS"]["sslrootcert"], "system")


class ProductionServerTests(SimpleTestCase):
    """The real server, started with the options of start.sh. Its database address leads nowhere."""

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        script = (settings.BACKEND_DIR / "start.sh").read_bytes()
        assert b"\r" not in script + (settings.BACKEND_DIR / "build.sh").read_bytes(), "Linux needs LF line endings"
        options = re.findall(r"^  (--\S*)", script.decode(), re.MULTILINE)
        with socket.socket() as free:
            free.bind(("127.0.0.1", 0))
            cls.port = free.getsockname()[1]
        options = [option.replace('"0.0.0.0:${PORT}"', f"127.0.0.1:{cls.port}") for option in options]
        env = {**{k: v for k, v in os.environ.items() if k not in GOOD}, **GOOD, "DJANGO_SETTINGS_MODULE": "config.settings.production"}
        cls.server = subprocess.Popen([sys.executable, "-m", "waitress", *options, "config.wsgi:application"], cwd=settings.BACKEND_DIR,
                                      env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        cls.addClassCleanup(cls.server.wait)
        cls.addClassCleanup(cls.server.kill)
        for _ in range(120):
            with socket.socket() as test:
                if test.connect_ex(("127.0.0.1", cls.port)) == 0:
                    return
            time.sleep(0.5)
        raise AssertionError("The server did not start")

    def ask(self, path, method="GET", **headers):
        connection = http.client.HTTPConnection("127.0.0.1", self.port, timeout=30)
        connection.request(method, path, headers={"Host": "api.example.com", **{k.replace("_", "-"): v for k, v in headers.items()}})
        response = connection.getresponse()
        response.body = response.read()
        connection.close()
        return response

    def test_health_check_needs_neither_https_nor_a_database(self):
        response = self.ask("/healthz/")
        self.assertEqual((response.status, response.body), (200, b"ok"))
        self.assertIsNone(response.getheader("Set-Cookie"))

    def test_https_comes_from_the_header_of_the_proxy(self):
        response = self.ask("/nothing/")
        self.assertEqual((response.status, response.getheader("Location")), (301, "https://api.example.com/nothing/"))
        response = self.ask("/nothing/", X_Forwarded_Proto="https")
        self.assertEqual(response.status, 404)
        self.assertIn("max-age=", response.getheader("Strict-Transport-Security"))
        self.assertIn("default-src 'self'", response.getheader("Content-Security-Policy"))

    def test_other_hosts_and_origins_are_refused(self):
        for path in ("/healthz/", "/nothing/"):
            self.assertEqual(self.ask(path, Host="evil.example", X_Forwarded_Proto="https").status, 400)
        asks = {"Access_Control_Request_Method": "POST", "Access_Control_Request_Headers": "content-type", "X_Forwarded_Proto": "https"}
        allowed = self.ask("/api/v1/contact/", "OPTIONS", Origin="https://example.com", **asks)
        self.assertEqual(allowed.getheader("Access-Control-Allow-Origin"), "https://example.com")
        for origin in ("https://evil.example", "https://preview-example.vercel.app", "http://example.com"):
            self.assertIsNone(self.ask("/api/v1/contact/", "OPTIONS", Origin=origin, **asks).getheader("Access-Control-Allow-Origin"))
