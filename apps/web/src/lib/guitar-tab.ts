import { getChordDefinition } from './guitar-chords';
import { beatsPerBarFor, makeBarLyricKey } from './guitar-playback';
import type {
  GuitarBar,
  GuitarSection,
  GuitarSong,
  StrumStep,
  TabEvent,
  TabNote,
  TimeSignature,
} from './guitar-types';

export interface BeamGroup {
  startSlot: number;
  endSlot: number;
  slots: number[];
}

export interface PastedLyricResult {
  lyricMap: Record<string, string>;
  mappedCount: number;
  totalTargetBars: number;
  skippedInstrumentalBars: number;
}

export function slotsPerBarFor(timeSignature: TimeSignature): number {
  switch (timeSignature) {
    case '3/4':
      return 6;
    case '6/8':
      return 6;
    default:
      return 8;
  }
}

export function getChordRootString(chordName: string): 4 | 5 | 6 {
  const def = getChordDefinition(chordName);
  if (!def) return 5;
  // frets is ordered string 6 -> 1; find lowest sounded string
  for (let i = 0; i < def.frets.length; i += 1) {
    if (def.frets[i] !== -1) {
      const stringNum = 6 - i;
      if (stringNum === 6 || stringNum === 5 || stringNum === 4) {
        return stringNum;
      }
      return 4;
    }
  }
  return 5;
}

export function getChordFretOnString(chordName: string, stringNum: 1 | 2 | 3 | 4 | 5 | 6): number {
  const def = getChordDefinition(chordName);
  if (!def) return 0;
  const fret = def.frets[6 - stringNum];
  return fret !== undefined && fret >= 0 ? fret : 0;
}

export function parsePickingPattern(pattern: string): (1 | 2 | 3 | 4 | 5 | 6)[] {
  const digits = pattern
    .replaceAll(/\s+/g, '')
    .split('')
    .map((ch) => Number(ch))
    .filter((n): n is 1 | 2 | 3 | 4 | 5 | 6 => n >= 1 && n <= 6);
  return digits.length > 0 ? digits : [5, 3, 2, 3, 1, 3, 2, 3];
}

export function buildArpeggioEvents(
  chordName: string,
  pickingPattern: string,
  slotCount: number,
  options?: { useFrets?: boolean; startSlot?: number; maxSlots?: number },
): TabEvent[] {
  const rawStrings = parsePickingPattern(pickingPattern);
  const rootString = getChordRootString(chordName);
  const startSlot = options?.startSlot ?? 0;
  const length = options?.maxSlots ?? slotCount;
  const useFrets = options?.useFrets ?? false;

  const events: TabEvent[] = [];
  for (let i = 0; i < length; i += 1) {
    const slot = startSlot + i;
    if (slot >= slotCount) break;
    const baseString = rawStrings[i % rawStrings.length] ?? 3;
    const stringNum = i === 0 ? rootString : baseString;
    const note: TabNote = {
      string: stringNum,
      fret: useFrets ? getChordFretOnString(chordName, stringNum) : 'x',
    };
    events.push({
      slot,
      duration: 'eighth',
      notes: [note],
    });
  }
  return events;
}

export function buildStrumEvents(
  strumSteps: readonly StrumStep[],
  timeSignature: TimeSignature,
  slotRange?: { start: number; end: number },
): TabEvent[] {
  const totalSlots = slotsPerBarFor(timeSignature);
  const start = slotRange?.start ?? 0;
  const end = slotRange?.end ?? totalSlots;
  const beatsPerBar = beatsPerBarFor(timeSignature);

  // Special-case standard 4/4 folk groove: ↓  ↓↑  ↑↓↑ -> slots 0, 2, 3, 5, 6, 7
  const nonRest = strumSteps.filter((s) => s.direction === 'down' || s.direction === 'up');
  const signature = nonRest.map((s) => `${s.beat}:${s.direction}`).join(',');

  if (timeSignature === '4/4' && signature === '1:down,2:down,2:up,3:up,4:down,4:up') {
    const preset: TabEvent[] = [
      { slot: 0, duration: 'quarter', strum: 'down', accent: true },
      { slot: 2, duration: 'eighth', strum: 'down' },
      { slot: 3, duration: 'eighth', strum: 'up' },
      { slot: 5, duration: 'eighth', strum: 'up' },
      { slot: 6, duration: 'eighth', strum: 'down' },
      { slot: 7, duration: 'eighth', strum: 'up' },
    ];
    return preset.filter((e) => e.slot >= start && e.slot < end);
  }

  // Group strum steps by beat index and distribute across 2 eighth-note slots per beat (1 slot in 6/8)
  const slotsPerBeat = timeSignature === '6/8' ? 1 : 2;
  const byBeat = new Map<number, StrumStep[]>();
  for (const step of strumSteps) {
    if (step.direction !== 'down' && step.direction !== 'up') continue;
    const list = byBeat.get(step.beat) ?? [];
    list.push(step);
    byBeat.set(step.beat, list);
  }

  const events: TabEvent[] = [];
  for (let beat = 1; beat <= beatsPerBar; beat += 1) {
    const steps = byBeat.get(beat);
    if (!steps || steps.length === 0) continue;
    const baseSlot = (beat - 1) * slotsPerBeat;
    if (steps.length === 1) {
      const step = steps[0]!;
      const slot = baseSlot;
      if (slot >= start && slot < end) {
        events.push({
          slot,
          duration: slotsPerBeat === 2 ? 'quarter' : 'eighth',
          strum: step.direction === 'up' ? 'up' : 'down',
          accent: Boolean(step.accent),
        });
      }
    } else {
      steps.slice(0, slotsPerBeat).forEach((step, idx) => {
        const slot = baseSlot + idx;
        if (slot >= start && slot < end) {
          events.push({
            slot,
            duration: 'eighth',
            strum: step.direction === 'up' ? 'up' : 'down',
            accent: Boolean(step.accent),
          });
        }
      });
    }
  }
  return events;
}

