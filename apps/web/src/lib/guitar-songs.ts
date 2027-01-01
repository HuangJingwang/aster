import { buildArpeggioEvents } from './guitar-tab';
import type { GuitarSong, TabEvent } from './guitar-types';

function arpFrets(chordName: string, pattern: string): readonly TabEvent[] {
  return buildArpeggioEvents(chordName, pattern, 8, { useFrets: true });
}

type StringNum = 1 | 2 | 3 | 4 | 5 | 6;
type BeatStep = StringNum | readonly StringNum[] | { string: StringNum; fret: number | 'x'; technique?: 'H' | 'P' };

function beat16(beat: number, steps: readonly [BeatStep, BeatStep, BeatStep, BeatStep]): readonly TabEvent[] {
  const base = (beat - 1) * 4;
  return steps.map((step, offset) => {
    if (typeof step === 'number') {
      return { slot: base + offset, duration: 'sixteenth', notes: [{ string: step, fret: 'x' }] };
    }
    if ('string' in step) {
      return {
        slot: base + offset,
        duration: 'sixteenth',
        notes: [{ string: step.string, fret: step.fret }],
        ...(step.technique ? { technique: step.technique } : {}),
      };
    }
    return { slot: base + offset, duration: 'sixteenth', notes: step.map((s) => ({ string: s, fret: 'x' as const })) };
  });
}

function bar16(...beats: readonly (readonly TabEvent[])[]): readonly TabEvent[] {
  return beats.flat();
}

/**
 * 《送别》 — 公版经典吉他弹唱完整示范曲
 * 词：李叔同（1880–1942） / 曲：John Pond Ordway（1824–1880）
 * 调性：C 大调（Capo 0）· 主旋律音域 C3（5弦3品）– C4（2弦1品），开放把位零横按。
 */
