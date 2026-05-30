import { test, expect } from '@playwright/test'

test.describe('Next core pages', () => {
  test('jobs page renders demo jobs', async ({ page }) => {
    await page.goto('/jobs')
    await expect(page.locator('h1')).toContainText('岗位库')
    await expect(page.getByText('集中管理机构岗位库')).toBeVisible()
    await expect(page.getByRole('button', { name: '导出 CSV' })).toBeVisible()
    await expect(page.getByRole('button', { name: '删除' }).first()).toBeVisible()
    await expect(page.getByText('AI 产品助理')).toBeVisible()
  })

  test('board page renders status columns', async ({ page }) => {
    await page.goto('/board')
    await expect(page.locator('h1')).toContainText('投递看板')
    await expect(page.getByRole('heading', { name: '未投递' })).toBeVisible()
  })

  test('workspace page renders analysis form', async ({ page }) => {
    await page.goto('/workspace')
    await expect(page.locator('h1')).toContainText('简历分析工作台')
    await expect(page.getByRole('button', { name: '开始分析' })).toBeVisible()
  })

  test('import page parses and imports a sample job in demo mode', async ({ page }) => {
    await page.goto('/import')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('h1')).toContainText('导入岗位数据')
    await page.getByPlaceholder('粘贴公开招聘信息原文...').fill(`岗位名称：AI 产品助理
公司名称：星河智能科技
工作城市：上海
薪资：10k-15k
学历要求：本科
来源：公开招聘页

熟悉大模型产品、Prompt 设计，有校园项目或实习经历优先。`)
    await page.getByRole('button', { name: '解析文本' }).click()
    await expect(page.getByText('已从粘贴文本中提取结构化字段')).toBeVisible()
    await page.getByRole('button', { name: '导入岗位库' }).click()
    await expect(page.getByText('导入完成：新增 1 个岗位。')).toBeVisible()
  })

  test('history page renders demo analysis', async ({ page }) => {
    await page.goto('/history')
    await expect(page.locator('h1')).toContainText('历史记录')
    await expect(page.getByText('综合匹配分')).toBeVisible()
  })
})
