# Dashboard layout

Roadmap step 5.

## Why

Every signed-in page (dashboard, item lists, collections, favorites, settings) sits inside the same frame: a top bar, a sidebar with item types and collections, and a drawer on small screens. This step ports that frame from DevStash on mock data, so later steps only fill in the main area.

## Spec sections to read

- `project-overview.md`: UI/UX Guidelines (Layout, including the viewport table), Frontend (Routes, What to port from DevStash), Data Model (`ItemType` and `Collection` only), API Design (the `/api/item-types/` and `/api/dashboard/` rows)

## Requirements

- **Port these DevStash files** from `03. devstash-final/devstash-final/src/components/`:

  | DevStash file | New file |
  | --- | --- |
  | `layout/dashboard-layout.tsx` | `src/components/layout/DashboardLayout.tsx` |
  | `layout/top-bar.tsx` | `src/components/layout/TopBar.tsx` |
  | `layout/sidebar.tsx` | `src/components/layout/Sidebar.tsx` |
  | `layout/sidebar-nav.tsx` | `src/components/layout/SidebarNav.tsx` |
  | `layout/mobile-sidebar.tsx` | `src/components/layout/MobileSidebar.tsx` |
  | `layout/user-menu.tsx` | `src/components/layout/UserMenu.tsx` |
  | `shared/user-avatar.tsx` | `src/components/shared/UserAvatar.tsx` |
  | `lib/constants/item-types.ts` | `src/lib/itemTypes.ts` |

- **Rewiring while porting:**
  - `next/link` becomes React Router's `Link`, or `NavLink` for sidebar links so the active page is highlighted and gets `aria-current="page"`.
  - `usePathname` is no longer needed.
  - Remove `"use client"`.
  - Use named exports.
  - Each ported file starts with the MIT notice (see Decisions).
- **One navigation list:** DevStash repeats the types and collections markup in `sidebar.tsx` and `sidebar-nav.tsx`. Here `SidebarNav` holds it once, with a `collapsed` prop. The desktop `Sidebar` and the mobile drawer both use it.
- **Route layout:** `DashboardLayout` is a layout route with an `<Outlet />`. `/dashboard` renders inside it. `/` and "Page not found" stay outside it.
- **"Not built yet" page:** the app paths that later steps build render a small `NotBuiltPage` inside the layout, so the sidebar stays visible: `/items/:type`, `/collections`, `/collections/:id`, `/favorites`, `/profile`, `/settings` and `/upgrade`. It shows "Not built yet" and a link back to the dashboard. Each later step replaces its own route.
- **Top bar:**
  - Menu button on screens narrower than 1024px.
  - Logo linking to `/dashboard`.
  - Search box showing "Search items..." and `Ctrl K`, display only. The palette comes in step 26.
  - Upgrade link to `/upgrade`.
  - Favorites link to `/favorites`.
  - "New Collection" and "New Item" buttons, display only; the dialogs come in steps 20 and 23. On mobile these become one "+" menu.
- **Sidebar:**
  - Collapse button: 256px wide open, 64px collapsed (icons only, with the name as a `title`).
  - **Types:** the 7 system types, each with its lucide icon in its colour, a count, and a link to `/items/<type>s`. Files and Images get a "PRO" badge.
  - **Collections** (the section can collapse): favorites with a star, recent collections with a coloured dot, and a "View all collections" link to `/collections`.
  - **User area at the bottom:** avatar with initials, name and email, opening a menu with Profile, Settings and Sign out. Sign out is display only until step 12.
- **Mobile drawer:** below 1024px the sidebar is a left-side shadcn `Sheet` opened by the menu button. Clicking any link in it closes it.
- **Responsive behaviour** as in the overview's viewport table:
  - desktop (≥1024px): sidebar visible
  - tablet (768–1023px): drawer
  - mobile (<768px): drawer and a compact top bar