const SONGBIE_SONG: GuitarSong = {
  id: 'songbie-public-domain',
  title: '《送别》 · 弹唱六线谱示范',
  subtitle: '公版经典民谣 · C 大调开放把位旋律分解 + 逐拍歌词对齐',
  artistHint: '词：李叔同 · 曲：J.P. Ordway（无变调夹）',
  keyLabel: 'C 大调（Capo 0）',
  capo: 0,
  bpm: 72,
  timeSignature: '4/4',
  pickingPattern: '5 3 2 3 1 3 2 3',
  strummingPattern: '↓  ·  ↓  ↓↑',
  strumSteps: [
    { label: '↓', direction: 'down', beat: 1, accent: true },
    { label: '·', direction: 'rest', beat: 2 },
    { label: '↓', direction: 'down', beat: 3 },
    { label: '↓', direction: 'down', beat: 4 },
    { label: '↑', direction: 'up', beat: 4 },
  ],
  practiceNote:
    '第一把位即可完整弹出主旋律：长音轻托根音，切分处的八分音符保持放松连贯；先跟打点器 66 BPM 慢弹一遍。',
  sections: [
    {
      id: 'sb-intro',
      label: '前奏',
      feel: '分解引子 · 5 3 2 3 1 3 2 3',
      mode: 'melody',
      hasLyrics: false,
      bars: [
        { chords: ['C'], cue: '轻起', tab: arpFrets('C', '5 3 2 3 1 3 2 3') },
        { chords: ['Fmaj7'], cue: '柔和展开', tab: arpFrets('Fmaj7', '4 3 2 3 1 3 2 3') },
        { chords: ['Am'], cue: '呼吸', tab: arpFrets('Am', '5 3 2 3 1 3 2 3') },
        { chords: ['G'], cue: '准备进唱', tab: arpFrets('G', '6 3 2 3 1 3 2 3') },
      ],
    },
    {
      id: 'sb-verse',
      label: '主歌',
      feel: '低音根音 + 主旋律（0–3 品开放把位）',
      mode: 'melody',
      hasLyrics: true,
      bars: [
        // 长(5) 亭(3-5) 外(1')
        {
          chords: ['C'],
          tab: [
            { slot: 0, duration: 'quarter', notes: [{ string: 5, fret: 3 }, { string: 3, fret: 0 }] },
            { slot: 2, duration: 'eighth', notes: [{ string: 4, fret: 2 }] },
            { slot: 3, duration: 'eighth', notes: [{ string: 3, fret: 0 }] },
            { slot: 4, duration: 'quarter', notes: [{ string: 5, fret: 3 }, { string: 2, fret: 1 }] },
            { slot: 6, duration: 'quarter', notes: [{ string: 3, fret: 0 }] },
          ],
          lyrics: [
            { slot: 0, text: '长' },
            { slot: 2, text: '亭' },
            { slot: 4, text: '外，' },
          ],
        },
        // 古(6) 道(1') 边(5)
        {
          chords: ['F', 'C'],
          tab: [
            { slot: 0, duration: 'quarter', notes: [{ string: 4, fret: 3 }, { string: 3, fret: 2 }] },
            { slot: 2, duration: 'quarter', notes: [{ string: 2, fret: 1 }] },
            { slot: 4, duration: 'half', notes: [{ string: 5, fret: 3 }, { string: 3, fret: 0 }] },
          ],
          lyrics: [
            { slot: 0, text: '古' },
            { slot: 2, text: '道' },
            { slot: 4, text: '边，' },
          ],
        },
        // 芳(5) 草(1-2) 碧(3) 连(2-1)
        {
          chords: ['C', 'Am'],
          tab: [
            { slot: 0, duration: 'quarter', notes: [{ string: 5, fret: 3 }, { string: 3, fret: 0 }] },
            { slot: 2, duration: 'eighth', notes: [{ string: 5, fret: 3 }] },
            { slot: 3, duration: 'eighth', notes: [{ string: 4, fret: 0 }] },
            { slot: 4, duration: 'quarter', notes: [{ string: 5, fret: 0 }, { string: 4, fret: 2 }] },
            { slot: 6, duration: 'eighth', notes: [{ string: 4, fret: 0 }] },
            { slot: 7, duration: 'eighth', notes: [{ string: 5, fret: 3 }] },
          ],
          lyrics: [
            { slot: 0, text: '芳' },
            { slot: 2, text: '草' },
            { slot: 4, text: '碧' },
            { slot: 6, text: '连' },
          ],
        },
        // 天(2 - - -)
        {
          chords: ['G'],
          tab: [
            { slot: 0, duration: 'quarter', notes: [{ string: 6, fret: 3 }, { string: 4, fret: 0 }] },
            { slot: 2, duration: 'quarter', notes: [{ string: 3, fret: 0 }] },
            { slot: 4, duration: 'quarter', notes: [{ string: 2, fret: 0 }] },
            { slot: 6, duration: 'quarter', notes: [{ string: 3, fret: 0 }] },
          ],
          lyrics: [{ slot: 0, text: '天。' }],
        },
        // 晚(5) 风(3) 拂(5) 柳(1')
        {
          chords: ['C'],
          tab: [
            { slot: 0, duration: 'quarter', notes: [{ string: 5, fret: 3 }, { string: 3, fret: 0 }] },
            { slot: 2, duration: 'eighth', notes: [{ string: 4, fret: 2 }] },
            { slot: 3, duration: 'eighth', notes: [{ string: 3, fret: 0 }] },
            { slot: 4, duration: 'quarter', notes: [{ string: 5, fret: 3 }, { string: 2, fret: 1 }] },
            { slot: 6, duration: 'quarter', notes: [{ string: 2, fret: 0 }] },
          ],
          lyrics: [
            { slot: 0, text: '晚' },
            { slot: 2, text: '风' },
            { slot: 3, text: '拂' },
            { slot: 4, text: '柳' },
          ],
        },
        // 笛(6) 声(1') 残(5)
        {
          chords: ['F', 'C'],
          tab: [
            { slot: 0, duration: 'quarter', notes: [{ string: 4, fret: 3 }, { string: 3, fret: 2 }] },
            { slot: 2, duration: 'quarter', notes: [{ string: 2, fret: 1 }] },
            { slot: 4, duration: 'half', notes: [{ string: 5, fret: 3 }, { string: 3, fret: 0 }] },
          ],
          lyrics: [
            { slot: 0, text: '笛' },
            { slot: 2, text: '声' },
            { slot: 4, text: '残，' },
          ],
        },
        // 夕(5) 阳(2) 山(3) 外(4)
        {
          chords: ['C', 'Dm7'],
          tab: [
            { slot: 0, duration: 'quarter', notes: [{ string: 5, fret: 3 }, { string: 3, fret: 0 }] },
            { slot: 2, duration: 'quarter', notes: [{ string: 4, fret: 0 }] },
            { slot: 4, duration: 'quarter', notes: [{ string: 4, fret: 2 }] },
            { slot: 6, duration: 'quarter', notes: [{ string: 4, fret: 3 }] },
          ],
          lyrics: [
            { slot: 0, text: '夕' },
            { slot: 2, text: '阳' },
            { slot: 4, text: '山' },
            { slot: 6, text: '外' },
          ],
        },
        // 山(7, -> 1)
        {
          chords: ['G7', 'C'],
          tab: [
            { slot: 0, duration: 'half', notes: [{ string: 5, fret: 2 }] },
            { slot: 4, duration: 'quarter', notes: [{ string: 5, fret: 3 }, { string: 3, fret: 0 }] },
            { slot: 6, duration: 'quarter', notes: [{ string: 2, fret: 1 }] },
          ],
          lyrics: [{ slot: 0, text: '山。' }],
        },
      ],
    },
    {
      id: 'sb-chorus',
      label: '副歌',
      feel: '情绪抬起 · 轻扣根音与高音',
      mode: 'melody',
      hasLyrics: true,
      bars: [
        // 天(6) 之(1') 涯(1')
        {
          chords: ['F'],
          tab: [
            { slot: 0, duration: 'quarter', notes: [{ string: 4, fret: 3 }, { string: 3, fret: 2 }] },
            { slot: 2, duration: 'quarter', notes: [{ string: 2, fret: 1 }] },
            { slot: 4, duration: 'half', notes: [{ string: 4, fret: 3 }, { string: 2, fret: 1 }] },
          ],
          lyrics: [
            { slot: 0, text: '天' },
            { slot: 2, text: '之' },
            { slot: 4, text: '涯，' },
          ],
        },
        // 地(7) 之(6-7) 角(1')
        {
          chords: ['G', 'C'],
          tab: [
            { slot: 0, duration: 'quarter', notes: [{ string: 6, fret: 3 }, { string: 2, fret: 0 }] },
            { slot: 2, duration: 'eighth', notes: [{ string: 3, fret: 2 }] },
            { slot: 3, duration: 'eighth', notes: [{ string: 2, fret: 0 }] },
            { slot: 4, duration: 'half', notes: [{ string: 5, fret: 3 }, { string: 2, fret: 1 }] },
          ],
          lyrics: [
            { slot: 0, text: '地' },
            { slot: 2, text: '之' },
            { slot: 4, text: '角，' },
          ],
        },
        // 知(6-7) 交(1'-6) 半(5) 零(3) 落(1)
        {
          chords: ['F', 'C'],
          tab: [
            { slot: 0, duration: 'eighth', notes: [{ string: 4, fret: 3 }, { string: 3, fret: 2 }] },
            { slot: 1, duration: 'eighth', notes: [{ string: 2, fret: 0 }] },
            { slot: 2, duration: 'eighth', notes: [{ string: 2, fret: 1 }] },
            { slot: 3, duration: 'eighth', notes: [{ string: 3, fret: 2 }] },
            { slot: 4, duration: 'eighth', notes: [{ string: 5, fret: 3 }, { string: 3, fret: 0 }] },
            { slot: 5, duration: 'eighth', notes: [{ string: 4, fret: 2 }] },
            { slot: 6, duration: 'quarter', notes: [{ string: 5, fret: 3 }] },
          ],
          lyrics: [
            { slot: 0, text: '知' },
            { slot: 2, text: '交' },
            { slot: 4, text: '半' },
            { slot: 5, text: '零' },
            { slot: 6, text: '落' },
          ],
        },
        // 延音(2 - - -)
        {
          chords: ['G'],
          tab: [
            { slot: 0, duration: 'quarter', notes: [{ string: 6, fret: 3 }, { string: 4, fret: 0 }] },
            { slot: 2, duration: 'quarter', notes: [{ string: 3, fret: 0 }] },
            { slot: 4, duration: 'quarter', notes: [{ string: 2, fret: 0 }] },
            { slot: 6, duration: 'quarter', notes: [{ string: 3, fret: 0 }] },
          ],
          lyrics: [{ slot: 0, text: '—' }],
        },
      ],
    },
    {
      id: 'sb-outro',
      label: '尾句',
      feel: '渐慢收束 · 最后一小节轻扫 C',
      mode: 'melody',
      hasLyrics: true,
      bars: [
        // 一(5) 壶(3) 浊(5) 酒(1')
        {
          chords: ['C'],
          tab: [
            { slot: 0, duration: 'quarter', notes: [{ string: 5, fret: 3 }, { string: 3, fret: 0 }] },
            { slot: 2, duration: 'eighth', notes: [{ string: 4, fret: 2 }] },
            { slot: 3, duration: 'eighth', notes: [{ string: 3, fret: 0 }] },
            { slot: 4, duration: 'quarter', notes: [{ string: 5, fret: 3 }, { string: 2, fret: 1 }] },
            { slot: 6, duration: 'quarter', notes: [{ string: 2, fret: 0 }] },
          ],
          lyrics: [
            { slot: 0, text: '一' },
            { slot: 2, text: '壶' },
            { slot: 3, text: '浊' },
            { slot: 4, text: '酒' },
          ],
        },
        // 尽(6) 余(1') 欢(5)
        {
          chords: ['F', 'C'],
          tab: [
            { slot: 0, duration: 'quarter', notes: [{ string: 4, fret: 3 }, { string: 3, fret: 2 }] },
            { slot: 2, duration: 'quarter', notes: [{ string: 2, fret: 1 }] },
            { slot: 4, duration: 'half', notes: [{ string: 5, fret: 3 }, { string: 3, fret: 0 }] },
          ],
          lyrics: [
            { slot: 0, text: '尽' },
            { slot: 2, text: '余' },
            { slot: 4, text: '欢，' },
          ],
        },
        // 今(5) 宵(2) 别(3) 梦(4)
        {
          chords: ['C', 'Dm7'],
          tab: [
            { slot: 0, duration: 'quarter', notes: [{ string: 5, fret: 3 }, { string: 3, fret: 0 }] },
            { slot: 2, duration: 'quarter', notes: [{ string: 4, fret: 0 }] },
            { slot: 4, duration: 'quarter', notes: [{ string: 4, fret: 2 }] },
            { slot: 6, duration: 'quarter', notes: [{ string: 4, fret: 3 }] },
          ],
          lyrics: [
            { slot: 0, text: '今' },
            { slot: 2, text: '宵' },
            { slot: 4, text: '别' },
            { slot: 6, text: '梦' },
          ],
        },
        // 寒(7, -> 1) + 轻扫收束
        {
          chords: ['G7', 'C'],
          tab: [
            { slot: 0, duration: 'half', notes: [{ string: 5, fret: 2 }] },
            { slot: 4, duration: 'half', strum: 'down', accent: true },
          ],
          lyrics: [{ slot: 0, text: '寒。' }],
        },
      ],
    },
  ],
};

