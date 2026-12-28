# Item edit and delete

Roadmap step 21. Track: fast (from the roadmap).

## Why

Users can create and read items, but they can't fix a typo or remove an item they no longer need. This step adds `PATCH` and `DELETE` on `/api/items/{id}/`, an edit mode inside the drawer, and a delete button behind a confirm dialog. It finishes the item basics that collections (23), favorites (25) and the end-to-end tests (28) build on.

## Spec sections to read

- `project-overview.md`:
  - Scope (B. Items and item types)
  - API Design (the `/api/items/{id}/` row) and API rules (ownership, validation)
  - UI/UX Guidelines (drawer, toasts)
- `coding-standards.md`: DRF (status codes, separate write serializer), Django (`transaction.atomic`), React data fetching (invalidation, toasts), Testing (user B gets 404 editing or deleting)
- `context/features/item-create-spec.md`: the field and tag rules this step reuses

## Requirements

### Backend (`backend/stash/`)

- **`PATCH /api/items/{id}/`**, signed in only. It answers 200 with the item in the drawer's shape.
  - **Editable fields:** `title`, `description`, `content`, `url`, `language`, `tags`, with the same rules as create (`item-create-spec.md`). Any field can be left out.
  - **The type can't change** (decision 1). A `type` in the body gives 400.
  - **Type rules still apply:**
    - a link can't lose its URL
    - fields the type doesn't use stay empty
    - language only counts for snippets and commands
  - **`tags`, when sent, replace the item's tags.** They're normalised the same way and created or reused under the signed-in user. Left out, the tags stay as they are.
  - **One transaction:** `services.update_item(item, data)`.
- **`DELETE /api/items/{id}/`**, signed in only. It answers 204 and removes the item for good (decision 3). Its tag and collection links go with it, but the tags and collections themselves stay.
- **Another user's item gives 404** for both, and nothing changes. `PUT` isn't offered: `PATCH` covers editing.

### Frontend (`frontend/src/`)

- **The action bar,** next to Copy:
  - **Edit** (pencil) switches the drawer to edit mode
  - **Delete** (trash, pushed right, red on hover) opens the confirm dialog
- **Edit mode,** adapted from DevStash's drawer (MIT):
  - **Header:** the title becomes an input; the type badge stays, since the type is fixed.
  - **Body:** the same fields as the New Item dialog for that type (Description, Content, Language or URL, and Tags as comma-separated text), filled with the item's values.
  - **Action bar:** **Save** ("Saving…" while it runs) and **Cancel**, which drops the changes.
  - **Errors:** field errors appear under their fields, other errors as one message, as in the New Item dialog.
  - **After a save:** an "Item updated" toast, then back to view mode showing the saved item.
- **Delete:** a shadcn `AlertDialog`: "Delete item?" with "\<title\> will be deleted for good. This can't be undone." **Delete** ("Deleting…") and **Cancel**. After it: an "Item deleted" toast and the drawer closes.
- **Shared form fields:** the fields and their error display move out of `NewItemDialog` into `components/items/ItemFormFields.tsx`. The dialog and the drawer's edit mode both use it, so the field rules live in one place.
- **Data:** `useUpdateItem(id)` and `useDeleteItem()` in `hooks/useItems.ts`.
  - **After an update:** the saved item is written straight into its detail query (`setQueryData`). Item lists and the dashboard refetch in the background, since the title, pin state and order can change.
  - **After a delete:** the detail query is removed. Lists, the dashboard and the sidebar's type counts refetch.

## Out of scope

- Changing an item's type (decision 1), collections on items (23), favorite and pin toggles (25)
- Monaco and the markdown editor in edit mode (22)
- A trash with undo (an idea on the roadmap)
- Removing tags that no item uses any more (a tags page could do it later)

## Acceptance criteria

- [ ] In the drawer, Edit → change the title, content and tags → Save: the drawer, the card and the dashboard show the change, and the tags are lowercased.
- [ ] Cancel drops the changes; a blank title or a link without a URL shows the error under the field.
- [ ] Delete → confirm: the item disappears from its list, the dashboard and the sidebar count, and the drawer closes; Cancel keeps it.
- [ ] pytest:
  - **PATCH:** the owner's change of each field; tags replaced; tags left alone when not sent; `type` refused; a link's URL can't be blanked or be `ftp://`; unused fields stay empty; signed out 403; user B gets 404 and nothing changes
  - **DELETE:** the owner's 204, with the item gone and its tags kept; signed out 403; user B gets 404 and the item stays
- [ ] Vitest:
  - `useUpdateItem` (cache write, invalidation) and `useDeleteItem` (cache removal, invalidation)
  - edit mode: filled fields, Save, Cancel, field errors
  - the delete dialog: confirm, cancel, closing the drawer
  - `ItemFormFields` per type
  - the New Item dialog still passes

## Slices

1. **Backend:** the update serializer, `update_item` service, update and destroy actions, tests.
2. **React:** shared form fields, edit mode, delete dialog, hooks, tests; then one browser check of the whole feature.

### Slice 1 plan: backend

