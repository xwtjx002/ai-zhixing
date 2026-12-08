import { describe, expect, it } from 'vitest';
import { caseStudies, fallbackNews, gearItems, monetizationRoutes, roadmap, terms, workflows } from './content';
import { agentGuides, agentKinds, agentRegions, findAgent } from './agents';
import { findRankByXp, rankGroups, rankTiers } from './ranks';
import { fallbackKnowledge, rotateByDate } from './knowledge';
import generatedNews from '../../public/data/news.json';
import curated from '../../scripts/curated-knowledge.json';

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

  it('术语的官方文档链接全部可跳转', () => {
    for (const term of terms) {
      expect(term.docs, `${term.id} 缺少文档链接`).toBeDefined();
      expect(term.docs!.length).toBeGreaterThanOrEqual(1);
      for (const link of term.docs!) {
        expect(link.label.length).toBeGreaterThan(1);
        expect(link.href).toMatch(/^(https:\/\/|#|term:|agent:|task:)/);
      }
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

  it('工作流的配套链接指向真实 Agent 教程', () => {
    for (const workflow of workflows) {
      expect(workflow.links, `${workflow.id} 缺少链接`).toBeDefined();
      expect(workflow.links!.length).toBeGreaterThanOrEqual(1);
      for (const agentId of workflow.agentIds ?? []) {
        expect(findAgent(agentId), `${workflow.id} 引用了不存在的 Agent：${agentId}`).toBeDefined();
      }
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

  it('装备档案都带可跳转链接', () => {
    expectUniqueIds(gearItems);
    for (const item of gearItems) {
      expect(item.links, `${item.id} 缺少链接`).toBeDefined();
      expect(item.links!.length).toBeGreaterThanOrEqual(1);
      for (const link of item.links!) expect(link.href).toMatch(/^(https:\/\/|#|term:|agent:|task:)/);
    }
  });

  it('学习路径为六个阶段，任务 ID 唯一且包含可交付作品', () => {
    expect(roadmap).toHaveLength(6);
    expectUniqueIds(roadmap.flatMap((stage) => stage.tasks));
    for (const stage of roadmap) expect(stage.project).toContain('阶段作品');
  });

  it('每个任务都有实操交付物、链接和可追溯的术语与教程', () => {
    const tasks = roadmap.flatMap((stage) => stage.tasks);
    expectUniqueIds(tasks);
    for (const task of tasks) {
      expect(task.deliverable.length, `${task.id} 缺少交付物`).toBeGreaterThan(8);
      expect(task.links, `${task.id} 缺少链接`).toBeDefined();
      expect(task.links!.length).toBeGreaterThanOrEqual(1);
      for (const link of task.links!) expect(link.href).toMatch(/^(https:\/\/|#|term:|agent:|task:)/);
      for (const termId of task.termIds ?? []) {
        expect(terms.some((term) => term.id === termId), `${task.id} 引用了不存在的术语：${termId}`).toBe(true);
      }
      for (const agentId of task.agentIds ?? []) {
        expect(findAgent(agentId), `${task.id} 引用了不存在的 Agent：${agentId}`).toBeDefined();
      }
    }
  });

  it('阶段延伸资料全部可跳转', () => {
    for (const stage of roadmap) {
      expect(stage.resources.length, `${stage.id} 缺少延伸资料`).toBeGreaterThanOrEqual(2);
      for (const link of stage.resources) expect(link.href).toMatch(/^(https:\/\/|#|term:|agent:|task:)/);
    }
  });
});

describe('智能体上手教程', () => {
  it('国内外教程数量均衡且字段完整', () => {
    expectUniqueIds(agentGuides);
    const domestic = agentGuides.filter((agent) => agent.region === '国内');
    const overseas = agentGuides.filter((agent) => agent.region === '国外');
    expect(domestic.length).toBeGreaterThanOrEqual(8);
    expect(overseas.length).toBeGreaterThanOrEqual(8);
    for (const agent of agentGuides) {
      expect(agent.steps.length, `${agent.id} 步骤太少`).toBeGreaterThanOrEqual(4);
      expect(agent.pitfalls.length, `${agent.id} 坑位太少`).toBeGreaterThanOrEqual(2);
      expect(agent.checklist.length, `${agent.id} 自检太少`).toBeGreaterThanOrEqual(3);
      expect(agent.advanced.length, `${agent.id} 进阶太少`).toBeGreaterThanOrEqual(2);
      expect(agent.site).toMatch(/^https:\/\//);
      expect(agent.docs).toMatch(/^https:\/\//);
      expect(agent.pricingUrl).toMatch(/^https:\/\//);
      expect(agent.xp).toBeGreaterThan(0);
      expect(agentRegions).toContain(agent.region);
      expect(agentKinds).toContain(agent.kind);
    }
  });

  it('每个步骤都有动作、自检和可选项命令链接', () => {
    for (const agent of agentGuides) {
      for (const step of agent.steps) {
        expect(step.title.length, `${agent.id} 步骤标题为空`).toBeGreaterThan(3);
        expect(step.action.length, `${agent.id} / ${step.title} 缺少动作`).toBeGreaterThan(15);
        expect(step.check.length, `${agent.id} / ${step.title} 缺少自检`).toBeGreaterThan(5);
        if (step.command) expect(step.command.length, `${agent.id} / ${step.title} 命令过短`).toBeGreaterThanOrEqual(2);
        if (step.link) expect(step.link.href).toMatch(/^(https:\/\/|#|term:|agent:|task:)/);
      }
    }
  });

  it('关联的任务与术语真实存在', () => {
    const taskIds = new Set(roadmap.flatMap((stage) => stage.tasks.map((task) => task.id)));
    for (const agent of agentGuides) {
      for (const taskId of agent.relatedTaskIds) expect(taskIds.has(taskId), `${agent.id} 关联了不存在的任务：${taskId}`).toBe(true);
      for (const termId of agent.relatedTermIds) expect(terms.some((term) => term.id === termId), `${agent.id} 关联了不存在的术语：${termId}`).toBe(true);
    }
  });
});

describe('段位体系', () => {
  it('覆盖入门到进阶到精通到大神四段共八级', () => {
    expect(rankGroups).toEqual(['入门', '进阶', '精通', '大神']);
    expect(rankTiers).toHaveLength(8);
    expectUniqueIds(rankTiers);
    for (const group of rankGroups) {
      expect(rankTiers.filter((tier) => tier.group === group).length, `${group} 段位不足两级`).toBe(2);
    }
    rankTiers.forEach((tier, index) => {
      expect(tier.level).toBe(index);
      expect(tier.minXp).toBeGreaterThanOrEqual(0);
      if (index > 0) expect(tier.minXp).toBeGreaterThan(rankTiers[index - 1].minXp);
    });
  });

  it('最高段位在做完所有任务与教程后一定可达', () => {
    const allTasks = roadmap.flatMap((stage) => stage.tasks);
    const taskXp = allTasks.reduce((sum, task) => sum + task.xp, 0);
    const agentXp = agentGuides.reduce((sum, agent) => sum + agent.xp, 0);
    const practice = allTasks.filter((task) => task.tier === '实战').length;
    const top = rankTiers[rankTiers.length - 1];
    expect(taskXp + agentXp).toBeGreaterThanOrEqual(top.minXp);
    expect(practice).toBeGreaterThanOrEqual(top.requirePractice);
    expect(roadmap.length).toBeGreaterThanOrEqual(top.requireProjects);
    expect(top.requireStages.length).toBeLessThanOrEqual(roadmap.length);
  });

  it('每一级都有考核、交付物和段位特权', () => {
    for (const tier of rankTiers) {
      expect(tier.exam.length, `${tier.id} 缺少考核`).toBeGreaterThan(10);
      expect(tier.examDeliverable.length, `${tier.id} 缺少考核交付物`).toBeGreaterThan(8);
      expect(tier.perk.length, `${tier.id} 缺少段位特权`).toBeGreaterThan(5);
    }
  });

  it('findRankByXp 按门槛返回不超过该 XP 的最高段位', () => {
    expect(findRankByXp(0).level).toBe(0);
    expect(findRankByXp(rankTiers[1].minXp).level).toBe(1);
    expect(findRankByXp(rankTiers[1].minXp - 1).level).toBe(0);
    expect(findRankByXp(999999).level).toBe(rankTiers.length - 1);
  });
});

describe('知识库', () => {
  it('策展知识条目字段完整且链接可跳转', () => {
    expectUniqueIds(curated.entries);
    expect(curated.entries.length).toBeGreaterThanOrEqual(20);
    for (const entry of curated.entries) {
      expect(entry.title.length).toBeGreaterThan(4);
      expect(entry.body.length).toBeGreaterThan(30);
      expect(['概念', '工具', '方法', '避坑', '行业']).toContain(entry.tag);
      expect(entry.url).toMatch(/^(https:\/\/|term:|agent:|task:|#)/);
      expect(entry.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('每日一练题目包含提示、答案和延伸跳转', () => {
    expectUniqueIds(curated.drills);
    expect(curated.drills.length).toBeGreaterThanOrEqual(15);
    for (const drill of curated.drills) {
      expect(drill.question.length).toBeGreaterThan(8);
      expect(drill.hint.length).toBeGreaterThan(3);
      expect(drill.answer.length).toBeGreaterThan(20);
      if (drill.ref) expect(drill.ref.href).toMatch(/^(https:\/\/|term:|agent:|task:|#)/);
    }
  });

  it('内置兜底数据可用且按日期轮换不丢条目', () => {
    expect(fallbackKnowledge.entries.length).toBeGreaterThanOrEqual(3);
    expect(fallbackKnowledge.drills.length).toBeGreaterThanOrEqual(3);
    const rotated = rotateByDate(fallbackKnowledge.entries, new Date('2026-12-08T00:00:00Z'));
    expect(rotated).toHaveLength(fallbackKnowledge.entries.length);
    expect(new Set(rotated.map((item) => item.id)).size).toBe(fallbackKnowledge.entries.length);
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
