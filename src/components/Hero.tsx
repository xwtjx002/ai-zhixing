import { ArrowDown, ArrowRight, ArrowUpRight, Asterisk, Check, Clock3, Radio } from 'lucide-react';
import { NeuralCore } from './NeuralCore';
import type { NewsItem } from '../types';

interface HeroProps {
  news: NewsItem[];
  onSelectNews: (item: NewsItem) => void;
  onSelectTerm: (termId: string) => void;
  stats: { code: string; value: string; label: string }[];
}

const tickerTerms = ['大语言模型', 'RAG', 'AI AGENT', 'MCP', '多模态', '提示词工程', '工作流自动化', '商业验证', '能力雷达', '装备矩阵'];

export function Hero({ news, onSelectNews, onSelectTerm, stats }: HeroProps) {
  const today = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' }).format(new Date());
  const hasChinese = (value: string) => /[\u4e00-\u9fff]/.test(value);
  const briefingNews = [...news].sort((a, b) => Number(hasChinese(b.title)) - Number(hasChinese(a.title)));

  return (
    <>
      <section className="hero section-shell" id="top">
        <div className="hero-copy">
          <div className="eyebrow hero-eyebrow"><span />给行动者的 AI 学习手册</div>
          <h1 className="glitch-heading" data-text="把 AI 学成生产力。">每天 20 分钟，<br />把 AI 学成<span className="marker-text">生产力。</span></h1>
          <p className="hero-description">不被工具清单淹没，也不为标题党浪费时间。<br className="desktop-break" />从一条真实需求开始，看懂、学会、做出结果。</p>
          <div className="hero-actions">
            <a className="button button-primary magnetic-button" href="#news">开始今日学习<ArrowRight size={18} /></a>
            <a className="button button-text" href="#roadmap"><span className="play-dot"><ArrowDown size={15} /></span>从零开始的路径</a>
          </div>
          <div className="hero-stats">
            {stats.map((stat) => (
              <div key={stat.code} className="hero-stat" data-tilt="12">
                <span className="hero-stat-code">{stat.code}</span>
                <strong>{stat.value}</strong>
                <small>{stat.label}</small>
              </div>
            ))}
          </div>
          <div className="hero-principles">
            <span><Check size={14} />官方信源优先</span>
            <span><Check size={14} />教程附操作步骤</span>
            <span><Check size={14} />案例标注依据</span>
          </div>
        </div>
        <div className="hero-visual">
          <NeuralCore onNodeSelect={onSelectTerm} />
          <div className="briefing-note"><span>今日原则</span><p>先判断影响，<br />再决定要不要学。</p><i><Asterisk size={17} /></i></div>
        </div>
      </section>

      <section className="briefing-strip section-shell" aria-label="今日 AI 早报">
        <div className="daily-briefing">
          <div className="briefing-topline">
            <div><Radio size={15} /><span>今日 AI 早报</span></div>
            <p>DAILY SIGNAL, NOT NOISE.</p>
            <span className="briefing-date">{today}</span>
          </div>
          <div className="briefing-list">
            {briefingNews.slice(0, 3).map((item, index) => (
              <button key={item.id} onClick={() => onSelectNews(item)} data-tilt="9">
                <span className="briefing-number">0{index + 1}</span>
                <span className="briefing-item-copy">{item.title}<small>{item.source}</small></span>
                <ArrowUpRight size={17} />
              </button>
            ))}
          </div>
          <a className="briefing-footer" href="#news">
            <span><Clock3 size={14} />约 6 分钟读完</span>
            <span>查看完整情报<ArrowRight size={15} /></span>
          </a>
        </div>
      </section>

      <div className="ticker" aria-label="本站覆盖主题">
        <div className="ticker-track">
          {[...tickerTerms, ...tickerTerms].map((term, index) => <span key={`${term}-${index}`}>{term}<i>·</i></span>)}
        </div>
      </div>
    </>
  );
}