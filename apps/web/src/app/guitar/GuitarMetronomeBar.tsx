'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Link2,
  Minus,
  Pause,
  Play,
  Plus,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { beatsPerBarFor } from '@/lib/guitar-playback';
import type { TimeSignature } from '@/lib/guitar-types';

export function GuitarMetronomeBar({
  isPlaying,
  bpm,
  timeSignature,
  currentBeat,
  isCountIn,
  countInEnabled,
  autoAdvance,
  muted,
  activeChord,
  nextChord,
  onTogglePlay,
  onBpmChange,
  onTapTempo,
  onTimeSignatureChange,
  onToggleCountIn,
  onToggleAutoAdvance,
  onToggleMute,
}: {
  isPlaying: boolean;
  bpm: number;
  timeSignature: TimeSignature;
  currentBeat: number;
  isCountIn: boolean;
  countInEnabled: boolean;
  autoAdvance: boolean;
  muted: boolean;
  activeChord: string;
  nextChord: string | null;
  onTogglePlay: () => void;
  onBpmChange: (nextBpm: number) => void;
  onTapTempo: () => void;
  onTimeSignatureChange: (next: TimeSignature) => void;
  onToggleCountIn: () => void;
  onToggleAutoAdvance: () => void;
  onToggleMute: () => void;
}) {
  const [optsOpen, setOptsOpen] = useState(false);
  const optsWrapRef = useRef<HTMLDivElement | null>(null);
  const beatsPerBar = beatsPerBarFor(timeSignature);
  const sliderPct = Math.max(0, Math.min(100, ((bpm - 40) / 160) * 100));

  useEffect(() => {
    if (!optsOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (optsWrapRef.current && !optsWrapRef.current.contains(event.target as Node)) {
        setOptsOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOptsOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [optsOpen]);

  return (
    <section
      className={`guitar-metro-bar${isPlaying ? ' is-playing' : ''}${isCountIn ? ' is-count-in' : ''}`}
      aria-label="同屏节拍器与播放控制"
    >
      {/* Left: Hero Play/Pause */}
      <div className="guitar-metro-bar__play">
        <button
          type="button"
          className={`guitar-play-btn${isPlaying ? ' is-playing' : ''}`}
          onClick={onTogglePlay}
          aria-pressed={isPlaying}
          aria-label={isPlaying ? '暂停节拍器（快捷键 Space）' : '开始节拍器（快捷键 Space）'}
          title="快捷键：空格 Space 启停"
        >
          <span className="guitar-play-btn__icon" aria-hidden="true">
            {isPlaying ? <Pause size={15} /> : <Play size={15} className="guitar-play-icon-nudge" />}
          </span>
          <span className="guitar-play-btn__label">{isPlaying ? '暂停' : '打点'}</span>
          <kbd className="guitar-key-hint">Space</kbd>
        </button>

        <div className="guitar-metro-peek" aria-label="当前与下一和弦速览">
          <strong className="guitar-metro-peek__now">{activeChord || '—'}</strong>
          {nextChord ? (
            <>
              <ArrowRight size={12} aria-hidden="true" />
              <span className="guitar-metro-peek__next">{nextChord}</span>
            </>
          ) : null}
        </div>
      </div>

      {/* Center: Heroic Luminous Beat Indicator Lights */}
      <div
        className={`guitar-beat-stage${isCountIn ? ' is-count-in' : ''}`}
        role="status"
        aria-live="off"
        aria-label={isPlaying ? `${isCountIn ? '预备拍' : '当前'}第 ${currentBeat} 拍，共 ${beatsPerBar} 拍` : `拍号 ${timeSignature}`}
      >
        {isCountIn ? <span className="guitar-beat-tag">预备</span> : null}
        <div className="guitar-beat-lights">
          {Array.from({ length: beatsPerBar }, (_, idx) => {
            const beatNumber = idx + 1;
            const active = isPlaying && currentBeat === beatNumber;
            const standbyStrong = !isPlaying && beatNumber === 1;
            const strong = beatNumber === 1;
            const secondary = beatsPerBar === 6 && beatNumber === 4;
            return (
              <span
                key={beatNumber}
                className={[
                  'guitar-beat-dot',
                  strong ? 'is-strong' : '',
                  secondary ? 'is-secondary' : '',
                  active ? 'is-active' : '',
                  standbyStrong ? 'is-standby' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <span className="guitar-beat-dot__num">{beatNumber}</span>
              </span>
            );
          })}
        </div>
      </div>

      {/* Right: Sculpted BPM Slider + Stepper + Tap + Quiet Options Popover */}
      <div className="guitar-metro-bar__controls">
        <div className="guitar-tempo-group">
          <div className="guitar-bpm-stepper" role="group" aria-label="BPM 步进微调">
            <button type="button" onClick={() => onBpmChange(bpm - 1)} aria-label="降低 1 BPM">
              <Minus size={13} aria-hidden="true" />
            </button>
            <span className="guitar-bpm-readout">
              <strong>{bpm}</strong>
              <small>BPM</small>
            </span>
            <button type="button" onClick={() => onBpmChange(bpm + 1)} aria-label="增加 1 BPM">
              <Plus size={13} aria-hidden="true" />
            </button>
          </div>

          <input
            id="guitar-bpm-slider"
            name="bpm"
            type="range"
            className="guitar-bpm-slider"
            min={40}
            max={200}
            step={1}
            value={bpm}
            style={{ '--slider-pct': `${sliderPct}%` } as React.CSSProperties}
            aria-label="节拍速度滑块（40 到 200 BPM）"
            onChange={(event) => onBpmChange(Number(event.target.value))}
          />

          <button
            type="button"
            className="guitar-quiet-btn guitar-tap-btn"
            onClick={onTapTempo}
            title="连续点击测速"
          >
            Tap
          </button>
        </div>

        <div className="guitar-metro-icons">
          <button
            type="button"
            className={`guitar-icon-btn${muted ? ' is-muted' : ''}`}
            aria-pressed={!muted}
            aria-label={muted ? '开启节拍声音' : '静音节拍声音'}
            title={muted ? '点击开启声音' : '点击静音'}
            onClick={onToggleMute}
          >
            {muted ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
          </button>

          <div className="guitar-opts-anchor" ref={optsWrapRef}>
            <button
              type="button"
              className={`guitar-icon-btn${optsOpen ? ' is-active' : ''}`}
              aria-expanded={optsOpen}
              aria-controls="guitar-metro-popover"
              aria-label="节拍器设置"
              title="拍号、预备拍与联动设置"
              onClick={() => setOptsOpen((prev) => !prev)}
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
            </button>

            <div
              id="guitar-metro-popover"
              className={`guitar-metro-popover${optsOpen ? ' is-open' : ''}`}
              role="region"
              aria-label="节拍器更多选项"
              hidden={!optsOpen}
            >
              <div className="guitar-popover-row">
                <span className="guitar-popover-label">拍号</span>
                <select
                  id="guitar-time-signature"
                  name="timeSignature"
                  value={timeSignature}
                  aria-label="拍号切换"
                  onChange={(event) => onTimeSignatureChange(event.target.value as TimeSignature)}
                >
                  <option value="4/4">4/4 拍</option>
                  <option value="3/4">3/4 拍</option>
                  <option value="6/8">6/8 拍</option>
                </select>
              </div>

              <div className="guitar-popover-row">
                <span className="guitar-popover-label">预备拍</span>
                <button
                  type="button"
                  className={`guitar-toggle-pill${countInEnabled ? ' is-active' : ''}`}
                  aria-pressed={countInEnabled}
                  onClick={onToggleCountIn}
                >
                  {countInEnabled ? '开启' : '关闭'}
                </button>
              </div>

              <div className="guitar-popover-row">
                <span className="guitar-popover-label">
                  <Link2 size={12} aria-hidden="true" />
                  自动联动
                </span>
                <button
                  type="button"
                  className={`guitar-toggle-pill${autoAdvance ? ' is-active' : ''}`}
                  aria-pressed={autoAdvance}
                  onClick={onToggleAutoAdvance}
                >
                  {autoAdvance ? '开启' : '关闭'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
