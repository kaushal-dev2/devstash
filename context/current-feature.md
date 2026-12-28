# Current Feature: Collections

## Status

In Progress

## Spec

`context/features/collections-spec.md`

## Goals

- `/api/collections/`: list (21 per page, counts, type summaries), detail, create, PATCH, DELETE (items kept), `options`; 404 for another user's
- `/api/items/?collection=`; exactly one of type or collection
- `collection_ids` on item create and edit: own collections only; sent → replace, left out → keep; touches `updated_at`
- `/collections` and `/collections/:id` pages; New, Edit and Delete dialogs; top bar New Collection works
- Collection picker in New Item and edit mode; drawer links to collections
- pytest and Vitest as the spec lists

## Slices

- [x] 1. Backend: collection viewset, serializers, services, `?collection=`, `collection_ids`, tests
- [ ] 2. React collections: types, hooks, two pages, three dialogs, top bar, tests
- [ ] 3. React picker: picker in item forms, drawer links, invalidations, tests; one browser check

## Notes

- Depends on 18, 21 (done). Track: fast.

## Last step

Spec approved; building on the fast track.
