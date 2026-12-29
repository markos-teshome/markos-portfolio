"""
Starts Django for the browser tests (`npm run test:api` in frontend/) on port 8010.

Uses only backend/var/e2e, which is emptied at every start. The editor account made here exists
only in that throwaway database, with a random password.
"""
import json
import os
import secrets
import shutil
import subprocess
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
DATA = BACKEND / "var" / "e2e"

if __name__ == "__main__":
    shutil.rmtree(DATA, ignore_errors=True)
    DATA.mkdir(parents=True, exist_ok=True)
    if (DATA / "db.sqlite3").exists():
        sys.exit("The previous test server is still running.")
    os.environ.update(
        DJANGO_SETTINGS_MODULE="tests.e2e_settings", TEST_DATA_DIR=str(DATA), TEST_BASE_URL="http://127.0.0.1:8010"
    )
    sys.path.insert(0, str(BACKEND))
    os.chdir(BACKEND)
    export = DATA / "content.json"
    subprocess.run(["node", "scripts/export_content.mjs", str(export)], check=True)

    import django

    django.setup()
    from django.contrib.auth import get_user_model
    from django.core.management import call_command
    from django_otp.plugins.otp_totp.models import TOTPDevice

    call_command("migrate", verbosity=0)
    call_command("import_content", file=export)
    password = secrets.token_urlsafe(24)
    user = get_user_model().objects.create_superuser("e2e-editor", password=password)
    device = TOTPDevice.objects.create(user=user, name="default", confirmed=True)
    (DATA / "login.json").write_text(json.dumps({"username": "e2e-editor", "password": password, "key": device.key}))
    call_command("runserver", "127.0.0.1:8010", use_reloader=False)
