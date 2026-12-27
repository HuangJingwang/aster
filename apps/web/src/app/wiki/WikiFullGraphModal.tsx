'use client';

import { X } from 'lucide-react';
import {
  getWikiDomainMeta,
  WIKI_DOMAIN_ORDER,
  type ConstellationNodePos,
  type WikiGraphEdge,
} from '@/lib/wiki-types';

export function WikiFullGraphModal({
  totalCardsCount,
  edges,
  fullGraphNodes,
  fullPosById,
  activeCardId,
  onClose,
  onOpenCard,
}: {
  totalCardsCount: number;
  edges: WikiGraphEdge[];
  fullGraphNodes: ConstellationNodePos[];
  fullPosById: Map<string, ConstellationNodePos>;
  activeCardId: string;
  onClose: () => void;
  onOpenCard: (cardId: string) => void;
}) {
  return (
    <div
      className="wk-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="全屏知识关系图谱"
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) onClose();
      }}
    >
      <div className="wk-modal">
        <div className="wk-modal-head">
          <h2>知识关系星图 · {totalCardsCount} 篇笔记 · {edges.length} 条关联</h2>
          <button
            type="button"
            className="wk-icon-btn"
            aria-label="关闭星图"
            onClick={onClose}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="wk-modal-canvas">
          <svg viewBox="0 0 960 490" preserveAspectRatio="xMidYMid meet">
            <g>
              {edges.map((e, idx) => {
                const a = fullPosById.get(e.source);
                const b = fullPosById.get(e.target);
                if (!a || !b) return null;
                const isAct = e.source === activeCardId || e.target === activeCardId;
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
                const isFocus = n.id === activeCardId;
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
                    onClick={() => onOpenCard(n.id)}
                    onKeyDown={(ev) => {
                      if (ev.key === 'Enter' || ev.key === ' ') {
                        ev.preventDefault();
                        onOpenCard(n.id);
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
  );
}
