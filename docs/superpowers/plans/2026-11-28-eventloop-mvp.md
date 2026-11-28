# EventLoop MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A no-install event companion: NestJS API that creates/manages bilingual events with live Socket.IO updates, a minimal admin, and a public attendee web (Now & Next, agenda, session, speakers, My Schedule).

**Architecture:** pnpm monorepo. `packages/shared` holds zod schemas, inferred types, socket contract and pure time logic used by both apps. `apps/api` is modular NestJS (controllers / dto / domain / ports / services / errors / infrastructure per module) over Drizzle + Postgres; writes via REST, broadcasts via Socket.IO. `apps/web` is Next.js 16 App Router with Tailwind v4 tokens, next-intl (en/sk), TanStack Query and one socket per tab.

**Tech Stack:** TypeScript strict, pnpm 10.20.0, NestJS 11 (Fastify adapter), Drizzle ORM + drizzle-kit, PostgreSQL 17, Socket.IO, nestjs-zod, zod, Next.js 16.3.6, React 19.3, Tailwind v4, shadcn/ui (admin only), TanStack Query, next-intl, vitest (+ unplugin-swc for Nest), supertest.

**Spec:** `docs/superpowers/specs/2026-11-28-eventloop-mvp-design.md`

## Global Constraints

- Code freeze **Sun 29 Nov 2026, 12:00**. Never `git push` — local commits only, until the user says otherwise.
- `packageManager: "pnpm@10.20.0"`; Node 26.
- Next.js **16.3.6**, React **19.3.0**. Next 16 has breaking changes: before writing Next code, read the relevant guide in `apps/web/node_modules/next/dist/docs/`.
- TypeScript `strict: true` everywhere; no `any` in exported signatures.
- Every user-facing content field is `LocalizedText = { en: string; sk: string }`; empty `sk` falls back to `en`.
- No `new Date()` for "now" in domain/services: inject the `Clock` port (API) / use `effectiveNow` (shared).
- Backend module layout: `controllers/ dto/ domain/ ports/ services/ errors/ infrastructure/ <name>.module.ts index.ts`. Services depend on ports (DI tokens), never import Drizzle.
- Web components use only theme tokens (`--color-*`, `--radius-*`, `--font-sans`), never raw hex. Colors are neutral placeholders in `apps/web/src/styles/theme.css`.
- Conventional commits; every commit message ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Don't copy branding, text or colors from `mystudent-landing/` — style language only.

## Review Focus

1. Slovak text missing on some content → UI shows English, never an empty title. *(Task 2 `localize` test)*
2. Admin submits a session ending before it starts, or a room from another event → 400 with a readable message, not a 500 or silent save. *(Task 7 tests)*
3. Re-importing the JSON without a session an attendee starred → import succeeds, star disappears, My Schedule still loads. *(Task 9 test)*
4. Attendee token from event A used against event B → 401. *(Task 10 test)*
5. Viewer's phone is in another timezone than the event → all times render in the event's IANA timezone. *(Task 13 `formatTime` test)*

---

## File Structure

```
package.json, pnpm-workspace.yaml, tsconfig.base.json, eslint.config.mjs, .prettierrc,
docker-compose.yml, .env.example
events/tech-forward-2027.json                 seed event (bilingual)
packages/shared/src/
  index.ts
  i18n.ts            LocalizedText, Locale, localize()
  schemas/           event.ts room.ts speaker.ts session.ts announcement.ts attendee.ts
                     event-config.ts public-event.ts admin.ts
  time.ts            effectiveNow(), nowNext()
  socket.ts          SOCKET_EVENTS + payload types
apps/api/src/
  main.ts app.module.ts
  config/            env.schema.ts config.module.ts
  database/          db.module.ts db.tokens.ts schema/*.ts drizzle.config.ts migrations/
  common/            clock/ (clock.port.ts system-clock.ts) zod/ (validation setup)
  errors/            domain.error.ts domain-error.filter.ts
  health/            health.controller.ts
  admin-auth/  realtime/  events/  sessions/  attendees/  announcements/
  scripts/seed.ts
apps/api/test/       e2e helpers + smoke.e2e-spec.ts
apps/web/src/
  app/[locale]/(public)/e/[slug]/{page,agenda/page,sessions/[id]/page,my/page,speakers/page}.tsx
  app/[locale]/admin/{page,login/page,events/[id]/page}.tsx
  styles/theme.css  styles/globals.css
  i18n/ (routing.ts request.ts) messages/{en,sk}.json
  lib/ api.ts socket.ts format.ts attendee.ts admin-session.ts
  features/ event/ agenda/ session/ schedule/ admin/   (components + hooks per feature)
```

