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
