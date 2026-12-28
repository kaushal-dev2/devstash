# Current Feature: Item edit and delete

## Status

In Progress

## Spec

`context/features/item-edit-delete-spec.md`

## Goals

- `PATCH /api/items/{id}/`: edit title, description, content, URL, language and tags with create's rules; type fixed; tags replaced when sent; 200 with the drawer's shape
- `DELETE /api/items/{id}/`: permanent, 204; tags and collections stay
- 404 and no change for another user's item
- Drawer edit mode (shared form fields with the New Item dialog), Save and Cancel, field errors, toast
- Delete behind a confirm dialog; toast; the drawer closes; lists, dashboard and counts refresh
- pytest and Vitest as the spec lists

## Slices

- [x] 1. Backend: update serializer, update_item service, update and destroy actions, tests
- [ ] 2. React: shared form fields, edit mode, delete dialog, hooks, tests; one browser check

## Notes

- Depends on 20 (done). Track: fast.

## Last step

Spec approved; building on the fast track.
