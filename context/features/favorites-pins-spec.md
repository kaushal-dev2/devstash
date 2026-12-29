# Favorites and Pins

Roadmap step 25. Track: fast (from the roadmap).

## Why

The star and pin marks only display today. Users need to favorite and pin items, favorite collections, and see all their favorites in one place.

## Spec sections to read

- `project-overview.md`: Scope → MVP (favorites and pins), API Design (toggle and favorites rows), Frontend → Routes

## Requirements

- **Backend:**
  - `POST /api/items/{id}/toggle-favorite/` → `{"is_favorite": bool}`
  - `POST /api/items/{id}/toggle-pin/` → `{"is_pinned": bool}`
  - `POST /api/collections/{id}/toggle-favorite/` → `{"is_favorite": bool}`
  - Each toggle flips the flag inside `transaction.atomic()` with `select_for_update()`, so two quick clicks can't both read the old value. It saves only that field (`update_fields`), which leaves `updated_at` alone (decision 1). Another user's object gives 404 and stays unchanged.
  - `GET /api/favorites/` → `{"items": [...], "collections": [...]}`, every favorite, not paginated (decision 3):
    - each item: `id`, `title`, `item_type` (name, icon, color), `updated_at`
    - each collection: `id`, `name`, `item_count`, `updated_at`
    - both newest first (`-updated_at`, `id`), in 4 queries (session, user, items with their types, collections with counts)
  - The logic lives in `services.py` (`toggle_item_flag`, `toggle_collection_favorite`, `favorites`). Each endpoint gets `@extend_schema`.
  - **Tests** for each endpoint: the owner (flag flips both ways, `updated_at` unchanged), signed out 403, user B 404 and unchanged, PUT/GET on a toggle 405. Plus the favorites query count and the other user's favorites left out.
