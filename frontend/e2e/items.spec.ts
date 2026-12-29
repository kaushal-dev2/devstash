import { expect, test } from '@playwright/test'

import { registerFreshUser } from './helpers.ts'

test('a user creates, edits and deletes a snippet', async ({ page }) => {
  await registerFreshUser(page)
  await page.goto('/items/snippets')

  // Create, with the code entered into Monaco.
  await page.getByRole('button', { name: 'New Item' }).click()
  const dialog = page.getByRole('dialog', { name: 'New Snippet' })
  await dialog.getByLabel('Title').fill('E2E answer')
  await dialog.getByRole('combobox', { name: 'Language' }).click()
  await page.getByRole('option', { name: 'TypeScript' }).click()
  // Monaco drops keys sent before its hidden input has focus. Typing key by key,
  // as fast as Playwright can, guards against lost keystrokes coming back
  // (context/fixes/monaco-lost-keystrokes-fix.md).
  await dialog.locator('.monaco-editor').click()
  await expect(dialog.getByRole('textbox', { name: 'Content' })).toBeFocused()
  await page.keyboard.type('const answer = 42')
  await expect(dialog.locator('.monaco-editor .view-lines')).toHaveText('const answer = 42')
  await dialog.getByRole('button', { name: 'Create' }).click()
  await expect(dialog).toBeHidden()

  // Open it in the drawer.
  await page.getByRole('button', { name: 'Open E2E answer' }).click()
  const drawer = page.getByRole('dialog', { name: 'E2E answer' })
  await expect(drawer.getByText('const answer = 42')).toBeVisible()

  // Edit the title.
  await drawer.getByRole('button', { name: 'Edit' }).click()
  await page.getByLabel('Title').fill('E2E answer, edited')
  await page.getByRole('button', { name: 'Save' }).click()
  const edited = page.getByRole('dialog', { name: 'E2E answer, edited' })
  await expect(edited.getByRole('heading', { name: 'E2E answer, edited' })).toBeVisible()

  // The open drawer hides the list from assistive tech, so close it to check.
  // Wait for no dialog at all: while sliding out, the drawer loses its title
  // (context/fixes/drawer-close-skeleton-fix.md), and a click during the slide is lost.
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: 'Open E2E answer, edited' }).click()

  // Delete it.
  await edited.getByRole('button', { name: 'Delete' }).click()
  const confirm = page.getByRole('alertdialog', { name: 'Delete item?' })
  await confirm.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByRole('button', { name: /^Open E2E answer/ })).toHaveCount(0)
})
