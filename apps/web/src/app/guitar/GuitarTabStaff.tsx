'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { getChordSlotIndex, makeBarLyricKey } from '@/lib/guitar-playback';
import {
  computeBeamGroups,
  isSectionVocal,
  resolveBarTabEvents,
  slotsPerBarFor,
} from '@/lib/guitar-tab';
import type { GuitarBar, GuitarSection, GuitarSong, NextChordInfo, TabEvent } from '@/lib/guitar-types';

const STRING_YS = [14, 26, 38, 50, 62, 74] as const;
const TAB_SVG_HEIGHT = 108;
const STEM_TOP_Y = 79;
const STEM_BOTTOM_Y = 98;
const BEAM_Y = 96;
const HALF_STEM_TOP_Y = 83;

function stringY(stringNum: 1 | 2 | 3 | 4 | 5 | 6): number {
  return STRING_YS[stringNum - 1] ?? STRING_YS[2];
}

function slotCenterPct(slot: number, totalSlots: number): number {
  return ((slot + 0.5) / totalSlots) * 100;
}

function isTrailingPunctuationChar(ch: string): boolean {
  return ch === '，' || ch === '。' || ch === '、' || ch === '！' || ch === '？' || ch === '；';
}

function BarTabSvg({
  bar,
  events,
  song,
  isActiveBar,
  isPlaying,
  isCountIn,
  currentBeat,
  beatsPerBar,
  isSectionEnd,
}: {
  bar: GuitarBar;
  events: readonly TabEvent[];
  song: GuitarSong;
  isActiveBar: boolean;
  isPlaying: boolean;
  isCountIn: boolean;
  currentBeat: number;
  beatsPerBar: number;
  isSectionEnd: boolean;
}) {
  const totalSlots = slotsPerBarFor(song.timeSignature);
  const slotsPerBeat = song.timeSignature === '6/8' ? 1 : 2;
  const beamGroups = useMemo(
    () => computeBeamGroups(events, song.timeSignature),
    [events, song.timeSignature],
  );
  const beamedSlots = useMemo(() => {
    const set = new Set<number>();
    for (const group of beamGroups) {
      for (const s of group.slots) set.add(s);
    }
    return set;
  }, [beamGroups]);

  const beatActiveStartSlot = (currentBeat - 1) * slotsPerBeat;
  const beatActiveEndSlot = beatActiveStartSlot + slotsPerBeat;
  const isLitNow = isActiveBar && isPlaying && !isCountIn;

  const isEventOnCurrentBeat = (slot: number): boolean =>
    isLitNow && slot >= beatActiveStartSlot && slot < beatActiveEndSlot;

  return (
    <svg
      className="guitar-tab-svg"
      width="100%"
      height={TAB_SVG_HEIGHT}
      aria-hidden="true"
      focusable="false"
    >
      {/* 6 horizontal guitar strings: 1 (high e) at top -> 6 (low E) at bottom */}
      {STRING_YS.map((y, idx) => (
        <line
          key={`str-${idx + 1}`}
          x1="0%"
          y1={y}
          x2="100%"
          y2={y}
          className={`guitar-tab-string guitar-tab-string--${idx + 1}`}
        />
      ))}

      {/* Subtle beat tick markers beneath string 6 for rhythm orientation */}
      {Array.from({ length: beatsPerBar }, (_, idx) => {
        if (idx === 0) return null;
        const pct = (idx / beatsPerBar) * 100;
        return (
          <line
            key={`beat-guide-${idx}`}
            x1={`${pct}%`}
            y1={STRING_YS[0]}
            x2={`${pct}%`}
            y2={STRING_YS[5]}
            className="guitar-tab-beat-guide"
          />
        );
      })}

      {/* Section-end inner double barline */}
      {isSectionEnd ? (
        <line
          x1="calc(100% - 4px)"
          y1={STRING_YS[0]}
          x2="calc(100% - 4px)"
          y2={STRING_YS[5]}
          className="guitar-tab-double-bar"
        />
      ) : null}

      {/* Rhythm stems (beneath string 6) */}
      {events.map((event) => {
        const pct = slotCenterPct(event.slot, totalSlots);
        const now = isEventOnCurrentBeat(event.slot);
        const isHalf = event.duration === 'half';
        const isSingleEighth = event.duration === 'eighth' && !beamedSlots.has(event.slot);
        return (
          <g
            key={`stem-${event.slot}`}
            className={`guitar-tab-stem-group${now ? ' is-now' : ''}`}
          >
            <line
              x1={`${pct}%`}
              y1={isHalf ? HALF_STEM_TOP_Y : STEM_TOP_Y}
              x2={`${pct}%`}
              y2={STEM_BOTTOM_Y}
              className="guitar-tab-stem"
            />
            {isHalf ? (
              <svg x={`${pct}%`} y={HALF_STEM_TOP_Y} width="1" height="1" overflow="visible">
                <circle cx="0" cy="-1.2" r="2.35" className="guitar-tab-half-dot" />
              </svg>
            ) : null}
            {isSingleEighth ? (
              <svg x={`${pct}%`} y={STEM_BOTTOM_Y} width="1" height="1" overflow="visible">
                <path
                  d="M 0 0 Q 5.4 -3.2 6.2 -9.5"
                  className="guitar-tab-flag"
                />
              </svg>
            ) : null}
          </g>
        );
      })}

      {/* Horizontal 8th-note beams grouped by beat */}
      {beamGroups.map((group) => {
        const startPct = slotCenterPct(group.startSlot, totalSlots);
        const endPct = slotCenterPct(group.endSlot, totalSlots);
        const now = isEventOnCurrentBeat(group.startSlot);
        return (
          <line
            key={`beam-${group.startSlot}-${group.endSlot}`}
            x1={`${startPct}%`}
            y1={BEAM_Y}
            x2={`${endPct}%`}
            y2={BEAM_Y}
            className={`guitar-tab-beam${now ? ' is-now' : ''}`}
          />
        );
      })}

      {/* Playing marks: strum arrows or fret numbers / × pluck marks */}
      {events.map((event) => {
        const pct = slotCenterPct(event.slot, totalSlots);
        const now = isEventOnCurrentBeat(event.slot);

        if (event.strum) {
          const isDown = event.strum === 'down';
          const shaftTop = isDown ? STRING_YS[0] - 1 : STRING_YS[0] + 4;
          const shaftBottom = isDown ? STRING_YS[5] - 4 : STRING_YS[5] + 1;
          return (
            <g
              key={`strum-${event.slot}`}
              className={`guitar-tab-strum${event.accent ? ' is-accent' : ''}${now ? ' is-now' : ''}`}
            >
              {event.accent ? (
                <text
                  x={`${pct}%`}
                  y="7"
                  textAnchor="middle"
                  className="guitar-tab-accent-mark"
                >
                  &gt;
                </text>
              ) : null}
              <line
                x1={`${pct}%`}
                y1={shaftTop}
                x2={`${pct}%`}
                y2={shaftBottom}
                className="guitar-tab-strum-halo"
              />
              <line
                x1={`${pct}%`}
                y1={shaftTop}
                x2={`${pct}%`}
                y2={shaftBottom}
                className="guitar-tab-strum-shaft"
              />
              <svg
                x={`${pct}%`}
                y={isDown ? STRING_YS[5] - 4 : STRING_YS[0] + 4}
                width="1"
                height="1"
                overflow="visible"
              >
                {isDown ? (
                  <polygon points="-4.2,-1.5 4.2,-1.5 0,5.2" className="guitar-tab-strum-head" />
                ) : (
                  <polygon points="-4.2,1.5 4.2,1.5 0,-5.2" className="guitar-tab-strum-head" />
                )}
              </svg>
            </g>
          );
        }

        if (!event.notes || event.notes.length === 0) return null;
        return (
          <g
            key={`notes-${event.slot}`}
            className={`guitar-tab-notes${now ? ' is-now' : ''}`}
          >
            {event.notes.map((note, noteIdx) => {
              const y = stringY(note.string);
              const isCross = note.fret === 'x';
              const label = isCross ? '×' : String(note.fret);
              return (
                <text
                  key={`${bar.chords[0] ?? ''}-${event.slot}-${note.string}-${noteIdx}`}
                  x={`${pct}%`}
                  y={y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className={`guitar-tab-glyph${isCross ? ' is-cross' : ' is-fret'}${now ? ' is-now' : ''}`}
                >
                  {label}
                </text>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

export function GuitarTabStaff({
  song,
  section,
  sectionStart,
  beatsPerBar,
  bpm,
  isPlaying,
  isCountIn,
  currentBeat,
  activeBarIndex,
  nextInfo,
  lyricMap,
  orderedVocalKeys,
  onSelectBar,
  onSaveBarLyric,
}: {
  song: GuitarSong;
  section: GuitarSection;
  sectionStart: number;
  beatsPerBar: number;
  bpm: number;
  isPlaying: boolean;
  isCountIn: boolean;
  currentBeat: number;
  activeBarIndex: number;
  nextInfo: NextChordInfo | null;
  lyricMap: Record<string, string>;
  orderedVocalKeys: readonly string[];
  onSelectBar: (globalIndex: number) => void;
  onSaveBarLyric: (key: string, value: string) => void;
}) {
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draftValue, setDraftValue] = useState<string>('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const totalSlots = slotsPerBarFor(song.timeSignature);
  const sectionVocal = isSectionVocal(section);
  const beatWidthPct = 100 / beatsPerBar;
  const beatLeftPct = ((Math.max(1, Math.min(beatsPerBar, currentBeat)) - 1) / beatsPerBar) * 100;
  const beatDurationSec = Math.max(0.25, 60 / Math.max(40, bpm));

  useEffect(() => {
    if (editingKey && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingKey]);

  const startInlineEdit = (key: string, initial: string) => {
    setEditingKey(key);
    setDraftValue(initial);
  };

  const commitInlineEdit = (key: string, advanceDir?: 1 | -1) => {
    onSaveBarLyric(key, draftValue.trim());
    if (advanceDir) {
      const idx = orderedVocalKeys.indexOf(key);
      const nextKey = idx >= 0 ? orderedVocalKeys[idx + advanceDir] : undefined;
      if (nextKey) {
        setEditingKey(nextKey);
        setDraftValue(lyricMap[nextKey] ?? '');
        return;
      }
    }
    setEditingKey(null);
  };

  return (
    <div className="guitar-tab-grid">
      {section.bars.map((bar, barInSection) => {
        const globalIndex = sectionStart + barInSection;
        const isActiveBar = globalIndex === activeBarIndex;
        const isNextBar =
          nextInfo !== null &&
          !nextInfo.isWithinSameBar &&
          nextInfo.targetBarIndex === globalIndex &&
          !isActiveBar;
        const activeSlot = isActiveBar
          ? getChordSlotIndex(bar.chords.length, currentBeat, beatsPerBar)
          : -1;
        const isSectionEnd = barInSection === section.bars.length - 1;
        const lyricKey = makeBarLyricKey(section.id, barInSection);
        const userLyric = lyricMap[lyricKey] ?? '';
        const hasBuiltinLyrics = Boolean(bar.lyrics && bar.lyrics.length > 0);
        const showInlineSlot = sectionVocal || Boolean(userLyric);
        const events = resolveBarTabEvents(bar, section, song);
        const isFirstEmptyVocalBar =
          sectionVocal && !hasBuiltinLyrics && !userLyric && barInSection === 0;
        const defaultBuiltinText = bar.lyrics?.map((s) => s.text).join('') ?? '';

        return (
          <div
            key={`${section.id}-${barInSection}`}
            className={[
              'guitar-tab-bar',
              isActiveBar ? 'is-active' : '',
              isNextBar ? 'is-next' : '',
              isSectionEnd ? 'is-section-end' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {/* Interactive measure header + 6-string SVG TAB body */}
            <button
              type="button"
              className="guitar-tab-hit"
              aria-current={isActiveBar ? 'step' : undefined}
              aria-label={`第 ${globalIndex + 1} 小节：${bar.chords.join(' 到 ')}${userLyric ? `，${userLyric}` : defaultBuiltinText ? `，${defaultBuiltinText}` : ''}`}
              onClick={() => onSelectBar(globalIndex)}
            >
              {/* Above staff: bar number, chord symbols aligned by beat, optional quiet cue */}
              <div className="guitar-tab-chords-row">
                <span className="guitar-tab-num" aria-hidden="true">
                  {String(globalIndex + 1).padStart(2, '0')}
                </span>

                <div className="guitar-tab-chords">
                  {bar.chords.map((chord, idx) => {
                    const leftPct = (idx / bar.chords.length) * 100;
                    const slotActive = isActiveBar && activeSlot === idx;
                    return (
                      <strong
                        key={`${chord}-${idx}`}
                        className={`guitar-tab-chord${slotActive ? ' is-slot-active' : ''}`}
                        style={{ left: `${leftPct}%` }}
                      >
                        {chord}
                      </strong>
                    );
                  })}
                </div>

                {bar.cue ? (
                  <span className="guitar-tab-cue" aria-hidden="true">
                    {bar.cue}
                  </span>
                ) : null}
              </div>

              {/* 6-string SVG TAB body with row-start TAB clef & beat-synced sweep playhead */}
              <div className="guitar-tab-staff-wrap">
                <span className="guitar-tab-clef" aria-hidden="true">
                  <i>T</i>
                  <i>A</i>
                  <i>B</i>
                </span>

                <div className="guitar-tab-canvas">
                  {isActiveBar && isPlaying && !isCountIn ? (
                    <span
                      className="guitar-tab-beat-band"
                      style={{
                        left: `${beatLeftPct}%`,
                        width: `${beatWidthPct}%`,
                      }}
                      aria-hidden="true"
                    >
                      <span
                        key={`${globalIndex}-${currentBeat}`}
                        className="guitar-tab-playhead"
                        style={{ animationDuration: `${beatDurationSec}s` }}
                      />
                    </span>
                  ) : null}

                  <BarTabSvg
                    bar={bar}
                    events={events}
                    song={song}
                    isActiveBar={isActiveBar}
                    isPlaying={isPlaying}
                    isCountIn={isCountIn}
                    currentBeat={currentBeat}
                    beatsPerBar={beatsPerBar}
                    isSectionEnd={isSectionEnd}
                  />
                </div>
              </div>
            </button>

            {/* Below staff: aligned lyrics layer (beat-synced public domain OR inline click-to-edit) */}
            <div className="guitar-tab-lyric-zone">
              {editingKey === lyricKey ? (
                <input
                  ref={inputRef}
                  type="text"
                  className="guitar-tab-inline-input"
                  value={draftValue}
                  placeholder="输入本小节歌词…"
                  aria-label={`编辑第 ${globalIndex + 1} 小节歌词`}
                  onChange={(event) => setDraftValue(event.target.value)}
                  onBlur={() => commitInlineEdit(lyricKey)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      commitInlineEdit(lyricKey, 1);
                    } else if (event.key === 'Tab') {
                      event.preventDefault();
                      commitInlineEdit(lyricKey, event.shiftKey ? -1 : 1);
                    } else if (event.key === 'Escape') {
                      event.preventDefault();
                      setEditingKey(null);
                    }
                  }}
                />
              ) : userLyric ? (
                <button
                  type="button"
                  className="guitar-tab-lyric-btn is-filled"
                  onClick={() => startInlineEdit(lyricKey, userLyric)}
                  title="点击修改本小节歌词"
                >
                  <span>{userLyric}</span>
                </button>
              ) : hasBuiltinLyrics ? (
                <button
                  type="button"
                  className="guitar-tab-lyric-aligned"
                  onClick={() => startInlineEdit(lyricKey, defaultBuiltinText)}
                  title="歌词已逐拍对齐，点击可自定义"
                  aria-label={`第 ${globalIndex + 1} 小节歌词：${defaultBuiltinText}，点击编辑`}
                >
                  {bar.lyrics!.map((syllable, idx) => {
                    const pct = slotCenterPct(syllable.slot, totalSlots);
                    const hasPunct =
                      syllable.text.length > 1 &&
                      isTrailingPunctuationChar(syllable.text[syllable.text.length - 1]!);
                    const isLit =
                      isActiveBar &&
                      isPlaying &&
                      !isCountIn &&
                      Math.floor(syllable.slot / (song.timeSignature === '6/8' ? 1 : 2)) + 1 === currentBeat;
                    return (
                      <span
                        key={`${syllable.slot}-${idx}`}
                        className={`guitar-tab-syllable${hasPunct ? ' has-punct' : ''}${isLit ? ' is-now' : ''}`}
                        style={{ left: `${pct}%` }}
                      >
                        {syllable.text}
                      </span>
                    );
                  })}
                </button>
              ) : showInlineSlot ? (
                <button
                  type="button"
                  className={`guitar-tab-lyric-btn is-empty${isFirstEmptyVocalBar ? ' is-hint' : ''}`}
                  onClick={() => startInlineEdit(lyricKey, '')}
                  aria-label={`点击填入第 ${globalIndex + 1} 小节歌词`}
                >
                  <span>{isFirstEmptyVocalBar ? '点此填歌词…' : '填歌词'}</span>
                </button>
              ) : (
                <span className="guitar-tab-lyric-spacer" aria-hidden="true" />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
