// @vitest-environment jsdom

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { loadVoiceBenchmarkDataset } from '@/lib/voice-benchmark-repository';
import VoiceBenchmarkPage from './page';
import { VoiceBenchmarkApp } from './VoiceBenchmarkApp';

vi.mock('next/navigation', () => ({ usePathname: () => '/voice-benchmark' }));

describe('/voice-benchmark page & interactive dashboard', () => {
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
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  });

  test('server-renders latest 2026-12-27 edition with accessible SVG, proper negative currency, and dynamic timeline', () => {
    const dataset = loadVoiceBenchmarkDataset();
    const latest = dataset.editions[dataset.editions.length - 1]!;
    const html = renderToStaticMarkup(<VoiceBenchmarkPage />);
    expect(html).toContain('中文 Voice AI 评测基准站');
    expect(html).toContain(latest.entries[0]!.name);
    expect(html).toContain(`/posts/${latest.articleSlug}`);
    expect(html).toContain('vb-pareto-svg');
    expect(html).toContain('role="group"');
    expect(html).not.toMatch(/class="vb-pareto-svg"[^>]*role="img"/);
    expect(html).toContain('-$4.18');
    expect(html).not.toContain('$-4.18');
    expect(html).toContain('NOV → DEC 2026');
    expect(html).toContain('Gemini 4 Live (High)');
    expect(html).not.toContain('Raon SpeechChat</span></article>');
  });

  test('supports edition switching, disabled empty track tabs, deduplicated Inspector, full-width detail row, and comparison', async () => {
    const dataset = loadVoiceBenchmarkDataset();
    await act(async () => {
      root.render(<VoiceBenchmarkApp dataset={dataset} />);
    });

    // Empty TTS track tab is disabled on 2026-12-27
    const ttsTab27 = [...host.querySelectorAll<HTMLButtonElement>('.vb-track-tabs button')].find((b) =>
      b.textContent?.includes('TTS'),
    )!;
    expect(ttsTab27.disabled).toBe(true);

    // Timeline lists latest edition (2026-12-27) first
    const firstTimelineTime = host.querySelector('.vb-timeline-card time')?.textContent;
    expect(firstTimelineTime).toBe('2026-12-27');

    // Switch Pareto axis to AA 综合指数 vs 测试成本 -> Inspector must NOT duplicate "AA 综合指数"
    const indexCostBtn = [...host.querySelectorAll<HTMLButtonElement>('.vb-axis-switcher button')].find((b) =>
      b.textContent?.includes('AA 综合指数 vs 测试成本'),
    )!;
    await act(async () => indexCostBtn.click());
    const inspectorDts = [...host.querySelectorAll('.vb-inspector-metrics dt')].map((dt) => dt.textContent?.trim());
    expect(new Set(inspectorDts).size).toBe(inspectorDts.length);
    expect(host.querySelector('.vb-optimal-hint')?.textContent).toBe('↖ 最优区域：更强且更省');

    // Expand row detail -> renders a full-width <tr class="vb-detail-row"><td colspan="9">
    const firstExpandBtn = host.querySelector<HTMLButtonElement>('.vb-expand-btn')!;
    await act(async () => firstExpandBtn.click());
    const detailCell = host.querySelector('.vb-detail-row td');
    expect(detailCell?.getAttribute('colspan')).toBe('9');

    // Quick compare Top 3 opens the comparison matrix
    const quickCompareBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('一键并排对比当前 Top 3'),
    )!;
    await act(async () => quickCompareBtn.click());
    expect(host.querySelector('.vb-compare-matrix')).not.toBeNull();
    expect(host.querySelectorAll('.vb-compare-matrix thead th').length).toBe(4);

    // Switch edition to 2026-12-13 and filter ASR track (sov-omni-1-mini is now realtime, not ASR)
    const dec13Btn = [...host.querySelectorAll<HTMLButtonElement>('.vb-edition-pills button')].find((b) =>
      b.textContent?.includes('2026-12-13'),
    )!;
    await act(async () => dec13Btn.click());
    expect(host.textContent).toContain('Gemini 4 Live (High)');

    const asrTab = [...host.querySelectorAll<HTMLButtonElement>('.vb-track-tabs button')].find((b) =>
      b.textContent?.includes('ASR'),
    )!;
    await act(async () => asrTab.click());
    const tableText = host.querySelector('.vb-table tbody')?.textContent ?? '';
    expect(tableText).toContain('ElevenLabs Scribe v3 Live');
    expect(tableText).toContain('Qwen Audio 3.1 Understanding');
    expect(tableText).not.toContain('SOV-Omni-1-Mini');

    // Switch to 2026-11-01 where ASR count is 0 -> automatically falls back to 'all'
    const firstEditionBtn = [...host.querySelectorAll<HTMLButtonElement>('.vb-edition-pills button')].find((b) =>
      b.textContent?.includes('2026-11-01'),
    )!;
    await act(async () => firstEditionBtn.click());
    expect(host.querySelector('a[href="/posts/voice-model-comparison-202610"]')).not.toBeNull();
    expect(host.querySelectorAll('tbody tr.vb-row').length).toBeGreaterThan(50);
  });

  test('stylesheet supports both dark and light themes, reduced-motion, and zero bare outline: none', () => {
    const css = readFileSync(join(process.cwd(), 'src/app/styles/voice-benchmark.css'), 'utf8');
    const sharedCss = readFileSync(join(process.cwd(), 'src/app/styles/voice-shared.css'), 'utf8');
    expect(css).toContain(":root[data-theme='summer-day'] .voice-benchmark-page");
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('@media (max-width: 767px)');
    expect(css).not.toContain('outline: none');
    expect(sharedCss).toContain(':focus-visible');
  });
});
