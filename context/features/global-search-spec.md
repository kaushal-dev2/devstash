# Global Search

Roadmap step 26. Track: fast (from the roadmap).

## Why

Finding one snippet among many means clicking through type pages. A Ctrl+K palette finds any item or collection by what's in it, from anywhere in the app.

## Spec sections to read

- `project-overview.md`: Scope → MVP "G. Search", API Design (`/api/search/`)

## Requirements

- **Backend: `GET /api/search/?q=`**
  - `q` is trimmed and must be 1–100 characters; a blank or missing `q` is a 400 field error.
  - **Items** match when `q` appears (case-insensitive) in the title, description, content, URL, a tag name or the type's name. The tag test is an `Exists` subquery, so an item with two matching tags appears once.
  - **Collections** match on name or description.
  - **Order:** items whose title matches first, then newest (`-updated_at`, `id`); collections the same by name.
  - **Limits:** at most 10 items and 5 collections, not paginated (decision 3).
  - **Response:** `{"items": [...], "collections": [...]}`.
    - Each item: `id`, `title`, `item_type` (name, icon, color) and `preview`. The preview is the description, else the URL, else the first line of the content, cut to 80 characters.
    - Each collection: `id`, `name`, `item_count`.
  - 4 queries (session, user, items with types, collections with counts). The logic lives in `services.search`, with `@extend_schema` on the view.
  - **Tests:**
    - matches on each field
    - the title-first order and the limits
    - only the user's own rows
    - a 400 for blank or too-long `q`
    - signed out 403
    - the query count
    - the preview rules
- **React: the command palette**
  - **Opening:**
    - Ctrl+K (Cmd+K on a Mac) anywhere in the signed-in layout
    - the top bar's search box (the wide one from 768 px, the icon below)
    - Ctrl+K inside the Monaco editor is left alone, since Monaco uses it to start its own shortcuts
  - **Searching:**
    - A dialog with an input ("Search items and collections…") asks the server once the query has 2 or more characters and typing pauses for 200 ms (decision 5).
    - The last results stay on screen while the next ones load.
  - **Results:**
    - **Items group:** a type icon in its colour, the title, the preview, and the type name.
    - **Collections group:** a folder icon, the name, and "n items".
    - Arrow keys and Enter move through and choose. Selecting an item closes the palette and opens the drawer; selecting a collection opens its page.
  - **States:**
    - a hint below 2 characters ("Type at least 2 characters")
    - "Searching…" on the first load
    - "No results found."
    - an error line
  - **Each opening** starts with an empty input.
  - `SearchTrigger` loses its "display only" comment.

## Out of scope

- Ranking by relevance beyond "title first", fuzzy matching, highlighting the match (Postgres full-text or trigram search needs extensions; later if wanted)
- Recent searches, search actions ("New snippet") in the palette
- A full search results page

## Acceptance criteria

- [x] Ctrl+K opens the palette on any signed-in page; so does clicking the top bar's search box (and the icon on a phone).
- [x] Typing part of a snippet's content finds it; Enter opens it in the drawer.
- [x] Typing a tag name finds the tagged items; typing a collection's name finds it, and Enter opens its page.
- [x] Ctrl+K while typing in Monaco doesn't open the palette.
- [x] Another user's items and collections never appear.
- [x] pytest: every match field, order, limits, preview, ownership, 400s, 403, query count.
- [x] Vitest:
  - the hook (debounce, 2-character minimum, URL encoding)
  - the palette (groups, states, keyboard choice, item and collection selection)
  - the shortcut (opens; ignored inside Monaco)
  - the top bar trigger

## Slices

1. **Backend:** `/api/search/`, service, serializers, tests.
2. **React palette:** `cmdk` via shadcn `command`, the search hook, the palette and its provider, shortcut, top bar wiring, tests; then one browser check of the whole feature.

### Slice 1 plan: backend

