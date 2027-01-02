import { expect, test } from '@playwright/test'

test('the home page reaches the API and its database', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: /Stop Losing Your/ })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('API: ok')
})
