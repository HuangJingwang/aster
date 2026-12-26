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

const NODE_W = 224;
const NODE_H = 112;

const STATE_LABELS: Record<NodeRuntimeState, string> = {
  idle: '待命',
  active: '运行中',
  buffering: '缓冲保序',
  retrying: '幂等重试',
  interrupted: '打断拦截',
  recovered: '已恢复',
};

function computeEdgePath(fromId: LabNodeId, toId: LabNodeId): { d: string; lx: number; ly: number } {
  const from = LAB_NODES.find((n) => n.id === fromId)!;
  const to = LAB_NODES.find((n) => n.id === toId)!;

  const fromCx = from.x + NODE_W / 2;
  const fromCy = from.y + NODE_H / 2;
  const toCx = to.x + NODE_W / 2;
  const toCy = to.y + NODE_H / 2;

  // Vertical connection inside the same column (e.g., fg <-> bg)
  if (Math.abs(fromCx - toCx) < 20) {
    const isDown = toCy > fromCy;
    const xOffset = isDown ? -46 : 46;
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
    const y1 = fromCy + 24;
    const x2 = to.x + NODE_W;
    const y2 = toCy + 24;
    const midX = (x1 + x2) / 2;
    return {
      d: `M ${x1} ${y1} C ${midX} ${y1 + 24}, ${midX} ${y2 + 24}, ${x2} ${y2}`,
      lx: midX,
      ly: (y1 + y2) / 2 + 22,
    };
  }

  // Left-to-right forward edge
  const x1 = from.x + NODE_W;
  const y1 = fromCy + (toCy > fromCy ? 18 : toCy < fromCy ? -18 : -10);
  const x2 = to.x;
  const y2 = toCy + (toCy > fromCy ? -18 : toCy < fromCy ? 18 : -10);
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
      <svg
        className="vl-topology-svg"
        viewBox="0 0 988 424"
        role="img"
        aria-label="Mina Voice Agent 六节点实时架构拓扑图，点击任意节点查看设计原理与对应文章"
      >
        <defs>
          <marker id="vl-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" className="vl-arrow-fill" />
          </marker>
          <marker id="vl-arrow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" className="vl-arrow-fill-active" />
          </marker>
        </defs>

        {/* Architectural column backdrops */}
        <g className="vl-zones" aria-hidden="true">
          <rect x="20" y="18" width="260" height="388" rx="14" className="vl-zone-rect" />
          <text x="38" y="40" className="vl-zone-title">01 · 多路实时输入流</text>

          <rect x="364" y="18" width="260" height="388" rx="14" className="vl-zone-rect" />
          <text x="382" y="40" className="vl-zone-title">02 · 前后台解耦核心</text>

          <rect x="708" y="18" width="260" height="388" rx="14" className="vl-zone-rect" />
          <text x="726" y="40" className="vl-zone-title">03 · 幂等写入与可控输出</text>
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
              {isActive && (
                <path d={geom.d} fill="none" className="vl-edge-pulse" />
              )}
            </g>
          ))}
        </g>

        {/* 6 Architecture Nodes */}
        <g className="vl-nodes">
          {LAB_NODES.map((node) => {
            const state = nodeStates[node.id];
            const isSelected = selectedNodeId === node.id;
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
                {/* Top state bar */}
                <rect x="14" y="0" width="44" height="3" rx="1.5" className="vl-node-accent-bar" />
                {/* Status dot + pill */}
                <circle cx="22" cy="24" r="5" className="vl-status-dot" />
                <text x="34" y="28" className="vl-node-state-text">
                  {STATE_LABELS[state]}
                </text>
                <text x={NODE_W - 14} y="28" textAnchor="end" className="vl-node-code">
                  {node.shortLabel}
                </text>
                {/* Title & subtitle */}
                <text x="16" y="58" className="vl-node-title">
                  {node.title.replace(/（.*）/, '')}
                </text>
                <text x="16" y="80" className="vl-node-sub">
                  {node.subtitle.length > 26 ? `${node.subtitle.slice(0, 26)}…` : node.subtitle}
                </text>
                <text x="16" y="100" className="vl-node-hint">
                  {isSelected ? '● 正在检视原理' : '点击检视原理 →'}
                </text>
              </g>
            );
          })}
        </g>

        {/* Crisp edge label pills rendered above edges with generous gutter clearance */}
        <g className="vl-edge-labels" aria-hidden="true">
          {edgeGeoms.map(({ edge, geom, isActive }) => {
            const pillW = Math.max(58, edge.label.length * 8 + 16);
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
