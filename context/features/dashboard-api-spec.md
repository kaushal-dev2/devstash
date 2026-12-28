# Dashboard API with real data

Roadmap step 9.

## Why

The dashboard and the sidebar still show mock data from step 6. This step adds the read-only API they need, so the React app shows the signed-in user's real items, collections and type counts from Postgres, starting with the demo data from step 8. It's the first real endpoint, so it also sets the pattern later endpoints follow: thin views, queries in one place, ownership tests and a fixed number of queries.

## Spec sections to read

- `project-overview.md`: API Design (the endpoint table and API rules) and Frontend → Rules.
- `coding-standards.md` is already loaded: Django REST Framework, Queries, React → Data fetching, and Testing.

## Requirements

### Backend (`stash` app)

- **Three GET endpoints**, signed-in users only (the default `IsAuthenticated`), each returning only the signed-in user's data:

  | Path | Returns | Frontend type |
  | --- | --- | --- |
  | `/api/dashboard/` | `stats`, `collections`, `pinned_items`, `recent_items` | `Dashboard` |
  | `/api/item-types/` | the 7 system types, in sidebar order, each with the user's item `count` | `ItemType[]` |
  | `/api/collections/sidebar/` | `favorites` and `recents` | `SidebarCollections` |

  The JSON field names match the existing TypeScript types in `frontend/src/types/` exactly; those types were written for this step.
- **What each part holds** (limits and rules from DevStash's `src/lib/db/`):
  - `stats`: total items, total collections, favourite items, favourite collections.
  - `collections`: the 6 most recently updated collections. Each has `item_count`, `description`, `item_types` (one entry per type it holds, most-used first) and `dominant_color` (the most-used type's colour, or `null` when empty). Ties go to the system type order.
  - `pinned_items`: every pinned item, newest first.
  - `recent_items`: the 10 most recently updated items that aren't pinned, so no item appears twice (see Decisions).
  - Each item: `id`, `title`, `description`, `content`, `url`, `is_favorite`, `is_pinned`, `item_type` (`name`, `icon`, `color`), `tags` (names), `updated_at`.
  - `/api/item-types/`: `id`, `name`, `icon`, `color`, `is_system`, `count`; not paginated. Custom types are stretch S5.
  - `favorites`: up to 5 favourite collections; `recents`: up to 3 other collections; both newest first, each with `id`, `name`, `item_count`, `is_favorite`, `dominant_color`.
- **Where the code goes:**
  - `stash/serializers.py`: output serializers.
  - `stash/services.py`: the query functions (`get_dashboard(user)`, `get_item_types_with_counts(user)`, `get_sidebar_collections(user)`). Each takes the user, so nothing can forget to scope by owner.
  - `stash/views.py`: three thin `APIView`s, each with `@extend_schema`, so Swagger at `/api/docs/` shows the response shapes.
  - `stash/urls.py`, included from `config/urls.py` under `api/`.
- **A fixed number of queries:** `select_related` and `prefetch_related` for item types and tags, annotated counts, and the per-collection type counts in one grouped query. Tests check that each endpoint's query count doesn't grow with the data.
- **Signing in for development** (see Decisions): when `DEBUG` is on, DRF's built-in login page is mounted at `/api/dev-auth/login/`, so you can sign in as the demo user (password from `seed_demo --password`). It isn't mounted when `DEBUG` is off, and step 12 removes it when allauth arrives.

### Frontend

- **Hooks** in `src/hooks/`: `useDashboard`, `useItemTypes`, `useSidebarCollections`, each one `useQuery` over the API client, with keys added to `queryKeys`.
- **`DashboardPage`** uses `useDashboard`:
  - while loading: a short "Loading your dashboard…" line
  - on error: a message. For a 403 (signed out) it says "You're signed out." and, in development only, links to the dev sign-in page. Step 12 replaces this with `RequireAuth`.
  - with data: the existing sections, unchanged.
- **`DashboardLayout`** uses `useItemTypes` and `useSidebarCollections` for the sidebar and mobile drawer. Until they load, or if they fail, the sidebar gets empty lists and still renders.
- **Mock data:** the app stops importing it, except `MOCK_USER` for the user menu (the session arrives in step 12). `mockData.ts` stays as test data, with its header comment updated.
- **Tests** mock `src/api/client.ts`, as the standards say, not `fetch`.

## Out of scope

- Signing in properly, `RequireAuth` and the real user in the menu (step 12); `/api/me/` (step 15).
- Item and collection lists, detail views and any write endpoint (steps 18 onwards).
- Filtering out expired file items (step 30 adds the shared queryset method, when file items exist).
- Custom item types (stretch S5).
- Loading skeletons or spinners; the plain loading line is enough until real use shows otherwise.

## Acceptance criteria

- [ ] Signed in as the demo user (after `seed_demo --password ...`), http://localhost:5173/dashboard shows the real data: 18 items, 5 collections, 2 favourite items and 2 favourite collections in the stats; the 5 collection cards; the 2 pinned items; and 10 recent items. Each matches the admin.
- [ ] The sidebar shows the 7 types with the demo counts (snippet 4, prompt 3, command 5, note 0, file 0, image 0, link 6), React Patterns and AI Workflows as favourites, and 3 recent collections.
- [ ] Signed out, the dashboard says "You're signed out." with the dev sign-in link, and the sidebar still renders.
- [ ] `/api/docs/` lists the 3 endpoints with their response shapes.
- [ ] `uv run pytest` passes, with tests for each endpoint:
  - it works for the owner, with the right shape, order and limits
  - a signed-out request gets 403
  - another user's items and collections never appear or count
  - an empty account gets zeros and empty lists
  - the query count stays the same with more data
- [ ] `npm run test` passes, with tests for the 3 hooks and for the dashboard's loading, signed-out and loaded states.
- [ ] The backend and frontend checks in `coding-standards.md` pass.

## Slices

1. **Item types and sidebar collections API:**
   - serializers, services and views for `/api/item-types/` and `/api/collections/sidebar/`
   - the DEBUG-only dev sign-in page
   - tests for both endpoints
2. **Dashboard API:**
   - `/api/dashboard/`: stats, collections with type counts and dominant colour, pinned and recent items
   - tests, including query counts
3. **Frontend on real data:**
   - the 3 hooks and query keys
   - the dashboard page and layout on real data, with loading and signed-out states
   - tests, then a browser check signed in as the demo user and signed out

## Depends on

- 6 (done) and 7 (done). Step 8 (done) provides the demo data to check against.

## References

- `project-overview.md`: API Design, Frontend → Rules
- `frontend/src/types/`: `itemType.ts`, `collection.ts`, `item.ts`, `dashboard.ts`
- DevStash: `src/lib/db/items.ts` (`getDashboardStats`, `getItemTypesWithCounts`, `getPinnedItems`, `getRecentItems`), `src/lib/db/collections.ts` (`getRecentCollections`, `getSidebarCollections`)
- DRF docs: `APIView`, serializers, `rest_framework.urls` (the login view)

## Decisions (approved 2026-12-28)

1. **Signing in before step 12:** DRF's built-in login page at `/api/dev-auth/`, mounted only when `DEBUG` is on. Step 12 removes it.
2. **Sidebar collections:** `GET /api/collections/sidebar/`, added to the overview's API table at completion.
3. **Recent items leave out pinned items**, as DevStash does.
4. **DevStash's limits:** 6 dashboard collections, 10 recent items, all pinned items, 5 favourite and 3 recent collections in the sidebar.
