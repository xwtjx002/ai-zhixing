import type { RankTier } from '../types';

/**
 * 段位体系：4 大段（入门 / 进阶 / 精通 / 大神）× 每段 2 级 = 8 级。
 *
 * 晋升条件是「与」关系，四项全部满足才升级：
 *   1. 累计 XP ≥ minXp
 *   2. requireStages 里的阶段全部通关（任务全勾）
 *   3. 已完成「实战」档任务 ≥ requirePractice 个
 *   4. 已验收阶段作品 ≥ requireProjects 个
 *
 * XP 来源：完成学习任务 + 跑通 Agent 教程（两者都会计入）。
 * 最高段位 LV.7 的门槛低于全站 XP 上限，保证一定可达。
 */
export const rankTiers: RankTier[] = [
  {
    id: 'observer',
    group: '入门',
    step: 1,
    level: 0,
    title: '观察者',
    code: 'LV.0 OBSERVER',
    minXp: 0,
    requireStages: [],
    requirePractice: 0,
    requireProjects: 0,
    exam: '注册任意一个智能体平台，跑通一次完整对话，并把它能做什么、不能做什么各写一句。',
    examDeliverable: '两句话记录 + 一张对话截图',
    perk: '解锁全部学习内容浏览权限',
    accent: 'cyan',
  },
  {
    id: 'operator',
    group: '入门',
    step: 2,
    level: 1,
    title: '接线员',
    code: 'LV.1 OPERATOR',
    minXp: 200,
    requireStages: ['foundation'],
    requirePractice: 0,
    requireProjects: 0,
    exam: '给一个完全不懂 AI 的人讲清 4 个核心术语，并说明 3 类绝对不能交给 AI 的任务。对方能复述出来才算过。',
    examDeliverable: '一张能力边界清单 + 对方的复述记录',
    perk: '能判断一条 AI 新闻是事实还是营销',
    accent: 'cyan',
  },
  {
    id: 'tuner',
    group: '进阶',
    step: 1,
    level: 2,
    title: '调参师',
    code: 'LV.2 TUNER',
    minXp: 450,
    requireStages: ['foundation', 'tooling'],
    requirePractice: 2,
    requireProjects: 1,
    exam: '交出一个提示词模板，它在 10 组输入（含 3 组脏数据）上跑过，并写明它在哪类输入下会崩。',
    examDeliverable: '模板 v2 + 10 行测试记录 + 失败模式归类',
    perk: '能把一次好运气压成别人也能复现的方法',
    accent: 'magenta',
  },
  {
    id: 'tamer',
    group: '进阶',
    step: 2,
    level: 3,
    title: '驯兽师',
    code: 'LV.3 AGENT TAMER',
    minXp: 1250,
    requireStages: ['foundation', 'tooling', 'workflow', 'agents'],
    requirePractice: 6,
    requireProjects: 2,
    exam: '让一个智能体完成一件你真实工作里的事，保留完整执行轨迹，并指出它在哪一步走偏、你怎么修的。',
    examDeliverable: '轨迹日志 + 走偏点分析 + 修复后的对比',
    perk: '能独立把 Agent 接进一条真实业务流程',
    accent: 'lime',
  },
  {
    id: 'evaluator',
    group: '精通',
    step: 1,
    level: 4,
    title: '评测官',
    code: 'LV.4 EVALUATOR',
    minXp: 1700,
    requireStages: ['foundation', 'tooling', 'workflow', 'agents', 'eval'],
    requirePractice: 9,
    requireProjects: 3,
    exam: '交出 30 题回归集和一次双模型对比结论。评分口径必须先写死再跑分，事后不许改。',
    examDeliverable: '30 题回归集 + 评分口径 + 双模型对比结论',
    perk: '能用数字而不是感觉判断「有没有变好」',
    accent: 'amber',
  },
  {
    id: 'architect',
    group: '精通',
    step: 2,
    level: 5,
    title: '架构师',
    code: 'LV.5 ARCHITECT',
    minXp: 2100,
    requireStages: ['foundation', 'tooling', 'workflow', 'agents', 'eval', 'business'],
    requirePractice: 12,
    requireProjects: 4,
    exam: '交付一套带人工闸门、步数上限和护栏的完整 Agent 系统，并演示一次失败时如何回滚。',
    examDeliverable: '可运行系统 + 权限清单 + 回滚演示录屏',
    perk: '能设计别人照着就能落地的 Agent 架构',
    accent: 'amber',
  },
  {
    id: 'monetizer',
    group: '大神',
    step: 1,
    level: 6,
    title: '变现者',
    code: 'LV.6 MONETIZER',
    minXp: 2600,
    requireStages: ['foundation', 'tooling', 'workflow', 'agents', 'eval', 'business'],
    requirePractice: 14,
    requireProjects: 5,
    exam: '拿到一次真实付费或一份书面试点反馈（否定也算）。必须能定位到客户原话，不能靠自己总结。',
    examDeliverable: '试点反馈原件 + 真实时薪核算 + 放大/停止决策',
    perk: '能把 AI 能力变成有人愿意付钱的交付物',
    accent: 'magenta',
  },
  {
    id: 'master',
    group: '大神',
    step: 2,
    level: 7,
    title: '知行合一',
    code: 'LV.7 MASTER',
    minXp: 3400,
    requireStages: ['foundation', 'tooling', 'workflow', 'agents', 'eval', 'business'],
    requirePractice: 16,
    requireProjects: 6,
    exam: '交付一份别人能照着跑通的完整方法论：包含你的模板、评测集、踩坑清单和一份真实客户验证报告。',
    examDeliverable: '方法论文档 + 可复现的仓库 + 客户验证报告',
    perk: '你的方法可以被别人直接复用，而不只是你自己会用',
    accent: 'lime',
  },
];

export const rankGroups = ['入门', '进阶', '精通', '大神'] as const;

export function findRankByXp(xp: number): RankTier {
  let current = rankTiers[0];
  for (const tier of rankTiers) {
    if (xp >= tier.minXp) current = tier;
  }
  return current;
}
