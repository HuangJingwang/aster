'use client';

import { useMemo, useState } from 'react';
import { Check, Sparkles } from 'lucide-react';

import {
  PARETO_PRESETS,
  computeParetoFrontier,
  computeParetoLabelLayout,
  formatMetricValue,
  getOptimalRegionHint,
  type ParetoAxisKey,
  type ParetoPreset,
  type VoiceBenchmarkEntry,
} from '@/lib/voice-benchmark';

interface VoiceBenchmarkParetoChartProps {
  entries: VoiceBenchmarkEntry[];
  compareIds: string[];
  onToggleCompare: (id: string) => void;
}

const CHART_WIDTH = 840;
const CHART_HEIGHT = 348;
const PAD = { top: 30, right: 32, bottom: 48, left: 64 };

const SUPPLEMENTARY_METRICS: Array<{
  key: ParetoAxisKey;
  label: string;
  unit: '%' | 's' | '$/h' | 'Elo' | 'score';
}> = [
  { key: 'compositeIndex', label: 'AA 综合指数', unit: 'score' },
  { key: 'reasoningBba', label: 'BBA 推理', unit: '%' },
  { key: 'ttfaSec', label: '首音 TTFA', unit: 's' },
  { key: 'costUsdPerHour', label: '测试成本', unit: '$/h' },
  { key: 'arenaElo', label: 'Arena Elo', unit: 'Elo' },
  { key: 'agenticTask', label: '任务完成率', unit: '%' },
];

function formatAxisTick(value: number, unit: string): string {
  if (unit === '$/h') return `$${value.toFixed(value < 2 ? 1 : 0)}`;
  if (unit === 's') return `${value.toFixed(1)}s`;
  if (unit === '%') return `${Math.round(value)}%`;
  if (unit === 'Elo') return `${Math.round(value)}`;
  return `${Math.round(value)}`;
}

function formatPointMetric(value: number, unit: string): string {
  if (unit === '$/h') return formatMetricValue(value, '$/h');
  if (unit === 's') return formatMetricValue(value, 's');
  if (unit === '%') return formatMetricValue(value, '%');
  if (unit === 'Elo') return formatMetricValue(value, 'Elo');
  return formatMetricValue(value, 'score');
}

function shortenModelName(name: string): string {
  return name
    .replace(/\s*\(Default Cascaded System\)/gi, '')
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/Realtime\s+/i, '')
    .trim();
}

