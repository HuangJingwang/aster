import { describe, expect, test } from 'vitest';
import {
  buildArpeggioEvents,
  buildStrumEvents,
  computeBeamGroups,
  distributePastedLyrics,
  getChordFretOnString,
  getChordRootString,
  resolveBarTabEvents,
  slotsPerBarFor,
} from './guitar-tab';
import { BUILTIN_GUITAR_SONGS } from './guitar-songs';

describe('guitar-tab engraving helpers', () => {
  test('maps time signatures to eighth-note slot counts and resolves chord root strings', () => {
    expect(slotsPerBarFor('4/4')).toBe(8);
    expect(slotsPerBarFor('3/4')).toBe(6);
    expect(slotsPerBarFor('6/8')).toBe(6);

    expect(getChordRootString('C')).toBe(5);
    expect(getChordRootString('Am')).toBe(5);
    expect(getChordRootString('G')).toBe(6);
    expect(getChordRootString('Em')).toBe(6);
    expect(getChordRootString('F')).toBe(6);
    expect(getChordRootString('Dm7')).toBe(4);
    expect(getChordFretOnString('C', 5)).toBe(3);
    expect(getChordFretOnString('C', 2)).toBe(1);
    expect(getChordFretOnString('G', 6)).toBe(3);
  });

  test('builds arpeggio events with × pluck marks or real fret numbers matching root string', () => {
    const crossEvents = buildArpeggioEvents('G', '5 3 2 3 1 3 2 3', 8);
    expect(crossEvents).toHaveLength(8);
    expect(crossEvents[0]?.notes).toEqual([{ string: 6, fret: 'x' }]);
    expect(crossEvents[1]?.notes).toEqual([{ string: 3, fret: 'x' }]);

    const fretEvents = buildArpeggioEvents('C', '5 3 2 3 1 3 2 3', 8, { useFrets: true });
    expect(fretEvents[0]?.notes).toEqual([{ string: 5, fret: 3 }]);
    expect(fretEvents[2]?.notes).toEqual([{ string: 2, fret: 1 }]);
    expect(fretEvents[4]?.notes).toEqual([{ string: 1, fret: 0 }]);
  });

  test('encodes the folk 4/4 ↓ ↓↑ ↑↓↑ strumming groove accurately across 8 slots', () => {
    const nanfang = BUILTIN_GUITAR_SONGS.find((s) => s.id === 'nanfang-guniang-style')!;
    const events = buildStrumEvents(nanfang.strumSteps, '4/4');
    expect(events.map((e) => `${e.slot}:${e.strum}:${e.duration}`)).toEqual([
      '0:down:quarter',
      '2:down:eighth',
      '3:up:eighth',
      '5:up:eighth',
      '6:down:eighth',
      '7:up:eighth',
    ]);
    expect(events[0]?.accent).toBe(true);
  });

  test('groups adjacent eighth-note beams within each beat boundary', () => {
    const arp = buildArpeggioEvents('C', '5 3 2 3 1 3 2 3', 8);
    expect(computeBeamGroups(arp, '4/4').map((g) => g.slots)).toEqual([
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
    ]);

    const nanfang = BUILTIN_GUITAR_SONGS.find((s) => s.id === 'nanfang-guniang-style')!;
    const chorusStrum = buildStrumEvents(nanfang.strumSteps, '4/4');
    // Slot 5 is an isolated upbeat eighth note; [2,3] and [6,7] are beamed pairs
    expect(computeBeamGroups(chorusStrum, '4/4').map((g) => g.slots)).toEqual([
      [2, 3],
      [6, 7],
    ]);
  });

  test('resolves split-bar chords using each chord root string and distributes pasted lyrics skipping instrumentals', () => {
    const nanfang = BUILTIN_GUITAR_SONGS.find((s) => s.id === 'nanfang-guniang-style')!;
    const verseA = nanfang.sections.find((s) => s.id === 'verse-a')!;
    const splitEvents = resolveBarTabEvents({ chords: ['C', 'G'] }, verseA, nanfang);
    expect(splitEvents[0]?.notes?.[0]?.string).toBe(5);
    expect(splitEvents[4]?.notes?.[0]?.string).toBe(6);

    const pasted = distributePastedLyrics('第一句歌词\n\n第三句歌词\n第四句歌词', nanfang, true);
    expect(pasted.skippedInstrumentalBars).toBe(16); // intro (8) + interlude (4) + outro (4)
    expect(pasted.mappedCount).toBe(3);
    expect(pasted.lyricMap['verse-a:0']).toBe('第一句歌词');
    expect(pasted.lyricMap['verse-a:1']).toBeUndefined();
    expect(pasted.lyricMap['verse-a:2']).toBe('第三句歌词');
    expect(pasted.lyricMap['verse-a:3']).toBe('第四句歌词');
  });

  test('default public-domain 送别 song ships complete TAB notes and beat-aligned lyrics', () => {
    const songbie = BUILTIN_GUITAR_SONGS[0]!;
    expect(songbie.id).toBe('songbie-public-domain');
    const allLyricText = songbie.sections
      .flatMap((sec) => sec.bars)
      .flatMap((bar) => bar.lyrics ?? [])
      .map((s) => s.text)
      .join('');
    expect(allLyricText).toContain('长亭外');
    expect(allLyricText).toContain('古道边');
    expect(allLyricText).toContain('芳草碧连天');
    expect(allLyricText).toContain('天之涯');
    expect(allLyricText).toContain('今宵别梦寒');
    for (const sec of songbie.sections) {
      for (const bar of sec.bars) {
        expect(bar.tab?.length ?? 0).toBeGreaterThanOrEqual(2);
      }
    }
  });
});
