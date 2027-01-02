# DevStash (Django + React) - Project Overview

> One fast, searchable hub for a developer's snippets, prompts, commands, notes, files, images and links.

This is a rebuild of the DevStash course project (Next.js) with a **Django + Django REST Framework backend** and a **React + Vite frontend**, hosted on **Vercel**. It is a portfolio project for junior full-stack roles that use Python on the backend and React on the frontend, built for an Indian context (INR pricing, Razorpay).

---

## Goals of This Rebuild

- Show Django, DRF and React skills in one app that is deployed and live.
- Keep the stack plain: widely used, well-documented tools only. No tool is added just to look impressive.
- I can explain every file in an interview. Claude builds in small slices; I review and understand each one.
- Ship the MVP first. AI and payments are built as **working skeletons** that can be switched on later without rewrites.
- File storage is **experimental**: files live in Postgres and delete themselves 1 hour after upload. DevStash is a learning project, and the app says so wherever files appear.
- Credit: inspired by DevStash by Brad Traversy (MIT license). Any copied UI code keeps the MIT copyright notice.

---

## Problem Statement

Developers keep their essentials scattered:

| Resource      | Common location          |
| ------------- | ------------------------ |
| Code snippets | VS Code, Notion, Gists   |
| AI prompts    | Chat histories           |
| Commands      | .txt files, bash history |
| Useful links  | Browser bookmarks        |
| Notes & docs  | Random folders           |

**The result:** context switching and lost knowledge.
**The solution:** DevStash keeps all of it in one searchable place, organized by type, collection and tag.

---

## Target Users

| User type                  | Primary needs                                    |
| -------------------------- | ------------------------------------------------ |
| Everyday developer         | Fast access to snippets, commands, links         |
| AI-first developer         | Save and reuse prompts and workflows             |
| Content creator / educator | Store code blocks, explanations, course notes    |
| Full-stack builder         | Collect patterns, boilerplates, API examples     |

---

## Scope

### MVP (must ship)

**A. Accounts**
- Register with email and password, email verification, sign in, sign out (emails are printed to the server log, not delivered: see Email)
- Forgot password and reset password
- Sign in with GitHub
- Profile page with usage stats, change password, delete account
- Rate limits on login, signup, password reset and uploads

**B. Items and item types**

Seven system types. A type decides which fields an item uses.

| Type    | Icon (lucide) | Color     | Content type | Route             |
| ------- | ------------- | --------- | ------------ | ----------------- |
| Snippet | `Code`        | `#3b82f6` | TEXT         | `/items/snippets` |
| Prompt  | `Sparkles`    | `#8b5cf6` | TEXT         | `/items/prompts`  |
| Command | `Terminal`    | `#f97316` | TEXT         | `/items/commands` |
| Note    | `StickyNote`  | `#fde047` | TEXT         | `/items/notes`    |
| File    | `File`        | `#6b7280` | FILE         | `/items/files`    |
| Image   | `Image`       | `#ec4899` | FILE         | `/items/images`   |
| Link    | `Link`        | `#10b981` | URL          | `/items/links`    |

- Create, view (side drawer), edit and delete items
- Monaco code editor for snippets and commands, with a language selector
- Markdown editor with Write/Preview tabs for notes and prompts
- Copy-to-clipboard button on items

**C. Collections**
- Create, edit, delete collections. Deleting a collection never deletes its items.
- An item can belong to many collections
- `/collections` list page and `/collections/:id` detail page

**D. Tags**
- Tags belong to a user. Add and remove them while creating or editing an item.

**E. Organizing**
- Favorite items and collections; `/favorites` page with sorting
- Pin items so they show first
- Recent items on the dashboard

**F. Dashboard**
- Stats cards, pinned items, recent items, collections
- Sidebar with item types and their counts, favorite and recent collections

**G. Search**
- Command palette (Ctrl+K / Cmd+K) searching titles, content, tags, types and collection names

**H. Lists**
- Pagination on item lists and collection pages (21 per page)

**I. Files and images (experimental)**
- Upload with size and type checks (max 3 MB), image preview, file download; only the owner can download
- Stored in Postgres and deleted automatically 1 hour after upload, with a visible "Experimental" notice (see File Storage)

**J. Settings**
- Editor preferences (font size, tab size, word wrap, minimap, theme)
- Export all data as JSON; import from a JSON export with a preview step

**K. Homepage**
- Public marketing page (ported from the DevStash homepage) with INR pricing

