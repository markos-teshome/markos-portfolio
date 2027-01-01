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

## Production checklist

Not deployed yet. Start with `DJANGO_SETTINGS_MODULE=config.settings.production` and the values listed in
`.env.example`. Django refuses to start if one is missing or not https.

1. Create the PostgreSQL database, then run `migrate`, `createcachetable`, `collectstatic` and `createsuperuser`.
2. Run `waitress-serve` (or another WSGI server) with `config.wsgi:application`, behind a proxy that provides HTTPS.
   Set `TRUSTED_PROXIES` to the number of proxies, and make sure they overwrite `X-Forwarded-For` and
   `X-Forwarded-Proto`. Waitress also needs `--trusted-proxy`, or it removes these headers.
3. Put `DATA_DIR` on a permanent, backed-up disk. Many hosts delete local files at every deployment.
4. Build the frontend with `npm run build:api` and `VITE_API_BASE_URL` set to the public API address. Rebuild after
   adding a project so that search engines and link previews get its title. Visitors see it without a rebuild.
5. Schedule `purge_messages --delete` and database backups. Raise `HSTS_SECONDS` once HTTPS works.
6. Set `CONTACT_NOTIFY_EMAIL` and the `EMAIL_` values if you want an email for each message.

## Amharic

The website is in English only. The Amharic fields and texts stay in the database, and the API still answers
`?lang=am`. The dashboard hides them. `STUDIO_AMHARIC = True` in `config/settings/base.py` brings back the fields,
statistics and translation pages. `scripts/amharic/` holds the Amharic for a fresh import.

`manage.py apply_redesign_text` puts the texts of the redesign into the profile, highlights, research statement and
technology groups, and with `--portrait FILE` the suit photo. It only changes a text that is still one the first import or
this command wrote, and never replaces a portrait chosen in the dashboard. Once only, it also adds two research interests and
a separate group for the machine learning tools.
