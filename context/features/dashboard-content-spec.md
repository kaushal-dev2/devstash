# Dashboard content

Roadmap step 6.

## Why

The dashboard is the first page a signed-in user sees. It should show, at a glance, how much is stashed, the collections in use, pinned items and what changed recently. This step ports DevStash's dashboard sections on mock data, so step 9 only swaps the data source.

## Spec sections to read

- `project-overview.md`: Scope (MVP sections E and F), Data Model (`Item`, `Collection` and `ItemType` only), API Design (the `/api/dashboard/` row), UI/UX Guidelines (Layout, including the viewport table)

## Requirements

- **Port these DevStash files** from `03. devstash-final/devstash-final/src/`:

  | DevStash file | New file |
  | --- | --- |
  | `components/dashboard/stats-cards.tsx` | `src/components/dashboard/StatsCards.tsx` |
  | `components/dashboard/collections-section.tsx` | `src/components/dashboard/CollectionsSection.tsx` |
  | `components/dashboard/collection-card.tsx` | `src/components/dashboard/CollectionCard.tsx` |
  | `components/dashboard/item-card.tsx` | `src/components/dashboard/ItemCard.tsx` |
  | `components/dashboard/pinned-items.tsx` | `src/components/dashboard/PinnedItems.tsx` |
  | `components/dashboard/recent-items.tsx` | `src/components/dashboard/RecentItems.tsx` |
  | `lib/utils/date.ts` (`formatRelativeDate` only) | `src/lib/format.ts` |

- **Rewiring while porting**, as in step 5:
  - `next/link` and `router.push` become React Router's `Link`.
  - Remove `"use client"`, server actions, `router.refresh()` and toasts.
  - Use named exports.
  - Each ported file starts with the MIT notice.
- **Dashboard page** (`src/pages/DashboardPage.tsx`), in a centred column up to `max-w-6xl`, top to bottom:
  - the heading "Dashboard" and the subtitle "Your developer knowledge hub" (the "arrives in step 6" note goes)
  - stats cards
  - Collections
  - Pinned
  - Recent Items
- **Stats cards:** four cards: Total Items, Collections, Favorite Items and Favorite Collections. Each has an icon on a tinted square in its own colour, the number and the label (colours and icons as in DevStash).
- **Collections section:**
  - The heading "Collections", with a "View all" link to `/collections`.
  - Up to 6 collection cards. With none, it shows "No collections yet."
  - Each card shows:
    - the name, plus a yellow star when it's a favorite
    - "N items" ("1 item" when there is one)
    - the description, cut to two lines
    - the icons of the item types it holds, each in its colour
    - a left border in the collection's dominant colour
  - The whole card is a link to `/collections/<id>`, which shows "Not built yet" until step 23.
- **Item card**, used by Pinned and Recent Items:
  - the type's icon on a tinted circle in the type's colour
  - the title (one line), with a pin icon when pinned and a yellow star when it's a favorite
  - the description, cut to one line
  - up to 3 tags as badges
  - the relative date of the last update
  - a left border in the type's colour
  - The pin and star icons get hidden text ("Pinned", "Favorite"), so screen readers announce them.
  - Clicking the card does nothing yet. Step 19 opens the item drawer.
- **Pinned and Recent Items sections:**
  - Each has a heading with an icon: a pin for "Pinned", a clock for "Recent Items".
  - Each section is hidden when it has no items.
  - Recent Items shows up to 10 items.
- **`formatRelativeDate`** in `src/lib/format.ts` returns:
  - "Today", "Yesterday" or "N days ago" within a week
  - "N weeks ago" ("1 week ago") within 30 days
  - otherwise a short date, with the year once it's more than a year old
- **Responsive grids**, as in the overview's viewport table, using the `md` (768px) and `lg` (1024px) breakpoints from step 5:

  | Section | Mobile (<768px) | Tablet (768–1023px) | Desktop (≥1024px) |
  | --- | --- | --- | --- |
  | Stats | 1 column | 2 columns | 4 columns |
  | Collections | 1 column | 2 columns | 3 columns |
  | Pinned and Recent Items | 1 column | 2 columns | 2 columns |

  A single pinned item uses the full width.
- **Types** in `src/types/`, with `snake_case` fields matching the future `/api/dashboard/` response:
  - `dashboard.ts`:
    - `DashboardStats`: `total_items`, `total_collections`, `favorite_items`, `favorite_collections`
    - `Dashboard`: `stats`, `collections`, `pinned_items`, `recent_items`
  - `item.ts`: `ItemSummary` with `id`, `title`, `description`, `content`, `url`, `is_favorite`, `is_pinned`, `item_type` (`name`, `icon`, `color`), `tags` (tag names) and `updated_at` (an ISO 8601 string)
  - `collection.ts`: `DashboardCollection`, which extends the sidebar's `SidebarCollection` with `description` and `item_types` (`name`, `icon`, `color`)
