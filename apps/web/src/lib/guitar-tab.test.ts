import { describe, expect, test } from 'vitest';
import {
  buildArpeggioEvents,
  buildStrumEvents,
  computeBeamGroups,
  computeSecondaryBeamGroups,
  distributePastedLyrics,
  getChordFretOnString,
  getChordRootString,
  resolveBarTabEvents,
  slotsPerBarFor,
} from './guitar-tab';
import { BUILTIN_GUITAR_SONGS } from './guitar-songs';

describe('guitar-tab engraving helpers', () => {
  test('maps time signatures to eighth-note and sixteenth-note slot counts and resolves chord root strings', () => {
    expect(slotsPerBarFor('4/4')).toBe(8);
    expect(slotsPerBarFor('4/4', 16)).toBe(16);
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
    const ballad = BUILTIN_GUITAR_SONGS.find((s) => s.id === 'g-ballad-voicings')!;
    const events = buildStrumEvents(ballad.strumSteps, '4/4');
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

  test('groups adjacent eighth-note and sixteenth-note beams within each beat boundary', () => {
    const arp = buildArpeggioEvents('C', '5 3 2 3 1 3 2 3', 8);
    expect(computeBeamGroups(arp, '4/4').map((g) => g.slots)).toEqual([
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
    ]);

    const ballad = BUILTIN_GUITAR_SONGS.find((s) => s.id === 'g-ballad-voicings')!;
    const chorusStrum = buildStrumEvents(ballad.strumSteps, '4/4');
    // Slot 5 is an isolated upbeat eighth note; [2,3] and [6,7] are beamed pairs
    expect(computeBeamGroups(chorusStrum, '4/4').map((g) => g.slots)).toEqual([
      [2, 3],
      [6, 7],
    ]);

    const nanfang = BUILTIN_GUITAR_SONGS.find((s) => s.id === 'nanfang-guniang-style')!;
    const introFirst = nanfang.sections.find((s) => s.id === 'intro-a')!.bars[0]!.tab!;
    expect(computeBeamGroups(introFirst, '4/4', 16).map((g) => g.slots)).toEqual([
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [8, 9, 10, 11],
      [12, 13, 14, 15],
    ]);
    expect(computeSecondaryBeamGroups(introFirst, '4/4', 16).map((g) => g.slots)).toEqual([
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [8, 9, 10, 11],
      [12, 13, 14, 15],
    ]);
  });

  test('resolves split-bar chords and distributes pasted lyrics skipping all 16 instrumental bars of 南方姑娘', () => {
    const nanfang = BUILTIN_GUITAR_SONGS.find((s) => s.id === 'nanfang-guniang-style')!;
    const ballad = BUILTIN_GUITAR_SONGS.find((s) => s.id === 'g-ballad-voicings')!;
    const gOpen = ballad.sections.find((s) => s.id === 'g-open')!;
    const splitEvents = resolveBarTabEvents({ chords: ['C', 'G'] }, gOpen, ballad);
    expect(splitEvents[0]?.notes?.[0]?.string).toBe(5);
    expect(splitEvents[4]?.notes?.[0]?.string).toBe(6);

    const pasted = distributePastedLyrics('第一句歌词\n\n第三句歌词\n第四句歌词', nanfang, true);
    expect(pasted.skippedInstrumentalBars).toBe(16); // intro-a (4) + intro-b (8) + outro (4)
    expect(pasted.mappedCount).toBe(3);
    expect(pasted.lyricMap['verse-a:0']).toBe('第一句歌词');
    expect(pasted.lyricMap['verse-a:1']).toBeUndefined();
    expect(pasted.lyricMap['verse-a:2']).toBe('第三句歌词');
    expect(pasted.lyricMap['verse-a:3']).toBe('第四句歌词');
  });

  test('南方姑娘 matches Bilibili BV1TV4y147T7 (革命吉他) structure, chords, capo, BPM, and omits copyrighted lyrics', () => {
    const nanfang = BUILTIN_GUITAR_SONGS.find((s) => s.id === 'nanfang-guniang-style')!;
    expect(nanfang.subtitle).toContain('BV1TV4y147T7');
    expect(nanfang.subtitle).toContain('革命吉他');
    expect(nanfang.capo).toBe(5);
    expect(nanfang.bpm).toBe(64);
    expect(nanfang.strumSteps).toHaveLength(0);
    expect(nanfang.sections.map((s) => s.id)).toEqual([
      'intro-a',
      'intro-b',
      'verse-a',
      'verse-b',
      'chorus',
      'outro',
    ]);

    const chords = new Set(nanfang.sections.flatMap((s) => s.bars.flatMap((b) => b.chords)));
    expect([...chords].sort()).toEqual(['Am', 'C', 'Dm7', 'Em', 'Fmaj7', 'G', 'Gsus4']);

    // Intro A is C | Em | Am | G, 16th-note picking (Em starts on string 5 in this arrangement)
    const introA = nanfang.sections.find((s) => s.id === 'intro-a')!;
    expect(introA.bars.map((b) => b.chords[0])).toEqual(['C', 'Em', 'Am', 'G']);
    expect(introA.bars[1]!.tab![0]!.notes).toEqual([{ string: 5, fret: 'x' }]);
    expect(introA.bars[3]!.tab![0]!.notes).toEqual([{ string: 6, fret: 'x' }]);

    // Chorus starts with three bars of Fmaj7(1) G(2) C(3-4)
    const chorus = nanfang.sections.find((s) => s.id === 'chorus')!;
    expect(chorus.bars).toHaveLength(10);
    expect(chorus.bars[0]!.chords).toEqual(['Fmaj7', 'G', 'C']);
    expect(chorus.bars[0]!.chordBeats).toEqual([1, 2, 3]);
    expect(chorus.bars[9]!.tab!.some((e) => e.technique === 'P')).toBe(true);

    // Ensure no copyrighted lyric text is embedded anywhere
    const serialized = JSON.stringify(nanfang);
    expect(serialized).not.toContain('北方的村庄');
    expect(serialized).not.toContain('她的话不多');
    expect(serialized).not.toContain('你是否习惯');
    expect(serialized).not.toContain('日子过得就像');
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
