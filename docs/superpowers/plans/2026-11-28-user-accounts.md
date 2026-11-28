# User accounts: sign-up, profiles, favorites, RSVP + QR check-in

**Why.** Attendees are anonymous today (a per-device token per event, `apps/web/src/lib/attendee.ts`).
Organizers want real people: accounts with a profile, events saved to favorites, "I'm going",
and proof of attendance by scanning the entrance QR. Profiles of other people are public pages
styled like the event page.

## Decisions (user approved "A + B": RSVP + automatic QR check-in)

- **Accounts are separate from admins**: own `users` table, own JWT (claim `typ: 'user'`), same
  `JWT_SECRET`, same scrypt helper as admins (`apps/api/src/admins/domain/password.ts`).
- **Sign-in**: email + password, or Google. Google uses Google Identity Services on the web (the
  "Sign in with Google" button returns an ID token = `credential`); the API verifies it with
  `https://oauth2.googleapis.com/tokeninfo?id_token=…` (no new dependency): `aud` must equal
  `GOOGLE_CLIENT_ID`, `email_verified` true. Find-or-create by Google `sub`, else link by email.
  Env: `GOOGLE_CLIENT_ID` (api) and `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (web). Unset = Google button hidden,
  `/auth/google` → 503 `GOOGLE_DISABLED`.
- **Profile**: firstName, lastName, country (ISO alpha-2), photo (uploaded to the same asset storage,
  R2 or Postgres). Email is never public.
- **Favorites**: user ↔ event, private to the user.
- **Attendance**: one row per user+event with status `going | attended`.
  - `going`: "I'm going" button on the event page; can be undone (unless attended).
  - `attended`: QR check-in. Each event has a secret `checkin_code` (random, 10+ chars, rotatable by admin).
    The Share page QR becomes `/e/<slug>?checkin=<code>`. Valid from `CHECK_IN_EARLY_HOURS` (2 h) before
    start until the end. Wrong code → 400 `CHECKIN_INVALID`, outside the window → 400 `CHECKIN_CLOSED`.
    Not signed in → web opens the sign-in modal and checks in right after.
- **Public profile** `/u/<id>`: cover band + avatar + name + country flag + "member since" + stats
  (going, attended) + list of their published events with status. Like the event page in look.
- **Event page**: "I'm going" / "You're going ✓" / "You were there ✓" button, heart (favorite), and a
  "Who's going" avatar stack (links to profiles) with counts.
- **Non-goals**: syncing per-device saved sessions into accounts; email verification / password reset;
  rate limiting beyond what exists; admin user management UI (only counts + code rotation).

## Contract (DONE — packages/shared/src/schemas/user.ts, built)

`CountryCodeSchema`, `PublicUserSchema`, `UserSchema`, `RegisterInput`, `UserLoginInput`, `GoogleLoginInput`,
`UserAuthResult`, `UpdateProfileInput`, `AttendanceStatusSchema`, `MyEventStateSchema`, `CheckInInput`,
`EventParticipantsSchema`, `UserEventSchema` (embeds `EventSchema`), `PublicProfileSchema`,
`EventCheckInAdminSchema`, `CHECK_IN_EARLY_HOURS`.

## Backend (apps/api) — new module `src/users/` in the hexagonal style of `admins/`

Tables (Drizzle, one migration `0005_*` via `pnpm --filter api db:generate`, then `db:migrate`):
- `users`: id, email (unique, lowercased), password_hash (nullable), google_sub (unique, nullable),
  first_name, last_name, country (nullable), photo_url (nullable), created_at.
- `favorites`: user_id → users cascade, event_id → events cascade, created_at; PK (user_id, event_id).
- `event_attendance`: user_id, event_id (cascades), status text ('going'|'attended'), updated_at;
  PK (user_id, event_id).
- `events.checkin_code` text not null, default random (generate in migration with
  `encode(gen_random_bytes(8),'hex')` or `substr(md5(random()::text),1,12)`; backfill existing rows).

Endpoints (DTOs via nestjs-zod + Swagger like other modules; errors in the existing error format):
- `POST /auth/register` → UserAuthResult (409 `EMAIL_TAKEN`)
- `POST /auth/login` → UserAuthResult (401 `INVALID_CREDENTIALS`; Google-only account → same 401)
- `POST /auth/google` {credential} → UserAuthResult
- `GET /me` → UserSchema; `PATCH /me` UpdateProfileInput → UserSchema (photoUrl '' → null)
- `POST /me/assets` → same body/response as `POST /admin/assets` but images only, user-authenticated
  (reuse AssetsService)
- `GET /me/favorites` → UserEventSchema[] (status = user's attendance or null);
  `PUT|DELETE /me/favorites/:eventId` → 204
- `GET /me/events` → UserEventSchema[] (going/attended)
- `GET /events/:slug/me` (user auth) → MyEventStateSchema
- `PUT /events/:slug/rsvp` → MyEventStateSchema (sets going unless already attended);
  `DELETE /events/:slug/rsvp` → MyEventStateSchema (removes going; attended stays)
- `POST /events/:slug/check-in` CheckInInput → MyEventStateSchema (attended)
- `GET /events/:slug/participants` (public) → EventParticipantsSchema
- `GET /users/:id` (public) → PublicProfileSchema (only published events)
- `GET /admin/events/:id/check-in` → EventCheckInAdminSchema;
  `POST /admin/events/:id/check-in/rotate` → EventCheckInAdminSchema
- `UserGuard` (Bearer user JWT) alongside `AdminGuard`; an admin token must not pass UserGuard and
  vice versa.
- Config: `GOOGLE_CLIENT_ID` optional in env schema; `.env.example` + README section "User accounts".
- Tests: e2e for register/login/duplicate, /me patch, favorites, rsvp, check-in (valid, wrong code,
  closed window), participants, public profile hides email and unpublished events, admin rotate,
  token types not interchangeable; unit test for the Google token check (mock fetch). Keep all existing
  tests green: `pnpm --filter api typecheck && pnpm --filter api test && pnpm --filter api test:e2e`.

## Frontend (apps/web)

- `src/lib/user-session.ts`: token in localStorage `eventloop:user`, `useUser()` (TanStack Query on
  `/me`), `userApi()` wrapper adding the Bearer token, sign-out. Mirrors the admin session helpers.
- **Account button** in `components/site-header.tsx` and the event header
  (`features/event/event-shell.tsx`): signed out → user icon opening the **auth modal**; signed in →
  avatar with a small menu (My profile, Favorites, Sign out).
- **Auth modal** (`features/account/auth-dialog.tsx`, native `<dialog>` with the existing animation):
  tabs Sign in / Create account, email + password (+ first/last name on sign-up), "Continue with
  Google" (GIS script `https://accounts.google.com/gsi/client`, only when `NEXT_PUBLIC_GOOGLE_CLIENT_ID`
  is set), errors inline. A global `openAuth(onDone?)` so any button can require sign-in first.
