import { test, expect } from '@playwright/test'

test.describe('Admin demo mode', () => {
  test('admin dashboard renders without Supabase config', async ({ page }) => {
    await page.goto('/admin')
    await expect(page.locator('h1')).toContainText('管理员控制台')
  })

  test('admin users page renders demo users', async ({ page }) => {
    await page.goto('/admin/users')
    await expect(page.locator('h1')).toContainText('用户管理')
    await expect(page.getByRole('cell', { name: '演示用户' })).toBeVisible()
  })

  test('admin resumes page renders demo resumes', async ({ page }) => {
    await page.goto('/admin/resumes')
    await expect(page.locator('h1')).toContainText('简历管理')
    await expect(page.getByText('产品方向简历.docx')).toBeVisible()
  })

  test('admin jobs page renders demo jobs', async ({ page }) => {
    await page.goto('/admin/jobs')
    await expect(page.locator('h1')).toContainText('岗位管理')
    await expect(page.getByText('AI 产品助理')).toBeVisible()
  })

  test('admin organization page renders tenant info', async ({ page }) => {
    await page.goto('/admin/organizations')
    await expect(page.locator('h1')).toContainText('机构管理')
    await expect(page.getByText('星河职业发展学院')).toBeVisible()
  })

  test('admin students and usage pages render institution SaaS data', async ({ page }) => {
    await page.goto('/admin/students')
    await expect(page.locator('h1')).toContainText('学生管理')
    await expect(page.getByRole('cell', { name: '张同学' })).toBeVisible()

    await page.goto('/admin/usage')
    await expect(page.locator('h1')).toContainText('使用量与配额')
    await expect(page.getByText('分析次数')).toBeVisible()
  })
})
