import { useEffect, useState } from 'react';
import { ArrowUpRight, Menu, Search, X } from 'lucide-react';

interface HeaderProps {
  onSearch: () => void;
  progress: number;
}

const navItems = [
  { label: '今日 AI', href: '#news', code: '01' },
  { label: '术语词典', href: '#glossary', code: '02' },
  { label: '知识库', href: '#knowledge', code: '03' },
  { label: '降本增效', href: '#workflows', code: '04' },
  { label: 'Agent 教程', href: '#agents', code: '05' },
  { label: '段位', href: '#rank', code: '06' },
  { label: 'AI 变现', href: '#monetization', code: '07' },
  { label: '装备库', href: '#gear', code: '08' },
  { label: '学习路径', href: '#roadmap', code: '09' },
];

export function Header({ onSearch, progress }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(0);
  const [activeSection, setActiveSection] = useState('');

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      setScrolled(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0);
      let current = '';
      for (const item of navItems) {
        const element = document.querySelector(item.href);
        if (element && element.getBoundingClientRect().top <= 140) current = item.href;
      }
      setActiveSection(current);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href="#top" aria-label="AI 知行社首页">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <span className="brand-name">AI 知行社</span>
          <span className="brand-tag">NEON</span>
        </a>
        <nav className="desktop-nav" aria-label="主导航">
          {navItems.map((item) => (
            <a key={item.href} href={item.href} className={activeSection === item.href ? 'active' : ''} data-code={item.code}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          <button className="search-trigger" onClick={onSearch} aria-label="搜索全站内容">
            <Search size={16} />
            <span>搜索知识库</span>
            <kbd>Ctrl K</kbd>
          </button>
          <a className="progress-link" href="#rank" aria-label={`学习进度 ${progress}%`}>
            <span className="progress-ring" style={{ '--progress': `${progress * 3.6}deg` } as React.CSSProperties}><i /></span>
            <span>我的段位</span>
            <ArrowUpRight size={15} />
          </a>
          <button className="mobile-menu-button icon-button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-label={menuOpen ? '关闭导航' : '打开导航'}>
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>
      <div className="header-scanline" aria-hidden="true"><i style={{ width: `${scrolled}%` }} /></div>
      {menuOpen && (
        <nav className="mobile-nav" aria-label="移动端导航">
          {navItems.map((item, index) => (
            <a key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>
              <span>0{index + 1}</span>{item.label}<ArrowUpRight size={18} />
            </a>
          ))}
          <button onClick={() => { setMenuOpen(false); onSearch(); }}><Search size={18} />搜索全站内容</button>
        </nav>
      )}
    </header>
  );
}