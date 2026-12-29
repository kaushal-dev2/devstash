# File storage plan: uploads in Postgres (step 30)

Research slice of roadmap step 30. Sources were checked on 2026-12-29. Two throwaway experiments ran in a scratchpad against the installed Django 5.2, with no database and nothing installed.

## Summary

- **Type detection:** hand-written signature checks for PNG, JPEG, GIF, WebP and PDF. Text files are allowed by extension, but only if they decode as UTF-8 and contain no NUL bytes. **No new package.**
- **Size:** the serializer refuses anything over 3 MB with a field error. `FILE_UPLOAD_MAX_MEMORY_SIZE` goes up to 4 MB, so allowed files never touch the disk. Vercel itself refuses requests over 4.5 MB.
- **Downloads:** the type comes from our stored, detected value, never from the file name. Images are `inline` and everything else is `attachment`. Every response sets `nosniff`, `Content-Security-Policy: default-src 'none'; sandbox`, `Cache-Control: private, no-store` and `Cross-Origin-Resource-Policy: same-origin`.
- **Expiry:** `Item.objects` hides expired items itself, and a second manager, `Item.all_objects`, sees everything, for the purge and admin. A helper `live_q(prefix)` covers the five counts that go through joins.
- **Rate limit:** a DRF throttle class that counts the user's uploads in the last hour in the database. A cache-based throttle would count separately on each Vercel instance.
- **The 200 MB cap:** a sum of `StoredFile.size` before each upload. Two uploads at once may overshoot by a few MB, which is acceptable for a safety net.
- **Purge:** at the start of each upload, plus `purge_expired_files`. **No Vercel cron in step 30.** Hobby allows one run a day, and nothing needs it: expired items are hidden on time anyway.

Decisions A–C at the end were approved on 2026-12-29 as recommended.

## Answers

### 1. Type detection

**What the sources say**

- OWASP's File Upload Cheat Sheet:
  - use an allow-list of extensions;
  - "don't trust the Content-Type header";
  - signature checks "should not be used on its own";
  - generate stored names rather than trusting the user's, and re-encode images where possible.
- It doesn't mention SVG or polyglots.

**Options**

| Option | Verdict |
| --- | --- |
| `python-magic` | Rejected. It needs the system's libmagic, which Vercel's Python runtime isn't documented to have, and it would add a package. |
| `filetype` (pure Python, MIT, reads the first 261 bytes) | Covers PNG, JPEG, GIF, WebP and PDF, but **not text, JSON, CSV or SVG**. We would still write the text check ourselves, so it saves about 10 lines for a new package. Not recommended. |
| `puremagic` (pure Python) | More formats than we allow. Same trade-off. |
| **Hand-written signatures** | **Recommended.** Five formats, about 20 lines, fully tested, no package. |

**Signatures:**
- PNG `89 50 4E 47 0D 0A 1A 0A`
- JPEG `FF D8 FF`
- GIF `GIF87a` / `GIF89a`
- WebP `RIFF????WEBP` (bytes 0–3 and 8–11)
- PDF `%PDF-`

**Text:** the extension must be on the list (question 9), the content must decode as UTF-8, and it must contain no NUL byte. The `type` field must match the result: `image` accepts only the four image types, and `file` accepts PDF and text.

**Experiment 2 (hand-written check):**

| Upload | Result | Why it's safe |
| --- | --- | --- |
| Real PNG, JPEG, GIF, WebP, PDF, Markdown with ü, JSON | Detected correctly | — |
| HTML renamed `evil.png` | Refused | — |
| `logo.svg` | Refused | `.svg` isn't on any list |
| Binary renamed `.txt` | Refused | — |
| Latin-1 text | Refused | Not UTF-8 |
| SVG markup named `.svg.txt` | Accepted as `text/plain` | Served as an `attachment` with `text/plain` and `nosniff`, so the browser saves it and never renders it |
| PNG header followed by HTML (a polyglot) | Accepted as `image/png` | See below |

The polyglot is safe because it's served as `image/png` with `nosniff` and a `sandbox` CSP. MDN says `nosniff` makes the browser use the declared type "as-is", so it is drawn as an image (or fails to draw) and never runs as HTML. Re-encoding images, as OWASP suggests, would need Pillow; it's left for step 31 or later, if ever.

### 2. Download headers

