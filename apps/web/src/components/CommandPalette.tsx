'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowUpRight,
  BookOpenText,
  Check,
  Compass,
  FolderGit2,
  Link2,
  Moon,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';

export interface CommandPaletteEntry {
  id: string;
  title: string;
  href: string;
  group: 'post' | 'project';
  meta?: string;
  keywords?: string;
}

interface QuickDestination {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  badge: string;
  keywords: string;
  icon: 'benchmark' | 'lab' | 'projects' | 'posts' | 'about' | 'moments' | 'search';
}

const QUICK_DESTINATIONS: QuickDestination[] = [
  {
    id: 'quick-voice-benchmark',
    title: '中文 Voice AI 评测基准站',
    subtitle: '67 款实时语音模型 · 延迟 × 成本散点图与多期对比',
    href: '/voice-benchmark',
    badge: '交互榜单',
    keywords: 'voice benchmark 语音 评测 榜单 延迟 成本',
    icon: 'benchmark',
  },
  {
    id: 'quick-voice-lab',
    title: 'Mina / Voice Agent 架构沙箱',
    subtitle: '三类架构对比 · 6 节点状态机与故障注入推演',
    href: '/voice-lab',
    badge: '架构沙箱',
    keywords: 'voice lab mina agent 沙箱 状态机 抢话 write-once',
    icon: 'lab',
  },
  {
    id: 'quick-guitar',
    title: '吉他练习台',
    subtitle: 'SVG 和弦指法图 · 同屏节拍器与民谣小节谱',
    href: '/guitar',
    badge: '练习工具',
    keywords: 'guitar chord metronome 吉他 和弦 节拍器 南方姑娘 卡农 练习',
    icon: 'lab',
  },
  {
    id: 'quick-harness',
    title: 'Agentic Self-Heal Harness',
    subtitle: '零依赖 Agent 工程自愈框架 · Git Worktree 隔离与 4 层熔断',
    href: '/projects/agentic-self-heal-harness',
    badge: '开源框架',
    keywords: 'harness self heal agent worktree 熔断 python',
    icon: 'projects',
  },
  {
    id: 'quick-wiki',
    title: '个人知识库',
    subtitle: '本机脱敏同步 · 思源风三栏工作台 · 星图与双链检索',
    href: '/wiki',
    badge: '知识库',
    keywords: 'wiki 知识库 笔记 思源 siyuan voice agent 图谱',
    icon: 'projects',
  },
  {
    id: 'quick-posts',
    title: '全部文章',
    subtitle: '技术实践、架构复盘与原理探索',
    href: '/posts',
    badge: '栏目',
    keywords: 'posts articles 文章 博客 写作',
    icon: 'posts',
  },
  {
    id: 'quick-projects',
    title: '个人项目',
    subtitle: '精选代表作品与开源仓库合集',
    href: '/projects',
    badge: '栏目',
    keywords: 'projects 项目 开源 作品',
    icon: 'projects',
  },
  {
    id: 'quick-moments',
    title: '推荐分享',
    subtitle: '精选开源工具、网站与技术资料',
    href: '/moments',
    badge: '栏目',
    keywords: 'moments 推荐 分享 工具',
    icon: 'moments',
  },
  {
    id: 'quick-about',
    title: '关于 Aster.H',
    subtitle: '个人方向、代表实践与站点说明',
    href: '/about',
    badge: '关于',
    keywords: 'about 关于 介绍 aster',
    icon: 'about',
  },
];

type PaletteRow =
  | { key: string; kind: 'navigate'; title: string; subtitle?: string; badge: string; href: string; icon: QuickDestination['icon'] }
  | { key: string; kind: 'action'; title: string; subtitle: string; badge: string; action: 'toggle-theme' | 'copy-url' };

function renderRowIcon(icon: QuickDestination['icon']) {
  switch (icon) {
    case 'benchmark':
      return <Activity size={16} aria-hidden="true" />;
    case 'lab':
      return <Sparkles size={16} aria-hidden="true" />;
    case 'projects':
      return <FolderGit2 size={16} aria-hidden="true" />;
    case 'posts':
      return <BookOpenText size={16} aria-hidden="true" />;
    case 'search':
      return <Search size={16} aria-hidden="true" />;
    default:
      return <Compass size={16} aria-hidden="true" />;
  }
}

