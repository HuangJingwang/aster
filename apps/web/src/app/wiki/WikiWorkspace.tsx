'use client';

import Link from 'next/link';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  FolderTree,
  Image as ImageIcon,
  Link2,
  ListTree,
  Maximize2,
  Network,
  Sparkles,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  buildWikiContextPack,
  computeConstellationLayout,
  computeFullGraphLayout,
  getRelatedWikiCards,
  getWikiCardIcon,
  getWikiDomainMeta,
  searchWikiCards,
  WIKI_DOMAIN_ORDER,
  WIKI_TYPE_META,
  type RenderedWikiCard,
  type RenderedWikiDataset,
  type WikiCardType,
} from '@/lib/wiki-types';

const DEFAULT_START_ID = 'concept/voice-agent';
const COMPANION_TAB_IDS = ['pattern/foreground-background-separation', 'concept/pipecat-and-realtime-pipeline'];
const LOCAL_NOTE_PREFIX = 'aster_wiki_local_note_v1:';

function pickInitialCard(cards: RenderedWikiCard[], requestedDoc?: string | null): RenderedWikiCard | null {
  if (!cards.length) return null;
  if (requestedDoc) {
    const matched = cards.find((c) => c.id === requestedDoc || c.slug === requestedDoc);
    if (matched) return matched;
  }
  return cards.find((c) => c.id === DEFAULT_START_ID) ?? cards[0] ?? null;
}

function DomainCoverArt({ domain }: { domain: string }) {
  const meta = getWikiDomainMeta(domain);
  const p = meta.cover;
  const gid = `aster_wk_${domain.replace(/[^a-z]/g, '')}`;
  return (
    <svg viewBox="0 0 800 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${gid}_bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={p.c1} />
          <stop offset="52%" stopColor={p.c2} />
          <stop offset="100%" stopColor={p.c3} />
        </linearGradient>
        <radialGradient id={`${gid}_orb`} cx="72%" cy="35%" r="48%">
          <stop offset="0%" stopColor={p.accent} stopOpacity="0.35" />
          <stop offset="55%" stopColor={p.glow} stopOpacity="0.14" />
          <stop offset="100%" stopColor={p.c1} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="180" fill={`url(#${gid}_bg)`} />
      <rect width="800" height="180" fill={`url(#${gid}_orb)`} />
      <g stroke={p.glow} strokeOpacity="0.2" fill="none" strokeWidth="1.2">
        <path d="M0 128 Q 140 72, 290 116 T 590 92 T 800 114" />
        <path d="M0 148 Q 180 100, 350 132 T 650 106 T 800 136" strokeOpacity="0.13" />
        <path d="M0 96 Q 160 138, 340 82 T 640 124 T 800 76" stroke={p.accent} strokeOpacity="0.22" />
      </g>
      <g fill={p.accent} fillOpacity="0.72">
        <circle cx="566" cy="64" r="3.2" />
        <circle cx="628" cy="48" r="2.2" fill="#ffffff" fillOpacity="0.75" />
        <circle cx="684" cy="84" r="4.2" />
        <circle cx="496" cy="96" r="2.4" fill="#ffffff" fillOpacity="0.55" />
        <circle cx="234" cy="58" r="2" />
        <circle cx="152" cy="112" r="2.6" fill="#ffffff" fillOpacity="0.45" />
      </g>
      <g stroke="#ffffff" strokeOpacity="0.18" strokeWidth="0.9">
        <line x1="566" y1="64" x2="628" y2="48" />
        <line x1="566" y1="64" x2="684" y2="84" />
        <line x1="566" y1="64" x2="496" y2="96" />
        <line x1="628" y1="48" x2="684" y2="84" />
      </g>
    </svg>
  );
}

