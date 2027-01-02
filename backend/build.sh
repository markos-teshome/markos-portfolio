#!/usr/bin/env bash
# Render build. Needs the production settings, but connects to neither the database nor the file storage.
set -euo pipefail
cd "$(dirname "$0")"

python -c 'import sys; assert sys.version_info[:2] == (3, 14), f"Python 3.14 is needed, this is {sys.version}. Set PYTHON_VERSION."'
python -m pip install --disable-pip-version-check -r requirements.txt
export DJANGO_SETTINGS_MODULE=config.settings.production
python manage.py check --deploy
python manage.py collectstatic --no-input
