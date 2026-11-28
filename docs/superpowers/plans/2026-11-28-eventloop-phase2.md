# EventLoop Phase 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Admin accounts, a full multi-page admin panel with polished design, and a data-driven 3D venue map with the DT IT Hackathon 2026 demo event.

**Architecture:** Extends the existing monorepo. API: new `admins` module replaces env-password auth; `events` gains stats/export, floors and zones; new `assets` module stores plan images. Web: admin moves to `/[locale]/admin/e/[eventId]/<page>` with a shared shell; attendee app gains a lazy-loaded react-three-fiber map.

**Tech Stack:** as Phase 1 + `three@0.187`, `@react-three/fiber@9.8`, `@react-three/drei@10.7`.

**Spec:** `docs/superpowers/specs/2026-11-28-eventloop-admin-and-3d-map-design.md` (builds on `…-eventloop-mvp-design.md`).

## Global Constraints

- Phase 1 Global Constraints still apply (no `git push`, pnpm 10.20.0, Next 16.3.6 docs first, strict TS, module layout, tokens only, conventional commits with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_01TNcuE6K3SeDZrjrr5Axb3B`).
- Build/cut order is the task order below (user: "Admin first").
- After any `pnpm build`, restart running servers before manual checks.
- Admin UI English; attendee UI EN/SK.
- Passwords: Node `crypto.scrypt`, 16-byte random salt, 64-byte key, stored as `scrypt$<saltB64>$<hashB64>`; compare with `timingSafeEqual`. Min length 8.
- Plan image upload: `image/png|jpeg|webp`, ≤ 8 MB decoded.

## Review Focus

1. Deleting yourself or the last admin → 409 with a clear message; you stay signed in. *(Task 1 tests)*
2. An admin deleted while their token is still valid → next request 401, UI returns to login. *(Task 1 test)*
3. Sessions table search with Slovak diacritics ("sala" finds "Sála") and empty results show an empty state. *(Task 4 `matchesSearch` test)*
4. Room/zone with no map area, and `?room=` pointing at an unknown key → map renders, nothing highlighted, no crash. *(Task 9 `zoneLayout` test)*
5. A phone without WebGL → 2D plan fallback with the zone highlighted. *(Task 9: `hasWebGL()` guard + manual check)*

---

### Task 1: Admin accounts (API + shared)

**Files:**
- Create: `apps/api/src/database/schema/admins.ts` (+ export in `schema/index.ts`), migration via `db:generate`
- Create: `apps/api/src/admins/{controllers/{admin-auth,admins,me}.controller.ts, dto/admin.dto.ts, domain/password.ts, ports/admins.repository.ts, services/{admin-auth,admins}.service.ts, services/admin-bootstrap.service.ts, guards/admin.guard.ts, decorators/current-admin.ts, errors/admin.errors.ts, infrastructure/drizzle-admins.repository.ts, admins.module.ts, index.ts}`
- Delete: `apps/api/src/admin-auth/` (replace imports of `AdminGuard` with `../../admins`)
- Modify: `packages/shared/src/schemas/admin.ts`, `apps/api/src/config/env.schema.ts` (+`ADMIN_EMAIL` email), `.env.example`, `apps/api/test/{setup-env.ts,helpers.ts,admin-auth.e2e-spec.ts→admins.e2e-spec.ts}`, every e2e using `adminToken`
- Test: `apps/api/src/admins/domain/password.spec.ts`, `apps/api/test/admins.e2e-spec.ts`

**Interfaces:**
- Shared: `AdminSchema {id, email, name, createdAt, lastLoginAt: iso|null}`; `AdminLoginInput {email: z.email(), password: min 1}`; `AdminLoginResult {token, expiresAt, admin: Admin}`; `CreateAdminInput {email, name min1, password min8}`; `ChangePasswordInput {currentPassword, newPassword min8}`.
- `hashPassword(plain): Promise<string>`, `verifyPassword(plain, stored): Promise<boolean>` in `domain/password.ts`.
- REST: `POST /admin/login` → `AdminLoginResult` (401 `INVALID_CREDENTIALS`, same message for unknown email and wrong password; updates `lastLoginAt`); `GET /admin/me` → `Admin`; `PUT /admin/me/password` → 204 (400 `WRONG_PASSWORD`); `GET /admin/admins` → `Admin[]`; `POST /admin/admins` → 201 `Admin` (409 `EMAIL_TAKEN`); `DELETE /admin/admins/:id` → 204 (409 `CANNOT_DELETE_SELF`, 409 `LAST_ADMIN`).
- `AdminGuard` verifies JWT (`sub` = admin id, 12 h) **and** that the admin exists; attaches `request.admin`; `@CurrentAdmin()` param decorator.
- `AdminBootstrapService.onApplicationBootstrap()`: if `admins` is empty, create from `ADMIN_EMAIL`/`ADMIN_PASSWORD` (logs once).
- Emails stored lowercased/trimmed; unique.

- [ ] **Step 1:** Failing tests: password hash ≠ plain, verifies true/false, two hashes of same password differ; e2e: bootstrap admin can log in with env email/password; wrong password and unknown email both 401 `INVALID_CREDENTIALS`; create admin → new admin logs in; duplicate email (case-insensitive) → 409 `EMAIL_TAKEN`; admin A creates B; B deletes A → 204; A's still-valid token → 401 on `GET /admin/me`; B deletes B → 409 `CANNOT_DELETE_SELF`; `LAST_ADMIN` is covered by a service unit test with a fake repository holding one admin; change password with wrong current → 400 `WRONG_PASSWORD`, right → old password no longer logs in.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement; migrate existing e2e helpers to email login. **Step 4:** `pnpm --filter api test && pnpm --filter api test:e2e` all PASS.
- [ ] **Step 5:** Commit `feat(api): admin accounts with hashed passwords and bootstrap admin`.

---

### Task 2: Admin API extras — stats, export, online count

**Files:**
- Modify: `apps/api/src/realtime/ports/realtime-publisher.port.ts` (+`onlineCount(eventId): Promise<number>`), `realtime/gateways/events.gateway.ts`
- Create: `apps/api/src/events/{services/event-stats.service.ts, services/event-export.service.ts, ports/event-stats.reader.ts, infrastructure/drizzle-event-stats.reader.ts, infrastructure/drizzle-event-export.reader.ts, controllers/admin-event-insights.controller.ts}`
- Modify: `packages/shared/src/schemas/` (+`stats.ts`)
- Test: `apps/api/test/insights.e2e-spec.ts`

**Interfaces:**
- Shared `EventStats { attendees: number; online: number; stars: { sessionId: string; count: number }[] }` (stars sorted desc, only count > 0).
- `GET /admin/events/:id/stats` → `EventStats`. `GET /admin/events/:id/export` → `EventConfig` (keys preserved; `Content-Disposition: attachment; filename="<slug>.json"`).
- `onlineCount` = `server.in(eventRoom(id)).fetchSockets()` length (0 when no server).

- [ ] **Step 1:** Failing e2e: after import + 2 attendees starring breakout-1 (one also lunch) → stats `{attendees: 2, stars: [{breakout-1, 2}, {lunch, 1}]}`, `online` 1 with one joined socket; export of imported event deep-equals the source config after `EventConfigSchema.parse` (normalize key order by parsing both).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Commit `feat(api): event stats, online count and JSON export`.

---

### Task 3: Admin web shell, login, events home

**Files:**
- Delete: `apps/web/src/app/[locale]/admin/events/`, `apps/web/src/features/admin/{event-editor,admin-gate}.tsx` (pieces move into new files)
- Create: `apps/web/src/app/[locale]/admin/(auth)/login/page.tsx`, `app/[locale]/admin/(panel)/layout.tsx`, `(panel)/page.tsx` (events home), `(panel)/e/[eventId]/layout.tsx`, `(panel)/admins/page.tsx` (placeholder until Task 5), `(panel)/account/page.tsx` (placeholder)
- Create: `apps/web/src/features/admin/shell/{admin-shell.tsx, sidebar.tsx, topbar.tsx, event-switcher.tsx, use-admin-session.ts, admin-event-context.tsx}`, `features/admin/ui/{toast.tsx, confirm.tsx, skeleton.tsx, empty-state.tsx, stat-tile.tsx, page-header.tsx, side-panel.tsx}` (move existing `ui.tsx` primitives into `ui/primitives.tsx`)
- Modify: `features/admin/login-form.tsx` (email + password), `lib/admin-session.ts` (store `{token, admin}`), `features/admin/use-admin-api.ts`
- Test: `apps/web/src/features/admin/shell/nav.test.ts`

**Interfaces:**
- `ADMIN_NAV` (in `sidebar.tsx`, exported): `[{id:'overview',label:'Overview',icon}, live, sessions, rooms, speakers, announcements, map, import, share, settings]` → hrefs `/admin/e/${eventId}/${id}` (`overview` → `/admin/e/${eventId}`); `navItemActive(pathname, eventId, id): boolean`.
- `useAdminSession()` → `{ admin: Admin | null | undefined (loading), signOut() }` via `GET /admin/me` (401 → login).
- `AdminEventProvider` (in `(panel)/e/[eventId]/layout.tsx`): loads admin event by id + public event by slug, subscribes `useLiveEvent`; `useAdminEvent()` → `{ event, data: PublicEvent, now: Date, stats? }`.
- `toast.success/error(message)` (tiny context-based queue, auto-dismiss 4 s, `aria-live`); `useConfirm()` → `confirm({title, body, confirmLabel, tone}) : Promise<boolean>` on native `<dialog>`.
- Events home: grid of event cards (name, dates, venue, attendees count), "New event" side panel, "Import JSON" card.
- Design: sidebar 248 px (collapsible to icons under 1024 px), top bar with event switcher, live dot + event time (`effectiveNow`), account menu; content max 1200 px; cards radius-md; tokens only.

- [ ] **Step 1:** Failing test: `navItemActive('/en/admin/e/abc/sessions','abc','sessions') === true`, overview active only on exact event root, no item active on `/en/admin`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement shell, login, events home (read Next 16 docs on route groups/layouts). **Step 4:** test PASS, `pnpm --filter web typecheck && pnpm --filter web lint && pnpm --filter web build`.
- [ ] **Step 5:** Restart servers; screenshot login, events home, empty event shell (CDP script). Commit `feat(web): admin shell with sidebar, login and events home`.

---

### Task 4: Core admin pages

**Files:**
- Create: `app/[locale]/admin/(panel)/e/[eventId]/{page,live/page,sessions/page,rooms/page,speakers/page,announcements/page,settings/page}.tsx`
- Create: `features/admin/pages/{overview,live,sessions,rooms,speakers,announcements,settings}/*.tsx`, `features/admin/pages/sessions/search.ts`
- Reuse/move: forms from `sessions-tab.tsx`, `rooms-tab.tsx`, `speakers-tab.tsx`, `announcements-tab.tsx`, `clock-tab.tsx`, `event-form.tsx` (then delete the `*-tab.tsx` files)
- Test: `features/admin/pages/sessions/search.test.ts`

**Interfaces:**
- `matchesSearch(session, rooms, speakers, query): boolean` — case- and diacritics-insensitive over EN+SK title, room names, speaker names; `normalize = s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()`.
- Overview: stat tiles (attendees, online now, sessions today, starred total) from `GET …/stats` (poll 15 s), "Now in each room" list (room → running session or "free"), "Most starred" top 5, latest announcements.
- Live: running + next sessions as large cards with actions `+5 min`, `+10 min` (PATCH both times), `Move…` (room select), `Cancel/Restore`; demo clock panel; quick announcement composer.
- Sessions: toolbar (search, room filter, status filter, "New session"), table (time, title, room, speakers, stars, status, actions), edit in `SidePanel`; destructive actions via `useConfirm`; toasts on success/error.
- Rooms & zones, Speakers, Announcements: same table + side-panel pattern. Settings: event details form + danger zone (delete event → confirm typing the slug → redirect home).

- [ ] **Step 1:** Failing test: `matchesSearch` finds "Sála" by "sala", finds by speaker "horvath", by room "g.0.31", returns true for empty query, false for "zzz".
- [ ] **Step 2:** FAIL. **Step 3:** Implement pages. **Step 4:** PASS + typecheck/lint/build.
- [ ] **Step 5:** Restart servers; screenshots of each page; one live check: `+10 min` on a session updates the attendee page. Commit `feat(web): admin overview, live control room and management pages`.

---

### Task 5: Import/Export, Share, Admins, My account

**Files:**
- Create: `app/[locale]/admin/(panel)/e/[eventId]/{import,share}/page.tsx`, replace placeholders `(panel)/admins/page.tsx`, `(panel)/account/page.tsx`; `features/admin/pages/{import,share,admins,account}/*.tsx`
- Reuse: `import-panel.tsx`, `share-card.tsx`

**Interfaces:**
- Import page: "Download current event as JSON" (`GET …/export`, saved via Blob), paste/upload import with validation issue list, result summary. Share page: big QR (download as SVG), copy link, "open attendee view", printable entrance card (CSS `@media print`).
- Admins page: table (name, email, last login), add-admin side panel, remove with confirm (API errors shown). Account: change password form.

- [ ] **Step 1:** Implement. **Step 2:** typecheck/lint/build. **Step 3:** Manual: export → edit title → import → title changed; add admin → log in as them; delete self blocked with message. **Step 4:** Commit `feat(web): import/export, share, admins and account pages`.

---

### Task 6: Sessions grid view (rooms × time)

**Files:**
- Create: `features/admin/pages/sessions/grid-layout.ts`, `features/admin/pages/sessions/sessions-grid.tsx`; toggle Table/Grid on sessions page (`?view=grid`)
- Test: `features/admin/pages/sessions/grid-layout.test.ts`

**Interfaces:**
- `gridLayout(sessions, rooms, day: string /* YYYY-MM-DD in event tz */, timeZone, slotMinutes = 15) : { columns: Room[]; startMinute: number; endMinute: number; cells: { session: Session; column: number; rowStart: number; rowSpan: number; overlaps: boolean }[] }` — rows are slots from the day's first start to last end (rounded to the hour); `overlaps` true when another non-cancelled session in the same room intersects.
- Grid: sticky time column + room headers, day switcher for multi-day events, click cell → edit panel, overlapping cells outlined in danger color.

- [ ] **Step 1:** Failing tests: two rooms, sessions 09:00–11:00 and 11:00–12:00 in room A → rowStart 0/8, rowSpan 8/4 (15-min slots); overlapping 11:00–12:00 and 11:30–12:30 in A → both `overlaps`; cancelled session never overlaps; day filter excludes other days.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS + build. **Step 5:** Commit `feat(web): rooms x time grid for sessions`.

---

### Task 7: Map backend — floors, zones, assets

**Files:**
- Schema: `apps/api/src/database/schema/{floors,assets}.ts`; rooms columns `zone` (pgEnum `zone_kind`: stage, room, food, registration, lounge, other; default `room`), `floor_id` (uuid null, FK floors `set null`), `area` (jsonb `{x,y,w,h}` null). Migration.
- Create: `apps/api/src/assets/{controllers/assets.controller.ts, controllers/admin-assets.controller.ts, services/assets.service.ts, ports/assets.repository.ts, infrastructure/drizzle-assets.repository.ts, errors/asset.errors.ts, assets.module.ts, index.ts}`
- Create/modify in `events`: floors CRUD (`admin-floors.controller.ts`, `floors.service.ts`, `ports/floors.repository.ts`, infra), public read model + import/export include floors and room map fields.
- Shared: `ZoneKindSchema`, `MapAreaSchema {x,y,w,h ∈ [0,1], x+w ≤ 1, y+h ≤ 1}`, `FloorSchema {id,eventId,key,name: LocalizedText,level:int,planUrl: string|null,aspect: number>0}`, `Room` + `zone`, `floorId`, `area`; `PublicEvent.floors`; `EventConfig.floors[{key,name,level,planUrl?,aspect}]` and rooms `zone?`, `floorKey?`, `area?` (floorKey must exist; area requires floorKey).
- Test: `apps/api/test/map.e2e-spec.ts`, `packages/shared/src/schemas/map.test.ts`

**Interfaces:**
- `POST /admin/assets` body `{ mime, data /* base64 */ }` → `{ id, url }` (url = `/assets/<id>`; body limit 12 MB on this route; 400 `UNSUPPORTED_IMAGE` / `IMAGE_TOO_LARGE`). `GET /assets/:id` → bytes, `Content-Type`, `Cache-Control: public, max-age=31536000, immutable`.
- Floors: `POST/PATCH/DELETE /admin/events/:id/floors[/:floorId]` (broadcast `event.updated`). Rooms PATCH accepts `zone`, `floorId` (must belong to event → 400 `INVALID_REFERENCE`), `area`.

- [ ] **Step 1:** Failing tests: `MapAreaSchema` rejects w=0 and x+w>1; config with area but no floorKey fails at `rooms.i.area`; e2e: upload 1×1 PNG → GET returns same bytes and `image/png`; 9 MB → 400 `IMAGE_TOO_LARGE`; text/plain → 400 `UNSUPPORTED_IMAGE`; create floor + PATCH room area → public event shows floors and room area; import config with floors round-trips through export.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** api unit + e2e PASS. **Step 5:** Commit `feat(api): floors, zones, map areas and plan image assets`.

---

### Task 8: Hackathon demo event + agenda day headers

**Files:**
- Create: `apps/web/public/maps/tuke-library-ground.png` (crop of `source/image.png` to the plan area, via `sips`), `events/dt-it-hackathon-2026.json`
- Modify: `apps/web/src/features/agenda/session-list.tsx` (day header when the event-local date changes), `README.md` (second demo event), root `package.json` `db:seed` seeds both files
- Test: `apps/web/src/lib/format.test.ts` (+`dayKey(iso, tz)`)

**Interfaces:**
- `dayKey(iso, timeZone): string` → `YYYY-MM-DD` in the event zone.
- Event JSON: slug `dt-it-hackathon-2026`, 28–29 Nov 2026 (+01:00), venue "University Library, Technical University of Košice"; floor `ground` (level 0, `planUrl: "/maps/tuke-library-ground.png"`, aspect of the crop); zones with areas measured on the crop: Registrácia (registration), Side stage 1–4 (stage), Catering (food), Nápoje/káva (food), Gaming & Fun room (lounge), Relax room (lounge); room `main-stage` (stage, no area); program exactly as in the spec's schedule list (EN+SK), semifinals split across Side stages 1–4 (demo allocation).

- [ ] **Step 1:** Failing test: `dayKey('2026-11-28T23:30:00Z','Europe/Bratislava') === '2026-11-29'`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement day headers + data + crop. **Step 4:** PASS; `pnpm --filter api seed ../../events/dt-it-hackathon-2026.json` succeeds.
- [ ] **Step 5:** Commit `feat: hackathon demo event with venue zones and day headers in agenda`.

---

### Task 9: Attendee 3D map

**Files:**
- Create: `app/[locale]/(public)/e/[slug]/map/page.tsx`, `features/map/{zone-layout.ts, venue-scene.tsx, venue-map.tsx, plan-fallback.tsx, zone-sheet.tsx, has-webgl.ts}`; modify `bottom-nav.tsx` (+Map, 5 items), `session-detail.tsx` (+"Show on map" when room has area), messages en/sk
- Test: `features/map/zone-layout.test.ts`

**Interfaces:**
- `zoneLayout(floors, rooms, { floorGap = 3, planWidth = 20 }) : { floors: { floor, y, width, depth }[]; zones: { room, floorIndex, center: [x,y,z], size: [w,h,d] }[] }` — plan centered at origin, width 20 units, depth = width / aspect, floors stacked by `level * floorGap`; block height by zone kind (stage 1.2, room 1.0, food 0.6, registration 0.6, lounge 0.8, other 0.6); rooms without floor/area skipped.
- `VenueMap({ highlightKey?: string })` — `next/dynamic` client-only scene: plan texture plane per floor, translucent blocks colored by `--color-zone-<kind>` tokens (read from CSS at mount), HTML labels (localized name + "Now: …"), OrbitControls (damped, limited polar angle), tap → `ZoneSheet` (now/next in that room + link to sessions); highlighted zone pulses and the camera eases to it.
- `hasWebGL()` → false ⇒ `PlanFallback`: 2D `<img>` of each floor with absolutely positioned zone boxes (same data), highlight outline.
- Tokens: add `--color-zone-stage|room|food|registration|lounge|other` (+dark) to `theme.css` and `@theme`.

- [ ] **Step 1:** Failing tests: aspect 2 → depth 10; zone area `{x:0,y:0,w:0.5,h:0.5}` on width 20/depth 10 → center x −5, z −2.5, size w 10, d 5; room without area excluded; unknown highlight key → no throw (layout ignores it).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS + build.
- [ ] **Step 5:** Restart servers; screenshot `/en/e/dt-it-hackathon-2026/map?room=catering` (headless Chrome has WebGL via SwiftShader; if not, the fallback screenshot proves the guard). Commit `feat(web): 3d venue map with zones, live room info and fallback`.

---

### Task 10: Admin map editor

**Files:**
- Create: `app/[locale]/admin/(panel)/e/[eventId]/map/page.tsx`, `features/admin/pages/map/{map-editor.tsx, plan-canvas.tsx, rect-math.ts, floor-panel.tsx}`
- Test: `features/admin/pages/map/rect-math.test.ts`

**Interfaces:**
- `rectFromDrag(start: Pt, end: Pt): MapArea` (normalized, clamped to [0,1], min size 0.01), `moveRect(area, dx, dy): MapArea` (stays inside), `resizeRect(area, handle: 'nw'|'ne'|'sw'|'se', pt): MapArea`.
- Editor: floor tabs (add floor: name, level, upload plan → `POST /admin/assets` then floor `planUrl` + `aspect` from the loaded image), room list with zone-kind select; select room → drag on the plan to draw/move/resize its rectangle (pointer events, keyboard arrows nudge 0.5 %); "Remove from map"; save per change (PATCH room) with toast; right pane `VenueMap` preview.

- [ ] **Step 1:** Failing tests: drag (0.8,0.9)→(0.2,0.1) → `{x:0.2,y:0.1,w:0.6,h:0.8}`; drag beyond 1 clamps; `moveRect` keeps inside bounds; `resizeRect('se')` below min size keeps 0.01.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS + build.
- [ ] **Step 5:** Manual: move "Catering" in editor → attendee map updates after `event.updated`. Commit `feat(web): admin map editor with drag-to-place zones`.

---

### Task 11: Wrap-up

- [ ] Update README (admin accounts, `ADMIN_EMAIL`, pages, map, second demo event, demo script with the map), `.env.example`.
- [ ] Full suite: `pnpm typecheck && pnpm test && pnpm test:e2e && pnpm build`, lint both apps; restart servers; fresh-clone check.
- [ ] Commit `docs: phase 2 readme and demo script`.
