# Items list by type

Roadmap step 18. Track: fast (from the roadmap).

## Why

The sidebar already links to `/items/snippets`, `/items/prompts` and so on, but each one opens "not built yet". This step makes them real: a user sees all their items of one type, pinned first, a page at a time. It's the first page the later item steps (drawer, create, edit) build on.

## Spec sections to read

- `project-overview.md`:
  - Scope (B. Items and item types)
  - API Design (the `/api/items/` row) and API rules (ownership, pagination 21, N+1)
  - Frontend (Routes, Rules)
  - UI/UX Guidelines (Layout)
- `coding-standards.md`: Queries, DRF, Testing (the 4 tests every endpoint has)

## Requirements

### Backend (`backend/stash/`)

- **`GET /api/items/?type=snippet&page=2`**, signed in only.
  - **`type` is required.** It is a type's name as stored (`snippet`, `prompt`, `command`, `note`, `file`, `image`, `link`). It matches system types and, later, the user's own types (S5), never another user's type. Missing or unknown gives 400: `{"type": ["…"]}`.
  - **Only the user's items.** The queryset starts from `request.user`.
  - **Order:** pinned first, then most recently updated, then most recently created, then `id`, so pages never repeat or skip an item.
  - **Pages of 21** (the existing `PAGE_SIZE`). A page past the last one gives DRF's 404.
  - **Each item** uses the dashboard's `ItemSummarySerializer`, so the same card shows it.
  - **A fixed number of queries,** whatever the page size: `select_related("item_type")` and `prefetch_related("tags")`.
- **The page shape:** `{count, total_pages, next, previous, results}`. `total_pages` comes from a small `PageNumberPagination` subclass, so React doesn't need to know the page size (decision 2). Swagger shows the real shape.
- **Built as a viewset with only `list`,** registered on a router at `items/`. Steps 19–21 add retrieve, create, update and delete to the same viewset.

### Frontend (`frontend/src/`)

- **`/items/:type`** (inside `RequireAuth` and the dashboard layout) replaces the "not built yet" page.
  - **The route word is the type's name plus `s`** (`snippets` → `snippet`), the same rule the sidebar's links already use. It's resolved against `useItemTypes()`. A word that matches no type shows the "Page not found" page.
  - **Header:** the type's icon in its colour, "Snippets", and "N items" (or "1 item") from `count`.
  - **Grid:** the dashboard's `ItemCard`, 1 column on mobile, 2 from `md`, 3 from `lg`.
  - **Empty:** "No snippets yet." The "create your first one" button comes with step 20.
  - **Loading:** "Loading snippets…", as the dashboard does today. While switching pages, the previous page stays on screen (TanStack Query `placeholderData`).
  - **Errors:** the message in an alert. A page past the last one says "This page doesn't exist", with a link to page 1.
- **Pagination,** adapted from DevStash's `shared/pagination.tsx` (MIT):
  - Previous and Next, plus up to 5 page links with ellipses.
  - The page lives in the URL as `?page=2`; page 1 has no `page`. So links can be shared and Back works.
  - Hidden when there's one page. It scrolls to the top on a page change.
- **Data:** `hooks/useItems.ts` exports `useItems(type, page)`, with `queryKeys.items.list(type, page)`. The `PaginatedItems` type goes in `types/item.ts`.

## Out of scope

- The item drawer and clicking a card (19), "New item" and the create dialog (20), edit and delete (21)
- The image gallery and file list layouts (31). File and image items, which don't exist yet, use the normal card.
- Pro-only types (34). DevStash sends free users from files and images to `/upgrade`.
- Expired-item filtering. No file items exist until step 30, which adds the shared queryset method.
- Sorting or filtering beyond type

## Acceptance criteria

- [ ] `/items/snippets` for the demo user shows its snippets, pinned first, with the count in the header.
- [ ] Every sidebar type link opens its page; an unknown word such as `/items/widgets` shows "Page not found".
- [ ] With more than 21 items of a type, page 2 shows the rest; Previous and Next and `?page=` work, and Back returns to page 1.
- [ ] A type with no items shows the empty message.
- [ ] pytest:
  - the owner's list
  - signed-out 403
  - user B never sees user A's items
  - missing and unknown `type` give 400
  - another user's custom type isn't accepted
  - pinned-first order
  - 21 per page, page 2, past-the-end 404
  - `total_pages`
  - a constant query count
- [ ] Vitest:
  - `useItems`
  - the page's states: loading, items, empty, error, past-the-end, unknown type
  - pagination links and the ellipsis rule

## Slices

1. **Backend:** the list endpoint, pagination class and tests.
2. **React:** hook, page, pagination, route, tests; then one browser check of the whole feature.

### Slice 1 plan: backend

