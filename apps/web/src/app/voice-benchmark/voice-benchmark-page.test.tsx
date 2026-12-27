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

  test('server-renders the benchmark page with latest edition, Pareto SVG, and honest null placeholders', () => {
    const dataset = loadVoiceBenchmarkDataset();
    const latest = dataset.editions[dataset.editions.length - 1]!;
    const html = renderToStaticMarkup(<VoiceBenchmarkPage />);
    expect(html).toContain('中文 Voice AI 评测基准站');
    expect(html).toContain(latest.entries[0]!.name);
    expect(html).toContain(`/posts/${latest.articleSlug}`);
    expect(html).toContain('vb-pareto-svg');
    expect(html).toContain('—');
  });

  test('supports edition switching, track filtering, scenario presets, and side-by-side comparison', async () => {
    const dataset = loadVoiceBenchmarkDataset();
    const latest = dataset.editions[dataset.editions.length - 1]!;
    await act(async () => {
      root.render(<VoiceBenchmarkApp dataset={dataset} />);
    });

    // Default latest edition shows its entries
    expect(host.textContent).toContain(latest.entries[0]!.name);

    // Quick compare Top 3 opens the comparison matrix
    const quickCompareBtn = [...host.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('一键并排对比当前 Top 3'),
    )!;
    expect(quickCompareBtn).toBeDefined();
    await act(async () => quickCompareBtn.click());
    expect(host.querySelector('.vb-compare-matrix')).not.toBeNull();
    expect(host.querySelectorAll('.vb-compare-matrix thead th').length).toBe(4); // label col + 3 models

    // Switch edition to 2026-12-13 and filter ASR track
    const dec13Btn = [...host.querySelectorAll<HTMLButtonElement>('.vb-edition-pills button')].find((b) =>
      b.textContent?.includes('2026-12-13'),
    )!;
    await act(async () => dec13Btn.click());
    expect(host.textContent).toContain('Gemini 4 Live (High)');

    const asrTab = [...host.querySelectorAll<HTMLButtonElement>('.vb-track-tabs button')].find((b) =>
      b.textContent?.includes('ASR'),
    )!;
    await act(async () => asrTab.click());
    expect(host.textContent).toContain('ElevenLabs Scribe v3 Live');
    expect(host.textContent).toContain('SOV-Omni-1-Mini');

    // Switch edition to 2026-11-01
    const firstEditionBtn = [...host.querySelectorAll<HTMLButtonElement>('.vb-edition-pills button')].find((b) =>
      b.textContent?.includes('2026-11-01'),
    )!;
    await act(async () => firstEditionBtn.click());
    expect(host.querySelector('a[href="/posts/voice-model-comparison-202610"]')).not.toBeNull();
  });

  test('stylesheet supports both dark and light themes plus reduced-motion contract', () => {
    const css = readFileSync(join(process.cwd(), 'src/app/styles/voice-benchmark.css'), 'utf8');
    expect(css).toContain(":root[data-theme='summer-day'] .voice-benchmark-page");
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('@media (max-width: 767px)');
  });
});
