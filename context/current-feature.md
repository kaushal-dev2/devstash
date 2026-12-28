# Current Feature: Item drawer

## Status

In Progress

## Spec

`context/features/item-drawer-spec.md`

## Goals

- `GET /api/items/{id}/`: the user's own item with content type, language, collections and created date; 404 for another user's item or a bad id; a fixed number of queries
- A right-side drawer opened from any item card (dashboard and type pages): header with badges, Copy, description, content, URL, tags, collections, dates; skeleton, error and 404 states
- The card opens the drawer by click or keyboard; its Copy button only copies
- The step 18 scroll fix (`context/fixes/items-page-scroll-fix.md`)
- pytest and Vitest as the spec lists

## Slices

- [x] 1. Backend: detail endpoint, serializer, tests
- [x] 2. React: provider, hook, drawer, clickable cards, scroll fix, tests; one browser check

## Notes

- Depends on 18 (done). Track: fast.

## Last step

Spec approved; building on the fast track.
