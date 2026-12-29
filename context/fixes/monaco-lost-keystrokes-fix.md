# Monaco can lose keystrokes when typing fast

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
