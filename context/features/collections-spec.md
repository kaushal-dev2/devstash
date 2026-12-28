# Collections

Roadmap step 23 (also covers the merged step 24). Track: fast (from the roadmap).

## Why

Collections exist in the database and show on the dashboard and in the sidebar, but users can't make, rename or delete one, open one, or put items in one. This step adds the collection API, the `/collections` and `/collections/:id` pages, the New, Edit and Delete dialogs, and a collection picker in item create and edit. Favorites and search (25, 26) build on it.

## Spec sections to read

- `project-overview.md`:
  - Scope (C. Collections)
  - API Design (the `/api/collections/` rows) and API rules (ownership, validation)
  - UI/UX Guidelines (collection cards, dialogs, toasts)
  - Free-tier limits (3 collections; enforced in 34, not here)
- `coding-standards.md`: DRF (status codes, separate write serializer, `@extend_schema`), Queries (counts annotated, no queries in loops), Testing (user B gets 404), React data fetching (invalidation, toasts)

## Requirements

### Backend (`backend/stash/`)

- **`CollectionViewSet` at `/api/collections/`,** signed in only, built from `request.user`. Another user's collection gives 404, and nothing changes.
  - **List** `GET /api/collections/?page=`:
    - 21 per page, using `ItemPagination` with `total_pages`
    - newest update first
    - each collection with `item_count`, `item_types` (most-used first, with counts) and `dominant_color`, using `add_type_summaries` in one grouped query, as on the dashboard
  - **Detail** `GET /api/collections/{id}/`: the same fields plus `created_at`.
  - **Create** `POST`: `name` (required, trimmed, up to 100 characters) and `description` (optional, up to 500, as in DevStash). Answers 201 with the detail.
  - **Edit** `PATCH`: `name` and `description`. Answers 200 with the detail. There's no `PUT`.
  - **Delete** `DELETE`: 204. The collection and its links go; the items stay.
  - **Sidebar:** the existing `/api/collections/sidebar/` keeps its path. It's registered before the router, so `sidebar` is never read as an id.
- **Item list by collection:** `GET /api/items/?collection={id}` lists that collection's items, all types, in the same order and pagination as the type list.
  - **Exactly one of `type` or `collection` is required;** none or both gives 400.
  - **Another user's collection** gives 400 ("Unknown collection."), like an unknown type.
- **Items in collections:**
  - **Create and edit** accept `collection_ids` (a list of UUIDs, at most 50). **Each must be one of the user's own collections,** or the request is a 400 naming the field.
  - **On create** the item joins them. **On edit,** when sent, they replace the item's collections; left out, they stay.
  - **Inside the item's transaction:** a collection's `updated_at` moves when an item joins or leaves it, so it rises in the sidebar and lists.
- **Tests** for every endpoint: the owner's request, signed out 403, user B 404, invalid input 400. Plus the query count of the collection list, and `collection_ids` with another user's collection refused.

### Frontend (`frontend/src/`)

- **`/collections`,** adapted from DevStash:
  - a header with "Collections (count)"
  - a grid of the existing `CollectionCard`s, each opening its collection
  - "No collections yet."
  - `Pagination`
- **`/collections/:id`:**
  - **Header:** the name, a star if it's a favorite, "(n items)", the description, the type icons with counts, and **Edit** and **Delete** buttons.
  - **Body:** the items as `ItemCard`s, opening the drawer, with pagination.
  - **States:** an empty state, a loading skeleton, and a "Collection not found" state for 404.
- **Dialogs:**
  - **New Collection,** opened by the top bar's button and the mobile menu (both inactive until now): Name and Description. Afterwards it shows a "Collection created" toast and opens the new collection's page.
  - **Edit Collection:** the same form, filled in. Afterwards it shows "Collection updated".
  - **Delete Collection:** an alert dialog saying "\<name\> will be deleted. Its items stay in your stash." Afterwards it shows "Collection deleted" and returns to `/collections`.
  - **Errors** show under their fields, as in the item dialogs.
- **Collection picker** in the New Item dialog and the drawer's edit mode:
  - **The control:** a dropdown with a checkbox per collection (shadcn `DropdownMenuCheckboxItem`, already installed).
  - **When closed,** it shows the chosen collections as badges, or "Choose collections".
  - **No collections yet:** "No collections yet".
  - **Edit mode starts with the item's own collections.**
