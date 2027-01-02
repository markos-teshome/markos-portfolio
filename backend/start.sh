#!/usr/bin/env bash
# Render start. Changes nothing in the database: migrations are run on purpose, see README.md.
set -euo pipefail
cd "$(dirname "$0")"

: "${PORT:?Render sets PORT. Set it by hand to try this elsewhere.}"
export DJANGO_SETTINGS_MODULE=config.settings.production
# By default Waitress removes the X-Forwarded headers. Django needs them, and TRUSTED_PROXIES says how far to trust them.
exec python -m waitress \
  --listen="0.0.0.0:${PORT}" \
  --threads=8 \
  --max-request-body-size=220000000 \
  --no-clear-untrusted-proxy-headers \
  --ident= \
  config.wsgi:application