---

### Task 1: Monorepo skeleton (root + shared + api + web boot)

**Files:**
- Create: root `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `eslint.config.mjs`, `.prettierrc`, `docker-compose.yml`, `.env.example`
- Create: `packages/shared/{package.json,tsconfig.json,vitest.config.ts,src/index.ts}`
- Create: `apps/api/{package.json,tsconfig.json,nest-cli.json,vitest.config.ts,vitest.e2e.config.ts}`, `src/main.ts`, `src/app.module.ts`, `src/config/*`, `src/database/db.module.ts`, `src/database/db.tokens.ts`, `src/database/drizzle.config.ts`, `src/errors/*`, `src/health/health.controller.ts`
- Create: `apps/web` via `create-next-app@16.3.6` (TS, App Router, Tailwind, src dir, no turbopack flags beyond default), `src/styles/theme.css`
- Test: `apps/api/test/health.e2e-spec.ts`

**Interfaces:**
- Produces: workspace package `@eventloop/shared` (ESM, built with `tsc` to `dist`, `exports` → `dist/index.js` + types; api and web depend on `workspace:*`).
- Produces: `DB` token (`db.tokens.ts`) providing `NodePgDatabase<typeof schema>`; `AppConfig` type `{ PORT: number; DATABASE_URL: string; ADMIN_PASSWORD: string; JWT_SECRET: string; WEB_ORIGIN: string }` validated by zod at boot (process exits with readable error on invalid env).
- Produces: `DomainError(code: string, message: string, status: 400|401|403|404|409)` + global filter mapping it to `{ error: { code, message } }`.
- Produces: root scripts `dev` (api+web in parallel), `build`, `typecheck` (`pnpm -r typecheck`), `test` (`pnpm -r test`), `db:up` (`docker compose up -d db`).

- [ ] **Step 1:** Root files. `docker-compose.yml` service `db`: `postgres:17`, port `5432`, env `POSTGRES_USER=eventloop POSTGRES_PASSWORD=eventloop POSTGRES_DB=eventloop`, init script creating extra DB `eventloop_test`. `.env.example`: `DATABASE_URL=postgres://eventloop:eventloop@localhost:5432/eventloop`, `ADMIN_PASSWORD=admin`, `JWT_SECRET=change-me`, `PORT=4000`, `WEB_ORIGIN=http://localhost:3000`, `NEXT_PUBLIC_API_URL=http://localhost:4000`.
- [ ] **Step 2:** Write failing e2e test `GET /health` → `200 { status: "ok" }` (supertest against app built from `AppModule`).
- [ ] **Step 3:** Run `pnpm --filter api test:e2e` → FAIL (module not found).
- [ ] **Step 4:** Implement Nest bootstrap: config module (zod env), DbModule (`pg` Pool → `drizzle(pool, { schema })`, pool closed on shutdown), global exception filter, `nestjs-zod` validation pipe + Swagger at `/docs` (use the nestjs-zod version's documented Swagger integration), CORS for `WEB_ORIGIN`, `HealthController`.
- [ ] **Step 5:** Run `pnpm db:up && pnpm --filter api test:e2e` → PASS.
- [ ] **Step 6:** Scaffold web; add `theme.css` with the semantic tokens listed in the spec (Design section) as neutral placeholders + dark block, map them in `globals.css` via Tailwind v4 `@theme` (`--color-*`, `--radius-sm/md/lg: 12px/20px/28px`, `--ease`, `--ease-spring`, `--font-sans`). Replace the starter page with a token-only placeholder.
- [ ] **Step 7:** Run `pnpm typecheck && pnpm --filter web build` → both succeed.
- [ ] **Step 8:** Commit `chore: scaffold pnpm monorepo with api, web and shared`.

---

### Task 2: Shared contract — i18n, schemas, time logic, socket events

**Files:**
- Create: `packages/shared/src/{i18n.ts,time.ts,socket.ts}`, `src/schemas/*.ts`; export all from `index.ts`
- Test: `packages/shared/src/{i18n,time}.test.ts`, `src/schemas/event-config.test.ts`

**Interfaces:**
- Produces:
  - `Locale = 'en' | 'sk'`; `LocalizedTextSchema = z.object({ en: z.string().min(1), sk: z.string().default('') })`; `localize(text: LocalizedText, locale: Locale): string`.
  - Entity schemas + types: `Event`, `Room`, `Speaker`, `Session` (`kind: 'keynote'|'talk'|'breakout'|'break'|'networking'`, `status: 'scheduled'|'cancelled'`, `speakerIds: string[]`, ISO strings for timestamps), `Announcement` (`level: 'info'|'warning'`).
  - Create/update input schemas: `CreateEventInput`, `UpdateEventInput` (partial), `CreateRoomInput`, `CreateSpeakerInput`, `CreateSessionInput` (refine `endsAt > startsAt`, message `"Session must end after it starts"`), `UpdateSessionInput` (partial, same refine when both present), `CreateAnnouncementInput`, `SetClockInput { simulatedNow: string | null }`, `AdminLoginInput { password }`, `AdminLoginResult { token, expiresAt }`.
  - `EventConfigSchema`: `{ slug, name, description, startsAt, endsAt, timezone, venueName, venueAddress, defaultLocale, rooms: {key,...}[], speakers: {key,...}[], sessions: { key, roomKey, speakerKeys: string[], ... }[] }`; superRefine: unique keys per collection, every `roomKey`/`speakerKey` exists (issue path points at the bad reference).
  - `PublicEvent = { event: Event; rooms: Room[]; speakers: Speaker[]; sessions: Session[]; announcements: Announcement[] }`.
  - `effectiveNow(event: Pick<Event,'simulatedNow'|'simulatedSetAt'>, realNow: Date): Date` — if `simulatedNow` set: `simulatedNow + (realNow - simulatedSetAt)`, else `realNow`.
  - `nowNext(sessions: Session[], now: Date): { now: Session[]; next: Session[] }` — ignores `cancelled`; `now` = `startsAt <= now < endsAt` sorted by start; `next` = all sessions sharing the earliest `startsAt > now` (parallel breakouts).
  - `SOCKET_EVENTS = { join: 'event:join', sessionUpdated: 'session.updated', sessionDeleted: 'session.deleted', announcementCreated: 'announcement.created', clockUpdated: 'clock.updated', eventUpdated: 'event.updated' } as const` + `ServerToClientEvents` / `ClientToServerEvents` types.

- [ ] **Step 1: Failing tests**
  - `localize({en:'Hall', sk:''}, 'sk') === 'Hall'`; `localize({en:'Hall', sk:'Sála'}, 'sk') === 'Sála'`.
  - `nowNext` with fixture: main 09:00–11:00, breakout-1 & breakout-2 11:00–12:00, lunch 12:00–13:00; at 10:30 → now=[main], next=[breakout-1, breakout-2]; at 11:00 → now=[b1,b2], next=[lunch]; breakout-2 cancelled at 10:30 → next=[breakout-1]; at 14:00 → both empty.
  - `effectiveNow({simulatedNow:'2027-05-12T09:00:00Z', simulatedSetAt:'2026-11-29T13:00:00Z'}, new Date('2026-11-29T13:05:00Z'))` → `2027-05-12T09:05:00Z`; null simulated → realNow.
  - `EventConfigSchema` parses `events/tech-forward-2027.json` (Task 9 file; until then a minimal inline fixture); session with unknown `roomKey` fails with path `['sessions', i, 'roomKey']`; duplicate room key fails.
  - `CreateSessionInput` with `endsAt <= startsAt` fails with the exact message.
- [ ] **Step 2:** `pnpm --filter @eventloop/shared test` → FAIL.
- [ ] **Step 3:** Implement the interfaces above.
- [ ] **Step 4:** Tests PASS; `pnpm typecheck` passes.
- [ ] **Step 5:** Commit `feat(shared): add bilingual schemas, time logic and socket contract`.

---

### Task 3: Database schema + migrations

**Files:**
- Create: `apps/api/src/database/schema/{events,rooms,speakers,sessions,attendees,announcements,index}.ts`, generated `migrations/`
- Test: `apps/api/src/database/schema.e2e-spec.ts`

**Interfaces:**
- Consumes: spec "Data model". Bilingual columns `jsonb().$type<LocalizedText>()`. IDs `uuid().defaultRandom()`. All FKs `onDelete: 'cascade'` except `sessions.room_id` (`restrict` — rooms with sessions can't be deleted). Unique `(event_id, key)` on rooms/speakers/sessions. Enums as `pgEnum` (`session_kind`, `session_status`, `announcement_level`).
- Produces: `schema` object exported from `schema/index.ts`; scripts `db:generate` (drizzle-kit generate), `db:migrate` (drizzle-kit migrate); e2e helper `resetDb(db)` in `apps/api/test/db.ts` (truncate all tables cascade) using `DATABASE_URL` pointed at `eventloop_test`.

- [ ] **Step 1:** Failing test: after migrate on test DB, inserting two rooms with same `(event_id,key)` throws unique violation; deleting an event cascades its sessions.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Write schema, `pnpm --filter api db:generate`, migrate.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(api): add drizzle schema and initial migration`.

---

### Task 4: `admin-auth` module

**Files:**
- Create: `apps/api/src/admin-auth/{controllers/admin-auth.controller.ts,dto/admin-login.dto.ts,services/admin-auth.service.ts,guards/admin.guard.ts,errors/invalid-credentials.error.ts,admin-auth.module.ts,index.ts}`
- Test: `apps/api/src/admin-auth/services/admin-auth.service.spec.ts`, `apps/api/test/admin-auth.e2e-spec.ts`

**Interfaces:**
- Produces: `POST /admin/login` body `AdminLoginInput` → `AdminLoginResult`; JWT HS256 with `JWT_SECRET`, `sub: 'admin'`, expiry 12h. `AdminGuard` (export) → 401 `{error:{code:'UNAUTHORIZED'}}` on missing/invalid/expired bearer. Password comparison with `crypto.timingSafeEqual`.

- [ ] **Step 1:** Failing tests: wrong password → 401 `INVALID_CREDENTIALS`; right → token verifies; guard rejects expired token (sign with `-1s`).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement (`@nestjs/jwt`). **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(api): add admin password login and guard`.

---

### Task 5: `realtime` module + Clock port

**Files:**
- Create: `apps/api/src/realtime/{gateways/events.gateway.ts,ports/realtime-publisher.port.ts,infrastructure/socket-io.publisher.ts,realtime.module.ts,index.ts}`
- Create: `apps/api/src/common/clock/{clock.port.ts,system-clock.ts,clock.module.ts}`
- Test: `apps/api/test/realtime.e2e-spec.ts`

**Interfaces:**
- Produces: `REALTIME_PUBLISHER` token, `interface RealtimePublisher { toEvent<E extends keyof ServerToClientEvents>(eventId: string, name: E, payload: Parameters<ServerToClientEvents[E]>[0]): void }`.
- Produces: gateway handles `event:join {eventId}` → socket joins room `event:${eventId}`. CORS = `WEB_ORIGIN`.
- Produces: `CLOCK` token, `interface Clock { now(): Date }`, `SystemClock`. Global module.

- [ ] **Step 1:** Failing e2e: socket.io-client connects, emits `event:join` for id X, test calls `publisher.toEvent(X,'announcement.created',…)` → client receives it; a client joined to Y does not.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(api): add socket gateway and realtime publisher`.

---

### Task 6: `events` module — event + rooms CRUD, public read, clock

**Files:**
- Create: `apps/api/src/events/{controllers/{public-events,admin-events,admin-rooms}.controller.ts, dto/*.dto.ts, domain/slug.ts, ports/{events,rooms}.repository.ts, services/{events,rooms,public-event}.service.ts, errors/*.ts, infrastructure/{drizzle-events,drizzle-rooms}.repository.ts, events.module.ts, index.ts}`
- Test: `apps/api/src/events/domain/slug.spec.ts`, `apps/api/test/events.e2e-spec.ts`

**Interfaces:**
- Consumes: `AdminGuard`, `REALTIME_PUBLISHER`, `CLOCK`, shared schemas.
- Produces REST:
  - Public: `GET /events/:slug` → `PublicEvent` (sessions sorted by `startsAt`, announcements newest first, max 5). 404 `EVENT_NOT_FOUND`.
  - Admin (guarded): `GET /admin/events`, `POST /admin/events`, `GET/PATCH/DELETE /admin/events/:id`; `POST /admin/events/:id/rooms`, `PATCH/DELETE /admin/events/:id/rooms/:roomId`; `PUT /admin/events/:id/clock` body `SetClockInput` (sets `simulated_now`, `simulated_set_at = clock.now()`; null clears) → broadcasts `clock.updated`. Room/event changes broadcast `event.updated`.
  - Slug conflict → 409 `SLUG_TAKEN`. Deleting a room that has sessions → 409 `ROOM_IN_USE`.
- Produces: `toKey(text: string): string` (slugify: lowercase ascii, diacritics stripped, `-` separated) and `uniqueKey(base, existing: Set<string>)` (`hall`, `hall-2`, …) in `domain/slug.ts`, reused by Task 7.
- Produces: `PublicEventService.getBySlug(slug): Promise<PublicEvent>` (reused by Task 10 to resolve event).

- [ ] **Step 1:** Failing tests: `toKey('Congress Hall – Sála č. 1') === 'congress-hall-sala-c-1'`; e2e: create event (admin) → `GET /events/:slug` returns it with empty arrays; duplicate slug → 409; unauthenticated POST → 401; `PUT clock` then `GET` shows `simulatedNow`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(api): add events and rooms management with public read`.

---

### Task 7: `sessions` module — sessions + speakers CRUD, cancel/restore

**Files:**
- Create: `apps/api/src/sessions/{controllers/{admin-sessions,admin-speakers}.controller.ts, dto/*, ports/{sessions,speakers}.repository.ts, services/{sessions,speakers}.service.ts, errors/*, infrastructure/*, sessions.module.ts, index.ts}`
- Test: `apps/api/test/sessions.e2e-spec.ts`

**Interfaces:**
- Consumes: `toKey`/`uniqueKey`, `AdminGuard`, `REALTIME_PUBLISHER`.
- Produces REST (guarded, under `/admin/events/:id`): `POST/PATCH/DELETE speakers[/:speakerId]`; `POST/PATCH/DELETE sessions[/:sessionId]`; `POST sessions/:sessionId/cancel`, `POST sessions/:sessionId/restore`. Session writes replace `session_speakers` from `speakerIds` in one transaction.
- Validation in service: `roomId` and every `speakerId` must belong to the event → 400 `INVALID_REFERENCE` (message names the field). PATCH merges with stored times before checking `endsAt > startsAt` → 400 `INVALID_TIME_RANGE`.
- Broadcasts: session create/update/cancel/restore → `session.updated {session}`; delete → `session.deleted {sessionId}`; speaker changes → `event.updated`.

- [ ] **Step 1:** Failing e2e: create session → appears in `GET /events/:slug`; PATCH only `endsAt` earlier than stored `startsAt` → 400 `INVALID_TIME_RANGE`; `roomId` from another event → 400 `INVALID_REFERENCE`; cancel → status `cancelled` and a joined socket receives `session.updated`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(api): add sessions and speakers management with live updates`.

---

### Task 8: `announcements` module

**Files:**
- Create: `apps/api/src/announcements/{controllers,dto,ports,services,infrastructure}/…`, `announcements.module.ts`, `index.ts`
- Test: `apps/api/test/announcements.e2e-spec.ts`

**Interfaces:**
- Produces: `POST /admin/events/:id/announcements` (guarded) → `Announcement`, broadcasts `announcement.created`; `DELETE /admin/events/:id/announcements/:announcementId` → `event.updated`. Public list comes via `PublicEvent`.

- [ ] **Step 1:** Failing e2e: post → socket receives payload; `GET /events/:slug` shows it first.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(api): add live announcements`.

---

### Task 9: JSON import + seed + TECH FORWARD data

**Files:**
- Create: `apps/api/src/events/services/event-import.service.ts`, `apps/api/src/events/controllers/admin-import.controller.ts`, `apps/api/src/scripts/seed.ts`, `events/tech-forward-2027.json`
- Test: `apps/api/test/import.e2e-spec.ts`

**Interfaces:**
- Consumes: `EventConfigSchema`, repositories from Tasks 6–7 (extend ports with `upsertByKey` / `deleteMissing(eventId, keys)` as needed).
- Produces: `EventImportService.import(config: EventConfig): Promise<{ eventId: string; created: number; updated: number; deleted: number }>` — one transaction; upsert event by slug, then rooms, speakers, sessions by `(event_id,key)`, replace session speakers, delete entities whose keys are absent; broadcasts `event.updated`. `POST /admin/events/import` (guarded, body = config). `pnpm --filter api seed <path>` parses file, prints zod issues and exits 1 on invalid.
- Data: `tech-forward-2027.json` — slug `tech-forward-2027`, 12 May 2027, timezone `Europe/Bratislava`, venue TUKE Košice; rooms `bct1-aurel` (BCT1 Aurel), `congress-hall`, `g-0-31`, `bct2-canteen` (BCT2 Canteen Platz); sessions: main program 09:00–11:00 (BCT1 Aurel), breakout 1 & 2 11:00–12:00 (Congress Hall, G.0.31), lunch 12:00–13:00 (canteen), plus 3–4 invented afternoon talks and 5–6 invented speakers; all text fields with `en` and `sk`.

- [ ] **Step 1:** Failing e2e: import file → `GET /events/tech-forward-2027` has 4 rooms; create attendee + star breakout-2, then import a copy without breakout-2 → result `deleted >= 1`, schedule endpoint (Task 10) returns 200 without it; re-import unchanged file keeps session IDs identical; config with unknown `roomKey` → 400 with path.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(api): import whole events from a JSON config`.

*(Task 9 test's schedule assertion depends on Task 10; if executing strictly in order, add that assertion at the end of Task 10.)*

---

### Task 10: `attendees` module — anonymous identity + My Schedule

**Files:**
- Create: `apps/api/src/attendees/{controllers/{attendees,schedule}.controller.ts, dto/*, domain/token.ts, ports/attendees.repository.ts, services/{attendees,schedule}.service.ts, guards/attendee.guard.ts, errors/*, infrastructure/*, attendees.module.ts, index.ts}`
- Test: `apps/api/src/attendees/domain/token.spec.ts`, `apps/api/test/attendees.e2e-spec.ts`

**Interfaces:**
- Produces: `POST /events/:slug/attendees` → `{ attendeeId, token }` (token = 32 random bytes base64url; stored `sha256` hex). `AttendeeGuard` resolves bearer → attendee **and** checks `attendee.eventId` matches `:slug`'s event, else 401 `UNAUTHORIZED`. `GET /events/:slug/me/schedule` → `{ sessionIds: string[] }`; `PUT /events/:slug/me/schedule/:sessionId` (idempotent) / `DELETE …` → 204. Session not in event → 404 `SESSION_NOT_FOUND`.
- Produces: `generateToken(): { token: string; hash: string }`, `hashToken(token): string`.

- [ ] **Step 1:** Failing tests: hash is deterministic and ≠ token; e2e add/remove/list; token for event A on event B → 401; double PUT → still one item.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(api): add anonymous attendees and personal schedule`.

---

### Task 11: API smoke e2e

**Files:**
- Test: `apps/api/test/smoke.e2e-spec.ts`

- [ ] **Step 1:** Write: login → import `tech-forward-2027.json` → client joins event room → PATCH breakout-1 room to `g-0-31` → client receives `session.updated` with new `roomId` within 1 s → `GET /events/tech-forward-2027` reflects it.
- [ ] **Step 2:** `pnpm --filter api test:e2e` → PASS (all suites).
- [ ] **Step 3:** Commit `test(api): add end-to-end smoke for live session change`.

---

### Task 12: Web foundation — i18n, API client, socket, providers

**Files:**
- Create: `apps/web/src/i18n/{routing.ts,request.ts}`, `messages/{en,sk}.json`, middleware/proxy file per Next 16 docs, `src/lib/{api.ts,socket.ts,attendee.ts,admin-session.ts}`, `src/app/[locale]/layout.tsx`, `src/app/providers.tsx`, `src/features/event/use-public-event.ts`, `src/features/event/use-live-event.ts`
- Test: `apps/web/src/lib/api.test.ts` (vitest)

**Interfaces:**
- Consumes: shared types/schemas, `SOCKET_EVENTS`.
- Produces:
  - `api<T>(path: string, init?: { method?; body?; token?; schema?: ZodType<T> }): Promise<T>` — base `NEXT_PUBLIC_API_URL`, parses `{error:{code,message}}` into `ApiError(code, message, status)`, validates response with `schema` when given.
  - `usePublicEvent(slug)` → TanStack Query key `['event', slug]` (`PublicEvent`).
  - `useLiveEvent(event: Event)` — opens/reuses the socket, emits `event:join`, on `session.updated` patches the cached session, on `session.deleted` removes it, on `announcement.created` prepends, on `clock.updated`/`event.updated`/reconnect invalidates `['event', slug]`.
  - `getAttendee(slug): Promise<{attendeeId, token}>` — creates once, caches in localStorage key `eventloop:attendee:${slug}`.
  - `adminToken` get/set/clear in localStorage `eventloop:admin`; 401 from admin calls → clear + redirect to `/[locale]/admin/login`.
  - Locales `en` (default) / `sk`; `useLocalize()` → `(t: LocalizedText) => string` for the current locale.

- [ ] **Step 1:** Failing test: `api` throws `ApiError` with `code:'EVENT_NOT_FOUND', status:404` on mocked error response; succeeds and validates on mocked 200.
- [ ] **Step 2:** FAIL. **Step 3:** Implement (read Next 16 docs for i18n middleware/proxy and `params` as Promise). **Step 4:** PASS; `pnpm --filter web build` succeeds.
- [ ] **Step 5:** Commit `feat(web): add i18n, api client and live event sync`.

---

### Task 13: Public attendee pages

**Files:**
- Create: `apps/web/src/lib/format.ts`, pages under `app/[locale]/(public)/e/[slug]/…`, feature components: `features/event/{event-shell,bottom-nav,announcement-banner,locale-switch}.tsx`, `features/agenda/{now-next,session-card,agenda-list,room-filter}.tsx`, `features/session/session-detail.tsx`, `features/schedule/{use-schedule.ts,star-button.tsx,my-schedule.tsx}`, `features/speakers/speaker-list.tsx`
- Test: `apps/web/src/lib/format.test.ts`

**Interfaces:**
- Consumes: Task 12 hooks, shared `nowNext`, `effectiveNow`.
- Produces:
  - `formatTime(iso: string, timeZone: string, locale: Locale): string` (`Intl.DateTimeFormat`, `HH:mm`), `formatRange(startIso, endIso, timeZone, locale)`, `minutesLeft(endIso, now: Date): number`.
  - `useSchedule(slug)` → `{ sessionIds: Set<string>, toggle(sessionId) }` (optimistic, query key `['schedule', slug]`).
  - `SessionCard` — pattern from reference "Мій розклад": title, speakers, time range, room badge, kind label; states `live` (progress bar + "N min left"), `upcoming` (dimmed), `cancelled` (struck-through + badge); star button.
  - Pages: home (`NowNext` using `nowNext(sessions, effectiveNow(event, now))`, re-evaluated every 30 s; banner = latest announcement), agenda (grouped by start time, room filter via `?room=`), session detail, speakers, My Schedule (starred sessions in agenda grouping; empty state with link to agenda). Bottom nav: Now / Agenda / My / Speakers + locale switch.

- [ ] **Step 1:** Failing test: `formatTime('2027-05-12T09:00:00Z','Europe/Bratislava','en') === '11:00'` (CEST) regardless of `process.env.TZ` (set `TZ=America/New_York` in the test); `minutesLeft` rounds up.
- [ ] **Step 2:** FAIL. **Step 3:** Implement format + pages. **Step 4:** PASS; `pnpm --filter web build` succeeds.
- [ ] **Step 5:** Manual check with api running + seeded data: set clock to `2027-05-12T09:30:00+02:00` via Swagger → home shows main program live and both breakouts next; cancel breakout-2 in Swagger → card updates without reload; switch to SK → content in Slovak.
- [ ] **Step 6:** Commit `feat(web): add attendee pages with now & next and my schedule`.

---

### Task 14: Minimal admin

**Files:**
- Create: shadcn init (components: button, input, textarea, label, dialog, table, tabs, select, badge, sonner) themed to tokens; `app/[locale]/admin/{login/page,page,events/[id]/page}.tsx`; `features/admin/{login-form,events-table,event-form,rooms-tab,speakers-tab,sessions-tab,session-form,announcements-tab,clock-tab,localized-field}.tsx`, `features/admin/use-admin-api.ts`

**Interfaces:**
- Consumes: Task 12 `api` + `adminToken`, shared input schemas (forms validate client-side with the same zod schemas).
- Produces: `LocalizedField` — two inputs (EN required, SK optional) bound to a `LocalizedText` value. Event editor tabs: Details · Rooms · Speakers · Sessions (table with edit dialog, cancel/restore, delete) · Announcements · Clock (datetime input in event timezone + "Use real time" button) · Import (paste/upload JSON → `POST /admin/events/import`, shows created/updated/deleted or zod issues).

- [ ] **Step 1:** Implement login → events list → editor.
- [ ] **Step 2:** `pnpm --filter web build` succeeds.
- [ ] **Step 3:** Manual demo run with two browser windows (admin + attendee phone view): move breakout-1 to G.0.31, cancel breakout-2, post announcement, jump clock to 11:05 → attendee view updates live each time; wrong password shows error; expired/cleared token redirects to login.
- [ ] **Step 4:** Commit `feat(web): add minimal admin for events, sessions and live controls`.

---

### Task 15: Demo readiness

**Files:**
- Create: `README.md` (what it is, stack, architecture diagram in text, `pnpm i && pnpm db:up && pnpm --filter api db:migrate && pnpm --filter api seed ../../events/tech-forward-2027.json && pnpm dev`, demo script, limitations: shared admin password, no offline), `apps/web/src/app/manifest.ts`, QR to the event URL on admin event page (`qrcode` package).

- [ ] **Step 1:** Fresh clone simulation: `git clean -xfd` in a copy → follow README → app works.
- [ ] **Step 2:** `pnpm typecheck && pnpm test && pnpm --filter api test:e2e && pnpm build` → all green.
- [ ] **Step 3:** Commit `docs: add readme, manifest and demo qr`.
- [ ] **Step 4:** Deployment (Vercel + Railway) — **only after the user approves pushing to GitHub.**
