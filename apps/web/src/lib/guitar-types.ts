export type TimeSignature = '4/4' | '3/4' | '6/8';

export type StringFret = -1 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type FingerNumber = 0 | 1 | 2 | 3 | 4;

export interface ChordBarre {
  fret: number;
  /** Low E = 6, High e = 1 */
  fromString: 1 | 2 | 3 | 4 | 5 | 6;
  toString: 1 | 2 | 3 | 4 | 5 | 6;
  finger: 1 | 2 | 3 | 4;
}

export interface ChordDefinition {
  name: string;
  fullName: string;
  /** Ordered from string 6 (low E) to string 1 (high e). -1 = muted, 0 = open. */
  frets: readonly [StringFret, StringFret, StringFret, StringFret, StringFret, StringFret];
  /** Finger numbers aligned with `frets` (0 = none/open/muted). */
  fingers: readonly [FingerNumber, FingerNumber, FingerNumber, FingerNumber, FingerNumber, FingerNumber];
  /** Lowest fret shown in the diagram window (1 displays the nut). */
  baseFret?: number;
  barres?: readonly ChordBarre[];
  /** Optional concise beginner tip or alternative voicing note. */
  tip?: string;
}

export type TabDuration = 'sixteenth' | 'eighth' | 'quarter' | 'half';

export interface TabNote {
  /** 1 = high e (top line), 6 = low E (bottom line). */
  string: 1 | 2 | 3 | 4 | 5 | 6;
  /** Numeric fret (0 = open) or 'x' for arpeggio pluck mark. */
  fret: number | 'x';
}

export interface TabEvent {
  /** 0-based column index inside the bar (0..7 for 4/4 eighth grid, 0..15 for 4/4 sixteenth grid). */
  slot: number;
  duration: TabDuration;
  notes?: readonly TabNote[];
  strum?: 'down' | 'up' | 'roll';
  rest?: boolean;
  technique?: 'H' | 'P';
  accent?: boolean;
}

export interface BarLyricSyllable {
  /** 0-based eighth-note column index this syllable aligns beneath. */
  slot: number;
  text: string;
}

export interface GuitarBar {
  /** One chord for full bar, or two+ chords aligned evenly or by `chordBeats`. */
  chords: string[];
  /** Optional 1-based start beat for each chord in `chords` (e.g. [1, 2, 3] for Fmaj7 G C). */
  chordBeats?: readonly number[];
  /** Optional built-in structural cue (non-copyrighted, e.g. '分解收束', '换低音根音'). */
  cue?: string;
  /** Optional TAB column resolution for 4/4 bars (default 8 = eighth-note grid; 16 = sixteenth-note grid). */
  tabResolution?: 8 | 16;
  /** Explicit 6-string TAB notation events; synthesized from chords when omitted. */
  tab?: readonly TabEvent[];
  /** Public-domain beat-aligned lyric syllables shown beneath the TAB staff. */
  lyrics?: readonly BarLyricSyllable[];
}

export interface GuitarSection {
  id: string;
  label: string;
  /** Optional short right-hand guidance for this section (e.g. '轻扫 ↓ ↓↑ ↑↓↑'). */
  feel?: string;
  /** Default TAB engraving mode for bars without explicit `tab`. */
  mode?: 'arpeggio' | 'strum' | 'melody';
  /** Default TAB column resolution for 4/4 bars in this section. */
  tabResolution?: 8 | 16;
  /** Whether empty bars expose clean inline editable lyric slots right under the TAB. */
  hasLyrics?: boolean;
  bars: GuitarBar[];
}

export interface StrumStep {
  label: string;
  direction?: 'down' | 'up' | 'rest';
  /** 1-based beat index this step starts on (used for visual highlight). */
  beat: number;
  accent?: boolean;
}

export interface GuitarSong {
  id: string;
  title: string;
  subtitle: string;
  artistHint?: string;
  keyLabel: string;
  capo: number;
  bpm: number;
  timeSignature: TimeSignature;
  /** Short picking string pattern like '5 3 2 3 1 3 2 3'. */
  pickingPattern: string;
  /** Short strumming arrows like '↓ ↓↑ ↑↓↑'. */
  strummingPattern: string;
  strumSteps: StrumStep[];
  practiceNote: string;
  sections: GuitarSection[];
  isCustom?: boolean;
  /** Default lyric/note placeholders saved by user locally (never copyrighted defaults). */
  updatedAt?: string;
}

export interface FlatBarEntry {
  globalIndex: number;
  sectionId: string;
  sectionLabel: string;
  sectionIndex: number;
  barInSection: number;
  bar: GuitarBar;
}

export interface NextChordInfo {
  chord: string;
  targetBarIndex: number;
  beatsUntilChange: number;
  isWithinSameBar: boolean;
}

export interface GuitarLocalData {
  /** Keyed by `${songId}:${sectionId}:${barInSection}` -> user-typed personal lyric or cue. */
  lyricsBySong: Record<string, Record<string, string>>;
  customSongs: GuitarSong[];
}
