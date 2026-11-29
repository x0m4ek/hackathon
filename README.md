# LinkUp

**Your event in your pocket. No app needed.**

Challenge 3 "Beyond the Agenda" — DT IT Hackathon 2026, Team Kotlyarov.

LinkUp is a live, bilingual (EN/SK) companion for events. Attendees scan a QR code at the door and
get what is happening **now**, what comes **next**, the full agenda, a 3D venue map and their own
schedule — in the browser, no install. Organizers change a session's room or time, cancel it or post
an announcement, and every open phone updates within a second. A whole new event is **one JSON file**.

## Features

**Public site**

- **Landing page** and an **events directory** (`/events`): wide event cards with status, dates and
  venue, filters by **category**, an embedded Google map of the selected venue, favorites filter
- **Event page** in the Luma style: cover, logo, live status, "I'm going", favorite, who's going
- **Now & Next**, including parallel breakouts, with a live progress bar ("20 min left")
- **Agenda** with search and filters by room, type and track; **session pages** with speakers
- **My schedule**: star sessions (saved per device), with a warning when two of them overlap
- **3D venue map** generated from the floor plan: rooms and zones, solid walls, upper floors and a
  floor picker; tap a room to see what's on now and next, or jump there from a session ("Show on
  map"). Phones without WebGL get the same map in 2D
- **Live updates** over WebSocket: moved or cancelled sessions and announcements
- **EN / SK** for the interface _and_ the content; times always in the **event's time zone**
- Branded 404, desktop layout and a phone layout with a bottom navigation

**Accounts** (optional — everything above works anonymously)

- Sign up with **email + password or Google**; profile with photo, name and country
- **Favorites**, **"I'm going"** and **QR check-in** at the entrance ("You were there ✓")
- **Public profiles** (`/u/<id>`) with the events someone goes to or attended
- **Email preferences**: language, reminders before favorite events, organizer news (opt-in)

**Organizers** (`/admin`, personal accounts)

- **Dashboard** across all events: sign-ups, saved sessions, activity over time, date presets
- **All events** table with search and category filter; **Categories** (icon, EN/SK name, order)
- **Users**: everyone who signed up, their RSVPs, check-ins and favorites; profile page; delete
- Per event:
  - **Overview** of the event day; **Live control** (`+5 / +10 min`, move room, cancel, announcements to everyone or about one session, optionally by email)
  - **Sessions** as a searchable table or a **rooms × time grid** that highlights overlaps
  - Rooms & zones, speakers, settings with **cover, logo, category, published**
  - **Venue map editor**: upload a floor plan, place rooms, preview in 3D (or upload a GLB model)
  - **Share**: QR code with the check-in link, printable entrance card, going / checked-in counts
  - **Emails**: compose to favorites / going / checked-in with a live preview, in each person's
    language or a forced EN/SK; send to one user from their profile; automatic reminders 24 h
    before the start; announcements can be copied to email
  - **Automations**: per-event emails sent by the clock, N hours before the start, at the start,
    or after the end, to favorites / going / checked-in, once per person
- **Admins**: add colleagues, each with their own password
- Photos (covers, logos, speakers, floor plans, profile pictures) go to **Cloudflare R2**

## Architecture

```
apps/
  api/        NestJS 11 (Fastify) · Drizzle ORM · PostgreSQL · Socket.IO
  web/        Next.js 16 (App Router) · Tailwind v4 · TanStack Query · next-intl · react-three-fiber
packages/
  shared/     zod schemas, types, socket contract, pure time logic (used by both apps)
events/
  dt-it-hackathon-2026.json   this hackathon: real public schedule + venue zones
  tech-forward-2027.json      conference example from the challenge brief
tools/
  venue-model/                generator: floor plan → GLB building model
```

- **One contract, both sides.** Every entity and input is a zod schema in `packages/shared`.
  The API builds DTOs, validation and Swagger from these schemas; the web app validates responses
  and forms with them.
- **Writes over REST, broadcasts over sockets.** Clients join `event:{id}` and receive
  `session.updated`, `session.deleted`, `announcement.created` and `event.updated`.
  On reconnect they refetch, so a dropped connection never leaves stale data.
- **Modular backend.** Each feature module has the same layout:

  ```
  <module>/controllers   thin HTTP / socket entry points
          /dto           nestjs-zod DTOs from shared schemas
          /domain        pure logic (no Nest, no DB)
          /ports         repository / adapter interfaces + DI tokens
          /services      use cases, depend only on ports
          /infrastructure Drizzle and HTTP implementations of the ports
          /errors        domain errors → { error: { code, message } }
  ```

  Modules: `events` (+ rooms, floors, JSON import for the seed, stats, public read model),
  `sessions` (+ speakers), `announcements`, `attendees` (anonymous identity + schedule), `users`
  (accounts, Google sign-in, favorites, RSVP, check-in, public profiles), `email` (Resend / Mailpit,
  templates, reminders, log), `assets` (uploads: R2 or Postgres), `categories`, `dashboard`,
  `realtime`, `admins` (accounts, scrypt-hashed passwords, JWT).

