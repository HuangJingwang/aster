import type { ChordDefinition } from './guitar-types';

const CHORD_LIST: readonly ChordDefinition[] = [
  {
    name: 'C',
    fullName: 'C 大三和弦',
    frets: [-1, 3, 2, 0, 1, 0],
    fingers: [0, 3, 2, 0, 1, 0],
    tip: '根音在 5 弦，分解先弹 5 弦。',
  },
  {
    name: 'G',
    fullName: 'G 大三和弦',
    frets: [3, 2, 0, 0, 0, 3],
    fingers: [2, 1, 0, 0, 0, 3],
    tip: '民谣常用 2-1-3 指法，也可改用 3-2-4 方便切 C。',
  },
  {
    name: 'Am',
    fullName: 'A 小三和弦',
    frets: [-1, 0, 2, 2, 1, 0],
    fingers: [0, 0, 2, 3, 1, 0],
    tip: '从 C 切 Am 只需无名指移到 3 弦 2 品。',
  },
  {
    name: 'Em',
    fullName: 'E 小三和弦',
    frets: [0, 2, 2, 0, 0, 0],
    fingers: [0, 2, 3, 0, 0, 0],
    tip: '根音在 6 弦，注意指尖立起避免碰响 3 弦。',
  },
  {
    name: 'F',
    fullName: 'F 大三和弦',
    frets: [1, 3, 3, 2, 1, 1],
    fingers: [1, 3, 4, 2, 1, 1],
    barres: [{ fret: 1, fromString: 6, toString: 1, finger: 1 }],
    tip: '大横按吃力时，可先用 Fmaj7（×33210）过渡。',
  },
  {
    name: 'Fmaj7',
    fullName: 'F 大七和弦',
    frets: [-1, -1, 3, 2, 1, 0],
    fingers: [0, 0, 3, 2, 1, 0],
    tip: '开放色彩柔和，适合抒情主歌代替大横按 F；《南方姑娘》原谱可用拇指扣 6 弦 1 品（133210）弹低音。',
  },
  {
    name: 'Dm',
    fullName: 'D 小三和弦',
    frets: [-1, -1, 0, 2, 3, 1],
    fingers: [0, 0, 0, 2, 3, 1],
    tip: '根音在 4 弦，避开 5、6 弦。',
  },
  {
    name: 'Dm7',
    fullName: 'D 小七和弦',
    frets: [-1, -1, 0, 2, 1, 1],
    fingers: [0, 0, 0, 2, 1, 1],
    barres: [{ fret: 1, fromString: 2, toString: 1, finger: 1 }],
    tip: '食指小横按 1、2 弦 1 品，接 G 或 G7 很顺滑。',
  },
  {
    name: 'G7',
    fullName: 'G 属七和弦',
    frets: [3, 2, 0, 0, 0, 1],
    fingers: [3, 2, 0, 0, 0, 1],
    tip: '收束回到 C 的经典属七张力。',
  },
  {
    name: 'D',
    fullName: 'D 大三和弦',
    frets: [-1, -1, 0, 2, 3, 2],
    fingers: [0, 0, 0, 1, 3, 2],
    tip: '根音在 4 弦，拇指轻靠琴颈上沿止音 6 弦。',
  },
  {
    name: 'Bm',
    fullName: 'B 小三和弦',
    frets: [-1, 2, 4, 4, 3, 2],
    fingers: [0, 1, 3, 4, 2, 1],
    baseFret: 2,
    barres: [{ fret: 2, fromString: 5, toString: 1, finger: 1 }],
    tip: '2 品横按 5 根弦；食指稍侧一点更容易压实。',
  },
  {
    name: 'Em7',
    fullName: 'E 小七和弦',
    frets: [0, 2, 2, 0, 3, 0],
    fingers: [0, 1, 2, 0, 3, 0],
    tip: '2 弦 3 品保留 D 音，和 G / Cadd9 切换极稳。',
  },
  {
    name: 'A',
    fullName: 'A 大三和弦',
    frets: [-1, 0, 2, 2, 2, 0],
    fingers: [0, 0, 1, 2, 3, 0],
    tip: '三根手指紧凑贴在 2 品，1 弦留空弦。',
  },
  {
    name: 'Asus2',
    fullName: 'A 挂二和弦',
    frets: [-1, 0, 2, 2, 0, 0],
    fingers: [0, 0, 1, 2, 0, 0],
    tip: '开放通透，常用来在 A 和 D 之间制造呼吸感。',
  },
  {
    name: 'Asus4',
    fullName: 'A 挂四和弦',
    frets: [-1, 0, 2, 2, 3, 0],
    fingers: [0, 0, 1, 2, 4, 0],
    tip: '接回 A 时只需松开 2 弦 3 品。',
  },
  {
    name: 'Cadd9',
    fullName: 'C 加九和弦',
    frets: [-1, 3, 2, 0, 3, 3],
    fingers: [0, 2, 1, 0, 3, 4],
    tip: '与 G 大调套组共用无名指/小指锚点，换指极快。',
  },
  {
    name: 'Cmaj7',
    fullName: 'C 大七和弦',
    frets: [-1, 3, 2, 0, 0, 0],
    fingers: [0, 3, 2, 0, 0, 0],
    tip: '从 C 抬起食指即可，尾奏常用。',
  },
  {
    name: 'Am7',
    fullName: 'A 小七和弦',
    frets: [-1, 0, 2, 0, 1, 0],
    fingers: [0, 0, 2, 0, 1, 0],
    tip: '松开 Am 无名指即可，适合轻柔分解。',
  },
  {
    name: 'G/B',
    fullName: 'G/B 转位和弦',
    frets: [-1, 2, 0, 0, 0, 3],
    fingers: [0, 1, 0, 0, 0, 3],
    tip: '低音下行 C → B → A 的经典经过和弦。',
  },
  {
    name: 'C/G',
    fullName: 'C/G 转位和弦',
    frets: [3, 3, 2, 0, 1, 0],
    fingers: [3, 4, 2, 0, 1, 0],
    tip: '在 C 基础上低音加 6 弦 3 品，音色更厚实。',
  },
  {
    name: 'E',
    fullName: 'E 大三和弦',
    frets: [0, 2, 2, 1, 0, 0],
    fingers: [0, 2, 3, 1, 0, 0],
    tip: '与 Am 手型完全一致，整体高移一根弦。',
  },
  {
    name: 'E7',
    fullName: 'E 属七和弦',
    frets: [0, 2, 0, 1, 0, 0],
    fingers: [0, 2, 0, 1, 0, 0],
    tip: '过渡到 Am 时情绪推进很自然。',
  },
  {
    name: 'D7',
    fullName: 'D 属七和弦',
    frets: [-1, -1, 0, 2, 1, 2],
    fingers: [0, 0, 0, 2, 1, 3],
    tip: 'G 大调尾段回到 G 的经典属七。',
  },
  {
    name: 'Dsus4',
    fullName: 'D 挂四和弦',
    frets: [-1, -1, 0, 2, 3, 3],
    fingers: [0, 0, 0, 1, 3, 4],
    tip: 'D 和弦上加小指按 1 弦 3 品。',
  },
  {
    name: 'Gsus4',
    fullName: 'G 挂四和弦',
    frets: [3, 2, 0, 0, 1, 3],
    fingers: [3, 2, 0, 0, 1, 4],
    tip: '革命吉他《南方姑娘》常用指型：G 和弦上补食指按 2 弦 1 品，用于主歌尾拍过渡。',
  },
  {
    name: 'A7',
    fullName: 'A 属七和弦',
    frets: [-1, 0, 2, 0, 2, 0],
    fingers: [0, 0, 2, 0, 3, 0],
    tip: '轻盈属七，适合接到 D 或 Dm。',
  },
  {
    name: 'C7',
    fullName: 'C 属七和弦',
    frets: [-1, 3, 2, 3, 1, 0],
    fingers: [0, 3, 2, 4, 1, 0],
    tip: '在 C 和弦上小指补 3 弦 3 品，推向 F。',
  },
  {
    name: 'B7',
    fullName: 'B 属七和弦',
    frets: [-1, 2, 1, 2, 0, 2],
    fingers: [0, 2, 1, 3, 0, 4],
    tip: 'E 小调经典属七，连回 Em 很有张力。',
  },
  {
    name: 'F#m',
    fullName: 'F# 小三和弦',
    frets: [2, 4, 4, 2, 2, 2],
    fingers: [1, 3, 4, 1, 1, 1],
    baseFret: 2,
    barres: [{ fret: 2, fromString: 6, toString: 1, finger: 1 }],
    tip: '2 品大横按，手型同 Em 平行移动两品。',
  },
  {
    name: 'Fm',
    fullName: 'F 小三和弦',
    frets: [1, 3, 3, 1, 1, 1],
    fingers: [1, 3, 4, 1, 1, 1],
    barres: [{ fret: 1, fromString: 6, toString: 1, finger: 1 }],
    tip: '松开 F 的中指，制造温暖的小调收束色彩。',
  },
];

export const CHORD_LIBRARY: Readonly<Record<string, ChordDefinition>> = Object.fromEntries(
  CHORD_LIST.map((chord) => [chord.name, chord]),
);

export const BUILTIN_CHORD_NAMES: readonly string[] = CHORD_LIST.map((chord) => chord.name);

export function getChordDefinition(name: string): ChordDefinition | undefined {
  const trimmed = name.trim();
  if (!trimmed) return undefined;
  return CHORD_LIBRARY[trimmed];
}

export function describeChordAccessibility(chord: ChordDefinition): string {
  const parts = chord.frets.map((fret, index) => {
    const stringNumber = 6 - index;
    if (fret === -1) return `${stringNumber}弦闷音`;
    if (fret === 0) return `${stringNumber}弦空弦`;
    const finger = chord.fingers[index];
    return `${stringNumber}弦${fret}品${finger ? `${finger}指` : ''}`;
  });
  return `${chord.name} 和弦（${chord.fullName}）：${parts.join('，')}`;
}
