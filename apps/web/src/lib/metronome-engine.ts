import { beatsPerBarFor, clampBpm } from './guitar-playback';
import type { TimeSignature } from './guitar-types';

export interface MetronomeTickEvent {
  beat: number;
  beatsPerBar: number;
  isCountIn: boolean;
  /** Monotonic counter for bar boundaries so the caller can advance the active measure cleanly. */
  barTransition: boolean;
}

export interface MetronomeOptions {
  bpm: number;
  timeSignature: TimeSignature;
  countIn: boolean;
  muted: boolean;
  onTick: (event: MetronomeTickEvent) => void;
}

interface ScheduledNote {
  timeSec: number;
  event: MetronomeTickEvent;
}

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_SEC = 0.1;

/**
 * High-precision Web Audio API Lookahead Scheduler (zero drift).
 * Synthesizes warm, soft woodblock accents rather than harsh square waves.
 * Falls back cleanly to a performance.now() visual clock if AudioContext is unavailable.
 */
export class MetronomeEngine {
  private audioCtx: AudioContext | null = null;
  private schedulerTimer: number | null = null;
  private rafId: number | null = null;
  private isRunning = false;
  private isAudioFallback = false;

  private bpm = 74;
  private timeSignature: TimeSignature = '4/4';
  private countInEnabled = false;
  private muted = false;
  private onTick: (event: MetronomeTickEvent) => void;

  private nextNoteTimeSec = 0;
  private currentBeat = 1;
  private inCountIn = false;
  private countInRemaining = 0;
  private isFirstPlayBeat = true;
  private noteQueue: ScheduledNote[] = [];

  constructor(options: MetronomeOptions) {
    this.bpm = clampBpm(options.bpm);
    this.timeSignature = options.timeSignature;
    this.countInEnabled = options.countIn;
    this.muted = options.muted;
    this.onTick = options.onTick;
  }

  public updateOptions(next: Partial<Pick<MetronomeOptions, 'bpm' | 'timeSignature' | 'countIn' | 'muted' | 'onTick'>>): void {
    if (typeof next.bpm === 'number') this.bpm = clampBpm(next.bpm);
    if (next.timeSignature) {
      this.timeSignature = next.timeSignature;
      const limit = beatsPerBarFor(this.timeSignature);
      if (this.currentBeat > limit) this.currentBeat = 1;
    }
    if (typeof next.countIn === 'boolean') this.countInEnabled = next.countIn;
    if (typeof next.muted === 'boolean') this.muted = next.muted;
    if (next.onTick) this.onTick = next.onTick;
  }

  public getRunning(): boolean {
    return this.isRunning;
  }

  public async start(): Promise<void> {
    if (this.isRunning) return;
    this.isRunning = true;
    this.noteQueue = [];
    this.currentBeat = 1;
    this.isFirstPlayBeat = true;

    const beatsPerBar = beatsPerBarFor(this.timeSignature);
    this.inCountIn = this.countInEnabled;
    this.countInRemaining = this.countInEnabled ? beatsPerBar : 0;

    const ctx = this.ensureAudioContext();
    if (ctx) {
      this.isAudioFallback = false;
      if (ctx.state === 'suspended') {
        try {
          await ctx.resume();
        } catch {
          // Proceed cleanly even if resume rejects in a restricted context.
        }
      }
      if (!this.isRunning) return;
      this.nextNoteTimeSec = ctx.currentTime + 0.04;
    } else {
      this.isAudioFallback = true;
      this.nextNoteTimeSec = this.nowSec() + 0.04;
    }

    this.scheduler();
    this.rafId = window.requestAnimationFrame(this.draw);
  }

