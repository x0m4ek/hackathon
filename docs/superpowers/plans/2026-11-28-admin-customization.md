# Admin customization: categories, covers, logos, R2 uploads

**Why.** The public site (events directory, event page, agenda cards) shows covers, a logo tile and
categories, but today the web app invents them (stock photos by keyword, category guessed from the
name). Organizers must control all of it from the admin, with photos uploaded to Cloudflare R2.

## Decisions (made by the implementer, user opted out of questions)

- **Categories are global** (one taxonomy for the `/events` directory). Each event has at most one.
  Category = slug, name (en/sk), icon (fixed lucide set), sortOrder. Admin CRUD on its own page.
- **Event** gets `coverUrl`, `logoUrl`, `categoryId`, `published` (default true).
  Unpublished events are hidden from `GET /events` (still reachable by slug, so organizers can preview).
- **Session** gets `coverUrl`. **Speaker** `photoUrl` becomes uploadable.
- **Image URLs** are either absolute `http(s)://…` (R2 public bucket or any link) or `/assets/<id>`
  (Postgres fallback). Validated by `ImageUrlSchema` / `OptionalImageUrlSchema` in shared.
- **Storage:** R2 when `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`,
  `R2_PUBLIC_URL` are all set; otherwise the existing Postgres `assets` table. Same
  `POST /admin/assets` (base64 JSON, ≤ 8 MB, png/jpeg/webp) for both; the response `url` is what the
  admin stores in the entity field.
- **Web fallbacks stay** for empty fields (stock photo, LinkUp mark). The keyword category guess is
  removed; categories come from the API.

## Contract (DONE — packages/shared, built)

- `schemas/common.ts`: `ImageUrlSchema`, `OptionalImageUrlSchema`.
- `schemas/category.ts`: `CATEGORY_ICONS`, `CategorySchema`, `CreateCategoryInput`, `UpdateCategoryInput`.
- `EventSchema` + `coverUrl | logoUrl: string|null`, `categoryId: uuid|null`, `published: boolean`;
  create/update inputs accept them (`published` defaults to true on create).
- `SessionSchema` + `coverUrl: string|null`; session inputs accept `coverUrl`.
- Speaker and event-config `photoUrl` use `OptionalImageUrlSchema` (relative `/assets/…` now valid).

## Backend (apps/api)

1. Drizzle schema: `categories` table (id, slug unique, name jsonb, icon text, sort_order int,
   created_at); `events` + `cover_url`, `logo_url`, `category_id` (FK → categories, on delete set null),
   `published` bool not null default true; `sessions` + `cover_url`. Generate a migration with
   `pnpm --filter api db:generate`, apply with `db:migrate`.
2. Map the new columns in event/session repositories and mappers (create, update, read, public bundle).
3. Categories: `GET /categories` (public, ordered by sortOrder then name.en);
   `GET|POST /admin/categories`, `PATCH|DELETE /admin/categories/:id` (AdminGuard). Duplicate slug → 409,
   unknown id → 404, unknown `categoryId` on an event → 400/404 with a clear code. Swagger DTOs like the
   other modules.
4. `GET /events` returns published events only.
5. Assets: split storage behind a port (`put(mime, bytes) → { id, url }`). Postgres adapter = current
   behaviour. R2 adapter signs an S3 `PUT https://<account>.r2.cloudflarestorage.com/<bucket>/<key>`
   (key `uploads/<uuid>.<ext>`) and returns `${R2_PUBLIC_URL}/<key>`. Use the small `aws4fetch` package
   for SigV4 (no AWS SDK). Pick the adapter from config at boot; validate env (all five or none).
   Make sure the HTTP body limit allows an 8 MB image as base64.
6. Event config import/export round-trips `coverUrl`, `logoUrl`, `published`, `categorySlug`
   (resolved to an existing category; unknown slug → validation error) and session `coverUrl`.
7. Seed: upsert default categories (hackathon/Hackathons/code, conference/Conferences/mic,
   workshop/Workshops/wrench, meetup/Meetups/coffee) and give the two demo events their category
   (via `categorySlug` in `events/*.json`).
8. Tests: e2e for categories CRUD + 409/404, published filter on `GET /events`, new event/session
   fields round-trip, import/export with categorySlug; unit test for the R2 adapter's key/URL building
   and request (mock fetch). Update existing fixtures. `pnpm --filter api typecheck`, `test`, `test:e2e`
   all green. Document the R2 env vars in `.env.example` and README.

## Frontend (apps/web)

1. `src/lib/image-url.ts`: `imageSrc(url)` — absolute stays, `/assets/…` is prefixed with the API base.
   Use it everywhere an uploaded URL is rendered (admin and public).
2. Admin `ImageUpload` component (features/admin/ui): click or drag-and-drop, checks type/size against
   `ALLOWED_IMAGE_TYPES`/`MAX_IMAGE_BYTES`, base64 → `POST /admin/assets`, progress/loading state,
   preview with the field's aspect (cover 16:9, logo square, avatar round), replace and remove, plus a
   "paste a link" fallback. Value is `string | null`. Uses existing primitives/brand styles.
3. Categories page `/admin/categories` (top-level nav item next to Admins): table (icon, name, slug,
   events count if cheap, order), create/edit in SidePanel (slug, name en/sk via LocalizedField, icon
   picker grid, sort order), delete with confirm.
4. Events home (`/admin`): cards show cover thumbnail, category, Draft badge when unpublished; filter by
   category.
5. Event create + settings forms: cover upload, logo upload, category select, "Published" switch.
6. Session form: cover upload. Speaker form: photo upload instead of the URL text field.
7. Public site: `/events` chips from `GET /categories` + `event.categoryId` (delete
   `lib/event-category.ts` and its test); event cover/logo use the real fields with the stock/LinkUp
   fallback; session cards and detail use `session.coverUrl` with the stock fallback.
8. Typecheck, lint, tests green; screenshots of the new admin pages and the public pages.
