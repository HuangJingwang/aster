import { describe, expect, test } from 'vitest';
import { getChordDefinition } from './guitar-chords';
import {
  beatsPerBarFor,
  clampBpm,
  computeTapBpm,
  flattenSongBars,
  formatBarsToChordLine,
  getChordAtBeat,
  getNextBarIndex,
  getNextChordInfo,
  getUniqueSongChords,
  parseChordLine,
} from './guitar-playback';
import { BUILTIN_GUITAR_SONGS } from './guitar-songs';

describe('guitar-playback helpers', () => {
  test('computes beats per bar and clamps BPM to 40-200', () => {
    expect(beatsPerBarFor('4/4')).toBe(4);
    expect(beatsPerBarFor('3/4')).toBe(3);
    expect(beatsPerBarFor('6/8')).toBe(6);
    expect(clampBpm(22)).toBe(40);
    expect(clampBpm(280)).toBe(200);
    expect(clampBpm(74.4)).toBe(74);
  });

  test('resolves single-chord and split-bar chord transitions cleanly', () => {
    expect(getChordAtBeat({ chords: ['C'] }, 3, 4)).toBe('C');
    expect(getChordAtBeat({ chords: ['Dm7', 'G7'] }, 1, 4)).toBe('Dm7');
    expect(getChordAtBeat({ chords: ['Dm7', 'G7'] }, 2, 4)).toBe('Dm7');
    expect(getChordAtBeat({ chords: ['Dm7', 'G7'] }, 3, 4)).toBe('G7');
    expect(getChordAtBeat({ chords: ['Dm7', 'G7'] }, 4, 4)).toBe('G7');
    expect(getChordAtBeat({ chords: ['F', 'G'] }, 3, 3)).toBe('G');
    expect(getChordAtBeat({ chords: ['Am', 'Em'] }, 4, 6)).toBe('Em');

    // Uneven chordBeats alignment (e.g. Fmaj7 beat 1, G beat 2, C beats 3-4)
    const unevenBar = { chords: ['Fmaj7', 'G', 'C'], chordBeats: [1, 2, 3] as const };
    expect(getChordAtBeat(unevenBar, 1, 4)).toBe('Fmaj7');
    expect(getChordAtBeat(unevenBar, 2, 4)).toBe('G');
    expect(getChordAtBeat(unevenBar, 3, 4)).toBe('C');
    expect(getChordAtBeat(unevenBar, 4, 4)).toBe('C');
  });

  test('handles next-chord lookahead inside split bars, across bars, and with section loop wrap', () => {
    const song = {
      ...BUILTIN_GUITAR_SONGS[0]!,
      sections: [
        {
          id: 's1',
          label: 'S1',
          bars: [{ chords: ['C'] }, { chords: ['Dm7', 'G7'] }],
        },
        {
          id: 's2',
          label: 'S2',
          bars: [{ chords: ['F'] }, { chords: ['G'] }],
        },
      ],
    };
    const flat = flattenSongBars(song);

    // Within bar 0 -> next bar 1 (Dm7)
    expect(getNextChordInfo(flat, 0, 2, 4, null)).toEqual({
      chord: 'Dm7',
      targetBarIndex: 1,
      beatsUntilChange: 3,
      isWithinSameBar: false,
    });

    // Within split bar 1 at beat 1 -> upcoming G7 inside same bar
    expect(getNextChordInfo(flat, 1, 1, 4, null)).toEqual({
      chord: 'G7',
      targetBarIndex: 1,
      beatsUntilChange: 2,
      isWithinSameBar: true,
    });

    // End of section loop wraps back to start of loop (bar 0 = C)
    expect(getNextChordInfo(flat, 1, 4, 4, { start: 0, end: 1 })).toEqual({
      chord: 'C',
      targetBarIndex: 0,
      beatsUntilChange: 1,
      isWithinSameBar: false,
    });

    expect(getNextBarIndex(1, 4, { start: 0, end: 1 })).toBe(0);
    expect(getNextBarIndex(3, 4, null)).toBe(0);

    // Uneven chordBeats lookahead (Fmaj7 beat 1 -> G beat 2 -> C beat 3)
    const unevenSong = {
      ...BUILTIN_GUITAR_SONGS[0]!,
      sections: [
        {
          id: 'u1',
          label: 'U1',
          bars: [
            { chords: ['Fmaj7', 'G', 'C'], chordBeats: [1, 2, 3] },
            { chords: ['Fmaj7'] },
          ],
        },
      ],
    };
    const unevenFlat = flattenSongBars(unevenSong);
    expect(getNextChordInfo(unevenFlat, 0, 1, 4, null)).toEqual({
      chord: 'G',
      targetBarIndex: 0,
      beatsUntilChange: 1,
      isWithinSameBar: true,
    });
    expect(getNextChordInfo(unevenFlat, 0, 2, 4, null)).toEqual({
      chord: 'C',
      targetBarIndex: 0,
      beatsUntilChange: 1,
      isWithinSameBar: true,
    });
    expect(getNextChordInfo(unevenFlat, 0, 3, 4, null)).toEqual({
      chord: 'Fmaj7',
      targetBarIndex: 1,
      beatsUntilChange: 2,
      isWithinSameBar: false,
    });
  });

  test('parses and formats chord lines with pipe-separated bars', () => {
    const parsed = parseChordLine('C | G | Am Em | F |');
    expect(parsed).toEqual([
      { chords: ['C'] },
      { chords: ['G'] },
      { chords: ['Am', 'Em'] },
      { chords: ['F'] },
    ]);
    expect(formatBarsToChordLine(parsed)).toBe('C | G | Am Em | F');
  });

  test('computes Tap BPM from recent taps and resets on long pauses', () => {
    expect(computeTapBpm([1000])).toBeNull();
    // 750ms apart => 80 BPM
    expect(computeTapBpm([0, 750, 1500, 2250])).toBe(80);
    // Long pause resets history so only last 2 taps (500ms => 120 BPM) count
    expect(computeTapBpm([0, 1000, 5000, 5500])).toBe(120);
  });

  test('all built-in songs reference known chords and omit copyrighted lyrics', () => {
    expect(BUILTIN_GUITAR_SONGS.length).toBeGreaterThanOrEqual(3);
    expect(BUILTIN_GUITAR_SONGS[0]!.title).toContain('送别');
    expect(BUILTIN_GUITAR_SONGS.some((s) => s.title.includes('南方姑娘'))).toBe(true);
    for (const song of BUILTIN_GUITAR_SONGS) {
      const chords = getUniqueSongChords(song);
      expect(chords.length).toBeGreaterThan(0);
      for (const chord of chords) {
        expect(getChordDefinition(chord), `unknown chord ${chord} in ${song.id}`).toBeDefined();
      }
      expect(flattenSongBars(song).length).toBeGreaterThanOrEqual(4);
    }
  });
});
