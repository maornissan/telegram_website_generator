# Telegram Website Generator

A Telegram bot that generates a complete, ready-to-serve website from a short
brief. You configure what you want through a settings menu, tap **Create**, and
a pipeline of cooperating AI agents writes the content, fetches images,
generates a logo, builds every page, and assembles a polished site — streaming
live progress back into the chat.

Built with **NestJS 11**, **TypeScript**, **TypeORM + PostgreSQL**, and
**Telegraf**. Provider-agnostic for LLMs and images, and it runs fully offline
out of the box with built-in mock providers (no API keys required to try it).

> Full design write-up: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)

## What it does

1. **Welcome** — `/start` shows a warm welcome and the main menu.
2. **Settings** — inline-keyboard menu to set: subject, an optional company /
   brand name (used for the logo and copy; derived from the subject when left on
   "auto"), website type (company, freelancer, portfolio, e-commerce, blog,
   landing, restaurant, non-profit, event, personal), country (which sets the
   site language), number of content pages, number of images, colour theme,
   output format, and a free brief. Privacy Policy + Terms pages are always
   included for free and are not counted in the page total.
3. **Create** — unlocks once subject, type and country are set.
4. **Generation** — eight agents run in dependency-ordered phases with a live
   progress checklist edited into a single message.
5. **Done** — a summary with page/image counts, logo status, file count, and
   elapsed time, followed by the finished site delivered as a downloadable
   **`.zip`**. The chat session is then reset so the next `/create` starts
   fresh.

## The agents

| Agent | Responsibility |
|-------|----------------|
| Orchestrator | Conducts the pipeline over a shared context; ordering, parallelism, retries, progress events |
| A · Content | Site copy from subject + brief, in the country's language |
| B · Images | Section imagery within the image budget — either stock photos (Unsplash/Pexels) or AI-generated images (OpenAI/Azure), per the user's **image source** choice |
| C · Structure | Type-driven page/section blueprint |
| D · Code | Writes the page code (static **or** Next.js, per generation) |
| E · Assembly | Best-practice directory layout, manifest, credits, writes to disk |
| F · Logo | AI-generated logo from subject/brief/brand palette |
| G · QA *(added)* | Validates output on disk, self-heals missing files |
| H · SEO *(added)* | sitemap.xml, robots.txt, favicon, web manifest |

Agents G and H were added beyond the original A–F because validation and SEO
materially improve reliability and polish — see the architecture doc.

## Quick start

### Option A — Docker (Postgres + app)

```bash
cp .env.example .env          # add TELEGRAM_BOT_TOKEN; provider keys optional
docker compose up --build
```

### Option B — local

```bash
npm install
cp .env.example .env          # set TELEGRAM_BOT_TOKEN, point DB_* at Postgres
npm run start:dev
```

Then open Telegram, find your bot, and send `/start`.

> No `TELEGRAM_BOT_TOKEN`? The app still boots (handy for CI); it just won't
> launch the bot. A health check is served at `GET /health`.

## Configuration

All configuration is via environment variables — see
[`.env.example`](.env.example) for the full list. The important switches:

| Variable | Values | Default | Notes |
|----------|--------|---------|-------|
| `LLM_PROVIDER` | `anthropic` \| `openai` \| `azure` \| `mock` | `mock` | site copy |
| `IMAGE_PROVIDER` | `unsplash` \| `pexels` \| `mock` | `mock` | stock photos for section imagery |
| `IMAGEGEN_PROVIDER` | `openai` \| `azure` \| `mock` | `mock` | AI image generation for the logo **and** AI-sourced section images |
| `OUTPUT_ROOT` | path | `./generated` | where generated sites are written |

With everything on `mock`, generation produces a complete, coherent placeholder
site (templated copy, SVG placeholder images, an SVG wordmark logo) entirely
offline. Add the matching API keys to get real copy, photos, and a logo — no
code changes, the abstractions swap providers from config.

**Image source** is a per-project choice in the bot's Settings: *stock photos*
(via `IMAGE_PROVIDER`) or *AI-generated* images (via `IMAGEGEN_PROVIDER`). The
same image-generation backend that produces the logo also produces section
images when AI is selected; both fall back to a deterministic SVG placeholder if
no real provider is configured or a call fails, so generation never breaks.

## Output

Each generation writes to `OUTPUT_ROOT/<slug>-<jobId>/` and is also compressed
and delivered to the chat as a `.zip` attachment (no server paths are exposed
to the user):

- **Static** — `index.html` + page files, `assets/css|js|img`, `sitemap.xml`,
  `robots.txt`, `favicon.svg`, `generation-manifest.json`. Just open
  `index.html` or `npx serve .`.
- **Next.js** — App Router project (`app/`, `components/`, `lib/site.ts`,
  `public/`, `package.json`). Run `npm install && npm run dev`.

## Project layout

```
src/
  config/        typed config + env validation
  common/        enums, interfaces, utils
  database/      TypeORM root module
  llm/           provider-agnostic LLM (anthropic | openai | azure | mock)
  images/        provider-agnostic image search (unsplash | pexels | mock)
  imagegen/      AI logo generation (openai | mock)
  projects/      entities + project/settings/job persistence
  agents/        the 8 agents + orchestrator + render strategies
  generation/    bridges bot to orchestrator, persists results
  telegram/      bot, settings flow, keyboards, live progress
```

## Database & migrations

The schema is managed with TypeORM migrations (`src/database/migrations`).

- **Production** (`NODE_ENV=production`, the Docker default): `synchronize` is
  off and pending migrations run automatically on boot, so the Docker stack
  comes up with the schema already in place — no manual step.
- **Development**: `synchronize` defaults to on, so entities are reflected to
  the database directly. Set `DB_SYNCHRONIZE=false` to use migrations locally
  instead.

After changing an entity, regenerate the migration against a running Postgres:

```bash
npm run migration:generate -- src/database/migrations/<Name>
npm run migration:run       # apply pending migrations
npm run migration:revert    # roll back the last one
```

## Scripts

```bash
npm run start:dev   # watch mode
npm run build       # compile to dist/
npm run typecheck   # tsc --noEmit
npm run lint        # eslint --fix
npm test            # unit tests
```

## Notes

- Generated legal pages (Privacy/Terms) are templates and should be reviewed by
  a professional before publication.
- Image attribution is recorded in each site's `CREDITS.md`; the Unsplash
  provider triggers the required download event on use.
