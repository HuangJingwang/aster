import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, test } from 'vitest';

import {
  getAuthorshipDisplay,
  isAiAuthorship,
  normalizeAuthorshipFilter,
  normalizeContentAuthorship,
} from './content-authorship';
import type { SiteContentItem } from './content-types';

describe('content authorship helpers', () => {
  test('leaves hand-written content clean without a badge and distinguishes AI assisted vs generated', () => {
    expect(getAuthorshipDisplay(undefined)).toBeNull();
    expect(getAuthorshipDisplay('human')).toBeNull();
    expect(isAiAuthorship(undefined)).toBe(false);
    expect(isAiAuthorship('human')).toBe(false);

    const assisted = getAuthorshipDisplay('ai-assisted', 'original');
    expect(assisted?.label).toBe('AI 润色');
    expect(assisted?.tone).toBe('assisted');
    expect(isAiAuthorship('ai-assisted')).toBe(true);

    const translated = getAuthorshipDisplay('ai-assisted', 'repost');
    expect(translated?.label).toBe('AI 译制');
    expect(translated?.tone).toBe('assisted');

    const generated = getAuthorshipDisplay('ai-generated', 'original');
    expect(generated?.label).toBe('AI 撰写');
    expect(generated?.tone).toBe('generated');
    expect(isAiAuthorship('ai-generated')).toBe(true);
  });

  test('normalizes authorship values and archive filter params safely', () => {
    expect(normalizeContentAuthorship('human')).toBe('human');
    expect(normalizeContentAuthorship('ai-assisted')).toBe('ai-assisted');
    expect(normalizeContentAuthorship('ai-generated')).toBe('ai-generated');
    expect(normalizeContentAuthorship('unknown')).toBeUndefined();

    expect(normalizeAuthorshipFilter('human')).toBe('human');
    expect(normalizeAuthorshipFilter('ai')).toBe('ai');
    expect(normalizeAuthorshipFilter('all')).toBe('all');
    expect(normalizeAuthorshipFilter('invalid')).toBe('all');
    expect(normalizeAuthorshipFilter(null)).toBe('all');
  });

  test('public repository content distinguishes hand-written posts from AI-labeled entries', () => {
    const items = JSON.parse(
      readFileSync(join(process.cwd(), 'content', 'public-content.json'), 'utf8'),
    ) as SiteContentItem[];
    const bySlug = new Map(items.map((item) => [item.slug, item]));

    expect(bySlug.get('why-starry-summer')?.authorship).toBeUndefined();
    expect(bySlug.get('juejin-7645208859775418403')?.authorship).toBeUndefined();
    expect(bySlug.get('juejin-7453005040572432411')?.authorship).toBeUndefined();

    expect(bySlug.get('juejin-7679977795863937064')?.authorship).toBe('ai-assisted');
    expect(bySlug.get('juejin-7680833071233531938')?.authorship).toBe('ai-assisted');
    expect(bySlug.get('transformer-from-token-to-generation')?.authorship).toBe('ai-assisted');
    expect(bySlug.get('voice-ai-and-voice-agents-primer-zh')?.authorship).toBe('ai-assisted');

    expect(bySlug.get('juejin-7615915954711691304')?.authorship).toBe('ai-generated');
    expect(bySlug.get('websocket-gateway-overhaul')?.authorship).toBe('ai-generated');
    expect(bySlug.get('personal-llm-wiki-design')?.authorship).toBe('ai-generated');
    expect(bySlug.get('qq-fish')?.authorship).toBe('ai-generated');
  });
});
