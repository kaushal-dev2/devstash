import { expect, type Page, test } from '@playwright/test'

import { registerFreshUser } from './helpers.ts'

async function submitNewCollection(page: Page, name: string) {
  await page.getByRole('button', { name: 'New Collection' }).click()
  const dialog = page.getByRole('dialog', { name: 'New Collection' })
  await dialog.getByLabel('Name').fill(name)
  await dialog.getByRole('button', { name: 'Create' }).click()
  return dialog
}

test('a free user is stopped at the 4th collection, upgrades and creates it', async ({ page }) => {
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

  // A failed payment first: still on Free, with another try.
  await page.getByRole('button', { name: 'Upgrade to Pro, ₹1,000' }).click()
  const checkout = page.getByRole('dialog', { name: 'Upgrade to Pro' })
  await checkout.getByRole('button', { name: 'Simulate failure' }).click()
  await expect(checkout.getByRole('alert')).toContainText('Nothing was charged')
  await checkout.getByRole('button', { name: 'Try again' }).click()
  await checkout.getByRole('button', { name: 'Simulate success' }).click()

  await expect(page.getByText(/^You have Pro until/)).toBeVisible({ timeout: 15_000 })
  await expect(page.getByRole('link', { name: 'Upgrade' })).toHaveCount(0)
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await submitNewCollection(page, 'Four')
  await expect(page.getByRole('main').getByRole('heading', { name: 'Four' })).toBeVisible()
})
