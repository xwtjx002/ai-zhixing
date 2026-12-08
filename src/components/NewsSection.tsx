import { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Bookmark, BookmarkCheck, Clock3, Lightbulb, Newspaper, ShieldCheck } from 'lucide-react';
import type { NewsCategory, NewsItem } from '../types';
import { formatChineseDate } from '../lib/utils';

interface NewsSectionProps {
  items: NewsItem[];
  savedIds: string[];
  updatedAt: string | null;
  onToggleSave: (id: string) => void;
  onSelect: (item: NewsItem) => void;
}

type NewsFilter = '全部' | '已收藏' | NewsCategory;
const filters: NewsFilter[] = ['全部', '大模型', '智能体', '行业应用', '开源生态', '安全与政策', '已收藏'];

export function NewsSection({ items, savedIds, updatedAt, onToggleSave, onSelect }: NewsSectionProps) {
  const [filter, setFilter] = useState<NewsFilter>('全部');
  const [showAll, setShowAll] = useState(false);
  const filtered = useMemo(() => items.filter((item) => filter === '全部' || (filter === '已收藏' ? savedIds.includes(item.id) : item.category === filter)), [items, filter, savedIds]);
  const visible = showAll || filter !== '全部' ? filtered : filtered.slice(0, 5);
  const updateLabel = updatedAt ? new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(updatedAt)) : null;

  return (
    <section className="content-section news-section section-shell reveal" id="news">
      <div className="section-heading split-heading">
        <div><div className="eyebrow"><span>01</span>今日情报</div><h2>今天，AI 圈真正<br />值得关注的事。</h2></div>
        <div className="section-heading-aside"><p>聚合官方博客与研究机构的近期更新。每条都回答三个问题：发生了什么、为什么重要、你能做什么。</p><span className="update-status"><i />{updateLabel ? `今日 ${updateLabel} 已聚合` : '近期官方信源精选'}<small>每日自动更新</small></span></div>
      </div>
      <div className="news-filter" role="group" aria-label="资讯分类筛选">
        {filters.map((item) => <button key={item} className={filter === item ? 'active' : ''} onClick={() => { setFilter(item); setShowAll(true); }}>{item}{item === '已收藏' && savedIds.length > 0 ? <span>{savedIds.length}</span> : null}</button>)}
      </div>
      <div className="news-layout">
        <div className="news-list">
          {visible.map((item, index) => (
            <article className="news-row" key={item.id}>
              <button className="news-row-main" onClick={() => onSelect(item)}>
                <div className="news-row-top"><span className="news-category">{item.category}</span><span>{formatChineseDate(item.publishedAt)}</span><span className="news-index">{String(index + 1).padStart(2, '0')}</span></div>
                <h3>{item.title}</h3><p>{item.summary}</p>
                <div className="news-row-footer"><span>{item.source}</span><span><Clock3 size={13} />{item.readTime} 分钟</span><span className="read-more">查看解读<ArrowRight size={14} /></span></div>
              </button>
              <button className={`save-button ${savedIds.includes(item.id) ? 'saved' : ''}`} onClick={() => onToggleSave(item.id)} aria-label={savedIds.includes(item.id) ? `取消收藏${item.title}` : `收藏${item.title}`} title={savedIds.includes(item.id) ? '取消收藏' : '收藏稍后读'}>{savedIds.includes(item.id) ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}</button>
            </article>
          ))}
          {visible.length === 0 && <div className="empty-state news-empty"><Bookmark size={28} /><h3>{filter === '已收藏' ? '还没有收藏资讯' : '这个分类暂时没有内容'}</h3><p>{filter === '已收藏' ? '点击资讯右上角的书签，建立你的稍后读清单。' : '切换到“全部”查看近期官方更新。'}</p><button className="button button-outline button-small" onClick={() => setFilter('全部')}>查看全部资讯</button></div>}
          {filter === '全部' && filtered.length > 5 && <button className="load-more-button" onClick={() => setShowAll(!showAll)}>{showAll ? '收起部分资讯' : `展开其余 ${filtered.length - 5} 条资讯`}<ArrowRight size={16} /></button>}
        </div>
        <aside className="news-aside">
          <div className="editor-note" data-tilt="6">
            <div className="editor-note-title"><Lightbulb size={18} /><span>编辑部结论</span><small>EDITOR'S NOTE</small></div>
            <h3>智能体的下一步，<br />不是更自由，而是更可靠。</h3>
            <p>近期发布共同指向一件事：工具调用、权限、评测与单位任务成本，正在成为 AI 落地的核心。</p>
            <div className="editor-note-callout"><span>对你的意义</span><p>先优化一条有明确输入和输出的流程，比追逐每一个新模型更重要。</p></div>
          </div>
          <div className="source-standard">
            <ShieldCheck size={22} />
            <div><h3>我们的信源标准</h3><p>官方原文优先，明确区分事实、企业自述与编辑解读。自动摘要不能代替原文核验。</p></div>
            <span><Newspaper size={14} />当前展示 {items.length} 条</span>
          </div>
          <a className="text-link" href="https://openai.com/news/" target="_blank" rel="noreferrer">查看一个原始信源示例<ArrowUpRight size={15} /></a>
        </aside>
      </div>
    </section>
  );
}