**L. AI features (skeleton)**
- Buttons in the same places as DevStash: Suggest tags, Describe, Explain code, Optimize prompt
- Backend endpoints exist with auth, validation and rate limits, but no AI provider is connected
- Buttons show a "Coming soon" badge until a provider is switched on (see AI Skeleton)

**M. Pro plan and payments (skeleton, development only)**
- Free and Pro plans priced in INR, free-tier limits enforced
- Upgrade flow runs end to end with a mock payment provider (no account, no money)
- Razorpay test mode can replace the mock with test keys: no KYC, no bank account, no real money
- Live payments are out of scope (see Payments Skeleton)

### Stretch (after launch)

1. Connect a real AI provider to the AI skeleton
2. Razorpay live mode (needs KYC, a business decision and a hosting plan that allows commercial use)
3. Auto-renewing subscriptions
4. Custom item types
5. Permanent file storage in object storage (for example Cloudflare R2), replacing the experimental Postgres storage
6. Real email delivery through a free SMTP provider (Brevo, or Resend with a domain)

### Non-goals

- Teams, sharing, real-time collaboration
- Native mobile app
- Server-side rendering, beyond what the homepage needs
- GraphQL, microservices, Celery or other background workers, JWT auth, websockets
- Docker: not needed for development or hosting (see Development Environment)

---

## Architecture

The browser talks to **one origin**, so session cookies and CSRF work without CORS settings.

```mermaid
flowchart LR
    Browser["Browser"]

    subgraph Vercel["One Vercel project (Hobby plan)"]
        CDN["CDN<br/>React build + Django static files"]
        Api["Django function (zero-config)<br/>DRF, allauth headless, admin,<br/>React index.html for page routes"]
    end

    DB[("Neon Postgres<br/>production branch<br/>data + experimental files")]
    Mail["Console email<br/>(printed to logs)"]
    Pay["Payment provider<br/>mock or Razorpay test"]

    Browser --> CDN
    Browser --> Api
    Api --> DB
    Api --> Mail
    Api --> Pay
```

- **One Vercel project.** Vercel's zero-config Django support finds `manage.py`, runs Django as a Python function, runs `collectstatic` when `STATIC_ROOT` is set, and serves static files from its CDN.
- **React is built inside the Django build.** Vercel runs a build script from `pyproject.toml` (`[tool.vercel.scripts]`) after installing dependencies. That script builds the React app into a folder Django collects as static files. A catch-all Django view returns React's `index.html` for page routes.
- **Same origin by design:** pages, API, auth and admin share one domain. No rewrites, no CORS, no cross-site cookie settings.
- **Files** go through Django into Postgres. Vercel's 4.5 MB limit on request and response bodies is why each file is capped at 3 MB.
- **In development:** Vite on `localhost:5173` proxies the same paths to Django on `localhost:8000`.

Vercel documents the build script and `collectstatic`, but not building a React app inside a Django project, so the deploy research step tests this first. **Fallback:** two Vercel projects from the same repo: a Vite project for React whose `vercel.json` rewrites `/api`, `/_allauth`, `/admin` and `/static` to a Django project. That still looks like one domain to the browser, at the cost of more configuration.

---

## Hosting and Deployment

Free plans checked on 2026-12-28. Re-check before the first deploy; free plans change.

| Piece | Where | Free plan facts that matter |
| --- | --- | --- |
| React app | Same Vercel project, built during the Django build (works, step 11) | Served from the CDN as static files |
| Django API | Vercel Hobby, zero-config Django (since April 2026) | Python 3.12 default; 300 s max duration; 4.5 MB request and response body limit; 500 MB bundle limit; 4 active CPU-hours and 1,000,000 invocations a month |
| Database | Neon Free | Permanent free plan, no card; 1 GB storage and 100 CU-hours a month per project; scales to zero after 5 min idle; 10 branches per project |
| Files | Same Neon database (experimental) | Deleted 1 hour after upload; 3 MB per file and 200 MB in total, well inside the 1 GB free storage |
| Email | None: console backend, printed to the Vercel logs | Delivery is a stretch goal (Brevo 300/day, or Resend 100/day with a domain) |

### Deployment rules

