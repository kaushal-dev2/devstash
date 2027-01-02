# Current Feature: Homepage

## Status

In Review

## Spec

`context/features/homepage-spec.md`

## Goals

- The DevStash homepage in place of the placeholder: top bar, hero, features, AI (coming soon), pricing, last call, footer
- Prices and limits from the API, in rupees
- Only true claims and working links
- Account buttons that fit signed-out and signed-in visitors
- Movement that respects "reduce motion"; works on phones and by keyboard

## Slices

- [x] 1. The page: all sections, phone menu, pricing, footer
- [x] 2. Pictures and movement: drifting icons, dashboard preview, fade-ins, browser check

## Notes

- Track: fast. Spec approved 2027-01-02 with all seven decisions; the AI section stays, marked "Coming soon".
- Depends on 11 and 34 (done).
- No new package, backend change or migration.

## Last step

Slices 1 and 2 committed. Browser check, then review.