- **React toggles:**
  - **Drawer:** Favorite and Pin buttons in the action row, before Copy, as in the DevStash screenshot. Each is a toggle button (`aria-pressed`) with a filled star (yellow) or filled pin when on. The header's static marks stay in sync, since they read the same item.
  - **Collection page header:** a star toggle button ("Add to favorites" / "Remove from favorites") replaces the static star.
  - **Optimistic updates** (decision 4): the cached item or collection changes at once; on an error it rolls back and shows an error toast. Toasts on success: "Added to favorites", "Removed from favorites", "Item pinned", "Item unpinned".
  - **Afterwards:**
    - an item toggle refreshes item lists (pinned order), the dashboard (pinned section and stats) and favorites
    - a collection toggle refreshes the collection queries (the sidebar's Favorites group), the dashboard and favorites
- **`/favorites` page:**
  - The header reads "Favorites (n)", where n is items plus collections.
  - **Items and Collections sections,** each with its count and a sort Select, as compact rows (DevStash's dense list, not cards):
    - **Item rows:** type icon, title, type badge, relative date. Clicking a row opens the drawer.
    - **Collection rows:** folder icon, name, "n items", relative date. Each row links to its page.
  - **Sorting** (decision 6), on the client:
    - Items: Newest (default), Oldest, Name A–Z, Name Z–A, Type
    - Collections: the same without Type
  - **States:** a loading skeleton; an empty state ("No favorites yet. Star items or collections to see them here."); a section with nothing in it is hidden; an error line.
  - **Routing:** `/favorites` leaves `NOT_BUILT_PATHS`. The top bar's star already links to it.
  - Unfavoriting from the drawer while on `/favorites` removes the row after the refetch.

## Out of scope

- Favorite or pin from item cards, or a Favorite menu on collection cards (the drawer and the collection page are enough for now)
- Pinning collections (DevStash pins items only)
- Pagination or server-side sorting of favorites
- Keeping the sort choice in the URL or across visits

## Acceptance criteria

- [x] In the drawer, Favorite turns the star on with a toast; the item appears on `/favorites` and the dashboard's favorite count goes up. Toggling it again reverses all of that.
- [x] Pin moves the item to the top of its type list and into the dashboard's Pinned section; unpinning moves it back. Its "Updated" date doesn't change.
- [x] The collection page's star adds the collection to the sidebar's Favorites group and to `/favorites`.
- [x] `/favorites` sorts each section by every option, item rows open the drawer, and collection rows open the collection.
- [x] Another user's item or collection id: each toggle gives 404 and changes nothing.
- [x] pytest:
  - the three toggles (owner both ways, `updated_at` kept, signed out, user B, method not allowed)
  - favorites (shape, order, only the user's own, query count, signed out)
- [x] Vitest:
  - the hooks (requests, optimistic change, rollback, invalidations)
  - the drawer's Favorite and Pin buttons
  - the collection header's star
  - `FavoritesPage` (sections, counts, every sort, empty, loading, row clicks)

## Slices

1. **Backend:** the three toggle actions, `GET /api/favorites/`, services, tests.
2. **React toggles:** types and hooks, drawer Favorite and Pin buttons, collection header star, invalidations, tests.
3. **Favorites page:** `/favorites` with sortable sections and rows, route, tests; then one browser check of the whole feature.

### Slice 1 plan: backend

- **Files:**
  - `backend/stash/services.py`:
    - `toggle_item_flag(item, field)` takes `"is_favorite"` or `"is_pinned"`: it locks the row with `select_for_update`, flips the flag, saves `update_fields=[field]` and returns the new value
    - `toggle_collection_favorite(collection)` does the same for a collection
    - `favorites(user)` returns the items (`select_related("item_type")`, only the fields shown) and the collections (annotated `item_count`)
  - `backend/stash/serializers.py`: `FavoriteToggleSerializer` (`is_favorite`), `PinToggleSerializer` (`is_pinned`), `FavoriteItemSerializer`, `FavoriteCollectionSerializer`, `FavoritesSerializer`.
  - `backend/stash/views.py`:
    - `ItemViewSet` gets `@action(detail=True, methods=["post"], url_path="toggle-favorite")` and `url_path="toggle-pin"`, both using `get_object()` (so another user's item gives 404)
    - `CollectionViewSet` gets `toggle-favorite`
    - a new `FavoritesView(APIView)`
    - all with `@extend_schema`
  - `backend/stash/urls.py`: `path("favorites/", ...)`.
  - **Tests:** new `stash/tests/test_toggles_api.py` and `stash/tests/test_favorites_api.py`.
- **Risks:**
  - `get_object()` on an action uses the viewset's queryset. The item one is filtered by `?type=`/`?collection=` only in `list`; I'll check `get_queryset` returns the user's plain queryset for detail actions (it does for retrieve).
  - `auto_now` is skipped when `updated_at` isn't in `update_fields`. A test pins this.

### Slice 2 plan: React toggles

- **Files:**
  - `frontend/src/types/item.ts`: `FavoriteToggle`, `PinToggle`.
  - `frontend/src/api/queryKeys.ts`: `favorites: ['favorites']`.
  - `frontend/src/hooks/useItems.ts`: `useToggleItemFavorite(id)` and `useToggleItemPin(id)`.
    - `onMutate` cancels the detail query, flips the flag in its cache and keeps the old value.
    - `onError` restores it.
    - `onSuccess` writes the server's value.
    - `onSettled` refreshes `items.lists`, `dashboard` and `favorites`.
  - `frontend/src/hooks/useCollections.ts`: `useToggleCollectionFavorite(id)`, the same pattern on `collections.detail(id)`. It refreshes `collections.all`, `dashboard` and `favorites`.
  - `frontend/src/components/items/ItemDrawer.tsx`: a `ToggleAction` button in `ItemView`'s action row (Favorite, then Pin), with toasts.
  - `frontend/src/components/collections/CollectionHeader.tsx`: a star toggle button instead of the static star.
- **Tests:**
  - hook tests (request URL, optimistic value before the reply, rollback on error, invalidated keys)
  - `ItemDrawer.test.tsx`: the buttons press and show their state
  - `CollectionPages.test.tsx`: the star toggles
- **Risks:**
  - The optimistic change must not fight the drawer's edit mode. The toggles live only in view mode.
  - A second click before the first reply: each mutation flips from the cached value, and the server locks the row, so the last reply wins and matches the server.

### Slice 3 plan: favorites page

- **Files:**
  - `frontend/src/types/favorites.ts`: `FavoriteItem`, `FavoriteCollection`, `Favorites`.
  - `frontend/src/hooks/useFavorites.ts`: `useFavorites()`.
  - `frontend/src/lib/sortFavorites.ts`: the sort functions, with tests.
  - `frontend/src/components/favorites/`: `SortableSection.tsx`, `FavoriteItemRow.tsx` and `FavoriteCollectionRow.tsx`, adapted from DevStash (MIT). The item row opens the drawer through `useItemDrawer`; the collection row is a router `Link`.
  - `frontend/src/lib/format.ts`: a relative date helper ("Today", "Yesterday", "3 days ago", else the short date), unless `ItemCard`'s existing one can be reused.
  - `frontend/src/pages/FavoritesPage.tsx`, and its route in `router.tsx` (removed from `NOT_BUILT_PATHS`).
  - `DashboardLayout.test.tsx` uses `/favorites` as its "not built" example, so it moves to `/profile`.
- **Tests:**
  - `sortFavorites.test.ts`
  - `FavoritesPage.test.tsx`: sections, counts, sorting via the Select, empty, loading, a row opening the drawer, a collection row's link
- **Browser check:**
  - favorite and pin from the drawer (toasts, dashboard pinned section, type list order, `/favorites`)
  - the collection star (sidebar Favorites)
  - sorting
  - another user's ids via the API
  - 375 px
  - This uses a throwaway user, deleted afterwards.

## Findings while building

- **Toggles lock the row** (`select_for_update`) and save only the flag, so `updated_at` stays put. Tests pin both. The lookup uses DRF's `get_object_or_404`, which also turns a malformed id into a 404.
- **Two quick clicks run in order:** the shared `useFlagToggle` hook gives each toggle a mutation `scope` (TanStack Query 5.109), so the second request waits for the first and the cache ends on the server's last answer. A test covers it.
- **Toasts belong to the click,** not the hook. If the drawer closes before the server answers, the toast doesn't show, but the cache still settles or rolls back.
- **Pressed buttons keep one name:** the drawer's buttons are "Favorite" and "Pin", and the collection's star is "Favorite", each with `aria-pressed`. The star's tooltip says "Add to favorites" or "Remove from favorites".
- **Favorites query count:** 4 (session, user, items with their types, collections with counts).
- **Rows on mobile** hide their dates below 640 px, so titles keep their room.
- **The sort choice survives refetches** (unfavoriting from the drawer while on `/favorites`), and resets on a new visit as decided.
- **Main bundle grew 7 kB** (656 → 663 kB).
- **Tests:** 291 pytest, 359 Vitest.
  - One run saw the Markdown preview test take 8 seconds under load and fail. It passed alone and in the next full run; it's the known slow first load of react-markdown. Watch it.
  - Mocked pages again needed the mock server to answer with the new value after a POST, as the real one would.
- **Context7** isn't connected in this session, so the optimistic pattern follows TanStack Query's documented `onMutate`/`onError`/`onSettled` shape from memory, checked against the installed 5.109 types for `scope`.
- **Browser check** used two throwaway users on the development branch, deleted afterwards:
  - Favorite and Pin worked from the drawer (yellow star, blue pin, toasts).
  - The pinned snippet moved to the top of its list and into the dashboard's Pinned section, and Favorite Items went to 1.
  - The collection star moved React Patterns into the sidebar's Favorites group.
  - On `/favorites`, sorting worked, a row opened the drawer, and unfavoriting there removed the row.
  - The other user's ids gave 404 on all three toggles.
  - At 375 px there was no sideways scroll.

## Depends on

- 21, 23 (done)

## References

- `context/screenshots/dashboard-ui-drawer.png` (Favorite and Pin in the drawer's action row)
- DevStash (MIT):
  - `context/features/favorites-spec.md` and `pinned-spec.md`
  - `src/app/favorites/page.tsx`
  - `src/components/favorites/*`
  - `src/components/shared/sortable-section.tsx`
  - `src/components/items/item-drawer.tsx`
  - `src/components/collections/collection-actions.tsx`

## Decisions (approved 2026-12-29)

1. **Toggling doesn't change `updated_at`.** Starring or pinning isn't an edit, so "Updated" dates and the recent lists stay put. DevStash's Prisma moved the date, and sorted favorites by it as "recently favorited"; here "Newest" on `/favorites` means recently edited.
2. **Toggle endpoints, as the project overview lists them:** `POST .../toggle-favorite/` and `.../toggle-pin/`, returning only the new value. That's simpler than a PATCH with `is_favorite`, and the server decides the flip, so a stale page can't set the wrong value.
3. **`/api/favorites/` returns every favorite, unpaginated,** as DevStash does. A user stars a handful of things; pagination can come later if lists grow.
4. **Optimistic updates** for the three toggles, with rollback and an error toast. The button reacts at once even on a slow Vercel cold start. This is the TanStack Query pattern from its docs (checked in Context7 before building).
5. **The collection favorite toggle lives on the collection page header only,** not on cards. Card menus can come with a later polish step.
6. **Sorting happens on the client** over the full list, with DevStash's options (Newest, Oldest, Name A–Z, Name Z–A, plus Type for items), reset on each visit.
7. **Three slices** (backend, toggles, favorites page).

## Open questions

- None beyond the decisions above.