- **Branches:** Neon `development` branch for local work, `production` branch for the live site. Never point local code at production.
- **Live URL:** `https://devstash-five-pearl.vercel.app` (first deployed in step 11). How it's built and deployed is in `docs/deploy-plan.md`.
- **Migrations:** Vercel does not document running Django migrations on deploy. Run `python manage.py migrate` by hand against the production branch's direct URL, before deploying code that needs the new schema (decided in step 10).
- **Region:** put the Vercel function region next to the Neon database region (the closest available to India), to avoid an extra round trip on every query.
- **Cold starts:** Neon scales to zero and Vercel functions start on demand, so the first request after a quiet period is slower. Acceptable for a portfolio.
- **Commercial use:** Vercel's Hobby plan is for personal, non-commercial projects. A portfolio with mock or test payments fits; real payments would need a plan review.
- **Fallback host:** if Vercel's Django support doesn't fit, run Django on Render's free web service (sleeps after 15 min idle) and keep Neon as the database. Never use Render's free Postgres: it is deleted 30 days after creation.

---

## Development Environment

**Docker is not needed.** Vercel doesn't use it, and Neon replaces a local Postgres.

- **Backend:** Python virtual environment, `python manage.py runserver`
- **Frontend:** `npm run dev` (Vite)
- **Database:** Neon `development` branch, URL in `.env`
- **Email:** console backend; verification and reset emails print in the `runserver` terminal
- **Tests:** pytest-django creates a test database on the Neon development branch; `pytest --reuse-db` keeps it between runs so tests start fast
- **Offline fallback:** install PostgreSQL natively and point `DATABASE_URL` at it