/**
 * 《南方姑娘》 — 对照 B 站 UP 主「革命吉他」附谱教学视频（BV1TV4y147T7 · 15.6 万播放）逐小节重编
 * 调性：原调 F 大调，选调 C 调指法，变调夹夹 5 品（Capo 5），4/4 拍，约 64 BPM
 * 织体：全程 16 分音符分解指弹（无扫弦），含 2 弦击/钩弦加花与 G 和弦上行琶音滚奏收束
 * 版权合规：不包含第三方受版权保护歌词，保留谱下本地编辑与整段粘贴自动对齐功能
 */
const NANFANG_SONG: GuitarSong = {
  id: 'nanfang-guniang-style',
  title: '《南方姑娘》· B站革命吉他版',
  subtitle: '对照 B 站革命吉他 BV1TV4y147T7（15.6万播放）· 原调 F / 选调 C 指法 Capo 5',
  artistHint: '变调夹 5 品 · 原调 F / 选调 C 指法 · 革命吉他编配',
  keyLabel: '选调 C（Capo 5 = 原调 F）',
  capo: 5,
  bpm: 64,
  timeSignature: '4/4',
  pickingPattern: '5 4 3 4 · 5 4 3 2 · 6 4 3 2',
  strummingPattern: '无扫弦（全程 16 分分解）',
  strumSteps: [],
  practiceNote:
    '对照 B 站 UP 主「革命吉他」《【吉他教学】附谱赵雷〈南方姑娘〉吉他弹唱教学》（BV1TV4y147T7，15.6 万播放）：原调 F（C 调指法夹 5 品），全曲仅用 C / Em / Am / G / Fmaj7 / Dm7 / Gsus4 七个和弦，无扫弦，全程 16 分音符分解。Fmaj7 可拇指扣 6 弦 1 品（或大横按），Gsus4 为 320013；注意主歌 B 末小节与副歌 G 的 2 弦 3 品旋律加花，以及尾奏的 2 弦击弦（H）与副歌末钩弦（P）。',
  sections: [
    {
      id: 'intro-a',
      label: '前奏 A（引子）',
      feel: '16 分轻柔内声部分解 · 5 4 3 4 / 6 4 3 4（Em 仍走 5 弦低音）',
      mode: 'melody',
      tabResolution: 16,
      hasLyrics: false,
      bars: [
        {
          chords: ['C'],
          cue: '5 4 3 4 ×4',
          tab: bar16(beat16(1, [5, 4, 3, 4]), beat16(2, [5, 4, 3, 4]), beat16(3, [5, 4, 3, 4]), beat16(4, [5, 4, 3, 4])),
        },
        {
          chords: ['Em'],
          cue: '5 弦低音过渡',
          tab: bar16(beat16(1, [5, 4, 3, 4]), beat16(2, [5, 4, 3, 4]), beat16(3, [5, 4, 3, 4]), beat16(4, [5, 4, 3, 4])),
        },
        {
          chords: ['Am'],
          cue: '5 4 3 4 ×4',
          tab: bar16(beat16(1, [5, 4, 3, 4]), beat16(2, [5, 4, 3, 4]), beat16(3, [5, 4, 3, 4]), beat16(4, [5, 4, 3, 4])),
        },
        {
          chords: ['G'],
          cue: '6 4 3 4 ×4',
          tab: bar16(beat16(1, [6, 4, 3, 4]), beat16(2, [6, 4, 3, 4]), beat16(3, [6, 4, 3, 4]), beat16(4, [6, 4, 3, 4])),
        },
      ],
    },
    {
      id: 'intro-b',
      label: '前奏 B（哼唱引子）',
      feel: '展开到 2 弦 · 5 4 3 2 · 5 4 3 4 交替两遍，末小节上行琶音滚奏 ↑',
      mode: 'melody',
      tabResolution: 16,
      hasLyrics: false,
      bars: [
        {
          chords: ['C'],
          tab: bar16(beat16(1, [5, 4, 3, 2]), beat16(2, [5, 4, 3, 4]), beat16(3, [5, 4, 3, 2]), beat16(4, [5, 4, 3, 4])),
        },
        {
          chords: ['Em'],
          tab: bar16(beat16(1, [5, 4, 3, 2]), beat16(2, [5, 4, 3, 4]), beat16(3, [5, 4, 3, 2]), beat16(4, [5, 4, 3, 4])),
        },
        {
          chords: ['Am'],
          tab: bar16(beat16(1, [5, 4, 3, 2]), beat16(2, [5, 4, 3, 4]), beat16(3, [5, 4, 3, 2]), beat16(4, [5, 4, 3, 4])),
        },
        {
          chords: ['G'],
          tab: bar16(beat16(1, [6, 4, 3, 2]), beat16(2, [6, 4, 3, 4]), beat16(3, [6, 4, 3, 2]), beat16(4, [6, 4, 3, 4])),
        },
        {
          chords: ['C'],
          cue: '反复一遍',
          tab: bar16(beat16(1, [5, 4, 3, 2]), beat16(2, [5, 4, 3, 4]), beat16(3, [5, 4, 3, 2]), beat16(4, [5, 4, 3, 4])),
        },
        {
          chords: ['Em'],
          tab: bar16(beat16(1, [5, 4, 3, 2]), beat16(2, [5, 4, 3, 4]), beat16(3, [5, 4, 3, 2]), beat16(4, [5, 4, 3, 4])),
        },
        {
          chords: ['Am'],
          tab: bar16(beat16(1, [5, 4, 3, 2]), beat16(2, [5, 4, 3, 4]), beat16(3, [5, 4, 3, 2]), beat16(4, [5, 4, 3, 4])),
        },
        {
          chords: ['G'],
          cue: '琶音滚奏 ↑ 进主歌',
          tab: [
            ...beat16(1, [6, 4, 3, 2]),
            ...beat16(2, [6, 4, 3, 4]),
            { slot: 8, duration: 'quarter', strum: 'roll', accent: true },
            { slot: 12, duration: 'quarter', rest: true },
          ],
        },
      ],
    },
    {
      id: 'verse-a',
      label: '主歌 A',
      feel: '每小节 2 个和弦 · T 4 3 2 ×2，Em 与 Gsus4 末拍走 1 2 3 4 下行',
      mode: 'melody',
      tabResolution: 16,
      hasLyrics: true,
      bars: [
        {
          chords: ['C', 'G'],
          chordBeats: [1, 3],
          tab: bar16(beat16(1, [5, 4, 3, 2]), beat16(2, [5, 4, 3, 2]), beat16(3, [6, 4, 3, 2]), beat16(4, [6, 4, 3, 2])),
        },
        {
          chords: ['Am', 'Em'],
          chordBeats: [1, 3],
          cue: '末拍 1 2 3 4',
          tab: bar16(beat16(1, [5, 4, 3, 2]), beat16(2, [5, 4, 3, 2]), beat16(3, [6, 4, 3, 2]), beat16(4, [1, 2, 3, 4])),
        },
        {
          chords: ['Fmaj7', 'C'],
          chordBeats: [1, 3],
          cue: 'Fmaj7 6弦1品',
          tab: bar16(beat16(1, [6, 4, 3, 2]), beat16(2, [6, 4, 3, 2]), beat16(3, [5, 4, 3, 2]), beat16(4, [5, 4, 3, 2])),
        },
        {
          chords: ['Dm7', 'Gsus4'],
          chordBeats: [1, 3],
          cue: 'Gsus4 · 320013',
          tab: bar16(beat16(1, [4, 3, 2, 1]), beat16(2, [4, 3, 2, 1]), beat16(3, [6, 4, 3, 2]), beat16(4, [1, 2, 3, 4])),
        },
      ],
    },
    {
      id: 'verse-b',
      label: '主歌 B',
      feel: '末小节转 Dm7(1拍) G(1拍) C(2拍)，2 弦 3 品加花接副歌',
      mode: 'melody',
      tabResolution: 16,
      hasLyrics: true,
      bars: [
        {
          chords: ['C', 'G'],
          chordBeats: [1, 3],
          tab: bar16(beat16(1, [5, 4, 3, 2]), beat16(2, [5, 4, 3, 2]), beat16(3, [6, 4, 3, 2]), beat16(4, [6, 4, 3, 2])),
        },
        {
          chords: ['Am', 'Em'],
          chordBeats: [1, 3],
          tab: bar16(beat16(1, [5, 4, 3, 2]), beat16(2, [5, 4, 3, 2]), beat16(3, [6, 4, 3, 2]), beat16(4, [1, 2, 3, 4])),
        },
        {
          chords: ['Fmaj7', 'C'],
          chordBeats: [1, 3],
          tab: bar16(beat16(1, [6, 4, 3, 2]), beat16(2, [6, 4, 3, 2]), beat16(3, [5, 4, 3, 2]), beat16(4, [5, 4, 3, 2])),
        },
        {
          chords: ['Dm7', 'G', 'C'],
          chordBeats: [1, 2, 3],
          cue: '2弦3品进副歌',
          tab: bar16(
            beat16(1, [4, 3, 2, 1]),
            beat16(2, [6, 4, 3, 2]),
            beat16(3, [5, 4, 3, { string: 2, fret: 3 }]),
            beat16(4, [5, 4, 3, 2]),
          ),
        },
      ],
    },
    {
      id: 'chorus',
      label: '副歌',
      feel: '全程分解指弹（无扫弦）· Fmaj7(1拍) G(1拍) C(2拍) 推动',
      mode: 'melody',
      tabResolution: 16,
      hasLyrics: true,
      bars: [
        {
          chords: ['Fmaj7', 'G', 'C'],
          chordBeats: [1, 2, 3],
          tab: bar16(beat16(1, [6, 4, 3, 2]), beat16(2, [6, 4, 3, 2]), beat16(3, [5, 4, 3, 2]), beat16(4, [5, 4, 3, 2])),
        },
        {
          chords: ['Fmaj7', 'G', 'C'],
          chordBeats: [1, 2, 3],
          tab: bar16(beat16(1, [6, 4, 3, 2]), beat16(2, [6, 4, 3, 2]), beat16(3, [5, 4, 3, 2]), beat16(4, [5, 4, 3, 2])),
        },
        {
          chords: ['Fmaj7', 'G', 'C'],
          chordBeats: [1, 2, 3],
          tab: bar16(beat16(1, [6, 4, 3, 2]), beat16(2, [6, 4, 3, 2]), beat16(3, [5, 4, 3, 2]), beat16(4, [5, 4, 3, 2])),
        },
        {
          chords: ['Fmaj7'],
          cue: '停顿留白',
          tab: [
            ...beat16(1, [6, 4, 3, 2]),
            ...beat16(2, [6, 4, 3, 2]),
            { slot: 8, duration: 'quarter', notes: [{ string: 6, fret: 'x' }] },
            { slot: 12, duration: 'quarter', rest: true },
          ],
        },
        {
          chords: ['G'],
          cue: '2弦3品旋律音',
          tab: bar16(
            beat16(1, [6, 4, 3, 2]),
            beat16(2, [6, 4, 3, { string: 2, fret: 3 }]),
            beat16(3, [6, 4, 3, 2]),
            beat16(4, [6, 4, 3, 2]),
          ),
        },
        {
          chords: ['C', 'G'],
          chordBeats: [1, 3],
          tab: bar16(beat16(1, [5, 4, 3, 2]), beat16(2, [5, 4, 3, 2]), beat16(3, [6, 4, 3, 2]), beat16(4, [6, 4, 3, 2])),
        },
        {
          chords: ['Fmaj7', 'G', 'C'],
          chordBeats: [1, 2, 3],
          tab: bar16(beat16(1, [6, 4, 3, 2]), beat16(2, [6, 4, 3, 2]), beat16(3, [5, 4, 3, 2]), beat16(4, [5, 4, 3, 2])),
        },
        {
          chords: ['C', 'G'],
          chordBeats: [1, 3],
          tab: bar16(beat16(1, [5, 4, 3, 2]), beat16(2, [5, 4, 3, 2]), beat16(3, [6, 4, 3, 2]), beat16(4, [6, 4, 3, 2])),
        },
        {
          chords: ['Fmaj7'],
          tab: bar16(beat16(1, [6, 4, 3, 2]), beat16(2, [6, 4, 3, 2]), beat16(3, [6, 4, 3, 2]), beat16(4, [6, 4, 3, 2])),
        },
        {
          chords: ['G'],
          cue: '2弦 P 1→0 钩弦',
          tab: [
            ...beat16(1, [6, 4, 3, 2]),
            ...beat16(2, [6, 4, 3, 2]),
            { slot: 8, duration: 'quarter', notes: [{ string: 1, fret: 'x' }] },
            { slot: 12, duration: 'eighth', rest: true },
            { slot: 14, duration: 'sixteenth', notes: [{ string: 2, fret: 1 }], technique: 'P' },
            { slot: 15, duration: 'sixteenth', notes: [{ string: 2, fret: 0 }] },
          ],
        },
      ],
    },
    {
      id: 'outro',
      label: '尾奏（含击弦加花）',
      feel: '双音起拍 + 2 弦 H 1-3-1 / H 0-1-0 + G 琶音滚奏 ↑ 收束',
      mode: 'melody',
      tabResolution: 16,
      hasLyrics: false,
      bars: [
        {
          chords: ['C'],
          cue: '2弦 H 1-3-1',
          tab: [
            ...beat16(1, [[5, 2], 4, 3, 2]),
            ...beat16(2, [5, 4, 3, 4]),
            ...beat16(3, [5, 4, 3, 2]),
            { slot: 12, duration: 'eighth', notes: [{ string: 2, fret: 'x' }] },
            { slot: 13, duration: 'sixteenth', notes: [{ string: 2, fret: 1 }] },
            { slot: 14, duration: 'sixteenth', notes: [{ string: 2, fret: 3 }], technique: 'H' },
            { slot: 15, duration: 'sixteenth', notes: [{ string: 2, fret: 1 }] },
          ],
        },
        {
          chords: ['Em'],
          cue: '2弦 H 0-1-0',
          tab: [
            ...beat16(1, [[6, 2], 4, 3, 2]),
            ...beat16(2, [6, 4, 3, 4]),
            ...beat16(3, [6, 4, 3, 2]),
            { slot: 12, duration: 'eighth', notes: [{ string: 2, fret: 'x' }] },
            { slot: 13, duration: 'sixteenth', notes: [{ string: 2, fret: 0 }] },
            { slot: 14, duration: 'sixteenth', notes: [{ string: 2, fret: 1 }], technique: 'H' },
            { slot: 15, duration: 'sixteenth', notes: [{ string: 2, fret: 0 }] },
          ],
        },
        {
          chords: ['Fmaj7'],
          cue: '1弦0 · 3弦2',
          tab: [
            ...beat16(1, [[6, 2], 4, 3, 1]),
            ...beat16(2, [6, 4, 3, 4]),
            ...beat16(3, [6, 4, 3, 1]),
            { slot: 12, duration: 'eighth', notes: [{ string: 1, fret: 0 }] },
            { slot: 14, duration: 'eighth', notes: [{ string: 3, fret: 2 }] },
          ],
        },
        {
          chords: ['G'],
          cue: '琶音滚奏 ↑ 收束',
          tab: [
            ...beat16(1, [[6, 2], 4, 3, 1]),
            ...beat16(2, [6, 4, 3, 4]),
            { slot: 8, duration: 'quarter', strum: 'roll', accent: true },
            { slot: 12, duration: 'quarter', rest: true },
          ],
        },
      ],
    },
  ],
};

