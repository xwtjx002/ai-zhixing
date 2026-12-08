import { ArrowUpRight, BookOpen, Cpu, Hash } from 'lucide-react';
import type { JumpLink } from '../types';

interface LinkChipsProps {
  links: JumpLink[];
  onJump: (href: string) => void;
  /** 紧凑模式：用于卡片内嵌 */
  compact?: boolean;
  label?: string;
}

/** 判断一个链接是不是站外地址 */
export function isExternal(href: string): boolean {
  return /^https?:\/\//i.test(href);
}

/** 站外链接统一新窗口打开并加 rel，避免 opener 泄漏 */
export function ExternalLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

function iconFor(href: string) {
  if (href.startsWith('term:')) return <BookOpen size={13} />;
  if (href.startsWith('agent:')) return <Cpu size={13} />;
  if (href.startsWith('#')) return <Hash size={13} />;
  return <ArrowUpRight size={13} />;
}

/**
 * 渲染一组可跳转链接。站内链接走 onJump（打开抽屉或滚动），
 * 站外链接直接新窗口打开，两者视觉上一致但行为不同。
 */
export function LinkChips({ links, onJump, compact, label }: LinkChipsProps) {
  if (!links || links.length === 0) return null;
  return (
    <div className={`link-chips ${compact ? 'compact' : ''}`}>
      {label && <span className="link-chips-label">{label}</span>}
      {links.map((link) => {
        const external = isExternal(link.href) || link.kind === 'external';
        if (external) {
          return (
            <ExternalLink key={link.label} className="link-chip external" href={link.href}>
              {iconFor(link.href)}
              <span>{link.label}</span>
            </ExternalLink>
          );
        }
        return (
          <button
            key={link.label}
            type="button"
            className="link-chip"
            onClick={(event) => { event.stopPropagation(); onJump(link.href); }}
          >
            {iconFor(link.href)}
            <span>{link.label}</span>
          </button>
        );
      })}
    </div>
  );
}
