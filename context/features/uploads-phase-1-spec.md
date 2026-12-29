# Uploads Phase 1 (backend)

Roadmap step 30. Track: **gated** (from the roadmap). Each slice is planned and approved on its own, then built, then stops.

## Why

File and Image are two of the seven item types, but they can't be created yet. This step makes uploads work on the server, safely: a malicious file must never run code on DevStash's domain, another user must never read a file, and stored bytes must not fill Neon's free 1 GB.

## Spec sections to read

- `project-overview.md`:
  - File Storage (Experimental), all of it
  - Scope → MVP "I. Files and images"
  - Data Model → `StoredFile`
  - API Design (`/api/uploads/`, `/api/items/{id}/download/`) and API rules (validation, rate limits)
- `coding-standards.md`: Queries (expired items, `StoredFile.data`), Auth and security (uploads, file responses), Swappable providers

## Requirements

- **Research first** (slice 1): `docs/file-storage-plan.md` answers the open technical questions below with sources. Code starts only after you approve the plan.
- **Storage** (decision 3):
  - A `StoredFile` model (one-to-one with `Item`, holding `data`, `content_type` and `size`) behind a `FileStorage` interface (`save`, `open`, `delete`).
  - `PostgresFileStorage` implements it, and a factory picks the storage.
  - Item lists never load `data`.
- **Expiry:**
  - An uploaded item gets `expires_at` = upload time + 1 hour.
  - One shared queryset method hides expired items, and every place that reads items uses it: lists, detail, search, favorites, the dashboard, and collection counts.
  - Expired items and their files are deleted at the start of each upload and by `python manage.py purge_expired_files`. A scheduled run is added only if the research shows the Hobby plan allows it.
- **`POST /api/uploads/`** (multipart):
  - **Fields:** type (`file` or `image`), the file, an optional title (defaults to the file name), and description.
  - **Checks:**
    - Size is checked first: at most 3 MB.
    - The type is detected from the file's content and must be on that item type's allow-list. Images: PNG, JPEG, GIF, WebP, no SVG. Files: PDF and the plain-text formats the research confirms.
    - New uploads are refused once 200 MB is stored across all users.
    - 10 uploads per hour per user.
  - **Response:** 201 with the new item, including `file_name`, `file_size`, `expires_at` and the detected `content_type`.
  - **Refusals:** a 400 with field errors, or a 429 for the rate limit. The cap gets its own `code` (decision 5).
- **`GET /api/items/{id}/download/`:**
  - Owner only; anyone else, or an expired item, gets 404.
  - **Headers:** non-images are always `attachment`; allowed images are inline. Every response sets `X-Content-Type-Options: nosniff`, plus the further headers the research settles (for example a restrictive CSP and `Cache-Control: private`).
  - The file name is encoded safely in `Content-Disposition`.
- **The existing item API:** File and Image items appear in lists, detail and search like other items, with their file fields. Creating one through `POST /api/items/` stays refused, since uploads have their own endpoint.
- **Tests:** every endpoint gets the four required tests (owner works, signed out 403, user B 404, invalid input 400), plus size, type detection (including a disguised file: a script named `.png`, or an SVG), cap, throttle, expiry hiding everywhere, purge, headers and name encoding.

## Out of scope

- Any frontend: the upload dialog, Files and Images pages, previews, "Experimental" notice and "Deletes in X min" badges are step 31.
- Pro-only gating of files and images (step 34)
- Permanent storage, presigned URLs, files over 3 MB (S6)
- Virus scanning, image resizing, thumbnails

## Acceptance criteria

- [ ] `docs/file-storage-plan.md` exists, answers every research question with sources, and is approved.
- [ ] A PNG, JPEG, GIF, WebP, PDF and each allowed text format upload and come back byte-for-byte from the download endpoint, with the right headers.
- [ ] A file over 3 MB, an SVG, an HTML file renamed `.png`, and a binary renamed `.txt` are refused with field errors.
- [ ] An 11th upload within the hour gets 429, and an upload past the 200 MB total is refused with its code.
- [ ] An expired item is gone from lists, detail, search, favorites, dashboard counts and collection counts before its row is deleted. The next upload or `purge_expired_files` deletes it along with its file.
- [ ] User B gets 404 downloading user A's file. Signed-out requests get 403.
- [ ] Item lists don't load file bytes (a test checks the query).
- [ ] Checked against local runserver with real files (curl or the API docs page), on the Neon development branch.
- [ ] pytest, Ruff, the migration check and CI pass.

