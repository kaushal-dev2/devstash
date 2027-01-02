# Current Feature: Uploads Phase 2 (frontend)

## Status

In Progress

## Spec

`context/features/uploads-phase-2-spec.md`

## Goals

- New Item dialog uploads files and images: file box (click, keyboard, drag and drop), optional title, browser checks, server errors under the box, own messages for 429 and `storage_full`
- `src/api/client.ts` sends `FormData` and stays the only file that calls `fetch`
- `/items/images` gallery and `/items/files` list, with New buttons and the "Experimental" notice (also in the dialog)
- "Deletes in X min" badge on cards, rows and the drawer; an upload that expires on screen disappears without a reload
- Drawer: image preview, file details, Download instead of Copy; edit form without Content
- E2E upload test, browser check at desktop and mobile widths, one real upload on the live site after the deploy

## Slices

- [x] 1. Upload from the dialog
- [x] 2. Pages and expiry: gallery, file list, notice, badges, refetch on expiry
- [x] 3. Drawer and wrap-up: preview, Download, edit form, E2E, browser check

## Notes

- Track: **gated**. Each slice: plan, my approval, build, stop with a proposed commit.
- Depends on 30 (done). Frontend only: if a backend change is needed, stop and ask. Pro gating is step 34.
- Decisions (2027-01-02): no tags or collections in the upload dialog; only images previewed; spinner, no progress bar; the file is sent on Create; no new package.

## Last step

Reviewed and nits fixed. Next: /feature explain, then /feature complete.
