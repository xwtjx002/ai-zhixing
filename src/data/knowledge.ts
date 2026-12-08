import type { KnowledgeDrill, KnowledgeEntry } from '../types';

/** 站点内置的知识库兜底数据，联网文件不可用时使用 */
export const fallbackKnowledge: { generatedAt: string; seed: number; entries: KnowledgeEntry[]; drills: KnowledgeDrill[] } = {
  generatedAt: '2026-12-08T00:00:00.000Z',
  seed: 0,
  entries: [
    {
      id: 'kb-prompt-four-part',
      title: '提示词的四段式结构',
      body: '稳定的提示词几乎都是四段：角色（你是谁）、输入（给你什么）、规则（硬约束是什么）、输出格式（长什么样）。缺任何一段，返工率都会明显上升。最容易漏的是「规则」——不写「无依据时拒答」，模型就会硬编。',
      tag: '方法',
      source: 'Anthropic 提示词工程指南',
      url: 'https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview',
      date: '2026-12-01',
    },
    {
      id: 'kb-step-limit',
      title: '智能体必须设步数上限',
      body: '没有步数上限的 Agent 迟早会陷入循环：反复调同一个工具、反复重试同一个失败请求。一个循环提示词就能烧掉整月额度。实现上在状态里维护已执行步数，超过上限强制走结束节点。',
      tag: '避坑',
      source: 'LangGraph 官方文档',
      url: 'https://langchain-ai.github.io/langgraph/',
      date: '2026-12-03',
    },
    {
      id: 'kb-human-gate',
      title: '高风险动作永远留人工闸门',
      body: '付款、删除、外发消息、提交审批——这四类动作一律设成「执行前需确认」。这类动作出错后无法自动回滚，人工闸门的成本是一秒确认，事故的成本是道歉加赔偿。',
      tag: '避坑',
      source: 'Anthropic 安全护栏',
      url: 'https://docs.anthropic.com/en/docs/test-and-evaluate/strengthen-guardrails',
      date: '2026-12-07',
    },
    {
      id: 'kb-agents-md',
      title: '给编码智能体写一份项目规范文件',
      body: '这是收益最高的一步。写清技术栈、代码风格、测试命令、禁止事项，编码 Agent 每次都会遵守。不写的话，它每次都按自己的习惯写，你要反复纠正。',
      tag: '方法',
      source: 'Claude Code 文档',
      url: 'https://code.claude.com/docs',
      date: '2026-12-08',
    },
  ],
  drills: [
    {
      id: 'dr-01',
      question: '你要给一个客服智能体写人设，下列哪句必须写进规则里？',
      hint: '想想什么情况下模型会硬编答案。',
      answer: '必须写「资料里没有的信息只回复『该问题需要人工确认』，不要猜测」。这句是拒答边界，缺了它模型就会用听起来合理的语气编答案。',
      ref: { label: '术语 · 提示词', href: 'term:prompt' },
    },
    {
      id: 'dr-03',
      question: '你写了一个会调用工具的智能体，它陷入死循环反复调同一个工具。问题出在哪，怎么修？',
      hint: '状态里少了什么？',
      answer: '没设步数上限。修法：在状态里维护已执行步数，超过上限强制走结束节点；同时给工具调用加失败重试上限。',
      ref: { label: '教程 · LangGraph', href: 'agent:langgraph' },
    },
    {
      id: 'dr-07',
      question: '智能体要执行「给客户发邮件」这个动作，该怎么设置？',
      hint: '这类动作出错后能自动回滚吗？',
      answer: '设成执行前需人工确认。付款、删除、外发消息、提交审批这四类动作一律留人工闸门——它们出错后无法自动回滚。',
      ref: { label: '术语 · AI 智能体', href: 'term:agent' },
    },
  ],
};

/** 按日期确定性轮换，保证同一天看到的内容一致、不同天不同 */
export function rotateByDate<T>(list: T[], date: Date): T[] {
  if (list.length === 0) return [];
  const epoch = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const offset = Math.floor(epoch / 86400000) % list.length;
  return [...list.slice(offset), ...list.slice(0, offset)];
}

/** 统一把时间戳转成「MM-DD HH:mm」 */
export function formatStamp(value: string | null | undefined): string {
  if (!value) return '未知时间';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '未知时间';
  const pad = (input: number) => String(input).padStart(2, '0');
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
