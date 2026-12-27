'use client';

import {
  LAB_EDGES,
  LAB_NODES,
  type LabNodeId,
  type NodeRuntimeState,
} from '@/lib/voice-agent-sim';

interface VoiceLabTopologySvgProps {
  nodeStates: Record<LabNodeId, NodeRuntimeState>;
  activeEdgeIds: string[];
  selectedNodeId: LabNodeId;
  onSelectNode: (id: LabNodeId) => void;
}

const VIEW_W = 1120;
const VIEW_H = 464;
const NODE_W = 264;
const NODE_H = 128;

const STATE_LABELS: Record<NodeRuntimeState, string> = {
  idle: '待命',
  active: '运行中',
  buffering: '缓冲保序',
  retrying: '幂等重试',
  interrupted: '打断拦截',
  recovered: '已恢复',
};

export function splitSubtitleLines(subtitle: string): [string, string] {
  const parts = subtitle.split(' · ').map((part) => part.trim()).filter(Boolean);
  if (parts.length <= 1) return [subtitle, ''];
  if (parts.length === 2) return [parts[0]!, parts[1]!];
  const mid = Math.ceil(parts.length / 2);
  return [parts.slice(0, mid).join(' · '), parts.slice(mid).join(' · ')];
}

export function estimateEdgePillWidth(label: string): number {
  let width = 20;
  for (const ch of label) {
    width += /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? 10.8 : 6.4;
  }
  return Math.max(64, Math.ceil(width));
}

function computeEdgePath(fromId: LabNodeId, toId: LabNodeId): { d: string; lx: number; ly: number } {
  const from = LAB_NODES.find((n) => n.id === fromId)!;
  const to = LAB_NODES.find((n) => n.id === toId)!;

  const fromCx = from.x + NODE_W / 2;
  const fromCy = from.y + NODE_H / 2;
  const toCx = to.x + NODE_W / 2;
  const toCy = to.y + NODE_H / 2;

  // Vertical connection inside the same column (e.g., fg <-> bg paired, tool -> out single)
  if (Math.abs(fromCx - toCx) < 20) {
    const isDown = toCy > fromCy;
    const hasReverse = LAB_EDGES.some((e) => e.from === toId && e.to === fromId);
    const xOffset = hasReverse ? (isDown ? -56 : 56) : 0;
    const x = fromCx + xOffset;
    const y1 = isDown ? from.y + NODE_H : from.y;
    const y2 = isDown ? to.y : to.y + NODE_H;
    return {
      d: `M ${x} ${y1} L ${x} ${y2}`,
      lx: x,
      ly: (y1 + y2) / 2,
    };
  }

  // Right-to-left return edge (tool -> bg)
  if (toCx < fromCx) {
    const x1 = from.x;
    const y1 = fromCy + 28;
    const x2 = to.x + NODE_W;
    const y2 = toCy + 28;
    const midX = (x1 + x2) / 2;
    return {
      d: `M ${x1} ${y1} C ${midX} ${y1 + 26}, ${midX} ${y2 + 26}, ${x2} ${y2}`,
      lx: midX,
      ly: (y1 + y2) / 2 + 24,
    };
  }

  // Left-to-right forward edge
  const x1 = from.x + NODE_W;
  const y1 = fromCy + (toCy > fromCy ? 20 : toCy < fromCy ? -20 : -12);
  const x2 = to.x;
  const y2 = toCy + (toCy > fromCy ? -20 : toCy < fromCy ? 20 : -12);
  const midX = (x1 + x2) / 2;

  return {
    d: `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`,
    lx: midX,
    ly: (y1 + y2) / 2,
  };
}