export function resolveBarTabEvents(
  bar: GuitarBar,
  section: GuitarSection,
  song: GuitarSong,
): readonly TabEvent[] {
  if (bar.tab && bar.tab.length > 0) {
    return bar.tab;
  }

  const totalSlots = slotsPerBarFor(song.timeSignature);
  const mode = section.mode ?? (section.feel?.includes('扫') ? 'strum' : 'arpeggio');
  const chordCount = Math.max(1, bar.chords.length);

  if (mode === 'strum') {
    if (chordCount === 1) {
      return buildStrumEvents(song.strumSteps, song.timeSignature);
    }
    const events: TabEvent[] = [];
    for (let i = 0; i < chordCount; i += 1) {
      const start = Math.floor((i * totalSlots) / chordCount);
      const end = Math.floor(((i + 1) * totalSlots) / chordCount);
      events.push(...buildStrumEvents(song.strumSteps, song.timeSignature, { start, end }));
    }
    return events;
  }

  if (chordCount === 1) {
    return buildArpeggioEvents(bar.chords[0] ?? 'C', song.pickingPattern, totalSlots);
  }

  const events: TabEvent[] = [];
  for (let i = 0; i < chordCount; i += 1) {
    const start = Math.floor((i * totalSlots) / chordCount);
    const end = Math.floor(((i + 1) * totalSlots) / chordCount);
    const chord = bar.chords[i] ?? bar.chords[0] ?? 'C';
    events.push(
      ...buildArpeggioEvents(chord, song.pickingPattern, totalSlots, {
        startSlot: start,
        maxSlots: Math.max(1, end - start),
      }),
    );
  }
  return events;
}

/**
 * Group consecutive eighth-note events within the same beat for horizontal beam bars.
 * 4/4 & 3/4 beam pairs of 2 eighth notes per beat; 6/8 beams groups of 3.
 */
export function computeBeamGroups(
  events: readonly TabEvent[],
  timeSignature: TimeSignature,
): BeamGroup[] {
  const groupSize = timeSignature === '6/8' ? 3 : 2;
  const sorted = [...events]
    .filter((event) => event.duration === 'eighth')
    .sort((a, b) => a.slot - b.slot);

  const byBeatGroup = new Map<number, number[]>();
  for (const ev of sorted) {
    const key = Math.floor(ev.slot / groupSize);
    const list = byBeatGroup.get(key) ?? [];
    list.push(ev.slot);
    byBeatGroup.set(key, list);
  }

  const groups: BeamGroup[] = [];
  for (const slots of byBeatGroup.values()) {
    if (slots.length < 2) continue;
    // Only beam adjacent eighth-note runs inside the beat group
    let runStart = 0;
    for (let i = 1; i <= slots.length; i += 1) {
      if (i === slots.length || slots[i]! !== slots[i - 1]! + 1) {
        const slice = slots.slice(runStart, i);
        if (slice.length >= 2) {
          groups.push({
            startSlot: slice[0]!,
            endSlot: slice[slice.length - 1]!,
            slots: slice,
          });
        }
        runStart = i;
      }
    }
  }
  return groups;
}

export function isSectionVocal(section: GuitarSection): boolean {
  if (typeof section.hasLyrics === 'boolean') return section.hasLyrics;
  const label = section.label.trim();
  if (/前奏|间奏|尾奏|intro|interlude|outro/i.test(label)) return false;
  return true;
}

export function getTargetLyricBars(
  song: GuitarSong,
  skipInstrumental: boolean,
): Array<{ sectionId: string; sectionLabel: string; barInSection: number; bar: GuitarBar; key: string }> {
  const targets: Array<{ sectionId: string; sectionLabel: string; barInSection: number; bar: GuitarBar; key: string }> = [];
  for (const section of song.sections) {
    if (skipInstrumental && !isSectionVocal(section)) continue;
    section.bars.forEach((bar, barInSection) => {
      targets.push({
        sectionId: section.id,
        sectionLabel: section.label,
        barInSection,
        bar,
        key: makeBarLyricKey(section.id, barInSection),
      });
    });
  }
  return targets;
}

export function distributePastedLyrics(
  rawText: string,
  song: GuitarSong,
  skipInstrumental: boolean,
): PastedLyricResult {
  const rawLines = rawText.replaceAll('\r\n', '\n').split('\n');
  // Trim only leading/trailing blank lines so intentional middle blank lines stay meaningful
  while (rawLines.length > 0 && rawLines[0]!.trim() === '') rawLines.shift();
  while (rawLines.length > 0 && rawLines[rawLines.length - 1]!.trim() === '') rawLines.pop();

  const allBarsCount = song.sections.reduce((acc, s) => acc + s.bars.length, 0);
  const targets = getTargetLyricBars(song, skipInstrumental);
  const lyricMap: Record<string, string> = {};
  let mappedCount = 0;

  for (let i = 0; i < targets.length && i < rawLines.length; i += 1) {
    const text = rawLines[i]!.trim();
    if (text) {
      lyricMap[targets[i]!.key] = text;
      mappedCount += 1;
    }
  }

  return {
    lyricMap,
    mappedCount,
    totalTargetBars: targets.length,
    skippedInstrumentalBars: allBarsCount - targets.length,
  };
}
