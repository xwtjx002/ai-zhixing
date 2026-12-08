import { useCallback, useEffect, useState } from 'react';
import { ArrowUp, Check, ShieldCheck } from 'lucide-react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { NewsSection } from './components/NewsSection';
import { GlossarySection } from './components/GlossarySection';
import { WorkflowSection } from './components/WorkflowSection';
import { MonetizationSection } from './components/MonetizationSection';
import { GearSection } from './components/GearSection';
import { RoadmapSection } from './components/RoadmapSection';
import { CyberBackground } from './components/CyberBackground';
import { CursorGlow } from './components/CursorGlow';
import { DetailDrawer, SearchModal } from './components/Overlays';
import type { Selection } from './components/Overlays';
import { fallbackNews, gearItems, monetizationRoutes, roadmap, terms, workflows } from './data/content';
import { safeReadStorage } from './lib/utils';
import { initTilt } from './lib/tilt';
import type { NewsItem } from './types';

interface NewsPayload { generatedAt?: string; items?: NewsItem[] }

function isValidNewsPayload(payload: NewsPayload): payload is { generatedAt: string; items: NewsItem[] } {
  return Boolean(payload && Array.isArray(payload.items) && payload.items.length > 0 && payload.items.every((item) => item && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.url === 'string' && typeof item.publishedAt === 'string'));
}

export default function App() {
  const [news, setNews] = useState<NewsItem[]>(fallbackNews);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [savedNews, setSavedNews] = useState<string[]>(() => safeReadStorage('zhixing-saved-news', []));
  const [completedTasks, setCompletedTasks] = useState<string[]>(() => safeReadStorage('zhixing-learning-progress', []));
  const [toast, setToast] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${import.meta.env.BASE_URL}data/news.json`, { signal: controller.signal, cache: 'no-cache' })
      .then((response) => { if (!response.ok) throw new Error('资讯文件不可用'); return response.json() as Promise<NewsPayload>; })
      .then((payload) => { if (isValidNewsPayload(payload)) { setNews(payload.items); setUpdatedAt(payload.generatedAt); } })
      .catch((error: unknown) => { if (error instanceof Error && error.name !== 'AbortError') console.info('使用内置资讯，联网数据暂不可用。'); });
    return () => controller.abort();
  }, []);

  useEffect(() => { window.localStorage.setItem('zhixing-saved-news', JSON.stringify(savedNews)); }, [savedNews]);
  useEffect(() => { window.localStorage.setItem('zhixing-learning-progress', JSON.stringify(completedTasks)); }, [completedTasks]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setSearchOpen(true); }
      if (event.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => initTilt(), []);

  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>('.reveal');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { elements.forEach((element) => element.classList.add('is-visible')); return; }
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); } }), { threshold: 0.04 });
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2200);
  }, []);

  const copyText = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast('已复制到剪贴板');
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const successful = document.execCommand('copy');
      textarea.remove();
      showToast(successful ? '已复制到剪贴板' : '复制失败，请手动选择文本');
    }
  }, [showToast]);

  const selectFromSearch = (value: Selection) => { setSearchOpen(false); setSelection(value); };
  const toggleSavedNews = (id: string) => {
    const isSaved = savedNews.includes(id);
    setSavedNews((current) => isSaved ? current.filter((item) => item !== id) : [...current, id]);
    showToast(isSaved ? '已取消收藏' : '已加入稍后读');
  };
  const totalTasks = roadmap.reduce((sum, stage) => sum + stage.tasks.length, 0);
  const progress = Math.round((completedTasks.length / totalTasks) * 100);
  const heroStats = [
    { code: 'TERMS', value: String(terms.length).padStart(2, '0'), label: '核心术语' },
    { code: 'FLOWS', value: String(workflows.length).padStart(2, '0'), label: '实操教程' },
    { code: 'GEAR', value: String(gearItems.length).padStart(2, '0'), label: '装备档案' },
    { code: 'TASKS', value: String(totalTasks).padStart(2, '0'), label: '可验收任务' },
  ];
  const selectTermById = (termId: string) => {
    const term = terms.find((item) => item.id === termId);
    if (term) setSelection({ kind: 'term', data: term });
  };

  return (
    <>
      <CyberBackground />
      <CursorGlow />
      <a className="skip-link" href="#main-content">跳到主要内容</a>
      <Header onSearch={() => setSearchOpen(true)} progress={progress} />
      <main id="main-content">
        <Hero news={news} stats={heroStats} onSelectTerm={selectTermById} onSelectNews={(data) => setSelection({ kind: 'news', data })} />
        <NewsSection items={news} savedIds={savedNews} updatedAt={updatedAt} onToggleSave={toggleSavedNews} onSelect={(data) => setSelection({ kind: 'news', data })} />
        <GlossarySection terms={terms} onSelect={(data) => setSelection({ kind: 'term', data })} />
        <WorkflowSection workflows={workflows} onSelect={(data) => setSelection({ kind: 'workflow', data })} onCopy={copyText} />
        <MonetizationSection routes={monetizationRoutes} onSelect={(data) => setSelection({ kind: 'route', data })} />
        <GearSection />
        <RoadmapSection stages={roadmap} completedTasks={completedTasks} onNotify={showToast} onToggleTask={(id) => setCompletedTasks((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])} onReset={() => { setCompletedTasks([]); showToast('学习进度已重置'); }} />
        <section className="closing-section section-shell reveal">
          <div><span>KNOW. DO. PROVE.</span><h2 className="glitch-heading" data-text="今天，只完成一个能复用的小任务。">今天，只完成一个<br />能复用的小任务。</h2></div>
          <div><p>你不需要等掌握了所有 AI 知识才开始。<br />一个真实问题、一次小试验、一份结果记录，就够了。</p><a className="button button-light" href="#roadmap">开始我的 60 天路径<Check size={17} /></a></div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="footer-main section-shell">
          <div className="footer-brand"><a className="brand" href="#top"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span><span className="brand-name">AI 知行社</span></a><p>从看懂，到做到。<br />给行动者的 AI 学习手册。</p><span><ShieldCheck size={15} />事实、解读与建议分开呈现</span></div>
          <div className="footer-links"><div><strong>学习</strong><a href="#news">每日 AI 情报</a><a href="#glossary">通俗术语词典</a><a href="#roadmap">60 天学习路径</a></div><div><strong>实践</strong><a href="#workflows">降本增效教程</a><a href="#gear">AI 装备矩阵</a><a href="#monetization">AI 商业验证</a></div><div><strong>原则</strong><a href="#news">官方信源优先</a><a href="#workflows">先试点再放大</a><a href="#monetization">不承诺收益</a></div></div>
        </div>
        <div className="footer-bottom section-shell"><span>© {new Date().getFullYear()} AI 知行社</span><p>内容仅用于学习参考，高风险决策请咨询专业人士。</p><a href="#top" aria-label="回到顶部">回到顶部<ArrowUp size={14} /></a></div>
      </footer>
      {searchOpen && <SearchModal news={news} terms={terms} workflows={workflows} routes={monetizationRoutes} onClose={() => setSearchOpen(false)} onSelect={selectFromSearch} />}
      {selection && <DetailDrawer selection={selection} onClose={() => setSelection(null)} onCopy={copyText} />}
      {toast && <div className="toast" role="status"><Check size={17} />{toast}</div>}
    </>
  );
}
