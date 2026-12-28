# Editors

Roadmap step 22. Track: fast (from the roadmap).

## Why

Code and notes are edited in plain text boxes and shown as raw text. Snippets and commands should get a real code editor with syntax highlighting and a language picker. Notes and prompts should be written in Markdown and shown formatted. This step ports DevStash's two editors (MIT) into the New Item dialog, the drawer's edit mode and the drawer's view.

## Spec sections to read

- `project-overview.md`:
  - Scope (B. Items: editors)
  - UI/UX Guidelines (drawer, code display)
- `coding-standards.md`: General (ask before new packages), React (one job per component), Tailwind v4 (`@plugin`, no config file), Testing (mock what jsdom can't run)

## Requirements

Frontend only. No backend change: `language` stays free text, up to 30 characters.

### Code editor (snippets and commands)

- **Monaco,** through `@monaco-editor/react`, in `components/items/CodeEditor.tsx`.
- **Header,** adapted from DevStash's `EditorHeader`:
  - three window dots
  - the language name
  - a Copy button
- **Editable** in the New Item dialog and edit mode. **Read-only** in the drawer's view, where it replaces the `<pre><code>` block.
- **Height** follows the content, between 100 and 400 pixels. After that the editor scrolls.
- **Fixed settings:** the `vs-dark` theme, font size 14, tab size 2, word wrap on, no minimap. User preferences come in S9.
- **Language mapping:** stored names map to Monaco's own (`bash`, `sh`, `zsh` → `shell`; `js` → `javascript`; `ts` → `typescript`; `yml` → `yaml`; `md` → `markdown`). An unknown name shows as plain text.
- **While Monaco loads,** a skeleton of the same height shows. If it can't load (offline, or the CDN is blocked), the content still shows as plain text.

### Language picker

- **The Language text box becomes a Select** with DevStash's 32 languages (Plain Text, JavaScript, TypeScript, Python, … PowerShell).
- **The stored value is the lowercase id** (`typescript`, `bash`), as now.
- **Plain Text saves an empty language.**
- **An item whose language isn't in the list** (typed before this step) keeps it: the value is added to the list for that item.
- **The editor's highlighting follows the picker as you change it.**

### Markdown editor (notes and prompts)

- **In the New Item dialog and edit mode:** a box with **Write** and **Preview** tabs, adapted from DevStash's `MarkdownEditor`.
  - **Write** is a plain monospace textarea that grows with the text, from 200 to 400 pixels.
  - **Preview** shows the formatted Markdown, or "Nothing to preview".
- **In the drawer's view:** the content is shown formatted, replacing the plain wrapped text. The header shows "Markdown" and a Copy button.
- **Rendering:**
  - `react-markdown` with `remark-gfm` (tables, task lists, strikethrough)
  - styled with Tailwind's typography plugin (`prose prose-invert`)
  - **raw HTML in the Markdown is never rendered** (react-markdown's default), so a note can't inject a script
  - **links open in a new tab** with `rel="noopener noreferrer"`

### Loading the editors only when needed

- **`CodeEditor` and the Markdown view load lazily** (`React.lazy` with a skeleton), so the main bundle doesn't grow. Step 20's build warning is about the main bundle being over 500 kB.
- **Monaco itself comes from the jsDelivr CDN** (decision 1). Its version is pinned to the one `@monaco-editor/loader` 1.7.0 uses: `monaco-editor@0.55.1`.

## Out of scope

- Editor preferences: theme, font size, tab size, minimap (S9)
- The AI Explain and Optimize buttons (S11 and S2)
- IntelliSense, error squiggles and formatting (Monaco's language workers aren't loaded from the CDN for these)
- A "discard changes?" prompt when leaving edit mode (noted in step 21)
- Code-splitting the routes, which is a separate fix for the bundle warning

## Acceptance criteria

- [ ] New snippet: pick TypeScript, type code in Monaco with highlighting, then save. The drawer shows it highlighted and read-only with the language in the header, and Copy works (covered by a unit test; the browser pane blocks the clipboard).
- [ ] Edit a command: change the language to Bash and see the highlighting change. Cancel keeps the old content.
- [ ] New note: write Markdown with a heading, a list, a table and a link, check Preview, then save. The drawer shows it formatted, and the link opens in a new tab.
- [ ] A `<script>` or `<img onerror>` in a note shows as text and never runs.
- [ ] A link and its URL field are unchanged.
- [ ] The production build's main bundle is no bigger than before this step (628 kB); the editors are in separate chunks.
- [ ] Vitest (Monaco mocked as a textarea):
  - `monacoLanguage` mapping
  - the language list, including an unknown value being kept
  - `CodeEditor` (value, change, read-only, header)
  - `MarkdownEditor` (tabs, preview, empty preview, no raw HTML, links get `target` and `rel`)
  - `ItemFormFields` per type (code editor and picker for snippet and command, markdown for note and prompt)
  - the drawer view (code for snippets, markdown for notes)
  - the New Item dialog and edit form still pass

## Slices

1. **Code editor:** packages, `CodeEditor`, the language picker, wired into the form fields and the drawer view, plus tests.
2. **Markdown editor:** packages, `MarkdownEditor` and `MarkdownView`, typography, wired in, plus tests; then one browser check of the whole feature.

### Slice 1 plan: code editor

| File | Change |
| --- | --- |
| `package.json`, `package-lock.json` | Add `@monaco-editor/react` ^4.7.0 (MIT). npm also installs its peer `monaco-editor` (MIT, about 80 MB in `node_modules`). Only its types are imported, so none of it reaches the bundle. |
| `lib/languages.ts` (new) | `LANGUAGES` (DevStash's 32: `{ value, label }`, with `plaintext` saved as `''`), `languageOptions(current)` (adds an unknown current value), `monacoLanguage(name)` (the alias map), `languageLabel(name)` |
| `components/items/EditorHeader.tsx` (new) | Adapted from DevStash: dots or tabs, the label, optional extra buttons, Copy through `useCopy` |
| `components/items/CodeEditor.tsx` (new) | `@monaco-editor/react` `Editor` with the fixed options, a height from the line count, `readOnly`, a skeleton as `loading`, and `loader.config` with the pinned CDN path. It's the default export, for `React.lazy`. |
| `components/items/LazyCodeEditor.tsx` (new) | `lazy(() => import('./CodeEditor'))` inside `Suspense` with a skeleton the same height |
| `components/items/ItemFormFields.tsx` | For snippet and command: Content becomes `LazyCodeEditor` (its label stays tied to it), and Language becomes a `Select` from `languageOptions` |
| `components/items/ItemDrawer.tsx` | For snippet and command, `ItemContent` shows a read-only `LazyCodeEditor` instead of `<pre><code>` |
| `src/test/setup.ts` or a `__mocks__` file | Mock `@monaco-editor/react` as a textarea, so every test can run it in jsdom |
| Tests | `languages.test.ts`, `CodeEditor.test.tsx`, plus updated `ItemFormFields`, `ItemEditForm`, `NewItemDialog` and `ItemDrawer` tests (choose the language from the Select) |

**Risk:** Monaco's textarea isn't a normal labelled input. Label tests use `aria-label`, which Monaco's `ariaLabel` option sets on its own input.

### Slice 2 plan: Markdown editor, then the check

| File | Change |
| --- | --- |
| `package.json`, `package-lock.json` | Add `react-markdown` ^10.1.0 and `remark-gfm` ^4.0.1 as dependencies, and `@tailwindcss/typography` ^0.5.20 next to `tailwindcss` (all MIT) |
| `src/index.css` | `@plugin "@tailwindcss/typography";`, plus DevStash's thin `editor-scrollbar` style |
| `components/items/MarkdownView.tsx` (new) | `ReactMarkdown` with `remarkGfm`, `prose prose-invert`, and links with `target="_blank" rel="noopener noreferrer"`. It's the default export, for lazy loading. |
| `components/items/MarkdownEditor.tsx` (new) | Adapted from DevStash: `EditorHeader` with Write and Preview tabs, the growing textarea (its height set by a resize effect, as in DevStash), and the lazy `MarkdownView` for Preview |
| `components/items/ItemFormFields.tsx` | For note and prompt, Content becomes `MarkdownEditor` |
| `components/items/ItemDrawer.tsx` | For note and prompt, `ItemContent` shows the header ("Markdown", Copy) and the lazy `MarkdownView` |
| Tests | `MarkdownView.test.tsx` (formatting, no raw HTML, link attributes), `MarkdownEditor.test.tsx`, and updated form and drawer tests |

**Browser check:** Vite and Django, as a throwaway user.
- a TypeScript snippet created in Monaco
- a command whose language changes to Bash
- a note with Markdown, using Preview
- a note containing `<script>`
- the drawer views
- the mobile width (375 pixels)
- the build's chunk sizes

I delete the throwaway user afterwards.

## Depends on

- 21 (done)

## References

- DevStash: `src/components/items/code-editor.tsx`, `markdown-editor.tsx`, `editor-header.tsx`, `src/lib/constants/editor.ts` (`LANGUAGES`), `src/app/globals.css` (`editor-scrollbar`) (MIT)
- `@monaco-editor/react` README (loader configuration)

## Decisions (approved 2026-12-29)

1. **Monaco loads from the jsDelivr CDN,** as in DevStash, pinned to 0.55.1, rather than being bundled. Bundling it adds several MB of scripts and web workers that Django on Vercel would serve as static files. The CDN is fast and cached, and costs nothing in our bundle. The trade-off: the editor needs `cdn.jsdelivr.net`, and a later Content-Security-Policy (step 39) must allow it. If it can't load, the content still shows as plain text.
2. **Packages to add (all MIT):**
   - `@monaco-editor/react` (which brings `monaco-editor` for its types)
   - `react-markdown`
   - `remark-gfm`
   - `@tailwindcss/typography`
3. **Fixed editor settings** for now (`vs-dark`, 14 px, tab size 2, word wrap, no minimap). Preferences come in S9.
4. **The language becomes a picker** of DevStash's 32 languages (first counted as 26 while drafting). Plain Text saves an empty language, and unknown older values are kept. No backend change.
5. **Markdown is never allowed to render raw HTML,** and links open in a new tab with `noopener noreferrer`.
6. **The editors load lazily,** so the main bundle stays the size it is.
7. **No AI buttons** (Explain, Optimize) until S11.

## Findings while building

- **Main bundle grew 6 kB** (636 → 643 kB; 197 → 199 kB gzipped), missing the "no bigger" check by a little. The editors themselves are lazy (Monaco wrapper 14 kB, Markdown 163 kB, Monaco from the CDN); the growth is the language list, `EditorHeader`, the plain-text fallback and the Markdown editor shell, which the forms import directly. The baseline was also 636 kB, not the 628 kB the spec quoted (step 21 added 8 kB). Route-level code splitting remains the real fix for the 500 kB warning.
- **Loading state:** instead of a skeleton, the editor shows the content as plain text while Monaco loads (an editable textarea in forms, a `<pre>` in the drawer). The same view stays if the CDN can't be reached, so the form still works. Not tested with the CDN actually blocked; the fallback is the Suspense and Monaco `loading` view, which every test renders first.
- **32 languages, not 26:** DevStash's list has 32 entries; the spec's first count was wrong. All are ported.
- **Radix Select can't hold an empty value,** so Plain Text is `plaintext` in the picker and saved as an empty language.
- **Labels:** the editors name their own input "Content" with `aria-label`; the visible label above them isn't linked (`Field labelFor={null}`), since a `<label for>` can't point inside Monaco.
- **npm audit:**
  - `monaco-editor` 0.58 (installed as the wrapper's peer, types only) pulled a `dompurify` with a high advisory in a mode Monaco doesn't use; `npm audit fix` updated it within range.
  - `@tailwindcss/typography` 0.5.20 depends on a `postcss-selector-parser` with a moderate CPU-exhaustion advisory. It only parses our own CSS at build time, and the only offered fix downgrades the plugin to 0.5.4, so it's left as is. Revisit when the plugin updates (step 39 audit).
- **Tests:** Monaco is stubbed as a textarea in `test/setup.ts`. The first lazy load of react-markdown in a test run can take over a second, so two `findBy` calls wait up to 5 seconds.
- **Browser check** used a throwaway user on the development branch, deleted afterwards:
  - Monaco loaded from the pinned CDN URL.
  - Picking Bash changed the highlighting live.
  - `<script>` and `<img onerror>` in a note stayed text and never ran.
  - Links had `target="_blank"` and `rel="noopener noreferrer"`.
  - At 375 px the editor fit without sideways scrolling.

