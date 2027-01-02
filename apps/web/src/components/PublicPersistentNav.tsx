'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Asterisk, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { NavigationItem } from '@/lib/navigation';
import { CommandPalette, type CommandPaletteEntry } from './CommandPalette';
import { EditorialDock } from './EditorialDock';
import { ThemeToggle } from './ThemeToggle';

export function PublicPersistentNav({
  title,
  navItems,
  commandEntries = [],
}: {
  title: string;
  navItems: NavigationItem[];
  commandEntries?: CommandPaletteEntry[];
}) {
  const pathname = usePathname();
  const directory = useRef<HTMLDetailsElement>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    if (directory.current) directory.current.open = false;
    setPaletteOpen(false);
  }, [pathname]);

  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (directory.current && !directory.current.contains(event.target as Node)) directory.current.open = false;
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, []);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }
      if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey) {
        const target = event.target as HTMLElement | null;
        const tag = target?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) return;
        event.preventDefault();
        setPaletteOpen(true);
      }
    }
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  void navItems;
  const primary = [
    { href: '/', label: '首页' },
    { href: '/posts', label: '文章' },
    { href: '/wiki', label: '知识库' },
    { href: '/projects', label: '项目' },
    { href: '/moments', label: '推荐分享' },
    { href: '/guestbook', label: '留言板' },
    { href: '/about', label: '关于' },
  ];
  const secondary: Array<{ href: string; label: string; mobileOnly?: boolean }> = [
    { href: '/guestbook', label: '留言板', mobileOnly: true },
    { href: '/voice-benchmark', label: '语音基准' },
    { href: '/voice-lab', label: '架构沙箱' },
    { href: '/guitar', label: '吉他练习' },
    { href: '/search', label: '站内搜索' },
    { href: '/notes', label: '笔记' },
    { href: '/series', label: '专题' },
    { href: '/categories', label: '分类' },
    { href: '/tags', label: '标签' },
    { href: '/archives', label: '归档' },
    { href: '/leetcode', label: '刷题日记' },
  ];
  const isActive = (href: string) => pathname === href || (href !== '/' && pathname.startsWith(`${href}/`));
  if (pathname.startsWith('/admin') || pathname === '/fleet-flagship' || pathname === '/creative-preview') return null;
  return <>
    <div className="journal-chrome">
      <a className="journal-skip" href="#main-content">跳到页面内容</a>
      <header className="editorial-header">
        <Link aria-label={`${title} · Aster.H · 返回首页`} className="editorial-brand" href="/" prefetch={false}><Asterisk size={24} aria-hidden="true" /><span>{title}</span></Link>
        <nav className="editorial-primary-nav" aria-label="主导航">{primary.map(item => <Link key={item.href} href={item.href} prefetch={false} aria-current={isActive(item.href) ? 'page' : undefined}>{item.label}</Link>)}</nav>
        <div className="editorial-header__tools">
          <details className="editorial-directory" ref={directory} onKeyDown={event => { if (event.key === 'Escape' && directory.current) { directory.current.open = false; directory.current.querySelector('summary')?.focus(); } }}>
            <summary>更多 <span className="editorial-directory__icon" aria-hidden="true">＋</span></summary>
            <nav aria-label="更多栏目">{secondary.map(item => <Link key={`${item.href}-${item.mobileOnly ? 'm' : 'd'}`} className={item.mobileOnly ? 'editorial-directory__mobile-only' : undefined} href={item.href} prefetch={false} aria-current={isActive(item.href) ? 'page' : undefined} onClick={() => { if (directory.current) directory.current.open = false; }}>{item.label}</Link>)}</nav>
          </details>
          <button
            type="button"
            className="editorial-cmdk-icon"
            title="快速搜索与跳转 (⌘K)"
            aria-label="打开快速搜索与命令面板（快捷键 Command+K）"
            onClick={() => setPaletteOpen(true)}
          >
            <Search size={17} aria-hidden="true" />
          </button>
          <ThemeToggle />
        </div>
      </header>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} entries={commandEntries} />
    </div>
    <EditorialDock pathname={pathname} />
  </>;
}