- **Mock data** in `src/lib/mockData.ts`, with types in `src/types/`:
  - `itemType.ts`: `id`, `name`, `icon`, `color`, `is_system`, `count`
  - `collection.ts`: `id`, `name`, `item_count`, `is_favorite`, `dominant_color`
  - `user.ts`: `email`, `name`
  - Field names are `snake_case`, matching the future API, so step 9 swaps the source without renaming fields. Values come from DevStash's `mock-data.ts`.
- **Accessible icon buttons:** every button that shows only an icon (menu, collapse, search on mobile, "+") gets an `aria-label`. DevStash's buttons have none.
- **shadcn components added with the CLI:** `sheet`, `dropdown-menu`, `separator`, `badge` and `avatar`. No other new packages. If the CLI tries to add one, stop and ask.
- **Dashboard page:** keeps a placeholder: the heading "Dashboard", the subtitle "Your developer knowledge hub", and a note that the content comes in step 6.

## Out of scope

- Dashboard content: stats, collection cards, pinned and recent items (step 6).
- Real data from the API (step 9). This step uses only `mockData.ts`.
- The search palette (step 26), and the New Item and New Collection dialogs (steps 20 and 23).
- Sign in, sign out, the real user and `RequireAuth` (step 12). Pro status from `/api/me/` (steps 15 and 34): the Upgrade link always shows for now.
- The item drawer (step 19) and editor preferences (step 27), which DevStash's layout also wraps.
- Remembering the collapsed state between visits, and a light theme.

## Acceptance criteria

- [x] At http://localhost:5173/dashboard on a desktop-width window, the top bar, the sidebar and the dashboard placeholder show, and the colours match the DevStash screenshot.
- [x] The sidebar lists the 7 types with icons, colours and counts; Files and Images show "PRO".
- [x] The sidebar lists favorite and recent collections, plus "View all collections", and the Collections section collapses and expands.
- [x] The collapse button shrinks the sidebar to icons only and back.
- [x] Below 1024px the sidebar is hidden. The menu button opens it as a drawer, and clicking a link closes the drawer.
- [x] Below 768px the top bar is compact: logo icon, search icon, and one "+" menu.
- [x] The user menu opens and shows Profile, Settings and Sign out.
- [x] Clicking a sidebar link such as Snippets shows "Not built yet" inside the layout, with that link highlighted.
- [x] Every ported file starts with the MIT notice.
- [x] `npm run test` passes, with tests for:
  - the layout around `/dashboard`
  - the types and their links
  - the collections and their links
  - collapsing the sidebar
  - the drawer opening and closing on link click
  - the active link getting `aria-current="page"`
- [x] `npm run lint` and `npm run build` pass.

## Slices

1. **Frame and top bar:**
   - add the shadcn components
   - types, mock data and `itemTypes.ts`
   - `UserAvatar`
   - `DashboardLayout` as the layout route around `/dashboard`, plus the `NotBuiltPage` routes
   - the full `TopBar`
   - a plain placeholder where the sidebar goes
2. **Sidebar and drawer:**
   - `SidebarNav` (types, collections)
   - the collapsible desktop `Sidebar` with `UserMenu`
   - `MobileSidebar`
   - wire the menu button
3. **Tests and responsive check:**
   - the tests listed above
   - a browser check at desktop, tablet (768px) and mobile (375px) widths

## Depends on

- 3 (done).
- Phase gate: step 4 (your approval of the overview, roadmap and standards) must be done before `start`.

## References

- `context/screenshots/dashboard-ui-main.png`
- DevStash: `src/components/layout/*`, `src/components/shared/user-avatar.tsx`, `src/lib/constants/item-types.ts`, `src/lib/mock-data.ts`

## Decisions (approved 2026-12-28)

1. **Port DevStash's final code, not the screenshot.** The logo is in the top bar, and the sidebar has a "Navigation" header with the collapse button. The screenshot is the reference for colours and spacing only, and the phase 2 gate reads "matches the DevStash app".
2. **Unbuilt pages show `NotBuiltPage` inside the layout** (see Requirements), not the full-screen "Page not found".
3. **MIT notice:** every ported file starts with `// Adapted from DevStash by Brad Traversy, MIT License.`
