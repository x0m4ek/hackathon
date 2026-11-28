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
- **EN / SK** for the interface _and_ the content; Slovak falls back to English when missing
- Times are always shown in the **event's time zone**, whatever the phone's setting is

**Organizers** (`/admin`)

- Create and edit events, rooms, speakers and sessions
- Move, cancel or restore a session live; send announcements
- **Demo clock**: jump the event to any moment ("11:05 on event day") for rehearsals and demos
- **Import a whole event from JSON**; re-importing updates it and keeps attendees' saved sessions
- QR code and link for the entrance screen

## Architecture

```
apps/
  api/        NestJS 11 (Fastify) · Drizzle ORM · PostgreSQL · Socket.IO
  web/        Next.js 16 (App Router) · Tailwind v4 · TanStack Query · next-intl
packages/
  shared/     zod schemas, types, socket contract, pure time logic (used by both apps)
events/
  tech-forward-2027.json   demo event (bilingual)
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

  Modules: `events` (+ rooms, import, public read model, demo clock), `sessions` (+ speakers),
  `announcements`, `attendees` (anonymous identity + schedule), `realtime`, `admin-auth`.

- **Time is injected.** Services never call `new Date()` for "now"; they use a `Clock` port, and the
  attendee view uses the shared `effectiveNow()`. That is what makes the demo clock possible.

## Run locally

Requirements: Node 22+, pnpm 10 (`corepack enable`), Docker.

```bash
pnpm install
cp .env.example .env            # API settings; admin password is "admin"
pnpm db:up                      # Postgres on localhost:5433 (+ test database)
pnpm db:migrate
pnpm db:seed                    # imports events/tech-forward-2027.json
pnpm dev                        # API :4000 · web :3000
```

- Attendee view: http://localhost:3000/en/e/tech-forward-2027
- Organizer: http://localhost:3000/en/admin (password from `ADMIN_PASSWORD`)
- API docs (Swagger): http://localhost:4000/docs

The web app reads `NEXT_PUBLIC_API_URL` (default `http://localhost:4000`).

## Demo script (2 minutes)

1. Open the organizer view on the laptop and the attendee view on a phone (scan the QR code under **Share**).
2. **Clock** → jump to `12 May 2027, 10:30`: the phone shows the keynote live, with both breakouts next.
3. **Sessions** → move _Breakout session 1_ to _G.0.31_: the card on the phone changes instantly.
4. Cancel _Breakout session 2_: it is struck through on every phone.
5. **Announcements** → send a warning: a banner appears for everyone.
6. Switch the phone to **SK**: the interface and the content are in Slovak.
7. **Import**: paste `events/tech-forward-2027.json` with a changed title and re-import. Starred sessions stay.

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

- One shared organizer password (JWT, 12 h). No multi-tenant organizer accounts.
- No offline mode or push notifications yet: live updates need an open tab.
- Room map, `.ics` export and live Q&A are designed but not built yet.