- **Adapters picked from config.** File storage (R2 ↔ Postgres) and email (Resend ↔ Mailpit) sit
  behind ports, so local development needs no cloud keys.
- **3D from data.** A floor is a plan image and rooms are rectangles on it in normalized coordinates;
  the attendee app builds a react-three-fiber scene from them (or loads an uploaded GLB).
- **Time is injected.** Services never call `new Date()` for "now"; they use a `Clock` port, so
  tests can pin the time (e.g. the check-in window).

## Run locally

Requirements: Node 22+ (CI and Docker use 24), pnpm 10 (`corepack enable`), Docker.

```bash
pnpm install
cp .env.example .env            # API + web settings, incl. the first admin's ADMIN_EMAIL / ADMIN_PASSWORD
pnpm db:up                      # Postgres on localhost:5433 (+ test database)
docker compose up -d mailpit    # optional: catches all emails at http://localhost:8025
pnpm db:migrate
pnpm db:seed                    # imports both demo events
pnpm dev                        # API :4000 · web :3000
```

- Public site: http://localhost:3000 → **Events**; an event: http://localhost:3000/en/e/dt-it-hackathon-2026
- Organizer: http://localhost:3000/en/admin — on first start the API creates an admin from
  `ADMIN_EMAIL` / `ADMIN_PASSWORD`; add more people under **Admins**.
- API docs (Swagger): http://localhost:4000/docs