- **The drawer's Collections section** links each collection to its page.
- **Data:**
  - **`hooks/useCollections.ts`** gains `useCollections(page)`, `useCollection(id)`, `useCollectionOptions()` (every collection's id and name for the picker, from a small `GET /api/collections/options/` action), `useCreateCollection`, `useUpdateCollection(id)` and `useDeleteCollection`.
  - **`useCollectionItems(id, page)`** lives in `hooks/useItems.ts`.
  - **Any collection change** refreshes the collection queries, the sidebar and the dashboard. Item create, edit and delete also refresh collection queries, since counts change.
- **Routing:** `/collections` and `/collections/:id` leave the "Not built yet" list. The sidebar's "View all collections" link and the dashboard's "View all" already point there.

## Out of scope

- Favorite toggles for collections and items (25)
- The free-tier limit of 3 collections (34)
- Sorting collections or their items (an idea)
- A collection's `default_type` (stays unused)
- Searching inside the picker (it would need the `cmdk` package; decision 4)

## Acceptance criteria

- [x] New Collection from the top bar opens its empty page; it shows in the sidebar, on `/collections` and in the dashboard's count.
- [x] Edit renames it everywhere. Delete returns to `/collections`, and its items are still in their type lists.
- [x] In the New Item dialog, pick two collections and create the item. Both collection pages list it with the right counts, and the drawer links to both.
- [x] In edit mode, untick one collection and save. It leaves that collection only.
- [x] Another user's collection id: the page says "Collection not found", and the API gives 404 (collection) or 400 (`?collection=` and `collection_ids`).
- [x] pytest:
  - **collections:** list (pagination, counts, type summaries, query count), detail, create, edit, delete with items kept, options, signed out, user B, invalid input
  - **items:** `?collection=`, type and collection together or missing, and `collection_ids` on create and edit (own ones joined, another user's refused, left out kept, `updated_at` moves)
- [x] Vitest:
  - the hooks (requests and invalidations)
  - `CollectionsPage` and `CollectionPage` (grid, empty, not found, header, pagination)
  - the three dialogs
  - `CollectionPicker`
  - the item dialog and edit form sending `collection_ids`
  - the drawer's links
  - the top bar's New Collection button

## Slices

1. **Backend:** collection viewset, serializers and services, `?collection=` on items, `collection_ids` on item create and edit, tests.
2. **React collections:** types, hooks, `/collections` and `/collections/:id`, New, Edit and Delete dialogs, top bar wiring, tests.
3. **React picker:** the collection picker in item create and edit, drawer links, invalidations, tests; then one browser check of the whole feature.

### Slice 1 plan: backend

| File | Change |
| --- | --- |
| `stash/serializers.py` | `CollectionSerializer` (list card: id, name, description, is_favorite, item_count, item_types with counts, dominant_color, updated_at), `CollectionDetailSerializer` (+ created_at), `CollectionWriteSerializer` (name 1–100 trimmed, description up to 500), `CollectionOptionSerializer` (id, name). `ItemListQuerySerializer` gains `collection`, with exactly one of the two required. `ItemFieldsSerializer` gains `collection_ids` (`ListField` of `UUIDField`, at most 50, deduplicated), checked against the user's collections in `validate_collection_ids`. |
| `stash/services.py` | `collections_for_list(user)` (annotated `item_count`, newest first), `collection_detail(user, pk)`, `items_in_collection(user, collection)` (the type list's order), `create_collection`, `update_collection`, and `_set_collections(item, collections)`, which sets the links and touches `updated_at` on the collections joined or left. `create_item` and `update_item` call it. `add_type_summaries` is reused, with per-type counts added to `type_counts_by_collection`'s rows. |
| `stash/views.py` | `CollectionViewSet` (list, retrieve, create, partial_update, destroy, and an `options` action; `http_method_names` without `put`), with `@extend_schema` on each. `ItemViewSet.list` filters by type or collection. |
| `stash/urls.py` | Register `collections` on the router; the sidebar path stays first. |
| `stash/tests/test_collections_api.py` (new) | The collection endpoint tests |
| `stash/tests/test_items_api.py` | `?collection=` and `collection_ids` tests |

**Risk:** type summaries on the list page must stay one grouped query, not one per card. A `django_assert_num_queries` test pins the count.

### Slice 2 plan: React collections

| File | Change |
| --- | --- |
| `types/collection.ts` | `Collection`, `CollectionDetail`, `PaginatedCollections`, `CollectionInput`, `CollectionOption`; `item_types` gains `count` |
| `api/queryKeys.ts` | `collections.all`, `list(page)`, `detail(id)`, `options`; `items.collection(id, page)` under `items.lists` |
| `hooks/useCollections.ts`, `hooks/useItems.ts` | The hooks above, with invalidations |
| `components/collections/CollectionForm.tsx` (new) | Name and Description fields with errors, shared by New and Edit |
| `components/collections/NewCollectionDialog.tsx`, `EditCollectionDialog.tsx`, `DeleteCollectionDialog.tsx` (new) | Adapted from DevStash (MIT) |
| `components/collections/NewCollectionDialogProvider.tsx`, `hooks/useNewCollectionDialog.ts` (new) | As for New Item: a context with a no-op default, provided in `DashboardLayout` |
| `components/layout/CreateActions.tsx` | New Collection opens the dialog, on desktop and mobile |
| `pages/CollectionsPage.tsx`, `pages/CollectionPage.tsx` (new) | The two pages; `CollectionPage` reuses `ItemCard`, `Pagination` and the scroll-to-top from `ItemsPage` |
| `components/collections/CollectionHeader.tsx` (new) | Name, star, count, description, type icons, Edit and Delete |
| `router.tsx` | The two routes |
| Tests | Hooks, pages (MSW-free: `@/api/client` mocked as elsewhere), dialogs, `CreateActions` |

### Slice 3 plan: picker, then the check

| File | Change |
| --- | --- |
| `components/items/CollectionPicker.tsx` (new) | Adapted from DevStash (MIT), on `DropdownMenu` checkbox items, using `useCollectionOptions` |
| `components/items/ItemFormFields.tsx` | `collection_ids` in `ItemFormValues`, and the picker after Tags |
| `components/items/NewItemDialog.tsx`, `ItemEditForm.tsx` | Send `collection_ids`; edit starts from `item.collections` |
| `components/items/ItemDrawer.tsx` | Collection badges become links to `/collections/:id` (closing the drawer) |
| `hooks/useItems.ts` | Item create, edit and delete also invalidate `collections.all` |
| `types/item.ts` | `collection_ids` in `ItemCreateInput` |
| Tests | Picker; dialog and edit form bodies; drawer links; invalidations |

**Browser check:** Vite and Django, as a throwaway user.
- create, rename and delete a collection
- an item in two collections, then removed from one
- pagination on `/collections` with 22 collections made in the shell
- another user's collection URL
- the mobile menu
- the sidebar and dashboard after each change

I delete the throwaway users afterwards.

## Findings while building

- **An empty `?type=` now counts as no filter,** so `/api/items/?type=` gives the "either a type or a collection" error instead of "Unknown item type". It's still a 400. The test changed with it.
- **The options action is named `picker_options` in Python** (URL `options/`), since `options` is already the view's handler for HTTP OPTIONS.
- **List query count:** 5 queries for a page of collections (session, user, count, collections with item counts, one grouped query for every card's type summaries).
- **`ItemFormValues` holds a list now** (`collection_ids`), so `ItemFormFields`' `onChange` is typed per field instead of string-only.
- **Collection changes also refresh open drawers** (`items.detail`), since the drawer names an item's collections. Item create, edit and delete refresh every collection query.
- **The picker button is named by its label** ("Collections"); the chosen names are its accessible description, so a screen reader hears both. The menu stays open while ticking; Escape closes only the menu, not the drawer behind it.
- **A drawer collection link closes the drawer** as the collection page opens.
- **Loading:** the collection page shows a skeleton; `/collections` shows a text line like the items page.
- **Main bundle grew 13 kB** (643 → 656 kB) for the two pages, three dialogs and the picker. Route-level code splitting stays the fix for the 500 kB warning.
- **A bug outside this step:** the item drawer shows its skeleton while it slides closed. Written up in `context/fixes/drawer-close-skeleton-fix.md`.
- **Tests:** 272 pytest, 336 Vitest. One backend test set `updated_at` to a fixed time later today, so "moved forward" couldn't show; it now uses a time a day before the request.
- **Browser check** used two throwaway users on the development branch, deleted afterwards:
  - 23 collections over two pages.
  - The other user's collection link showed "Collection not found".
  - A blank name gave the field error; creating a collection opened its page and the sidebar updated.
  - Adding an item from the drawer's edit mode moved the counts; the drawer's link opened the collection and closed the drawer.
  - Rename and delete worked (delete went back to `/collections` and kept the item).
  - At 375 px, the "+" menu's New Collection opened the dialog.
  - Dialogs looked stuck halfway through closing while the browser pane was hidden (paused animations); they closed once the tab was in front.

## Depends on

- 18, 21 (done)

## References

- DevStash: `src/app/collections/page.tsx`, `src/app/collections/[id]/page.tsx`, `src/components/collections/*`, `src/components/items/collection-picker.tsx`, `src/actions/collections.ts` (MIT)
- `context/features/dashboard-api-spec.md` (type summaries), `item-create-spec.md` and `item-edit-delete-spec.md`

## Decisions (approved 2026-12-29)

1. **Collection pages are paginated at 21,** like items and DevStash.
2. **Delete removes only the collection;** its items stay, as the model already does.
3. **Names don't have to be unique,** as in DevStash. Description is up to 500 characters.
4. **The picker is a checkbox dropdown** on the installed shadcn menu, with no search. DevStash's searchable picker needs the `cmdk` package, which can come later if lists grow.
5. **`collection_ids` on items:** only the user's own collections; sent → replace, left out → keep. Joining or leaving moves the collection's `updated_at`.
6. **The item list takes `?collection=`** as the other filter. Exactly one of `type` or `collection` is required.
7. **A small `GET /api/collections/options/`** returns every collection's id and name for the picker, not paginated, so the picker never misses one past page 1.
8. **The collection favorite toggle waits for step 25,** with item favorites. The star only displays here.
9. **Three slices** (backend, pages and dialogs, picker), as the work is about twice step 21's.
