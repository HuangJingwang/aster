import { describe, expect, test } from 'vitest';
import {
  BUILTIN_CHORD_NAMES,
  describeChordAccessibility,
  getChordDefinition,
} from './guitar-chords';

const REQUIRED_FOLK_CHORDS = [
  'C',
  'G',
  'Am',
  'Em',
  'F',
  'Dm',
  'Dm7',
  'G7',
  'D',
  'Bm',
  'Em7',
  'A',
  'Asus2',
  'Cadd9',
  'Gsus4',
] as const;

describe('guitar-chords library', () => {
  test('includes every required folk chord with valid 6-string fingerings', () => {
    for (const name of REQUIRED_FOLK_CHORDS) {
      const def = getChordDefinition(name);
      expect(def, `missing chord ${name}`).toBeDefined();
      expect(def!.frets).toHaveLength(6);
      expect(def!.fingers).toHaveLength(6);
    }
  });

  test('validates all built-in chords have consistent barre definitions and fret bounds', () => {
    for (const name of BUILTIN_CHORD_NAMES) {
      const def = getChordDefinition(name)!;
      const baseFret = def.baseFret ?? 1;
      for (const fret of def.frets) {
        if (fret > 0) {
          expect(fret).toBeGreaterThanOrEqual(baseFret);
          expect(fret).toBeLessThanOrEqual(baseFret + 4);
        }
      }
      for (const barre of def.barres ?? []) {
        expect(barre.fret).toBeGreaterThanOrEqual(baseFret);
        expect(barre.fromString).toBeGreaterThanOrEqual(1);
        expect(barre.fromString).toBeLessThanOrEqual(6);
        expect(barre.toString).toBeGreaterThanOrEqual(1);
        expect(barre.toString).toBeLessThanOrEqual(6);
      }
      expect(describeChordAccessibility(def)).toContain(def.name);
    }
  });

  test('marks accurate key fingerings for C, F barre, Dm7, and Bm', () => {
    expect(getChordDefinition('C')?.frets).toEqual([-1, 3, 2, 0, 1, 0]);
    expect(getChordDefinition('F')?.barres?.[0]).toMatchObject({ fret: 1, fromString: 6, toString: 1, finger: 1 });
    expect(getChordDefinition('Dm7')?.barres?.[0]).toMatchObject({ fret: 1, fromString: 2, toString: 1, finger: 1 });
    expect(getChordDefinition('Bm')?.baseFret).toBe(2);
    expect(getChordDefinition('Gsus4')?.frets).toEqual([3, 2, 0, 0, 1, 3]);
    expect(getChordDefinition('UnknownX99')).toBeUndefined();
  });
});
