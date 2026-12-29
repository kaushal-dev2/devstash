# Current Feature: Global Search

## Status

In Progress

## Spec

`context/features/global-search-spec.md`

## Goals

- `GET /api/search/?q=`: items by title, description, content, URL, tags and type; collections by name and description; title matches first; 10 items, 5 collections; previews; 4 queries
- Ctrl+K / Cmd+K command palette (`cmdk`), also opened from the top bar; 2-character minimum, 200 ms debounce
- Items open the drawer, collections open their page; Ctrl+K inside Monaco is left alone
- pytest and Vitest as the spec lists

## Slices

- [x] 1. Backend: search endpoint, service, serializers, tests
- [ ] 2. React palette: cmdk, hooks, palette, provider, shortcut, top bar, tests; one browser check

## Notes

- Depends on 23 (done). Track: fast. New package `cmdk` approved with the spec.

## Last step

Spec approved; building on the fast track.
