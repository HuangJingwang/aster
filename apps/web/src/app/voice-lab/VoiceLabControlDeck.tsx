'use client';

import {
  Activity,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  StepBack,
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
  canStepBack?: boolean;
  stepIndex: number;
  totalSteps: number;
  faultCount: number;
  speed: number;
  currentPreset: SimPresetSpec;
  latestExecutedStep: SimEventStep | null;
  isInspectingStep?: boolean;
  hasQueuedAtomicFollowup?: boolean;
  onTogglePlay: () => void;
  onStepBack?: () => void;
  onStep: () => void;
  onRunAll: () => void;
  onReset: () => void;
  onChangeSpeed: (speed: number) => void;
  onInjectFault: (faultId: FaultInjectionId) => void;
}

export function VoiceLabControlDeck({
  isPlaying,
  completed,
  canStepBack = false,
  stepIndex,
  totalSteps,
  faultCount,
  speed,
  currentPreset,
  latestExecutedStep,
  isInspectingStep = false,
  hasQueuedAtomicFollowup = false,
  onTogglePlay,
  onStepBack,
  onStep,
  onRunAll,
  onReset,
  onChangeSpeed,
  onInjectFault,
}: VoiceLabControlDeckProps) {
  return (
    <div className="vl-control-deck" aria-label="仿真控制台与实时故障注入">
      {/* Live film-subtitle narration right beneath the diagram */}
      <div className={`vl-ticker vl-ticker--${latestExecutedStep?.severity ?? 'info'}`} aria-live="polite">
        <Activity size={14} aria-hidden="true" />
        <p className="vl-ticker__line">
          <strong>
            {isInspectingStep ? '【回看】' : ''}
            {latestExecutedStep
              ? `+${latestExecutedStep.atMs} ms · ${latestExecutedStep.title}`
              : `准备就绪：${currentPreset.title}`}
            {hasQueuedAtomicFollowup ? '（下一拍自动恢复）' : ''}
          </strong>
          <span className="vl-ticker__sep" aria-hidden="true"> — </span>
          <span>{latestExecutedStep ? latestExecutedStep.detail : currentPreset.learningGoal}</span>
        </p>
      </div>

      {/* Slim, whisper-quiet media scrubber bar */}
      <div className="vl-transport">
        <div className="vl-transport__actions">
          <button type="button" className="vl-btn vl-btn--primary" onClick={onTogglePlay}>
            {isPlaying ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
            {isPlaying ? '暂停' : completed ? '重播' : '播放'}
          </button>
          {onStepBack && (
            <button type="button" className="vl-btn" onClick={onStepBack} disabled={!canStepBack} title="回退一步 (←)">
              <StepBack size={13} aria-hidden="true" />
              上一步
            </button>
          )}
          <button type="button" className="vl-btn" onClick={onStep} disabled={completed} title="单步推进 (→)">
            <StepForward size={13} aria-hidden="true" />
            下一步
          </button>
          <button type="button" className="vl-btn" onClick={onRunAll} disabled={completed}>
            <FastForward size={13} aria-hidden="true" />
            直达终态
          </button>
          <button type="button" className="vl-btn" onClick={onReset}>
            <RotateCcw size={13} aria-hidden="true" />
            重置
          </button>
        </div>

        <div className="vl-transport__right">
          <span className="vl-progress-text">
            第 <b>{stepIndex}</b>/{totalSteps} 步
            {faultCount > 0 ? ` · 已实时注入 ${faultCount} 次故障` : ''}
          </span>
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
      </div>

      {/* Playful poke-it-and-see-what-happens strip */}
      <div className="vl-fault-bar">
        <span className="vl-fault-bar__label">
          <Zap size={13} aria-hidden="true" />
          给它制造点突发状况：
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
    </div>
  );
}
