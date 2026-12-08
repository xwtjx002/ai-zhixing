import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, BriefcaseBusiness, CalendarDays, Check, Clock3, Copy, Cpu, ExternalLink, FileText, Search, ShieldAlert, Wrench, X } from 'lucide-react';
import type { AgentGuide, MonetizationRoute, NewsItem, Term, Workflow } from '../types';
import { formatChineseDate, matchesQuery } from '../lib/utils';
import { LinkChips } from './LinkChips';

export type Selection =
  | { kind: 'news'; data: NewsItem }
  | { kind: 'term'; data: Term }
  | { kind: 'workflow'; data: Workflow }
  | { kind: 'route'; data: MonetizationRoute }
  | { kind: 'agent'; data: AgentGuide };

interface ModalShellProps {
  children: ReactNode;
  onClose: () => void;
  label: string;
  wide?: boolean;
}

function ModalShell({ children, onClose, label, wide = false }: ModalShellProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll<HTMLElement>('button, a[href], input, [tabindex]:not([tabindex="-1"])');
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', handleKey); };
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className={`detail-drawer ${wide ? 'detail-drawer-wide' : ''}`} role="dialog" aria-modal="true" aria-label={label} ref={panelRef}>
        <button className="drawer-close icon-button" onClick={onClose} aria-label="关闭详情" autoFocus><X size={21} /></button>
        {children}
      </div>
    </div>
  );
}

interface SearchModalProps {
  news: NewsItem[];
  terms: Term[];
  workflows: Workflow[];
  routes: MonetizationRoute[];
  agents: AgentGuide[];
  onClose: () => void;
  onSelect: (selection: Selection) => void;
}

export function SearchModal({ news, terms, workflows, routes, agents, onClose, onSelect }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const results = [
    ...agents.filter((item) => matchesQuery(query, item.name, item.vendor, item.tagline, item.summary, item.kind, item.region)).slice(0, 5).map((data) => ({ kind: 'agent' as const, data, title: `${data.name} · ${data.vendor}`, meta: `智能体教程 / ${data.region} / ${data.kind}`, icon: Cpu })),
    ...terms.filter((item) => matchesQuery(query, item.name, item.english, item.short, item.category)).slice(0, 4).map((data) => ({ kind: 'term' as const, data, title: `${data.name} · ${data.english}`, meta: `术语 / ${data.category}`, icon: BookOpen })),
    ...workflows.filter((item) => matchesQuery(query, item.title, item.subtitle, item.description)).slice(0, 3).map((data) => ({ kind: 'workflow' as const, data, title: data.title, meta: '降本增效 / 实操教程', icon: Wrench })),
    ...routes.filter((item) => matchesQuery(query, item.title, item.tagline, item.bestFor)).slice(0, 3).map((data) => ({ kind: 'route' as const, data, title: data.title, meta: 'AI 变现 / 商业验证', icon: BriefcaseBusiness })),
    ...news.filter((item) => matchesQuery(query, item.title, item.summary, item.source, item.category)).slice(0, 4).map((data) => ({ kind: 'news' as const, data, title: data.title, meta: `${data.source} / ${formatChineseDate(data.publishedAt)}`, icon: FileText })),
  ].slice(0, 12);

  return (
    <div className="search-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="search-modal" role="dialog" aria-modal="true" aria-label="搜索全站内容">
        <div className="search-input-wrap"><Search size={21} /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索术语、教程、资讯…" aria-label="搜索关键词" /><button onClick={onClose}>ESC</button></div>
        <div className="search-results">
          <p className="search-result-label">{query ? `找到 ${results.length} 条相关内容` : '推荐学习内容'}</p>
          {results.map((result) => {
            const Icon = result.icon;
            return <button className="search-result" key={`${result.kind}-${result.data.id}`} onClick={() => onSelect({ kind: result.kind, data: result.data } as Selection)}><span className="search-result-icon"><Icon size={19} /></span><span><strong>{result.title}</strong><small>{result.meta}</small></span><ArrowRight size={17} /></button>;
          })}
          {results.length === 0 && <div className="empty-state"><Search size={28} /><h3>暂时没有找到“{query}”</h3><p>试试“RAG”“客服”“内容”或“变现”。</p></div>}
        </div>
        <div className="search-hint"><span>点击结果查看完整内容</span><span>知识库共 {terms.length + workflows.length + routes.length + news.length + agents.length} 条</span></div>
      </div>
    </div>
  );
}

function CopyButton({ text, onCopy, label = '复制模板' }: { text: string; onCopy: (text: string) => void; label?: string }) {
  const [copied, setCopied] = useState(false);
  return <button className="button button-outline button-small" onClick={() => { onCopy(text); setCopied(true); window.setTimeout(() => setCopied(false), 1800); }}>{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? '已复制' : label}</button>;
}

