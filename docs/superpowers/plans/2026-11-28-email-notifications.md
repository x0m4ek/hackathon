# Email: reminders, organizer emails per user and per event

**Why.** Users who favorite an event should get a reminder before it starts, and organizers want to
email people from the admin: one person from their profile, or everyone who favorited / is going to /
attended an event. Sent through Resend (user's choice); Mailpit catches everything in development.

## Decisions (approved in conversation)

- **Provider**: Resend via its HTTP API (`POST https://api.resend.com/emails`, Bearer `RESEND_API_KEY`;
  no SDK). Without the key the API sends to **Mailpit** over its HTTP send API
  (`POST {MAILPIT_URL}/api/v1/send`, default `http://localhost:8025`). Behind a `MailSender` port, like
  `AssetStorage`. Env: `RESEND_API_KEY` (optional), `EMAIL_FROM` (e.g. `LinkUp <noreply@crazy-staging.online>`,
  default `LinkUp <noreply@linkup.local>`), `MAILPIT_URL` (optional). Add a `mailpit` service
  (`axllent/mailpit`, ports 8025 + 1025) to `docker-compose.yml`.
- **Kinds** (`EMAIL_KINDS`): `invitation`, `reminder`, `thanks` (event kinds need `eventId`), `custom`.
  Each has a default bilingual template the admin can edit. Placeholders: `{{firstName}}`,
  `{{eventName}}`, `{{eventDate}}`, `{{eventVenue}}`, `{{eventLink}}` (web link `WEB_ORIGIN/<locale>/e/<slug>`).
- **Language**: users get `locale` (en|sk, default en, set at sign-up from the site language and editable
  on /me). Each recipient gets the subject/body in their language (Slovak falls back to English).
- **Consent (GDPR)**:
  - `remindersEnabled` (default true): automatic reminders for favorited events.
  - `marketingOptIn` (default false): everything an admin sends (all kinds). Checkbox at sign-up
    (unchecked) and on /me. Admin sends skip users without it (`skipped` count); the per-user button is
    disabled with an explanation.
  - Every email has an unsubscribe link: `GET /email/unsubscribe?token=…` (JWT `typ: 'unsub'`, `sub` =
    user id, no expiry) turns off both flags and redirects to `WEB_ORIGIN/<locale>/unsubscribed`.
- **Automatic reminders**: a job every 5 minutes (plain `setInterval` in an `OnApplicationBootstrap`
  service; disabled in tests via env `EMAIL_JOBS=off` or similar) finds published events starting within
  `REMINDER_HOURS_BEFORE` (24) hours that haven't started, and users who favorited them with
  `remindersEnabled`; sends the default `reminder` template once per user+event (dedupe via the log
  table). Uses real time (not the simulated clock).
- **Log**: table `email_log` (id, kind, automatic, user_id → users set null, to_email, recipient_name,
  event_id → events set null, subject, status sent|failed, error, created_at). Unique partial index on
  (user_id, event_id) where kind='reminder' and automatic, for the dedupe.
- **HTML**: one branded layout (white card, LinkUp wordmark text, lime button for `{{eventLink}}` when an
  event is attached, event cover image when it has an absolute URL, footer with unsubscribe link and why
  they got it). Inline styles only. Also a plain-text part.

## Contract (DONE — packages/shared, built)

`schemas/email.ts`: `EMAIL_KINDS`, `EmailKindSchema`, `EVENT_EMAIL_KINDS`, `REMINDER_HOURS_BEFORE`,
`EmailDraftSchema`, `EmailTemplateSchema`, `EMAIL_AUDIENCES`, `EventEmailInput`,
`EmailAudienceCountsSchema`, `SendResultSchema`, `EmailPreviewSchema`, `EmailLogEntrySchema`.
`schemas/user.ts`: `UserSchema` + `locale`, `remindersEnabled`, `marketingOptIn`; `RegisterInput` +
`locale`, `marketingOptIn`; `UpdateProfileInput` + the three. (`AdminUserSchema` extends `UserSchema`.)

## Backend (apps/api) — module `src/email/`

Migration `0007` (ask the other session first; see coordination below): users + `locale text not null
default 'en'`, `reminders_enabled bool not null default true`, `marketing_opt_in bool not null default
false`; table `email_log`.

Endpoints (AdminGuard unless noted):
- `GET /admin/email/template?kind=&eventId=` → EmailTemplate (defaults; event name/date filled as placeholders, not resolved)
- `POST /admin/email/preview` `{ draft, userId? }` → EmailPreview (rendered for that user, else for the admin with sample data, in English)
- `POST /admin/email/test` `{ draft }` → SendResult (to the signed-in admin's email)
- `POST /admin/users/:id/email` `{ draft }` → SendResult (409 `EMAIL_NO_CONSENT` when not opted in)
- `GET /admin/events/:id/email/audiences` → EmailAudienceCounts
- `POST /admin/events/:id/email` EventEmailInput → SendResult
- `GET /admin/email/log?eventId=&userId=&limit=` → EmailLogEntry[] newest first (default 50)
- `GET /email/unsubscribe?token=` (public) → 302 to the web page
- Users module: map/patch the new user fields; register accepts them.
- Tests: e2e with a fake MailSender (capture sent messages): template defaults, preview placeholders,
  per-user send + consent 409, event audience counts and send/skipped, test send to admin, log listing,
  unsubscribe flips both flags, reminder job (call its `runOnce(now)` directly) sends once and not twice,
  skips `remindersEnabled=false`, skips unpublished/started events. Unit tests: template rendering
  (placeholders, escaping HTML in user text, Slovak fallback) and the Resend adapter request (mock fetch).
- `.env.example` + README "Email" section: Resend domain setup (add domain in Resend → copy the DNS
  records into Cloudflare → verify), env vars, Mailpit URL.

## Frontend (apps/web)

- **Admin user detail** (`features/admin/pages/users/user-detail-page.tsx`): "Send email" button next to
  Public profile; disabled with a Tip when `!user.marketingOptIn`. Opens the **composer modal**.
  Also an "Emails" card listing that user's email log.
- **Composer** (`features/admin/email/email-composer.tsx`, reusable): kind (Select), event (Select,
  only for event kinds), subject + body (LocalizedField, prefilled from `/admin/email/template`, re-filled
  when kind/event changes unless edited), placeholder chips that insert at the cursor, live preview
  (iframe `srcdoc` from `/admin/email/preview`, debounced), "Send test to me", "Send". Toast with the
  SendResult.
- **Event page "Emails"** (new nav item in the Event group, `/admin/e/:id/emails`): audience segmented
  control with counts ("Favorites 12 · 9 reachable"), the composer, and the event's email log (DataTable:
  when, kind badge, recipient, subject, status, automatic badge).
- **/me**: "Email" card: language (en/sk), switches "Remind me before my favorite events" and "News and
  invitations from organizers".
- **Sign-up modal**: unchecked checkbox "Send me news and invitations from organizers"; send `locale`
  = current site language.
- **`/[locale]/unsubscribed`** page: confirmation in the brand style with a link to /me to turn things
  back on.
- en + sk messages for all public strings (admin stays English like the rest of the admin).
