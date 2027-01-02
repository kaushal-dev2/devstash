import { expect, type Page, test } from '@playwright/test'

import { registerFreshUser } from './helpers.ts'

async function submitNewCollection(page: Page, name: string) {
  await page.getByRole('button', { name: 'New Collection' }).click()
  const dialog = page.getByRole('dialog', { name: 'New Collection' })
  await dialog.getByLabel('Name').fill(name)
  await dialog.getByRole('button', { name: 'Create' }).click()
  return dialog
}

test('a free user is stopped at the 4th collection and sent to the plans', async ({ page }) => {
  await registerFreshUser(page)

  for (const name of ['One', 'Two', 'Three']) {
    await submitNewCollection(page, name)
    await expect(page.getByRole('main').getByRole('heading', { name })).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }

  const dialog = await submitNewCollection(page, 'Four')
  await expect(dialog.getByRole('alert')).toContainText('limit of 3 collections')
  await expect(dialog.getByLabel('Name')).toHaveValue('Four')
  await dialog.getByRole('link', { name: 'Upgrade to Pro' }).click()

  await expect(page.getByRole('heading', { name: 'Plans' })).toBeVisible()
  await expect(page.getByText(/0 of 50 items and 3 of 3 collections/)).toBeVisible()
  await expect(page.getByRole('region', { name: 'Pro' })).toContainText('₹1,000')
})
