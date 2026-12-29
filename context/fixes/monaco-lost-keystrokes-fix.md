# Monaco can lose keystrokes when typing fast

**Status: fixed on 2026-12-29** (`fix/monaco-lost-keystrokes`). See "Result" at the end.

Found in step 28 (E2E tests), 2026-12-29. Not fixed there: it belongs to the editors (step 22).

## What happens

Typing quickly into the code editor (New Item, or edit mode in the drawer) can drop characters. The Playwright item test typed `const answer = 42` and the editor ended up with `c answer = 42`, `cer = 42` or `const answer =42`. This happened:

- with instant typing, and once at 50 ms per key (20 keys a second, a fast typist's burst);
- on this Windows machine with two Django and two Vite dev servers running, so React was slower than usual.

It hasn't been reproduced by hand yet.

## Likely cause

`MonacoEditor.tsx` passes Monaco a controlled `value` that comes back through React state on every change:

1. A key changes the editor, and `onChange` sends the new text up to the form.
2. The form re-renders a moment later and passes that text back as `value`.
3. If another key landed in between, `@monaco-editor/react` sees `value` differ from the editor's text and writes the older `value` into the editor, losing the newer key.

## Possible fix (needs a spec)

- Make the editable editor uncontrolled: `defaultValue` plus `onChange`, and set the value only when the item changes (for example with a `key` on the item id). Keep `value` for read-only viewing.
- Then switch `frontend/e2e/items.spec.ts` back from `keyboard.insertText` to typing key by key, as a regression test.

## Cause confirmed (2026-12-29)

`@monaco-editor/react` 4.7.0 has a `useEffect` on the `value` prop. When the editor isn't read-only and `value !== editor.getValue()`, it replaces the whole text with `value` (`executeEdits` over the full range). Passive effects run after the browser paints, so a key pressed between React rendering one key's value and that effect running gets overwritten by the older text. The E2E failures above reproduced it three times.

## Fix plan (for approval)

Track: fast, one slice, on `fix/monaco-lost-keystrokes`.

- **`frontend/src/components/items/MonacoEditor.tsx`:**
  - Always pass `defaultValue={value}`.
  - Pass `value` only when `readOnly`.
  - Editable editors are then uncontrolled: Monaco's text is the source of truth and `onChange` only reports it.
  - This is safe because a form's content changes only from the editor itself. New Item remounts on every opening; the edit form mounts with the item's content; switching a note to a snippet remounts the editor with the current text.
  - The read-only drawer keeps following the item, for example after an edit is saved.
- **Test stub:** `frontend/src/test/setup.ts` stands in for Monaco with a textarea that reads `value`. It will also take `defaultValue` (as an uncontrolled textarea, like the real editor), and record its props so tests can check them.
- **Unit test** (`MonacoEditor.test.tsx`, new): using that stub, check that:
  - an editable editor gets `defaultValue` and no `value`;
  - a read-only one gets `value`;
  - `onChange` still reports the text.
- **Regression test:** `frontend/e2e/items.spec.ts` goes back to typing key by key (`keyboard.type`, no delay), the way that lost characters. Run it 5 times with the dev servers also running, as when the bug showed.
- **Docs:**
  - Drop the `insertText` note from `coding-standards.md`'s E2E section; keep "wait for focus".
  - Mark this note fixed.

**Out of scope:** the Markdown editor (a plain textarea, not affected); Monaco options and preferences (S9).

## Result

- **The fix:** `MonacoEditor.tsx` passes `defaultValue={value}`, and `value` only when read-only. The editable editor keeps its own text, and the form only hears about changes.
- **The unit test is the real guard.** `MonacoEditor.test.tsx` changes the text, then re-renders with the older value, as a slow form render would. On the old code it fails; on the fix it passes. The test stub in `setup.ts` takes `defaultValue` and marks whether it was used controlled (`data-controlled`).
- **The E2E test types key by key again,** and passed 5 runs in a row with the dev servers also running. It isn't a dependable guard, though: with the old code put back, it passed 4 runs in a row too, because the race depends on how busy the machine is. Keep it as a realistic check; rely on the unit test.
- **Checks:** 377 Vitest (2 new), lint, build, 3 Playwright tests.
- **Not checked by hand** in the browser beyond the E2E runs, which drive the real editor in Chromium.

