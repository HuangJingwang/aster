'use client';

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Trash2, X } from 'lucide-react';
import { BUILTIN_CHORD_NAMES, getChordDefinition } from '@/lib/guitar-chords';
import { clampBpm, formatBarsToChordLine, makeBarLyricKey, parseChordLine } from '@/lib/guitar-playback';
import { distributePastedLyrics, getTargetLyricBars } from '@/lib/guitar-tab';
import type { GuitarSection, GuitarSong, TimeSignature } from '@/lib/guitar-types';

type EditorTab = 'paste' | 'lyrics' | 'custom';

interface SectionDraft {
  id: string;
  label: string;
  feel: string;
  chordLine: string;
}

function createEmptySection(index: number): SectionDraft {
  return {
    id: `sec-${Date.now()}-${index}`,
    label: index === 0 ? '主歌' : index === 1 ? '副歌' : `段落 ${index + 1}`,
    feel: '',
    chordLine: 'C | G | Am | Em',
  };
}

export function GuitarScoreEditor({
  open,
  initialTab,
  activeSong,
  lyricMap,
  editingSong,
  onClose,
  onSaveLyrics,
  onClearLyrics,
  onSaveCustomSong,
  onDeleteCustomSong,
}: {
  open: boolean;
  initialTab: EditorTab;
  activeSong: GuitarSong;
  lyricMap: Record<string, string>;
  editingSong: GuitarSong | null;
  onClose: () => void;
  onSaveLyrics: (songId: string, nextMap: Record<string, string>) => void;
  onClearLyrics: (songId: string) => void;
  onSaveCustomSong: (song: GuitarSong) => void;
  onDeleteCustomSong: (songId: string) => void;
}) {
  const [tab, setTab] = useState<EditorTab>(initialTab);
  const [draftLyrics, setDraftLyrics] = useState<Record<string, string>>({});
  const [pasteText, setPasteText] = useState<string>('');
  const [skipInstrumental, setSkipInstrumental] = useState<boolean>(true);

  // Custom sheet fields
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [capo, setCapo] = useState(0);
  const [keyLabel, setKeyLabel] = useState('C 大调');
  const [bpm, setBpm] = useState(76);
  const [timeSignature, setTimeSignature] = useState<TimeSignature>('4/4');
  const [pickingPattern, setPickingPattern] = useState('5 3 2 3 1 3 2 3');
  const [strummingPattern, setStrummingPattern] = useState('↓  ↓↑  ↑↓↑');
  const [sections, setSections] = useState<SectionDraft[]>([createEmptySection(0)]);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setDraftLyrics({ ...lyricMap });
    setPasteText('');
    setSkipInstrumental(true);
    setFormError(null);

    if (editingSong) {
      setTitle(editingSong.title);
      setSubtitle(editingSong.subtitle);
      setCapo(editingSong.capo);
      setKeyLabel(editingSong.keyLabel);
      setBpm(editingSong.bpm);
      setTimeSignature(editingSong.timeSignature);
      setPickingPattern(editingSong.pickingPattern);
      setStrummingPattern(editingSong.strummingPattern);
      setSections(
        editingSong.sections.map((section) => ({
          id: section.id,
          label: section.label,
          feel: section.feel ?? '',
          chordLine: formatBarsToChordLine(section.bars),
        })),
      );
    } else {
      setTitle('');
      setSubtitle('');
      setCapo(0);
      setKeyLabel('C 大调');
      setBpm(76);
      setTimeSignature('4/4');
      setPickingPattern('5 3 2 3 1 3 2 3');
      setStrummingPattern('↓  ↓↑  ↑↓↑');
      setSections([createEmptySection(0)]);
    }
  }, [open, initialTab, lyricMap, editingSong]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const unknownChords = useMemo(() => {
    const missing = new Set<string>();
    for (const sec of sections) {
      for (const bar of parseChordLine(sec.chordLine)) {
        for (const name of bar.chords) {
          if (!getChordDefinition(name)) missing.add(name);
        }
      }
    }
    return [...missing];
  }, [sections]);

  const pastePreview = useMemo(
    () => distributePastedLyrics(pasteText, activeSong, skipInstrumental),
    [pasteText, activeSong, skipInstrumental],
  );

  const pasteTargets = useMemo(
    () => getTargetLyricBars(activeSong, skipInstrumental),
    [activeSong, skipInstrumental],
  );

  if (!open) return null;

  function handlePasteSubmit(event: React.FormEvent) {
    event.preventDefault();
    const merged: Record<string, string> = { ...lyricMap, ...pastePreview.lyricMap };
    onSaveLyrics(activeSong.id, merged);
    onClose();
  }

  function handleSaveLyricsSubmit(event: React.FormEvent) {
    event.preventDefault();
    const cleaned: Record<string, string> = {};
    for (const [key, val] of Object.entries(draftLyrics)) {
      const trimmed = val.trim();
      if (trimmed) cleaned[key] = trimmed;
    }
    onSaveLyrics(activeSong.id, cleaned);
    onClose();
  }

  function handleSaveCustomSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError('请填写曲谱名称。');
      return;
    }
    const builtSections: GuitarSection[] = [];
    for (let i = 0; i < sections.length; i += 1) {
      const sec = sections[i]!;
      const bars = parseChordLine(sec.chordLine);
      if (bars.length === 0) continue;
      builtSections.push({
        id: sec.id || `sec-${i + 1}`,
        label: sec.label.trim() || `段落 ${i + 1}`,
        feel: sec.feel.trim() || undefined,
        bars,
      });
    }
    if (builtSections.length === 0) {
      setFormError('至少需要一个包含和弦的小节段落（例如 C | G | Am | Em）。');
      return;
    }

    const nextSong: GuitarSong = {
      id: editingSong?.id ?? `custom-${Date.now()}`,
      title: trimmedTitle,
      subtitle: subtitle.trim() || '自定义本地练习谱',
      keyLabel: keyLabel.trim() || `Capo ${capo}`,
      capo: Math.max(0, Math.min(11, Math.round(capo))),
      bpm: clampBpm(bpm),
      timeSignature,
      pickingPattern: pickingPattern.trim() || '5 3 2 3 1 3 2 3',
      strummingPattern: strummingPattern.trim() || '↓  ↓↑  ↑↓↑',
      strumSteps:
        timeSignature === '3/4'
          ? [
              { label: '↓', direction: 'down', beat: 1, accent: true },
              { label: '↓', direction: 'down', beat: 2 },
              { label: '↑', direction: 'up', beat: 2 },
              { label: '↓', direction: 'down', beat: 3 },
            ]
          : [
              { label: '↓', direction: 'down', beat: 1, accent: true },
              { label: '↓', direction: 'down', beat: 2 },
              { label: '↑', direction: 'up', beat: 2 },
              { label: '↑', direction: 'up', beat: 3 },
              { label: '↓', direction: 'down', beat: 4 },
              { label: '↑', direction: 'up', beat: 4 },
            ],
      practiceNote: '保存在浏览器本地 localStorage，可随时编辑或删除。',
      sections: builtSections,
      isCustom: true,
      updatedAt: new Date().toISOString(),
    };

    onSaveCustomSong(nextSong);
    onClose();
  }

  const modalContent = (
    <div
      className="guitar-modal-backdrop"
      role="presentation"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="guitar-modal"
        role="dialog"
        aria-modal="true"
        aria-label={
          tab === 'paste'
            ? '粘贴整段歌词自动对齐'
            : tab === 'lyrics'
              ? '编辑个人练习歌词与提示'
              : editingSong
                ? '编辑自定义和弦谱'
                : '新建自定义和弦谱'
        }
      >
        <div className="guitar-modal__head">
          <div className="guitar-modal__tabs" role="tablist" aria-label="编辑模式切换">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'paste'}
              className={tab === 'paste' ? 'is-active' : undefined}
              onClick={() => setTab('paste')}
            >
              粘贴整段歌词
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'lyrics'}
              className={tab === 'lyrics' ? 'is-active' : undefined}
              onClick={() => setTab('lyrics')}
            >
              逐小节编辑
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'custom'}
              className={tab === 'custom' ? 'is-active' : undefined}
              onClick={() => setTab('custom')}
            >
              {editingSong ? '编辑自建谱' : '新建和弦谱'}
            </button>
          </div>
          <button type="button" className="guitar-icon-toggle" onClick={onClose} aria-label="关闭编辑面板">
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {tab === 'paste' ? (
          <form className="guitar-modal__body" onSubmit={handlePasteSubmit}>
            <p className="guitar-modal__hint">
              每行自动对齐到一小节六线谱下方；中间留空行可跳过该小节。填入后保存在本地浏览器，随时可点小节下方行内微调。
            </p>

            <label className="guitar-paste-toggle">
              <input
                type="checkbox"
                checked={skipInstrumental}
                onChange={(event) => setSkipInstrumental(event.target.checked)}
              />
              <span>跳过前奏 / 间奏 / 尾奏等纯伴奏段（直接从主歌第一小节对齐）</span>
            </label>

            <textarea
              className="guitar-paste-area"
              rows={8}
              value={pasteText}
              aria-label="粘贴整段歌词，每行对应一小节"
              placeholder={'例如：\n第一小节歌词\n第二小节歌词\n第三小节歌词\n第四小节歌词'}
              onChange={(event) => setPasteText(event.target.value)}
            />

            <div className="guitar-paste-preview" aria-live="polite">
              <div className="guitar-paste-preview__head">
                <strong>对齐预览</strong>
                <span>
                  已匹配 {pastePreview.mappedCount} / {pastePreview.totalTargetBars} 小节
                  {pastePreview.skippedInstrumentalBars > 0
                    ? `（跳过 ${pastePreview.skippedInstrumentalBars} 个伴奏小节）`
                    : ''}
                </span>
              </div>
              <ul className="guitar-paste-preview__list">
                {pasteTargets.slice(0, 8).map((target, idx) => {
                  const mapped = pastePreview.lyricMap[target.key];
                  return (
                    <li key={target.key} className={mapped ? 'is-mapped' : undefined}>
                      <span className="guitar-paste-preview__bar">
                        {target.sectionLabel} · {idx + 1}. {target.bar.chords.join('/')}
                      </span>
                      <span className="guitar-paste-preview__text">{mapped || '—'}</span>
                    </li>
                  );
                })}
                {pasteTargets.length > 8 ? (
                  <li className="guitar-paste-preview__more">其余 {pasteTargets.length - 8} 小节将按顺序继续填入…</li>
                ) : null}
              </ul>
            </div>

            <div className="guitar-modal__foot">
              <button
                type="button"
                className="guitar-chip-btn"
                onClick={() => {
                  onClearLyrics(activeSong.id);
                  setDraftLyrics({});
                  setPasteText('');
                  onClose();
                }}
              >
                <Trash2 size={13} aria-hidden="true" />
                <span>清空本曲歌词</span>
              </button>
              <div className="guitar-modal__actions">
                <button type="button" className="guitar-chip-btn" onClick={onClose}>取消</button>
                <button type="submit" className="guitar-primary-btn" disabled={pastePreview.mappedCount === 0}>
                  一键对齐填入
                </button>
              </div>
            </div>
          </form>
        ) : tab === 'lyrics' ? (
          <form className="guitar-modal__body" onSubmit={handleSaveLyricsSubmit}>
            <p className="guitar-modal__hint">
              当前曲目：<strong>{activeSong.title}</strong>。内容仅保存在你的浏览器本地（localStorage），不会上传到服务器，适合记录自己整理的唱词或换指提醒。
            </p>

            <div className="guitar-lyric-groups">
              {activeSong.sections.map((section) => (
                <fieldset key={section.id} className="guitar-lyric-section">
                  <legend>{section.label}</legend>
                  <div className="guitar-lyric-bars">
                    {section.bars.map((bar, barIdx) => {
                      const key = makeBarLyricKey(section.id, barIdx);
                      return (
                        <label key={key} className="guitar-lyric-row">
                          <span className="guitar-lyric-row__chord">
                            {barIdx + 1}. {bar.chords.join(' / ')}
                          </span>
                          <input
                            type="text"
                            value={draftLyrics[key] ?? ''}
                            placeholder="填入本小节歌词或提示…"
                            onChange={(event) => {
                              const value = event.target.value;
                              setDraftLyrics((prev) => ({ ...prev, [key]: value }));
                            }}
                          />
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
            </div>

            <div className="guitar-modal__foot">
              <button
                type="button"
                className="guitar-chip-btn"
                onClick={() => {
                  onClearLyrics(activeSong.id);
                  setDraftLyrics({});
                  onClose();
                }}
              >
                <Trash2 size={13} aria-hidden="true" />
                <span>清空本曲歌词</span>
              </button>
              <div className="guitar-modal__actions">
                <button type="button" className="guitar-chip-btn" onClick={onClose}>取消</button>
                <button type="submit" className="guitar-primary-btn">保存本地</button>
              </div>
            </div>
          </form>
        ) : (
          <form className="guitar-modal__body" onSubmit={handleSaveCustomSubmit}>
            <p className="guitar-modal__hint">
              用 <code>|</code> 分隔小节，同一小节内写多个和弦并用空格隔开（例如 <code>C | G | Am Em | F</code>）。已内置 {BUILTIN_CHORD_NAMES.length} 个常用民谣和弦指法图。
            </p>

            <div className="guitar-form-grid">
              <label className="guitar-field guitar-field--wide">
                <span>曲谱名称</span>
                <input
                  type="text"
                  required
                  value={title}
                  placeholder="例如：晚风民谣练习进行"
                  onChange={(event) => setTitle(event.target.value)}
                />
              </label>

              <label className="guitar-field guitar-field--wide">
                <span>副标题 / 备注</span>
                <input
                  type="text"
                  value={subtitle}
                  placeholder="例如：主歌轻分解，副歌扫弦"
                  onChange={(event) => setSubtitle(event.target.value)}
                />
              </label>

              <label className="guitar-field">
                <span>变调夹 Capo</span>
                <input
                  type="number"
                  min={0}
                  max={11}
                  value={capo}
                  onChange={(event) => setCapo(Number(event.target.value) || 0)}
                />
              </label>

              <label className="guitar-field">
                <span>调性标注</span>
                <input
                  type="text"
                  value={keyLabel}
                  placeholder="选调 C"
                  onChange={(event) => setKeyLabel(event.target.value)}
                />
              </label>

              <label className="guitar-field">
                <span>默认 BPM</span>
                <input
                  type="number"
                  min={40}
                  max={200}
                  value={bpm}
                  onChange={(event) => setBpm(Number(event.target.value) || 74)}
                />
              </label>

              <label className="guitar-field">
                <span>拍号</span>
                <select value={timeSignature} onChange={(event) => setTimeSignature(event.target.value as TimeSignature)}>
                  <option value="4/4">4/4</option>
                  <option value="3/4">3/4</option>
                  <option value="6/8">6/8</option>
                </select>
              </label>

              <label className="guitar-field">
                <span>分解节奏</span>
                <input
                  type="text"
                  value={pickingPattern}
                  onChange={(event) => setPickingPattern(event.target.value)}
                />
              </label>

              <label className="guitar-field">
                <span>扫弦提示</span>
                <input
                  type="text"
                  value={strummingPattern}
                  onChange={(event) => setStrummingPattern(event.target.value)}
                />
              </label>
            </div>

            <div className="guitar-sec-editor">
              {sections.map((sec, idx) => (
                <div key={sec.id} className="guitar-sec-editor__card">
                  <div className="guitar-sec-editor__row">
                    <input
                      type="text"
                      value={sec.label}
                      aria-label={`段落 ${idx + 1} 名称`}
                      placeholder="段落名（如 主歌）"
                      onChange={(event) => {
                        const next = event.target.value;
                        setSections((prev) => prev.map((item, i) => (i === idx ? { ...item, label: next } : item)));
                      }}
                    />
                    <input
                      type="text"
                      value={sec.feel}
                      aria-label={`段落 ${idx + 1} 右手提示`}
                      placeholder="可选提示（如 轻扫）"
                      onChange={(event) => {
                        const next = event.target.value;
                        setSections((prev) => prev.map((item, i) => (i === idx ? { ...item, feel: next } : item)));
                      }}
                    />
                    {sections.length > 1 ? (
                      <button
                        type="button"
                        className="guitar-icon-toggle"
                        aria-label={`删除段落 ${sec.label || idx + 1}`}
                        onClick={() => setSections((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                  <input
                    type="text"
                    className="guitar-sec-editor__chords"
                    value={sec.chordLine}
                    aria-label={`段落 ${idx + 1} 和弦小节`}
                    placeholder="C | G | Am | Em"
                    onChange={(event) => {
                      const next = event.target.value;
                      setSections((prev) => prev.map((item, i) => (i === idx ? { ...item, chordLine: next } : item)));
                    }}
                  />
                </div>
              ))}

              <button
                type="button"
                className="guitar-chip-btn"
                onClick={() => setSections((prev) => [...prev, createEmptySection(prev.length)])}
              >
                <Plus size={14} aria-hidden="true" />
                <span>添加段落</span>
              </button>
            </div>

            {unknownChords.length > 0 ? (
              <p className="guitar-modal__warn" role="status">
                以下和弦暂未内置指法图，小节谱仍会正常显示：{unknownChords.join('、')}
              </p>
            ) : null}

            {formError ? <p className="guitar-modal__error" role="alert">{formError}</p> : null}

            <div className="guitar-modal__foot">
              {editingSong ? (
                <button
                  type="button"
                  className="guitar-chip-btn"
                  onClick={() => {
                    onDeleteCustomSong(editingSong.id);
                    onClose();
                  }}
                >
                  <Trash2 size={13} aria-hidden="true" />
                  <span>删除此谱</span>
                </button>
              ) : (
                <span />
              )}
              <div className="guitar-modal__actions">
                <button type="button" className="guitar-chip-btn" onClick={onClose}>取消</button>
                <button type="submit" className="guitar-primary-btn">{editingSong ? '保存修改' : '创建并练习'}</button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null;
}