- **`Content-Disposition`** (MDN, RFC 6266):
  - `inline` displays the file in the page, and `attachment` downloads it.
  - `filename*` (RFC 5987) wins over `filename` when both are present.
  - Django's `content_disposition_header()`, which `FileResponse` uses, was checked in the installed source and in experiment 2:
    - plain ASCII names get `filename="..."`, with `"` and `\` escaped;
    - any other name gets `filename*=utf-8''…`, percent-encoded. A name containing CR/LF became `%0D%0A`, so header injection isn't possible.
- **`X-Content-Type-Options: nosniff`:** stops type sniffing, so `text/plain` is never read as HTML (MDN).
- **`Content-Type`:** `FileResponse` guesses it from the file name, so we pass `content_type=` explicitly from `StoredFile.content_type`. The name never chooses the type.
- **`Content-Security-Policy: default-src 'none'; sandbox`:** if someone opens an image's URL directly, the page can't run scripts or load anything.
- **`Cache-Control: private, no-store`:** files are personal and expire within the hour.
- **`Cross-Origin-Resource-Policy: same-origin`:** other sites can't embed the files.
- **Response size:** Vercel limits non-streamed responses to 4.5 MB. `FileResponse` streams, and our files are 3 MB at most, so we're under the limit either way.
- **File names** are stored as uploaded but cleaned:
  - the path part is dropped (`os.path.basename` for both `/` and `\`);
  - control characters are removed;
  - the name is cut to 255 characters (`Item.file_name`);
  - an empty result becomes `upload`.
  The name is only ever used in the header, never as a path.

### 3. Request limits

- **Vercel** (Functions limits page, updated 2026-12-11): request and response bodies are limited to 4.5 MB. Larger requests get a 413 `FUNCTION_PAYLOAD_TOO_LARGE` before Django sees them. A 20 MiB beta needs "Performance (4 GB)" memory, available on Pro and Enterprise only, so it doesn't apply to us.
- **Django** (settings docs):
  - `DATA_UPLOAD_MAX_MEMORY_SIZE` (2.5 MB) excludes file data.
  - `FILE_UPLOAD_MAX_MEMORY_SIZE` (2.5 MB) decides when an upload goes to a temporary file. A 3 MB file would go to disk, which on Vercel is the small writable `/tmp`.
  - `DATA_UPLOAD_MAX_NUMBER_FILES` defaults to 100.
- **Experiment 1:**
  - A custom upload handler that raises `StopUpload` above 3 MB does drop the file. But the request then simply has no file, so the user would get "this field is required" instead of "too large".
  - With the default 2.5 MB memory limit and only the memory handler, even a 3 MB file came through as nothing. That shows the memory limit must be raised.
- **Recommendation:**
  - `FILE_UPLOAD_MAX_MEMORY_SIZE = 4 * 1024 * 1024`, so every request Vercel lets through stays in memory.
  - `DATA_UPLOAD_MAX_NUMBER_FILES = 1`.
  - The serializer refuses `file.size > 3 MB`. Django counts that size from the bytes it received, not from the browser's claim, and the check gives a clear field error.
  - No custom handler.
  - Locally, with no Vercel in front, a large request is read fully before the check. That's acceptable for a dev server.

### 4. Rate limit on Vercel

- DRF's throttles store their counts in Django's cache. This project sets no `CACHES`, so the default is the local-memory cache, which is separate in each process. On Vercel, each function instance would have its own count, so 10 per hour isn't enforced (step 39 already notes the same issue for allauth).
- **Recommended:** `UploadRateThrottle(BaseThrottle)` counts `Item.all_objects.filter(user=…, content_type=FILE, created_at__gte=now - 1h)`.
  - It's one indexed count per upload, returns DRF's normal 429 with `Retry-After`, and works the same on every instance.
  - Gap: deleting an upload removes it from the count, so a user could delete and re-upload. Each upload is still 3 MB at most and the 200 MB cap still applies, so that's acceptable.
- **Alternative:** a `DatabaseCache` alias just for throttles. It keeps `ScopedRateThrottle` as the coding standards say. But it needs `createcachetable` run by hand on both Neon branches, including `production`.
- **Decision for you (A):** the database-count throttle, which needs a one-line exception in the coding standards ("upload throttle counts rows, see the file storage plan"), or `ScopedRateThrottle` with a `DatabaseCache`.

### 5. The 200 MB cap

- `StoredFile.objects.aggregate(Sum("size"))` runs after the purge at the start of each upload. Because everything is purged after an hour, the table holds at most about 70 rows (200 MB ÷ 3 MB), so the sum is instant. It reads only the `size` column, never the bytes.
- **Race:** two uploads at the same moment can both pass the check, so the store can overshoot by up to 3 MB per upload in flight. Preventing that needs a table lock or an advisory lock, which means raw SQL, and the coding standards forbid it. The cap is a safety net under Neon's 1 GB, so the overshoot is acceptable.
- A full store gets a 403 with `{"code": "storage_full", "detail": "..."}` (spec decision 5).

### 6. Expiry everywhere

The map of every place that reads items (`stash/services.py` and `seed_demo.py`):

| Kind | Places | How it's covered |
| --- | --- | --- |
| `Item.objects.filter(user=…)` | `items_for_cards` (lists, collection items, detail), `get_dashboard_stats`, `create_item` / `update_item` / `toggle_item_flag`, `get_favorites`, `search` | The default manager filters them |
| `Count("items", …)` on `ItemType` | `get_item_types_with_counts` (sidebar and type counts) | `filter=Q(...) & live_q("items__")` |
| `Count("item_links")` on `Collection` | sidebar collections, `get_recent_collections`, `collections_with_counts`, favorite collections, `search` collections | Needs `live_q("item_links__item__")` in the `Count` filter: five places |
| `ItemCollection.objects` | `add_type_summaries` (type dots on collection cards) | Filter `live_q("item__")` |
| `seed_demo` | Deletes and creates the demo items | Uses `all_objects` for the delete; makes no uploads |

- **Recommended:**
  - An `ItemQuerySet.live()` method.
  - `objects = LiveItemManager()`, the default, which returns only live items.
  - `all_objects = models.Manager()` for the purge and admin.
  - A module-level `live_q(prefix: str) -> Q` for joins.
- Making the default manager filter means new code can't forget it, and the coding standards ask for one shared method. Django uses the plain base manager for related-object access, so `item.collections` and similar keep working.
- **The joined counts are where an expired item can slip through,** so each of the five `Count` paths gets its own test (an expired item is not counted).
- **The admin** uses `all_objects`, so expired items stay visible there until purged.

### 7. Purging on a schedule

- **Vercel Cron Jobs** (usage and pricing page, updated 2026-11-05):
  - On Hobby, "Once per day", and only "within the scheduled UTC hour". An expression that runs more often fails the deploy.
  - Vercel sends `CRON_SECRET` as a bearer token on a GET request.
  - Cron Jobs are now called "a legacy feature" and will move to Schedules.
- **Vercel Schedules** (limits page, updated 2026-12-16) is in beta: every 15 minutes on Hobby, and it can run a Python module. It isn't proven with a Django app served from one function, and it's beta.
- **Not needed:**
  - Expired items are hidden by the query the moment they expire.
  - Their bytes are deleted by the next upload from anyone, or by `purge_expired_files`.
  - At worst, bytes linger, capped at 200 MB, until someone uploads.
  - A daily cron would add a new secret (`CRON_SECRET`), a public endpoint and a new deploy setting for little gain.
- **Recommended:** no scheduled purge in step 30. Slice 4's "if the research allows" item is dropped, and the README notes the purge command.

### 8. Postgres storage

- `BinaryField` is `bytea` in Postgres (up to 1 GB a value). Values over about 2 KB are TOASTed: compressed when possible and stored out of line. A 3 MB value is ordinary.
- Django returns `bytes` or `memoryview`. Memory per request is about 3 MB to read, plus the response. A Hobby function has 2 GB.
- The bytes live in their own table (`StoredFile`, one-to-one with `Item`), so **no item query loads them** unless it joins `stored_file`. Only the download view reads `StoredFile.data`. A test runs the list queries and checks that none of their SQL selects `stash_storedfile.data`.
- Neon free storage is 1 GB. The 200 MB cap plus the hourly purge keep the table small.

### 9. Text formats

| Extension | Served as | Source |
| --- | --- | --- |
| `.txt` | `text/plain; charset=utf-8` | IANA |
| `.md`, `.markdown` | `text/markdown; charset=utf-8` | RFC 7763 |
| `.json` | `application/json` | RFC 8259 (UTF-8 by definition) |
| `.yaml`, `.yml` | `application/yaml` | RFC 9512 (2024) |
| `.csv` | `text/csv; charset=utf-8` | RFC 4180 |

All of these are served as `attachment`. Their content is never shown inline from our domain; step 31's preview can read the text through the API instead.

## Recommended approach (slices 2–4)

**Slice 2: storage and expiry**
- `StoredFile(item: OneToOne, data: BinaryField, content_type, size)`, plus admin.
- `stash/providers/base.py`: `FileStorage` Protocol (`save(item, data, content_type)`, `open(item) -> StoredFile`, `delete_expired(now) -> int`).
- `stash/providers/postgres.py`: `PostgresFileStorage`.
- `get_file_storage()` factory, chosen by `FILE_STORAGE = "postgres"`.
- `LiveItemManager`, `all_objects` and `live_q()`, applied to the 14 places above.
- `services.purge_expired_files()` deletes expired items, and their files go with them through CASCADE.
- The `purge_expired_files` command.
- Tests:
  - expiry in each place, including each of the five counts;
  - the purge;
  - the admin.

**Slice 3: upload**
- Settings: `FILE_UPLOAD_MAX_MEMORY_SIZE = 4 MB`, `DATA_UPLOAD_MAX_NUMBER_FILES = 1`. Limits are settings: `UPLOAD_MAX_BYTES`, `UPLOAD_TOTAL_MAX_BYTES`, `UPLOAD_LIFETIME`, `UPLOAD_RATE`.
- `stash/uploads.py`: `detect_type(name, data)` and `clean_file_name(name)`.
- `UploadSerializer` checks the type, the file (size first, then the detected type against the type's list), and the optional title and description.
- `services.upload_file()`, in one transaction:
  1. purge;
  2. check the cap;
  3. create the item;
  4. save the file;
  5. set `expires_at`.
- `UploadView` with `MultiPartParser` and the throttle chosen in decision A. `POST /api/items/` keeps refusing file and image.
- Tests: the four required ones, plus:
  - each real format;
  - the disguised files from experiment 2;
  - more than 3 MB;
  - wrong `type` for the content;
  - the cap (`storage_full`);
  - the 11th upload (429);
  - the purge running first.

**Slice 4: download**
- `GET /api/items/{id}/download/` as an `@action` on `ItemViewSet`, so the owner check comes from the same queryset.
- `FileResponse` with an explicit content type, `as_attachment` unless the type is an image, and the headers from question 2.
- Item responses gain `file_name`, `file_size`, `expires_at` and `file_content_type`.
- Tests:
  - byte-for-byte download of each format, with exact headers;
  - a non-ASCII name and a name containing quotes;
  - user B gets 404, signed out gets 403, an expired item gets 404;
  - a text item has no download (404).
- Manual check with curl against local runserver on the Neon development branch.

## Rejected options

| Option | Why not |
| --- | --- |
| `python-magic` | Needs libmagic, which may not exist on Vercel; a new package |
| `filetype` / `puremagic` | Don't cover text, so they save little; a new package |
| Pillow re-encode | A large new package; `nosniff` plus the CSP already stop polyglots from running |
| A custom size-limit upload handler | Drops the file silently, so the user can't get a clear error; Vercel already caps requests at 4.5 MB |
| Vercel Cron (daily) or Schedules (beta) | Not needed with query-time hiding and purge-on-upload; would add a secret and an endpoint |
| Advisory lock for the cap | Raw SQL; the overshoot is small |
| Serving files from a separate domain (OWASP's first choice) | Not possible on one Vercel project without a custom domain; the headers above cover it |

## Decisions (approved 2026-12-29, as recommended)

- **A. Upload throttle:**
  - a database-count throttle class (recommended; one-line exception in the coding standards), or
  - `ScopedRateThrottle` with a `DatabaseCache` (needs `createcachetable` run by hand on the Neon branches, including `production`).
- **B. No scheduled purge in step 30.** Slice 4's "scheduled purge if allowed" item is dropped, and expired bytes are removed on the next upload or by the command. Yes or no?
- **C. Overview changes to match this plan:**
  - the File Storage section lists exact text extensions (`.txt .md .markdown .json .yaml .yml .csv`);
  - says "no cron, purge on upload and by command";
  - text files are always downloads, never shown inline.
  Approve updating `project-overview.md` in slice 2?

## Sources

- Vercel Functions limits (updated 2026-12-11): https://vercel.com/docs/functions/limitations
- Vercel Cron Jobs usage and pricing (updated 2026-11-05): https://vercel.com/docs/cron-jobs/usage-and-pricing
- Vercel managing Cron Jobs (updated 2026-12-11): https://vercel.com/docs/cron-jobs/manage-cron-jobs
- Vercel Schedules and its limits (updated 2026-12-16): https://vercel.com/docs/schedules, https://vercel.com/docs/schedules/limits
- OWASP File Upload Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html
- Django 5.2 settings, file uploads, upload handlers, `FileResponse`: https://docs.djangoproject.com/en/5.2/ref/settings/, https://docs.djangoproject.com/en/5.2/topics/http/file-uploads/, https://docs.djangoproject.com/en/5.2/ref/files/uploads/, https://docs.djangoproject.com/en/5.2/ref/request-response/
- Django source (installed 5.2): `django/utils/http.py` `content_disposition_header`, `django/core/files/uploadhandler.py` `StopUpload`
- filetype.py: https://github.com/h2non/filetype.py; puremagic: https://pypi.org/project/puremagic
- MDN `Content-Disposition` and `X-Content-Type-Options`: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Disposition, https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Content-Type-Options
- Media types: RFC 7763 (Markdown), RFC 8259 (JSON), RFC 9512 (YAML), RFC 4180 (CSV)