export function VoiceBenchmarkParetoChart({
  entries,
  compareIds,
  onToggleCompare,
}: VoiceBenchmarkParetoChartProps) {
  const [presetId, setPresetId] = useState<ParetoPreset['id']>('latency-vs-cost');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [logX, setLogX] = useState(true);

  const preset: ParetoPreset = useMemo(
    () => PARETO_PRESETS.find((item) => item.id === presetId) ?? PARETO_PRESETS[0]!,
    [presetId],
  );

  const pareto = useMemo(() => computeParetoFrontier(entries, preset), [entries, preset]);
  const canUseLogX = useMemo(() => pareto.points.length >= 2 && pareto.points.every((p) => p.x > 0), [pareto.points]);
  const activeLogX = logX && canUseLogX;

  const { xMin, xMax, yMin, yMax, plotW, plotH } = useMemo(() => {
    const plotWidth = CHART_WIDTH - PAD.left - PAD.right;
    const plotHeight = CHART_HEIGHT - PAD.top - PAD.bottom;

    if (pareto.points.length === 0) {
      return { xMin: 0, xMax: 1, yMin: 0, yMax: 1, plotW: plotWidth, plotH: plotHeight };
    }

    const xs = pareto.points.map((p) => p.x);
    const ys = pareto.points.map((p) => p.y);
    const rawXMin = Math.min(...xs);
    const rawXMax = Math.max(...xs);
    const rawYMin = Math.min(...ys);
    const rawYMax = Math.max(...ys);

    const xSpan = Math.max(rawXMax - rawXMin, 0.25);
    const ySpan = Math.max(rawYMax - rawYMin, 0.25);

    return {
      xMin: activeLogX ? Math.max(0.02, rawXMin * 0.82) : Math.max(0, rawXMin - xSpan * 0.08),
      xMax: activeLogX ? rawXMax * 1.15 : rawXMax + xSpan * 0.1,
      yMin: Math.max(0, rawYMin - ySpan * 0.1),
      yMax: rawYMax + ySpan * 0.1,
      plotW: plotWidth,
      plotH: plotHeight,
    };
  }, [pareto.points, activeLogX]);

  const toSvgX = (value: number) => {
    if (activeLogX) {
      const lo = Math.log10(Math.max(xMin, 0.01));
      const hi = Math.log10(Math.max(xMax, 0.02));
      const cur = Math.log10(Math.max(value, 0.01));
      return PAD.left + ((cur - lo) / Math.max(hi - lo, 1e-6)) * plotW;
    }
    return PAD.left + ((value - xMin) / Math.max(xMax - xMin, 1e-6)) * plotW;
  };
  const toSvgY = (value: number) => PAD.top + plotH - ((value - yMin) / Math.max(yMax - yMin, 1e-6)) * plotH;

  const xTicks = useMemo(() => {
    if (activeLogX) {
      const lo = Math.log10(Math.max(xMin, 0.01));
      const hi = Math.log10(Math.max(xMax, 0.02));
      return Array.from({ length: 5 }, (_, i) => Math.pow(10, lo + ((hi - lo) * i) / 4));
    }
    return Array.from({ length: 5 }, (_, i) => xMin + ((xMax - xMin) * i) / 4);
  }, [xMin, xMax, activeLogX]);
  const yTicks = useMemo(
    () => Array.from({ length: 5 }, (_, i) => yMin + ((yMax - yMin) * i) / 4),
    [yMin, yMax],
  );

  const frontierPath = useMemo(() => {
    if (pareto.frontier.length < 2) return '';
    return pareto.frontier
      .map((pt, index) => `${index === 0 ? 'M' : 'L'} ${toSvgX(pt.x).toFixed(1)} ${toSvgY(pt.y).toFixed(1)}`)
      .join(' ');
  }, [pareto.frontier, xMin, xMax, yMin, yMax, plotW, plotH]);

  const activePoint = useMemo(() => {
    const focusId = hoveredId ?? pinnedId;
    if (focusId) {
      return pareto.points.find((p) => p.entry.id === focusId) ?? null;
    }
    return pareto.frontier[0] ?? pareto.points[0] ?? null;
  }, [hoveredId, pinnedId, pareto]);

  const labelPlacements = useMemo(() => {
    const allPoints = pareto.points.map((pt) => {
      const isSelected = compareIds.includes(pt.entry.id);
      const isHovered = activePoint?.entry.id === pt.entry.id;
      return {
        id: pt.entry.id,
        label: shortenModelName(pt.entry.name),
        cx: toSvgX(pt.x),
        cy: toSvgY(pt.y),
        priority: isHovered ? 3 : isSelected ? 2 : pt.isPareto ? 1 : 0,
        showLabel: pt.isPareto || isSelected || isHovered,
      };
    });
    const frontierCoords = pareto.frontier.map((pt) => ({ cx: toSvgX(pt.x), cy: toSvgY(pt.y) }));
    return computeParetoLabelLayout(allPoints, frontierCoords, {
      left: PAD.left + 6,
      right: CHART_WIDTH - PAD.right - 6,
      top: PAD.top + 6,
      bottom: CHART_HEIGHT - PAD.bottom - 6,
    });
  }, [pareto, compareIds, activePoint, xMin, xMax, yMin, yMax, plotW, plotH]);

  const optimalCornerLabel = getOptimalRegionHint(preset);

  const extraInspectorMetrics = useMemo(() => {
    const usedKeys = new Set<ParetoAxisKey>([preset.xKey, preset.yKey]);
    return SUPPLEMENTARY_METRICS.filter((item) => !usedKeys.has(item.key)).slice(0, 2);
  }, [preset.xKey, preset.yKey]);

  return (
    <section className="vb-pareto-card" aria-labelledby="vb-pareto-title">
      <div className="vb-pareto-header">
        <div>
          <p className="vb-kicker v-kicker">
            <Sparkles size={14} aria-hidden="true" />
            性价比最优边界 · TRADE-OFF FRONTIER
          </p>
          <h2 id="vb-pareto-title">多目标权衡散点图</h2>
          <p className="vb-pareto-insight">{preset.insight}</p>
        </div>
        <div className="vb-axis-switcher" role="group" aria-label="切换对比坐标轴">
          {PARETO_PRESETS.map((item) => {
            const active = preset.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                className={active ? 'is-active' : undefined}
                onClick={() => {
                  setPresetId(item.id);
                  setHoveredId(null);
                  setPinnedId(null);
                }}
              >
                {item.label}
              </button>
            );
          })}
          {canUseLogX && (
            <button
              type="button"
              aria-pressed={activeLogX}
              className={`vb-scale-toggle${activeLogX ? ' is-active' : ''}`}
              title="切换对数 X 轴以展开低延迟密集区"
              onClick={() => setLogX((v) => !v)}
            >
              {activeLogX ? '对数 X 轴 ✓' : '展开密集区 (Log)'}
            </button>
          )}
        </div>
      </div>

      {pareto.points.length < 2 ? (
        <div className="vb-empty-panel">
          <p>当前筛选条件下同时具备「{preset.xLabel}」与「{preset.yLabel}」实测数据的模型不足 2 个。</p>
          <p>请放宽上方筛选条件或切换到其他坐标轴组合查看最优边界。</p>
        </div>
      ) : (
        <div className="vb-pareto-stage">
          <div className="vb-pareto-canvas-wrap">
            <p className="vb-mobile-scroll-hint">提示：小屏可左右滑动查看完整散点图并点击节点</p>
            <div className="vb-pareto-scroll">
              <svg
                className="vb-pareto-svg"
                viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
                role="group"
                aria-label={`${preset.label} 性价比对比散点图，共 ${pareto.points.length} 个有效模型，其中 ${pareto.frontier.length} 个位于最优边界`}
              >
                <defs>
                  <radialGradient
                    id="vb-optimal-glow"
                    cx={preset.xDirection === 'lower' ? '8%' : '92%'}
                    cy={preset.yDirection === 'lower' ? '92%' : '8%'}
                    r="56%"
                  >
                    <stop offset="0%" className="vb-optimal-glow-start" />
                    <stop offset="100%" className="vb-optimal-glow-end" />
                  </radialGradient>
                </defs>
                <rect
                  x={PAD.left}
                  y={PAD.top}
                  width={plotW}
                  height={plotH}
                  rx="8"
                  fill="url(#vb-optimal-glow)"
                />
                {yTicks.map((tick, idx) => {
                  const y = toSvgY(tick);
                  return (
                    <g key={`y-${idx}`}>
                      <line x1={PAD.left} y1={y} x2={CHART_WIDTH - PAD.right} y2={y} className="vb-grid-line" />
                      <text x={PAD.left - 10} y={y + 4} textAnchor="end" className="vb-axis-tick">
                        {formatAxisTick(tick, preset.yUnit)}
                      </text>
                    </g>
                  );
                })}

                {xTicks.map((tick, idx) => {
                  const x = toSvgX(tick);
                  return (
                    <g key={`x-${idx}`}>
                      <line x1={x} y1={PAD.top} x2={x} y2={CHART_HEIGHT - PAD.bottom} className="vb-grid-line" />
                      <text x={x} y={CHART_HEIGHT - PAD.bottom + 20} textAnchor="middle" className="vb-axis-tick">
                        {formatAxisTick(tick, preset.xUnit)}
                      </text>
                    </g>
                  );
                })}

                <text x={PAD.left + plotW / 2} y={CHART_HEIGHT - 12} textAnchor="middle" className="vb-axis-label">
                  {preset.xLabel}
                </text>
                <text
                  x={18}
                  y={PAD.top + plotH / 2}
                  textAnchor="middle"
                  transform={`rotate(-90 18 ${PAD.top + plotH / 2})`}
                  className="vb-axis-label"
                >
                  {preset.yLabel}
                </text>

                <text
                  x={preset.xDirection === 'lower' ? PAD.left : CHART_WIDTH - PAD.right}
                  y={18}
                  textAnchor={preset.xDirection === 'lower' ? 'start' : 'end'}
                  className="vb-optimal-hint"
                >
                  {optimalCornerLabel}
                </text>

                {frontierPath && (
                  <>
                    <path d={frontierPath} className="vb-pareto-line-glow" fill="none" />
                    <path d={frontierPath} className="vb-pareto-line" fill="none" />
                  </>
                )}

                {/* Points first, labels layered above so labels are never occluded by dots */}
                {pareto.points.map((pt) => {
                  const cx = toSvgX(pt.x);
                  const cy = toSvgY(pt.y);
                  const isSelected = compareIds.includes(pt.entry.id);
                  const isHovered = activePoint?.entry.id === pt.entry.id;
                  const radius = pt.isPareto ? 7 : 5;

                  return (
                    <g
                      key={pt.entry.id}
                      className={`vb-point${pt.isPareto ? ' is-pareto' : ''}${isSelected ? ' is-selected' : ''}${isHovered ? ' is-hovered' : ''}`}
                      tabIndex={0}
                      role="button"
                      aria-pressed={isSelected}
                      aria-label={`${pt.entry.name}，${preset.xLabel} ${formatPointMetric(pt.x, preset.xUnit)}，${preset.yLabel} ${formatPointMetric(pt.y, preset.yUnit)}${pt.isPareto ? '，位于最优边界' : ''}。点击检视详情或按回车加入对比`}
                      onMouseEnter={() => setHoveredId(pt.entry.id)}
                      onMouseLeave={() => setHoveredId((prev) => (prev === pt.entry.id ? null : prev))}
                      onFocus={() => setHoveredId(pt.entry.id)}
                      onBlur={() => setHoveredId((prev) => (prev === pt.entry.id ? null : prev))}
                      onClick={() => {
                        if (pinnedId === pt.entry.id) {
                          onToggleCompare(pt.entry.id);
                        } else {
                          setPinnedId(pt.entry.id);
                        }
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          onToggleCompare(pt.entry.id);
                        }
                      }}
                    >
                      <circle cx={cx} cy={cy} r={16} fill="transparent" />
                      {(pt.isPareto || isSelected || isHovered) && (
                        <circle cx={cx} cy={cy} r={radius + 5} className="vb-point-halo" />
                      )}
                      <circle
                        cx={cx}
                        cy={cy}
                        r={radius}
                        className={`vb-point-dot vb-point-dot--${pt.entry.deployment}`}
                      />
                    </g>
                  );
                })}

                <g className="vb-point-labels" aria-hidden="true" style={{ pointerEvents: 'none' }}>
                  {pareto.points.map((pt) => {
                    const placement = labelPlacements.get(pt.entry.id);
                    if (!placement) return null;
                    const cx = toSvgX(pt.x);
                    const cy = toSvgY(pt.y);
                    return (
                      <g key={`lbl-${pt.entry.id}`}>
                        {placement.needsLeader && (
                          <line
                            x1={cx}
                            y1={cy}
                            x2={placement.leaderX}
                            y2={placement.leaderY}
                            className="vb-leader-line"
                          />
                        )}
                        <text
                          x={placement.x}
                          y={placement.y + 4}
                          textAnchor={placement.anchor}
                          className="vb-point-label"
                        >
                          {placement.text}
                        </text>
                      </g>
                    );
                  })}
                </g>
              </svg>
            </div>

            <div className="vb-pareto-legend" aria-label="散点图图例">
              <span>
                <i className="vb-dot vb-dot--pareto" />
                最优折中模型
              </span>
              <span>
                <i className="vb-dot vb-dot--closed" />
                商业闭源 API
              </span>
              <span>
                <i className="vb-dot vb-dot--managed" />
                级联/托管 Agent
              </span>
              <span>
                <i className="vb-dot vb-dot--open" />
                开源/开放权重
              </span>
              <span>
                <i className="vb-dot vb-dot--selected" />
                已选中对比
              </span>
            </div>
          </div>

          <aside className="vb-pareto-inspector" aria-live="polite">
            {activePoint ? (
              <>
                <div className="vb-inspector-top">
                  <span className="vb-inspector-provider">{activePoint.entry.provider}</span>
                  {activePoint.isPareto && <span className="vb-badge vb-badge--accent">最优折中</span>}
                </div>
                <h3>{activePoint.entry.name}</h3>
                <dl className="vb-inspector-metrics">
                  <div>
                    <dt>{preset.xLabel.replace(/（.*）/, '')}</dt>
                    <dd>{formatPointMetric(activePoint.x, preset.xUnit)}</dd>
                  </div>
                  <div>
                    <dt>{preset.yLabel.replace(/（.*）/, '')}</dt>
                    <dd>{formatPointMetric(activePoint.y, preset.yUnit)}</dd>
                  </div>
                  {extraInspectorMetrics.map((metric) => (
                    <div key={metric.key}>
                      <dt>{metric.label}</dt>
                      <dd>{formatMetricValue(activePoint.entry.metrics[metric.key], metric.unit)}</dd>
                    </div>
                  ))}
                </dl>
                {activePoint.entry.highlights[0] && (
                  <p className="vb-inspector-note">{activePoint.entry.highlights[0]}</p>
                )}
                <button
                  type="button"
                  className={`vb-compare-toggle${compareIds.includes(activePoint.entry.id) ? ' is-selected' : ''}`}
                  onClick={() => onToggleCompare(activePoint.entry.id)}
                >
                  {compareIds.includes(activePoint.entry.id) ? (
                    <>
                      <Check size={14} aria-hidden="true" /> 已加入对比面板
                    </>
                  ) : (
                    '＋ 点击加入并排对比'
                  )}
                </button>
              </>
            ) : null}

            <div className="vb-frontier-chips">
              <p>当前坐标轴最优选（{pareto.frontier.length} 款）：</p>
              <div className="vb-frontier-chip-list">
                {pareto.frontier.map((pt) => (
                  <button
                    key={pt.entry.id}
                    type="button"
                    className={activePoint?.entry.id === pt.entry.id ? 'is-focused' : undefined}
                    onMouseEnter={() => setHoveredId(pt.entry.id)}
                    onClick={() => {
                      setHoveredId(pt.entry.id);
                      onToggleCompare(pt.entry.id);
                    }}
                  >
                    {pt.entry.name}
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
