# Current Feature: Dashboard content

## Status

In Review

## Spec

`context/features/dashboard-content-spec.md`

## Goals

- Port DevStash's stats cards, collections section and card, item card, Pinned and Recent Items into `src/components/dashboard/`, and `formatRelativeDate` into `src/lib/format.ts`, with the MIT notice on each ported file
- Dashboard page: heading and subtitle, 4 stats cards (85 items, 6 collections, 4 favorite items, 3 favorite collections), Collections (up to 6 cards and "View all"), Pinned, Recent Items (up to 10)
- Collection cards link to `/collections/<id>`; item cards show type icon, title, pin and star, description, up to 3 tags, relative date and a copy button
- Pinned and Recent Items hide when empty; Collections shows "No collections yet."
- Grids: stats 1/2/4, collections 1/2/3, items 1/2/2 columns at mobile/tablet/desktop
- `snake_case` types matching the future `/api/dashboard/`, and `MOCK_DASHBOARD` consistent with the sidebar mock
- Tests for dates, stats, collections, item cards, empty sections and the page; lint and build pass

## Slices

- [x] 1. Data, dates and stats
- [x] 2. Collections and items
- [x] 3. Tests and responsive check

## Notes

- Depends on step 5 (done). Phase 2 gate passed with step 4.
- Decisions (approved 2026-12-28): no "…" menu on collection cards until step 23; port the copy button; dates in `en-IN` ("15 Jan"); mock dates count back from today.
- New shadcn component: `card` only. The dry run showed one new file and no new packages. Stop and ask if the CLI tries to add one.
- Item cards don't open anything yet: the item drawer is step 19.
- Restart Vite after switching branches.
- `formatRelativeDate` keeps DevStash's 24-hour blocks for "Today" (approved with the slice 1 plan).
- Mock collections are defined once in `mockData.ts` and shared by the sidebar and the dashboard; mock stats are counted from the rest of the mock data.
- Stats colours are fixed, so they are Tailwind classes (`bg-[#3b82f6]/12 text-[#3b82f6]`), not inline styles.
- Vega's `CardContent` is a column by default; cards add `flex-row` where DevStash's are rows.
- Collection cards are real links with a short `aria-label` (name, plus "(favorite)"). Item cards' pin and star have hidden text.
- `ItemCard` renders its type icon with `createElement`: the `react-hooks/static-components` lint rule rejects a looked-up component used as `<Icon />` outside a map.
- Copy is checked in the browser with the clipboard stubbed in the page, so the real clipboard is untouched.
- 16 new tests (64 in total). Copy tests replace `navigator.clipboard` with a `vi.fn()` per test (jsdom has none).
- Deliberate breaks caught: no 3-tag limit (1 test), Pinned shown when empty (1 test).
- Measured: 768px gives 2 columns for stats, collections and items; 375px gives 1 column everywhere and nothing wider than the screen.

## Last step

All three slices committed. Next: `review`.
