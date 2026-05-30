import { test, expect } from '@playwright/test'

test.describe('Vite compatibility entry', () => {
  test('home route opens the legacy SPA', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('body')).toContainText('JobRadar AI')
  })

  test('login route is still available', async ({ page }) => {
    await page.goto('/login')
    await expect(page.locator('body')).toContainText('登录')
  })
})
