# Drawer shows a skeleton while it closes

Found in the step 23 browser check.

## What happens

When the item drawer closes (the X, Escape, clicking outside, or a collection link inside it), its content turns into the loading skeleton for the length of the slide-out animation.

## What should happen

The drawer keeps showing the item until it has slid out.

## Steps to reproduce

1. Open any item card's drawer.
2. Close it and watch the drawer as it slides away (easiest with a slowed-down animation in the browser's dev tools).

## Where the problem probably is

`ItemDrawerProvider` sets `openItemId` to null as soon as closing starts, so `useItem(null)` has no data and `ItemDrawer` renders `DrawerSkeleton`. Keep the last item id (or the last loaded item) until the sheet's `onCloseAutoFocus` / animation end, and pass `open` separately.

## Also seen (step 42, CI)

On GitHub Actions the E2E item test closed the drawer with Escape, then clicked the item's card while the drawer was still sliding out, and the drawer never reopened. Because the closing drawer loses its title, a wait for "the dialog named after the item is gone" passed too early. The test now waits until no dialog is left. A person clicking a card during the slide-out may hit the same lost click; the fix above (keep the item until the sheet has closed) should be checked against it.

