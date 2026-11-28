# EventLoop — Phase 2: full admin panel, admin accounts, 3D venue map

Builds on `2026-11-28-eventloop-mvp-design.md` (everything there still holds unless replaced here).
Deadline unchanged: **Sun 29 Nov 2026, 12:00**. No pushes until the user says so.

## Intent (user's words, condensed)

- "The minimal admin is not an option" → a **real admin panel**: separate pages, sidebar, beautiful design.
- The shared `.env` password is not acceptable → **admin accounts** (user chose option A).
- "Lay in a 3D model for running the event" + the ground-floor plan of the current hackathon
  venue (`source/image.png`, TUKE University Library: Registrácia, Side stage 1–4, Catering,
  Nápoje/káva, Gaming & Fun room, Relax room) → a **3D venue map** generated from a floor-plan
  image and zones drawn on it, reusable for any event.
- Approved proposal: a second demo event = **this hackathon** (DT IT Hackathon 2026) with that map.

## Goals

1. **Admin accounts.** Email + password; passwords hashed with Node `scrypt` (salted). First admin is
   bootstrapped from `ADMIN_EMAIL` + `ADMIN_PASSWORD` when the `admins` table is empty (on API start).
   Admins page: list, add (email, name, password), remove (not yourself, not the last one).
   Change own password. No roles — all admins are equal.
2. **Admin panel with pages** (sidebar + top bar with event switcher, live dot, event time):
   - **Events** (home): cards for all events, create event, import JSON.
   - Per event: **Overview** (now/next per room, attendees total, online now, most-starred sessions,
     latest announcements) · **Live** (control room: running/next sessions with one-tap
     "+5 / +10 min", move room, cancel/restore; demo clock; quick announcement) · **Sessions**
     (table with search/filter + "rooms × time" grid view; create/edit in a side panel) ·
     **Rooms & zones** · **Speakers** · **Announcements** · **Map** (editor) · **Import / Export**
     (download the event as JSON, re-import) · **Share** (QR, link) · **Settings** (details,
     delete event).
   - Global: **Admins**, **My account**.
   - Polish: empty states, toasts after actions, confirm dialogs for destructive actions,
     loading skeletons, keyboard-friendly forms, responsive down to tablet.
3. **3D venue map.**
   - Data: `floors` (per event: key, name, level, plan image URL, image aspect) and rooms gain
     `zone` (kind of place) + `floorId` + `area` (normalized rectangle `{x, y, w, h}` in 0..1 of the plan).
   - Zone kinds: `stage`, `room`, `food`, `registration`, `lounge`, `other` (drive color + icon + block height).
     Rooms without sessions (catering, registration…) are valid places.
   - Plan images: uploaded in admin (stored in an `assets` table, served at `GET /assets/:id`)
     or given as a URL in the JSON config (e.g. `/maps/tuke-library-ground.png` from web `public/`).
   - **Attendee "Map" tab**: 3D scene (floor = plan texture, zones = extruded translucent blocks with
     labels, floors stacked), orbit/zoom/tap; tapping a zone shows what's on there now/next;
     `?room=<key>` highlights a zone and flies the camera to it; session page gets "Show on map".
   - **Admin Map editor**: per floor upload plan, pick a room, drag a rectangle on the 2D plan to place
     it (move/resize), live 3D preview.
   - Import/export JSON carries floors, zones and areas (reuse story intact).
