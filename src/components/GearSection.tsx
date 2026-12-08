import { useMemo, useState } from 'react';
import { ArrowRight, Boxes, Check, GitCompareArrows, Layers, RotateCw, Search, ShieldAlert, X } from 'lucide-react';
import { gearItems } from '../data/content';
import { matchesQuery } from '../lib/utils';
import { LinkChips } from './LinkChips';
import type { GearItem } from '../types';

type GearCategory = '全部' | GearItem['category'];
const categories: GearCategory[] = ['全部', '对话模型', '检索知识库', '自动化编排', '编码助手', '多模态创作', '评测治理'];

const statLabels: { key: 'power' | 'control' | 'ecosystem' | 'learningCurve'; label: string; code: string }[] = [
  { key: 'power', label: '能力上限', code: 'PWR' },
  { key: 'control', label: '可控程度', code: 'CTL' },
  { key: 'ecosystem', label: '生态成熟', code: 'ECO' },
  { key: 'learningCurve', label: '上手难度', code: 'LRN' },
];

function StatBar({ value, label, code, inverse = false }: { value: number; label: string; code: string; inverse?: boolean }) {
  return (
    <div className={`gear-stat ${inverse ? 'inverse' : ''}`}>
      <span className="gear-stat-code">{code}</span>
      <span className="gear-stat-label">{label}</span>
      <span className="gear-stat-track">{[1, 2, 3, 4, 5].map((step) => <i key={step} className={step <= value ? 'on' : ''} />)}</span>
    </div>
  );
}