One `.env` at the repo root serves both apps (the web app loads it in `next.config.ts`). The web app
reads `NEXT_PUBLIC_API_URL` (default `http://localhost:4000`) and `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.

### Image storage (optional Cloudflare R2)

Uploads (`POST /admin/assets`, PNG/JPEG/WebP ≤ 8 MB) are stored in Postgres and served at
`/assets/<id>` by default. To store them in R2 instead, set all five in `.env` (setting only some
stops the API at boot):

| Variable               | Value                                                            |
| ---------------------- | ---------------------------------------------------------------- |
| `R2_ACCOUNT_ID`        | Cloudflare account id (the `<id>.r2.cloudflarestorage.com` host) |
| `R2_ACCESS_KEY_ID`     | R2 API token access key (Object Read & Write on the bucket)      |
| `R2_SECRET_ACCESS_KEY` | its secret                                                       |
| `R2_BUCKET`            | bucket name                                                      |
| `R2_PUBLIC_URL`        | the bucket's public URL (r2.dev subdomain or custom domain)      |

Files land under `uploads/<uuid>.<ext>` and the API returns `${R2_PUBLIC_URL}/uploads/…`, which is
what events, sessions and speakers store. Images uploaded earlier to Postgres keep working.

### User accounts

Attendees can create an account (email + password, or Google) to save favorites, say "I'm going"
and check in at the venue. Accounts are separate from admins: own `users` table, own JWT
(`typ: 'user'`, 30 days, same `JWT_SECRET`); an admin token is refused on user routes and vice versa.
The web app keeps no tokens in `localStorage`: sign-in sets an httpOnly `SameSite=Lax` cookie
(`eventloop_user` / `eventloop_admin`, `Secure` when `API_PUBLIC_URL` is https) and
`POST /auth/logout` · `POST /admin/logout` clear it. A Bearer header still works for API clients.

- **Google sign-in (optional):** create an OAuth _Web application_ client in Google Cloud Console,
  add `http://localhost:3000` (and your production origin) to _Authorized JavaScript origins_, then
  set `GOOGLE_CLIENT_ID` (API) and `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (web) to the client id. The API
  verifies the ID token via Google's `tokeninfo` endpoint (`aud` must match, email verified).
  Unset = no Google button and `POST /auth/google` answers 503 `GOOGLE_DISABLED`.
- **QR check-in:** every event has a secret `checkin_code`; the entrance QR links to
  `/e/<slug>?checkin=<code>`. Scanning counts right away, with or without an account: once per device
  (its anonymous attendee). Signing in afterwards is optional and moves that check-in onto the
  account, so nobody is counted twice. It counts from 2 h before the start until the end. Admins see the code and counts at
  `GET /admin/events/:id/check-in` and can regenerate it (`POST …/check-in/rotate`), which
  invalidates printed codes.

| Endpoint                                                       | Auth   | Notes                                              |
| -------------------------------------------------------------- | ------ | -------------------------------------------------- |
| `POST /auth/register` · `/auth/login`                          | –      | 409 `EMAIL_TAKEN` · 401 `INVALID_CREDENTIALS`      |
| `POST /auth/google` `{ credential }`                           | –      | 503 `GOOGLE_DISABLED` · 401 `INVALID_GOOGLE_TOKEN` |
| `GET`/`PATCH /me`, `POST /me/assets`                           | user   | profile; photo upload (images only)                |
| `GET /me/favorites`, `PUT`/`DELETE /me/favorites/:eventId`     | user   | favorites are private                              |
| `GET /me/events`                                               | user   | going / attended                                   |
| `GET /events/:slug/me`, `PUT`/`DELETE /events/:slug/rsvp`      | user   | favorite + attendance state                        |
| `POST /events/:slug/check-in` `{ code, attendeeToken? }`       | user   | 400 `CHECKIN_INVALID` / `CHECKIN_CLOSED`           |
| `POST /events/:slug/check-in/device` `{ code, attendeeToken }` | –      | no account; `{ counted }`, once per device         |
| `GET /events/:slug/participants`                               | public | counts + 24 most recent people                     |
| `GET /users/:id`                                               | public | profile without email; published events only       |

### Email (Resend, Mailpit locally)

Users can get an automatic **reminder** 24 h before an event they favorited, and admins can email
one user (from their profile) or any mix of an event's groups (favorites / going / attended,
each person once). Each person
gets the email in their own language (`locale`, en or sk; Slovak falls back to English).

- **Consent:** `remindersEnabled` (on by default) covers reminders; `marketingOptIn` (off by
  default, checkbox at sign-up and on /me) covers everything an admin sends. Admin sends skip people
  without it (`skipped` in the result) and a single-user send answers 409 `EMAIL_NO_CONSENT`.
  Every email has an unsubscribe link (`GET /email/unsubscribe?token=…`) that turns both off and
  redirects to `WEB_ORIGIN/<locale>/unsubscribed`.
- **Provider:** with `RESEND_API_KEY` set the API posts to Resend; without it every email goes to
  Mailpit. Start it with `docker compose up -d mailpit` and open http://localhost:8025. If Mailpit
  is not running, sends fail gracefully: `failed` in the result and a `failed` row in the log.
- **Language:** a draft may carry `locale` (`en` / `sk`) to send that version to everyone.
- **Automations:** per event, `before_start` (offset minutes), `at_start` or `after_end` (offset),
  to one or more groups. The same job fires each one once per person, only within 2 h of its moment (so
  one created late never blasts). Reminders need `remindersEnabled`, the after-end one
  `marketingOptIn`.
- **Announcements by email:** `email: true` on an announcement (Live control → Tell everyone) copies it to favorites + checked-in
  people with reminders on, in the background; send failures are logged and never fail the
  announcement.
- **Reminder job:** runs in the API every minute and
  sends each user+event reminder once; failed reminders are logged and not retried.
  `EMAIL_JOBS=off` disables it (the e2e tests do).
- **Resend domain setup:** in Resend → _Domains_ → _Add domain_ (e.g. `crazy-staging.online`),
  copy the shown DNS records (MX + SPF TXT on `send.`, DKIM TXT on `resend._domainkey`) into
  Cloudflare DNS as **DNS only** (grey cloud), wait for _Verified_, then create an API key with
  _Sending access_ and set `RESEND_API_KEY` and `EMAIL_FROM` (an address on that domain).

| Variable         | Default                         | Notes                                     |
| ---------------- | ------------------------------- | ----------------------------------------- |
| `RESEND_API_KEY` | –                               | unset = Mailpit                           |
| `EMAIL_FROM`     | `LinkUp <noreply@linkup.local>` | must be on the verified domain for Resend |
| `MAILPIT_URL`    | `http://localhost:8025`         | Mailpit HTTP API                          |
| `API_PUBLIC_URL` | `http://localhost:4000`         | base of the unsubscribe links             |
| `EMAIL_JOBS`     | `on`                            | `off` = no automatic reminders            |

| Endpoint (admin unless noted)                         | Returns                                           |
| ----------------------------------------------------- | ------------------------------------------------- |
| `GET /admin/email/template?kind=&eventId=`            | default bilingual subject/body with placeholders  |
| `POST /admin/email/preview` `{ draft, userId? }`      | `{ subject, html }` for that user, else the admin |
| `POST /admin/email/test` `{ draft }`                  | SendResult, sent to the signed-in admin           |
| `POST /admin/users/:id/email` `{ draft }`             | SendResult · 409 `EMAIL_NO_CONSENT`               |
| `GET /admin/events/:id/email/audiences?audiences=`    | total / reachable per group (+ `selected` union)  |
| `POST /admin/events/:id/email` `{ audiences, draft }` | SendResult `{ sent, skipped, failed }`            |
| `GET /admin/email/log?eventId=&userId=&limit=`        | newest first, default 50                          |
| `GET`/`POST /admin/events/:id/email/automations`      | list (with `fireAt`, `sent`) / create             |
| `PUT`/`DELETE /admin/email/automations/:id`           | update / delete                                   |
| `GET /email/unsubscribe?token=` (public)              | 302 to the web page · 400 bad token               |

