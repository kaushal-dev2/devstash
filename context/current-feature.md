# Current Feature: CI (GitHub Actions)

## Status

In Progress

## Spec

`context/features/ci-spec.md`

## Goals

- `.github/workflows/ci.yml` on every push and on pull requests into main
- Jobs: backend (Ruff, format, migrations check, pytest on Postgres 18), frontend (lint, Vitest, build), e2e (Playwright after both pass)
- Fake values in the workflow, no GitHub secrets, never Neon
- Docs: coding-standards CI section, CLAUDE.md pointer; badge URL in findings

## Slices

- [x] 1. Unit checks: backend and frontend jobs, pushed and green
- [ ] 2. E2E and docs: e2e job, docs, failing-check test and revert

## Notes

- Depends on 28 (done). Track: fast. Pushing `feature/ci` approved with the spec; merging and pushing main still need a yes.

## Last step

Spec approved; building on the fast track.
