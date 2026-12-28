# Current Feature: Dashboard layout

## Status

In Review

## Spec

`context/features/dashboard-layout-spec.md`

## Goals

- Port DevStash's top bar, sidebar, mobile drawer, user menu and avatar into `src/components/layout/` and `src/components/shared/`, with the MIT notice on each ported file
- `DashboardLayout` as a layout route around `/dashboard`; unbuilt app paths show `NotBuiltPage` inside it
- Top bar: menu button below 1024px, logo, display-only search, Upgrade and Favorites links, display-only New Collection and New Item buttons (one "+" menu on mobile)
- Collapsible sidebar (256px ↔ 64px) with the 7 types (icons, colours, counts, PRO on Files and Images), favorite and recent collections, "View all collections" and a user menu
- One `SidebarNav` shared by the desktop sidebar and the mobile `Sheet` drawer, which closes on link click
- Mock data in `src/lib/mockData.ts` with `snake_case` types in `src/types/`
- `aria-label` on every icon-only button
- Tests for layout, types, collections, collapse, drawer and active link; lint and build pass

## Slices

- [x] 1. Frame and top bar
- [x] 2. Sidebar and drawer
- [x] 3. Tests and responsive check

## Notes

- Depends on step 3 (done).
- Phase gate passed: step 4 approved and marked done on 2026-12-28.
- Decisions: port DevStash's final code, not the screenshot; `NotBuiltPage` for unbuilt paths; MIT notice `// Adapted from DevStash by Brad Traversy, MIT License.`
- New shadcn components only (sheet, dropdown-menu, separator, badge, avatar). Stop and ask if the CLI tries to add a package.
- shadcn add brought no new packages (only `cn`, already installed); `package.json` unchanged.
- The top bar's compact breakpoint is `md` (768px), not DevStash's `sm` (640px), to match the overview's viewport table.
- `UserAvatar` moved to slice 2, where the sidebar first uses it.
- After switching branches with Vite running, restart the dev server: the merge recreated `frontend/` and Vite came back without the `@/` alias.
- One `UserMenu` (button + menu) is shared by the desktop sidebar and the drawer; DevStash repeated it. Collections fold in the drawer too.
- Collapsed sidebar: type links keep a hidden label and a `title`, so they still have a name; collections and the user details hide.
- "View all collections" uses `end`, so it isn't highlighted on `/collections/:id`.
- Fixed in the top bar during the tablet check: the search box shrinks and truncates, and `Ctrl K` shows only from 1024px (it wrapped at 768px).
- 13 new tests (41 in total). `src/test/setup.ts` adds a `ResizeObserver` stand-in because jsdom has none and Radix menus need it. Menus open in tests with the keyboard (Enter), so `@testing-library/user-event` wasn't needed.
- Deliberate breaks caught: drawer links not closing the drawer (1 test), "View all collections" without `end` (1 test).
- Sidebar background is `bg-card` (one shade lighter than the page), as in DevStash's final code; the older screenshot shows it near-black.

## Last step

All three slices committed. Next: `review`.
