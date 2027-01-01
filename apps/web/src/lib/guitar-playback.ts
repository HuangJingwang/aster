import type { FlatBarEntry, GuitarBar, GuitarSong, NextChordInfo, TimeSignature } from './guitar-types';

export function beatsPerBarFor(timeSignature: TimeSignature): number {
  switch (timeSignature) {
    case '3/4':
      return 3;
    case '6/8':
      return 6;
    default:
      return 4;
  }
}

export function clampBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return 74;
  return Math.max(40, Math.min(200, Math.round(bpm)));
}

export function flattenSongBars(song: GuitarSong): FlatBarEntry[] {
  const result: FlatBarEntry[] = [];
  song.sections.forEach((section, sectionIndex) => {
    section.bars.forEach((bar, barInSection) => {
      result.push({
        globalIndex: result.length,
        sectionId: section.id,
        sectionLabel: section.label,
        sectionIndex,
        barInSection,
        bar,
      });
    });
  });
  return result;
}

export function resolveChordBeatStarts(
  bar: Pick<GuitarBar, 'chords' | 'chordBeats'>,
  beatsPerBar: number,
): number[] {
  const count = bar.chords.length;
  if (count <= 0) return [];
  if (bar.chordBeats && bar.chordBeats.length === count) {
    return bar.chordBeats.map((beat) => Math.max(1, Math.min(beatsPerBar, beat)));
  }
  return bar.chords.map((_, idx) => Math.floor((idx * beatsPerBar) / count) + 1);
}

export function getChordSlotIndex(chordCount: number, beat: number, beatsPerBar: number): number {
  if (chordCount <= 1) return 0;
  const safeBeat = Math.max(1, Math.min(beatsPerBar, beat));
  return Math.min(chordCount - 1, Math.floor(((safeBeat - 1) * chordCount) / beatsPerBar));
}

export function getChordSlotIndexForBar(
  bar: Pick<GuitarBar, 'chords' | 'chordBeats'> | undefined,
  beat: number,
  beatsPerBar: number,
): number {
  if (!bar || bar.chords.length <= 1) return 0;
  if (bar.chordBeats && bar.chordBeats.length === bar.chords.length) {
    const safeBeat = Math.max(1, Math.min(beatsPerBar, beat));
    const starts = resolveChordBeatStarts(bar, beatsPerBar);
    let slot = 0;
    for (let i = 0; i < starts.length; i += 1) {
      if (safeBeat >= starts[i]!) slot = i;
    }
    return slot;
  }
  return getChordSlotIndex(bar.chords.length, beat, beatsPerBar);
}

export function getChordAtBeat(bar: GuitarBar | undefined, beat: number, beatsPerBar: number): string {
  if (!bar || bar.chords.length === 0) return '';
  const idx = getChordSlotIndexForBar(bar, beat, beatsPerBar);
  return bar.chords[idx] ?? bar.chords[0] ?? '';
}

export function getNextBarIndex(
  currentBarIndex: number,
  totalBars: number,
  loopRange?: { start: number; end: number } | null,
): number {
  if (totalBars <= 0) return 0;
  if (loopRange && loopRange.end >= loopRange.start && loopRange.start >= 0 && loopRange.end < totalBars) {
    if (currentBarIndex < loopRange.start || currentBarIndex >= loopRange.end) {
      return loopRange.start;
    }
    return currentBarIndex + 1;
  }
  return (currentBarIndex + 1) % totalBars;
}

export function getNextChordInfo(
  bars: readonly FlatBarEntry[],
  activeBarIndex: number,
  beat: number,
  beatsPerBar: number,
  loopRange?: { start: number; end: number } | null,
): NextChordInfo | null {
  if (bars.length === 0) return null;
  const safeBarIndex = Math.max(0, Math.min(bars.length - 1, activeBarIndex));
  const currentBar = bars[safeBarIndex]?.bar;
  if (!currentBar || currentBar.chords.length === 0) return null;

  const currentSlot = getChordSlotIndexForBar(currentBar, beat, beatsPerBar);
  if (currentSlot < currentBar.chords.length - 1) {
    const nextSlot = currentSlot + 1;
    const starts = resolveChordBeatStarts(currentBar, beatsPerBar);
    const nextSlotStartBeat = starts[nextSlot] ?? Math.floor((nextSlot * beatsPerBar) / currentBar.chords.length) + 1;
    return {
      chord: currentBar.chords[nextSlot]!,
      targetBarIndex: safeBarIndex,
      beatsUntilChange: Math.max(1, nextSlotStartBeat - beat),
      isWithinSameBar: true,
    };
  }

  const nextBarIdx = getNextBarIndex(safeBarIndex, bars.length, loopRange);
  const nextChord = bars[nextBarIdx]?.bar.chords[0] ?? '';
  if (!nextChord) return null;
  return {
    chord: nextChord,
    targetBarIndex: nextBarIdx,
    beatsUntilChange: Math.max(1, beatsPerBar - beat + 1),
    isWithinSameBar: false,
  };
}

export function getUniqueSongChords(song: GuitarSong): string[] {
  const seen = new Set<string>();
  const list: string[] = [];
  for (const section of song.sections) {
    for (const bar of section.bars) {
      for (const raw of bar.chords) {
        const chord = raw.trim();
        if (chord && !seen.has(chord)) {
          seen.add(chord);
          list.push(chord);
        }
      }
    }
  }
  return list;
}

export function parseChordLine(rawLine: string): GuitarBar[] {
  return rawLine
    .split('|')
    .map((segment) => segment.trim())
    .filter(Boolean)
    .map((segment) => ({
      chords: segment.split(/\s+/).filter(Boolean),
    }))
    .filter((bar) => bar.chords.length > 0);
}

export function formatBarsToChordLine(bars: readonly GuitarBar[]): string {
  return bars.map((bar) => bar.chords.join(' ')).join(' | ');
}

export function computeTapBpm(timestamps: readonly number[], maxGapMs = 2200): number | null {
  if (timestamps.length < 2) return null;
  const recent: number[] = [timestamps[timestamps.length - 1]!];
  for (let i = timestamps.length - 2; i >= 0 && recent.length < 6; i -= 1) {
    const gap = recent[0]! - timestamps[i]!;
    if (gap <= 0 || gap > maxGapMs) break;
    recent.unshift(timestamps[i]!);
  }
  if (recent.length < 2) return null;
  let total = 0;
  for (let i = 1; i < recent.length; i += 1) {
    total += recent[i]! - recent[i - 1]!;
  }
  const avgMs = total / (recent.length - 1);
  if (avgMs <= 0) return null;
  return clampBpm(60000 / avgMs);
}

export function makeBarLyricKey(sectionId: string, barInSection: number): string {
  return `${sectionId}:${barInSection}`;
}
