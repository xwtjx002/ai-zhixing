export type NewsCategory = '大模型' | '智能体' | '行业应用' | '安全与政策' | '开源生态';

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  source: string;
  url: string;
  publishedAt: string;
  category: NewsCategory;
  readTime: number;
  why: string;
  action: string;
}

export interface Term {
  id: string;
  name: string;
  english: string;
  category: '基础概念' | '模型技术' | '应用开发';
  level: '入门' | '进阶';
  short: string;
  plain: string;
  detail: string;
  example: string;
  useCases: string[];
  pitfalls: string[];
  related: string[];
}

export interface TutorialStep {
  title: string;
  description: string;
  deliverable: string;
}

export interface Workflow {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  description: string;
  level: string;
  duration: string;
  tools: string[];
  outcome: string;
  steps: TutorialStep[];
  prompt: string;
  metrics: string[];
}

export interface CaseStudy {
  id: string;
  company: string;
  industry: string;
  title: string;
  summary: string;
  source: string;
  sourceLabel: string;
  stats: { value: string; label: string }[];
  lessons: string[];
  caveat: string;
}

export interface MonetizationRoute {
  id: string;
  number: string;
  title: string;
  tagline: string;
  bestFor: string;
  startCost: string;
  validationCycle: string;
  trialPrice: string;
  deliverables: string[];
  steps: { day: string; title: string; description: string }[];
  evidence: string;
  source: string;
  sourceLabel: string;
  risks: string[];
  outreach: string;
}

export type SkillKey = 'concept' | 'prompt' | 'workflow' | 'eval' | 'business' | 'stack';

export type AccentKey = 'cyan' | 'magenta' | 'lime' | 'amber';

export interface RoadmapTask {
  id: string;
  label: string;
  minutes: number;
  detail: string;
  deliverable: string;
  skill: SkillKey;
  xp: number;
  tier: '基础' | '进阶' | '实战';
}

export interface RoadmapStage {
  id: string;
  days: string;
  title: string;
  subtitle: string;
  goal: string;
  tasks: RoadmapTask[];
  project: string;
  codename: string;
  accent: AccentKey;
  brief: string;
  outcomes: string[];
  checkpoint: string;
  resources: { label: string; href: string }[];
}

export interface Achievement {
  id: string;
  name: string;
  code: string;
  description: string;
  /** 解锁所需的已完成任务数；stage 型成就另行判定 */
  threshold: number;
  kind: 'count' | 'stage' | 'all';
  stageId?: string;
}

export interface GearItem {
  id: string;
  name: string;
  vendor: string;
  category: '对话模型' | '检索知识库' | '自动化编排' | '编码助手' | '多模态创作' | '评测治理';
  tagline: string;
  summary: string;
  bestFor: string;
  cost: string;
  learningCurve: number;
  power: number;
  control: number;
  ecosystem: number;
  stack: string[];
  alternative: string;
  caution: string;
  accent: AccentKey;
}
