import { randomBytes, randomUUID } from 'node:crypto'

import { expect, type Page } from '@playwright/test'

export interface Credentials {
  email: string
  password: string
}

/** Sign up a new user through /register and wait for the dashboard. The email
 * matches what `manage.py delete_e2e_users` removes after the run. */
export async function registerFreshUser(page: Page): Promise<Credentials> {
  const credentials = {
    email: `e2e-${randomBytes(6).toString('hex')}@example.com`,
    password: randomUUID(),
  }
  await page.goto('/register')
  await page.getByLabel('Email').fill(credentials.email)
  await page.getByLabel('Password', { exact: true }).fill(credentials.password)
  await page.getByLabel('Confirm password').fill(credentials.password)
  await page.getByRole('button', { name: 'Create account' }).click()

  // Sign-up hashes the password and makes several trips to the database, which
  // can take a few seconds against Neon.
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible({ timeout: 15_000 })
  return credentials
}
