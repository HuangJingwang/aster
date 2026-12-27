import { describe, expect, test } from 'vitest';

import {
  buildWikiContextPack,
  computeConstellationLayout,
  getRelatedWikiCards,
  searchWikiCards,
} from './wiki-types';
import { convertWikiLinksToMarkdown, loadRenderedWikiDataset } from './wiki';

describe('wiki dataset and helpers', () => {
  test('loadRenderedWikiDataset loads synced wiki cards with HTML, headings, and valid graph edges', async () => {
    const dataset = await loadRenderedWikiDataset();
    expect(dataset.cards.length).toBeGreaterThanOrEqual(20);
    expect(dataset.edges.length).toBeGreaterThanOrEqual(20);
    expect(dataset.inspiration.url).toBe('https://github.com/siyuan-note/siyuan');

    const voice = dataset.cards.find((c) => c.id === 'concept/voice-agent');
    expect(voice).toBeDefined();
    expect(voice!.title).toBe('Voice Agent 实时语音');
    expect(voice!.headings.length).toBeGreaterThanOrEqual(2);
    expect(voice!.bodyHtml).toContain('/wiki?doc=');
    expect(voice!.provenance.some((p) => p.href?.startsWith('/posts/'))).toBe(true);
  });

  test('convertWikiLinksToMarkdown links known targets and degrades unknown targets to plain text', () => {
    const valid = new Set(['concept/voice-agent']);
    const titles = new Map([['concept/voice-agent', 'Voice Agent 实时语音']]);
    const out = convertWikiLinksToMarkdown(
      '见 [[concept/voice-agent|实时语音]] 与 [[concept/missing|不存在]]',
      valid,
      titles,
    );
    expect(out).toBe('见 [实时语音](/wiki?doc=concept%2Fvoice-agent) 与 不存在');
  });

  test('related cards, search, context pack, and constellation layout behave deterministically', async () => {
    const dataset = await loadRenderedWikiDataset();
    const voice = dataset.cards.find((c) => c.id === 'concept/voice-agent')!;
    const related = getRelatedWikiCards(voice.id, dataset.cards, dataset.edges);
    expect(related.length).toBeGreaterThanOrEqual(3);
    expect(related.every((r) => r.id !== voice.id)).toBe(true);

    const hits = searchWikiCards(dataset.cards, '前后台', 'pattern');
    expect(hits.length).toBeGreaterThanOrEqual(1);
    expect(hits.every((h) => h.type === 'pattern')).toBe(true);

    const pack = buildWikiContextPack(voice, related, '我还没搞懂唤醒缓冲区长度怎么定');
    expect(pack).toContain('# Voice Agent 实时语音');
    expect(pack).toContain('我还没搞懂唤醒缓冲区长度怎么定');
    expect(pack).toContain('## 关联背景笔记');

    const pos = computeConstellationLayout(dataset.cards, dataset.edges, 280, 236);
    expect(pos).toHaveLength(dataset.cards.length);
    for (const n of pos) {
      expect(n.x).toBeGreaterThanOrEqual(0);
      expect(n.x).toBeLessThanOrEqual(280);
      expect(n.y).toBeGreaterThanOrEqual(0);
      expect(n.y).toBeLessThanOrEqual(236);
    }
  });
});
