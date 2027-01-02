# Portfolio backend

Django and Django REST Framework. It stores the content of the site, serves it at `/api/v1/`, receives the
contact form, and provides a private dashboard based on Django Admin with two-factor sign-in.

## First setup (Windows PowerShell)

Requires Python 3.14 and, for the content import, Node.js 22.22 or later.

```powershell
cd backend
py -3.14 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe setup_local.py          # writes .env with a random key, never overwrites it
.\.venv\Scripts\python.exe manage.py migrate
node scripts\export_content.mjs                    # reads frontend/src/data
.\.venv\Scripts\python.exe manage.py import_content --dry-run
.\.venv\Scripts\python.exe manage.py import_content
.\.venv\Scripts\python.exe manage.py createsuperuser
```

The virtual environment does not need to be activated.

## Every day

Two terminals:

```powershell
cd backend;  .\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
cd frontend; npm.cmd run dev:api
```

| Address | What |
| --- | --- |
| http://localhost:5173 | The site, with content from Django |
| http://127.0.0.1:8000/studio/ | Dashboard. The name comes from `ADMIN_PATH` in `.env` |
| http://127.0.0.1:8000/api/v1/projects/?lang=en | Example of the API |

`npm.cmd run dev` shows the site with the local files in `frontend/src/data` and does not need Django.

## Signing in

The first sign-in asks for the password, then opens the two-factor setup: scan the code with an authenticator
app and enter the six digits. Afterwards open **Account security** and print backup tokens. Every private page,
including previews and private files, needs both steps.

Lost phone: use a backup token. Without one, on the computer that runs the site:
`manage.py two_factor_disable USERNAME`, then sign in and set it up again. Lost password: `manage.py changepassword USERNAME`.

## Structure

| Folder | Contents |
| --- | --- |
| `config/` | Settings for local, production and tests, and addresses |
| `content/` | Models, publishing rules, private files and public copies, API, importer, forms |
| `inbox/` | Contact form and messages |
| `dashboard/` | Markos Portfolio Studio: menu, overview, media library, translation pages (hidden), preview, templates, styles |
| `scripts/` | Export of the React content, comparison of the API with it |
| `tests/` | Backend tests, and the disposable server for the browser tests |
| `var/` | Local database, uploads, backups. Private and ignored |

## Rules worth knowing

- New items are drafts. Links, certificates and PDFs have their own switch, which is off.
- Drafts are removed at every level: a draft technology or project is not named by anything that uses it.
- Uploads stay in `var/private`. Publishing makes resized copies without metadata in `var/public` under a random
  name. Unpublishing deletes them, and the old address stops working at once.
- `ETag` is made from the content, so every change is visible at the next refresh.
- The API contract is `frontend/src/types/content.ts`. `content/serializers.py` lists every public field.

## Commands

| `manage.py ...` | Purpose |
| --- | --- |
| `import_content [--dry-run]` | Adds missing records from the export. Never changes existing ones |
| `backup_data` | Zips the local database and private files into `var/backups` |
| `purge_messages [--delete]` | Counts, or deletes, messages older than the period in Website settings |
| `sync_media` | Repairs the public copies of files. Normally not needed |

`purge_messages` does not run by itself. To schedule it, create a daily task in Windows Task Scheduler or in the
hosting provider's scheduler that runs `manage.py purge_messages --delete`.

## Dashboard

A custom theme on Django Admin, with no extra package.

- `dashboard/menu.py` holds the sidebar. A model that is not listed there still appears under "Other".
- A `ModelAdmin` in `content/admin.py` gets tabs from its `tabs` list: ID, label, field section names, row prefixes. Every
  section must be on a tab, which `tests/test_studio.py` checks for projects.
- `static/dashboard/studio.js` adds tabs, picture previews and hints. Forms also work without it.
- Colours are the `--s-*` variables in `static/dashboard/dashboard.css`, each with a light and a dark value.
- The content security policy forbids inline scripts and `eval`. That is why Django Unfold was not used: it lists support for
  Django 6.1, but its interface needs `unsafe-eval`.
- Fonts: Inter and Noto Sans Ethiopic (SIL Open Font License). Icons: Lucide (ISC).

## Tests

```powershell
$env:DJANGO_SETTINGS_MODULE = "config.settings.test"
.\.venv\Scripts\python.exe manage.py test tests
Remove-Item Env:DJANGO_SETTINGS_MODULE
node scripts\compare_content.mjs                   # needs the running server
cd ..\frontend; npm.cmd run test:api               # browser tests with a disposable Django server
```

`compare_content.mjs` is for checking a fresh import. It reports every edit made in the dashboard as a difference.

## Production

Render runs Django, Neon holds PostgreSQL and the private bucket, Vercel serves the site. Settings:
`config.settings.production`, which refuses to start when a value from `.env.example` is missing or unsafe.

| File | Purpose |
| --- | --- |
| `build.sh` | Installs, checks and collects static files. Connects to neither the database nor the storage |
| `start.sh` | Starts Waitress on `PORT`. Changes nothing in the database |
| `content/storage.py` | Local folders, or the bucket when `MEDIA_S3` is set. There is no fallback between them |
| `config/health.py` | `/healthz/`, and a 503 when the storage fails |
| `deploy/*.example` | Placeholders for the values of Render and `prepare_neon.py` |
| `scripts/prepare_neon.py` | Moves the local content once. Afterwards: backups, migrations and other maintenance |

- Files: `originals/` and `approved/` in one private bucket. Visitors get approved copies through Django only.
- Migrations never run by themselves. Use `scripts/prepare_neon.py --manage migrate` before deploying code that needs them.
- `backup_data` is for the local database. `scripts/prepare_neon.py --backup` is for production.
- `/ADMIN_PATH/connection/` shows which number `TRUSTED_PROXIES` needs.
- All file access goes through `content/storage.py`. A new content model also needs an entry in `CONTENT` in `prepare_neon.py`.

Tests of the bucket and the transfer need `pip install -r requirements-dev.txt`. The transfer tests, and the whole suite on
PostgreSQL, also need `TEST_POSTGRES_URL`, the address of a disposable server on this computer.

## Amharic

The website is in English only. The Amharic fields and texts stay in the database, and the API still answers
`?lang=am`. The dashboard hides them. `STUDIO_AMHARIC = True` in `config/settings/base.py` brings back the fields,
statistics and translation pages. `scripts/amharic/` holds the Amharic for a fresh import.

`manage.py apply_redesign_text` puts the texts of the redesign into the profile, highlights, research statement and
technology groups, and with `--portrait FILE` the suit photo. It only changes a text that is still one the first import or
this command wrote, and never replaces a portrait chosen in the dashboard. Once only, it also adds two research interests and
a separate group for the machine learning tools.
