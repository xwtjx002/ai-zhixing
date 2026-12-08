import { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, Braces, Database, MessageSquareText, Search } from 'lucide-react';
import type { Term } from '../types';
import { matchesQuery } from '../lib/utils';

interface GlossarySectionProps { terms: Term[]; onSelect: (term: Term) => void }
type Category = '全部' | Term['category'];
const categories: Category[] = ['全部', '基础概念', '模型技术', '应用开发'];

export function GlossarySection({ terms, onSelect }: GlossarySectionProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category>('全部');
  const [showAll, setShowAll] = useState(false);
  const filtered = useMemo(() => terms.filter((term) => (category === '全部' || term.category === category) && matchesQuery(query, term.name, term.english, term.short, term.plain)), [terms, query, category]);
  const featured = terms.find((term) => term.id === 'rag')!;
  const visible = showAll || query || category !== '全部' ? filtered : filtered.slice(0, 7);

  return (
    <section className="glossary-wrap reveal" id="glossary">
      <div className="content-section section-shell">
        <div className="section-heading split-heading glossary-heading">
          <div><div className="eyebrow"><span>02</span>术语词典</div><h2>把黑话讲明白，<br />把概念用起来。</h2></div>
          <div className="section-heading-aside"><p>每个术语都有专业解释、大白话、具体例子和避坑提醒。先懂概念，再决定是否需要深入。</p><div className="glossary-search"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索 RAG、Token、智能体…" aria-label="搜索 AI 术语" />{query && <button onClick={() => setQuery('')}>清除</button>}</div></div>
        </div>
        <div className="glossary-categories" role="group" aria-label="术语分类">{categories.map((item) => <button key={item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>{item}</button>)}</div>
        <div className="glossary-layout">
          {!query && category === '全部' && (
            <button className="featured-term" data-tilt="5" onClick={() => onSelect(featured)}>
              <div className="featured-term-top"><span>本周重点概念</span><ArrowUpRight size={20} /></div>
              <div className="rag-diagram" aria-hidden="true"><div><Database size={23} /><span>企业资料</span></div><i /><div><Search size={23} /><span>检索依据</span></div><i /><div><MessageSquareText size={23} /><span>生成回答</span></div></div>
              <div className="featured-term-title"><span>RAG</span><small>RETRIEVAL-AUGMENTED GENERATION</small></div>
              <h3>检索增强生成</h3><p>让 AI 先翻你的资料，再开口回答。企业知识库和智能客服背后的关键技术。</p>
              <div className="featured-plain"><BookOpen size={18} /><span>大白话：从“闭卷硬背”变成“开卷有据”。</span></div>
              <span className="featured-link">用 5 分钟彻底搞懂<ArrowRight size={16} /></span>
            </button>
          )}
          <div className={`term-grid ${query || category !== '全部' ? 'term-grid-wide' : ''}`}>
            {visible.filter((term) => query || category !== '全部' || term.id !== 'rag').map((term) => (
              <button className="term-card" data-tilt="11" key={term.id} onClick={() => onSelect(term)}>
                <div className="term-card-top"><span>{term.level}</span><Braces size={17} /></div>
                <div className="term-card-name"><h3>{term.name}</h3><span>{term.english}</span></div><p>{term.short}</p>
                <div className="term-card-bottom"><span>{term.category}</span>{term.docs && term.docs.length > 0 && <span className="term-card-docs">含 {term.docs.length} 条文档</span>}<ArrowUpRight size={16} /></div>
              </button>
            ))}
          </div>
        </div>
        {filtered.length === 0 && <div className="empty-state"><Search size={28} /><h3>没有找到相关术语</h3><p>换个关键词，或切换到“全部”分类看看。</p><button className="button button-outline button-small" onClick={() => { setQuery(''); setCategory('全部'); }}>重置筛选</button></div>}
        {!query && category === '全部' && filtered.length > 7 && <button className="glossary-more" onClick={() => setShowAll(!showAll)}>{showAll ? '收起进阶术语' : `查看全部 ${terms.length} 个术语`}<ArrowRight size={16} /></button>}
        <p className="glossary-footnote"><span>{String(terms.length).padStart(2, '0')}</span>个核心术语，持续补充。不要求一次背完，用到时再回来查。</p>
      </div>
    </section>
  );
}