export function CommandPalette({
  open,
  onClose,
  entries = [],
}: {
  open: boolean;
  onClose: () => void;
  entries?: CommandPaletteEntry[];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    setCopiedUrl(false);
    setIsDark(document.documentElement.dataset.theme === 'summer-night');
    const id = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(id);
  }, [open]);

  const rows = useMemo<PaletteRow[]>(() => {
    const q = query.trim().toLowerCase();
    const list: PaletteRow[] = [];

    const matchedQuick = QUICK_DESTINATIONS.filter((item) => {
      if (!q) return true;
      return `${item.title} ${item.subtitle} ${item.keywords} ${item.href}`.toLowerCase().includes(q);
    });
    for (const item of matchedQuick.slice(0, q ? 6 : 5)) {
      list.push({
        key: item.id,
        kind: 'navigate',
        title: item.title,
        subtitle: item.subtitle,
        badge: item.badge,
        href: item.href,
        icon: item.icon,
      });
    }

    const matchedPosts = entries
      .filter((entry) => entry.group === 'post')
      .filter((entry) => {
        if (!q) return true;
        return `${entry.title} ${entry.meta ?? ''} ${entry.keywords ?? ''}`.toLowerCase().includes(q);
      })
      .slice(0, q ? 8 : 4);

    for (const post of matchedPosts) {
      list.push({
        key: `post-${post.id}`,
        kind: 'navigate',
        title: post.title,
        subtitle: post.meta,
        badge: '文章',
        href: post.href,
        icon: 'posts',
      });
    }

    if (!q || '主题 暗黑 白天 深色 浅色 theme dark light'.includes(q) || q.includes('theme') || q.includes('暗') || q.includes('亮')) {
      list.push({
        key: 'action-toggle-theme',
        kind: 'action',
        title: isDark ? '切换为浅色纸感模式' : '切换为深色夜间模式',
        subtitle: '即时切换整站亮暗主题',
        badge: '操作',
        action: 'toggle-theme',
      });
    }

    if (!q || '复制 链接 分享 copy url link'.includes(q)) {
      list.push({
        key: 'action-copy-url',
        kind: 'action',
        title: copiedUrl ? '已复制当前页面链接' : '复制当前页面链接',
        subtitle: '复制当前浏览地址到剪贴板',
        badge: '操作',
        action: 'copy-url',
      });
    }

    if (q) {
      list.push({
        key: 'action-full-search',
        kind: 'navigate',
        title: `在站内搜索「${query.trim()}」`,
        subtitle: '查看全部文章、项目与推荐分享的全文匹配结果',
        badge: '全文搜索',
        href: `/search?q=${encodeURIComponent(query.trim())}`,
        icon: 'search',
      });
    }

    return list;
  }, [entries, query, isDark, copiedUrl]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  if (!open) return null;

  function executeRow(row: PaletteRow) {
    if (row.kind === 'navigate') {
      onClose();
      router.push(row.href);
      return;
    }
    if (row.action === 'toggle-theme') {
      const next = document.documentElement.dataset.theme === 'summer-night' ? 'summer-day' : 'summer-night';
      document.documentElement.dataset.theme = next;
      try {
        window.localStorage.setItem('starry-summer-theme', next);
      } catch {
        // ignore storage restrictions
      }
      setIsDark(next === 'summer-night');
      onClose();
      return;
    }
    if (row.action === 'copy-url') {
      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(window.location.href);
      }
      setCopiedUrl(true);
      window.setTimeout(() => onClose(), 420);
    }
  }

  return (
    <div
      className="cmdk-backdrop"
      role="presentation"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="cmdk-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="站内快速导航与命令面板"
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            onClose();
            return;
          }
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActiveIndex((prev) => (rows.length ? (prev + 1) % rows.length : 0));
            return;
          }
          if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActiveIndex((prev) => (rows.length ? (prev - 1 + rows.length) % rows.length : 0));
            return;
          }
          if (event.key === 'Enter' && rows[activeIndex]) {
            event.preventDefault();
            executeRow(rows[activeIndex]);
          }
        }}
      >
        <div className="cmdk-search">
          <Search size={18} className="cmdk-search__icon" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="searchbox"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索文章、项目、交互实验室或快捷操作…"
            aria-label="搜索命令、文章与页面"
            autoComplete="off"
          />
          <button type="button" className="cmdk-close" onClick={onClose} aria-label="关闭命令面板">
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <ul className="cmdk-list" role="listbox" aria-label="搜索结果">
          {rows.map((row, idx) => {
            const active = idx === activeIndex;
            return (
              <li key={row.key} role="option" aria-selected={active}>
                <button
                  type="button"
                  className={`cmdk-item${active ? ' is-active' : ''}`}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => executeRow(row)}
                >
                  <span className="cmdk-item__icon">
                    {row.kind === 'navigate'
                      ? renderRowIcon(row.icon)
                      : row.action === 'toggle-theme'
                        ? (isDark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />)
                        : (copiedUrl ? <Check size={16} aria-hidden="true" /> : <Link2 size={16} aria-hidden="true" />)}
                  </span>
                  <span className="cmdk-item__body">
                    <strong>{row.title}</strong>
                    {row.subtitle ? <small>{row.subtitle}</small> : null}
                  </span>
                  <span className="cmdk-item__badge">{row.badge}</span>
                  <ArrowUpRight size={14} className="cmdk-item__arrow" aria-hidden="true" />
                </button>
              </li>
            );
          })}
          {rows.length === 0 ? (
            <li className="cmdk-empty">没有匹配项，按回车尝试全站搜索。</li>
          ) : null}
        </ul>

        <footer className="cmdk-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> 选择</span>
          <span><kbd>Enter</kbd> 打开</span>
          <span><kbd>Esc</kbd> 关闭</span>
        </footer>
      </div>
    </div>
  );
}
