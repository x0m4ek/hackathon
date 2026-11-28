# EventLoop (working name) — MVP design

Hackathon: DT IT Hackathon 2026, Challenge 3 "Beyond the Agenda".
Submission: `3 - Team Kotlyarov` on Devpost. Deadline: **Sun 29 Nov 2026, 12:00** (code freeze).
Repo: https://github.com/x0m4ek/hackathon (public, must contain only this challenge).
**Nothing is pushed until the user says so.** Local commits are fine.

## Intent

Attendees of an event (example: TECH FORWARD, 12 May 2027, ~200 attendees, 30 international
guests, parallel breakouts) need one always-current place for the agenda, rooms and live changes,
without installing an app. Organizers need to reuse it for the next event without touching code.

Jury criteria (statute §7): **completeness of the solution, code quality, innovativeness**.
So: a working end-to-end core, visibly clean modular code, and one memorable live moment.

## MVP scope (decided by user)

MVP = **backend that creates and manages events** + **minimal admin** + **public attendee front**.

### Backend
- REST CRUD for events, rooms, speakers, sessions (admin-only writes, public reads). Visible in Swagger `/docs`.
- JSON import of a whole event (bulk create/update) — the "reusable for the next event" story.
- All user-facing content fields are **bilingual EN/SK** (`{ en, sk }`), decided by user.
- Live broadcasts via Socket.IO when admin changes something.

### Minimal admin (web, `/admin`)
- Password login.
- Events list; create/edit event (name, description, dates, timezone, venue).
- Rooms, speakers, sessions: create / edit / delete.
- Change session time or room, cancel/restore a session → attendees see it live.
- Post an announcement (banner for everyone).
- Demo clock (simulated "now" for the event).

### Public attendee front
- Event home: **Now & Next** + announcement banner.
- **Agenda**: grouped by time slot, filter by room.
- **Session page**: description, speakers, room, time, status.
- **Speakers** list.
- **My Schedule** ("Мій розклад"): star sessions, persisted per device (anonymous attendee),
  dedicated tab. Decided by user: must be in MVP.
- EN/SK switch for UI **and** content.
- Live updates (socket): session changed/cancelled, announcement, clock.

### Later (only if MVP is done, in this order)
`.ics` export · room map (SVG floor plan) · live Q&A · session feedback · materials ·
QR networking · AI recommendations · offline mode.

## Anti-goals

- Login wall for attendees.
- Features shown in the demo that don't actually work.
- Over-abstracted code the jury can't follow in 2 minutes.

## Constraints

- One developer (with AI), ~23 h. Five teammates do content (event JSON, SK translations), Devpost, pitch.
- Node 26 locally; pnpm pinned to 10.20.0 (pnpm 12 is incompatible with this corepack).
- Next.js **16.3.6** + React **19.3** (same as the design reference). Next 16 has breaking changes:
  read `node_modules/next/dist/docs/` before writing Next code.

## Approaches considered

| Option | Trade-off | Decision |
|---|---|---|
| Next.js only (route handlers + server actions) | Least overhead, one deploy; weaker visible architecture, realtime awkward on Vercel | Rejected |
| **NestJS API + Next.js web, pnpm monorepo** | Two apps/deploys; clear modular backend, native WebSocket gateway | **Chosen by user** |
| Next.js + Supabase (BaaS) | Fastest CRUD/realtime; little own backend code to show for "code quality" | Rejected |

ORM: **Drizzle** (user, over Prisma). Realtime: **Socket.IO** (user).
Styling: **Tailwind v4 with design tokens in `@theme`** + shadcn/ui for admin forms (my call, see Design).

## Stack (decided)

- **Monorepo:** pnpm workspaces — `apps/api`, `apps/web`, `packages/shared`.
- **API:** NestJS with the **Fastify adapter** (user decision), Drizzle ORM + `drizzle-kit`, PostgreSQL, `@nestjs/websockets` + Socket.IO,
  `nestjs-zod` (DTOs from zod → validation + Swagger at `/docs`), `@nestjs/config` with zod-validated env.
