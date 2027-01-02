import { expect, test } from '@playwright/test'

import { registerFreshUser } from './helpers.ts'

// A real 1x1 PNG: the server reads the bytes, and the browser has to draw it.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

test('a user uploads, views, downloads, edits and deletes uploads', async ({ page }) => {
  await registerFreshUser(page)

  // An image, titled after its file.
  await page.goto('/items/images')
  await page.getByRole('button', { name: 'New Image' }).click()
  const imageDialog = page.getByRole('dialog', { name: 'New Image' })
  await imageDialog
    .getByLabel('Image')
    .setInputFiles({ name: 'dot.png', mimeType: 'image/png', buffer: PNG })
  await imageDialog.getByRole('button', { name: 'Create' }).click()
  await expect(imageDialog).toBeHidden()

  // The gallery, then the drawer: the image is really drawn, not just linked.
  await expect(page.getByText(/^Deletes in \d+ min$/)).toBeVisible()
  await page.getByRole('button', { name: 'Open dot.png' }).click()
  const imageDrawer = page.getByRole('dialog', { name: 'dot.png' })
  await expect(imageDrawer.getByRole('img', { name: 'dot.png' })).toHaveJSProperty('naturalWidth', 1)
  const imageDownload = page.waitForEvent('download')
  await imageDrawer.getByRole('link', { name: 'Download' }).click()
  expect((await imageDownload).suggestedFilename()).toBe('dot.png')

  // A text file with its own title, downloaded from the list.
  await page.goto('/items/files')
  await page.getByRole('button', { name: 'New File' }).click()
  const fileDialog = page.getByRole('dialog', { name: 'New File' })
  await fileDialog
    .getByLabel('File')
    .setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') })
  await fileDialog.getByLabel('Title').fill('E2E notes')
  await fileDialog.getByRole('button', { name: 'Create' }).click()
  await expect(fileDialog).toBeHidden()
  const fileDownload = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download notes.txt' }).click()
  expect((await fileDownload).suggestedFilename()).toBe('notes.txt')

  // Edit its title; an upload has no content to edit.
  await page.getByRole('button', { name: 'Open E2E notes' }).click()
  await page.getByRole('button', { name: 'Edit' }).click()
  await expect(page.getByLabel('Tags')).toBeVisible()
  await expect(page.getByText('Content', { exact: true })).toHaveCount(0)
  await page.getByLabel('Title').fill('E2E notes, edited')
  await page.getByRole('button', { name: 'Save' }).click()

  // Delete it.
  const edited = page.getByRole('dialog', { name: 'E2E notes, edited' })
  await edited.getByRole('button', { name: 'Delete' }).click()
  const confirm = page.getByRole('alertdialog', { name: 'Delete item?' })
  await confirm.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('No files yet.')).toBeVisible()
})
