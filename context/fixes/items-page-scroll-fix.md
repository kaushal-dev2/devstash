# Items page doesn't scroll to the top on a page change

Found while loading step 19 (2026-12-29). **Fixed in step 19** (`ItemsPage.tsx` now scrolls `<main>`; a test pins it).

## What happens

On `/items/:type`, after scrolling down a long page and clicking a page link, the new page may open still scrolled down.

## What should happen

A page change starts at the top of the list, as the step 18 spec says.

## Steps to reproduce

1. Have more than 42 items of one type, so pages 1 and 2 are both full.
2. Open `/items/snippets`, scroll to the bottom, click **Next**.
3. Page 2 opens at the same scroll position.

The step 18 browser check missed it: page 2 had only 4 items, so the content was too short to stay scrolled.

## Where the problem probably is

`frontend/src/pages/ItemsPage.tsx` calls `window.scrollTo`. But the page scrolls inside `<main className="overflow-auto">` in `DashboardLayout.tsx`, not the window, so the call does nothing. Scroll the `main` element instead (for example, `document.querySelector('main')?.scrollTo({ top: 0 })`, or a ref passed down from the layout). The ItemsPage test should check that call.