Docker can be added later as a learning goal (see the roadmap's ideas list), not as a requirement.

---

## Tech Stack

| Area             | Choice                                         | Why / notes                                                    |
| ---------------- | ---------------------------------------------- | -------------------------------------------------------------- |
| Backend language | Python 3.12                                    | Vercel's default Python version; type hints on all functions   |
| Web framework    | Django 5.2 LTS                                 | ORM, migrations, admin, auth built in; long-term support       |
| API              | Django REST Framework                          | Serializers, viewsets, permissions, pagination, throttling     |
| API docs         | drf-spectacular                                | OpenAPI schema and Swagger UI at `/api/docs/`                  |
| Auth             | django-allauth (headless mode)                 | Email + password, verification, reset, GitHub; session cookies |
| Database         | PostgreSQL on Neon                             | `development` and `production` branches                        |
| Settings         | django-environ                                 | All secrets and config from `.env` / Vercel env vars           |
| File storage     | Postgres `BinaryField` (experimental)          | Behind a `FileStorage` interface so object storage can replace it |
| Email            | Django console email backend                   | Printed to the log, not delivered; free, no account            |
| Hosting          | Vercel Hobby, one project                      | Fallbacks: two Vercel projects, or Render for the API          |
| AI               | Skeleton: provider interface, no provider yet  | Switch on later with one class and env vars                    |
| Payments         | Skeleton: mock provider + Razorpay test mode   | `razorpay` Python SDK; INR; no live keys                       |
| Backend tests    | pytest + pytest-django                         | Every endpoint, including ownership checks                     |
| Lint / format    | Ruff (Python), ESLint (TypeScript)             | One tool per language                                          |
| Frontend         | React 19 + TypeScript (strict) + Vite          | Single-page app                                                |
| Routing          | React Router                                   |                                                                |
| Server state     | TanStack Query                                 | Fetching, caching, refetch after changes                       |
| UI               | Tailwind CSS v4 + shadcn/ui, lucide-react, sonner | Ported from DevStash                                        |
| Editors          | @monaco-editor/react, react-markdown + remark-gfm | Ported from DevStash                                        |
| Command palette  | cmdk                                           | Ported from DevStash                                           |
| Frontend tests   | Vitest + React Testing Library                 | Hooks, utilities, key components                               |
| E2E tests        | Playwright                                     | Sign-up and item CRUD flows                                    |

Check current versions and setup steps with Context7 before installing. Do not rely on memory for allauth headless, DRF, TanStack Query, Vercel or Razorpay APIs.

---

## Data Model

Django apps: `accounts` (users, profile, preferences), `stash` (items, types, tags, collections), `ai` (AI skeleton) and `billing` (plans and payments).

> Do not name an app `collections`: it would shadow Python's standard-library `collections` module.

### Entity relationships

```mermaid
erDiagram
    USER ||--o{ ITEM : owns
    USER ||--o{ COLLECTION : owns
    USER ||--o{ TAG : owns
    USER ||--o{ PAYMENT : makes
    USER |o--o{ ITEMTYPE : "owns (custom types, stretch)"
    ITEMTYPE ||--o{ ITEM : types
    ITEM }o--o{ TAG : tagged_with
    ITEM ||--o| STOREDFILE : "has (experimental)"
    ITEM ||--o{ ITEMCOLLECTION : in
    COLLECTION ||--o{ ITEMCOLLECTION : contains
    COLLECTION }o--o| ITEMTYPE : default_type
```

### Models (sketch, not final code)

```python
# accounts/models.py
class User(AbstractUser):               # created BEFORE the first migration
    username = None
    email = models.EmailField(unique=True)
    pro_until = models.DateTimeField(null=True, blank=True)   # Pro while this is in the future
    editor_preferences = models.JSONField(default=dict, blank=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []
    objects = UserManager()             # custom manager: create_user / create_superuser by email

    @property
    def is_pro(self) -> bool: ...       # pro_until is set and in the future


# stash/models.py
class ItemType(models.Model):
    name = models.CharField(max_length=50)
    icon = models.CharField(max_length=50)
    color = models.CharField(max_length=7)
    is_system = models.BooleanField(default=False)
    user = models.ForeignKey(User, null=True, blank=True, on_delete=models.CASCADE)  # null = system type
    # constraints:
    #   UniqueConstraint(fields=["user", "name"])
    #   UniqueConstraint(fields=["name"], condition=Q(user__isnull=True))  # NULLs are never equal in Postgres


class Tag(models.Model):
    name = models.CharField(max_length=50)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    # UniqueConstraint(fields=["user", "name"])


class Collection(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    is_favorite = models.BooleanField(default=False)
    default_type = models.ForeignKey(ItemType, null=True, blank=True, on_delete=models.SET_NULL)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    # indexes: (user, is_favorite), (user, -updated_at)


class Item(models.Model):
    class ContentType(models.TextChoices):
        TEXT = "TEXT"
        FILE = "FILE"
        URL = "URL"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200)
    content_type = models.CharField(max_length=4, choices=ContentType.choices)
    content = models.TextField(blank=True)                    # TEXT types
    expires_at = models.DateTimeField(null=True, blank=True, db_index=True)  # FILE types: upload time + 1 hour
    file_name = models.CharField(max_length=255, blank=True)
    file_size = models.PositiveIntegerField(null=True, blank=True)
    url = models.URLField(blank=True)                         # URL type, http/https only
    description = models.TextField(blank=True)
    language = models.CharField(max_length=30, blank=True)
    is_favorite = models.BooleanField(default=False)
    is_pinned = models.BooleanField(default=False)
    item_type = models.ForeignKey(ItemType, on_delete=models.PROTECT)
    tags = models.ManyToManyField(Tag, blank=True)
    collections = models.ManyToManyField(Collection, through="ItemCollection", blank=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    # indexes: (user, is_pinned), (user, is_favorite), (user, -updated_at), (item_type)


class ItemCollection(models.Model):
    item = models.ForeignKey(Item, on_delete=models.CASCADE)
    collection = models.ForeignKey(Collection, on_delete=models.CASCADE)
    added_at = models.DateTimeField(auto_now_add=True)
    # UniqueConstraint(fields=["item", "collection"])


class StoredFile(models.Model):           # experimental: file bytes live in Postgres
    item = models.OneToOneField(Item, on_delete=models.CASCADE, related_name="stored_file")
    data = models.BinaryField()
    content_type = models.CharField(max_length=100)   # detected on the server, never trusted from the browser
    size = models.PositiveIntegerField()


# billing/models.py
class Payment(models.Model):
    class Status(models.TextChoices):
        CREATED = "created"
        PAID = "paid"
        FAILED = "failed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    provider = models.CharField(max_length=20)                        # "mock" | "razorpay"
    provider_order_id = models.CharField(max_length=100, unique=True)
    provider_payment_id = models.CharField(max_length=100, blank=True)
    amount_paise = models.PositiveIntegerField()                      # ₹1,000 = 100000 paise
    currency = models.CharField(max_length=3, default="INR")
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.CREATED)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
```

### Changes from the original DevStash schema

| Change | Why |
| --- | --- |
| Tags belong to a user, unique per user | The original's globally unique tag names shared tags across all users |
| NextAuth tables (Account, Session, VerificationToken) removed | allauth brings its own tables for email addresses, social accounts and sessions |
| Email verification state lives in allauth's `EmailAddress` | No `emailVerified` column on User |
| File bytes stored in Postgres in a separate `StoredFile` table, deleted after 1 hour | Experimental and needs no extra service; a separate table keeps item lists from loading file bytes |
| Conditional unique constraint for system item types | A plain `(name, user)` constraint allows duplicate rows when `user` is NULL |
| UUID primary keys for items, collections and payments | IDs in URLs can't be guessed or counted |
| Stripe fields replaced by `pro_until` + a `Payment` table | Provider-neutral; works for the mock and Razorpay |

### Seed data

- **System item types:** created by a data migration (`RunPython`), so every database gets them on `migrate`.
- **Demo data:** `python manage.py seed_demo` creates a demo user, 5 collections, 18 items and 17 tags (DevStash's items; its seed says 17 but creates 18).

---

## API Design

All endpoints live under `/api/` and require a signed-in user unless marked public.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health/` | Health check (public) |
| GET | `/api/dashboard/` | Stats, pinned items, recent items, collections in one call |
| GET | `/api/item-types/` | System types with the user's item counts |
| GET | `/api/collections/sidebar/` | Favourite and recent collections for the sidebar (5 and 3) |
| GET, POST | `/api/items/?type=snippet&page=2` | List by type (pinned first, newest first), create |
| GET, PATCH, DELETE | `/api/items/{id}/` | Detail, update, delete |
| POST | `/api/items/{id}/toggle-favorite/` | Favorite or unfavorite |
| POST | `/api/items/{id}/toggle-pin/` | Pin or unpin |
| POST | `/api/uploads/` | Multipart upload: check size and type, store the file, create the item with a 1-hour expiry |
| GET | `/api/items/{id}/download/` | Owner check, then return the file with safe headers (see File Storage) |
| GET, POST | `/api/collections/` | List, create |
| GET, PATCH, DELETE | `/api/collections/{id}/` | Detail, update, delete (items are kept) |
| GET | `/api/collections/{id}/items/` | Items in a collection |
| POST | `/api/collections/{id}/toggle-favorite/` | Favorite or unfavorite |
| GET | `/api/tags/` | The user's tags |
| GET | `/api/favorites/` | Favorite items and collections |
| GET | `/api/search/?q=` | Search items and collections |
| GET, PATCH | `/api/me/` | Plan and usage (step 34); feature flags, profile and editor preferences come with the features that need them |
| GET | `/api/export/` | JSON export |
| POST | `/api/import/preview/`, `/api/import/` | Import preview, then import in one transaction |
| POST | `/api/ai/suggest-tags/`, `/api/ai/describe/`, `/api/ai/explain/`, `/api/ai/optimize-prompt/` | AI skeleton |
| GET | `/api/billing/plans/` | Plans and prices in INR (public) |
| POST | `/api/billing/orders/` | Create an order for the Pro plan |
| POST | `/api/billing/mock/pay/` | Simulate the bank; 404 unless the provider is `mock` |
| POST | `/api/billing/verify/` | Verify the payment signature, then grant Pro |
| POST | `/api/billing/webhooks/razorpay/` | Razorpay test-mode webhook (public, signature-checked) |
| — | `/_allauth/browser/v1/...` | Auth: signup, login, logout, session, verify email, reset password, GitHub |
| GET | `/api/docs/` | Swagger UI (drf-spectacular) |

### API rules

- **Ownership:** every queryset starts from `request.user`. Another user's object returns 404, never its data. Each endpoint has a test where user B tries to read, edit and delete user A's object.
- **Permissions:** `IsAuthenticated` is the default for all views. Public endpoints opt out explicitly.
- **Validation:** in serializers. URLs must be http or https. Uploads have size and type limits; the type is checked from the file's content, not only its name.
- **Pagination:** `PageNumberPagination`, page size 21.
- **Rate limits:** allauth's built-in limits for login, signup and password reset. DRF scoped throttles for uploads (10 per hour per user), AI endpoints (20 per hour) and billing orders.
- **Errors:** DRF's standard format (`{"field": ["message"]}`). Business errors add a stable `code`: `pro_required`, `limit_reached` or `ai_not_available` (full table in the coding standards). The frontend shows field errors under fields and other errors as toasts.
- **N+1 queries:** list endpoints use `select_related` and `prefetch_related`, plus annotated counts.

---

## AI Skeleton

The AI features look and behave like DevStash's, except that no AI provider is connected yet.

| Button | Where | Endpoint |
| --- | --- | --- |
| Suggest tags | New Item dialog, drawer edit mode | `/api/ai/suggest-tags/` |
| Describe | Next to the Description field | `/api/ai/describe/` |
| Explain | Code editor header (snippets, commands) | `/api/ai/explain/` |
| Optimize | Markdown editor header (prompts) | `/api/ai/optimize-prompt/` |

- **Backend:** an `AIProvider` interface with four methods (`suggest_tags`, `describe`, `explain`, `optimize_prompt`). The endpoints do everything except call a model: auth, Pro check, input validation, content cut to 2,000 characters, and rate limiting.
- **Default `AI_PROVIDER=none`:** endpoints return `503` with `{"code": "ai_not_available", "detail": "AI features are coming soon."}`.
- **Frontend:** `/api/me/` returns `features.ai`. While it is `false`, the buttons are visible but disabled, with a "Coming soon" badge and tooltip.
- **Switching on later:** write one provider class, set `AI_PROVIDER` and its API key. No frontend changes.
- **Tests:** a fake provider in tests checks that responses are parsed and returned correctly.

---

## File Storage (Experimental)

Files and images are stored in Postgres and deleted automatically 1 hour after upload. DevStash is a learning project; permanent storage is a stretch goal.

### Limits

| Limit | Value | Why |
| --- | --- | --- |
| Max file size | 3 MB | Vercel functions accept at most 4.5 MB per request and per response |
| Lifetime | 1 hour after upload | Keeps the 1 GB Neon free storage nearly empty |
| Total stored | 200 MB across all users | New uploads are refused above this, as a safety net |
| Upload rate | 10 per hour per user | Same as DevStash |
| Images | PNG, JPEG, GIF, WebP | No SVG: it can carry scripts |
| Files | PDF and UTF-8 text: `.txt .md .markdown .json .yaml .yml .csv` | Confirmed in `docs/file-storage-plan.md` |

### How expiry works

- On upload, the item gets `expires_at` = upload time + 1 hour.
- Every query hides items whose `expires_at` has passed, so a file disappears on time even before its row is deleted.
- Expired items and their stored files are deleted at the start of each upload and by `python manage.py purge_expired_files`. There is no scheduled job: Vercel Cron runs at most once a day on Hobby, and the query already hides expired items on time (`docs/file-storage-plan.md`).
- No background workers are used, in line with the non-goals.

### What the user sees

- An "Experimental" notice in the upload dialog and on the Files and Images pages: "Files and images are deleted 1 hour after upload. DevStash is a learning project."
- A "Deletes in 42 min" badge on each file and image item.
- File and image items are left out of the JSON export.

### Serving files safely

Files are served from the app's own domain, so a malicious upload must never be able to run code there.

- The type is detected on the server from the file's content and checked against the allow-list.
- Non-image files, text included, are always downloaded (`Content-Disposition: attachment`), never displayed.
- Images are displayed inline only for the allowed types above.
- Every file response sets `X-Content-Type-Options: nosniff`.
- Only the owner can fetch a file; anyone else gets 404.

### Switching to permanent storage later

Storage sits behind a `FileStorage` interface (`save`, `open`, `delete`). Object storage such as Cloudflare R2 can replace `PostgresFileStorage` later, with presigned URLs to lift the 3 MB cap.

---

## Email (Console Only)

No email is delivered. Django's console email backend prints every email (verification links, password reset links) to the server log. It is free and needs no account.

- **Development:** emails appear in the `runserver` terminal. Copy the link from there to verify an account or reset a password.
- **Production:** emails appear in the Vercel function logs, which only the developer can read. To keep the live demo usable:
  - Email verification is a setting (`EMAIL_VERIFICATION_REQUIRED`): required in development, so the flow is built and tested; optional in production, so people can sign in without the email.
  - The sign-in, register and forgot-password pages show a notice: "Emails aren't delivered in this demo. Use Sign in with GitHub."
- **Switching on later:** point `EMAIL_BACKEND` at a free SMTP provider and require verification in production. Settings only, no code changes.

---

## Payments Skeleton (Development Only)

The upgrade flow works end to end, but no real money can move.

### Plans

| Feature | Free | Pro: ₹1,000 / year |
| --- | :---: | :---: |
| Items | 50 | Unlimited |
| Collections | 3 | Unlimited |
| Snippets, prompts, commands, notes, links | ✅ | ✅ |
| Files and images (experimental, deleted after 1 hour; not counted as items) | ✅ | ✅ |
| AI features (coming soon) | ❌ | ✅ |
| JSON export and import | ✅ | ✅ |

- Pro is a one-time payment of ₹1,000 for 12 months (`pro_until` = now + 365 days, or 365 days after the current `pro_until` if that is later). No auto-renew.
- The price lives in one place on the server: `PRO_PRICE_PAISE = 100000`. The browser never sends an amount.
- The free-tier limits are settings (`FREE_ITEM_LIMIT`, `FREE_COLLECTION_LIMIT`), so they can be loosened during development.
- Limits apply to creating only. When Pro ends, nothing is deleted and everything can still be edited.
- Files and images were planned as Pro-only; since 2027-01-02 they are open to everyone, so that people trying the app can see them (`context/features/plans-limits-spec.md`).

### Providers

| `PAYMENT_PROVIDER` | Needs | What happens |
| --- | --- | --- |
| `mock` (default) | Nothing | A mock checkout dialog with "Simulate success" and "Simulate failure". The mock signs results with a local dev secret using the same HMAC-SHA256 scheme as Razorpay, so the verify code is the same for both. |
| `razorpay` | Razorpay **test** keys (`rzp_test_...`) | Orders API creates the order in paise, Razorpay Checkout opens in the browser, the server verifies the signature with the SDK helper, a webhook confirms the payment. Test mode works before KYC and moves no money. |

### Flow

1. User clicks "Upgrade to Pro, ₹1,000/year" on the upgrade or settings page.
2. `POST /api/billing/orders/` creates a `Payment` (status `created`) and a provider order. It returns the order id, amount, currency and, for Razorpay, the public key id.
3. The browser shows the mock dialog or Razorpay Checkout.
4. On success, the browser posts the order id, payment id and signature to `POST /api/billing/verify/`.
5. The server verifies the signature and checks that the order belongs to this user and is still `created`. With Razorpay it also asks whether the money was taken (captured); if it is only reserved so far, the answer is 409 `payment_pending` and the browser can check again. Then it marks the order `paid` and sets `pro_until`.
6. Razorpay only: the webhook checks the `X-Razorpay-Signature` header with the webhook secret and updates the same payment. It is safe to receive twice.

### Safety rules

- The app refuses to start with a key that begins with `rzp_live_`, or an unknown `PAYMENT_PROVIDER`. Live mode is a stretch goal.
- Never grant Pro from the browser callback alone. Only server-side signature verification grants it.
- Amounts are integers in paise, never floats.
- Keys and secrets live only in environment variables. The key secret is never sent to the browser.
- Webhooks need a public URL. Test them on the deployed preview, or through a tunnel locally.

---

## Frontend

### Routes

| Route | Page | Access |
| --- | --- | --- |
| `/` | Homepage with INR pricing | Public |
| `/sign-in`, `/register` | Auth forms (+ GitHub button) | Public |
| `/verify-email/:key` | Email verification result | Public |
| `/forgot-password`, `/reset-password/:key` | Password reset | Public |
| `/dashboard` | Dashboard | Signed in |
| `/items/:type` | Items of one type | Signed in |
| `/collections`, `/collections/:id` | Collections | Signed in |
| `/favorites` | Favorites | Signed in |
| `/profile`, `/settings` | Profile and settings | Signed in |
| `/upgrade` | Plans and checkout | Signed in |

### Rules

- **Route guards are for user experience only.** A `RequireAuth` wrapper redirects signed-out users. Real protection is on the API.
- **One API client:** a `fetch` wrapper that sends cookies (`credentials: "include"`), reads the `csrftoken` cookie and sets the `X-CSRFToken` header on unsafe methods.
- **Data:** one TanStack Query hook per resource (`useItems`, `useItem`, `useCreateItem`, ...). After a change, invalidate the related queries. No manual refetching.
- **Types:** TypeScript interfaces for every API response, kept in `src/types/`.
- **Money:** format prices with `Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })`.

### What to port from DevStash

| Port as is | Rewire before use |
| --- | --- |
| `components/ui/` (shadcn), editors, display components, homepage sections | Anything importing `next/link`, `next/image`, `next/navigation`, NextAuth, server actions or Prisma helpers (47 of 90 components) |

Rewiring means: `next/link` → React Router `Link`, server actions → TanStack Query mutations, NextAuth session → allauth session hook, `router.refresh()` → query invalidation, Stripe UI → billing skeleton UI.

---

## UI/UX Guidelines

Same design as DevStash.

- Dark mode by default, light mode optional
- Modern and minimal, developer-focused: think Notion, Linear, Raycast
- Syntax highlighting for all code
- Toasts for create, update and delete
- Skeleton placeholders while loading
- Item details open in a right-side drawer

Screenshots (copied from the original project):

- @context/screenshots/dashboard-ui-main.png
- @context/screenshots/dashboard-ui-drawer.png

### Layout

```
┌─────────────────────────────────────────────────────────────┐
│  DevStash                                    🔍  ⚙️  👤     │
├──────────────┬──────────────────────────────────────────────┤
│  TYPES       │  Stats cards                                 │
│  Snippets    │  Collections                                 │
│  Prompts     │  ┌────────┐ ┌────────┐ ┌────────┐            │
│  Commands    │  │ React  │ │ Python │ │Context │            │
│  Notes       │  └────────┘ └────────┘ └────────┘            │
│  Files       │  Pinned items                                │
│  Images      │  Recent items                                │
│  Links       │                                              │
│  ─────────   │                                              │
│  COLLECTIONS │                                              │
└──────────────┴──────────────────────────────────────────────┘
```

| Viewport | Sidebar | Layout |
| --- | --- | --- |
| Desktop (≥1024px) | Visible, collapsible | Sidebar + main content, 3-column grids |
| Tablet (768–1023px) | Drawer, hidden by default | Full-width main, 2-column grids |
| Mobile (<768px) | Drawer, hidden by default | Single column, compact top bar |

---

## Project Structure

```
devstash-django/
├── CLAUDE.md
├── .env.example
├── context/                    # spec, roadmap, standards, feature specs
├── backend/                    # Django; Vercel finds manage.py here
│   ├── manage.py
│   ├── pyproject.toml          # dependencies + Vercel build script (also builds frontend/)
│   ├── .python-version         # 3.12
│   ├── config/                 # settings, urls, wsgi
│   ├── accounts/               # custom User, profile, preferences
│   ├── stash/                  # items, types, tags, collections, search, uploads, import/export
│   ├── ai/                     # AIProvider interface, "none" provider, endpoints
│   ├── billing/                # plans, Payment, mock + Razorpay providers, webhook
│   └── conftest.py
└── frontend/                   # built into Django's static files on deploy
    ├── package.json
    ├── vite.config.ts          # dev proxy to Django, build output folder
    └── src/
        ├── api/                # fetch wrapper, CSRF handling
        ├── hooks/              # TanStack Query hooks per resource
        ├── components/         # ui/, items/, collections/, layout/, search/, homepage/, billing/
        ├── pages/
        ├── types/
        └── main.tsx            # router setup
