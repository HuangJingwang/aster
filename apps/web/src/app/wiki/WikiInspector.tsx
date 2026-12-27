'use client';

import Link from 'next/link';
import { Maximize2 } from 'lucide-react';
import {
  getWikiDomainMeta,
  WIKI_TYPE_META,
  type ConstellationNodePos,
  type RenderedWikiCard,
  type WikiGraphEdge,
} from '@/lib/wiki-types';

export function WikiInspector({
  mobileRightOpen,
  showGraphPane,
  showLinksPane,
  totalCardsCount,
  edges,
  miniGraphNodes,
  miniPosById,
  activeCard,
  activeNeighborIds,
  hoveredGraphTitle,
  rightTab,
  relatedCards,
  onOpenFullGraph,
  onHoverGraphTitle,
  onSelectRightTab,
  onOpenCard,
}: {
  mobileRightOpen: boolean;
  showGraphPane: boolean;
  showLinksPane: boolean;
  totalCardsCount: number;
  edges: WikiGraphEdge[];
  miniGraphNodes: ConstellationNodePos[];
  miniPosById: Map<string, ConstellationNodePos>;
  activeCard: RenderedWikiCard;
  activeNeighborIds: Set<string>;
  hoveredGraphTitle: string | null;
  rightTab: 'links' | 'sources';
  relatedCards: RenderedWikiCard[];
  onOpenFullGraph: () => void;
  onHoverGraphTitle: (title: string | null) => void;
  onSelectRightTab: (tab: 'links' | 'sources') => void;
  onOpenCard: (cardId: string) => void;
}) {
  return (
    <aside className={`wk-right ${mobileRightOpen ? 'is-mobile-open' : ''}`} aria-label="关系图谱与反向链接">
      {showGraphPane && (
        <section className="wk-pane wk-pane--graph">
          <div className="wk-pane-head">
            <span className="wk-pane-title">
              关系图谱 <span className="wk-count">{totalCardsCount}</span>
            </span>
            <button
              type="button"
              className="wk-icon-btn"
              title="全屏展开关系图谱"
              aria-label="全屏展开关系图谱"
              onClick={onOpenFullGraph}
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
                {edges.map((e, idx) => {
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
                      onMouseEnter={() => onHoverGraphTitle(n.title)}
                      onMouseLeave={() => onHoverGraphTitle(null)}
                      onClick={() => onOpenCard(n.id)}
                      onKeyDown={(ev) => {
                        if (ev.key === 'Enter' || ev.key === ' ') {
                          ev.preventDefault();
                          onOpenCard(n.id);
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
              onClick={() => onSelectRightTab('links')}
            >
              反向链接 <span className="wk-count">{relatedCards.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={rightTab === 'sources'}
              className={`wk-subtab ${rightTab === 'sources' ? 'is-active' : ''}`}
              onClick={() => onSelectRightTab('sources')}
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
                    onClick={() => onOpenCard(rel.id)}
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
  );
}
