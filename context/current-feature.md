# Current Feature: Item create

## Status

In Progress

## Spec

`context/features/item-create-spec.md`

## Goals

- `POST /api/items/`: text types and links, type by name (no file or image yet), server-set content type, unused fields cleared, 201 with the drawer's shape
- Tags as names under the signed-in user only: trimmed, lowercased, deduplicated, reused, at most 20 of 50 characters; created in one transaction with the item
- New Item dialog with fields per type, field and general errors, "Creating…", a success toast; opened from the top bar, the mobile menu and the items page header
- After a create: item lists, dashboard and sidebar counts refresh
- pytest and Vitest as the spec lists

## Slices

- [x] 1. Backend: write serializer, create_item service, create action, tests
- [ ] 2. React: sonner, dialog, hook, open buttons, tests; one browser check

## Notes

- Depends on 19 (done). Track: fast. New npm package `sonner` approved with the spec.

## Last step

Spec approved; building on the fast track.
