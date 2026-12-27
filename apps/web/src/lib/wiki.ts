import { extractMarkdownHeadings, renderMarkdown } from '@starry-summer/markdown';

import rawWikiData from '../../content/wiki-data.json';
import type { RenderedWikiCard, RenderedWikiDataset, WikiDatasetRaw } from './wiki-types';

const WIKILINK_RE = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;

export function convertWikiLinksToMarkdown(markdown: string, validIds: Set<string>, titleMap: Map<string, string>): string {
  return String(markdown ?? '').replace(WIKILINK_RE, (_full, rawTarget: string, rawLabel?: string) => {
    const target = rawTarget.trim();
    const label = (rawLabel ?? titleMap.get(target) ?? target).trim();
    if (!validIds.has(target)) return label;
    return `[${label}](/wiki?doc=${encodeURIComponent(target)})`;
  });
}

function loadRawWikiDataset(): WikiDatasetRaw {
  return rawWikiData as unknown as WikiDatasetRaw;
}

let cachedPromise: Promise<RenderedWikiDataset> | null = null;

export async function loadRenderedWikiDataset(): Promise<RenderedWikiDataset> {
  if (cachedPromise) return cachedPromise;
  cachedPromise = renderWikiDataset(loadRawWikiDataset());
  return cachedPromise;
}

export async function renderWikiDataset(raw: WikiDatasetRaw): Promise<RenderedWikiDataset> {
  const validIds = new Set(raw.cards.map((c) => c.id));
  const titleMap = new Map(raw.cards.map((c) => [c.id, c.title]));
  const degreeMap = new Map<string, number>();

  for (const edge of raw.edges) {
    degreeMap.set(edge.source, (degreeMap.get(edge.source) ?? 0) + 1);
    degreeMap.set(edge.target, (degreeMap.get(edge.target) ?? 0) + 1);
  }

  const cards: RenderedWikiCard[] = await Promise.all(
    raw.cards.map(async (card) => {
      const bodyWithLinks = convertWikiLinksToMarkdown(card.bodyMarkdown, validIds, titleMap);
      const humanWithLinks = card.humanNotes
        ? convertWikiLinksToMarkdown(card.humanNotes, validIds, titleMap)
        : '';

      const [bodyHtml, humanNotesHtml] = await Promise.all([
        renderMarkdown(bodyWithLinks),
        humanWithLinks ? renderMarkdown(humanWithLinks) : Promise.resolve(''),
      ]);
      const headings = extractMarkdownHeadings(bodyWithLinks, 2, 3);
      const charCount = `${card.title}${card.description}${card.bodyMarkdown}${card.humanNotes}`.replace(/\s+/g, '').length;
      const blockCount = card.bodyMarkdown
        .split(/\n+/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0).length;

      return {
        ...card,
        bodyHtml,
        humanNotesHtml,
        headings,
        charCount,
        blockCount,
        degree: degreeMap.get(card.id) ?? 0,
      };
    }),
  );

  return {
    version: raw.version,
    syncedAt: raw.syncedAt,
    inspiration: raw.inspiration,
    cards,
    edges: raw.edges,
  };
}
