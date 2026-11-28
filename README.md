# EventLoop

**Your event in your pocket. No app needed.**

Challenge 3 "Beyond the Agenda" — DT IT Hackathon 2026, Team Kotlyarov.

Attendees scan a QR code and get a live, bilingual (EN/SK) companion for the whole event:
what is happening **now**, what comes **next**, the full agenda, speakers and their **own schedule**.
Organizers change a session's room or time, cancel it or post an announcement, and every open
phone updates within a second. A whole new event is **one JSON file**.

## Features

**Attendees** (mobile web, no install, no sign-up)

- **Now & Next**, including parallel breakouts, with a live progress bar ("20 min left")
- **Agenda** grouped by time slot, filter by room
- **Session page**: room, building, floor, speakers, description
- **My schedule**: star sessions; stored per device through an anonymous token
- **Live updates** over WebSocket: moved or cancelled sessions and announcements
- **3D venue map**: the floor plan becomes a 3D scene with every room and zone; tap one to see what's on
  there now and next, or jump from a session straight to its room ("Show on map"). Phones without WebGL
  get the same map in 2D.
- **EN / SK** for the interface _and_ the content; Slovak falls back to English when missing
- Times are always shown in the **event's time zone**, whatever the phone's setting is

**Organizers** (`/admin`, personal accounts)

- **Overview**: attendees, people online right now, what is running in every room, most-saved sessions
- **Live control**: `+5 / +10 min`, move room, cancel or restore with one tap; announcements; demo clock
- **Sessions** as a searchable table or a **rooms × time grid** that highlights overlaps
- Rooms & zones, speakers, announcements, event settings — all bilingual
- **Venue map editor**: upload a floor plan, drag each room into place, preview in 3D
- **Import & export** the whole event as one JSON file; re-importing keeps attendees' saved sessions
- **Share**: QR code, link and a printable entrance card
- **Admins**: add colleagues, each with their own password

## Architecture

```
apps/
  api/        NestJS 11 (Fastify) · Drizzle ORM · PostgreSQL · Socket.IO
  web/        Next.js 16 (App Router) · Tailwind v4 · TanStack Query · next-intl
packages/
  shared/     zod schemas, types, socket contract, pure time logic (used by both apps)
events/
  dt-it-hackathon-2026.json   this hackathon: real public schedule + ground-floor zones
  tech-forward-2027.json      conference example from the challenge brief
```

- **One contract, both sides.** Every entity and input is a zod schema in `packages/shared`.
  The API builds DTOs, validation and Swagger from these schemas. The web app validates responses
  and admin forms with them.
- **Writes over REST, broadcasts over sockets.** Clients join `event:{id}` and receive
  `session.updated`, `session.deleted`, `announcement.created`, `clock.updated` and `event.updated`.
  On reconnect they refetch, so a dropped connection never leaves stale data.
- **Modular backend.** Each feature module has the same layout:

  ```
  <module>/controllers   thin HTTP / socket entry points
          /dto           nestjs-zod DTOs from shared schemas
          /domain        pure logic (no Nest, no DB)
          /ports         repository interfaces + DI tokens
          /services      use cases, depend only on ports
          /infrastructure Drizzle implementations of the ports
          /errors        domain errors → { error: { code, message } }
  ```

  Modules: `events` (+ rooms, floors, import/export, stats, public read model, demo clock),
  `sessions` (+ speakers), `announcements`, `attendees` (anonymous identity + schedule), `assets`
  (uploaded images: floor plans, covers, logos, speaker photos), `categories` (global event
  categories for the directory), `realtime`, `admins` (accounts, scrypt-hashed passwords, JWT).

- **3D from data, not a hand-made model.** A floor is a plan image; a room is a rectangle on it in
  normalized coordinates. The attendee app extrudes those into a react-three-fiber scene, so any venue
  works after one upload and a few drags in the editor.

- **Time is injected.** Services never call `new Date()` for "now"; they use a `Clock` port, and the
  attendee view uses the shared `effectiveNow()`. That is what makes the demo clock possible.

## Run locally

Requirements: Node 22+, pnpm 10 (`corepack enable`), Docker.

```bash
pnpm install
cp .env.example .env            # API settings, incl. the first admin's ADMIN_EMAIL / ADMIN_PASSWORD
pnpm db:up                      # Postgres on localhost:5433 (+ test database)
pnpm db:migrate
pnpm db:seed                    # imports both demo events
pnpm dev                        # API :4000 · web :3000
```

- Attendee view: http://localhost:3000/en/e/dt-it-hackathon-2026 (and `/en/e/tech-forward-2027`)
- Organizer: http://localhost:3000/en/admin — on first start the API creates an admin from
  `ADMIN_EMAIL` / `ADMIN_PASSWORD`; add more people under **Admins**.
- API docs (Swagger): http://localhost:4000/docs

The web app reads `NEXT_PUBLIC_API_URL` (default `http://localhost:4000`).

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

