import { describe, expect, it } from 'vitest';
import { caseStudies, fallbackNews, monetizationRoutes, roadmap, terms, workflows } from './content';
import generatedNews from '../../public/data/news.json';

function expectUniqueIds(items: { id: string }[]) {
  expect(new Set(items.map((item) => item.id)).size).toBe(items.length);
}

describe('学习内容完整性', () => {
  it('术语同时提供专业解释、大白话、示例和避坑提醒', () => {
    expect(terms.length).toBeGreaterThanOrEqual(12);
    expectUniqueIds(terms);
    for (const term of terms) {
      expect(term.detail.length).toBeGreaterThan(50);
      expect(term.plain.length).toBeGreaterThan(20);
      expect(term.example.length).toBeGreaterThan(15);
      expect(term.pitfalls.length).toBeGreaterThanOrEqual(3);
      expect(term.related.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('每条工作流都有从基线到试点的完整步骤和验收指标', () => {
    expectUniqueIds(workflows);
    for (const workflow of workflows) {
      expect(workflow.steps.length).toBeGreaterThanOrEqual(5);
      expect(workflow.prompt.length).toBeGreaterThan(100);
      expect(workflow.metrics.length).toBeGreaterThanOrEqual(4);
      for (const step of workflow.steps) expect(step.deliverable.length).toBeGreaterThan(4);
    }
  });

  it('变现路线包含验证步骤、风险、来源和非收益承诺说明', () => {
    expectUniqueIds(monetizationRoutes);
    for (const route of monetizationRoutes) {
      expect(route.steps.length).toBeGreaterThanOrEqual(5);
      expect(route.risks.length).toBeGreaterThanOrEqual(3);
      expect(route.source).toMatch(/^https:\/\//);
      expect(route.trialPrice).toContain('不是收益承诺');
      expect(route.outreach.length).toBeGreaterThan(80);
    }
  });

  it('公开案例均提供原始链接、数据和适用边界', () => {
    expectUniqueIds(caseStudies);
    for (const item of caseStudies) {
      expect(item.source).toMatch(/^https:\/\//);
      expect(item.stats.length).toBe(3);
      expect(item.caveat.length).toBeGreaterThan(30);
    }
  });

  it('学习路径任务 ID 唯一且包含可交付作品', () => {
    expect(roadmap).toHaveLength(4);
    expectUniqueIds(roadmap.flatMap((stage) => stage.tasks));
    for (const stage of roadmap) expect(stage.project).toContain('阶段作品');
  });
});

describe('资讯数据', () => {
  it('内置精选包含原文链接与行动建议', () => {
    expectUniqueIds(fallbackNews);
    for (const item of fallbackNews) {
      expect(item.url).toMatch(/^https:\/\//);
      expect(item.summary.length).toBeGreaterThan(30);
      expect(item.action.length).toBeGreaterThan(20);
    }
  });

  it('每日生成文件按日期倒序、链接唯一且字段完整', () => {
    expect(generatedNews.items.length).toBeGreaterThan(0);
    const canonicalUrls = generatedNews.items.map((item) => item.url.replace(/[?#].*$/, '').replace(/\/$/, ''));
    expect(new Set(canonicalUrls).size).toBe(canonicalUrls.length);
    for (let index = 1; index < generatedNews.items.length; index += 1) {
      expect(new Date(generatedNews.items[index - 1].publishedAt).getTime()).toBeGreaterThanOrEqual(new Date(generatedNews.items[index].publishedAt).getTime());
    }
    for (const item of generatedNews.items) {
      expect(item.title.length).toBeGreaterThan(5);
      expect(item.url).toMatch(/^https:\/\//);
      expect(item.why.length).toBeGreaterThan(10);
      expect(item.action.length).toBeGreaterThan(10);
    }
  });
});
