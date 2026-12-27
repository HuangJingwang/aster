'use client';

import { ChevronDown } from 'lucide-react';
import {
  WIKI_TYPE_META,
  type RenderedWikiCard,
  type WikiCardType,
  type WikiDomainMeta,
} from '@/lib/wiki-types';

export interface WikiDomainGroup {
  meta: WikiDomainMeta;
  cards: RenderedWikiCard[];
}

const TYPE_FILTER_OPTIONS = [
  ['', '全部'],
  ['concept', '知识点'],
  ['pattern', '踩坑'],
  ['decision', '选型'],
] as const;

export function WikiSidebar({
  mobileLeftOpen,
  showDocsPane,
  showOutlinePane,
  filteredCount,
  searchQuery,
  typeFilter,
  groupedDomains,
  collapsedDomains,
  localNotesByCard,
  activeCard,
  onSearchChange,
  onTypeFilterChange,
  onToggleDomain,
  onOpenCard,
  onScrollToHeading,
}: {
  mobileLeftOpen: boolean;
  showDocsPane: boolean;
  showOutlinePane: boolean;
  filteredCount: number;
  searchQuery: string;
  typeFilter: WikiCardType | '';
  groupedDomains: WikiDomainGroup[];
  collapsedDomains: Record<string, boolean>;
  localNotesByCard: Record<string, string>;
  activeCard: RenderedWikiCard;
  onSearchChange: (value: string) => void;
  onTypeFilterChange: (value: WikiCardType | '') => void;
  onToggleDomain: (domainId: string) => void;
  onOpenCard: (cardId: string) => void;
  onScrollToHeading: (slug: string, text: string) => void;
}) {
  return (
    <aside className={`wk-left ${mobileLeftOpen ? 'is-mobile-open' : ''}`} aria-label="文档树与大纲">
      {showDocsPane && (
        <section className="wk-pane wk-pane--docs">
          <div className="wk-pane-head">
            <span className="wk-pane-title">文档</span>
            <span className="wk-count">{filteredCount}</span>
          </div>

          <div className="wk-search-wrap">
            <input
              type="search"
              className="wk-search-input"
              value={searchQuery}
              onChange={(ev) => onSearchChange(ev.target.value)}
              placeholder="筛选知识点或关键词…"
              aria-label="筛选知识库笔记"
            />
          </div>

          <div className="wk-filter-row" role="group" aria-label="按类型筛选">
            {TYPE_FILTER_OPTIONS.map(([val, label]) => (
              <button
                key={val || 'all'}
                type="button"
                className={`wk-pill ${typeFilter === val ? 'is-active' : ''}`}
                onClick={() => onTypeFilterChange(val)}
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
                      onClick={() => onToggleDomain(meta.id)}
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
                              onClick={() => onOpenCard(card.id)}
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
                    onClick={() => onScrollToHeading(h.slug, h.text)}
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
  );
}
