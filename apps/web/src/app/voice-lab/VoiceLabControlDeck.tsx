'use client';

import {
  Activity,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  StepForward,
  Zap,
} from 'lucide-react';

import {
  FAULT_INJECTORS,
  type FaultInjectionId,
  type SimEventStep,
  type SimPresetSpec,
} from '@/lib/voice-agent-sim';

export const SPEED_OPTIONS = [
  { value: 0.5, label: '0.5×', intervalMs: 1400 },
  { value: 1, label: '1×', intervalMs: 850 },
  { value: 2, label: '2×', intervalMs: 420 },
] as const;

interface VoiceLabControlDeckProps {
  isPlaying: boolean;
  completed: boolean;
  speed: number;
  currentPreset: SimPresetSpec;
  latestExecutedStep: SimEventStep | null;
  onTogglePlay: () => void;
  onStep: () => void;
  onRunAll: () => void;
  onReset: () => void;
  onChangeSpeed: (speed: number) => void;
  onInjectFault: (faultId: FaultInjectionId) => void;
}

export function VoiceLabControlDeck({
  isPlaying,
  completed,
  speed,
  currentPreset,
  latestExecutedStep,
  onTogglePlay,
  onStep,
  onRunAll,
  onReset,
  onChangeSpeed,
  onInjectFault,
}: VoiceLabControlDeckProps) {
  return (
    <section className="vl-control-deck" aria-label="仿真控制台与实时故障注入">
      <div className="vl-transport">
        <button type="button" className="vl-btn vl-btn--primary" onClick={onTogglePlay}>
          {isPlaying ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
          {isPlaying ? '暂停播放' : completed ? '重新播放' : '播放剧本'}
        </button>
        <button type="button" className="vl-btn" onClick={onStep} disabled={completed}>
          <StepForward size={15} aria-hidden="true" />
          单步推进
        </button>
        <button type="button" className="vl-btn" onClick={onRunAll} disabled={completed}>
          <FastForward size={15} aria-hidden="true" />
          直达终态
        </button>
        <button type="button" className="vl-btn" onClick={onReset}>
          <RotateCcw size={15} aria-hidden="true" />
          重置
        </button>

        <div className="vl-speed-group" role="group" aria-label="播放倍速">
          {SPEED_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              aria-pressed={speed === opt.value}
              className={speed === opt.value ? 'is-active' : undefined}
              onClick={() => onChangeSpeed(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="vl-fault-bar">
        <span className="vl-fault-bar__label">
          <Zap size={14} aria-hidden="true" />
          运行中实时注入故障：
        </span>
        <div className="vl-fault-buttons">
          {FAULT_INJECTORS.map((fault) => (
            <button
              key={fault.id}
              type="button"
              className="vl-fault-btn"
              title={fault.shortDesc}
              onClick={() => onInjectFault(fault.id)}
            >
              {fault.label}
            </button>
          ))}
        </div>
      </div>

      <div className={`vl-ticker vl-ticker--${latestExecutedStep?.severity ?? 'info'}`} aria-live="polite">
        <Activity size={16} aria-hidden="true" />
        <div>
          <strong>
            {latestExecutedStep
              ? `+${latestExecutedStep.atMs} ms · ${latestExecutedStep.title}`
              : `就绪：${currentPreset.title}`}
          </strong>
          <p>{latestExecutedStep ? latestExecutedStep.detail : currentPreset.learningGoal}</p>
        </div>
      </div>
    </section>
  );
}