## Slices

1. **Research:** `docs/file-storage-plan.md`. Docs only, no code.
2. **Storage and expiry:** the `StoredFile` model and migration, `FileStorage` with `PostgresFileStorage` and its factory, the shared "not expired" filter used everywhere, the purge service and `purge_expired_files`.
3. **Upload:** `POST /api/uploads/` with the size, type, cap and rate-limit checks, and a purge at the start.
4. **Download and wrap-up:** `GET /api/items/{id}/download/` with safe headers and file fields in item responses. Then the manual check with real files. (No scheduled purge: plan decision B.)

Each slice is planned in detail only when it starts, on the gated track, so the plan can use what the research found.

### Research questions for slice 1

1. **Type detection:** hand-written signature checks for the short allow-list, a pure-Python package (for example `filetype`), or `python-magic` (needs the system's libmagic, which may not exist on Vercel's Python runtime)? Also: how to recognise "plain text" safely (valid UTF-8, no NUL bytes?), and whether a JPEG or PNG should be decoded to prove it's an image. A package needs your yes.
2. **Download headers:** `Content-Disposition` (inline versus attachment, RFC 6266 and 5987 file-name encoding), `nosniff`, a CSP such as `default-src 'none'; sandbox` on file responses, `Cache-Control`, and how browsers treat a PDF or text file sent as attachment.
3. **Request limits:** Vercel's 4.5 MB request and response limit; Django's `DATA_UPLOAD_MAX_MEMORY_SIZE` and `FILE_UPLOAD_MAX_MEMORY_SIZE`; refusing an oversized upload before reading it all, where possible.
4. **Rate limit on Vercel:** DRF's throttles keep counts in the cache, and the default cache is separate for each Vercel instance. Is counting the user's uploads in the last hour in the database more reliable, and what does it cost?
5. **The 200 MB cap:** summing `StoredFile.size` on each upload (cost, and two uploads racing past the cap at once).
6. **Expiry everywhere:** where the shared filter lives (manager or queryset method) and the full list of queries that must use it, so none is missed.
7. **Purging on a schedule:** whether a Vercel Cron job can call a protected endpoint on the Hobby plan, how often, and how it would be protected. Otherwise, purge on upload plus the command only.
8. **Postgres:** `BinaryField` up to 3 MB on Neon (TOAST, memory per request), and keeping `data` out of every list query.
9. **The text-file list:** confirm txt, md, json, yaml, csv, and the content types to serve them with.

## Depends on

- 21 (done)

## References

- `project-overview.md`: File Storage (Experimental)
- DevStash (MIT): `src/app/api/upload/route.ts`, `src/app/api/download/[...path]` (the original trusts the browser's `file.type`; this rebuild detects the type on the server)
- `context/fixes/` (nothing open about files)

## Decisions (approved 2026-12-29)

1. **The gated track** as the roadmap says: research slice, then three build slices, each planned when it starts and approved before building, with a stop after each.
2. **This step is backend only.** The upload dialog, pages, previews and badges are step 31, as the frontend code already notes ("Files and images wait for uploads (31)"). Step 30 is checked with tests and real files sent with curl or the API docs page.
3. **Postgres storage behind a `FileStorage` interface,** as the overview says, so R2 (S6) can replace it later without touching the views.
4. **Uploads are open to every signed-in user for now.** Making files and images Pro-only is step 34.
5. **Refusal shapes:**
   - size and type problems are 400 field errors on `file`;
   - the rate limit is DRF's 429;
   - the full 200 MB store is a 403 with `{"code": "storage_full", "detail": ...}`, following the coding standards' business-error rule. A 507 is the alternative, but the standards list 403 with a code for refusals.
6. **No new package without asking:** the research recommends a type-detection approach, and if it's a package, building stops for your yes.

## Open questions

- None beyond the decisions; the technical unknowns are the research questions above.
