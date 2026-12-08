import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUp, Check, ShieldCheck } from 'lucide-react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { NewsSection } from './components/NewsSection';
import { GlossarySection } from './components/GlossarySection';
import { WorkflowSection } from './components/WorkflowSection';
import { MonetizationSection } from './components/MonetizationSection';
import { GearSection } from './components/GearSection';
import { RoadmapSection } from './components/RoadmapSection';
import { AgentsSection } from './components/AgentsSection';
import { RankSection } from './components/RankSection';
import { KnowledgeSection } from './components/KnowledgeSection';
import { CyberBackground } from './components/CyberBackground';
import { CursorGlow } from './components/CursorGlow';
import { DetailDrawer, SearchModal } from './components/Overlays';
import type { Selection } from './components/Overlays';
import { fallbackNews, monetizationRoutes, roadmap, terms, workflows } from './data/content';
import { agentGuides, findAgent } from './data/agents';
import { rankTiers } from './data/ranks';
import { fallbackKnowledge, rotateByDate } from './data/knowledge';
import { safeReadStorage } from './lib/utils';
import { initTilt } from './lib/tilt';
import type { KnowledgeDrill, KnowledgeEntry, NewsItem } from './types';

interface NewsPayload { generatedAt?: string; items?: NewsItem[] }
interface KnowledgeFile { generatedAt?: string; seed?: number; entries?: KnowledgeEntry[]; drills?: KnowledgeDrill[] }

function isValidNewsPayload(payload: NewsPayload): payload is { generatedAt: string; items: NewsItem[] } {
  return Boolean(payload && Array.isArray(payload.items) && payload.items.length > 0 && payload.items.every((item) => item && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.url === 'string' && typeof item.publishedAt === 'string'));
}

function isValidKnowledgeFile(payload: KnowledgeFile): payload is { generatedAt: string; seed: number; entries: KnowledgeEntry[]; drills: KnowledgeDrill[] } {
  return Boolean(payload && Array.isArray(payload.entries) && payload.entries.length > 0 && Array.isArray(payload.drills) && payload.drills.length > 0 && payload.entries.every((item) => item && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.body === 'string'));
}

