// @vitest-environment jsdom

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { loadRenderedWikiDataset } from '@/lib/wiki';

import { WikiWorkspace } from './WikiWorkspace';

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  window.localStorage.clear();
  window.history.replaceState(null, '', '/wiki');
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

describe('/wiki workspace', () => {
  test('renders SiYuan-inspired multi-tab workspace, document tree, outline, mini graph, and attribution', async () => {
    const dataset = await loadRenderedWikiDataset();
    await act(async () => root.render(<WikiWorkspace dataset={dataset} />));

    expect(host.querySelector('h1')?.textContent).toBe('Voice Agent 实时语音');
    expect(host.querySelectorAll('.wk-tab').length).toBeGreaterThanOrEqual(2);
    expect(host.querySelector('.wk-outline')?.textContent).toContain('核心要点');
    expect(host.querySelector('svg[aria-label="关系图谱缩略图"]')).not.toBeNull();
    const creditLink = host.querySelector<HTMLAnchorElement>('.wk-statusbar a');
    expect(creditLink?.getAttribute('href')).toBe('https://github.com/siyuan-note/siyuan');
    expect(creditLink?.textContent).toContain('思源笔记');
  });

  test('supports multi-tab switching, search filtering, and backlinks/sources toggle', async () => {
    const dataset = await loadRenderedWikiDataset();
    await act(async () => root.render(<WikiWorkspace dataset={dataset} />));

    // Switch to a companion tab
    const tabs = [...host.querySelectorAll<HTMLElement>('.wk-tab')];
    expect(tabs.length).toBeGreaterThanOrEqual(2);
    await act(async () => tabs[1]!.click());
    expect(host.querySelector('h1')?.textContent).toBe(tabs[1]!.getAttribute('title'));

    // Filter sidebar by type = decision
    const decisionBtn = [...host.querySelectorAll<HTMLButtonElement>('.wk-pill')].find((b) => b.textContent === '选型');
    expect(decisionBtn).toBeDefined();
    await act(async () => decisionBtn!.click());
    const rows = [...host.querySelectorAll('.wk-doc-row')];
    expect(rows.length).toBe(dataset.cards.filter((c) => c.type === 'decision').length);

    // Switch right panel to 参考资料
    const sourcesTab = [...host.querySelectorAll<HTMLButtonElement>('.wk-subtab')].find((b) =>
      b.textContent?.includes('参考资料'),
    );
    expect(sourcesTab).toBeDefined();
    await act(async () => sourcesTab!.click());
    expect(sourcesTab!.getAttribute('aria-selected')).toBe('true');
  });
});