- **Files:**
  - `backend/stash/services.py`: `search(user, q)` returns the items and collections.
    - **Items:** `annotate(title_match=Case(When(title__icontains=q, then=0), default=1))`, filtered by a `Q` over the fields plus `Exists(Tag.objects.filter(items=OuterRef("pk"), name__icontains=q))`. Ordered by `title_match, -updated_at, id`, limited to 10.
    - **Collections:** the same pattern on name and description, with `item_count`, limited to 5.
    - A `search_preview(item)` helper builds the preview.
  - `backend/stash/serializers.py`:
    - `SearchQuerySerializer`: `q` as a CharField with trimming and `max_length=100`
    - `SearchItemSerializer` (with `preview` from the helper)
    - `SearchCollectionSerializer`
    - `SearchResultsSerializer`
  - `backend/stash/views.py`: `SearchView(APIView)`.
  - `backend/stash/urls.py`: `path("search/", ...)`.
  - **Tests:** new `stash/tests/test_search_api.py`.
- **Risks:**
  - `icontains` on content scans the user's rows. That's fine at this size, and noted in the findings.
  - Check the tag model's reverse name (`items`) before writing the subquery.
  - Characters like `%` and `_` in `q` must match literally. Django escapes them for `icontains`; a test pins this.

### Slice 2 plan: React palette

- **Files:**
  - **Package:** `npx --no-install shadcn add command --yes` is first tried as is. If shadcn needs `cmdk` installed first, run `npm install cmdk@^1.1.1`, then the shadcn command. It adds `src/components/ui/command.tsx`.
  - `src/types/search.ts`: `SearchItem`, `SearchCollection`, `SearchResults`.
  - `src/api/queryKeys.ts`: `search: (q) => ['search', q]`.
  - `src/hooks/useDebouncedValue.ts`: a small hook using a `setTimeout` in an effect (a timer, not data fetching).
  - `src/hooks/useSearch.ts`: `useSearch(query)`. It's enabled from 2 trimmed characters, uses `encodeURIComponent` and `placeholderData: keepPreviousData`.
  - `src/hooks/useSearchPalette.ts`: a context with `openSearch`, with a no-op default like the other dialogs.
  - `src/components/search/SearchPaletteProvider.tsx`:
    - holds open state and an opening counter (so each opening starts empty)
    - registers the Ctrl/Cmd+K `keydown` listener on `document`, ignoring events from inside `.monaco-editor`
    - renders `CommandPalette`
    - mounted in `DashboardLayout` inside `ItemDrawerProvider`, since selection opens the drawer
  - `src/components/search/CommandPalette.tsx`, adapted from DevStash (MIT):
    - `CommandDialog` with `shouldFilter={false}`, since the server filters
    - Items and Collections groups with the states above
    - selection calls `openItem` or `navigate`
  - `src/components/layout/SearchTrigger.tsx`: both buttons call `openSearch`. The wide one gets `aria-label="Search items and collections"`.
