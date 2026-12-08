import { useMemo, useState } from 'react';
import { BookOpen, Check, ExternalLink, HelpCircle, Lightbulb, RefreshCw, Sparkles } from 'lucide-react';
import type { KnowledgeDrill, KnowledgeEntry, JumpLink } from '../types';
import { formatStamp } from '../data/knowledge';
import { LinkChips } from './LinkChips';

interface KnowledgeSectionProps {
  entries: KnowledgeEntry[];
  drills: KnowledgeDrill[];
  generatedAt: string | null;
  counts: { terms: number; agents: number; tasks: number; workflows: number; entries: number };
  onJump: (href: string) => void;
  onRefresh: () => void;
  refreshing: boolean;
}

const tagOrder: KnowledgeEntry['tag'][] = ['方法', '避坑', '概念', '工具', '行业'];

export function KnowledgeSection({ entries, drills, generatedAt, counts, onJump, onRefresh, refreshing }: KnowledgeSectionProps) {
  const [tag, setTag] = useState<'全部' | KnowledgeEntry['tag']>('全部');
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [doneDrills, setDoneDrills] = useState<string[]>(() => {
    try { return JSON.parse(window.localStorage.getItem('zhixing-drills') ?? '[]') as string[]; } catch { return []; }
  });

  const visible = useMemo(
    () => (tag === '全部' ? entries : entries.filter((entry) => entry.tag === tag)),
    [entries, tag],
  );

  const todayDrill = drills[0];
  const moreDrills = drills.slice(1, 5);

  const toggleDrill = (id: string) => {
    setDoneDrills((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      try { window.localStorage.setItem('zhixing-drills', JSON.stringify(next)); } catch { /* 忽略写入失败 */ }
      return next;
    });
  };

  return (
    <section className="content-section knowledge-section section-shell reveal" id="knowledge">
      <div className="section-heading split-heading">
        <div>
          <div className="eyebrow"><span>03</span>每日知识库</div>
          <h2 className="glitch-heading" data-text="每天一个知识点，每天一道实操题。">每天一个知识点，<br />每天一道实操题。</h2>
        </div>
        <div className="section-heading-aside">
          <p>知识库每天自动更新：策展条目按日期轮换，当天的新情报也会并进来。看完点「我答对了」，答题记录保存在本地。</p>
          <div className="knowledge-status">
            <span className="knowledge-status-time"><RefreshCw size={14} className={refreshing ? 'spin' : ''} />{formatStamp(generatedAt)} 已更新</span>
            <button type="button" className="knowledge-refresh" onClick={onRefresh} disabled={refreshing}>
              {refreshing ? '同步中…' : '立即同步'}
            </button>
          </div>
          <div className="knowledge-counts">
            <div><strong>{counts.entries}</strong><small>知识条目</small></div>
            <div><strong>{counts.terms}</strong><small>术语</small></div>
            <div><strong>{counts.agents}</strong><small>Agent 教程</small></div>
            <div><strong>{counts.tasks}</strong><small>可验收任务</small></div>
            <div><strong>{counts.workflows}</strong><small>实操教程</small></div>
          </div>
        </div>
      </div>

      <div className="knowledge-layout">
        <div className="knowledge-drill" data-tilt="6" data-accent="lime">
          <div className="drill-head">
            <span className="drill-label"><HelpCircle size={15} />今日一练</span>
            <span className="drill-count">{doneDrills.length} / {drills.length} 已答</span>
          </div>
          {todayDrill && (
            <>
              <h3>{todayDrill.question}</h3>
              <div className="drill-actions">
                <button type="button" className="drill-hint" onClick={() => setRevealed((current) => ({ ...current, hint: !current.hint }))}>
                  <Lightbulb size={14} />{revealed.hint ? '收起提示' : '看提示'}
                </button>
                <button type="button" className="drill-answer" onClick={() => setRevealed((current) => ({ ...current, answer: !current.answer }))}>
                  <Sparkles size={14} />{revealed.answer ? '收起答案' : '看答案'}
                </button>
              </div>
              {revealed.hint && <p className="drill-hint-text">提示：{todayDrill.hint}</p>}
              {revealed.answer && (
                <div className="drill-answer-text">
                  <p>{todayDrill.answer}</p>
                  {todayDrill.ref && <LinkChips links={[todayDrill.ref as JumpLink]} onJump={onJump} compact />}
                </div>
              )}
              <button
                type="button"
                className={`drill-done ${doneDrills.includes(todayDrill.id) ? 'on' : ''}`}
                onClick={() => toggleDrill(todayDrill.id)}
                aria-pressed={doneDrills.includes(todayDrill.id)}
              >
                <Check size={15} />{doneDrills.includes(todayDrill.id) ? '已答对' : '我答对了'}
              </button>
            </>
          )}
          {moreDrills.length > 0 && (
            <div className="drill-more">
              <span className="panel-label">往期题目</span>
              <ul>
                {moreDrills.map((drill) => (
                  <li key={drill.id}>
                    <button type="button" onClick={() => setRevealed((current) => ({ ...current, [drill.id]: !current[drill.id] }))}>
                      <span className={doneDrills.includes(drill.id) ? 'done' : ''}>{drill.question}</span>
                    </button>
                    {revealed[drill.id] && <p>{drill.answer}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="knowledge-list">
          <div className="knowledge-tags" role="group" aria-label="按标签筛选知识">
            {(['全部', ...tagOrder] as const).map((item) => (
              <button
                key={item}
                type="button"
                className={`filter-chip ${tag === item ? 'active' : ''}`}
                onClick={() => setTag(item)}
                aria-pressed={tag === item}
              >
                {item}
              </button>
            ))}
          </div>
          <div className="knowledge-cards">
            {visible.map((entry) => (
              <article key={entry.id} className="knowledge-card" data-tilt="6" data-accent={entry.tag === '避坑' ? 'magenta' : entry.tag === '方法' ? 'cyan' : entry.tag === '概念' ? 'lime' : 'amber'}>
                <header>
                  <span className="knowledge-tag" data-tag={entry.tag}>{entry.tag}</span>
                  <time dateTime={entry.date}>{entry.date}</time>
                </header>
                <h3>{entry.title}</h3>
                <p>{entry.body}</p>
                <footer>
                  <span className="knowledge-source"><BookOpen size={13} />{entry.source}</span>
                  {entry.url.startsWith('http') ? (
                    <a href={entry.url} target="_blank" rel="noopener noreferrer">原文<ExternalLink size={12} /></a>
                  ) : (
                    <button type="button" onClick={() => onJump(entry.url)}>站内跳转</button>
                  )}
                </footer>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
