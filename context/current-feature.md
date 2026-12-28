# Current Feature: Dashboard API with real data

## Status

In Progress

## Spec

`context/features/dashboard-api-spec.md`

## Goals

- `GET /api/dashboard/`, `/api/item-types/` and `/api/collections/sidebar/`, signed-in users only, each returning only the user's data, in the shapes of the existing TypeScript types
- Queries in `stash/services.py` (each takes the user), output serializers, thin views with `@extend_schema`
- A fixed number of queries per endpoint, checked by tests
- DEBUG-only dev sign-in page at `/api/dev-auth/` (DRF's login view) until step 12
- Frontend hooks `useDashboard`, `useItemTypes`, `useSidebarCollections`; dashboard and sidebar on real data, with loading and signed-out states
- The app stops importing mock data except `MOCK_USER`; `mockData.ts` stays as test data
- Tests per endpoint (owner, signed out, other user, empty account, query count) and for the hooks and dashboard states; all checks pass

## Slices

- [x] 1. Item types and sidebar collections API
- [ ] 2. Dashboard API
- [ ] 3. Frontend on real data

## Notes

- Depends on steps 6 and 7 (done); step 8's demo data to check against.
- Decisions (approved 2026-12-28): dev sign-in at `/api/dev-auth/` when DEBUG is on; `/api/collections/sidebar/` (add to the overview's API table at completion); recent items leave out pinned ones; DevStash's limits (6, 10, all pinned, 5 + 3).

## Last step

Slice 1 built: /api/item-types/ and /api/collections/sidebar/, dev sign-in page, 15 tests (101 total). Waiting for commit.