- **Mock data:** a `MOCK_DASHBOARD` object in `src/lib/mockData.ts`.
  - The 6 collections use the same ids, names, counts and colours as the sidebar mock. Descriptions come from DevStash's `mock-data.ts`, and each collection's type icons come from the screenshot.
  - The 12 items come from DevStash's `mock-data.ts`. Two are pinned (useAuth Hook and API Error Handling Pattern), and Recent Items holds the 10 most recently updated.
  - Stats agree with the rest of the mock data: 85 items (the sidebar's type counts added up), 6 collections, 4 favorite items and 3 favorite collections.
- **shadcn component added with the CLI:** `card` only. The dry run shows one new file and no new packages (`cn` is already installed). If the CLI tries to add a package, stop and ask.
- **Inline styles** only for the runtime colours (borders, icon colours and tints), as the coding standards allow.

## Out of scope

- Real data, loading skeletons and the error state (step 9, with `/api/dashboard/` and TanStack Query).
- Opening an item from its card (step 19, the item drawer).
- Pinning, unpinning and favoriting (step 25).
- Editing or deleting collections from their cards (step 23).
- Syntax highlighting or content previews on cards (step 22).
- Pro badges or limits on the dashboard (step 34).

## Acceptance criteria

- [x] At http://localhost:5173/dashboard on a desktop-width window, these show inside the step 5 layout, with colours matching the DevStash screenshot:
  - the heading and subtitle
  - the 4 stats cards
  - Collections (6 cards in 3 columns)
  - Pinned (2 cards)
  - Recent Items (10 cards in 2 columns)
- [x] The stats read 85 Total Items, 6 Collections, 4 Favorite Items and 3 Favorite Collections, each with its coloured icon.
- [x] Each collection card shows its name, the star when it's a favorite, its item count, description, type icons in colour, and a left border in its dominant colour. Clicking a card shows "Not built yet" for `/collections/<id>`. "View all" goes to `/collections`.
- [x] Each item card shows the type icon in colour, title, pin and star icons where they apply, description, up to 3 tags, a relative date and a left border in the type colour.
- [x] At 768px, collections show in 2 columns. At 375px, every section is one column and nothing scrolls sideways.
- [x] Every ported file starts with the MIT notice.
- [x] `npm run test` passes, with tests for:
  - `formatRelativeDate`: today, yesterday, days, weeks, and an older date with and without the year
  - the stats values and labels
  - the collection cards, their links and "View all", the favorite star, "1 item" versus "N items", and "No collections yet."
  - the item card's details, with at most 3 tags shown
  - Pinned and Recent Items hidden when empty
  - the dashboard page showing all four sections
- [x] `npm run lint` and `npm run build` pass.

## Slices

1. **Data, dates and stats:**
   - add the shadcn `card` component
   - the types and `MOCK_DASHBOARD`
   - `formatRelativeDate` with its tests
   - `StatsCards`
   - the dashboard page with the header and stats
2. **Collections and items:**
   - `CollectionCard` and `CollectionsSection`
   - `ItemCard`, `PinnedItems` and `RecentItems`
   - wire all three sections into the dashboard page
3. **Tests and responsive check:**
   - the component and page tests listed above
   - a browser check at desktop, tablet (768px) and mobile (375px) widths

## Depends on

- 5 (done).

## References

- `context/screenshots/dashboard-ui-main.png`
- DevStash: `src/app/dashboard/page.tsx`, `src/components/dashboard/*`, `src/lib/utils/date.ts`, `src/lib/mock-data.ts`, `src/lib/constants/pagination.ts`

## Decisions (approved 2026-12-28)

1. **No "…" menu on collection cards** (Edit, Favorite, Delete) until step 23, which adds the dialogs and the API. A menu whose entries do nothing is confusing.
2. **Port the copy button on item cards.** It shows on hover and on keyboard focus, has the `aria-label` "Copy", copies the content (or the URL for links), then shows a check for 2 seconds. It uses only the browser's clipboard. If copying fails, the icon stays as it was; DevStash logs to the console, which the standards don't allow.
3. **Dates use Indian English (`en-IN`):** "15 Jan", not DevStash's "Jan 15".
4. **Mock dates count back from today** (today, yesterday, 3 days ago and so on) instead of DevStash's fixed January 2024 dates, so the dashboard shows what real use looks like. Step 9 replaces them.
