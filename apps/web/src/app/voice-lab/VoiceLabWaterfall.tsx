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

export function VoiceLabWaterfall({
  steps,
  executedCount,
  currentMs,
  selectedStepId,
  onSelectStep,
}: VoiceLabWaterfallProps) {
  const maxMs = Math.max(
    1000,
    ...steps.map((step) => step.atMs + step.durationMs + 80),
  );

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => Math.round(maxMs * ratio));
  const playheadPct = Math.min(100, (currentMs / maxMs) * 100);

  return (
    <section className="vl-waterfall-card" aria-labelledby="vl-waterfall-title">
      <div className="vl-waterfall-head">
        <div>
          <p className="vl-kicker">MILLISECOND WATERFALL · 多泳道并行时间轴</p>
          <h2 id="vl-waterfall-title">前后台解耦瀑布图</h2>
        </div>
        <span className="vl-clock-pill">
          当前时钟 <b>{currentMs} ms</b> / {maxMs} ms
        </span>
      </div>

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

        {/* 5 synchronized swimlanes */}
        {WATERFALL_LANES.map((lane) => {
          const laneSteps = steps
            .map((step, index) => ({ step, index }))
            .filter(({ step }) => step.lane === lane.id);

          return (
            <div key={lane.id} className="vl-wf-row">
              <div className="vl-wf-lane-label">
                <strong>{lane.shortLabel}</strong>
                <span>{lane.label}</span>
              </div>
              <div className="vl-wf-track">
                {/* Playhead line */}
                <div
                  className="vl-wf-playhead"
                  style={{ left: `${playheadPct}%` }}
                  aria-hidden="true"
                />

                {laneSteps.map(({ step, index }) => {
                  const leftPct = (step.atMs / maxMs) * 100;
                  const widthPct = Math.max(5.5, (step.durationMs / maxMs) * 100);
                  const isExecuted = index < executedCount;
                  const isCurrent = index === executedCount - 1;
                  const isSelected = selectedStepId === step.id;

                  return (
                    <button
                      key={step.id}
                      type="button"
                      className={`vl-wf-bar vl-wf-bar--${step.severity}${isExecuted ? ' is-done' : ' is-pending'}${isCurrent ? ' is-current' : ''}${isSelected ? ' is-selected' : ''}`}
                      style={{
                        left: `${Math.min(94, leftPct)}%`,
                        width: `${Math.min(100 - leftPct, widthPct)}%`,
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

      <p className="vl-waterfall-caption">
        提示：垂直对齐观察 <b>Foreground Voice</b> 与 <b>Background Worker / Tool Gateway</b> 的重叠区间——即使工具超时或重试，前台语音仍可平滑口播而不卡顿。点击任意时间条可定位对应节点与审计事件。
      </p>
    </section>
  );
}

export type WaterfallSelectHandler = (nodeId: LabNodeId) => void;