- **Web:** Next.js 16 App Router, Tailwind v4, shadcn/ui (admin), TanStack Query, socket.io-client, next-intl.
- **Shared:** zod schemas + inferred types (entities, API contracts, event config, socket events).
- **Infra:** `docker-compose.yml` (Postgres) locally; Vercel (web) + Railway (API + Postgres) for demo.
- **Quality:** TypeScript strict, ESLint + Prettier, conventional commits.

## Backend structure (decided by user: modular, per-module folders)

Pattern from the user's project `riverrise-backend`:

```
apps/api/src/
  main.ts, app.module.ts
  config/            env schema + typed config
  database/          Drizzle client provider (DbModule), schema/*.ts, migrations
  common/            filters, guards, pipes, decorators, Clock port
  errors/            base domain error + global exception filter mapping
  <module>/
    controllers/     HTTP (and gateway) entry points, thin
    dto/             nestjs-zod DTOs built from packages/shared schemas
    domain/          pure types + pure logic, no Nest/Drizzle imports
    ports/           repository interfaces + DI tokens
    services/        use cases; depend on ports, not on Drizzle
    errors/          module-specific domain errors
    infrastructure/  Drizzle implementations of ports            ← my call (not in the example)
    <module>.module.ts
    index.ts         public exports of the module
```

### Modules

| Module | Responsibility |
|---|---|
| `events` | Event CRUD, rooms CRUD, public read by slug, JSON import, demo clock |
| `sessions` | Sessions + speakers CRUD, cancel/restore; emits `session.*` |
| `attendees` | Anonymous attendee creation, token guard, My Schedule (add/remove/list) |
| `announcements` | Admin posts banner messages; emits `announcement.created` |
| `realtime` | Socket.IO gateway; room `event:{eventId}`; other modules publish via a `RealtimePublisher` port |
| `admin-auth` | `POST /admin/login` with `ADMIN_PASSWORD` → JWT; `AdminGuard` |

(`qa` module comes only with the "Later" Q&A feature.)

### Data model (Postgres, all timestamps `timestamptz`, event has IANA `timezone`)

Bilingual fields are `jsonb` of shape `{ en: string, sk: string }` (type `LocalizedText` in shared;
`sk` may be empty → UI falls back to `en`).

- `events` (id, slug unique, name*, description*, starts_at, ends_at, timezone, venue_name, venue_address, default_locale, simulated_now, simulated_set_at, created_at, updated_at)
- `rooms` (id, event_id, key, name*, building, floor, capacity) — unique (event_id, key)
- `speakers` (id, event_id, key, name, title*, company, bio*, photo_url) — unique (event_id, key)
- `sessions` (id, event_id, key, room_id, title*, description*, kind [keynote|talk|breakout|break|networking], track, status [scheduled|cancelled], starts_at, ends_at, updated_at) — unique (event_id, key)
- `session_speakers` (session_id, speaker_id) — PK on both
- `attendees` (id, event_id, token_hash, created_at)
- `schedule_items` (attendee_id, session_id) — PK on both
- `announcements` (id, event_id, message*, level [info|warning], created_at)

`*` = `LocalizedText`. `key` is auto-generated (slugified) when created via CRUD and taken from the
file on JSON import.

### Identity

- **Attendee:** `POST /events/:slug/attendees` → `{ attendeeId, token }`; the web stores it in
  localStorage and sends `Authorization: Bearer <token>`. Server stores only a hash. No personal data.
- **Admin:** single shared password from env → short-lived JWT. Enough for a demo; noted as a limitation.

### Realtime contract (in `packages/shared`)

Client → server: `event:join {eventId}`.
Server → client: `session.updated {session}`, `session.deleted {sessionId}`,
`announcement.created {announcement}`, `clock.updated {simulatedNow}`, `event.updated {}`
(rooms/speakers/event changed → client refetches).
Writes go through REST; sockets only broadcast. Clients on reconnect refetch via TanStack Query.

### Event config (reusability)