- **My profile** `/[locale]/me`: edit photo (upload via `POST /me/assets`), first/last name, country
  (searchable select built on Intl.DisplayNames + the ISO list), link to the public profile; tabs
  "Going / Attended" and "Favorites".
- **Public profile** `/[locale]/u/[id]`: look of the event page header (cover band with the brand
  gradient or a stock photo, avatar overlapping it, name, country flag emoji + name, member since,
  stats), then the events as the wide rows from `/events`.
- **Event page** (`features/event/welcome-hero.tsx`): "I'm going" button (primary) next to Browse
  agenda, heart button for favorite, status line when going/attended, "Who's going" avatar stack with
  count linking to profiles.
- **QR check-in**: event pages read `?checkin=<code>`; if signed in → POST check-in, toast
  "You're checked in ✓", strip the param; if not → open the auth modal, then check in.
  Errors shown as a toast ("This code is not valid" / "Check-in opens 2 h before the start").
- **Events directory**: heart on each row (requires sign-in), "Favorites" chip filter when signed in.
- **Admin**: Share page QR + printable card use the check-in link; a card with "Going N · Checked in M"
  and "Regenerate code" (confirm dialog). Overview page gets the two numbers as stat tiles.
- Translations in `messages/en.json` and `sk.json` for every new string. Icons from lucide.
- Typecheck, lint, vitest green; screenshots of the modal, profile, public profile, event page.
