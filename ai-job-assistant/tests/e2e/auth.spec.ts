import { test, expect } from '@playwright/test'

test.describe('Public Pages', () => {
  test('landing page redirects to home', async ({ page }) => {
    const response = await page.goto('/')
    expect(response?.status()).toBeLessThan(400)
    await expect(page).toHaveURL(/\/home/)
  })

  test('home page loads', async ({ page }) => {
    const response = await page.goto('/home')
    expect(response?.status()).toBe(200)
    await expect(page.locator('h1')).toContainText('高校就业指导')
  })

  test('onboarding page supports institution setup', async ({ page }) => {
    await page.goto('/onboarding')
    await expect(page.locator('h1')).toContainText('就业指导流程')
    await expect(page.getByRole('button', { name: '创建机构' })).toBeVisible()
  })

  test('login page loads', async ({ page }) => {
    await page.goto('/auth/login')
    await expect(page.locator('h1')).toContainText('登录')
  })

  test('register page loads', async ({ page }) => {
    await page.goto('/auth/register')
    await expect(page.locator('h1')).toContainText('注册')
  })
})

test.describe('Demo Mode Routes', () => {
  test('dashboard renders with demo data when Supabase is not configured', async ({ page }) => {
    await page.goto('/dashboard')
    await expect(page.locator('h1')).toContainText('仪表盘')
    await expect(page.getByText('高匹配岗位')).toBeVisible()
  })

  test('admin renders demo summary when Supabase is not configured', async ({ page }) => {
    await page.goto('/admin')
    await expect(page.locator('h1')).toContainText('管理员控制台')
    await expect(page.getByText('机构运营概览')).toBeVisible()
  })
})