  public stop(): void {
    this.isRunning = false;
    this.noteQueue = [];
    if (this.schedulerTimer !== null) {
      window.clearTimeout(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public dispose(): void {
    this.stop();
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  }

  private ensureAudioContext(): AudioContext | null {
    if (this.audioCtx) return this.audioCtx;
    if (typeof window === 'undefined') return null;
    const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    try {
      this.audioCtx = new AudioCtor();
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  private nowSec(): number {
    if (!this.isAudioFallback && this.audioCtx) return this.audioCtx.currentTime;
    return performance.now() / 1000;
  }

  private scheduler = (): void => {
    if (!this.isRunning) return;
    const now = this.nowSec();
    while (this.nextNoteTimeSec < now + SCHEDULE_AHEAD_SEC) {
      this.scheduleCurrentBeat(this.nextNoteTimeSec);
      this.advancePointer();
    }
    this.schedulerTimer = window.setTimeout(this.scheduler, LOOKAHEAD_MS);
  };

  private scheduleCurrentBeat(timeSec: number): void {
    const beatsPerBar = beatsPerBarFor(this.timeSignature);
    const beat = this.currentBeat;
    const isCountIn = this.inCountIn;
    const barTransition = !isCountIn && beat === 1 && !this.isFirstPlayBeat;

    if (!this.muted && this.audioCtx && !this.isAudioFallback) {
      this.playWoodblockClick(this.audioCtx, timeSec, beat, beatsPerBar, isCountIn);
    }

    this.noteQueue.push({
      timeSec,
      event: { beat, beatsPerBar, isCountIn, barTransition },
    });
  }

  private advancePointer(): void {
    const beatsPerBar = beatsPerBarFor(this.timeSignature);
    const secondsPerBeat = 60 / this.bpm;
    this.nextNoteTimeSec += secondsPerBeat;

    if (this.inCountIn) {
      this.countInRemaining -= 1;
      if (this.countInRemaining <= 0) {
        this.inCountIn = false;
        this.currentBeat = 1;
        this.isFirstPlayBeat = true;
      } else {
        this.currentBeat = this.currentBeat >= beatsPerBar ? 1 : this.currentBeat + 1;
      }
      return;
    }

    this.isFirstPlayBeat = false;
    this.currentBeat = this.currentBeat >= beatsPerBar ? 1 : this.currentBeat + 1;
  }

  private draw = (): void => {
    if (!this.isRunning) return;
    const now = this.nowSec();
    while (this.noteQueue.length > 0 && this.noteQueue[0]!.timeSec <= now) {
      const item = this.noteQueue.shift()!;
      this.onTick(item.event);
    }
    this.rafId = window.requestAnimationFrame(this.draw);
  };

  /** Soft wooden click using pitched sine body + tiny filtered harmonic snap. */
  private playWoodblockClick(
    ctx: AudioContext,
    timeSec: number,
    beat: number,
    beatsPerBar: number,
    isCountIn: boolean,
  ): void {
    const osc = ctx.createOscillator();
    const bodyGain = ctx.createGain();

    const isAccent = beat === 1;
    const isSecondaryAccent = !isCountIn && beatsPerBar === 6 && beat === 4;

    const startFreq = isCountIn
      ? (isAccent ? 1480 : 1080)
      : isAccent
        ? 1175
        : isSecondaryAccent
          ? 920
          : 780;
    const endFreq = startFreq * 0.78;
    const peakGain = isCountIn
      ? (isAccent ? 0.34 : 0.22)
      : isAccent
        ? 0.4
        : isSecondaryAccent
          ? 0.26
          : 0.19;
    const decaySec = isAccent ? 0.068 : 0.048;

    osc.type = isAccent ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(startFreq, timeSec);
    osc.frequency.exponentialRampToValueAtTime(endFreq, timeSec + decaySec);

    bodyGain.gain.setValueAtTime(0.0001, timeSec);
    bodyGain.gain.linearRampToValueAtTime(peakGain, timeSec + 0.003);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, timeSec + decaySec);

    osc.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    osc.start(timeSec);
    osc.stop(timeSec + decaySec + 0.01);
  }
}