| File | Change |
| --- | --- |
| `stash/serializers.py` | Split `ItemWriteSerializer`'s field rules into a shared base. `ItemUpdateSerializer` has no `type` field, refuses `type` in the data, and uses `partial=True`. Its `validate` applies the type rules to the merged result (the instance's values plus the changes), so a link keeps its URL and unused fields stay empty. |
| `stash/services.py` | `update_item(item, data) -> Item`: inside `transaction.atomic()`, it sets the given fields and saves. When `tags` is sent, it replaces them through the same tag helper as create, moved into a shared `_user_tags(user, names)`. It returns the reloaded item from `items_for_detail`. |
| `stash/views.py` | `ItemViewSet` adds `UpdateModelMixin` (PATCH only: `http_method_names` leaves out `put`) and `DestroyModelMixin`. `partial_update` validates, calls the service, and answers 200 with the detail serializer. `destroy` uses DRF's default, which gives 204. Both carry `@extend_schema`. |
| `stash/tests/test_items_api.py` | `TestUpdate` and `TestDelete` classes for the cases in the acceptance criteria |

**Risk:** the type rules now run in two shapes, full input for create and partial input for update. Building both on one `_apply_type_rules(type_name, values)` helper keeps them from drifting.

### Slice 2 plan: React, then the check

| File | Change |
| --- | --- |
| `components/ui/alert-dialog.tsx` (new) | The shadcn component file. No new packages. |
| `types/item.ts` | `ItemUpdateInput = Partial<Omit<ItemCreateInput, 'type'>>` |
| `hooks/useItems.ts` | `useUpdateItem(id)`: PATCH, then `setQueryData(detail)` and background invalidation of `items.all` and `dashboard`.<br>`useDeleteItem()`: DELETE, then `removeQueries(detail)` and invalidation of `items.all`, `dashboard` and `itemTypes`. |
| `components/items/ItemFormFields.tsx` (new) | `Field`, `invalidProps`, and `ItemFormFields({ type, values, onChange, errors, disabled })`, which shows Description, Content, Language, URL and Tags by type. It's moved from `NewItemDialog`. |
| `components/items/NewItemDialog.tsx` | Uses `ItemFormFields`. Behaviour unchanged; its tests still pass. |
| `components/items/ItemEditForm.tsx` (new) | The drawer's edit mode: title input, `ItemFormFields`, Save and Cancel, errors, the toast |
| `components/items/DeleteItemDialog.tsx` (new) | Adapted from DevStash (MIT): the confirm dialog, "Deleting…", the toast, then `onDeleted` |
| `components/items/ItemDrawer.tsx` | Edit and Delete in the action bar, an `editing` state (reset whenever another item opens), and the delete dialog. `onClose` after a delete. |
| Tests | **Hooks:** the request, the cache write or removal, the invalidated keys.<br>**`ItemFormFields`:** fields by type, errors.<br>**`ItemEditForm`:** filled values, Save body (tags parsed), Cancel, field errors, a general error, the toast.<br>**`DeleteItemDialog`:** confirm calls DELETE, toasts and closes; Cancel doesn't.<br>**`ItemDrawer`:** Edit switches modes, and Delete opens the dialog. |

**Browser check:** Vite and Django, as a throwaway user with a snippet (tags) and a link.
- edit the snippet's title, content and tags, then cancel an edit
- a blank title, and blanking the link's URL
- delete the link from its page, and cancel a delete
- the dashboard, the lists and the sidebar counts after each change
- keyboard: Escape leaves the confirm dialog without closing the drawer

I delete the throwaway user afterwards.

**Risk:** an alert dialog opened from inside the drawer's sheet means two Radix layers. Escape must close only the top one. Radix handles nested layers, and the browser check confirms it.

## Depends on

- 20 (done)

## References

- DevStash: `src/components/items/item-drawer.tsx` (edit mode, handlers), `delete-item-dialog.tsx`, `src/actions/items.ts` (`updateItem`, `deleteItem`) (MIT)
- `context/features/item-create-spec.md`

## Decisions (approved 2026-12-29)

1. **The type can't be changed** once an item exists, as in DevStash. A `type` in the PATCH body is a 400. To change type, create a new item.
2. **`tags`, when sent, replace the whole set;** left out, they stay. The rules and ownership are the same as create.
3. **Delete is permanent,** after a confirm dialog that says so. A trash with undo stays an idea.
4. **Tags no item uses any more are kept.** They cost nothing, and removing them belongs with a tags page.
5. **PATCH only, no PUT.** The browser always sends just what it edits.
6. **The form fields move into one shared component,** used by the New Item dialog and the drawer's edit mode, so the rules for each type live in one place.
7. **Edit happens inside the drawer** (view ↔ edit), not in a separate dialog, as in DevStash.
8. **Add shadcn's `alert-dialog.tsx`** (a component file, no new package).

## Findings while building

- **Refresh key:** invalidating `items.all` after an edit or delete would also refetch the open item's detail (a wasted request after an edit, a 404 after a delete). A new `queryKeys.items.lists` key (`['items', 'list']`) refreshes only the lists; the detail query is written directly (edit) or removed (delete). The browser check confirmed no request for the deleted item.
- **Shared aria helper:** `invalidProps` moved to `lib/formErrors.ts`, because a component file that also exports a function breaks the react-refresh lint rule.
- **Spec deviation, edit header:** the title is edited as the first field of the form under an "Edit \<Type\>" heading, not as an input in the header. The form stays one column like the New Item dialog, and the heading names the fixed type.
- **Escape in edit mode** closes the drawer and drops unsaved changes, as Cancel does. No "discard changes?" prompt; that could come later with the editors (22).
- **Review nit fixed:** the update view passed a `user` context the update serializer never reads; removed.
- **Browser check** used a throwaway user on the development branch, deleted afterwards. Escape on the confirm dialog closed only the dialog; the drawer stayed open and focus went back to Delete.

