# Current Feature: Favorites and Pins

## Status

In Progress

## Spec

`context/features/favorites-pins-spec.md`

## Goals

- `POST` toggle-favorite and toggle-pin on items, toggle-favorite on collections; `updated_at` unchanged; 404 for another user's
- `GET /api/favorites/`: every favorite item and collection, newest first, 4 queries
- Drawer Favorite and Pin buttons and the collection page star, optimistic with rollback, toasts
- `/favorites` page: Items and Collections sections, compact rows, client-side sorting, empty and loading states
- pytest and Vitest as the spec lists

## Slices

- [x] 1. Backend: toggle actions, favorites endpoint, services, tests
- [x] 2. React toggles: hooks, drawer buttons, collection star, invalidations, tests
- [ ] 3. Favorites page: sortable sections and rows, route, tests; one browser check

## Notes

- Depends on 21, 23 (done). Track: fast.

## Last step

Spec approved; building on the fast track.
