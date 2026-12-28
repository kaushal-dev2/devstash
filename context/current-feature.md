# Current Feature: Items list by type

## Status

In Progress

## Spec

`context/features/item-list-spec.md`

## Goals

- `GET /api/items/?type=&page=`: the user's items of one type, pinned first, pages of 21 with `total_pages`, a fixed number of queries
- Missing or unknown `type` gives 400; another user's items and types never show
- `/items/:type` page: header with icon, name and count; card grid; empty, loading, error and past-the-end states; unknown type shows "Page not found"
- Pagination ported from DevStash, page in the URL (`?page=2`)
- pytest (owner, signed out, other user, bad type, order, paging, queries) and Vitest (hook, page states, pagination)

## Slices

- [x] 1. Backend: list endpoint, pagination class, tests
- [x] 2. React: hook, page, pagination, route, tests; one browser check

## Notes

- Depends on 12 (done). Track: fast.

## Last step

Spec approved; building on the fast track.
