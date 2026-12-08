import { expect, test } from '@playwright/test';
import { gearItems, roadmap } from '../src/data/content';

const totalTasks = roadmap.reduce((sum, stage) => sum + stage.tasks.length, 0);
const oneTaskPercent = `${Math.round((1 / totalTasks) * 100)}%`;

test('首页、六个核心板块均可见且没有运行时错误', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /每天 20 分钟/ })).toBeVisible();
  for (const selector of ['#news', '#glossary', '#workflows', '#monetization', '#gear', '#roadmap']) {
    const section = page.locator(selector);
    await section.scrollIntoViewIfNeeded();
    await expect(section).toBeVisible();
  }
  await expect(page.locator('.news-row')).not.toHaveCount(0);
  await expect(page.locator('.term-card')).not.toHaveCount(0);
  await expect(page.locator('.gear-card')).toHaveCount(gearItems.length);
  expect(errors).toEqual([]);
});

test('全站搜索能打开 RAG 术语详情并关闭', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '搜索全站内容' }).click();
  await page.getByRole('textbox', { name: '搜索关键词' }).fill('RAG');
  await page.locator('.search-result').filter({ hasText: 'RAG' }).first().click();
  await expect(page.getByRole('dialog', { name: '检索增强生成术语解释' })).toBeVisible();
  await expect(page.getByText('大白话解释', { exact: true })).toBeVisible();
  await expect(page.getByText(/开卷考试/)).toBeVisible();
  await page.getByRole('button', { name: '关闭详情' }).click();
  await expect(page.locator('.detail-drawer')).toHaveCount(0);
});

test('资讯收藏在刷新后保留并可筛选', async ({ page }) => {
  await page.goto('/');
  const firstSave = page.locator('.save-button').first();
  await firstSave.scrollIntoViewIfNeeded();
  await firstSave.click();
  await expect(firstSave).toHaveClass(/saved/);
  await page.reload();
  await page.locator('#news').scrollIntoViewIfNeeded();
  await expect(page.locator('.save-button').first()).toHaveClass(/saved/);
  await page.getByRole('button', { name: /已收藏/ }).click();
  await expect(page.locator('.news-row')).toHaveCount(1);
});

test('工作流教程弹层与 ROI 计算器可操作', async ({ page }) => {
  await page.goto('/');
  await page.locator('#workflows').scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: /查看完整 5 步教程/ }).click();
  await expect(page.getByRole('dialog', { name: /客服知识库与回复助手完整教程/ })).toBeVisible();
  await expect(page.locator('.tutorial-step')).toHaveCount(5);
  await page.getByRole('button', { name: '关闭详情' }).click();
  await page.locator('.roi-input').filter({ hasText: '每月任务量' }).locator('input').fill('600');
  await expect(page.locator('.roi-results')).toContainText('48');
});

test('学习进度保存到本地并在刷新后恢复', async ({ page }) => {
  await page.goto('/');
  await page.locator('#roadmap').scrollIntoViewIfNeeded();
  const firstTask = page.locator('.roadmap-tasks > button').first();
  await firstTask.click();
  await expect(firstTask).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.overall-progress strong')).toHaveText(oneTaskPercent);
  await expect(page.locator('.achievement.unlocked')).not.toHaveCount(0);
  await page.reload();
  await page.locator('#roadmap').scrollIntoViewIfNeeded();
  await expect(page.locator('.roadmap-tasks > button').first()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.overall-progress strong')).toHaveText(oneTaskPercent);
});

test('学习路径可切换阶段、展开任务详情并随机派发', async ({ page }) => {
  await page.goto('/');
  await page.locator('#roadmap').scrollIntoViewIfNeeded();
  await expect(page.locator('.stage-card')).toHaveCount(roadmap.length);
  await page.locator('.stage-card').nth(2).click();
  await expect(page.locator('.roadmap-detail')).toContainText(roadmap[2].goal);
  const secondTask = page.locator('.roadmap-tasks > button').nth(1);
  await secondTask.hover();
  await expect(secondTask.locator('.task-detail')).toBeVisible();
  await expect(secondTask.locator('.task-detail')).toContainText('交付物');
  await page.getByRole('button', { name: /随机派发一个任务/ }).click();
  await expect(page.locator('.roadmap-tasks > button.dispatched')).toHaveCount(1);
  await expect(page.locator('.skill-radar svg')).toBeVisible();
});

test('装备库卡片可 3D 翻面并加入对比', async ({ page }) => {
  await page.goto('/');
  await page.locator('#gear').scrollIntoViewIfNeeded();
  const firstCard = page.locator('.gear-card').first();
  await firstCard.getByRole('button', { name: /翻面看参数/ }).click();
  await expect(firstCard).toHaveClass(/flipped/);
  await firstCard.getByRole('button', { name: '加入对比' }).click();
  await expect(page.locator('.gear-compare-tray')).toBeVisible();
  await expect(page.locator('.compare-row')).toHaveCount(2);
  await page.getByRole('button', { name: /清空对比/ }).click();
  await expect(page.locator('.gear-compare-tray')).toHaveCount(0);
});

test('390px 移动端无横向溢出且导航可用', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: '打开导航' }).click();
  await expect(page.getByRole('navigation', { name: '移动端导航' })).toBeVisible();
  await page.getByRole('button', { name: '关闭导航' }).click();
  for (const selector of ['#news', '#glossary', '#workflows', '#monetization', '#gear', '#roadmap']) {
    await page.locator(selector).scrollIntoViewIfNeeded();
    const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(hasOverflow).toBe(false);
  }
});
