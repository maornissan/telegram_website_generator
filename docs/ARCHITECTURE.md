# Telegram Website Generator — Architecture & Design

A Telegram bot that generates a complete, ready-to-serve website from a short
conversation. The user configures what they want through an inline-keyboard
settings menu, presses **Create**, and a pipeline of cooperating AI agents
produces the site while the bot streams live progress back into the chat.

- **Runtime:** Node 22, TypeScript, NestJS 11
- **Persistence:** TypeORM + PostgreSQL
- **Bot:** Telegraf
- **LLM:** provider-agnostic (Anthropic / OpenAI / Azure OpenAI / Mock), selected by config
- **Images:** provider-agnostic (Unsplash / Pexels / Mock)
- **Logo:** AI image generation (OpenAI Images / Mock SVG)
- **Output:** configurable per generation — static HTML/CSS/JS **or** Next.js

---

## 1. High-level flow

```
/start ──► Welcome message
              │
              ▼
        Settings menu  ◄────────────────┐
   (inline keyboards, one tap each)     │ edit any setting
              │                         │
   subject · type · pages · country     │
   images · brief · output type ────────┘
              │
   all required set ──► "✅ Create" button enabled
              │
              ▼
        GenerationJob created (status: QUEUED)
              │
              ▼
        Orchestrator runs agents A→H
              │  (emits StepStarted / StepProgress / StepCompleted)
              ▼
        ProgressService edits one Telegram message in place
              │
              ▼
        Website written to ./generated/<slug>-<jobId>/
              │
              ▼
        Final summary: directory, pages, images, logo, duration
```

A single Telegram message is edited in place to render a live checklist, so the
chat stays clean instead of spamming one message per step.

---

## 2. Why these agents (and the two extra ones)

The brief specified agents A–F and asked whether more are needed. **Yes — two
more materially improve reliability and quality**, plus an Orchestrator to make
them cooperate:

| Agent | Role | Depends on |
|-------|------|-----------|
| **Orchestrator** | Coordinates the pipeline, owns the shared `GenerationContext`, handles retries, ordering, and progress events. Not an LLM agent — the conductor. | — |
| **A — Content** | Writes site copy from `subject` + `brief`, in the language implied by `country`. Produces per-section, per-page text. | settings |
| **B — Images** | Fulfills the Design agent's per-section image plan, fetching from Unsplash/Pexels or generating via AI, dedupes, records attribution. Each plan entry carries a layout *role* (`background`/`inline`/`collage`/`perCard`); for `perCard` sections it fetches exactly one image per content card — keyed to that card's title so the image is individually relevant — and commits the section all-or-nothing so a grid is never half-filled. No user-supplied image count. | A, C, J |
| **C — Structure** | Analyzes `websiteType` and produces a detailed, typed section/page blueprint (hero, services, about, gallery, contact…). | settings |
| **J — Design** | Invents the site's visual identity (font pairing, colour tone, hero/header/card/shape/density variants) and decides where imagery goes and how much (`imagePlan`). LLM-guided with a seeded deterministic fallback. | C |
| **D — Code** | Writes the actual page code. Honors the configurable output target (static vs Next.js). Consumes content, structure, images, logo. | A, B, C, F |
| **E — Assembly** | Arranges files/dirs into a best-practice structure, injects shared assets, default Privacy Policy + Terms pages, generates the manifest. | D |
| **F — Logo** | Generates a logo via AI image generation from subject + brief + brand palette. Runs early so D can embed it. | settings |
| **G — QA / Validation** *(added)* | Validates the generated output: every page exists, internal links resolve, required sections present, images referenced, HTML well-formed. Flags issues; can trigger a targeted re-run. | E |
| **H — SEO / Metadata** *(added)* | Adds `<title>`/meta/OpenGraph tags, `sitemap.xml`, `robots.txt`, favicon, structured data. | E |

**Cooperation model.** Agents never call each other directly. The Orchestrator
runs them in a dependency-ordered plan and passes a single mutable
`GenerationContext` (settings + accumulating artifacts) between them. This keeps
each agent a pure, testable transform `(context) => contextDelta` and lets the
Orchestrator parallelize independent work (e.g. **F logo** and **A content** and
**C structure** runs first; **A content**, **J design**, and **F logo** then run
together; **B images** waits for the design's image plan; **D** waits for
A+B+C+F+J).