export const BUILTIN_GUITAR_SONGS: readonly GuitarSong[] = [
  SONGBIE_SONG,
  NANFANG_SONG,
  {
    id: 'c-canon-drill',
    title: 'C 大调卡农 · 换和弦基础练习',
    subtitle: '1-5-6-3-4-1-4-5 经典循环与 G/B 转位低音下行',
    artistHint: '无变调夹 · 适合热身与节拍感训练',
    keyLabel: 'C 大调（Capo 0）',
    capo: 0,
    bpm: 76,
    timeSignature: '4/4',
    pickingPattern: '5 3 2 3 1 3 2 3',
    strummingPattern: '↓  ·  ↓  ↓↑',
    strumSteps: [
      { label: '↓', direction: 'down', beat: 1, accent: true },
      { label: '·', direction: 'rest', beat: 2 },
      { label: '↓', direction: 'down', beat: 3 },
      { label: '↓', direction: 'down', beat: 4 },
      { label: '↑', direction: 'up', beat: 4 },
    ],
    practiceNote:
      '第一遍只练第 1 拍下扫踩准重音；稳定后切换 8 分分解，尽量提前半拍抬起手指准备下一个根音。',
    sections: [
      {
        id: 'canon-base',
        label: '基础循环',
        feel: '每拍稳踩 · 先求不断拍',
        mode: 'strum',
        hasLyrics: false,
        bars: [
          { chords: ['C'], cue: 'I' },
          { chords: ['G'], cue: 'V' },
          { chords: ['Am'], cue: 'vi' },
          { chords: ['Em'], cue: 'iii' },
          { chords: ['F'], cue: 'IV' },
          { chords: ['C'], cue: 'I' },
          { chords: ['F'], cue: 'IV' },
          { chords: ['G'], cue: 'V' },
        ],
      },
      {
        id: 'canon-passing',
        label: '进阶变体（低音下行）',
        feel: 'C → G/B → Am 顺阶低音',
        mode: 'arpeggio',
        hasLyrics: false,
        bars: [
          { chords: ['C'] },
          { chords: ['G/B'], cue: '5 弦 2 品' },
          { chords: ['Am'] },
          { chords: ['Em'] },
          { chords: ['F'] },
          { chords: ['C'] },
          { chords: ['Dm7'], cue: 'ii7' },
          { chords: ['G7'], cue: 'V7' },
        ],
      },
    ],
  },
  {
    id: 'g-ballad-voicings',
    title: 'G 大调抒情走向 · 锚指换和弦练习',
    subtitle: 'Em7 / Cadd9 / Asus2 / Bm / D 开放共鸣色彩练习',
    artistHint: '无变调夹 · 锻炼无名指锚点与小横按',
    keyLabel: 'G 大调（Capo 0）',
    capo: 0,
    bpm: 82,
    timeSignature: '4/4',
    pickingPattern: '6 3 2 3 1 2 3 2',
    strummingPattern: '↓  ↓↑  ↑↓↑',
    strumSteps: [
      { label: '↓', direction: 'down', beat: 1, accent: true },
      { label: '↓', direction: 'down', beat: 2 },
      { label: '↑', direction: 'up', beat: 2 },
      { label: '↑', direction: 'up', beat: 3 },
      { label: '↓', direction: 'down', beat: 4 },
      { label: '↑', direction: 'up', beat: 4 },
    ],
    practiceNote:
      'G / Em7 / Cadd9 / D 切换时尽量让无名指留在 2 弦 3 品做锚点；段落 B 加入 Bm 练习 2 品小横按稳定性。',
    sections: [
      {
        id: 'g-open',
        label: '主段 A（开放锚指）',
        feel: '保留 2 弦 3 品锚点',
        mode: 'arpeggio',
        hasLyrics: false,
        bars: [
          { chords: ['G'] },
          { chords: ['Em7'] },
          { chords: ['Cadd9'] },
          { chords: ['D'] },
        ],
      },
      {
        id: 'g-bridge',
        label: '过渡段 B（含 Bm / Asus2）',
        feel: '练稳 Bm → Em7 与 A 推 D',
        mode: 'strum',
        hasLyrics: false,
        bars: [
          { chords: ['Bm'], cue: '2 品横按' },
          { chords: ['Em7'] },
          { chords: ['Cadd9'] },
          { chords: ['D'] },
          { chords: ['Asus2'], cue: '呼吸感' },
          { chords: ['A'] },
          { chords: ['D'], cue: '回属和弦' },
          { chords: ['G'], cue: '稳落' },
        ],
      },
    ],
  },
];
