# Current Feature: Plans and Limits

## Status

In Progress

## Spec

`context/features/plans-limits-spec.md`

## Goals

- Free plan limits enforced on the server: 50 items and 3 collections, creating only; Pro is unlimited
- Files and images open to everyone and not counted
- `GET /api/me/` (plan and usage) and the public `GET /api/billing/plans/`
- `/upgrade` page with plans, prices and usage from the API
- The limit message with an "Upgrade to Pro" link in both New dialogs; no PRO badges in the sidebar

## Slices

- [x] 1. Backend: plans, limits, both endpoints, docs
- [ ] 2. Frontend: usage, `/upgrade`, limit message, badges, browser check

## Notes

- Track: fast. Spec approved 2027-01-02 with all five decisions.
- Depends on 13 and 31 (done).
- No new package, migration or environment variable.

## Last step

Slice 1 built and committed (457 pytest). Building slice 2.
