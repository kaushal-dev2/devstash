# Markdown editor test can time out in the full Vitest run

Found in step 30, slice 3 (2026-12-29), while running `npm run test`.

## What happens

One test in `src/components/items/MarkdownEditor.test.tsx` failed once after 5,137 ms, just over Vitest's default 5-second test timeout. The next full run passed (377 of 377), and the file passed every time on its own, with and without the step 30 changes.

## What should happen

The test passes every run, however busy the machine is.

## Steps to reproduce

1. In `frontend/`, run `npm run test` a few times on a busy machine.
2. Watch for a timeout in `MarkdownEditor.test.tsx`.

## Where the problem probably is

The Write/Preview test renders markdown (and maybe lazy-loads the preview), which is slow when all 62 test files run in parallel. Options: find what is slow in that test (a lazy import, waiting for something that never appears), or give that one test a longer timeout. CI runs the same suite, so a flake there would show as a red run.

## Seen again

- Step 38 (2027-01-02): `ItemDrawer.test.tsx` ("shows a note as formatted Markdown") timed out at 5 s in one full run, with the dev servers and a browser check running. The next full run passed (473 of 473). It also renders Markdown, so a fix should cover both files.
