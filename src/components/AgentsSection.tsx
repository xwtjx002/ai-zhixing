import { useMemo, useState } from 'react';
import { Check, CheckCircle2, Circle, Clock3, Cpu, ExternalLink, Gauge, Globe, Search, Shield, Sparkles, Terminal } from 'lucide-react';
import { agentGuides, agentKinds, agentRegions } from '../data/agents';
import type { AgentGuide, AgentKind, AgentRegion } from '../types';

interface AgentsSectionProps {
  readAgents: string[];
  onToggleRead: (id: string) => void;
  onOpenAgent: (agent: AgentGuide) => void;
  onJump: (href: string) => void;
}

export function AgentsSection({ readAgents, onToggleRead, onOpenAgent, onJump }: AgentsSectionProps) {
  const [region, setRegion] = useState<'全部' | AgentRegion>('全部');
  const [kind, setKind] = useState<'全部' | AgentKind>('全部');
  const [keyword, setKeyword] = useState('');
  const [onlyTodo, setOnlyTodo] = useState(false);

  const readSet = useMemo(() => new Set(readAgents), [readAgents]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return agentGuides.filter((agent) => {
      if (region !== '全部' && agent.region !== region) return false;
      if (kind !== '全部' && agent.kind !== kind) return false;
      if (onlyTodo && readSet.has(agent.id)) return false;
      if (!q) return true;
      const haystack = `${agent.name} ${agent.vendor} ${agent.tagline} ${agent.summary} ${agent.bestFor}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [region, kind, keyword, onlyTodo, readSet]);

  const stats = useMemo(() => {
    const domestic = agentGuides.filter((agent) => agent.region === '国内');
    const overseas = agentGuides.filter((agent) => agent.region === '国外');
    const done = agentGuides.filter((agent) => readSet.has(agent.id));
    const earned = done.reduce((sum, agent) => sum + agent.xp, 0);
    const total = agentGuides.reduce((sum, agent) => sum + agent.xp, 0);
    return {
      domestic: domestic.length,
      overseas: overseas.length,
      doneCount: done.length,
      earned,
      total,
      domesticDone: domestic.filter((agent) => readSet.has(agent.id)).length,
      overseasDone: overseas.filter((agent) => readSet.has(agent.id)).length,
    };
  }, [readSet]);

  return (
    <section className="content-section agents-section section-shell reveal" id="agents">
      <div className="section-heading split-heading">
        <div>
          <div className="eyebrow"><span>05</span>智能体上手教程</div>
          <h2 className="glitch-heading" data-text="国内外主流 Agent，一个个真的跑通。">国内外主流 Agent，<br />一个个真的跑通。</h2>
        </div>
        <div className="section-heading-aside">
          <p>每个教程都是「前置准备 → 分步操作 → 可复制命令 → 验收标准 → 常见坑 → 自检清单」的完整链路。跑通一个就点「已跑通」，XP 会计入你的段位。</p>
          <div className="agent-progress">
            <div className="agent-progress-bar"><i style={{ width: `${Math.round((stats.doneCount / agentGuides.length) * 100)}%` }} /></div>
            <div className="agent-progress-meta">
              <strong>{stats.doneCount} / {agentGuides.length} 已跑通</strong>
              <small>国内 {stats.domesticDone}/{stats.domestic} · 国外 {stats.overseasDone}/{stats.overseas} · 已得 {stats.earned} / {stats.total} XP</small>
            </div>
          </div>
        </div>
      </div>

      <div className="agent-filters">
        <div className="filter-group" role="group" aria-label="按地区筛选">
          {(['全部', ...agentRegions] as const).map((item) => (
            <button
              key={item}
              type="button"
              className={`filter-chip ${region === item ? 'active' : ''}`}
              onClick={() => setRegion(item)}
              aria-pressed={region === item}
            >
              {item === '全部' ? <Cpu size={14} /> : <Globe size={14} />}{item}
            </button>
          ))}
        </div>
        <div className="filter-group" role="group" aria-label="按类型筛选">
          {(['全部', ...agentKinds] as const).map((item) => (
            <button
              key={item}
              type="button"
              className={`filter-chip ${kind === item ? 'active' : ''}`}
              onClick={() => setKind(item)}
              aria-pressed={kind === item}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="agent-search">
          <Search size={15} />
          <input
            type="search"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="搜名称、厂商或场景"
            aria-label="搜索智能体教程"
          />
        </div>
        <button
          type="button"
          className={`filter-chip toggle ${onlyTodo ? 'active' : ''}`}
          onClick={() => setOnlyTodo((current) => !current)}
          aria-pressed={onlyTodo}
        >
          只看未跑通
        </button>
      </div>

      {filtered.length === 0 ? (
        <p className="agent-empty">没有匹配的教程，换个筛选条件试试。</p>
      ) : (
        <div className="agent-grid">
          {filtered.map((agent) => {
            const done = readSet.has(agent.id);
            return (
              <article
                key={agent.id}
                className={`agent-card ${done ? 'done' : ''}`}
                data-tilt="8"
                data-accent={agent.accent}
              >
                <header className="agent-card-head">
                  <span className="agent-region" data-region={agent.region}>{agent.region}</span>
                  <span className="agent-kind">{agent.kind}</span>
                  <span className="agent-xp">+{agent.xp} XP</span>
                </header>
                <h3>{agent.name}</h3>
                <p className="agent-vendor">{agent.vendor}</p>
                <p className="agent-tagline">{agent.tagline}</p>
                <div className="agent-metrics">
                  <span title="上手难度"><Gauge size={13} />难度 {'●'.repeat(agent.difficulty)}{'○'.repeat(5 - agent.difficulty)}</span>
                  <span title="可控性"><Shield size={13} />可控 {'●'.repeat(agent.control)}{'○'.repeat(5 - agent.control)}</span>
                </div>
                <div className="agent-meta">
                  <span><Clock3 size={13} />约 {agent.minutes} 分钟</span>
                  <span><Terminal size={13} />{agent.steps.length} 步</span>
                  <span><Sparkles size={13} />{agent.checklist.length} 项自检</span>
                </div>
                <p className="agent-bestfor"><b>适合</b>{agent.bestFor}</p>
                <footer className="agent-card-foot">
                  <button type="button" className="agent-open" onClick={() => onOpenAgent(agent)}>
                    看完整教程
                  </button>
                  <button
                    type="button"
                    className={`agent-read ${done ? 'on' : ''}`}
                    onClick={() => onToggleRead(agent.id)}
                    aria-pressed={done}
                    aria-label={done ? `取消已跑通：${agent.name}` : `标记已跑通：${agent.name}`}
                  >
                    {done ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                    {done ? '已跑通' : '标记已跑通'}
                  </button>
                </footer>
                <div className="agent-links">
                  <button type="button" onClick={() => onJump(agent.site)}>官网<ExternalLink size={12} /></button>
                  <button type="button" onClick={() => onJump(agent.docs)}>文档<ExternalLink size={12} /></button>
                  <button type="button" onClick={() => onJump(agent.pricingUrl)}>定价<ExternalLink size={12} /></button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="agent-legend">
        <span><Check size={14} />建议顺序：先跑一个国内可视化平台（最快出结果），再跑一个国外终端 Agent（能力上限高），最后跑一个编排平台（能上生产）。</span>
      </div>
    </section>
  );
}
