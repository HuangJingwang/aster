'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronDown, ClipboardPaste, Edit3, Plus, Repeat, RotateCcw } from 'lucide-react';
import { getChordDefinition } from '@/lib/guitar-chords';
import {
  beatsPerBarFor,
  clampBpm,
  computeTapBpm,
  flattenSongBars,
  getChordAtBeat,
  getNextBarIndex,
  getNextChordInfo,
  getUniqueSongChords,
} from '@/lib/guitar-playback';
import { getTargetLyricBars } from '@/lib/guitar-tab';
import { BUILTIN_GUITAR_SONGS } from '@/lib/guitar-songs';
import { loadGuitarLocalData, saveGuitarLocalData } from '@/lib/guitar-storage';
import type { GuitarLocalData, GuitarSong, TimeSignature } from '@/lib/guitar-types';
import { MetronomeEngine, type MetronomeTickEvent } from '@/lib/metronome-engine';
import { GuitarChordDiagram } from './GuitarChordDiagram';
import { GuitarMetronomeBar } from './GuitarMetronomeBar';
import { GuitarScoreEditor } from './GuitarScoreEditor';
import { GuitarTabStaff } from './GuitarTabStaff';

function shortSongTitle(title: string): string {
  return title.replace(/\s*·\s*.*$/, '');
}