```
                       ┌─ A Content ─┐
 settings ─► C Structure ┼─ J Design ──┼─► B Images ─► D Code ─► E Assembly ─► G QA ─► H SEO ─► done
                       └─ F Logo ─────┘                                  ▲
                                                                         └ (G may request D re-run)
```

---

## 3. Module map

```
src/
├── main.ts
├── app.module.ts
├── config/                  typed config + env validation (joi)
├── common/                  enums, interfaces, utils, slugify, retry
├── database/                TypeORM root module
├── llm/                     provider-agnostic LLM
│   ├── providers/           anthropic | openai | azure | mock
│   └── llm.service.ts       chat()/json() facade + factory
├── images/                  provider-agnostic image search
│   └── providers/           unsplash | pexels | mock
├── imagegen/                AI image generation (logo)
│   └── providers/           openai-image | mock-svg
├── projects/                entities + project/settings persistence
│   └── entities/            website-project, project-settings,
│                            generation-job, generation-step, generated-asset
├── agents/                  the pipeline
│   ├── orchestrator.service.ts
│   ├── agent.interface.ts   Agent<T> contract + GenerationContext
│   ├── content/  images/  structure/  code/
│   ├── assembly/ logo/     qa/  seo/
│   ├── design/              design.agent + design-doc.util (token doc builder)
│   ├── code/assets/         tailwind.ts (config + CSS layer), script, stylesheet
│   └── code/strategies/     static-site (Tailwind) | nextjs-site renderers
├── generation/              generation.service (bridges bot ↔ orchestrator)
│   └── progress. -emitter (EventEmitter2)
└── telegram/                bot, settings session, keyboards, progress
    ├── telegram.service.ts  bot lifecycle
    ├── telegram.update.ts    command/action handlers
    ├── session.store.ts      per-chat in-memory settings draft
    ├── keyboards/            inline keyboard builders
    └── progress.service.ts   live message renderer
```

---

## 4. Data model

```
WebsiteProject 1───1 ProjectSettings
      │
      │ 1───* GenerationJob 1───* GenerationStep   (one row per agent run)
                     │
                     │ 1───* GeneratedAsset         (pages, images, logo, configs)
```

- **WebsiteProject** — owner (telegram chat/user id), slug, created/updated.
- **ProjectSettings** — `subject`, `pageCount`, `brief`, `country`, `language`
  (derived), `imageSource`, `websiteType`, `outputType`, brand palette. (Image
  count is no longer a setting — the Design agent decides imagery.) Validated
  before a job can start.
- **GenerationJob** — status (`QUEUED → RUNNING → SUCCEEDED / FAILED`),
  timestamps, `outputDir`, summary counters, error.
- **GenerationStep** — per-agent: `agent`, `status`, `startedAt/finishedAt`,
  `message`, `metadata` (e.g. tokens, image count).
- **GeneratedAsset** — `type` (`page|image|logo|config|legal`), `path`, `bytes`,
  `meta` (attribution, etc.).

Job/step rows make every run inspectable and let the bot reconstruct progress
even after a restart.

---

## 5. Provider abstractions

All three are the same shape: a typed interface, concrete providers, and a
factory that reads config and returns the active provider. A **Mock** provider
always exists so the whole bot runs end-to-end with **no API keys** (great for
local dev, CI, and demos).

**LLM** — `LlmProvider { chat(messages, opts), json<T>(messages, schemaHint) }`.
`json()` enforces JSON-only responses and parses/repairs them, so Agents A/C/D
get structured data, not prose. Selected via `LLM_PROVIDER`.

**Images** — `ImageProvider { search(query, count, orientation) → ImageResult[] }`.
Unsplash uses `Client-ID` auth and honors the download-trigger guideline; Pexels
uses bearer auth. Selected via `IMAGE_PROVIDER`. Results carry attribution for
compliance.

**Image generation** — `ImageGenProvider { generate(prompt, size) → {bytes, mime} }`
for the logo. Selected via `IMAGEGEN_PROVIDER`; Mock emits a clean SVG wordmark.

---

## 6. Configurable output (Agent D)

`outputType` is chosen per generation in the bot:

- **STATIC** — `index.html` + per-page `.html`, shared `assets/css`,
  `assets/js`, `assets/img`, `logo`. Styled with **TailwindCSS** via the Play
  CDN (`cdn.tailwindcss.com`) + an inline `tailwind.config`, so the folder is
  still zero-build — just serve it.
