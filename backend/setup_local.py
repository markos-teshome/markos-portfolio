"""Creates backend/.env for development with a random key. Never changes an existing file."""
import secrets
from pathlib import Path

target = Path(__file__).resolve().parent / ".env"
if target.exists():
    print("backend/.env already exists. Nothing was changed.")
else:
    target.write_text(
        "# Private settings for this computer. Do not commit or share.\n"
        f"SECRET_KEY={secrets.token_urlsafe(64)}\n"
        "ADMIN_PATH=studio\n",
        encoding="utf-8",
    )
    print("Created backend/.env with a new random key.")