- **Tests:**
  - `useDebouncedValue` with fake timers
  - `useSearch` (enabled rule, URL)
  - `CommandPalette` (states, results, Enter on the first result, a collection opening its route)
  - `SearchPaletteProvider` (Ctrl+K and Meta+K open it, Ctrl+K inside a `.monaco-editor` element doesn't)
  - `SearchTrigger` (clicks call `openSearch`)
  - `cmdk` uses `ResizeObserver` and `scrollIntoView`. If jsdom lacks them, add stubs to `test/setup.ts`, next to the Radix ones.
- **Risks:**
  - The new package: check its size and `npm audit` after installing; it should add about 10 kB, and only `cmdk` should be new.
  - Monaco's own Ctrl+K handling: checked in the browser as well as in tests.
- **Browser check** (throwaway user, deleted afterwards):
  - Ctrl+K from several pages
  - content, tag and collection matches
  - keyboard selection
  - Ctrl+K inside Monaco
  - the mobile icon at 375 px
  - another user's item title not found

## Findings while building

- **Search uses 4 queries** (session, user, items with types and the tag subquery, collections with counts).
  - Items skip loading full content: the preview reads only the first 200 characters (`Substr`).
  - Matching is `icontains`, which scans the user's rows. That's fine at this size; Postgres trigram indexes are the upgrade if it gets slow.
- **`%` and `_` match literally,** since Django escapes them for `icontains`. A test pins it.
- **Expiry:** items have `expires_at` but no shared "not expired" filter yet. When step 30 adds it, search must use it too.
- **cmdk 1.1.1** was the only new package; its Radix dependencies were already installed.
  - `npm audit` shows 2 moderate warnings in `@tailwindcss/typography`'s copy of `postcss-selector-parser`. They're the same on main, so not from this step.
  - The main bundle grew 20 kB (663 → 683 kB), more than the 10 kB estimated, partly from the `input-group` component that shadcn's `command` brings along.
- **shadcn's generated files needed two changes:**
  - It asked to overwrite our `dialog.tsx`, and I answered no.
  - Its `CommandDialog` put the hidden title outside `DialogContent`, so Radix couldn't link it to the dialog. I moved it inside, and there's no console warning now.
  - Generated files import `cn` from the `cn` package, like every shadcn file since step 3.
- **The palette doesn't filter on the client** (`shouldFilter={false}`), since the server already did.
  - The provider re-keys the palette on each opening, so the input starts empty without an effect.
  - The review found the open state and the openings counter updated in two nested updaters. They're now one state object.
- **Ctrl+K inside Monaco** is checked with `closest('.monaco-editor')`. In the browser, Monaco kept focus and the palette stayed closed.
  - Ctrl+K elsewhere, including inside other inputs and dialogs, opens the palette.
- **Tests:** 315 pytest, 375 Vitest. All 24 search API tests passed on the first run.
- **Context7** isn't connected in this session. The cmdk usage follows the generated shadcn component and cmdk 1.1.1's types (`shouldFilter`, `onValueChange`).
- **Browser check** used two throwaway users on the development branch, deleted afterwards:
  - Ctrl+K opened the palette on the dashboard and on Notes.
  - A content search found the snippet with its preview, and Enter opened the drawer.
  - The `backend` tag found its note.
  - "hooks" found the collection by its description, and Enter opened its page.
  - The other user's item title gave "No results found."
  - The top bar box opened the palette with an empty, focused input.
  - At 375 px, the phone icon opened it and it fit the screen.

## Depends on

- 23 (done)

## References

- `project-overview.md`: MVP "G. Search" and API Design
- DevStash (MIT): `context/features/global-search-spec.md`, `src/components/search/command-palette.tsx`, `src/components/ui/command.tsx`

## Decisions (approved 2026-12-29)

1. **Search runs on the server,** as the project overview's `/api/search/?q=` says. DevStash loaded every item (with content previews) into the browser and filtered there; that downloads the whole stash on each visit and grows with it.
2. **Matching is case-insensitive "contains"** across title, description, content, URL, tags and type name, plus collection names and descriptions, with title matches first. No fuzzy or full-text search for now (it needs Postgres extensions; can come later).
3. **At most 10 items and 5 collections** per search, as a palette shows; no paging.
4. **New package: `cmdk` 1.1.1** (MIT, the library behind shadcn's Command component and DevStash's palette). It gives the keyboard navigation and screen-reader roles of a command menu. The alternative is a hand-written listbox, which is more code to get the keyboard and ARIA details right.
5. **The palette asks the server from 2 characters, 200 ms after typing pauses,** keeping the last results on screen while the next load.
6. **Ctrl+K inside Monaco is left to Monaco,** which uses it to start its own two-key shortcuts. Everywhere else in the signed-in pages it opens the palette.
7. **Two slices** (backend, then the palette), as the backend is small.

## Open questions

- None beyond the decisions above.