/** 装备库：AI 工具矩阵，3D 翻转卡 + 分类检索 + 三件对比。 */
export function GearSection({ onJump }: { onJump: (href: string) => void }) {
  const [category, setCategory] = useState<GearCategory>('全部');
  const [query, setQuery] = useState('');
  const [flipped, setFlipped] = useState<string[]>([]);
  const [compare, setCompare] = useState<string[]>([]);

  const filtered = useMemo(
    () => gearItems.filter((item) => (category === '全部' || item.category === category) && matchesQuery(query, item.name, item.vendor, item.tagline, item.summary, item.bestFor)),
    [category, query],
  );

  const toggleFlip = (id: string) => setFlipped((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const toggleCompare = (id: string) => setCompare((current) => {
    if (current.includes(id)) return current.filter((item) => item !== id);
    if (current.length >= 3) return [...current.slice(1), id];
    return [...current, id];
  });

  const compared = compare.map((id) => gearItems.find((item) => item.id === id)!).filter(Boolean);

  return (
    <section className="gear-wrap reveal" id="gear">
      <div className="content-section section-shell">
        <div className="section-heading split-heading">
          <div>
            <div className="eyebrow"><span>08</span>装备库</div>
            <h2 className="glitch-heading" data-text="别收集工具，先配装备。">别收集工具，<br />先配装备。</h2>
          </div>
          <div className="section-heading-aside">
            <p>12 类常见 AI 装备的能力上限、可控程度、上手难度与真实坑位。卡片可翻面查看参数，最多选 3 件进入对比。</p>
            <div className="glossary-search gear-search">
              <Search size={17} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索 RAG、编排、编码、评测…" aria-label="搜索 AI 装备" />
              {query && <button onClick={() => setQuery('')}>清除</button>}
            </div>
          </div>
        </div>

        <div className="glossary-categories gear-categories" role="group" aria-label="装备分类">
          {categories.map((item) => (
            <button key={item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>
              {item}
              <span className="chip-count">{item === '全部' ? gearItems.length : gearItems.filter((gear) => gear.category === item).length}</span>
            </button>
          ))}
        </div>

        <div className="gear-grid">
          {filtered.map((item) => {
            const isFlipped = flipped.includes(item.id);
            const inCompare = compare.includes(item.id);
            return (
              <div className={`gear-card ${isFlipped ? 'flipped' : ''} ${inCompare ? 'in-compare' : ''}`} key={item.id} data-accent={item.accent} data-tilt="7">
                <div className="gear-card-inner">
                  <div className="gear-face gear-front" aria-hidden={isFlipped}>
                    <div className="gear-face-top">
                      <span className="gear-vendor">{item.vendor}</span>
                      <span className="gear-category">{item.category}</span>
                    </div>
                    <h3>{item.name}</h3>
                    <p className="gear-tagline">{item.tagline}</p>
                    <div className="gear-stats">
                      {statLabels.map((stat) => <StatBar key={stat.key} value={item[stat.key]} label={stat.label} code={stat.code} inverse={stat.key === 'learningCurve'} />)}
                    </div>
                    <p className="gear-bestfor"><span>适用</span>{item.bestFor}</p>
                    <div className="gear-wave" aria-hidden="true">{Array.from({ length: 22 }, (_, index) => <i key={index} style={{ height: `${18 + ((index * 37) % 9) * 8}%`, animationDelay: `${index * 70}ms` }} />)}</div>
                    <div className="gear-face-bottom">
                      <span className="gear-cost">{item.cost}</span>
                      <button className="gear-flip" onClick={() => toggleFlip(item.id)} tabIndex={isFlipped ? -1 : 0} aria-label={`翻面看参数：${item.name}`}>
                        <RotateCw size={14} />翻面看参数
                      </button>
                    </div>
                  </div>

                  <div className="gear-face gear-back" aria-hidden={!isFlipped}>
                    <div className="gear-face-top">
                      <span className="gear-vendor">{item.vendor} / SPEC</span>
                      <button className="gear-close" onClick={() => toggleFlip(item.id)} tabIndex={isFlipped ? 0 : -1} aria-label={`收起 ${item.name} 参数`}><X size={15} /></button>
                    </div>
                    <p className="gear-summary">{item.summary}</p>
                    <div className="gear-spec-row"><b>适合</b><span>{item.bestFor}</span></div>
                    <div className="gear-spec-row"><b>成本</b><span>{item.cost}</span></div>
                    <div className="gear-spec-row"><b>配套</b><span>{item.stack.join(' · ')}</span></div>
                    <div className="gear-spec-row"><b>替代</b><span>{item.alternative}</span></div>
                    <StatBar value={item.learningCurve} label="上手难度" code="LRN" inverse />
                    <p className="gear-caution"><ShieldAlert size={14} />{item.caution}</p>
                    {item.links && item.links.length > 0 && <LinkChips links={item.links} onJump={onJump} compact />}
                    <button className={`gear-compare ${inCompare ? 'on' : ''}`} onClick={() => toggleCompare(item.id)} tabIndex={isFlipped ? 0 : -1}>
                      {inCompare ? <Check size={14} /> : <GitCompareArrows size={14} />}{inCompare ? '已加入对比' : '加入对比'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="empty-state">
            <Boxes size={28} />
            <h3>没有匹配的装备</h3>
            <p>换个关键词，或切回「全部」分类。</p>
            <button className="button button-outline button-small" onClick={() => { setQuery(''); setCategory('全部'); }}>重置筛选</button>
          </div>
        )}

        {compared.length > 0 && (
          <div className="gear-compare-tray">
            <div className="compare-head">
              <span className="panel-label"><GitCompareArrows size={15} />装备对比 / {compared.length} 件</span>
              <button onClick={() => setCompare([])}><X size={14} />清空对比</button>
            </div>
            <div className="compare-table" role="table" aria-label="装备参数对比">
              <div className="compare-row compare-header" role="row">
                <span role="columnheader">装备</span>
                {statLabels.map((stat) => <span key={stat.key} role="columnheader">{stat.label}</span>)}
                <span role="columnheader">成本</span>
              </div>
              {compared.map((item) => (
                <div className="compare-row" role="row" key={item.id} data-accent={item.accent}>
                  <span role="cell"><b>{item.name}</b><small>{item.category}</small></span>
                  {statLabels.map((stat) => (
                    <span role="cell" key={stat.key}>
                      <i className="compare-bar"><em style={{ width: `${item[stat.key] * 20}%` }} /></i>
                      <small>{item[stat.key]}/5</small>
                    </span>
                  ))}
                  <span role="cell" className="compare-cost">{item.cost}</span>
                </div>
              ))}
            </div>
            <p className="compare-note"><Layers size={14} />评分为本站基于公开能力与落地经验的相对刻度，用于选型排序，不构成采购建议。</p>
          </div>
        )}

        <div className="gear-footer">
          <p><Check size={15} />选型顺序：先确认任务与验收标准，再挑装备；不要为了用某个工具去发明一个需求。</p>
          <a className="button button-outline button-small" href="#roadmap">回到学习路径<ArrowRight size={16} /></a>
        </div>
      </div>
    </section>
  );
}