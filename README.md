# Markos Teshome Shiferaw: portfolio

Personal portfolio website of Markos Teshome Shiferaw, a software engineer in Addis Ababa, Ethiopia.

The frontend runs on its own with local content, or with the Django backend.

## Repository layout

```
frontend/              React application
  e2e/                 Browser and accessibility tests (Playwright, axe)
  public/              Favicon, social image, and folders for photos, CVs and screenshots
  vite-plugins/        Build steps: published content, asset detection, per-route HTML, robots.txt, sitemap
  src/
    data/              All site content, typed, including unpublished drafts
    text/              Interface text
    types/             Content types, which the API follows
    services/          Loading and preparing content, API client, contact form
    components/        art, common, layout and ui components
    sections/          Homepage sections
    pages/             One file per route
    context/           Theme and content providers
    styles/            Design tokens and global styles
backend/               Django API, contact inbox and private dashboard
```

## Stack

React, TypeScript, Vite, Tailwind CSS, Motion, React Router, React Hook Form,
Zod and Axios.
Tests use Vitest, React Testing Library and Playwright.

## Getting started

Requires Node.js 22.22 or later.

```bash
cd frontend
npm install
npm run dev
```

The site opens at http://localhost:5173. If PowerShell blocks `npm`, use `npm.cmd` instead.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Type check and production build in `dist/` |
| `npm run preview` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run test` | Unit and component tests |
| `npm run test:e2e` | Browser tests against the production build. Needs Google Chrome; run `npm run build` first |

## Updating content

Edit the files in `frontend/src/data`. Optional fields, such as a project's `links`, `images`,
`video` or `lessons`, appear on the site once they are filled in.

- `published: false` keeps an item on file. The build removes it, so it is never sent to the browser.
- `order` sets the display order.
- `visible: false` hides one project link. Only `https://` links are published.

The resume pages can be printed or saved as PDF from the browser. These files are picked up
automatically when they exist, and a fallback is shown until then:

| File | Used for |
| --- | --- |
| `frontend/public/images/profile.webp` | Portrait on the homepage and About page, unless one is chosen in the dashboard (present, 250 x 250 px) |
| `frontend/public/documents/Markos_Teshome_CV.pdf` | Download button on `/resume` |
| `frontend/public/documents/Markos_Academic_CV.pdf` | Download button on `/academic-cv` |

Restart is not needed in development. In production, rebuild after adding files.

## Configuration

Copy `frontend/.env.example` to `frontend/.env.local`. All `VITE_` values are public.

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_CONTENT_SOURCE` | `local` | `local` uses `src/data` and makes no API requests. `api` loads content from the API |
| `VITE_API_BASE_URL` | `http://127.0.0.1:8000/api/v1/` | API address, used only in `api` mode |
| `VITE_SITE_URL` | empty | Production origin. Enables canonical URLs, absolute social tags and the sitemap |

In `local` mode the contact form opens an email draft. It does not send messages itself. In `api` mode the backend stores
the message.

## Hosting

| Part | Provider | Root directory |
| --- | --- | --- |
| Site | Vercel, settings in `frontend/vercel.json` | `frontend` |
| API and dashboard | Render, `bash build.sh` and `bash start.sh` | `backend` |
| Database and private files | Neon | |

Vercel needs `VITE_API_BASE_URL` and `VITE_SITE_URL`, and the build stops without them. It reads the published projects from the
API, so the API must be online first. Rebuild after adding or renaming a project, so that search engines and link previews get
its title. Visitors see content changes without a rebuild.

## Backend

Django REST Framework API and a private dashboard for all content, with SQLite for development and PostgreSQL for
production. Setup, commands and the production notes are in [backend/README.md](backend/README.md).

| Command (in `frontend/`) | Content from |
| --- | --- |
| `npm run dev`, `npm run build` | `src/data` |
| `npm run dev:api`, `npm run build:api` | The API at `VITE_API_BASE_URL` |

In API mode no local content is included in the build, and the site shows an error with a retry button if the API cannot
be reached. `npm run test:api` runs browser tests against a disposable Django server.

## Licences

The Ethiopic font subset in `frontend/src/assets/fonts` comes from Noto Sans Ethiopic, under the SIL
Open Font License included beside it.