4. **Demo event "DT IT Hackathon 2026"** (`dt-it-hackathon-2026`, 28–29 Nov 2026, Europe/Bratislava,
   TUKE University Library) with the real public schedule (check-in, opening, start 12:00, dinner,
   snacks, breakfast, end 12:00, semifinals, jury, winners, awards) and the ground-floor zones
   from the provided plan. Venue program entries we don't know exactly are marked as demo data.
   Public schedule (source: https://hackathon.deutschetelekomitsolutions.sk/join, read 28 Nov):
   Sat 28 Nov — check-in 09:00–10:30; opening, keynote & challenge announcement 10:30–12:00;
   official start (coding) 12:00; dinner 17:00; late-night snack 23:00.
   Sun 29 Nov — breakfast 07:00; official end of hacking 12:00; lunch & team prep 12:00–13:00;
   challenge semifinals 13:00–14:30; jury deliberation 14:30–15:00; winners' presentations on the
   main stage 15:00–16:00; awards, closing & group photo 16:00–16:30.
   End times not given publicly (dinner, snack, breakfast) are set to 60/30/60 min and marked demo.
   Opening and winners take place on a "Main stage" that is not on the ground-floor plan.
5. **Agenda day headers** (multi-day events now exist; was a deferred minor).

## Non-goals

Roles/permissions, password reset by email, SSO, multi-tenant organizations, indoor navigation
routes (turn-by-turn), modeling walls/stairs in 3D, mobile-first admin (tablet+ is enough).

## Anti-goals

- 3D that drops frames on a mid-range phone or blocks the page: the map is lazy-loaded, client-only,
  and the rest of the app works without it (WebGL missing → 2D plan fallback with highlighted zones).
- A "beautiful" admin that hides errors: every failed action shows the API's reason.

## Constraints / decisions

- Stack unchanged. 3D: `three` + `@react-three/fiber` + `@react-three/drei` (React 19 compatible
  versions), loaded with `next/dynamic` (`ssr: false`).
- Admin auth stays a bearer JWT (`sub` = admin id); the guard also checks the admin still exists.
  `AdminLoginInput` becomes `{ email, password }`.
- `ADMIN_PASSWORD`-only login is removed. `.env.example` gains `ADMIN_EMAIL`.
- Uploaded plan images: PNG/JPEG/WebP, ≤ 8 MB, sent as base64 JSON (`{ mime, data }`) to keep
  Fastify without multipart; the API raises its body limit for that route.
- Admin UI: English. Attendee UI: EN/SK (map labels use localized room names).
- Online count = sockets currently joined to `event:{id}` (gateway exposes it through the realtime port).

## Approaches considered (3D)

| Option | Trade-off | Decision |
|---|---|---|
| **Procedural 3D from plan image + drawn zones** | Reusable for any venue, data-driven; walls not modeled | **Chosen** |
| Hand-modeled GLB of the building | Prettiest; one-off, hours of Blender work, not reusable | Rejected |
| Flat SVG/2D plan with highlights | Cheapest; no 3D "wow" the user asked for | Kept only as WebGL fallback |

## Edge rules (from builder check)

- A room/zone without `floorId`/`area` is valid: it is not drawn, "Show on map" is hidden for its
  sessions, and `?room=<key>` pointing at it (or at nothing) shows the map without a highlight.
- Export carries plan image **URLs**, not image bytes. Uploaded plans (`/assets/:id`) stay valid within the
  same API/database; moving to another instance needs re-upload. Demo plans live in web `public/`.

## Calls I made (check these)

1. Bootstrap admin from env on API start when no admins exist.
2. Plan images stored in Postgres (`assets` table) — no external storage needed for the demo.
3. Zone kinds list above; colors per kind come from theme tokens (`--color-zone-*`).
4. Demo hackathon program allocations to side stages are invented where the public schedule is silent.
5. Live "+5/+10 min" shifts start and end together via the existing session PATCH.

## Build order / cut order (decided by user: "Admin first")

1. Admin accounts (API + login page).
2. Admin shell + core pages: Events home, Overview, Live, Sessions (table), Rooms & zones, Speakers,
   Announcements, Settings.
3. Import/Export, Share, Admins, My account.
4. Sessions "rooms × time" grid view.
5. Map backend (floors, zones, areas, assets) + hackathon demo event + agenda day headers.
6. Attendee 3D map + "Show on map" + 2D fallback.
7. Admin map editor (upload plan, drag zones, 3D preview).

If time runs out, cut from the bottom.