- **NEXTJS** — a Next.js App Router project: `app/<route>/page.tsx`,
  `components/`, `public/`, `package.json`, `next.config`. Build/run with Next.
  *(Still uses the legacy hand-written stylesheet; Tailwind port pending.)*

Agent D delegates to a **render strategy** (`StaticSiteStrategy` /
`NextjsSiteStrategy`) selected from `outputType`, so adding a future target
(Astro, plain React…) is one new strategy class.

**Token-driven design document.** The Design agent (J) no longer just picks a
handful of variant flags — it emits a rich, self-describing `WebsiteDesignDoc`
(`agents/models.ts`): a full token set (50→900 colour scales derived from the
two brand colours, tone-driven neutrals/surfaces/text, font stacks, radii,
shadows, spacing rhythm, content max-width), a set of reusable **component
presets** (button/card/input/container class strings), keyframe **animations**,
and the layout **variants**. `design-doc.util.ts` builds it deterministically
from the chosen `DesignSystem` + brand colours; it is the single source of truth
the STATIC renderer interprets.

**How the STATIC target consumes it.** `assets/tailwind.ts` turns the doc's
tokens into (1) the inline `tailwind.config` (mapping tokens onto utilities like
`bg-primary-600`, `rounded-card`, `shadow-xl`, `max-w-content`,
`animate-fade-in-up`) and (2) a tiny custom CSS layer for the few effects
utilities can't express. `static-site.strategy.ts` then composes those
utilities + the doc's component presets into the markup — so the entire visual
output is token-driven rather than bespoke CSS per site.

**Visual richness & motion.** An image hero renders the photo on a dedicated
`.hero-media` layer behind a legibility overlay, which the script translates on
scroll for a **parallax** effect; an image-free hero gets an animated brand
gradient (`animate-hero-pan`) and floating orbs (`animate-float`). Sections
carry `data-reveal` and card grids `data-reveal-group`, fading/sliding in via
`IntersectionObserver` (grids stagger their cards), cards lift and their images
zoom on hover, and the header gains a shadow once scrolled. All of this is gated
behind a `.js` flag (so the page is fully visible without JS) and disabled under
`prefers-reduced-motion`. The Design agent also biases imagery toward
`balanced`/`rich` so sites are reliably illustrated rather than text-only.

The default **Privacy Policy** and **Terms of Use** pages are always added by
Agent E regardless of `pageCount` (which counts only content pages).

---

## 7. Progress & resilience

- The Orchestrator emits events via `@nestjs/event-emitter`; `ProgressService`
  throttles and edits a single Telegram message into a live checklist
  (`⏳ running`, `✅ done`, `⚠️ warning`, `❌ failed`).
- Each agent runs through a `withRetry` helper (exponential backoff) for
  transient provider/network errors.
- Agent **G** can request a bounded re-run of Agent **D** for pages that failed
  validation before the job is marked SUCCEEDED.
- Failures mark the job `FAILED`, persist the error, and report a friendly
  message to the user — partial artifacts are preserved for inspection.

---

## 8. Configuration (env)

| Var | Purpose | Default |
|-----|---------|---------|
| `TELEGRAM_BOT_TOKEN` | bot token (required) | — |
| `DATABASE_URL` *or* `DB_*` | Postgres connection | local |
| `LLM_PROVIDER` | `anthropic` \| `openai` \| `azure` \| `mock` | `mock` |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` | LLM keys | — |
| `AZURE_OPENAI_API_KEY` / `_ENDPOINT` / `_DEPLOYMENT` | Azure OpenAI (all three required) | — |
| `IMAGE_PROVIDER` | `unsplash` \| `pexels` \| `mock` | `mock` |
| `UNSPLASH_ACCESS_KEY` / `PEXELS_API_KEY` | image keys (Unsplash needs only the access key) | — |
| `UNSPLASH_APPLICATION_ID` / `UNSPLASH_SECRET_KEY` / `UNSPLASH_APP_NAME` | recorded for OAuth; app name drives UTM attribution | — |
| `IMAGEGEN_PROVIDER` | `openai` \| `azure` \| `mock` | `mock` |
| `OUTPUT_ROOT` | where sites are written | `./generated` |

With everything left at `mock`, the bot generates a complete, coherent
placeholder website offline. Add keys to get real content, photos, and a real
logo — no code changes.
