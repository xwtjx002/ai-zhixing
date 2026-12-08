import { expect, test } from '@playwright/test';
import { gearItems, roadmap, terms } from '../src/data/content';
import { agentGuides } from '../src/data/agents';
import { rankTiers } from '../src/data/ranks';

const totalTasks = roadmap.reduce((sum, stage) => sum + stage.tasks.length, 0);
const oneTaskPercent = `${Math.round((1 / totalTasks) * 100)}%`;
const sections = ['#news', '#glossary', '#knowledge', '#workflows', '#agents', '#rank', '#monetization', '#gear', '#roadmap'];

test('首页、九个核心板块均可见且没有运行时错误', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /每天 20 分钟/ })).toBeVisible();
  for (const selector of sections) {
    const section = page.locator(selector);
    await section.scrollIntoViewIfNeeded();
    await expect(section).toBeVisible();
  }
  await expect(page.locator('.news-row')).not.toHaveCount(0);
  await expect(page.locator('.term-card')).not.toHaveCount(0);
  await expect(page.locator('.agent-card')).toHaveCount(agentGuides.length);
  await expect(page.locator('.rank-tier')).toHaveCount(rankTiers.length);
  await expect(page.locator('.knowledge-card')).not.toHaveCount(0);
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

test('搜索能命中智能体教程并打开完整上手步骤', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '搜索全站内容' }).click();
  await page.getByRole('textbox', { name: '搜索关键词' }).fill('扣子');
  await page.locator('.search-result').filter({ hasText: '扣子' }).first().click();
  await expect(page.getByRole('dialog', { name: /扣子.*上手教程/ })).toBeVisible();
  await expect(page.locator('.agent-steps .tutorial-step')).not.toHaveCount(0);
  await page.getByRole('button', { name: '关闭详情' }).click();
});

test('术语详情里的官方文档链接可直接跳转', async ({ page }) => {
  await page.goto('/');
  await page.locator('#glossary').scrollIntoViewIfNeeded();
  await page.locator('.term-card').first().click();
  const drawer = page.locator('.detail-drawer');
  await expect(drawer).toBeVisible();
  const chips = drawer.locator('.link-chip');
  await expect(chips).not.toHaveCount(0);
  const external = drawer.locator('.link-chip.external').first();
  await expect(external).toHaveAttribute('href', /^https:\/\//);
  await expect(external).toHaveAttribute('rel', /noopener/);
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

test('每日知识库可筛选、看答案并记录答题', async ({ page }) => {
  await page.goto('/');
  await page.locator('#knowledge').scrollIntoViewIfNeeded();
  await expect(page.locator('.knowledge-drill')).toBeVisible();
  await page.getByRole('button', { name: '看答案' }).click();
  await expect(page.locator('.drill-answer-text')).toBeVisible();
  await page.getByRole('button', { name: '我答对了' }).click();
  await expect(page.getByRole('button', { name: '已答对' })).toBeVisible();
  await page.reload();
  await page.locator('#knowledge').scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: '已答对' })).toBeVisible();
  await page.locator('.knowledge-tags .filter-chip').filter({ hasText: '避坑' }).click();
  await expect(page.locator('.knowledge-card')).not.toHaveCount(0);
});

test('智能体教程可按地区筛选、标记已跑通并累计 XP', async ({ page }) => {
  await page.goto('/');
  await page.locator('#agents').scrollIntoViewIfNeeded();
  const domesticCount = agentGuides.filter((agent) => agent.region === '国内').length;
  await page.locator('.agent-filters .filter-chip').filter({ hasText: '国内' }).first().click();
  await expect(page.locator('.agent-card')).toHaveCount(domesticCount);
  await page.locator('.agent-filters .filter-chip').filter({ hasText: '全部' }).first().click();
  await expect(page.locator('.agent-card')).toHaveCount(agentGuides.length);

  const first = page.locator('.agent-card').first();
  const name = await first.locator('h3').innerText();
  await first.getByRole('button', { name: /标记已跑通/ }).click();
  await expect(first.getByRole('button', { name: /取消已跑通/ })).toBeVisible();
  await page.locator('#rank').scrollIntoViewIfNeeded();
  await expect(page.locator('.rank-summary-stats')).toContainText('1');
  await page.reload();
  await page.locator('#agents').scrollIntoViewIfNeeded();
  await expect(page.locator('.agent-card').filter({ hasText: name }).getByRole('button', { name: /取消已跑通/ })).toBeVisible();
});

