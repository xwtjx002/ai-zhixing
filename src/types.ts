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
  /** 官方文档 / 权威出处，可直接跳转 */
  docs?: JumpLink[];
}

export interface TutorialStep {
  title: string;
  description: string;
  deliverable: string;
  /** 该步可跳转的工具文档 */
  links?: JumpLink[];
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
  /** 工具官方文档与延伸阅读 */
  links?: JumpLink[];
  /** 关联的智能体教程 id */
  agentIds?: string[];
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

export type RankGroup = '入门' | '进阶' | '精通' | '大神';

/** 站内可跳转的链接：内部锚点 / 站内实体 / 外部官方地址 */
export interface JumpLink {
  label: string;
  /** 站内锚点（#roadmap）、站内实体（term:llm / agent:coze / task:f1）或 https 外链 */
  href: string;
  kind?: 'internal' | 'external';
}

export interface RoadmapTask {
  id: string;
  label: string;
  minutes: number;
  detail: string;
  deliverable: string;
  skill: SkillKey;
  xp: number;
  tier: '基础' | '进阶' | '实战';
  /** 该任务要读的官方资料 / 要打开的站内内容 */
  links?: JumpLink[];
  /** 关联术语 id，点击直接打开术语抽屉 */
  termIds?: string[];
  /** 关联智能体教程 id，点击直接打开教程抽屉 */
  agentIds?: string[];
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
  resources: JumpLink[];
  /** 该阶段对应的段位组 */
  rank: RankGroup;
}

export interface Achievement {
  id: string;
  name: string;
  code: string;
  description: string;
  /** 解锁所需的已完成任务数；stage 型成就另行判定 */
  threshold: number;
  kind: 'count' | 'stage' | 'all' | 'agent' | 'agent-region' | 'project';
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
  /** 代表产品与官方入口 */
  links?: JumpLink[];
}

/* ───────────── 智能体上手教程 ───────────── */

export type AgentRegion = '国内' | '国外';

export type AgentKind = '办公执行' | '编码研发' | '编排平台' | '开发框架' | '个人助理' | '研究检索';

export interface AgentStep {
  title: string;
  /** 具体点哪里、填什么 */
  action: string;
  /** 可一键复制的命令或提示词 */
  command?: string;
  /** 做到什么算这一步通过 */
  check: string;
  /** 该步骤对应的官方文档 */
  link?: JumpLink;
}

export interface AgentGuide {
  id: string;
  name: string;
  vendor: string;
  region: AgentRegion;
  kind: AgentKind;
  accent: AccentKey;
  tagline: string;
  summary: string;
  /** 最适合谁 */
  bestFor: string;
  /** 不适合谁 */
  notFor: string;
  /** 官网入口 */
  site: string;
  /** 官方文档 */
  docs: string;
  /** 定价说明 */
  pricing: string;
  /** 定价页 */
  pricingUrl: string;
  /** 上手前置条件 */
  prerequisites: string[];
  /** 完整跑通一遍需要多久（分钟） */
  minutes: number;
  /** 上手难度 1–5 */
  difficulty: number;
  /** 权限/可控性 1–5 */
  control: number;
  /** 能力上限 1–5 */
  power: number;
  steps: AgentStep[];
  /** 跑完之后你手上有什么 */
  deliverable: string;
  /** 进阶用法 */
  advanced: string[];
  /** 常见坑 */
  pitfalls: string[];
  /** 可勾选的自检清单 */
  checklist: string[];
  /** 关联学习任务 */
  relatedTaskIds: string[];
  /** 关联术语 */
  relatedTermIds: string[];
  xp: number;
}

/* ───────────── 段位体系 ───────────── */

export interface RankTier {
  id: string;
  /** 大段位：入门 / 进阶 / 精通 / 大神 */
  group: RankGroup;
  /** 大段位内的序号，从 1 开始 */
  step: number;
  /** 全站唯一等级号，从 0 开始 */
  level: number;
  title: string;
  code: string;
  /** 累计 XP 门槛 */
  minXp: number;
  /** 必须通关的阶段 id */
  requireStages: string[];
  /** 必须完成的「实战」任务数 */
  requirePractice: number;
  /** 必须交付的阶段作品数 */
  requireProjects: number;
  /** 段位考核：实操题，做完才算真的到位 */
  exam: string;
  /** 考核交付物 */
  examDeliverable: string;
  /** 解锁后你能做到什么 */
  perk: string;
  accent: AccentKey;
}

/* ───────────── 每日知识库 ───────────── */

export interface KnowledgeDrill {
  id: string;
  question: string;
  hint: string;
  answer: string;
  /** 关联任务或术语 */
  ref?: JumpLink;
}

export interface KnowledgeEntry {
  id: string;
  title: string;
  body: string;
  tag: '概念' | '工具' | '方法' | '避坑' | '行业';
  source: string;
  url: string;
  date: string;
}

export interface KnowledgePayload {
  generatedAt: string;
  /** 当天的轮换种子 */
  seed: number;
  /** 知识条目（已按日期轮换，首条即今日推荐） */
  entries: KnowledgeEntry[];
  /** 每日一练题库（已按日期轮换，首条即今日题目） */
  drills: KnowledgeDrill[];
}
