# Event materials: session slides/links and an event photo gallery

**Why.** Challenge pillar 03 "Event materials: easy access to presentations and event photos" is the one
pillar we don't cover, and the brief asks to help people *before, during and after* the event. The
"thank you" automation email already promises "slides, photos … on the event page".

## Decisions (approved: "дєлай")

- **Session materials**: each session has an ordered list of materials. A material is either a
  **file** (PDF up to 20 MB, or an image; uploaded through the existing asset upload, stored in R2 or
  Postgres) or a **link** (Google Slides, YouTube recording, GitHub repo…). Title is a plain string.
- **Event photos**: an ordered gallery per event with optional caption; admins add many at once.
- **Public read**: separate endpoints (not in the public event bundle) so the bundle stays small.
- **After the event**: once an event has ended, its page shows "Materials & photos" prominently.
- **Non-goals**: import/export of materials in the event JSON, per-material visibility, comments,
  realtime push of new materials (a refetch on focus is enough).

## Contract (DONE — packages/shared/src/schemas/materials.ts, built)

`PDF_MIME`, `MAX_PDF_BYTES`, `MATERIAL_KINDS`, `MaterialSchema`, `CreateMaterialInput`,
`UpdateMaterialInput`, `EventPhotoSchema`, `AddPhotosInput`, `UpdatePhotoInput`.

## Backend (apps/api) — module `src/materials/`

Migration **0009**: `session_materials` (id, session_id → sessions cascade, kind, title, url, mime,
size_bytes, sort_order, created_at; index on session_id) and `event_photos` (id, event_id → events
cascade, url, caption, sort_order, created_at; index on event_id).

Assets: accept `application/pdf` ≤ `MAX_PDF_BYTES` with a `%PDF-` magic-byte check, in both upload
endpoints that admins use (`POST /admin/assets`); keep `/me/assets` images only. R2 extension `pdf`;
the Postgres fallback serves the stored content type. Check `bodyLimit` covers 20 MB as base64.

Endpoints:
- Public: `GET /events/:slug/materials` → Material[] (every session of the event, by session then
  sortOrder); `GET /events/:slug/photos` → EventPhoto[] (sortOrder, then createdAt).
- Admin: `GET|POST /admin/sessions/:id/materials` (POST appends, returns Material, 201),
  `PATCH|DELETE /admin/materials/:id`; `GET|POST /admin/events/:id/photos` (POST = AddPhotosInput,
  returns the created EventPhoto[], 201), `PATCH|DELETE /admin/photos/:id`.
  404s with clear codes; unknown slug → 404.
- Tests: e2e for CRUD, ordering, public listing, cascade on session/event delete, PDF upload
  accepted and a fake PDF (wrong magic bytes) rejected, `/me/assets` still refuses PDFs.

## Frontend (apps/web)

- **Admin session form** (`features/admin/pages/sessions/session-form.tsx`): "Materials" section
  (only when editing an existing session): list with title, type icon (PDF / image / link), size,
  open, rename inline, delete, up/down order; "Upload file" (PDF or image, via `POST /admin/assets`)
  and "Add link" (title + URL). Uses the admin UI kit.
- **Admin event "Photos"** page (new item in the Event nav group, `/admin/e/:id/photos`): drop zone
  for many images at once (uploads in parallel, progress per file), grid of thumbnails with caption
  edit, reorder (move left/right), delete with confirm. Count in the header.
- **Public session page** (`features/session/session-detail.tsx`): "Materials" block — cards with
  icon, title, size/domain, "Open" (new tab) / "Download"; PDFs open in the browser viewer.
- **Public event page**: "Photos" section (masonry/grid of thumbnails, lightbox with keyboard
  ← → Esc, swipe on phones, caption, download), plus a compact "Materials" list grouped by session.
  When the event has ended (`now > endsAt`) these move up right under the header with a title
  "Materials & photos"; before/during, photos sit below the program blocks and materials are reached
  from session pages (still show the event-level list if any exist).
- en + sk strings; screenshots desktop + phone of: admin materials in the session form, admin Photos
  page, session page materials, event gallery + lightbox, ended-event view (use the demo clock or the
  tech-forward event's clock via the admin API to simulate after-end, then reset it).