`events/tech-forward-2027.json` → validated by `EventConfigSchema` (shared) → `pnpm --filter api seed <file>`
or `POST /admin/events/import`. Rooms, speakers and sessions carry a stable `key`. Import is an
**upsert by (event slug, key)**: re-importing keeps IDs, so attendee stars survive. Entities missing
from the file are deleted (cascade).

### Demo clock

Example event is May 2027; judging is 29 Nov 2026. All "now"-dependent logic takes `now` from a
`Clock` port, never `new Date()` directly. Event may have a **simulated time** set from admin
(`PUT /admin/events/:id/clock`, stored as `simulated_now` + `simulated_set_at`, so simulated time keeps
ticking). Changing it broadcasts `clock.updated`. Web computes Now & Next from the same rule
(shared pure function in `packages/shared`).

### Session status

`sessions.status` ∈ `scheduled | cancelled`. Cancel/restore broadcasts `session.updated`; the UI shows
the session struck through with a "Cancelled" badge.

## Web (Next.js)

Routes (all under `/[locale]`, locales `en`, `sk`):
- `/e/[slug]` — Now & Next + announcement banner
- `/e/[slug]/agenda` — grouped by time slot, filter by room
- `/e/[slug]/sessions/[id]` — detail, speakers, room, star
- `/e/[slug]/my` — My Schedule
- `/e/[slug]/speakers`
- `/admin` — login → events list → event editor (tabs: details, rooms, speakers, sessions, announcements, clock)

Mobile-first, installable (web manifest only). One socket connection per tab, joined to the event room.

## Design

Reference: `mystudent-landing/` (user's other project; **not** part of this repo, git-ignored).
Take **only the style language**, not branding or colors:
- layout: container max-width + fluid side padding, generous section spacing;
- radii scale (sm/md/lg ≈ 12/20/28 px), soft shadows, card-based UI;
- typography: fluid type scale (`clamp`), light/regular weights, tight negative letter-spacing on headings;
- motion: `--ease` / `--ease-spring` curves, 200/420/700 ms durations, `prefers-reduced-motion` respected;
- patterns: the "Мій розклад" phone screen (session card with progress "20 min left", room badge,
  dimmed upcoming items) is the model for Now & Next and My Schedule cards.

**Colors are NOT taken from the reference** (decided by user). All colors are semantic CSS variables
in one theme file (`apps/web/src/styles/theme.css`): `--color-bg`, `--color-surface`, `--color-surface-2`,
`--color-ink`, `--color-ink-2`, `--color-ink-3`, `--color-line`, `--color-accent`, `--color-accent-ink`,
`--color-accent-soft`, `--color-ok`, `--color-ok-soft`, `--color-warn`, `--color-warn-soft`,
`--color-danger`, `--color-danger-soft`, plus a dark-mode block. Placeholder values are neutral
grays + one neutral accent; the user swaps them later. Components use only these tokens (Tailwind
`@theme` maps them to utilities), never raw hex.

Font: CSS variable `--font-sans`; placeholder Inter (via `next/font`). The reference's e-Ukraine can be
dropped in later if it covers Slovak diacritics.

## Testing (minimal, per "lazy but checked")

- Unit: Now & Next function; event-config import (valid + invalid file); attendee token guard.
- One e2e smoke for the API: import config → GET event → PATCH session as admin → socket receives `session.updated`.
- Manual demo script.

## Left to the builder

Exact shadcn components, visual details within the tokens, copy, Swagger tags, file names inside folders.

## Calls I made (check these)

1. `infrastructure/` folder inside each module for Drizzle repositories.
2. Attendee identity = server-issued opaque token, no login.
3. Admin = single env password + JWT.
4. Working product name "EventLoop" (final name/logo pending).
5. Seed data: TECH FORWARD from the challenge text, extended with made-up speakers/sessions.
6. Re-import = upsert by stable `key`, attendee data survives.
7. Demo clock: `Clock` port + admin-controlled simulated time.
8. Bilingual fields stored as `jsonb {en, sk}` with fallback to `en`.
9. Tailwind v4 + tokens; shadcn only in admin.
10. `.gitignore` excludes `mystudent-landing/` and `*.pptx`.
