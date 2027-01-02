# Uploads Phase 2 (frontend)

Roadmap step 31. Track: **gated** (from the roadmap). Each slice is planned and approved on its own, then built, then stops.

## Why

Step 30 built the upload and download endpoints, but nothing in the app uses them: the New Item dialog doesn't offer File or Image, and an upload would show as a plain card. This step lets people upload, see, preview and download files, and makes clear that they disappear after an hour.

## Spec sections to read

- `project-overview.md`: File Storage (Experimental) → Limits, What the user sees, Serving files safely; UI/UX Guidelines
- `docs/file-storage-plan.md`: questions 2 (download headers) and 9 (text formats)
- `coding-standards.md`: TypeScript, React, Data fetching, Testing

## Requirements

### Uploading

- The New Item dialog offers **File** and **Image** as well. For these types it shows a file box instead of Content, Language, URL, Tags and Collections (decision 1).
- **The file box:** click, keyboard or drag and drop; one file at a time. It shows the chosen file's name and size, with a button to remove it, and the allowed formats and "Max 3 MB".
- **Title is optional** for uploads; the server uses the file name when it's empty.
- **Checks in the browser** are for convenience only: size over 3 MB and an extension that isn't allowed. The server's field errors still show under the file box.
- **Errors with their own message:**
  - 429: the hourly limit, not the generic "Wait a minute";
  - 403 `storage_full`: the server's `detail`.
- `src/api/client.ts` stays the only file that calls `fetch`. It learns to send `FormData` without setting `Content-Type`, so the browser adds the boundary.
- After an upload: a toast, the dialog closes, and the item lists, dashboard, type counts and collections refetch, as for any new item.
- "New File" and "New Image" buttons appear on the Files and Images pages.

### Seeing uploads

- **`/items/images`:** a gallery grid of thumbnails (16:9, cropped to fit), each with its title, star and pin marks and expiry badge. Images load lazily from `/api/items/{id}/download/`, and a broken image shows a placeholder.
- **`/items/files`:** a list of rows with an icon for the format, title, file name, size, expiry badge and a Download button. It stacks on mobile.
- **Every other type's page** stays as it is.
- **The "Experimental" notice** shows on both pages and in the dialog for these types: "Files and images are deleted 1 hour after upload. DevStash is a learning project."
- **A "Deletes in 42 min" badge** shows on each upload: gallery cards, file rows, the normal item card (dashboard and collection pages) and the drawer. It counts down while the page is open, and under a minute it reads "Deletes in under a minute".
- **When an upload expires while it's on screen,** the lists refetch, so it goes away without a reload.

### The drawer

- **Image:** the image itself, its file name and size, and Download.
- **File:** an icon, the file name and size, and Download. No preview of the contents (decision 2).
- **Download replaces Copy** for uploads, since there's no text to copy.
- **Edit** shows title, description, tags and collections, and no Content editor. (Today it would show one, which the server ignores.)

## Out of scope

- Pro-only gating of files and images (step 34)
- Permanent storage, files over 3 MB (S6)
- An upload progress bar, several files at once, pasting an image, replacing an upload's file
- Expiry badges in search results and on `/favorites`: those responses don't carry `expires_at`
- The drawer's closing skeleton (`context/fixes/drawer-close-skeleton-fix.md`)
- Any backend change. If one turns out to be needed, stop and ask.

## Acceptance criteria

- [x] A PNG uploaded from the dialog appears in the gallery, opens in the drawer and downloads. A PDF does the same through the file list.
- [x] Drag and drop, clicking and the keyboard all choose a file.
- [x] A file that is too big or has the wrong extension is refused before sending. An HTML file renamed `.png` shows the server's error under the file box.
- [x] The 429 and `storage_full` answers each show a clear message, and the dialog keeps what was typed.
- [x] The notice shows on both pages and in the dialog. The badge shows on cards, rows and the drawer, and counts down.
- [x] An upload that expires while on screen disappears without a reload.
- [x] Editing an upload shows no Content field, and its tags and collections can be changed.
- [x] Works at desktop and mobile widths, with no console errors.
- [x] Lint, Vitest, the build, `npm run e2e` (with a new upload test) and CI pass.
- [x] After the deploy, one real upload and download work on the live site.

## Slices

1. **Upload from the dialog:** `FormData` in the API client, upload types, `useUploadFile`, the file box, File and Image in the New Item dialog with the notice, and the error messages. New uploads show as ordinary cards for now.
2. **Pages and expiry:** the image gallery, the file list, the notice on both pages, the countdown badge (also on the normal card), and the refetch when an upload expires.
3. **Drawer and wrap-up:** image preview, file panel, Download, the edit form without Content, an E2E upload test, and the browser check at desktop and mobile widths.

Each slice is planned in detail only when it starts.

## Notes from reading the code

- **A user never has more than 10 live uploads.** The limit is 10 an hour and each one lives an hour, so these pages never reach a second page (21 items), and a gallery loads at most about 30 MB at the worst.
- **There are no thumbnails on the server.** The gallery shows the full image files, scaled by the browser. Making real thumbnails needs Pillow, a new package. With at most 10 images, it isn't worth it.
- **Downloads are `no-store`,** so the browser may fetch an image again when a page reopens.
- **The badge uses the browser's clock.** If that clock runs fast, an upload looks expired early and the refetch still returns it. The refetch must not loop in that case.

## Depends on

- 30 (done)

## References

- DevStash (MIT): `components/items/file-upload.tsx`, `file-list-row.tsx`, `image-thumbnail-card.tsx`, and the file section of `item-drawer.tsx`
- `context/screenshots/dashboard-ui-drawer.png`

## Decisions (approved 2027-01-02)

1. **No tags or collections in the upload dialog.** The upload endpoint doesn't take them, and they can be added with Edit straight afterwards. The alternative is extending the endpoint to take both, which adds a backend slice.
2. **Only images are previewed in the drawer,** as in DevStash. Text files and PDFs show their details and a Download button.
3. **A spinner instead of a progress bar.** `fetch` can't report upload progress; DevStash uses `XMLHttpRequest` for that. For 3 MB at most, a second way of making requests isn't worth it.
4. **The file is sent when the form is submitted,** not as soon as it's chosen (as DevStash does), so cancelling never leaves an upload behind or uses one of the 10 per hour.
5. **No new package.**
6. **No upload date in the file list** (agreed with the slice 2 plan): the list API has no creation date, and with a one-hour life the badge already shows the age.

## Open questions

- None beyond the decisions.
