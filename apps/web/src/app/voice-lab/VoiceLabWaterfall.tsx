'use client';

import {
  WATERFALL_LANES,
  type LabNodeId,
  type SimEventStep,
} from '@/lib/voice-agent-sim';

interface VoiceLabWaterfallProps {
  steps: SimEventStep[];
  executedCount: number;
  currentMs: number;
  selectedStepId: string | null;
  onSelectStep: (step: SimEventStep) => void;
}

export interface PackedWaterfallItem {
  step: SimEventStep;
  index: number;
  leftPct: number;
  widthPct: number;
  subTrack: number;
}

/**
 * Interval-packs steps within a single swimlane into non-overlapping sub-tracks
 * so parallel or visually adjacent bars never collide.
 */
export function packLaneSteps(
  laneSteps: Array<{ step: SimEventStep; index: number }>,
  maxMs: number,
): { items: PackedWaterfallItem[]; trackCount: number } {
  const sorted = [...laneSteps].sort((a, b) =>
    a.step.atMs !== b.step.atMs ? a.step.atMs - b.step.atMs : a.index - b.index,
  );
  const trackRightEdges: number[] = [];
  const items: PackedWaterfallItem[] = [];

  for (const { step, index } of sorted) {
    const rawLeftPct = (step.atMs / maxMs) * 100;
    const leftPct = Math.min(89, Math.max(0, rawLeftPct));
    const rawWidthPct = Math.max(9.5, (step.durationMs / maxMs) * 100);
    const widthPct = Math.max(6.5, Math.min(100 - leftPct, rawWidthPct));
    const rightPct = leftPct + widthPct;

    let assignedTrack = -1;
    for (let t = 0; t < trackRightEdges.length; t += 1) {
      if (trackRightEdges[t]! + 0.8 <= leftPct) {
        assignedTrack = t;
        trackRightEdges[t] = rightPct;
        break;
      }
    }
    if (assignedTrack === -1) {
      assignedTrack = trackRightEdges.length;
      trackRightEdges.push(rightPct);
    }

    items.push({ step, index, leftPct, widthPct, subTrack: assignedTrack });
  }

  return { items, trackCount: Math.max(1, trackRightEdges.length) };
}

const SUBTRACK_HEIGHT = 32;
const SUBTRACK_GAP = 6;
const TRACK_PAD_Y = 9;

export function VoiceLabWaterfall({
  steps,
  executedCount,
  currentMs,
  selectedStepId,
  onSelectStep,
}: VoiceLabWaterfallProps) {
  const maxMs = Math.max(1000, ...steps.map((step) => step.atMs + step.durationMs + 80));

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => Math.round(maxMs * ratio));
  const playheadPct = Math.min(100, (currentMs / maxMs) * 100);

  return (
    <section className="vl-waterfall-card" aria-labelledby="vl-waterfall-title">
      <div className="vl-waterfall-head">
        <div>
          <p className="vl-kicker v-kicker">MILLISECOND WATERFALL · 六泳道并行时间轴</p>
          <h2 id="vl-waterfall-title">前后台解耦瀑布图</h2>
        </div>
        <span className="vl-clock-pill">
          当前时钟 <b>{currentMs} ms</b> / {maxMs} ms
        </span>
      </div>

      <p className="vl-mobile-scroll-hint">提示：小屏可左右滑动查看完整毫秒级六泳道时间轴</p>
      <div className="vl-waterfall-scroll">
        <div className="vl-waterfall-grid">
          {/* Time ruler */}
          <div className="vl-wf-row vl-wf-ruler">
            <div className="vl-wf-lane-label">模块泳道</div>
            <div className="vl-wf-track">
              {ticks.map((t, idx) => (
                <span
                  key={t}
                  className="vl-wf-tick"
                  style={{ left: `${(idx / (ticks.length - 1)) * 100}%` }}
                >
                  {t}ms
                </span>
              ))}
            </div>
          </div>

          {/* 6 synchronized swimlanes with automatic interval packing */}
          {WATERFALL_LANES.map((lane) => {
            const laneSteps = steps
              .map((step, index) => ({ step, index }))
              .filter(({ step }) => step.lane === lane.id);
            const { items, trackCount } = packLaneSteps(laneSteps, maxMs);
            const laneMinHeight = TRACK_PAD_Y * 2 + trackCount * SUBTRACK_HEIGHT + (trackCount - 1) * SUBTRACK_GAP;

            return (
              <div key={lane.id} className="vl-wf-row">
                <div className="vl-wf-lane-label">
                  <strong>{lane.shortLabel}</strong>
                  <span>{lane.label}</span>
                </div>
                <div className="vl-wf-track" style={{ minHeight: `${laneMinHeight}px` }}>
                  <div
                    className="vl-wf-playhead"
                    style={{ left: `${playheadPct}%` }}
                    aria-hidden="true"
                  />

                  {items.map(({ step, index, leftPct, widthPct, subTrack }) => {
                    const isExecuted = index < executedCount;
                    const isCurrent = index === executedCount - 1;
                    const isSelected = selectedStepId === step.id;
                    const topPx = TRACK_PAD_Y + subTrack * (SUBTRACK_HEIGHT + SUBTRACK_GAP);

                    return (
                      <button
                        key={step.id}
                        type="button"
                        className={`vl-wf-bar vl-wf-bar--${step.severity}${isExecuted ? ' is-done' : ' is-pending'}${isCurrent ? ' is-current' : ''}${isSelected ? ' is-selected' : ''}`}
                        style={{
                          top: `${topPx}px`,
                          left: `${leftPct}%`,
                          width: `${widthPct}%`,
                        }}
                        title={`+${step.atMs}ms (${step.durationMs}ms) ${step.title}`}
                        onClick={() => onSelectStep(step)}
                      >
                        <span>{step.tags[0] ?? step.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <p className="vl-waterfall-caption">
        提示：垂直对齐观察 <b>Foreground Voice</b>、<b>Output Stream</b> 与 <b>Background Worker / Tool Gateway</b> 的并行区间——即使工具超时或重试，前台语音与输出流仍可平滑口播而不卡顿。点击任意时间条可定位对应节点与审计事件。
      </p>
    </section>
  );
}

export type WaterfallSelectHandler = (nodeId: LabNodeId) => void;