export default function App() {
  const [news, setNews] = useState<NewsItem[]>(fallbackNews);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [savedNews, setSavedNews] = useState<string[]>(() => safeReadStorage('zhixing-saved-news', []));
  const [completedTasks, setCompletedTasks] = useState<string[]>(() => safeReadStorage('zhixing-learning-progress', []));
  const [deliveredProjects, setDeliveredProjects] = useState<string[]>(() => safeReadStorage('zhixing-projects', []));
  const [readAgents, setReadAgents] = useState<string[]>(() => safeReadStorage('zhixing-agents', []));
  const [knowledge, setKnowledge] = useState<{ entries: KnowledgeEntry[]; drills: KnowledgeDrill[]; generatedAt: string | null }>(() => ({
    entries: rotateByDate(fallbackKnowledge.entries, new Date()),
    drills: rotateByDate(fallbackKnowledge.drills, new Date()),
    generatedAt: null,
  }));
  const [knowledgeLoading, setKnowledgeLoading] = useState(false);
  const [toast, setToast] = useState('');

  const loadKnowledge = useCallback((signal?: AbortSignal) => {
    setKnowledgeLoading(true);
    return fetch(`${import.meta.env.BASE_URL}data/knowledge.json`, { signal, cache: 'no-cache' })
      .then((response) => { if (!response.ok) throw new Error('知识库文件不可用'); return response.json() as Promise<KnowledgeFile>; })
      .then((payload) => {
        if (isValidKnowledgeFile(payload)) {
          setKnowledge({ entries: payload.entries, drills: payload.drills, generatedAt: payload.generatedAt });
        }
      })
      .catch((error: unknown) => { if (error instanceof Error && error.name !== 'AbortError') console.info('使用内置知识库，联网数据暂不可用。'); })
      .finally(() => setKnowledgeLoading(false));
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${import.meta.env.BASE_URL}data/news.json`, { signal: controller.signal, cache: 'no-cache' })
      .then((response) => { if (!response.ok) throw new Error('资讯文件不可用'); return response.json() as Promise<NewsPayload>; })
      .then((payload) => { if (isValidNewsPayload(payload)) { setNews(payload.items); setUpdatedAt(payload.generatedAt); } })
      .catch((error: unknown) => { if (error instanceof Error && error.name !== 'AbortError') console.info('使用内置资讯，联网数据暂不可用。'); });
    void loadKnowledge(controller.signal);
    return () => controller.abort();
  }, [loadKnowledge]);

  useEffect(() => { window.localStorage.setItem('zhixing-saved-news', JSON.stringify(savedNews)); }, [savedNews]);
  useEffect(() => { window.localStorage.setItem('zhixing-learning-progress', JSON.stringify(completedTasks)); }, [completedTasks]);
  useEffect(() => { window.localStorage.setItem('zhixing-projects', JSON.stringify(deliveredProjects)); }, [deliveredProjects]);
  useEffect(() => { window.localStorage.setItem('zhixing-agents', JSON.stringify(readAgents)); }, [readAgents]);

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

  const toggleTask = useCallback((id: string) => {
    setCompletedTasks((current) => {
      const exists = current.includes(id);
      showToast(exists ? '已取消完成' : '任务完成，XP 已到账');
      return exists ? current.filter((item) => item !== id) : [...current, id];
    });
  }, [showToast]);

  const toggleProject = useCallback((stageId: string) => {
    setDeliveredProjects((current) => {
      const exists = current.includes(stageId);
      showToast(exists ? '已撤回作品验收' : '作品已验收，段位门槛 +1');
      return exists ? current.filter((item) => item !== stageId) : [...current, stageId];
    });
  }, [showToast]);

  const toggleAgent = useCallback((id: string) => {
    const agent = findAgent(id);
    setReadAgents((current) => {
      const exists = current.includes(id);
      showToast(exists ? '已取消跑通记录' : agent ? `跑通 ${agent.name}，+${agent.xp} XP` : '已记录');
      return exists ? current.filter((item) => item !== id) : [...current, id];
    });
  }, [showToast]);

  const totalTasks = useMemo(() => roadmap.reduce((sum, stage) => sum + stage.tasks.length, 0), []);
  const progress = Math.round((completedTasks.length / totalTasks) * 100);

  /** 任务 XP + 教程 XP */
  const xp = useMemo(() => {
    const doneSet = new Set(completedTasks);
    const taskXp = roadmap.reduce((sum, stage) => sum + stage.tasks.reduce((inner, task) => inner + (doneSet.has(task.id) ? task.xp : 0), 0), 0);
    const readSet = new Set(readAgents);
    const agentXp = agentGuides.reduce((sum, agent) => sum + (readSet.has(agent.id) ? agent.xp : 0), 0);
    return taskXp + agentXp;
  }, [completedTasks, readAgents]);

  /** 统一跳转路由：锚点滚动 / 术语抽屉 / Agent 抽屉 / 外链 */
  const handleJump = useCallback((href: string) => {
    if (!href) return;
    if (href.startsWith('http://') || href.startsWith('https://')) {
      window.open(href, '_blank', 'noopener,noreferrer');
      return;
    }
    if (href.startsWith('term:')) {
      const term = terms.find((item) => item.id === href.slice(5));
      if (term) setSelection({ kind: 'term', data: term });
      return;
    }
    if (href.startsWith('agent:')) {
      const agent = findAgent(href.slice(6));
      if (agent) setSelection({ kind: 'agent', data: agent });
      return;
    }
    if (href.startsWith('task:')) {
      const taskId = href.slice(5);
      const stage = roadmap.find((item) => item.tasks.some((task) => task.id === taskId));
      const anchor = stage ? `#stage-${stage.id}` : '#roadmap';
      const target = document.querySelector(anchor);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (href.startsWith('#')) {
      const target = document.querySelector(href);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const heroStats = [
    { code: 'AGENTS', value: String(agentGuides.length).padStart(2, '0'), label: 'Agent 上手教程' },
    { code: 'RANKS', value: String(rankTiers.length).padStart(2, '0'), label: '可量化段位' },
    { code: 'TASKS', value: String(totalTasks).padStart(2, '0'), label: '可验收任务' },
    { code: 'TERMS', value: String(terms.length).padStart(2, '0'), label: '核心术语' },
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
        <KnowledgeSection
          entries={knowledge.entries}
          drills={knowledge.drills}
          generatedAt={knowledge.generatedAt}
          counts={{ terms: terms.length, agents: agentGuides.length, tasks: totalTasks, workflows: workflows.length, entries: knowledge.entries.length }}
          onJump={handleJump}
          onRefresh={() => { void loadKnowledge(); showToast('知识库已同步'); }}
          refreshing={knowledgeLoading}
        />
        <WorkflowSection workflows={workflows} onSelect={(data) => setSelection({ kind: 'workflow', data })} onCopy={copyText} onJump={handleJump} />
        <AgentsSection readAgents={readAgents} onToggleRead={toggleAgent} onOpenAgent={(agent) => setSelection({ kind: 'agent', data: agent })} onJump={handleJump} />
        <RankSection stages={roadmap} completedTasks={completedTasks} deliveredProjects={deliveredProjects} readAgents={readAgents} xp={xp} onJump={handleJump} />
        <MonetizationSection routes={monetizationRoutes} onSelect={(data) => setSelection({ kind: 'route', data })} />
        <GearSection onJump={handleJump} />
        <RoadmapSection
          stages={roadmap}
          completedTasks={completedTasks}
          deliveredProjects={deliveredProjects}
          readAgents={readAgents}
          onToggleTask={toggleTask}
          onToggleProject={toggleProject}
          onReset={() => { setCompletedTasks([]); setDeliveredProjects([]); showToast('学习进度已重置'); }}
          onNotify={showToast}
          onJump={handleJump}
          onOpenRank={() => handleJump('#rank')}
        />
        <section className="closing-section section-shell reveal">
          <div><span>KNOW. DO. PROVE.</span><h2 className="glitch-heading" data-text="今天，只跑通一个智能体。">今天，只跑通<br />一个智能体。</h2></div>
          <div><p>你不需要等掌握了所有 AI 知识才开始。<br />一个真实问题、一次小试验、一份结果记录，就够了。</p><a className="button button-light" href="#rank">查看我的段位<Check size={17} /></a></div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="footer-main section-shell">
          <div className="footer-brand"><a className="brand" href="#top"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span><span className="brand-name">AI 知行社</span></a><p>从看懂，到做到。<br />给行动者的 AI 学习手册。</p><span><ShieldCheck size={15} />事实、解读与建议分开呈现</span></div>
          <div className="footer-links"><div><strong>学习</strong><a href="#news">每日 AI 情报</a><a href="#glossary">通俗术语词典</a><a href="#knowledge">每日知识库</a></div><div><strong>进阶</strong><a href="#agents">Agent 上手教程</a><a href="#rank">段位与考核</a><a href="#roadmap">学习路径</a></div><div><strong>实践</strong><a href="#workflows">降本增效教程</a><a href="#gear">AI 装备矩阵</a><a href="#monetization">AI 商业验证</a></div></div>
        </div>
        <div className="footer-bottom section-shell"><span>© {new Date().getFullYear()} AI 知行社</span><p>内容仅用于学习参考，高风险决策请咨询专业人士。</p><a href="#top" aria-label="回到顶部">回到顶部<ArrowUp size={14} /></a></div>
      </footer>
      {searchOpen && <SearchModal news={news} terms={terms} workflows={workflows} routes={monetizationRoutes} agents={agentGuides} onClose={() => setSearchOpen(false)} onSelect={selectFromSearch} />}
      {selection && <DetailDrawer selection={selection} onClose={() => setSelection(null)} onCopy={copyText} onJump={handleJump} readAgents={readAgents} onToggleAgent={toggleAgent} />}
      {toast && <div className="toast" role="status"><Check size={17} />{toast}</div>}
    </>
  );
}
