import { expect, test } from '@playwright/test'

import { registerFreshUser } from './helpers.ts'

test('a new user registers, signs out and signs back in', async ({ page }) => {
  const { email, password } = await registerFreshUser(page)

  await page.getByRole('button', { name: new RegExp(email) }).click()
  await page.getByRole('menuitem', { name: 'Sign out' }).click()
  await expect(page.getByRole('heading', { name: 'Sign in to DevStash' })).toBeVisible()

  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()

  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  await expect(page.getByRole('button', { name: new RegExp(email) })).toBeVisible()
})