export function DetailDrawer({ selection, onClose, onCopy, onJump, readAgents = [], onToggleAgent }: {
  selection: Selection;
  onClose: () => void;
  onCopy: (text: string) => void;
  onJump: (href: string) => void;
  readAgents?: string[];
  onToggleAgent?: (id: string) => void;
}) {
  if (selection.kind === 'agent') {
    const agent = selection.data;
    const isRead = readAgents.includes(agent.id);
    return <ModalShell onClose={onClose} label={`${agent.name}上手教程`} wide>
      <div className="drawer-hero agent-drawer-hero" data-accent={agent.accent}>
        <div className="drawer-kicker"><span>{agent.region}</span><span>{agent.kind}</span><span>难度 {agent.difficulty}/5</span><span>约 {agent.minutes} 分钟</span></div>
        <h2>{agent.name}</h2>
        <p className="drawer-english">{agent.vendor}</p>
        <p className="drawer-lead">{agent.summary}</p>
        <div className="drawer-meta-grid">
          <span><Clock3 size={16} />{agent.pricing}</span>
          <span><Wrench size={16} />前置：{agent.prerequisites}</span>
        </div>
        <div className="agent-drawer-links">
          <LinkChips links={[{ label: '官网', href: agent.site }, { label: '官方文档', href: agent.docs }, { label: '定价页', href: agent.pricingUrl }]} onJump={onJump} compact />
        </div>
      </div>

      <div className="plain-language-box"><span>先看结论</span><p>{agent.tagline}</p></div>

      <div className="agent-drawer-facts">
        <div><span>最适合</span><p>{agent.bestFor}</p></div>
        <div><span>不适合</span><p>{agent.notFor}</p></div>
      </div>

      <DrawerSection number="01" title="照着做，跑通一遍">
        <div className="tutorial-steps agent-steps">
          {agent.steps.map((step, index) => (
            <div className="tutorial-step" key={step.title}>
              <span className="step-index">{index + 1}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.action}</p>
                {step.command && (
                  <div className="agent-command">
                    <pre>{step.command}</pre>
                    <CopyButton text={step.command} onCopy={onCopy} label="复制命令" />
                  </div>
                )}
                <small><Check size={14} />自检：{step.check}</small>
                {step.link && <LinkChips links={[step.link]} onJump={onJump} compact />}
              </div>
            </div>
          ))}
        </div>
      </DrawerSection>

      <DrawerSection number="02" title="跑通后要交付的东西">
        <div className="action-advice"><span>交付物</span><p>{agent.deliverable}</p></div>
      </DrawerSection>

      <DrawerSection number="03" title="逐步深入">
        <ul className="check-list">{agent.advanced.map((item) => <li key={item}><ArrowRight size={16} />{item}</li>)}</ul>
      </DrawerSection>

      <DrawerSection number="04" title="别踩这些坑">
        <ul className="warning-list">{agent.pitfalls.map((item) => <li key={item}><ShieldAlert size={16} />{item}</li>)}</ul>
      </DrawerSection>

      <DrawerSection number="05" title="自测清单">
        <ul className="check-list">{agent.checklist.map((item) => <li key={item}><Check size={16} />{item}</li>)}</ul>
      </DrawerSection>

      {onToggleAgent && (
        <button
          type="button"
          className={`button button-full agent-drawer-done ${isRead ? 'button-outline' : 'button-primary'}`}
          onClick={() => onToggleAgent(agent.id)}
          aria-pressed={isRead}
        >
          <Check size={17} />{isRead ? `已跑通 · 获得 ${agent.xp} XP` : `我跑通了，领取 ${agent.xp} XP`}
        </button>
      )}
    </ModalShell>;
  }

  if (selection.kind === 'term') {
    const term = selection.data;
    return <ModalShell onClose={onClose} label={`${term.name}术语解释`}>
      <div className="drawer-hero"><div className="drawer-kicker"><span>{term.category}</span><span>{term.level}</span></div><h2>{term.name}</h2><p className="drawer-english">{term.english}</p><p className="drawer-lead">{term.short}</p></div>
      <div className="plain-language-box"><span>大白话解释</span><p>{term.plain}</p></div>
      <DrawerSection number="01" title="再深入一点"><p>{term.detail}</p></DrawerSection>
      <DrawerSection number="02" title="一个具体例子"><div className="example-box"><FileText size={19} /><p>{term.example}</p></div></DrawerSection>
      <DrawerSection number="03" title="什么时候会用到"><div className="tag-list">{term.useCases.map((item) => <span key={item}>{item}</span>)}</div></DrawerSection>
      <DrawerSection number="04" title="别踩这些坑"><ul className="warning-list">{term.pitfalls.map((item) => <li key={item}><ShieldAlert size={16} />{item}</li>)}</ul></DrawerSection>
      {term.docs && term.docs.length > 0 && <DrawerSection number="05" title="官方文档与延伸阅读"><LinkChips links={term.docs} onJump={onJump} /></DrawerSection>}
      <div className="related-terms"><span>继续了解</span><div>{term.related.map((item) => <span key={item}>{item}</span>)}</div></div>
    </ModalShell>;
  }

  if (selection.kind === 'news') {
    const item = selection.data;
    return <ModalShell onClose={onClose} label={item.title}>
      <div className="drawer-hero news-drawer-hero"><div className="drawer-kicker"><span>{item.category}</span><span>{formatChineseDate(item.publishedAt)}</span></div><h2>{item.title}</h2><div className="news-source-line"><span>{item.source}</span><span><Clock3 size={14} />{item.readTime} 分钟</span></div></div>
      <DrawerSection number="01" title="发生了什么"><p>{item.summary}</p></DrawerSection>
      <DrawerSection number="02" title="为什么值得关注"><p>{item.why}</p></DrawerSection>
      <div className="action-advice"><span>给你的行动建议</span><p>{item.action}</p></div>
      <div className="source-policy"><ShieldAlert size={18} /><p>摘要用于学习导读，具体参数、时间和结论请以原始信源为准。</p></div>
      <a className="button button-primary button-full" href={item.url} target="_blank" rel="noreferrer">访问原始信源<ExternalLink size={17} /></a>
    </ModalShell>;
  }

  if (selection.kind === 'workflow') {
    const workflow = selection.data;
    return <ModalShell onClose={onClose} label={`${workflow.title}完整教程`} wide>
      <div className="drawer-hero"><div className="drawer-kicker"><span>降本增效</span><span>{workflow.level}</span></div><h2>{workflow.title}</h2><p className="drawer-lead">{workflow.description}</p><div className="drawer-meta-grid"><span><Clock3 size={16} />{workflow.duration}</span><span><Wrench size={16} />{workflow.tools.join(' + ')}</span></div></div>
      <div className="action-advice"><span>本次试点要交付什么</span><p>{workflow.outcome}</p></div>
      <DrawerSection number="01" title="从入门到上线的操作步骤"><div className="tutorial-steps">{workflow.steps.map((step, index) => <div className="tutorial-step" key={step.title}><span className="step-index">{index + 1}</span><div><h3>{step.title}</h3><p>{step.description}</p><small><Check size={14} />交付物：{step.deliverable}</small>{step.links && step.links.length > 0 && <LinkChips links={step.links} onJump={onJump} compact />}</div></div>)}</div></DrawerSection>
      {workflow.links && workflow.links.length > 0 && <DrawerSection number="02" title="配套工具与文档"><LinkChips links={workflow.links} onJump={onJump} /></DrawerSection>}
      <DrawerSection number="02" title="可直接改写的提示词"><div className="prompt-box"><pre>{workflow.prompt}</pre><CopyButton text={workflow.prompt} onCopy={onCopy} /></div></DrawerSection>
      <DrawerSection number="03" title="怎么判断有没有效果"><div className="metrics-grid">{workflow.metrics.map((item) => <span key={item}><Check size={15} />{item}</span>)}</div><p className="small-note">先记录至少一周基线，再开始试点。节省时间不等于可直接折算为现金，人员成本变化需要单独核算。</p></DrawerSection>
    </ModalShell>;
  }

  const route = selection.data;
  return <ModalShell onClose={onClose} label={`${route.title}商业验证教程`} wide>
    <div className="drawer-hero"><div className="drawer-kicker"><span>AI 变现</span><span>{route.validationCycle}</span></div><h2>{route.title}</h2><p className="drawer-lead">{route.tagline}</p></div>
    <div className="route-facts"><div><span>适合谁</span><p>{route.bestFor}</p></div><div><span>测试成本</span><p>{route.startCost}</p></div><div><span>试点报价参考</span><p>{route.trialPrice}</p></div></div>
    <DrawerSection number="01" title="你具体交付什么"><ul className="check-list">{route.deliverables.map((item) => <li key={item}><Check size={16} />{item}</li>)}</ul></DrawerSection>
    <DrawerSection number="02" title="从 0 到第一笔验证"><div className="tutorial-steps">{route.steps.map((step, index) => <div className="tutorial-step" key={step.day}><span className="step-index">{index + 1}</span><div><small className="step-day"><CalendarDays size={13} />{step.day}</small><h3>{step.title}</h3><p>{step.description}</p></div></div>)}</div></DrawerSection>
    <DrawerSection number="03" title="可直接使用的邀约话术"><div className="prompt-box"><pre>{route.outreach}</pre><CopyButton text={route.outreach} onCopy={onCopy} label="复制话术" /></div></DrawerSection>
    <div className="evidence-box"><span>公开需求依据</span><p>{route.evidence}</p><a href={route.source} target="_blank" rel="noreferrer">{route.sourceLabel}<ArrowUpRight size={15} /></a></div>
    <DrawerSection number="04" title="先确认这些风险"><ul className="warning-list">{route.risks.map((item) => <li key={item}><ShieldAlert size={16} />{item}</li>)}</ul><p className="small-note">本站提供学习与商业验证方法，不构成投资、法律或收益承诺。实际成交取决于能力、客户、交付和当地市场。</p></DrawerSection>
  </ModalShell>;
}

function DrawerSection({ number, title, children }: { number: string; title: string; children: ReactNode }) {
  return <section className="drawer-section"><div className="drawer-section-title"><span>{number}</span><h3>{title}</h3></div>{children}</section>;
}
