# Item drawer

Roadmap step 19. Track: fast (from the roadmap).

## Why

Cards show a title, a description and up to 3 tags. To read a whole snippet, prompt or note, a user needs to open it. This step adds `GET /api/items/{id}/` and a right-side drawer that opens when a card is clicked, on the dashboard and on the items pages. Edit (21), the editors (22), and the favorite and pin toggles (25) all build on this drawer later.

## Spec sections to read

- `project-overview.md`:
  - API Design (the `/api/items/{id}/` row) and API rules (ownership, N+1)
  - Frontend (Rules)
  - UI/UX Guidelines (drawer, skeletons)
- `coding-standards.md`: Queries, DRF, React data fetching, Testing
- `context/screenshots/dashboard-ui-drawer.png`

## Requirements

### Backend (`backend/stash/`)

- **`GET /api/items/{id}/`**, signed in only. It is the same `ItemViewSet` with `retrieve` added.
  - **Only the user's own items.** Another user's item gives 404, and so does an id that isn't a UUID.
  - **No `type` needed.** `?type=` stays required for the list only.
  - **The detail shape (`ItemDetailSerializer`):** everything the summary has, plus:
    - `content_type`
    - `language`
    - `collections` as `[{id, name}]`
    - `created_at`

    File fields wait for step 30.
  - **A fixed number of queries:** `select_related("item_type")`, plus `prefetch_related` for tags and collections.

### Frontend (`frontend/src/`)

- **Opening:** clicking anywhere on an item card, or pressing Enter or Space on it, opens the drawer. This works on the dashboard (pinned and recent) and on `/items/:type`. The card's Copy button still only copies.
- **The drawer,** adapted from DevStash's `item-drawer.tsx` (MIT, view mode only). It's a shadcn `Sheet` from the right: full width on mobile, `max-w-xl` from `sm`.
  - **Header:**
    - the type icon in its colour
    - the title
    - a type badge ("Snippets")
    - a language badge when there is one
    - the pin and star marks, as on the card
  - **Action bar:** **Copy** (content, else URL, else title), which shows "Copied" for 2 seconds. Favorite and Pin (25), and Edit and Delete (21), arrive with their steps.
  - **Body sections,** each shown only when it has data:
    - Description
    - Content, in a monospace block for snippets and commands, or wrapped text for prompts and notes (Monaco and markdown come in 22)
    - URL (opens in a new tab with `rel="noopener noreferrer"`)
    - Tags
    - Collections
    - Details (Created and Updated as long dates)
  - **Loading:** skeleton placeholders.
  - **Error:** "Couldn't load this item." A 404 says "This item doesn't exist any more."
  - **Closing:** Escape, the close button, or a click outside. Focus goes back to the card.
- **State:** a small `ItemDrawerProvider` in `DashboardLayout` holds the open item's id. `useItemDrawer()` gives `openItem(id)` and `closeItem()`. The data comes from `useItem(id)` in `hooks/useItems.ts`, with `queryKeys.items.detail(id)`.

## Out of scope

- Favorite and pin toggles (25), edit and delete (21), Monaco and markdown (22)
- File and image preview and download (31)
- The item's address in the URL (`?item=`). It could come later if sharing a link to an item matters.

## Acceptance criteria

- [ ] Clicking a card on the dashboard or on `/items/snippets` opens the drawer with that item's full content, tags, collections and dates.
- [ ] The card's Copy button copies without opening the drawer; the drawer's Copy copies too.
- [ ] Escape, the close button and an outside click close it; keyboard users can open a card with Enter.
- [ ] pytest:
  - the owner's detail with every field
  - signed out gives 403
  - user B gets 404 for A's item
  - a non-UUID id gives 404
  - the list still needs `type`
  - a constant query count
- [ ] Vitest:
  - `useItem`
  - the drawer's states: loading, each section shown or hidden, error, 404
  - opening from a card, Copy on the card doesn't open it, closing

## Slices

1. **Backend:** the detail endpoint, serializer and tests.
2. **React:** provider, hook, drawer, clickable cards, tests; then one browser check of the whole feature.

### Slice 1 plan: backend

| File | Change |
| --- | --- |
| `stash/serializers.py` | `ItemCollectionRefSerializer` (`id`, `name`) and `ItemDetailSerializer(ItemSummarySerializer)`, which adds `content_type`, `language`, `collections` and `created_at` |
| `stash/services.py` | `item_for_detail(user)`: the user's items with the type, tags and collections loaded |
| `stash/views.py` | `ItemViewSet` adds `RetrieveModelMixin`:<ul><li>`get_serializer_class` picks the detail serializer for `retrieve`</li><li>`get_queryset` checks `type` only for `list`</li><li>`@extend_schema` on `retrieve`</li></ul> |
| `stash/tests/test_items_api.py` | A `TestDetail` class:<ul><li>the owner's detail fields</li><li>collections listed</li><li>signed-out 403</li><li>other user 404</li><li>non-UUID 404</li><li>a missing id 404</li><li>the list without `type` is still 400</li><li>the query count with 0 and 3 tags is the same</li></ul> |

