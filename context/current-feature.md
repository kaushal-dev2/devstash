# Current Feature: Uploads Phase 1 (backend)

## Status

In Review

## Spec

`context/features/uploads-phase-1-spec.md`

## Goals

- Research first: `docs/file-storage-plan.md` answers the nine questions, with sources, and is approved before any code
- `StoredFile` behind `FileStorage` / `PostgresFileStorage`; item lists never load file bytes
- 1-hour expiry; one shared filter hides expired items everywhere; purge on upload and `purge_expired_files`
- `POST /api/uploads/`: 3 MB, type from content on a per-type allow-list (no SVG), 200 MB total (`storage_full`), 10 per hour
- `GET /api/items/{id}/download/`: owner only, attachment for non-images, nosniff and the researched headers
- Full tests (owner, 403, 404, 400, disguised files, cap, throttle, expiry, purge, headers); manual check with real files

## Slices

- [x] 1. Research: `docs/file-storage-plan.md` (docs only)
- [x] 2. Storage and expiry: model, migration, storage interface, shared filter, purge
- [x] 3. Upload endpoint
- [x] 4. Download endpoint, file fields; manual check

## Notes

- Track: **gated**. Each slice: plan, my approval, build, stop with a proposed commit.
- Depends on 21 (done). Backend only; UI is step 31. Pro gating is step 34.
- Plan: `docs/file-storage-plan.md`. No new package: hand-written signature checks.
- Findings for the spec (slice 4): FileResponse's basename() splits on `\` on Windows (uploads are cleaned of slashes, Vercel is Linux); curl on Windows sends a non-ASCII file name in the system code page, so Django sees no file ("No file was submitted"); UTF-8 names from browsers round-trip (`filename*=utf-8''…`).
- Decisions (2026-12-29): A, upload throttle counts the user's uploads in the database (coding-standards exception); B, no scheduled purge (purge on upload and by command); C, update `project-overview.md` File Storage in slice 2.

## Last step

All four slices committed. Status In Review; next: /feature review.