test('智能体教程详情可复制命令并领取 XP', async ({ page }) => {
  await page.goto('/');
  await page.locator('#agents').scrollIntoViewIfNeeded();
  await page.locator('.agent-card').first().getByRole('button', { name: '看完整教程' }).click();
  const drawer = page.locator('.detail-drawer');
  await expect(drawer).toBeVisible();
  await expect(drawer.locator('.agent-command')).not.toHaveCount(0);
  await drawer.getByRole('button', { name: /我跑通了，领取/ }).click();
  await expect(drawer.getByRole('button', { name: /已跑通 · 获得/ })).toBeVisible();
  await page.getByRole('button', { name: '关闭详情' }).click();
});

test('段位门槛逐条判定且作品验收独立计入', async ({ page }) => {
  await page.goto('/');
  await page.locator('#rank').scrollIntoViewIfNeeded();
  await expect(page.locator('.rank-gate')).toHaveCount(4);
  await expect(page.locator('.rank-tier.current')).toHaveCount(1);
  await expect(page.locator('.rank-tier.locked')).not.toHaveCount(0);

  await page.locator('#roadmap').scrollIntoViewIfNeeded();
  const deliver = page.locator('.project-deliver').first();
  await deliver.click();
  await expect(deliver).toHaveClass(/delivered/);
  await page.locator('#rank').scrollIntoViewIfNeeded();
  await expect(page.locator('.rank-summary-stats')).toContainText('1');
});

test('学习进度保存到本地并在刷新后恢复', async ({ page }) => {
  await page.goto('/');
  await page.locator('#roadmap').scrollIntoViewIfNeeded();
  const firstTask = page.locator('.roadmap-tasks > .task-row').first();
  await firstTask.click();
  await expect(firstTask).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.overall-progress strong')).toHaveText(oneTaskPercent);
  await expect(page.locator('.achievement.unlocked')).not.toHaveCount(0);
  await page.reload();
  await page.locator('#roadmap').scrollIntoViewIfNeeded();
  await expect(page.locator('.roadmap-tasks > .task-row').first()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.overall-progress strong')).toHaveText(oneTaskPercent);
});

test('学习路径可切换阶段、展开任务详情并随机派发', async ({ page }) => {
  await page.goto('/');
  await page.locator('#roadmap').scrollIntoViewIfNeeded();
  await expect(page.locator('.stage-card')).toHaveCount(roadmap.length);
  await page.locator('.stage-card').nth(2).click();
  await expect(page.locator('.roadmap-detail')).toContainText(roadmap[2].goal);
  const secondTask = page.locator('.roadmap-tasks > .task-row').nth(1);
  await secondTask.hover();
  await expect(secondTask.locator('.task-detail')).toBeVisible();
  await expect(secondTask.locator('.task-detail')).toContainText('交付物');
  await expect(secondTask.locator('.task-detail-links .link-chip')).not.toHaveCount(0);
  await page.getByRole('button', { name: /随机派发一个任务/ }).click();
  await expect(page.locator('.roadmap-tasks > .task-row.dispatched')).toHaveCount(1);
  await expect(page.locator('.skill-radar svg')).toBeVisible();
});

test('任务详情里的站内链接可直接打开对应术语', async ({ page }) => {
  await page.goto('/');
  await page.locator('#roadmap').scrollIntoViewIfNeeded();
  const task = page.locator('.roadmap-tasks > .task-row').first();
  await task.click();
  await expect(task).toHaveClass(/open/);
  const termChip = task.locator('.task-detail-links .link-chip').filter({ hasText: '术语 ·' }).first();
  await expect(termChip).toBeVisible();
  await termChip.click();
  await expect(page.locator('.detail-drawer')).toBeVisible();
  const drawerTitle = await page.locator('.detail-drawer h2').innerText();
  expect(terms.some((term) => term.name === drawerTitle)).toBe(true);
});

test('装备库卡片可 3D 翻面并加入对比', async ({ page }) => {
  await page.goto('/');
  await page.locator('#gear').scrollIntoViewIfNeeded();
  const firstCard = page.locator('.gear-card').first();
  await firstCard.getByRole('button', { name: /翻面看参数/ }).click();
  await expect(firstCard).toHaveClass(/flipped/);
  await expect(firstCard.locator('.link-chip')).not.toHaveCount(0);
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
  for (const selector of sections) {
    await page.locator(selector).scrollIntoViewIfNeeded();
    const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(hasOverflow, `${selector} 出现横向溢出`).toBe(false);
  }
});
