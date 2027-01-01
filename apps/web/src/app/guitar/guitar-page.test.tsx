// @vitest-environment jsdom

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { GUITAR_STORAGE_KEY } from '@/lib/guitar-storage';
import GuitarPage from './page';
import { GuitarPracticeApp } from './GuitarPracticeApp';

vi.mock('next/navigation', () => ({ usePathname: () => '/guitar' }));

describe('/guitar standard 6-string TAB songbook', () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
    }));
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    window.localStorage.clear();
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    window.localStorage.clear();
    vi.unstubAllGlobals();
  });

  test('server-renders public-domain 送别 as a real 6-string SVG TAB sheet with aligned lyrics and zero disclaimers', () => {
    const html = renderToStaticMarkup(<GuitarPage />);
    expect(html).toContain('《送别》');
    expect(html).toContain('Capo 0');
    expect(html).toContain('guitar-metro-bar');
    expect(html).toContain('guitar-tab-grid');
    expect(html).toContain('guitar-tab-svg');
    expect(html).toContain('guitar-tab-string--6');
    expect(html).toContain('guitar-tab-beam');
    expect(html).toContain('guitar-tab-clef');
    expect(html).toContain('guitar-diagram__svg');
    expect(html).toContain('长');
    expect(html).toContain('亭');
    expect(html).toContain('外，');
    expect(html).toContain('古');
    expect(html).toContain('道');
    expect(html).toContain('边，');
    expect(html).toContain('天之涯');
    expect(html).not.toContain('不含原曲版权歌词');
    expect(html).not.toContain('北方的村庄住着');
  });

  test('switches to 南方姑娘 style TAB sheet with pluck marks, strum arrows, inline lyric editing, and bulk paste', async () => {
    await act(async () => {
      root.render(<GuitarPracticeApp />);
    });

    // Switch to 《南方姑娘》风格
    const picker = host.querySelector<HTMLButtonElement>('.guitar-song-picker__trigger')!;
    await act(async () => picker.click());
    const nanfangOption = [...host.querySelectorAll<HTMLButtonElement>('.guitar-song-menu__item')].find((b) =>
      b.textContent?.includes('南方姑娘'),
    )!;
    expect(nanfangOption).toBeDefined();
    await act(async () => nanfangOption.click());

    expect(host.querySelector('h1')?.textContent).toContain('南方姑娘');
    expect(host.textContent).toContain('BV1TV4y147T7');
    expect(host.textContent).toContain('革命吉他');
    expect(host.textContent).toContain('Capo 5');
    expect(host.querySelector('.guitar-bpm-readout strong')?.textContent).toBe('64');
    expect(host.querySelectorAll('.guitar-tab-beam--secondary').length).toBeGreaterThanOrEqual(100);
    expect(host.querySelectorAll('.guitar-tab-glyph.is-cross').length).toBeGreaterThanOrEqual(400);
    expect(host.querySelectorAll('.guitar-tab-glyph.is-fret').length).toBeGreaterThanOrEqual(10);
    expect(host.querySelectorAll('.guitar-tab-roll').length).toBe(2);
    expect(host.querySelectorAll('.guitar-tab-strum').length).toBe(0);
    expect(host.textContent).not.toContain('北方的村庄住着');
    expect(host.textContent).not.toContain('她的话不多');

    // Inline click-to-edit directly under a vocal bar
    const firstInlineSlot = host.querySelector<HTMLButtonElement>('.guitar-tab-lyric-btn.is-empty')!;
    expect(firstInlineSlot).not.toBeNull();
    await act(async () => firstInlineSlot.click());
    const inlineInput = host.querySelector<HTMLInputElement>('.guitar-tab-inline-input')!;
    const inputSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    await act(async () => {
      inputSetter.call(inlineInput, '自定义第一小节唱词');
      inlineInput.dispatchEvent(new Event('input', { bubbles: true }));
      inlineInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(host.textContent).toContain('自定义第一小节唱词');
    expect(window.localStorage.getItem(GUITAR_STORAGE_KEY)).toContain('自定义第一小节唱词');

    // Open bulk paste modal, paste 2 lines skipping instrumental intro, and align
    const pasteBtn = [...host.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes('粘贴整段歌词'),
    )!;
    await act(async () => pasteBtn.click());
    const area = document.querySelector<HTMLTextAreaElement>('.guitar-paste-area')!;
    const areaSetter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
    await act(async () => {
      areaSetter.call(area, '粘贴第一行\n粘贴第二行');
      area.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(document.querySelector('.guitar-paste-preview')?.textContent).toContain('已匹配 2');
    expect(document.querySelector('.guitar-paste-preview')?.textContent).toContain('跳过 16');

    const applyBtn = document.querySelector<HTMLButtonElement>('.guitar-modal button[type="submit"]')!;
    await act(async () => applyBtn.click());
    expect(host.textContent).toContain('粘贴第一行');
    expect(host.textContent).toContain('粘贴第二行');
    expect(window.localStorage.getItem(GUITAR_STORAGE_KEY)).toContain('粘贴第二行');
  }, 15_000);

  test('supports dropdown song switching, BPM stepper/slider, popover time signature, section looping, and local lyrics', async () => {
    await act(async () => {
      root.render(<GuitarPracticeApp />);
    });

    const picker = host.querySelector<HTMLButtonElement>('.guitar-song-picker__trigger')!;
    await act(async () => picker.click());
    const canonOption = [...host.querySelectorAll<HTMLButtonElement>('.guitar-song-menu__item')].find((b) =>
      b.textContent?.includes('卡农'),
    )!;
    await act(async () => canonOption.click());
    expect(host.querySelector('h1')?.textContent).toContain('卡农');
    expect(host.querySelector('.guitar-bpm-readout strong')?.textContent).toBe('76');

    // Step BPM +1
    const plusOne = host.querySelector<HTMLButtonElement>('button[aria-label="增加 1 BPM"]')!;
    await act(async () => plusOne.click());
    expect(host.querySelector('.guitar-bpm-readout strong')?.textContent).toBe('77');

    // Open compact metronome options popover and switch time signature to 3/4 -> 3 beat dots
    const optsBtn = host.querySelector<HTMLButtonElement>('button[aria-label="节拍器设置"]')!;
    await act(async () => optsBtn.click());
    expect(optsBtn.getAttribute('aria-expanded')).toBe('true');

    const sigSelect = host.querySelector<HTMLSelectElement>('select[aria-label="拍号切换"]')!;
    await act(async () => {
      sigSelect.value = '3/4';
      sigSelect.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(host.querySelectorAll('.guitar-beat-dot')).toHaveLength(3);

    // Loop second section
    const loopButtons = host.querySelectorAll<HTMLButtonElement>('.guitar-loop-btn');
    expect(loopButtons.length).toBeGreaterThanOrEqual(2);
    await act(async () => loopButtons[1]!.click());
    expect(loopButtons[1]!.getAttribute('aria-pressed')).toBe('true');

    // Jump to a specific measure updates active chord focus
    const bars = host.querySelectorAll<HTMLButtonElement>('.guitar-tab-hit');
    await act(async () => bars[1]!.click());
    expect(bars[1]!.getAttribute('aria-current')).toBe('step');

    // Open per-bar lyric editor and save a personal cue
    const editBtn = [...host.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes('编辑歌词'),
    )!;
    await act(async () => editBtn.click());
    const lyricInput = document.querySelector<HTMLInputElement>('.guitar-lyric-row input')!;
    const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    await act(async () => {
      valueSetter.call(lyricInput, '第一小节个人练习记号');
      lyricInput.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const saveBtn = document.querySelector<HTMLButtonElement>('.guitar-modal button[type="submit"]')!;
    await act(async () => saveBtn.click());

    expect(host.textContent).toContain('第一小节个人练习记号');
    expect(window.localStorage.getItem(GUITAR_STORAGE_KEY)).toContain('第一小节个人练习记号');
  });

  test('supports creating a custom chord progression with auto-generated 6-string TAB', async () => {
    await act(async () => {
      root.render(<GuitarPracticeApp />);
    });

    const newBtn = [...host.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes('新建谱'),
    )!;
    await act(async () => newBtn.click());

    const titleInput = document.querySelector<HTMLInputElement>('.guitar-field input[type="text"]')!;
    const chordInput = document.querySelector<HTMLInputElement>('.guitar-sec-editor__chords')!;
    const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    await act(async () => {
      valueSetter.call(titleInput, '我的民谣速练');
      titleInput.dispatchEvent(new Event('input', { bubbles: true }));
      valueSetter.call(chordInput, 'G | D | Em7 Cadd9 | G');
      chordInput.dispatchEvent(new Event('input', { bubbles: true }));
    });

    const submitBtn = document.querySelector<HTMLButtonElement>('.guitar-modal button[type="submit"]')!;
    await act(async () => submitBtn.click());

    expect(host.querySelector('h1')?.textContent).toBe('我的民谣速练');
    expect(host.querySelectorAll('.guitar-tab-bar')).toHaveLength(4);
    expect(host.querySelectorAll('.guitar-tab-svg')).toHaveLength(4);
    expect(window.localStorage.getItem(GUITAR_STORAGE_KEY)).toContain('我的民谣速练');
  });

  test('toggles playback via Space on page body without double-toggling when a button is focused', async () => {
    await act(async () => {
      root.render(<GuitarPracticeApp />);
    });

    const playBtn = host.querySelector<HTMLButtonElement>('.guitar-play-btn')!;
    expect(playBtn.getAttribute('aria-pressed')).toBe('false');

    await act(async () => {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
    });
    expect(playBtn.getAttribute('aria-pressed')).toBe('true');
    // Beat playhead band renders inside active TAB measure while playing
    expect(host.querySelector('.guitar-tab-beat-band')).not.toBeNull();

    playBtn.focus();
    await act(async () => {
      playBtn.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
    });
    expect(playBtn.getAttribute('aria-pressed')).toBe('true');

    await act(async () => playBtn.click());
    expect(playBtn.getAttribute('aria-pressed')).toBe('false');
  });

  test('keeps the TAB score centered without a left chord rail and toggles the compact all-chords drawer', async () => {
    await act(async () => {
      root.render(<GuitarPracticeApp />);
    });

    expect(host.querySelector('.guitar-focus-rail')).toBeNull();
    expect(host.querySelector('.guitar-chord-bank')).toBeNull();
    expect(host.querySelector('.guitar-chord-strip')).not.toBeNull();

    const toggle = host.querySelector<HTMLButtonElement>('.guitar-chord-strip__toggle')!;
    const drawer = host.querySelector<HTMLDivElement>('#guitar-all-chords-drawer')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(drawer.hidden).toBe(true);

    await act(async () => toggle.click());
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(drawer.hidden).toBe(false);

    const tiles = [...drawer.querySelectorAll<HTMLButtonElement>('.guitar-chord-tile')];
    expect(tiles.length).toBeGreaterThanOrEqual(4);
    await act(async () => tiles[tiles.length - 1]!.click());
    expect(host.querySelector('.guitar-strip-slot.is-current .guitar-diagram__badge')?.textContent).toBe('预览');
  });

  test('stylesheet uses crisp pure-white/cool-gray light theme, cool slate dark theme, TAB playhead, barlines, mobile dock, and focus rings', () => {
    const css = readFileSync(join(process.cwd(), 'src/app/styles/guitar.css'), 'utf8');
    expect(css).toContain(":root[data-theme='summer-day'] .guitar-page");
    expect(css).toContain('--guitar-paper: #ffffff;');
    expect(css).toContain('--guitar-surface: #f8fafc;');
    expect(css).toContain('--guitar-raised: #f1f5f9;');
    expect(css).toContain('--guitar-accent: #1d4ed8;');
    expect(css).not.toMatch(/#faf7f2|#f9f5ee|#f4efe6|#ece5d8|#f3eee4|#c94e1f|#be4518|#ece7df|#ff8a5b/i);
    expect(css).toContain('.guitar-chord-strip');
    expect(css).not.toContain('.guitar-focus-rail');
    expect(css).not.toContain('.guitar-chord-bank');
    expect(css).toContain('::-webkit-slider-thumb');
    expect(css).toContain('::-moz-range-thumb');
    expect(css).toContain('border-left: 1.5px solid var(--guitar-barline)');
    expect(css).toContain('guitar-playhead-sweep');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('@media (max-width: 767px)');
    expect(css).toContain('position: fixed;');
    expect(css).toContain('position: sticky;');
    expect(css).not.toContain('outline: none');
  });
});