**Risk:** the list's type check moves inside an `if self.action == "list"`. The existing list tests pin that it still runs.

### Slice 2 plan: React, then the check

| File | Change |
| --- | --- |
| `types/item.ts` | `ItemDetail extends ItemSummary` with `content_type`, `language`, `collections: {id; name}[]` and `created_at` |
| `api/queryKeys.ts` | `items.detail(id)` |
| `hooks/useItems.ts` | `useItem(id)`: GET `/api/items/{id}/`, off when there's no id |
| `hooks/useCopy.ts` (new) | The copy logic and its 2-second "copied" timer, moved out of `ItemCard` so the card and the drawer share it |
| `components/items/ItemDrawerProvider.tsx` (new) | Context with the open id, `openItem` and `closeItem`, and it renders `<ItemDrawer />`. The hook is in `hooks/useItemDrawer.ts`, because of the fast refresh lint rule. |
| `components/items/ItemDrawer.tsx` (new) | Adapted from DevStash (MIT): sheet, header, Copy, the sections, skeleton, error |
| `components/ui/skeleton.tsx` (new) | The shadcn Skeleton component file. It's a generated file, not an npm package. |
| `lib/format.ts` | `formatLongDate` ("15 January 2026", en-IN) |
| `components/dashboard/ItemCard.tsx` | The whole card is clickable through a full-size button under the content, with an accessible name "Open <title>". It uses `useCopy`, and the Copy button sits above the open button, so it never opens the drawer. |
| `components/layout/DashboardLayout.tsx` | Wrap the layout in `ItemDrawerProvider` |
| Tests | **`useItem`:** the URL, and nothing fetched without an id.<br>**`useCopy`:** copied, then reset after 2 seconds, and a failure.<br>**`formatLongDate`.**<br>**`ItemDrawer`:** skeleton, every section, sections hidden when empty, URL link attributes, Copy, error, 404.<br>**`ItemCard`:** clicking opens with the right id, Enter opens it, Copy doesn't open it.<br>**`DashboardLayout`:** click a recent item, the drawer shows it, then Escape closes it. |

**Browser check:** Vite and Django, signed in as a throwaway user with a snippet (tags, a collection, a language), a link, and a note.
- open from the dashboard and from `/items/snippets`
- each section
- Copy, both on the card and in the drawer
- Escape, an outside click, the keyboard
- mobile width

I delete the throwaway user afterwards.

**Risk:** the clickable card must not nest a button inside a button. The open button sits next to the content, not around it.

## Depends on

- 18 (done)

## References

- DevStash: `src/components/items/item-drawer.tsx`, `item-drawer-provider.tsx` (MIT)
- `context/screenshots/dashboard-ui-drawer.png`

## Decisions (approved 2026-12-29, the scroll fix included)

1. **The drawer's state lives in a React context,** as in DevStash, not in the URL.
2. **The whole card opens the drawer** through a full-size button. The Copy button stays separate.
3. **Copy is the only action in this step.** Favorite and Pin (25), and Edit and Delete (21), appear when they work, rather than as disabled buttons.
4. **Content is plain text for now:** monospace for code types, wrapped text for prompts and notes. Step 22 swaps in Monaco and markdown.
5. **The detail adds `content_type`, `language`, `collections` and `created_at`.** No file fields until 30.
6. **A non-UUID id gives 404,** the same as a missing item or another user's.
7. **Add shadcn's `skeleton.tsx`** (a component file, no new npm package).
8. **Fold in the step 18 scroll fix** (`context/fixes/items-page-scroll-fix.md`, about 3 lines) as part of slice 2, or leave it for its own fix branch.

## Findings while building

- **Focus after closing:** Radix gives focus back only to a dialog's own `Trigger`; cards open this drawer from outside, so focus fell to `<body>`. The provider now remembers the element that opened the drawer and focuses it on close (`onCloseAutoFocus`). The layout test pins it.
- **Drawer width:** the Sheet's own `data-[side=right]:w-3/4` and `sm:max-w-sm` outrank plain `w-full sm:max-w-xl`, so the drawer was 75% wide on mobile and 384 px on desktop. The classes now use the same `data-[side=right]:` prefix (full width, then 576 px).
- **Clipboard in the browser pane:** the pane denies clipboard writes, so Copy was checked by the unit tests only.
- **Scroll fix (from step 18):** a full page 2 now opens at the top (checked with 46 snippets).
- **Browser check** used a throwaway user on the development branch, deleted afterwards.

