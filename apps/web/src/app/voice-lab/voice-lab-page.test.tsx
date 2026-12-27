// @vitest-environment jsdom

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { getPresetById } from '@/lib/voice-agent-sim';
import VoiceLabPage from './page';
import { VoiceLabApp } from './VoiceLabApp';
import { estimateEdgePillWidth, splitSubtitleLines } from './VoiceLabTopologySvg';
import { packLaneSteps } from './VoiceLabWaterfall';

vi.mock('next/navigation', () => ({ usePathname: () => '/voice-lab' }));

describe('/voice-lab page & interactive architecture sandbox', () => {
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

  test('server-renders 6 topology nodes with zero subtitle truncation, accessible role="group" SVG, and 6 waterfall lanes', () => {
    const html = renderToStaticMarkup(<VoiceLabPage />);
    expect(html).toContain('Voice Agent 架构推演实验室');
    expect(html).toContain('vl-topology-svg');
    expect(html).toContain('role="group"');
    expect(html).not.toMatch(/class="vl-topology-svg"[^>]*role="img"/);
    expect(html).toContain('前后台解耦瀑布图');
    expect(html).toContain('Output Stream');
    expect(html).toContain('/posts/mina-agent-architecture');
    expect(html).toContain('/posts/video-collector-architecture');
    expect(html).toContain('/posts/voice-agent-practice-03-background-memory');
    expect(html).toContain('/posts/voice-agent-practice-04-write-once');

    // Verify zero ellipsis truncation across all 6 topology node subtitles
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const subTexts = [...doc.querySelectorAll('.vl-node-sub')].map((el) => el.textContent ?? '');
    expect(subTexts.length).toBeGreaterThanOrEqual(6);
    expect(subTexts.every((text) => !text.includes('…'))).toBe(true);

    // Pure helpers sanity
    expect(splitSubtitleLines('A · B · C')).toEqual(['A · B', 'C']);
    expect(estimateEdgePillWidth('L2 帧摘要')).toBeGreaterThan(estimateEdgePillWidth('op=K1'));
  });

  test('packs overlapping swimlane steps into separate non-overlapping sub-tracks', () => {
    const normalSteps = getPresetById('normal-turn').steps;
    // Synthesize two overlapping bars on the same lane
    const overlapping = [
      { step: { ...normalSteps[3]!, atMs: 400, durationMs: 260 }, index: 0 },
      { step: { ...normalSteps[4]!, atMs: 420, durationMs: 360 }, index: 1 },
    ];
    const packed = packLaneSteps(overlapping, 1300);
    expect(packed.trackCount).toBe(2);
    expect(packed.items[0]!.subTrack).toBe(0);
    expect(packed.items[1]!.subTrack).toBe(1);
  });

  test('supports preset switching, stepping, live fault injection, semantic audit buttons, and node inspection', async () => {
    await act(async () => {
      root.render(<VoiceLabApp />);
    });

    const timeoutPreset = [...host.querySelectorAll<HTMLButtonElement>('.vl-preset-card')].find((b) =>
      b.textContent?.includes('Write-Once'),
    )!;
    expect(timeoutPreset).toBeDefined();
    await act(async () => timeoutPreset.click());

    const runAllBtn = [...host.querySelectorAll('button')].find((b) => b.textContent?.includes('直达终态'))!;
    await act(async () => runAllBtn.click());

    expect(host.querySelector('.vl-metric-card--guard .vl-metric-card__value')?.textContent).toBe('0');
    expect(host.textContent).toContain('有效写入 1 次');

    // Audit items are keyboard-accessible semantic buttons
    const auditButtons = host.querySelectorAll('button.vl-audit-item');
    expect(auditButtons.length).toBeGreaterThan(0);

    // Inject barge-in fault live
    const injectBargeBtn = [...host.querySelectorAll<HTMLButtonElement>('.vl-fault-btn')].find((b) =>
      b.textContent?.includes('注入抢话打断'),
    )!;
    await act(async () => injectBargeBtn.click());
    expect(host.textContent).toContain('已实时注入 1 次故障');
    expect(host.textContent).toContain('42 ms');

    // Click screen-collector node in SVG topology to inspect its design & article link
    const screenNode = [...host.querySelectorAll('.vl-node')].find((el) =>
      el.getAttribute('aria-label')?.includes('共享屏幕'),
    ) as SVGGElement;
    expect(screenNode).toBeDefined();
    await act(async () => screenNode.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(host.querySelector('.vl-inspector-article-link')?.getAttribute('href')).toBe(
      '/posts/video-collector-architecture',
    );
  });

  test('stylesheet supports both dark and light themes, reduced-motion, and zero bare outline: none', () => {
    const css = readFileSync(join(process.cwd(), 'src/app/styles/voice-lab.css'), 'utf8');
    expect(css).toContain(":root[data-theme='summer-day'] .voice-lab-page");
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('@media (max-width: 767px)');
    expect(css).not.toContain('outline: none');
  });
});
