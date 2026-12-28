# Current Feature: Editors

## Status

In Progress

## Spec

`context/features/editors-spec.md`

## Goals

- Monaco code editor (CDN, pinned 0.55.1, lazy) for snippets and commands: editable in the form, read-only in the drawer
- Language picker of 26 languages; unknown older values kept; Plain Text saves empty
- Markdown Write/Preview editor for notes and prompts; formatted view in the drawer; no raw HTML; links in a new tab
- Main bundle no bigger than 628 kB
- Vitest as the spec lists

## Slices

- [x] 1. Code editor: packages, CodeEditor, language picker, form fields and drawer view, tests
- [x] 2. Markdown editor: packages, MarkdownEditor and MarkdownView, typography, tests; one browser check

## Notes

- Depends on 21 (done). Track: fast.
- Main bundle before this step: 636 kB (197 kB gzipped), measured on main after step 21.

## Last step

Spec approved; building on the fast track.