Placeholders: `{{firstName}}`, `{{eventName}}`, `{{eventDate}}`, `{{eventVenue}}`, `{{eventLink}}`.

### Event materials

Each session has an ordered list of materials: a **file** (PDF ≤ 20 MB or an image, uploaded via
`POST /admin/assets`, checked by magic bytes) or a **link** (slides, recording, repo). Each event
has an ordered photo gallery. New items are appended at the end, and `sortOrder` reorders them.
Deleting a session or event deletes its materials or photos. `/me/assets` still accepts images only.

| Endpoint                                   | Auth   | Notes                                               |
| ------------------------------------------ | ------ | --------------------------------------------------- |
| `GET /events/:slug/materials`              | public | every session's materials, by session start         |
| `GET /events/:slug/photos`                 | public | by `sortOrder`, then upload time · 404 bad slug     |
| `GET`/`POST /admin/sessions/:id/materials` | admin  | POST → 201 Material · 404 `SESSION_NOT_FOUND`       |
| `PATCH`/`DELETE /admin/materials/:id`      | admin  | `{ title?, sortOrder? }` · 404 `MATERIAL_NOT_FOUND` |
| `GET`/`POST /admin/events/:id/photos`      | admin  | POST `{ photos: [{ url, caption? }] }` → 201 []     |
| `PATCH`/`DELETE /admin/photos/:id`         | admin  | `{ caption?, sortOrder? }` · 404 `PHOTO_NOT_FOUND`  |

## Demo script (2 minutes)

1. Laptop → **Admin → DT IT Hackathon 2026 → Share**; scan the QR code with a phone and sign up.
   You are checked in ("You were there ✓"), and the **Checked in** counter goes up on the laptop.
2. Phone → **Map**: the building you are standing in, in 3D. Tap _Catering_ — dinner is next.
3. Laptop → **Live control** → `+10 min` on dinner: the phone updates within a second.
4. **Live control → Tell everyone** → send a warning about a session: a banner with a link to it
   appears on every phone.
5. Switch the phone to **SK**: interface and content are in Slovak.
6. Laptop → **Emails** → invite everyone who favorited the event; the email lands in Mailpit / Resend.

## Reusing it for the next event

Copy `events/tech-forward-2027.json`, change the slug, dates, rooms, speakers and sessions, then:

```bash
pnpm --filter api seed ../../events/my-next-event.json
```

Re-running it updates the event and keeps attendees' saved sessions. The file is validated: unknown room or speaker keys,
duplicate keys and reversed time ranges are reported with the exact path.

## Tests and CI

```bash
pnpm lint
pnpm typecheck
pnpm test        # unit tests: shared schemas & time logic, API domain, web helpers
pnpm test:e2e    # API end-to-end against the Postgres test database, including sockets
pnpm build
```

Tests never sit next to the code: each package keeps them in its own `test/` folder, mirroring `src/`
(`packages/shared/test`, `apps/web/test`, `apps/api/test/unit` for unit specs, `apps/api/test/*.e2e-spec.ts`
for end-to-end).

GitHub Actions (`.github/workflows/ci.yml`) runs the same on every push to `main` / `feat/mvp` and on
pull requests: lint + typecheck + unit tests, API e2e against a Postgres 17 service, and a production
build.

## Deployment

`apps/api/Dockerfile` and `apps/web/Dockerfile` (build context: the repo root) are used on Dokploy.
The API container runs `pnpm db:migrate` before starting. Set at least `DATABASE_URL`, `JWT_SECRET`,
`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `WEB_ORIGIN` (public web URL) and `API_PUBLIC_URL` (public API URL);
for production also `RESEND_API_KEY` + `EMAIL_FROM` and the five `R2_*` variables. Pass
`NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_GOOGLE_CLIENT_ID` to the web image as **build args** (they are
inlined at build time). Keep `EMAIL_JOBS=on` on one API instance only.

## Known limitations

- All admins have the same rights; no roles or password reset by email yet. Admin sessions are 12 h JWTs.
- Saved sessions ("My schedule") live on the device, not in the account.
- QR check-in counts once per device (its anonymous attendee token), deliberately without browser
  fingerprinting (ePrivacy/GDPR); clearing site data on a phone lets it count again. It is limited to
  a time window and a rotatable code, not geofenced.
- No offline mode or push notifications: live updates need an open tab; reminders go by email.
- Event JSON references images by URL; uploaded files stay where they were uploaded (R2 or the API).
- `.ics` export and live Q&A are designed but not built yet.