- **Google sign-in (optional):** create an OAuth _Web application_ client in Google Cloud Console,
  add `http://localhost:3000` (and your production origin) to _Authorized JavaScript origins_, then
  set `GOOGLE_CLIENT_ID` (API) and `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (web) to the client id. The API
  verifies the ID token via Google's `tokeninfo` endpoint (`aud` must match, email verified).
  Unset = no Google button and `POST /auth/google` answers 503 `GOOGLE_DISABLED`.
- **QR check-in:** every event has a secret `checkin_code`; the entrance QR links to
  `/e/<slug>?checkin=<code>`. It counts from 2 h before the start until the end, in event time (so
  the simulated clock applies). Admins see the code and counts at
  `GET /admin/events/:id/check-in` and can regenerate it (`POST …/check-in/rotate`), which
  invalidates printed codes.

| Endpoint                                                   | Auth   | Notes                                              |
| ---------------------------------------------------------- | ------ | -------------------------------------------------- |
| `POST /auth/register` · `/auth/login`                      | –      | 409 `EMAIL_TAKEN` · 401 `INVALID_CREDENTIALS`      |
| `POST /auth/google` `{ credential }`                       | –      | 503 `GOOGLE_DISABLED` · 401 `INVALID_GOOGLE_TOKEN` |
| `GET`/`PATCH /me`, `POST /me/assets`                       | user   | profile; photo upload (images only)                |
| `GET /me/favorites`, `PUT`/`DELETE /me/favorites/:eventId` | user   | favorites are private                              |
| `GET /me/events`                                           | user   | going / attended                                   |
| `GET /events/:slug/me`, `PUT`/`DELETE /events/:slug/rsvp`  | user   | favorite + attendance state                        |
| `POST /events/:slug/check-in` `{ code }`                   | user   | 400 `CHECKIN_INVALID` / `CHECKIN_CLOSED`           |
| `GET /events/:slug/participants`                           | public | counts + 24 most recent people                     |
| `GET /users/:id`                                           | public | profile without email; published events only       |

### Email (Resend, Mailpit locally)

Users can get an automatic **reminder** 24 h before an event they favorited, and admins can email
one user (from their profile) or an event's audience (favorites / going / attended). Each person
gets the email in their own language (`locale`, en or sk; Slovak falls back to English).

- **Consent:** `remindersEnabled` (on by default) covers reminders; `marketingOptIn` (off by
  default, checkbox at sign-up and on /me) covers everything an admin sends. Admin sends skip people
  without it (`skipped` in the result) and a single-user send answers 409 `EMAIL_NO_CONSENT`.
  Every email has an unsubscribe link (`GET /email/unsubscribe?token=…`) that turns both off and
  redirects to `WEB_ORIGIN/<locale>/unsubscribed`.
- **Provider:** with `RESEND_API_KEY` set the API posts to Resend; without it every email goes to
  Mailpit. Start it with `docker compose up -d mailpit` and open http://localhost:8025. If Mailpit
  is not running, sends fail gracefully: `failed` in the result and a `failed` row in the log.
- **Reminder job:** runs in the API every 5 minutes (real time, not the simulated event clock) and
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

| Endpoint (admin unless noted)                        | Returns                                           |
| ---------------------------------------------------- | ------------------------------------------------- |
| `GET /admin/email/template?kind=&eventId=`           | default bilingual subject/body with placeholders  |
| `POST /admin/email/preview` `{ draft, userId? }`     | `{ subject, html }` for that user, else the admin |
| `POST /admin/email/test` `{ draft }`                 | SendResult, sent to the signed-in admin           |
| `POST /admin/users/:id/email` `{ draft }`            | SendResult · 409 `EMAIL_NO_CONSENT`               |
| `GET /admin/events/:id/email/audiences`              | total / reachable per audience                    |
| `POST /admin/events/:id/email` `{ audience, draft }` | SendResult `{ sent, skipped, failed }`            |
| `GET /admin/email/log?eventId=&userId=&limit=`       | newest first, default 50                          |
| `GET /email/unsubscribe?token=` (public)             | 302 to the web page · 400 bad token               |

Placeholders: `{{firstName}}`, `{{eventName}}`, `{{eventDate}}`, `{{eventVenue}}`, `{{eventLink}}`.

## Demo script (2 minutes)

1. Open **DT IT Hackathon 2026** in the organizer view on the laptop and scan the QR code under
   **Share** with a phone. It is the real schedule, so _Hacking time_ is running right now.
2. Phone → **Map**: the building you are standing in, in 3D. Tap _Catering_ — dinner is next.
3. Laptop → **Live control** → `+10 min` on dinner: the phone updates within a second.
4. **Announcements** → send a warning: a banner appears on every phone.
5. Laptop → **Venue map**: drag _Relax room_ somewhere else; the phone's 3D map follows.
6. **Live control** → demo clock to Sunday 13:05: four semifinals run in parallel on the side stages.
7. Switch the phone to **SK**: interface and content are in Slovak.
8. **Import & export** → download the event, change the title, import it back. Starred sessions stay.

## Reusing it for the next event

Copy `events/tech-forward-2027.json`, change the slug, dates, rooms, speakers and sessions, then:

```bash
pnpm --filter api seed ../../events/my-next-event.json
```

or paste it into **Organizer → Import**. The file is validated: unknown room or speaker keys,
duplicate keys and reversed time ranges are reported with the exact path.

## Tests

```bash
pnpm test        # unit tests: shared time/i18n/schemas, API domain, web formatting & API client
pnpm test:e2e    # API end-to-end against the Postgres test database, including sockets
pnpm typecheck
```

## Known limitations

- All admins have the same rights; no roles or password reset by email yet. Sessions are 12 h JWTs.
- No offline mode or push notifications yet: live updates need an open tab.
- The 3D map shows zones on top of the plan image; walls and stairs are not modeled.
- Exported JSON references plan images by URL; uploaded plans stay on the API they were uploaded to.
- `.ics` export and live Q&A are designed but not built yet.
