'use client';

import {
  ChevronLeft,
  ChevronRight,
  Copy,
  FolderTree,
  Image as ImageIcon,
  Link2,
  ListTree,
  Network,
  Sparkles,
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
  type RenderedWikiCard,
  type RenderedWikiDataset,
  type WikiCardType,
} from '@/lib/wiki-types';
import { DomainCoverArt } from './WikiCoverArt';
import { WikiFullGraphModal } from './WikiFullGraphModal';
import { WikiInspector } from './WikiInspector';
import { WikiSidebar } from './WikiSidebar';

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
  const [navHistory, setNavHistory] = useState<{ entries: string[]; index: number }>(() => ({
    entries: initialCard ? [initialCard.id] : [],
    index: 0,
  }));

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<WikiCardType | ''>('');
  const [collapsedDomains, setCollapsedDomains] = useState<Record<string, boolean>>({});
  const [showCover, setShowCover] = useState(true);
  const [activeHeadingText, setActiveHeadingText] = useState<string>('');
  const [rightTab, setRightTab] = useState<'links' | 'sources'>('links');
  const [hoveredGraphTitle, setHoveredGraphTitle] = useState<string | null>(null);
  const [fullGraphOpen, setFullGraphOpen] = useState(false);

  const [showDocsPane, setShowDocsPane] = useState(true);
  const [showOutlinePane, setShowOutlinePane] = useState(true);
  const [showGraphPane, setShowGraphPane] = useState(true);
  const [showLinksPane, setShowLinksPane] = useState(true);
  const [mobileLeftOpen, setMobileLeftOpen] = useState(false);
  const [mobileRightOpen, setMobileRightOpen] = useState(false);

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

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
  }, []);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const docParam = params.get('doc');
      if (docParam) {
        const found = pickInitialCard(dataset.cards, docParam);
        if (found) {
          setActiveId(found.id);
          setOpenTabIds((prev) => (prev.includes(found.id) ? prev : [found.id, ...prev.slice(0, 6)]));
          setNavHistory({ entries: [found.id], index: 0 });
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
        setNavHistory((prev) => {
          const sliced = prev.entries.slice(0, prev.index + 1);
          if (sliced[sliced.length - 1] === cardId) return prev;
          const nextEntries = [...sliced, cardId];
          return { entries: nextEntries, index: nextEntries.length - 1 };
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
    [cardsById],
  );

  const openCardWithHistory = useCallback((cardId: string) => openCard(cardId, true), [openCard]);

  const closeTab = useCallback(
    (cardId: string) => {
      if (openTabIds.length <= 1) return;
      const idx = openTabIds.indexOf(cardId);
      if (idx === -1) return;
      const next = openTabIds.filter((id) => id !== cardId);
      setOpenTabIds(next);
      if (cardId === activeId) {
        const fallbackId = next[Math.max(0, idx - 1)] ?? next[0];
        if (fallbackId) openCard(fallbackId, true);
      }
    },
    [activeId, openCard, openTabIds],
  );

  const navigateHistory = useCallback(
    (delta: number) => {
      const nextIdx = navHistory.index + delta;
      if (nextIdx < 0 || nextIdx >= navHistory.entries.length) return;
      const targetId = navHistory.entries[nextIdx];
      if (!targetId) return;
      setNavHistory((prev) => ({ ...prev, index: nextIdx }));
      openCard(targetId, false);
    },
    [navHistory, openCard],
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
              disabled={navHistory.index <= 0}
              title="后退"
              aria-label="后退"
            >
              <ChevronLeft size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="wk-icon-btn"
              onClick={() => navigateHistory(1)}
              disabled={navHistory.index >= navHistory.entries.length - 1}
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

        {leftVisible && (
          <WikiSidebar
            mobileLeftOpen={mobileLeftOpen}
            showDocsPane={showDocsPane}
            showOutlinePane={showOutlinePane}
            filteredCount={filteredCards.length}
            searchQuery={searchQuery}
            typeFilter={typeFilter}
            groupedDomains={groupedDomains}
            collapsedDomains={collapsedDomains}
            localNotesByCard={localNotesByCard}
            activeCard={activeCard}
            onSearchChange={setSearchQuery}
            onTypeFilterChange={setTypeFilter}
            onToggleDomain={(domainId) =>
              setCollapsedDomains((prev) => ({ ...prev, [domainId]: !prev[domainId] }))
            }
            onOpenCard={openCardWithHistory}
            onScrollToHeading={handleScrollToHeading}
          />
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

        {rightVisible && (
          <WikiInspector
            mobileRightOpen={mobileRightOpen}
            showGraphPane={showGraphPane}
            showLinksPane={showLinksPane}
            totalCardsCount={dataset.cards.length}
            edges={dataset.edges}
            miniGraphNodes={miniGraphNodes}
            miniPosById={miniPosById}
            activeCard={activeCard}
            activeNeighborIds={activeNeighborIds}
            hoveredGraphTitle={hoveredGraphTitle}
            rightTab={rightTab}
            relatedCards={relatedCards}
            onOpenFullGraph={() => setFullGraphOpen(true)}
            onHoverGraphTitle={setHoveredGraphTitle}
            onSelectRightTab={setRightTab}
            onOpenCard={openCardWithHistory}
          />
        )}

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

      {fullGraphOpen && (
        <WikiFullGraphModal
          totalCardsCount={dataset.cards.length}
          edges={dataset.edges}
          fullGraphNodes={fullGraphNodes}
          fullPosById={fullPosById}
          activeCardId={activeCard.id}
          onClose={() => setFullGraphOpen(false)}
          onOpenCard={openCardWithHistory}
        />
      )}

      {toast && (
        <div className="wk-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