export function GuitarPracticeApp() {
  const [localData, setLocalData] = useState<GuitarLocalData>({ lyricsBySong: {}, customSongs: [] });
  const [selectedSongId, setSelectedSongId] = useState<string>(BUILTIN_GUITAR_SONGS[0]!.id);
  const [bpm, setBpm] = useState<number>(BUILTIN_GUITAR_SONGS[0]!.bpm);
  const [timeSignature, setTimeSignature] = useState<TimeSignature>(BUILTIN_GUITAR_SONGS[0]!.timeSignature);
  const [countInEnabled, setCountInEnabled] = useState<boolean>(false);
  const [autoAdvance, setAutoAdvance] = useState<boolean>(true);
  const [muted, setMuted] = useState<boolean>(false);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentBeat, setCurrentBeat] = useState<number>(1);
  const [isCountIn, setIsCountIn] = useState<boolean>(false);
  const [activeBarIndex, setActiveBarIndex] = useState<number>(0);
  const [loopSectionId, setLoopSectionId] = useState<string | null>(null);
  const [previewChord, setPreviewChord] = useState<string | null>(null);
  const [allChordsOpen, setAllChordsOpen] = useState<boolean>(false);
  const [songMenuOpen, setSongMenuOpen] = useState<boolean>(false);

  const [editorOpen, setEditorOpen] = useState<boolean>(false);
  const [editorTab, setEditorTab] = useState<'paste' | 'lyrics' | 'custom'>('paste');
  const [editingSong, setEditingSong] = useState<GuitarSong | null>(null);
  const [lyricResetNonce, setLyricResetNonce] = useState<number>(0);

  const tapHistoryRef = useRef<number[]>([]);
  const engineRef = useRef<MetronomeEngine | null>(null);
  const songPickerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setLocalData(loadGuitarLocalData());
  }, []);

  useEffect(() => {
    if (!songMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (songPickerRef.current && !songPickerRef.current.contains(event.target as Node)) {
        setSongMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSongMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [songMenuOpen]);

  const allSongs = useMemo<GuitarSong[]>(
    () => [...BUILTIN_GUITAR_SONGS, ...localData.customSongs],
    [localData.customSongs],
  );

  const activeSong = useMemo<GuitarSong>(
    () => allSongs.find((song) => song.id === selectedSongId) ?? BUILTIN_GUITAR_SONGS[0]!,
    [allSongs, selectedSongId],
  );

  const flatBars = useMemo(() => flattenSongBars(activeSong), [activeSong]);
  const uniqueChords = useMemo(() => getUniqueSongChords(activeSong), [activeSong]);
  const orderedVocalKeys = useMemo(
    () => getTargetLyricBars(activeSong, true).map((target) => target.key),
    [activeSong],
  );
  const beatsPerBar = beatsPerBarFor(timeSignature);

  const sectionRanges = useMemo(() => {
    const map = new Map<string, { start: number; end: number }>();
    for (const entry of flatBars) {
      const existing = map.get(entry.sectionId);
      if (!existing) {
        map.set(entry.sectionId, { start: entry.globalIndex, end: entry.globalIndex });
      } else {
        existing.end = entry.globalIndex;
      }
    }
    return map;
  }, [flatBars]);

  const loopRange = loopSectionId ? sectionRanges.get(loopSectionId) ?? null : null;
  const safeActiveBarIndex = Math.max(0, Math.min(flatBars.length - 1, activeBarIndex));
  const activeBarEntry = flatBars[safeActiveBarIndex];
  const activeBarLyricMap = localData.lyricsBySong[activeSong.id] ?? {};

  const activeChord =
    (!isPlaying && previewChord) ||
    getChordAtBeat(activeBarEntry?.bar, currentBeat, beatsPerBar) ||
    uniqueChords[0] ||
    '';

  const nextInfo = useMemo(
    () => getNextChordInfo(flatBars, safeActiveBarIndex, currentBeat, beatsPerBar, loopRange),
    [flatBars, safeActiveBarIndex, currentBeat, beatsPerBar, loopRange],
  );

  const activeChordDef = getChordDefinition(activeChord);
  const nextChordDef = nextInfo ? getChordDefinition(nextInfo.chord) : undefined;

  const playbackRef = useRef({
    autoAdvance,
    totalBars: flatBars.length,
    loopRange,
  });
  playbackRef.current = { autoAdvance, totalBars: flatBars.length, loopRange };

  const handleTick = useCallback((event: MetronomeTickEvent) => {
    setIsCountIn(event.isCountIn);
    setCurrentBeat(event.beat);
    if (event.barTransition && playbackRef.current.autoAdvance) {
      setActiveBarIndex((prev) =>
        getNextBarIndex(prev, playbackRef.current.totalBars, playbackRef.current.loopRange),
      );
    }
  }, []);

  useEffect(() => {
    const engine = new MetronomeEngine({
      bpm,
      timeSignature,
      countIn: countInEnabled,
      muted,
      onTick: handleTick,
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Initialize once; dynamic options are pushed via updateOptions below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handleTick]);

  useEffect(() => {
    engineRef.current?.updateOptions({
      bpm,
      timeSignature,
      countIn: countInEnabled,
      muted,
    });
  }, [bpm, timeSignature, countInEnabled, muted]);

  const stopMetronome = useCallback(() => {
    engineRef.current?.stop();
    setIsPlaying(false);
    setIsCountIn(false);
  }, []);

  const togglePlay = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.getRunning()) {
      stopMetronome();
      return;
    }
    setPreviewChord(null);
    setIsPlaying(true);
    setIsCountIn(countInEnabled);
    setCurrentBeat(1);
    void engine.start();
  }, [countInEnabled, stopMetronome]);

  const handleSelectSong = useCallback(
    (song: GuitarSong) => {
      stopMetronome();
      setSelectedSongId(song.id);
      setBpm(song.bpm);
      setTimeSignature(song.timeSignature);
      setActiveBarIndex(0);
      setCurrentBeat(1);
      setLoopSectionId(null);
      setPreviewChord(null);
      setAllChordsOpen(false);
      setSongMenuOpen(false);
    },
    [stopMetronome],
  );

  const handleResetPosition = useCallback(() => {
    const startBar = loopRange ? loopRange.start : 0;
    setActiveBarIndex(startBar);
    setCurrentBeat(1);
    setPreviewChord(null);
  }, [loopRange]);

  const handleToggleSectionLoop = useCallback(
    (sectionId: string) => {
      if (loopSectionId === sectionId) {
        setLoopSectionId(null);
        return;
      }
      setLoopSectionId(sectionId);
      const range = sectionRanges.get(sectionId);
      if (range && (safeActiveBarIndex < range.start || safeActiveBarIndex > range.end)) {
        setActiveBarIndex(range.start);
        setCurrentBeat(1);
      }
    },
    [loopSectionId, sectionRanges, safeActiveBarIndex],
  );

  const handleTapTempo = useCallback(() => {
    const now = performance.now();
    const history = tapHistoryRef.current;
    if (history.length > 0 && now - history[history.length - 1]! > 2200) {
      history.length = 0;
    }
    history.push(now);
    const nextBpm = computeTapBpm(history);
    if (nextBpm !== null) setBpm(nextBpm);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (editorOpen) return;
      if (event.code !== 'Space' && event.key !== ' ') return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        tag === 'button' ||
        tag === 'a' ||
        tag === 'summary' ||
        target?.isContentEditable
      ) {
        return;
      }
      event.preventDefault();
      togglePlay();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editorOpen, togglePlay]);

  const persistLocalData = useCallback((next: GuitarLocalData) => {
    setLocalData(next);
    saveGuitarLocalData(next);
  }, []);

  const handleSaveLyrics = useCallback(
    (songId: string, nextMap: Record<string, string>) => {
      persistLocalData({
        ...localData,
        lyricsBySong: { ...localData.lyricsBySong, [songId]: nextMap },
      });
      setLyricResetNonce((n) => n + 1);
    },
    [localData, persistLocalData],
  );

  const handleSaveBarLyric = useCallback(
    (key: string, value: string) => {
      const currentMap = { ...(localData.lyricsBySong[activeSong.id] ?? {}) };
      if (value) {
        currentMap[key] = value;
      } else {
        delete currentMap[key];
      }
      persistLocalData({
        ...localData,
        lyricsBySong: { ...localData.lyricsBySong, [activeSong.id]: currentMap },
      });
    },
    [activeSong.id, localData, persistLocalData],
  );

  const handleClearLyrics = useCallback(
    (songId: string) => {
      const nextLyrics = { ...localData.lyricsBySong };
      delete nextLyrics[songId];
      persistLocalData({ ...localData, lyricsBySong: nextLyrics });
      setLyricResetNonce((n) => n + 1);
    },
    [localData, persistLocalData],
  );

  const handleSaveCustomSong = useCallback(
    (song: GuitarSong) => {
      const exists = localData.customSongs.some((item) => item.id === song.id);
      const customSongs = exists
        ? localData.customSongs.map((item) => (item.id === song.id ? song : item))
        : [...localData.customSongs, song];
      persistLocalData({ ...localData, customSongs });
      handleSelectSong(song);
    },
    [localData, persistLocalData, handleSelectSong],
  );

  const handleDeleteCustomSong = useCallback(
    (songId: string) => {
      const customSongs = localData.customSongs.filter((item) => item.id !== songId);
      const nextLyrics = { ...localData.lyricsBySong };
      delete nextLyrics[songId];
      persistLocalData({ lyricsBySong: nextLyrics, customSongs });
      if (selectedSongId === songId) {
        handleSelectSong(BUILTIN_GUITAR_SONGS[0]!);
      }
    },
    [localData, persistLocalData, selectedSongId, handleSelectSong],
  );

  const openPasteEditor = () => {
    setEditingSong(activeSong.isCustom ? activeSong : null);
    setEditorTab('paste');
    setEditorOpen(true);
  };

  const openLyricEditor = () => {
    setEditingSong(activeSong.isCustom ? activeSong : null);
    setEditorTab('lyrics');
    setEditorOpen(true);
  };

  const openCustomEditor = (songToEdit: GuitarSong | null) => {
    setEditingSong(songToEdit);
    setEditorTab('custom');
    setEditorOpen(true);
  };

  return (
    <div className="guitar-songbook">
      {/* Single-line airy songbook header */}
      <header className="guitar-sheet-head">
        <div className="guitar-sheet-head__left">
          <div className="guitar-song-picker" ref={songPickerRef}>
            <button
              type="button"
              className={`guitar-song-picker__trigger${songMenuOpen ? ' is-open' : ''}`}
              aria-haspopup="listbox"
              aria-expanded={songMenuOpen}
              aria-label={`当前曲谱：${activeSong.title}，点击切换曲谱`}
              onClick={() => setSongMenuOpen((prev) => !prev)}
            >
              <h1 className="guitar-sheet-title">{shortSongTitle(activeSong.title)}</h1>
              <ChevronDown size={17} className="guitar-song-picker__chevron" aria-hidden="true" />
            </button>

            {songMenuOpen ? (
              <div className="guitar-song-menu" role="listbox" aria-label="练习曲谱切换">
                {allSongs.map((song) => {
                  const active = song.id === activeSong.id;
                  return (
                    <button
                      key={song.id}
                      type="button"
                      role="option"
                      aria-selected={active}
                      className={`guitar-song-menu__item${active ? ' is-active' : ''}`}
                      onClick={() => handleSelectSong(song)}
                    >
                      <span className="guitar-song-menu__title">
                        <span>{shortSongTitle(song.title)}</span>
                        {active ? <Check size={14} aria-hidden="true" /> : null}
                      </span>
                      <small>
                        {song.capo > 0 ? `Capo ${song.capo}` : '无变调夹'} · {song.bpm} BPM · {song.timeSignature}
                      </small>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          <p className="guitar-sheet-meta">
            <span>{activeSong.capo > 0 ? `Capo ${activeSong.capo}` : 'Capo 0'}</span>
            <span aria-hidden="true">·</span>
            <span>{activeSong.bpm} BPM</span>
            <span className="guitar-meta-extra" aria-hidden="true">·</span>
            <span className="guitar-meta-extra">{timeSignature}</span>
          </p>
        </div>

        <div className="guitar-sheet-head__actions">
          <button type="button" className="guitar-quiet-action" onClick={openPasteEditor}>
            <ClipboardPaste size={13} aria-hidden="true" />
            <span>粘贴整段歌词</span>
          </button>
          <button type="button" className="guitar-quiet-action" onClick={openLyricEditor}>
            <Edit3 size={13} aria-hidden="true" />
            <span>编辑歌词</span>
          </button>
          {activeSong.isCustom ? (
            <button type="button" className="guitar-quiet-action" onClick={() => openCustomEditor(activeSong)}>
              <span>改此谱</span>
            </button>
          ) : null}
          <button type="button" className="guitar-quiet-action" onClick={() => openCustomEditor(null)}>
            <Plus size={14} aria-hidden="true" />
            <span>新建谱</span>
          </button>
        </div>
      </header>

      {/* Heroic minimalist same-screen metronome bar (sticky desktop / fixed-bottom mobile) */}
      <GuitarMetronomeBar
        isPlaying={isPlaying}
        bpm={bpm}
        timeSignature={timeSignature}
        currentBeat={currentBeat}
        isCountIn={isCountIn}
        countInEnabled={countInEnabled}
        autoAdvance={autoAdvance}
        muted={muted}
        activeChord={activeChord}
        nextChord={nextInfo?.chord ?? null}
        onTogglePlay={togglePlay}
        onBpmChange={(value) => setBpm(clampBpm(value))}
        onTapTempo={handleTapTempo}
        onTimeSignatureChange={(next) => {
          setTimeSignature(next);
          setCurrentBeat(1);
        }}
        onToggleCountIn={() => setCountInEnabled((prev) => !prev)}
        onToggleAutoAdvance={() => setAutoAdvance((prev) => !prev)}
        onToggleMute={() => setMuted((prev) => !prev)}
      />

      {/* Centered wide single-column stage: compact horizontal chord strip + hero 6-string TAB score */}
      <section className="guitar-chord-strip" aria-label="当前与下一和弦指法速览">
        <div className="guitar-chord-strip__row">
          <div className="guitar-chord-strip__pair">
            <div className="guitar-strip-slot is-current">
              <GuitarChordDiagram
                chord={activeChordDef}
                chordName={activeChord}
                size="xs"
                className="guitar-strip-diagram"
                badge={!isPlaying && previewChord ? '预览' : '当前'}
                showTip
              />
            </div>

            {nextInfo ? (
              <>
                <span className="guitar-strip-arrow" aria-hidden="true">
                  <ArrowRight size={14} />
                </span>
                <div className="guitar-strip-slot is-next">
                  <GuitarChordDiagram
                    chord={nextChordDef}
                    chordName={nextInfo.chord}
                    size="xs"
                    className="guitar-strip-diagram"
                    badge={`${nextInfo.beatsUntilChange} 拍后`}
                  />
                </div>
              </>
            ) : null}
          </div>

          <div className="guitar-chord-strip__meta">
            <div className="guitar-strip-pos">
              <span>
                {String(safeActiveBarIndex + 1).padStart(2, '0')} / {String(flatBars.length).padStart(2, '0')}
                {activeBarEntry ? ` · ${activeBarEntry.sectionLabel}` : ''}
              </span>
              <button type="button" className="guitar-quiet-action guitar-quiet-action--xs" onClick={handleResetPosition} title="回到起点">
                <RotateCcw size={12} aria-hidden="true" />
                <span>归零</span>
              </button>
            </div>

            <div className="guitar-rhythm-inline">
              <div className="guitar-rhythm-line">
                <span className="guitar-rhythm-tag">分解</span>
                <code>{activeSong.pickingPattern}</code>
              </div>
              <span className="guitar-rhythm-sep" aria-hidden="true" />
              <div className="guitar-rhythm-line">
                <span className="guitar-rhythm-tag">扫弦</span>
                {activeSong.strumSteps.length > 0 ? (
                  <div className="guitar-strum-steps" aria-label={`扫弦节奏 ${activeSong.strummingPattern}`}>
                    {activeSong.strumSteps.map((step, idx) => {
                      const synced = isPlaying && !isCountIn && step.beat === currentBeat;
                      return (
                        <span
                          key={`${step.label}-${idx}`}
                          className={`guitar-strum-step${step.accent ? ' is-accent' : ''}${step.direction === 'rest' ? ' is-rest' : ''}${synced ? ' is-active' : ''}`}
                        >
                          {step.label}
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <code>{activeSong.strummingPattern}</code>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            className={`guitar-chord-strip__toggle${allChordsOpen ? ' is-open' : ''}`}
            aria-expanded={allChordsOpen}
            aria-controls="guitar-all-chords-drawer"
            onClick={() => setAllChordsOpen((prev) => !prev)}
          >
            <span>{allChordsOpen ? '收起和弦' : `全部和弦 (${uniqueChords.length})`}</span>
            <ChevronDown size={14} className="guitar-chord-strip__chevron" aria-hidden="true" />
          </button>
        </div>

        <div
          id="guitar-all-chords-drawer"
          className="guitar-chord-drawer"
          role="region"
          aria-label="本曲全部和弦指法"
          hidden={!allChordsOpen}
        >
          <div className="guitar-chord-drawer__grid">
            {uniqueChords.map((chordName) => {
              const def = getChordDefinition(chordName);
              const isCurrent = chordName === activeChord;
              const isNext = nextInfo?.chord === chordName && !isCurrent;
              return (
                <button
                  key={chordName}
                  type="button"
                  className={`guitar-chord-tile${isCurrent ? ' is-current' : ''}${isNext ? ' is-next' : ''}`}
                  aria-pressed={isCurrent}
                  onClick={() => setPreviewChord((prev) => (prev === chordName ? null : chordName))}
                >
                  <GuitarChordDiagram
                    chord={def}
                    chordName={chordName}
                    size="sm"
                    badge={isCurrent ? '当前' : isNext ? '下一' : undefined}
                  />
                </button>
              );
            })}
          </div>
          <p className="guitar-chord-drawer__hint">点击任意和弦卡片即可在上方预览指法，再次点击取消预览。</p>
        </div>
      </section>

      {/* Undisputed visual hero: centered full-width 6-string SVG guitar TAB staves + aligned lyrics */}
      <section className="guitar-score" aria-label="六线吉他谱与歌词">
        {activeSong.sections.map((section) => {
          const isLoopingThis = loopSectionId === section.id;
          const range = sectionRanges.get(section.id);
          const sectionStart = range?.start ?? 0;

          return (
            <article
              key={section.id}
              className={`guitar-section${isLoopingThis ? ' is-looping' : ''}`}
            >
              <div className="guitar-section__head">
                <div className="guitar-section__title">
                  <h2>{section.label}</h2>
                  {section.feel ? <span className="guitar-section__feel">{section.feel}</span> : null}
                </div>
                <button
                  type="button"
                  className={`guitar-quiet-action guitar-loop-btn${isLoopingThis ? ' is-active' : ''}`}
                  aria-pressed={isLoopingThis}
                  onClick={() => handleToggleSectionLoop(section.id)}
                >
                  <Repeat size={12} aria-hidden="true" />
                  <span>{isLoopingThis ? '循环中' : '循环此段'}</span>
                </button>
              </div>

              <GuitarTabStaff
                key={`${activeSong.id}-${section.id}-${lyricResetNonce}`}
                song={activeSong}
                section={section}
                sectionStart={sectionStart}
                beatsPerBar={beatsPerBar}
                bpm={bpm}
                isPlaying={isPlaying}
                isCountIn={isCountIn}
                currentBeat={currentBeat}
                activeBarIndex={safeActiveBarIndex}
                nextInfo={nextInfo}
                lyricMap={activeBarLyricMap}
                orderedVocalKeys={orderedVocalKeys}
                onSelectBar={(globalIndex) => {
                  setActiveBarIndex(globalIndex);
                  setCurrentBeat(1);
                  setPreviewChord(null);
                }}
                onSaveBarLyric={handleSaveBarLyric}
              />
            </article>
          );
        })}
      </section>

      {activeSong.practiceNote ? (
        <footer className="guitar-sheet-note">
          <span>练习提示</span>
          <p>{activeSong.practiceNote}</p>
        </footer>
      ) : null}

      <GuitarScoreEditor
        open={editorOpen}
        initialTab={editorTab}
        activeSong={activeSong}
        lyricMap={activeBarLyricMap}
        editingSong={editingSong}
        onClose={() => setEditorOpen(false)}
        onSaveLyrics={handleSaveLyrics}
        onClearLyrics={handleClearLyrics}
        onSaveCustomSong={handleSaveCustomSong}
        onDeleteCustomSong={handleDeleteCustomSong}
      />
    </div>
  );
}