| File | Change |
| --- | --- |
| `stash/pagination.py` (new) | `ItemPagination(PageNumberPagination)`: adds `total_pages` to the response and to its schema (`get_paginated_response_schema`) |
| `stash/views.py` | `ItemViewSet(mixins.ListModelMixin, GenericViewSet)`.<ul><li>**`get_queryset`:** the user's items of the type, ordered `-is_pinned, -updated_at, -created_at, id`, with `item_type` and `tags` loaded.</li><li>**`type`:** read and checked by a small query serializer (`ItemListQuerySerializer`), so a bad value is a 400 with field errors, not a crash.</li><li>`@extend_schema` with the `type` parameter.</li></ul> |
| `stash/serializers.py` | `ItemListQuerySerializer`, with `type` a required choice from the types the user can see. The views stay thin. |
| `stash/services.py` | `items_of_type(user, item_type)` builds the ordered queryset, reusing `items_for_cards`. |
| `stash/urls.py` | A `DefaultRouter` with `items` → `ItemViewSet`, kept alongside the existing paths |
| `stash/tests/test_items_api.py` (new) | **The owner:** sees their snippets only, newest first with pinned before them.<br>**Refusals:** signed out gets 403; user B gets none of A's items; missing `type` is 400; unknown `type` is 400; another user's custom type is 400.<br>**Paging:** 22 items give 21 then 1, `total_pages` 2, and page 3 gives 404.<br>**Queries:** the count is the same for 3 items and 21. |

**Risks:**
- **`next` and `previous` are absolute URLs** built from the request host. React ignores them and uses `page` and `total_pages`.
- **A query count test** fails if a later change adds a lazy load. That's what it's for.

### Slice 2 plan: React, then the check

| File | Change |
| --- | --- |
| `types/item.ts` | `PaginatedItems { count; total_pages; next; previous; results: ItemSummary[] }` |
| `api/queryKeys.ts` | `items.list(type, page)` |
| `hooks/useItems.ts` (new) | `useItems(type, page)`: GET `/api/items/?type=…&page=…` (no `page` for page 1), with `placeholderData: keepPreviousData` |
| `lib/itemTypes.ts` | `typeFromRoute(word, types)`: a type whose name + `s` equals the word, or nothing |
| `components/items/ItemsPageHeader.tsx` (new) | Adapted from DevStash (MIT): icon, plural name and count. The "New" button waits for step 20. |
| `components/shared/Pagination.tsx` (new) | Adapted from DevStash (MIT): React Router `Link`s to `?page=N`, with `aria-current` on the current page |
| `pages/ItemsPage.tsx` (new) | Resolves the type, reads `page` from the URL (bad values count as 1), and shows each state from the requirements |
| `router.tsx` | `/items/:type` → `ItemsPage`, out of `NOT_BUILT_PATHS` |
| Tests | **`useItems`:** the URL with and without `page`.<br>**`typeFromRoute`:** match, no match, the word without `s`.<br>**`Pagination`:** hidden for 1 page, all pages up to 5, ellipses at 10, Previous and Next only when there's a page.<br>**`ItemsPage`:** loading, items with the header count, empty, error, past-the-end link, unknown type shows "Page not found", page 2 from the URL.<br>**Router:** the route is no longer "not built". |

**Browser check:** Django serving the build, signed in as the demo user.
- every sidebar type
- pinned first
- an empty type
- `/items/widgets`
- paging: I add 25 throwaway snippets to a throwaway user through the Django shell on the development branch, then delete that user

**Risk:** the scroll to the top on a page change must not fire on first load. A test pins it.

## Depends on

- 12 (done)

## References

- DevStash: `src/app/items/[type]/page.tsx`, `src/components/items/items-page-header.tsx`, `src/components/shared/pagination.tsx` (MIT)
- `context/screenshots/dashboard-ui-main.png` (the cards)

## Decisions (approved 2026-12-29)

1. **`type` is required** and is the stored name (`snippet`). Missing or unknown is a 400, rather than listing everything.
2. **The response adds `total_pages`** through a small pagination class, so React never hard-codes 21.
3. **Order:** pinned, updated, created, then `id`, so pages are stable.
4. **A page past the end** is DRF's 404, and the page says so, with a link to page 1.
5. **Reuse the dashboard's card and summary serializer.** No new item fields until the drawer (19).
6. **The route word is resolved from the types the API returns** (name + `s`). An unknown one shows "Page not found".
7. **The page number lives in the URL** (`?page=2`), not in component state.

## Findings while building

- **Placeholder data across types:** `keepPreviousData` kept Snippets' items on screen under the Notes heading until Notes loaded. Now only a page change within the same type keeps the previous page; a test pins both cases.
- **For S5 (custom types):** a user's own type may share a name with a system type, and `?type=` would then match two. S5 must decide which wins, or forbid the clash.
- **Browser check** used a throwaway user (25 snippets, one pinned, and one prompt) on the development branch, deleted afterwards.