export function VoiceLabTopologySvg({
  nodeStates,
  activeEdgeIds,
  selectedNodeId,
  onSelectNode,
}: VoiceLabTopologySvgProps) {
  const edgeGeoms = LAB_EDGES.map((edge) => ({
    edge,
    geom: computeEdgePath(edge.from, edge.to),
    isActive: activeEdgeIds.includes(edge.id),
  }));

  return (
    <div className="vl-topology-wrap">
      <p className="vl-mobile-scroll-hint">提示：小屏可左右滑动查看完整六节点架构拓扑</p>
      <div className="vl-topology-scroll">
        <svg
          className="vl-topology-svg"
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          role="group"
          aria-label="Mina Voice Agent 六节点实时架构拓扑图，点击任意节点查看设计原理与对应文章"
        >
          <defs>
            <marker
              id="vl-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" className="vl-arrow-fill" />
            </marker>
            <marker
              id="vl-arrow-active"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" className="vl-arrow-fill-active" />
            </marker>
          </defs>

          {/* Architectural column backdrops */}
          <g className="vl-zones" aria-hidden="true">
            <rect x="16" y="14" width="300" height="436" rx="14" className="vl-zone-rect" />
            <text x="32" y="38" className="vl-zone-title">01 · 多路实时输入流</text>

            <rect x="410" y="14" width="300" height="436" rx="14" className="vl-zone-rect" />
            <text x="426" y="38" className="vl-zone-title">02 · 前后台解耦核心</text>

            <rect x="804" y="14" width="300" height="436" rx="14" className="vl-zone-rect" />
            <text x="820" y="38" className="vl-zone-title">03 · 幂等写入与可控输出</text>
          </g>

          {/* Directed edges with animated pulse */}
          <g className="vl-edges">
            {edgeGeoms.map(({ edge, geom, isActive }) => (
              <g key={edge.id} className={`vl-edge${isActive ? ' is-active' : ''}`}>
                <path
                  d={geom.d}
                  fill="none"
                  className="vl-edge-path"
                  markerEnd={isActive ? 'url(#vl-arrow-active)' : 'url(#vl-arrow)'}
                />
                {isActive && <path d={geom.d} fill="none" className="vl-edge-pulse" />}
              </g>
            ))}
          </g>

          {/* 6 Architecture Nodes — crisp 2-line subtitles with 0 truncation */}
          <g className="vl-nodes">
            {LAB_NODES.map((node) => {
              const state = nodeStates[node.id];
              const isSelected = selectedNodeId === node.id;
              const [subLine1, subLine2] = splitSubtitleLines(node.subtitle);

              return (
                <g
                  key={node.id}
                  className={`vl-node vl-node--${state}${isSelected ? ' is-selected' : ''}`}
                  transform={`translate(${node.x}, ${node.y})`}
                  tabIndex={0}
                  role="button"
                  aria-pressed={isSelected}
                  aria-label={`${node.title}，当前状态：${STATE_LABELS[state]}。点击查看架构原理`}
                  onClick={() => onSelectNode(node.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onSelectNode(node.id);
                    }
                  }}
                >
                  <rect x="0" y="0" width={NODE_W} height={NODE_H} rx="12" className="vl-node-box" />
                  <rect x="14" y="12" width="76" height="22" rx="11" className="vl-node-state-pill" />
                  <circle cx="25" cy="23" r="3.5" className="vl-status-dot" />
                  <text x="34" y="26.5" className="vl-node-state-text">
                    {STATE_LABELS[state]}
                  </text>
                  <text x={NODE_W - 14} y="27" textAnchor="end" className="vl-node-code">
                    {node.shortLabel}
                  </text>
                  <text x="16" y="59" className="vl-node-title">
                    {node.title.replace(/（.*）/, '')}
                  </text>
                  <text x="16" y="80" className="vl-node-sub">
                    {subLine1}
                  </text>
                  {subLine2 && (
                    <text x="16" y="97" className="vl-node-sub">
                      {subLine2}
                    </text>
                  )}
                  {isSelected && (
                    <text x="16" y="116" className="vl-node-hint">
                      ● 当前检视
                    </text>
                  )}
                </g>
              );
            })}
          </g>

          {/* Edge label pills sized accurately for CJK + ASCII */}
          <g className="vl-edge-labels" aria-hidden="true">
            {edgeGeoms.map(({ edge, geom, isActive }) => {
              const pillW = estimateEdgePillWidth(edge.label);
              return (
                <g key={`lbl-${edge.id}`} className={`vl-edge-pill${isActive ? ' is-active' : ''}`}>
                  <rect
                    x={geom.lx - pillW / 2}
                    y={geom.ly - 10}
                    width={pillW}
                    height={20}
                    rx={10}
                    className="vl-edge-pill-bg"
                  />
                  <text x={geom.lx} y={geom.ly + 3.5} textAnchor="middle" className="vl-edge-label">
                    {edge.label}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      <div className="vl-state-legend" aria-label="节点状态图例">
        {(Object.keys(STATE_LABELS) as NodeRuntimeState[]).map((st) => (
          <span key={st} className={`vl-legend-chip vl-legend-chip--${st}`}>
            <i />
            {STATE_LABELS[st]}
          </span>
        ))}
      </div>
    </div>
  );
}