```

---

## Critical Development Rules

- **Custom User model first.** It must exist before the first `migrate`; changing it later is painful.
- **Migrations:** always `makemigrations` then `migrate`. Commit migration files. Never edit a migration that has been applied in production. Apply them to the production branch before deploying code that needs them.
- **Never** run a query in a view without scoping it to `request.user`.
- **Settings:** secrets only from `.env` and Vercel environment variables. `DEBUG=False` in production. Run `python manage.py check --deploy` before each production release.
- **Database branches:** local code uses the Neon `development` branch only.
- **Payments:** test or mock mode only. Never add live Razorpay keys to this project.
- **Uploaded files:** never served inline except the allowed image types; always `nosniff`; owner only.
- **Tailwind v4:** no `tailwind.config.js`; theme lives in CSS with `@theme`.
- **Docs:** use Context7 for current Django, DRF, allauth, TanStack Query, Vite, Vercel and Razorpay docs.

---

## Open Questions

- None open. (Answered in step 11: the Django build on Vercel also builds the React app, so one project is enough.)

---

## Sources (checked 2026-12-28)

- [Vercel: zero-configuration Django support](https://vercel.com/changelog/zero-configuration-django-support)
- [Vercel: Python runtime](https://vercel.com/docs/functions/runtimes/python)
- [Vercel: deploy a Django app](https://vercel.com/docs/frameworks/full-stack/django)
- [Vercel: function limitations](https://vercel.com/docs/functions/limitations)
- [Vercel: Hobby plan](https://vercel.com/docs/plans/hobby)
- [Neon pricing](https://neon.com/pricing)
- [Render free tier limits (community summary)](https://socketjournal.com/render-free-tier-deploy/)
- [Resend: account quotas and limits](https://resend.com/docs/knowledge-base/account-quotas-and-limits)
- [Resend: test domain only sends to your own address](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain)
- [Brevo: free SMTP server](https://www.brevo.com/free-smtp-server/)
- [Razorpay quickstart (test mode)](https://razorpay.com/docs/payments/quickstart/)
- [Razorpay Python integration steps](https://razorpay.com/docs/payments/server-integration/python/integration-steps/)

## Reference Links

- [Django](https://docs.djangoproject.com/)
- [Django REST Framework](https://www.django-rest-framework.org/)
- [django-allauth headless](https://docs.allauth.org/en/latest/headless/index.html)
- [drf-spectacular](https://drf-spectacular.readthedocs.io/)
- [TanStack Query](https://tanstack.com/query/latest)
- [React Router](https://reactrouter.com/)
- [Vite](https://vite.dev/)
- [Tailwind CSS v4](https://tailwindcss.com/docs)
- [shadcn/ui](https://ui.shadcn.com)

---

_Draft 2: 2026-12-28. Status: waiting for my review and approval._
