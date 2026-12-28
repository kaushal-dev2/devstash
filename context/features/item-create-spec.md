# Item create

Roadmap step 20. Track: fast (from the roadmap).

## Why

So far users can only read items that a seed script made. This step adds `POST /api/items/` and a New Item dialog, so a user can save their own snippets, prompts, commands, notes and links. It also settles two points from the step 7 review: the type and tags must belong to the user, and tag names get one fixed form.

## Spec sections to read

- `project-overview.md`:
  - Scope (B. Items and item types, C. Tags)
  - API Design (the `/api/items/` row) and API rules (ownership, validation)
  - Frontend (Rules) and UI/UX Guidelines (toasts)
- `coding-standards.md`: Django (services, `transaction.atomic`), DRF (separate write serializer), React data fetching (invalidation, toasts), Testing

## Requirements

### Backend (`backend/stash/`)

- **`POST /api/items/`**, signed in only, through `ItemViewSet` with `create` added. It answers **201** with the new item in the drawer's shape (`ItemDetailSerializer`).
- **Input (`ItemWriteSerializer`):**

  | Field | Rule |
  | --- | --- |
  | `type` | Required. A type's name the user can see (system or their own, as the list's `type`). `file` and `image` are refused with 400 until uploads exist (30). |
  | `title` | Required, trimmed, at most 200 characters |
  | `description` | Optional, trimmed |
  | `content` | Optional. Used by snippet, prompt, command and note. |
  | `url` | Required for link, http or https only (the model's validator). Ignored for other types. |
  | `language` | Optional, at most 30 characters. Kept for snippet and command only. |
  | `tags` | Optional list of names (decision 2) |

- **The server decides `content_type`** from the type: TEXT for snippet, prompt, command and note; URL for link. Fields a type doesn't use are saved empty, so a note never keeps a stray URL.
- **Tags always belong to the signed-in user:**
  - Names come in as plain text, never as ids, so a user can't attach someone else's tag.
  - An existing tag with that name is reused; a new name creates the tag.
  - Each name is trimmed and lowercased; duplicates and empty names are dropped.
  - Rules: at most 20 tags, each up to 50 characters.
- **One transaction:** `services.create_item(user, data)` creates the item and its tags inside `transaction.atomic()`. The view stays thin.
- **No collections** in this step. The collection picker is part of 23.

### Frontend (`frontend/src/`)

- **The New Item dialog,** adapted from DevStash's `new-item-dialog.tsx` (MIT). It's a shadcn `Dialog`.
  - **Type:** a select listing snippet, prompt, command, note and link, each with its icon. File and image are hidden until step 31.
  - **Fields:** Title (required), Description, then the type's own fields:
    - Content (a textarea) for text types
    - Language for snippet and command
    - URL for link
    - Tags (comma-separated)
  - **Defaults:** opens on the current page's type when on `/items/:type`, otherwise on Snippet.
  - **Errors:** field errors from the server appear under their fields. Other errors appear as one message in the dialog, as in the auth forms.
  - **While saving:** the Create button is disabled and reads "Creating…".
- **Opening it:**
  - the top bar's **New Item** button and the mobile "+" menu's New Item entry, which are display-only today
  - a **New \<Type\>** button in the items page header (from step 18's spec)
- **After a create:**
  - a success toast, "Item created"
  - the dialog closes and resets
  - the queries for item lists, the dashboard and the sidebar's type counts are invalidated, so the new item shows everywhere without a reload
- **Data:** `useCreateItem()` in `hooks/useItems.ts` (a TanStack mutation). The request type `ItemCreateInput` goes in `types/item.ts`.
- **Toasts:** the `sonner` package (decision 6), with one `<Toaster />` mounted at the app root in dark theme.

## Out of scope

- Collections on items (23), editing and deleting (21), the code and markdown editors (22)
- File and image uploads (30, 31), AI tag suggestions (S2)
- The free-tier limit of 50 items (34)
- New Collection (23). Its button stays display-only.

## Acceptance criteria

- [ ] From the top bar or an items page, a user creates a snippet with tags; it shows at once on the dashboard, on `/items/snippets`, and in the sidebar count, and opens in the drawer.
- [ ] A link needs an http or https URL; a missing title or a bad URL shows the error under the field.
- [ ] Tags "React, react , HOOKS" save as `react` and `hooks`; an existing `react` tag is reused.
- [ ] pytest:
  - the owner creates each text type and a link, and gets 201 in the detail shape
  - signed out gives 403
  - missing title and bad URL give 400 with field errors
  - an unknown type, a file or image type, and another user's custom type give 400
  - tag rules: lowercase, dedupe, reuse, never another user's tag, the 20-tag limit
  - unused fields are saved empty
  - a failed save leaves no tags behind
- [ ] Vitest:
  - `useCreateItem` (body, invalidation)
  - the dialog: fields per type, default type, field errors, a general error, success closes it and toasts
  - the buttons open it

## Slices

1. **Backend:** the write serializer, `create_item` service, create action and tests.
2. **React:** sonner, the dialog, the hook, the open buttons, tests; then one browser check of the whole feature.

### Slice 1 plan: backend

| File | Change |
| --- | --- |
| `stash/serializers.py` | `ItemWriteSerializer`.<ul><li>**`type`:** checked like the list's, plus a refusal for `file` and `image`.</li><li>**`tags`:** a `ListField` of `CharField(max_length=50)`, max 20, normalised in `validate_tags`.</li><li>**`validate`:** requires `url` for link and clears the fields the type doesn't use.</li></ul> |
| `stash/services.py` | `create_item(user, data) -> Item`: inside `transaction.atomic()`, it creates the item with `content_type` from the type, then `get_or_create`s each tag for the user and attaches them. The returned item comes from `items_for_detail`, so the response needs no extra queries. |
| `stash/views.py` | `ItemViewSet` adds `CreateModelMixin`.<ul><li>`get_serializer_class` returns the write serializer for `create`.</li><li>`create` validates, calls the service, and answers 201 with `ItemDetailSerializer`.</li><li>`@extend_schema` with the request and response serializers.</li></ul> |
| `stash/tests/test_items_api.py` | A `TestCreate` class for the cases in the acceptance criteria. "A failed save leaves no tags behind" patches the item save to raise, then checks no tags were created. |

**Risk:** `get_or_create` on tags can race when two requests create the same new tag at once. The unique constraint makes the loser fail; inside the transaction, that is a clean 500 and nothing half-saved. It is rare for one user, so this step doesn't add a retry.

### Slice 2 plan: React, then the check

| File | Change |
| --- | --- |
| `package.json` | `npm install sonner` (approved with this spec) |
| `components/ui/dialog.tsx`, `textarea.tsx`, `select.tsx` (new) | shadcn component files from the project's shadcn CLI. No new packages, since `radix-ui` is already installed. |
| `main.tsx` | `<Toaster theme="dark" position="bottom-right" />` from sonner. It doesn't use shadcn's `sonner.tsx`, which needs `next-themes`. |
| `types/item.ts` | `ItemCreateInput { type; title; description; content; url; language; tags: string[] }` |
| `hooks/useItems.ts` | `useCreateItem()`: POST `/api/items/`. On success it invalidates `['items']`, `queryKeys.dashboard` and `queryKeys.itemTypes`. |
| `lib/itemTypes.ts` | `CREATABLE_TYPES` (snippet, prompt, command, note, link), plus which fields each uses |
| `lib/tags.ts` (new) | `parseTags("React, hooks")` → `["React", "hooks"]` (trim, drop empty); the server lowercases |
| `components/items/NewItemDialog.tsx` (new) | Adapted from DevStash (MIT): controlled form, fields per type, server field errors through `toFormErrors`, a general error, "Creating…", success toast, reset on close |
| `components/items/NewItemDialogProvider.tsx` (new) + `hooks/useNewItemDialog.ts` (new) | `openNewItem(type?)` from anywhere in the layout, the same pattern as the drawer |
| `components/layout/CreateActions.tsx` | New Item button and menu entry call `openNewItem()` with the current page's type |
| `components/items/ItemsPageHeader.tsx` | A "New \<Type\>" button |
| `components/layout/DashboardLayout.tsx` | Wrap in `NewItemDialogProvider` |
| Tests | **`useCreateItem`:** the body and the three invalidations.<br>**`parseTags`.**<br>**`NewItemDialog`:** default type; content and language for a snippet; URL only for a link; title and URL field errors; a general error; success calls the API, toasts and closes.<br>**`CreateActions` / `ItemsPageHeader`:** the buttons open the dialog with the right type.<br>**The layout:** create, then the dashboard refetches. |

**Browser check:** Vite and Django, as a throwaway user.
- create a snippet with mixed-case tags from the top bar, then a link from `/items/links`
- a missing title, and a `ftp://` URL
- the item shows on the dashboard, the type page and the sidebar count, and opens in the drawer
- the mobile "+" menu

I delete the throwaway user afterwards.

**Risk:** a select inside a dialog inside the layout can fight over focus. The Radix parts are built to nest, and the browser check covers it.

## Depends on

- 19 (done)

## References

- DevStash: `src/components/items/new-item-dialog.tsx`, `src/actions/items.ts` (`createItem`) (MIT)
- `backend/stash/models.py`: `Item`, `Tag`, `http_url_validator`

## Decisions (approved 2026-12-29, sonner included)

1. **The type is sent by name** (`"snippet"`), checked like the list's `type`. File and image are refused until uploads (30).
2. **Tag names are trimmed and lowercased on save,** duplicates dropped, at most 20 tags of up to 50 characters. This settles the step 7 question: "React" and "react" are one tag.
3. **Tags come in as names, never ids,** and are always created or reused under the signed-in user. That is how "tags belong to the user" is enforced.
4. **The server picks `content_type` from the type** and saves unused fields empty.
5. **201 answers with the full item (the drawer's shape),** so the browser could show it straight away.
6. **Add the `sonner` npm package** for toasts, as `coding-standards.md` already names it. Plus three shadcn component files (dialog, textarea, select), which add no packages.
7. **The dialog closes after creating** (with a toast) rather than opening the new item in the drawer. DevStash does the same.
8. **No content length cap in this step.** Vercel's request size limit (4.5 MB) bounds it for now; step 39's audit can set one.

## Findings while building

- **Nested tag errors:** a `ListField` child `max_length` reports `{"tags": {"0": [...]}}`, which the browser's error parser ignores. The length check moved into `validate_tags`, so the error is one flat message; a test asserts every field error is flat.
- **Waiting for refetches:** returning the invalidation promises from `onSuccess` kept the dialog on "Creating…" for about 3 seconds while the dashboard reloaded. The refetches now run in the background and the dialog closes as soon as the save succeeds.
- **Rollback test:** the first version created a tag outside the request and "found" a leak; the mock now creates the first tag inside the request.
- **Bundle size:** the build now warns that the JS bundle is over 500 kB (628 kB, 195 kB gzipped) after adding the dialog, select and sonner. Not an error; route-level code splitting can come later (a candidate for step 39 or its own fix).
- **Spec deviation:** the planned layout test ("create, then the dashboard refetches") is covered by the `useCreateItem` test, which checks the three invalidations.
- **Browser check** used a throwaway user (with an existing `react` tag, which was reused) on the development branch, deleted afterwards.