export function WikiWorkspace({ dataset }: { dataset: RenderedWikiDataset }) {
  const cardsById = useMemo(() => new Map(dataset.cards.map((c) => [c.id, c])), [dataset.cards]);
  const initialCard = useMemo(() => pickInitialCard(dataset.cards), [dataset.cards]);

  const [activeId, setActiveId] = useState<string>(initialCard?.id ?? '');
  const [openTabIds, setOpenTabIds] = useState<string[]>(() => {
    const seed: string[] = [];
    if (initialCard) seed.push(initialCard.id);
    for (const cid of COMPANION_TAB_IDS) {
      if (cardsById.has(cid) && !seed.includes(cid)) seed.push(cid);
    }
    return seed;
  });
  const [history, setHistory] = useState<string[]>(() => (initialCard ? [initialCard.id] : []));
  const [historyIdx, setHistoryIdx] = useState<number>(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<WikiCardType | ''>('');
  const [collapsedDomains, setCollapsedDomains] = useState<Record<string, boolean>>({});
  const [showCover, setShowCover] = useState(true);
  const [activeHeadingText, setActiveHeadingText] = useState<string>('');
  const [rightTab, setRightTab] = useState<'links' | 'sources'>('links');
  const [hoveredGraphTitle, setHoveredGraphTitle] = useState<string | null>(null);
  const [fullGraphOpen, setFullGraphOpen] = useState(false);

  // Panel visibility toggles via edge docks
  const [showDocsPane, setShowDocsPane] = useState(true);
  const [showOutlinePane, setShowOutlinePane] = useState(true);
  const [showGraphPane, setShowGraphPane] = useState(true);
  const [showLinksPane, setShowLinksPane] = useState(true);
  const [mobileLeftOpen, setMobileLeftOpen] = useState(false);
  const [mobileRightOpen, setMobileRightOpen] = useState(false);

  // Local browser note per card (persisted in localStorage, easy to copy back to local vault)
  const [localNotesByCard, setLocalNotesByCard] = useState<Record<string, string>>({});
  const [editingLocalNote, setEditingLocalNote] = useState(false);
  const [draftNote, setDraftNote] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const readerScrollRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2800);
  }, []);

  // Sync initial ?doc= query parameter & read saved local notes on client mount
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const docParam = params.get('doc');
      if (docParam) {
        const found = pickInitialCard(dataset.cards, docParam);
        if (found) {
          setActiveId(found.id);
          setOpenTabIds((prev) => (prev.includes(found.id) ? prev : [found.id, ...prev.slice(0, 6)]));
          setHistory([found.id]);
          setHistoryIdx(0);
        }
      }
      const loaded: Record<string, string> = {};
      for (const card of dataset.cards) {
        const val = window.localStorage.getItem(`${LOCAL_NOTE_PREFIX}${card.id}`);
        if (val && val.trim()) loaded[card.id] = val;
      }
      setLocalNotesByCard(loaded);
    } catch {
      // ignore storage errors
    }
  }, [dataset.cards]);

  const activeCard = cardsById.get(activeId) ?? initialCard;

  const openCard = useCallback(
    (cardId: string, recordHistory = true) => {
      const target = cardsById.get(cardId);
      if (!target) return;
      setActiveId(cardId);
      setActiveHeadingText('');
      setEditingLocalNote(false);
      setMobileLeftOpen(false);
      setMobileRightOpen(false);
      setFullGraphOpen(false);
      setCollapsedDomains((prev) => (prev[target.domain] ? { ...prev, [target.domain]: false } : prev));
      setOpenTabIds((prev) => {
        if (prev.includes(cardId)) return prev;
        const next = [...prev, cardId];
        return next.length > 8 ? next.slice(next.length - 8) : next;
      });
      if (recordHistory) {
        setHistory((prev) => {
          const sliced = prev.slice(0, historyIdx + 1);
          if (sliced[sliced.length - 1] === cardId) return sliced;
          const next = [...sliced, cardId];
          setHistoryIdx(next.length - 1);
          return next;
        });
      }
      try {
        const nextUrl = `/wiki?doc=${encodeURIComponent(cardId)}`;
        window.history.replaceState(null, '', nextUrl);
      } catch {
        // ignore history error
      }
      if (readerScrollRef.current) readerScrollRef.current.scrollTop = 0;
    },
    [cardsById, historyIdx],
  );

  const closeTab = useCallback(
    (cardId: string) => {
      setOpenTabIds((prev) => {
        if (prev.length <= 1) return prev;
        const idx = prev.indexOf(cardId);
        if (idx === -1) return prev;
        const next = prev.filter((id) => id !== cardId);
        if (cardId === activeId) {
          const fallbackId = next[Math.max(0, idx - 1)] ?? next[0];
          if (fallbackId) openCard(fallbackId, true);
        }
        return next;
      });
    },
    [activeId, openCard],
  );

  const navigateHistory = useCallback(
    (delta: number) => {
      const nextIdx = historyIdx + delta;
      if (nextIdx < 0 || nextIdx >= history.length) return;
      const targetId = history[nextIdx];
      if (!targetId) return;
      setHistoryIdx(nextIdx);
      openCard(targetId, false);
    },
    [history, historyIdx, openCard],
  );

  const filteredCards = useMemo(
    () => searchWikiCards(dataset.cards, searchQuery, typeFilter),
    [dataset.cards, searchQuery, typeFilter],
  );

  const groupedDomains = useMemo(() => {
    const buckets = new Map<string, RenderedWikiCard[]>();
    for (const card of filteredCards) {
      const list = buckets.get(card.domain) ?? [];
      list.push(card);
      buckets.set(card.domain, list);
    }
    const typeOrder: Record<WikiCardType, number> = { concept: 0, pattern: 1, decision: 2 };
    const order = [
      ...WIKI_DOMAIN_ORDER.filter((d) => buckets.has(d)),
      ...[...buckets.keys()].filter((d) => !(WIKI_DOMAIN_ORDER as readonly string[]).includes(d)),
    ];
    return order.map((domain) => ({
      meta: getWikiDomainMeta(domain),
      cards: (buckets.get(domain) ?? []).sort(
        (a, b) => typeOrder[a.type] - typeOrder[b.type] || b.sourcesCount - a.sourcesCount,
      ),
    }));
  }, [filteredCards]);

  const relatedCards = useMemo(
    () => (activeCard ? getRelatedWikiCards(activeCard.id, dataset.cards, dataset.edges) : []),
    [activeCard, dataset.cards, dataset.edges],
  );

  const miniGraphNodes = useMemo(
    () => computeConstellationLayout(dataset.cards, dataset.edges, 280, 236),
    [dataset.cards, dataset.edges],
  );
  const miniPosById = useMemo(() => new Map(miniGraphNodes.map((n) => [n.id, n])), [miniGraphNodes]);

  const fullGraphNodes = useMemo(
    () => computeFullGraphLayout(dataset.cards, dataset.edges, 960, 490),
    [dataset.cards, dataset.edges],
  );
  const fullPosById = useMemo(() => new Map(fullGraphNodes.map((n) => [n.id, n])), [fullGraphNodes]);

  const activeNeighborIds = useMemo(() => {
    const set = new Set<string>();
    if (!activeCard) return set;
    for (const e of dataset.edges) {
      if (e.source === activeCard.id) set.add(e.target);
      if (e.target === activeCard.id) set.add(e.source);
    }
    return set;
  }, [activeCard, dataset.edges]);

  // Intercept in-prose /wiki?doc=... links so clicking opens in a tab instead of reloading
  const handleProseClick = useCallback(
    (ev: React.MouseEvent<HTMLDivElement>) => {
      const target = (ev.target as HTMLElement | null)?.closest('a');
      if (!target) return;
      const href = target.getAttribute('href') ?? '';
      if (href.startsWith('/wiki?doc=')) {
        ev.preventDefault();
        const docId = decodeURIComponent(href.slice('/wiki?doc='.length));
        openCard(docId, true);
      }
    },
    [openCard],
  );

  const handleScrollToHeading = useCallback((slug: string, text: string) => {
    const el = document.getElementById(slug);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveHeadingText(text);
    }
  }, []);

  const currentLocalNote = activeCard ? localNotesByCard[activeCard.id] ?? '' : '';

  const saveLocalNote = useCallback(() => {
    if (!activeCard) return;
    const cleaned = draftNote.trim();
    try {
      if (cleaned) {
        window.localStorage.setItem(`${LOCAL_NOTE_PREFIX}${activeCard.id}`, cleaned);
      } else {
        window.localStorage.removeItem(`${LOCAL_NOTE_PREFIX}${activeCard.id}`);
      }
    } catch {
      // ignore storage errors
    }
    setLocalNotesByCard((prev) => {
      const next = { ...prev };
      if (cleaned) next[activeCard.id] = cleaned;
      else delete next[activeCard.id];
      return next;
    });
    setEditingLocalNote(false);
    notify(cleaned ? '已暂存到本机浏览器，点「复制贴回本机」可同步进 Markdown' : '已清空本地草稿');
  }, [activeCard, draftNote, notify]);

  const copyText = useCallback(
    async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text);
        notify(label);
      } catch {
        notify('浏览器拒绝剪贴板权限，请手动选中复制');
      }
    },
    [notify],
  );

  // Close full graph modal on Escape
  useEffect(() => {
    if (!fullGraphOpen) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setFullGraphOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullGraphOpen]);

  if (!activeCard) {
    return (
      <div className="wk-frame">
        <div className="wk-empty">知识库暂无已同步的笔记，先在本机运行 `npm run sync:wiki`。</div>
      </div>
    );
  }

  const activeDomain = getWikiDomainMeta(activeCard.domain);
  const leftVisible = showDocsPane || showOutlinePane;
  const rightVisible = showGraphPane || showLinksPane;
  const hasPersonalContent = activeCard.hasHumanNotes || Boolean(currentLocalNote);

  return (
    <div className="wk-frame" aria-label="个人知识库工作台">
      {/* Top Desktop Title & Multi-Tab Strip */}
      <div className="wk-titlebar">
        <div className="wk-titlebar-left">
          <div className="wk-dots" aria-hidden="true">
            <span className="wk-dot wk-dot--r" />
            <span className="wk-dot wk-dot--y" />
            <span className="wk-dot wk-dot--g" />
          </div>
          <span className="wk-ws-label">知识库</span>
          <div className="wk-hist">
            <button
              type="button"
              className="wk-icon-btn"
              onClick={() => navigateHistory(-1)}
              disabled={historyIdx <= 0}
              title="后退"
              aria-label="后退"
            >
              <ChevronLeft size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="wk-icon-btn"
              onClick={() => navigateHistory(1)}
              disabled={historyIdx >= history.length - 1}
              title="前进"
              aria-label="前进"
            >
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="wk-tabs" role="tablist" aria-label="已打开的知识标签">
          {openTabIds.map((tid) => {
            const c = cardsById.get(tid);
            if (!c) return null;
            const isAct = c.id === activeCard.id;
            return (
              <div
                key={c.id}
                role="tab"
                tabIndex={0}
                aria-selected={isAct}
                className={`wk-tab ${isAct ? 'is-active' : ''}`}
                title={c.title}
                onClick={() => openCard(c.id, true)}
                onKeyDown={(ev) => {
                  if (ev.key === 'Enter' || ev.key === ' ') {
                    ev.preventDefault();
                    openCard(c.id, true);
                  }
                }}
              >
                <span className="wk-tab-icon" aria-hidden="true">{getWikiCardIcon(c)}</span>
                <span className="wk-tab-title">{c.title}</span>
                {openTabIds.length > 1 && (
                  <button
                    type="button"
                    className="wk-tab-close"
                    aria-label={`关闭 ${c.title}`}
                    onClick={(ev) => {
                      ev.stopPropagation();
                      closeTab(c.id);
                    }}
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="wk-titlebar-right">
          <button
            type="button"
            className="wk-icon-btn"
            title="显示或隐藏题图"
            aria-label="显示或隐藏题图"
            onClick={() => setShowCover((v) => !v)}
          >
            <ImageIcon size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="wk-icon-btn"
            title="复制这篇与关联笔记，直接喂给 AI 当背景"
            aria-label="复制 AI 背景包"
            onClick={() =>
              copyText(
                buildWikiContextPack(activeCard, relatedCards, currentLocalNote),
                `已复制 AI 背景包（含 ${Math.min(relatedCards.length, 4) + 1} 篇关联笔记）`,
              )
            }
          >
            <Sparkles size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="wk-icon-btn"
            title="复制当前笔记 Markdown"
            aria-label="复制 Markdown"
            onClick={() =>
              copyText(`# ${activeCard.title}\n\n${activeCard.description}\n\n${activeCard.bodyMarkdown}\n`, '已复制当前笔记 Markdown')
            }
          >
            <Copy size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`wk-icon-btn ${fullGraphOpen ? 'is-active' : ''}`}
            title="展开全屏关系星图"
            aria-label="展开全屏关系星图"
            onClick={() => setFullGraphOpen(true)}
          >
            <Network size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mobile Drawer Bar */}
      <div className="wk-mobile-bar">
        <button
          type="button"
          className="wk-small-btn"
          aria-expanded={mobileLeftOpen}
          onClick={() => {
            setMobileLeftOpen((v) => !v);
            setMobileRightOpen(false);
          }}
        >
          {mobileLeftOpen ? '收起目录' : `文档目录 (${filteredCards.length})`}
        </button>
        <span className="wk-mobile-current">{activeCard.title}</span>
        <button
          type="button"
          className="wk-small-btn"
          aria-expanded={mobileRightOpen}
          onClick={() => {
            setMobileRightOpen((v) => !v);
            setMobileLeftOpen(false);
          }}
        >
          {mobileRightOpen ? '收起图谱' : '星图'}
        </button>
      </div>

      {/* 5-Column Workbench Body */}
      <div className="wk-body">
        {/* Far-Left Edge Dock */}
        <nav className="wk-dock wk-dock--left" aria-label="左侧栏切换">
          <button
            type="button"
            className={`wk-dock-btn ${showDocsPane ? 'is-active' : ''}`}
            title="文档树"
            aria-label="切换文档树面板"
            onClick={() => setShowDocsPane((v) => !v)}
          >
            <FolderTree size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`wk-dock-btn ${showOutlinePane ? 'is-active' : ''}`}
            title="当前大纲"
            aria-label="切换文档大纲面板"
            onClick={() => setShowOutlinePane((v) => !v)}
          >
            <ListTree size={15} aria-hidden="true" />
          </button>
        </nav>

        {/* Left Split Sidebar: Documents Tree + Live Outline */}
        {leftVisible && (
          <aside className={`wk-left ${mobileLeftOpen ? 'is-mobile-open' : ''}`} aria-label="文档树与大纲">
            {showDocsPane && (
              <section className="wk-pane wk-pane--docs">
                <div className="wk-pane-head">
                  <span className="wk-pane-title">文档</span>
                  <span className="wk-count">{filteredCards.length}</span>
                </div>

                <div className="wk-search-wrap">
                  <input
                    type="search"
                    className="wk-search-input"
                    value={searchQuery}
                    onChange={(ev) => setSearchQuery(ev.target.value)}
                    placeholder="筛选知识点或关键词…"
                    aria-label="筛选知识库笔记"
                  />
                </div>

                <div className="wk-filter-row" role="group" aria-label="按类型筛选">
                  {(
                    [
                      ['', '全部'],
                      ['concept', '知识点'],
                      ['pattern', '踩坑'],
                      ['decision', '选型'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val || 'all'}
                      type="button"
                      className={`wk-pill ${typeFilter === val ? 'is-active' : ''}`}
                      onClick={() => setTypeFilter(val)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="wk-tree">
                  {groupedDomains.length === 0 ? (
                    <div className="wk-empty">没有找到匹配的笔记</div>
                  ) : (
                    groupedDomains.map(({ meta, cards }) => {
                      const collapsed = Boolean(collapsedDomains[meta.id]) && !searchQuery.trim();
                      return (
                        <div key={meta.id} className={`wk-folder ${collapsed ? 'is-collapsed' : ''}`}>
                          <button
                            type="button"
                            className="wk-folder-btn"
                            aria-expanded={!collapsed}
                            onClick={() =>
                              setCollapsedDomains((prev) => ({ ...prev, [meta.id]: !prev[meta.id] }))
                            }
                          >
                            <span className="wk-chevron" aria-hidden="true">
                              <ChevronDown size={11} />
                            </span>
                            <span aria-hidden="true">{meta.icon}</span>
                            <span className="wk-folder-name">{meta.label}</span>
                            <span className="wk-count">{cards.length}</span>
                          </button>
                          {!collapsed && (
                            <div className="wk-folder-children">
                              {cards.map((card) => {
                                const hasLocal = Boolean(localNotesByCard[card.id]) || card.hasHumanNotes;
                                return (
                                  <button
                                    key={card.id}
                                    type="button"
                                    className={`wk-doc-row ${card.id === activeCard.id ? 'is-active' : ''}`}
                                    title={card.title}
                                    onClick={() => openCard(card.id, true)}
                                  >
                                    <span aria-hidden="true">{WIKI_TYPE_META[card.type].icon}</span>
                                    <span className="wk-doc-title">{card.title}</span>
                                    {hasLocal && <span className="wk-human-dot" title="包含个人笔记" />}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            )}

            {showOutlinePane && (
              <section className="wk-pane wk-pane--outline">
                <div className="wk-pane-head">
                  <span className="wk-pane-title">大纲</span>
                  <span className="wk-count">{activeCard.headings.length}</span>
                </div>
                <div className="wk-outline">
                  {activeCard.headings.length === 0 ? (
                    <div className="wk-empty">当前笔记暂无小节</div>
                  ) : (
                    <>
                      <div className="wk-outline-root">
                        <span>{activeCard.title}</span>
                        <span className="wk-count">{activeCard.headings.length}</span>
                      </div>
                      {activeCard.headings.map((h) => (
                        <button
                          key={h.slug}
                          type="button"
                          className={`wk-outline-btn ${h.depth >= 3 ? 'wk-outline-btn--3' : ''}`}
                          onClick={() => handleScrollToHeading(h.slug, h.text)}
                        >
                          <span className="wk-outline-tag">H{h.depth}</span>
                          <span className="wk-outline-text">{h.text}</span>
                        </button>
                      ))}
                    </>
                  )}
                </div>
              </section>
            )}
          </aside>
        )}

        {/* Center Document Reader */}
        <section className="wk-center" aria-label="笔记正文">
          <div className="wk-breadcrumb">
            <div className="wk-crumb-trail">
              <span>{activeDomain.icon} {activeDomain.label}</span>
              <span aria-hidden="true">›</span>
              <strong>{activeCard.title}</strong>
              {activeHeadingText && (
                <>
                  <span aria-hidden="true">›</span>
                  <span>{activeHeadingText}</span>
                </>
              )}
            </div>
            <div className="wk-crumb-actions">
              <span className={`wk-auth-pill ${hasPersonalContent ? 'wk-auth-pill--human' : ''}`}>
                {hasPersonalContent ? '含个人笔记' : 'AI 整理'}
              </span>
            </div>
          </div>

          <div className="wk-scroll" ref={readerScrollRef}>
            <article className={`wk-article ${showCover ? '' : 'wk-article--no-cover'}`}>
              {showCover && (
                <div className="wk-cover">
                  <DomainCoverArt domain={activeCard.domain} />
                </div>
              )}
              <div className="wk-icon-badge" aria-hidden="true">
                {getWikiCardIcon(activeCard)}
              </div>

              <div className="wk-title-row">
                <h1>{activeCard.title}</h1>
                <span className="wk-ref-pill" title="关联笔记数">{relatedCards.length}</span>
              </div>

              {activeCard.description && <p className="wk-lead">{activeCard.description}</p>}

              {/* Personal Understanding / Open Questions Callout */}
              {editingLocalNote ? (
                <section className="wk-human-box" aria-label="记录自己的理解">
                  <div className="wk-human-head">
                    <h2>
                      <span className="wk-human-dot" aria-hidden="true" />
                      我的理解 / 还没搞懂的地方
                    </h2>
                  </div>
                  <textarea
                    className="wk-human-textarea"
                    value={draftNote}
                    onChange={(ev) => setDraftNote(ev.target.value)}
                    placeholder="用自己的话记两句核心理解，或写下还没搞明白的问题（⌘S 暂存本机浏览器）…"
                    onKeyDown={(ev) => {
                      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 's') {
                        ev.preventDefault();
                        saveLocalNote();
                      } else if (ev.key === 'Escape') {
                        setEditingLocalNote(false);
                      }
                    }}
                  />
                  <div className="wk-human-actions">
                    <span>暂存在当前浏览器 · 可随时复制贴回本机 Markdown 后 `npm run sync:wiki`</span>
                    <div className="wk-human-btns">
                      <button type="button" className="wk-small-btn" onClick={() => setEditingLocalNote(false)}>
                        取消
                      </button>
                      <button type="button" className="wk-small-btn wk-small-btn--primary" onClick={saveLocalNote}>
                        保存
                      </button>
                    </div>
                  </div>
                </section>
              ) : hasPersonalContent ? (
                <section className="wk-human-box" aria-label="我的笔记">
                  <div className="wk-human-head">
                    <h2>
                      <span className="wk-human-dot" aria-hidden="true" />
                      我的笔记
                    </h2>
                    <div className="wk-human-btns">
                      {currentLocalNote && (
                        <button
                          type="button"
                          className="wk-small-btn"
                          onClick={() => copyText(currentLocalNote, '已复制个人笔记，可直接贴进本机 Markdown 同步')}
                        >
                          复制贴回本机
                        </button>
                      )}
                      <button
                        type="button"
                        className="wk-small-btn"
                        onClick={() => {
                          setDraftNote(currentLocalNote || activeCard.humanNotes);
                          setEditingLocalNote(true);
                        }}
                      >
                        编辑
                      </button>
                    </div>
                  </div>
                  {activeCard.humanNotesHtml && (
                    <div
                      className="wk-prose"
                      onClick={handleProseClick}
                      dangerouslySetInnerHTML={{ __html: activeCard.humanNotesHtml }}
                    />
                  )}
                  {currentLocalNote && <p className="wk-lead" style={{ marginBottom: 0, whiteSpace: 'pre-wrap' }}>{currentLocalNote}</p>}
                </section>
              ) : (
                <button
                  type="button"
                  className="wk-human-box wk-human-box--compact"
                  onClick={() => {
                    setDraftNote('');
                    setEditingLocalNote(true);
                  }}
                >
                  <span className="wk-human-placeholder">记一句你自己的理解，或写下还没搞懂的地方…</span>
                  <span className="wk-small-btn">写笔记</span>
                </button>
              )}

              <div
                className="wk-prose"
                onClick={handleProseClick}
                dangerouslySetInnerHTML={{ __html: activeCard.bodyHtml }}
              />
            </article>
          </div>
        </section>

        {/* Right Split Sidebar: Constellation Mini Graph + Backlinks / Sources */}
        {rightVisible && (
          <aside className={`wk-right ${mobileRightOpen ? 'is-mobile-open' : ''}`} aria-label="关系图谱与反向链接">
            {showGraphPane && (
              <section className="wk-pane wk-pane--graph">
                <div className="wk-pane-head">
                  <span className="wk-pane-title">
                    关系图谱 <span className="wk-count">{dataset.cards.length}</span>
                  </span>
                  <button
                    type="button"
                    className="wk-icon-btn"
                    title="全屏展开关系图谱"
                    aria-label="全屏展开关系图谱"
                    onClick={() => setFullGraphOpen(true)}
                  >
                    <Maximize2 size={13} aria-hidden="true" />
                  </button>
                </div>

                <div className="wk-graph-box">
                  <svg
                    className="wk-graph-svg"
                    viewBox="0 0 280 236"
                    preserveAspectRatio="xMidYMid meet"
                    aria-label="关系图谱缩略图"
                  >
                    <g>
                      {dataset.edges.map((e, idx) => {
                        const a = miniPosById.get(e.source);
                        const b = miniPosById.get(e.target);
                        if (!a || !b) return null;
                        const isAct = e.source === activeCard.id || e.target === activeCard.id;
                        return (
                          <line
                            key={`${e.source}-${e.target}-${idx}`}
                            className={`wk-graph-edge ${isAct ? 'is-active' : ''}`}
                            x1={a.x}
                            y1={a.y}
                            x2={b.x}
                            y2={b.y}
                          />
                        );
                      })}
                    </g>
                    <g>
                      {miniGraphNodes.map((n) => {
                        const isFocus = n.id === activeCard.id;
                        const isNeighbor = activeNeighborIds.has(n.id);
                        const dimmed = !isFocus && !isNeighbor;
                        const baseR = Math.min(2.6 + Math.sqrt(Math.max(1, n.degree) * 0.7), 5.6);
                        const r = isFocus ? 7 : isNeighbor ? Math.max(baseR, 4.3) : baseR;
                        const fill = isFocus
                          ? 'var(--wk-graph-active)'
                          : n.degree >= 6 && !dimmed
                            ? 'var(--wk-graph-hub)'
                            : getWikiDomainMeta(n.domain).color;
                        return (
                          <g
                            key={n.id}
                            className={`wk-graph-node ${dimmed ? 'is-dim' : ''}`}
                            role="button"
                            tabIndex={0}
                            aria-label={`打开 ${n.title}`}
                            onMouseEnter={() => setHoveredGraphTitle(n.title)}
                            onMouseLeave={() => setHoveredGraphTitle(null)}
                            onClick={() => openCard(n.id, true)}
                            onKeyDown={(ev) => {
                              if (ev.key === 'Enter' || ev.key === ' ') {
                                ev.preventDefault();
                                openCard(n.id, true);
                              }
                            }}
                          >
                            {isFocus && (
                              <circle cx={n.x} cy={n.y} r={r + 4} fill="var(--wk-graph-active)" fillOpacity="0.22" />
                            )}
                            <circle cx={n.x} cy={n.y} r={r} fill={fill} />
                          </g>
                        );
                      })}
                    </g>
                  </svg>
                  <div className="wk-graph-caption">
                    {hoveredGraphTitle ?? `${activeCard.title} · ${activeNeighborIds.size} 条关联`}
                  </div>
                </div>
              </section>
            )}

            {showLinksPane && (
              <section className="wk-pane wk-pane--links">
                <div className="wk-subtabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={rightTab === 'links'}
                    className={`wk-subtab ${rightTab === 'links' ? 'is-active' : ''}`}
                    onClick={() => setRightTab('links')}
                  >
                    反向链接 <span className="wk-count">{relatedCards.length}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={rightTab === 'sources'}
                    className={`wk-subtab ${rightTab === 'sources' ? 'is-active' : ''}`}
                    onClick={() => setRightTab('sources')}
                  >
                    参考资料 <span className="wk-count">{activeCard.provenance.length}</span>
                  </button>
                </div>

                {rightTab === 'links' ? (
                  <div className="wk-right-scroll">
                    {relatedCards.length === 0 ? (
                      <div className="wk-empty">暂无关联笔记</div>
                    ) : (
                      relatedCards.map((rel) => (
                        <button
                          key={rel.id}
                          type="button"
                          className="wk-link-card"
                          onClick={() => openCard(rel.id, true)}
                        >
                          <div className="wk-link-card-head">
                            <span className="wk-link-card-title">
                              {WIKI_TYPE_META[rel.type].icon} {rel.title}
                            </span>
                            <span className="wk-link-badge">{WIKI_TYPE_META[rel.type].shortLabel}</span>
                          </div>
                          {rel.description && <div className="wk-link-snippet">{rel.description}</div>}
                          <span className="wk-link-cta">打开这篇笔记</span>
                        </button>
                      ))
                    )}
                  </div>
                ) : (
                  <div className="wk-right-scroll">
                    {activeCard.provenance.length === 0 ? (
                      <div className="wk-empty">暂无参考资料</div>
                    ) : (
                      activeCard.provenance.map((prov) =>
                        prov.href ? (
                          <Link key={prov.sourceId} href={prov.href} className="wk-link-card">
                            <div className="wk-link-card-head">
                              <span className="wk-link-card-title">📰 {prov.title}</span>
                              {prov.date && <span className="wk-link-badge">{prov.date}</span>}
                            </div>
                            <span className="wk-link-cta">阅读站内原文 ↗</span>
                          </Link>
                        ) : (
                          <div key={prov.sourceId} className="wk-link-card" style={{ cursor: 'default' }}>
                            <div className="wk-link-card-head">
                              <span className="wk-link-card-title">📌 {prov.title}</span>
                              {prov.date && <span className="wk-link-badge">{prov.date}</span>}
                            </div>
                            <div className="wk-link-snippet">来自本机脱敏同步记录</div>
                          </div>
                        ),
                      )
                    )}
                  </div>
                )}
              </section>
            )}
          </aside>
        )}

        {/* Far-Right Edge Dock */}
        <nav className="wk-dock wk-dock--right" aria-label="右侧栏切换">
          <button
            type="button"
            className={`wk-dock-btn ${showGraphPane ? 'is-active' : ''}`}
            title="关系图谱面板"
            aria-label="切换关系图谱面板"
            onClick={() => setShowGraphPane((v) => !v)}
          >
            <Network size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`wk-dock-btn ${showLinksPane ? 'is-active' : ''}`}
            title="反向链接与参考资料面板"
            aria-label="切换反向链接面板"
            onClick={() => setShowLinksPane((v) => !v)}
          >
            <Link2 size={15} aria-hidden="true" />
          </button>
        </nav>
      </div>

      {/* Slim Bottom Status Bar with Attribution & Live Metrics */}
      <footer className="wk-statusbar">
        <div className="wk-status-left">
          <span>
            UI 灵感源自{' '}
            <a href={dataset.inspiration.url} target="_blank" rel="noopener noreferrer">
              {dataset.inspiration.name}
            </a>
          </span>
          {dataset.syncedAt && (
            <>
              <span aria-hidden="true">·</span>
              <span>本机脱敏同步 {dataset.syncedAt}</span>
            </>
          )}
        </div>
        <div className="wk-status-right">
          <span>字数 {activeCard.charCount}</span>
          <span>关联 {relatedCards.length}</span>
          <span>来源 {activeCard.provenance.length}</span>
          <span>小节 {activeCard.headings.length}</span>
        </div>
      </footer>

      {/* Full-Screen Constellation Modal */}
      {fullGraphOpen && (
        <div
          className="wk-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="全屏知识关系图谱"
          onClick={(ev) => {
            if (ev.target === ev.currentTarget) setFullGraphOpen(false);
          }}
        >
          <div className="wk-modal">
            <div className="wk-modal-head">
              <h2>知识关系星图 · {dataset.cards.length} 篇笔记 · {dataset.edges.length} 条关联</h2>
              <button
                type="button"
                className="wk-icon-btn"
                aria-label="关闭星图"
                onClick={() => setFullGraphOpen(false)}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="wk-modal-canvas">
              <svg viewBox="0 0 960 490" preserveAspectRatio="xMidYMid meet">
                <g>
                  {dataset.edges.map((e, idx) => {
                    const a = fullPosById.get(e.source);
                    const b = fullPosById.get(e.target);
                    if (!a || !b) return null;
                    const isAct = e.source === activeCard.id || e.target === activeCard.id;
                    return (
                      <line
                        key={`f-${e.source}-${e.target}-${idx}`}
                        className={`wk-graph-edge ${isAct ? 'is-active' : ''}`}
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                      />
                    );
                  })}
                </g>
                <g>
                  {fullGraphNodes.map((n) => {
                    const isFocus = n.id === activeCard.id;
                    const r = isFocus ? 9 : Math.min(5 + Math.sqrt(Math.max(1, n.degree)), 8);
                    const fill = isFocus ? 'var(--wk-graph-active)' : getWikiDomainMeta(n.domain).color;
                    const shortTitle = n.title.length > 11 ? `${n.title.slice(0, 11)}…` : n.title;
                    return (
                      <g
                        key={`fn-${n.id}`}
                        className="wk-graph-node"
                        role="button"
                        tabIndex={0}
                        aria-label={`打开 ${n.title}`}
                        onClick={() => openCard(n.id, true)}
                        onKeyDown={(ev) => {
                          if (ev.key === 'Enter' || ev.key === ' ') {
                            ev.preventDefault();
                            openCard(n.id, true);
                          }
                        }}
                      >
                        <circle cx={n.x} cy={n.y} r={r} fill={fill} />
                        <text className="wk-modal-node-label" x={n.x} y={n.y + r + 13} textAnchor="middle">
                          {shortTitle}
                        </text>
                      </g>
                    );
                  })}
                </g>
              </svg>
            </div>
            <div className="wk-modal-legend">
              {WIKI_DOMAIN_ORDER.map((domId) => {
                const m = getWikiDomainMeta(domId);
                return (
                  <span key={domId} className="wk-legend-item">
                    <span className="wk-legend-dot" style={{ background: m.color }} />
                    {m.label}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="wk-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
