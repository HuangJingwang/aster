import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  buildBiweeklySummary,
  scaffoldNewEdition,
  validateBenchmarkDataset,
} from './sync-voice-benchmark.mjs';

const realDataset = JSON.parse(readFileSync('apps/web/content/voice-benchmark/snapshots.json', 'utf8'));
const publicContent = JSON.parse(readFileSync('apps/web/content/public-content.json', 'utf8'));
const publishedSlugs = new Set((Array.isArray(publicContent) ? publicContent : publicContent.items ?? []).map((x) => x.slug));

// 1. Validate real repository snapshots.json against public-content.json
const realCheck = validateBenchmarkDataset(realDataset, { publishedSlugs });
assert.equal(realCheck.valid, true, `Expected real snapshots.json to be valid, got: ${realCheck.errors.join('; ')}`);
assert.ok(realCheck.stats.editionCount >= 5, `Expected >= 5 editions, got ${realCheck.stats.editionCount}`);
assert.ok(realCheck.stats.latestEditionId >= '2026-12-27');

// 2. Reject non-monotonic edition IDs, missing article slugs, duplicate ids, and unverified $0 cost
const brokenDataset = {
  schemaVersion: 1,
  updatedAt: '2026-12-13',
  methodology: { title: 'Test', principles: ['Honest nulls'], metricDefinitions: [] },
  editions: [
    {
      editionId: '2026-11-15',
      periodLabel: 'Period A',
      publishedAt: '2026-11-15',
      articleSlug: 'missing-article-slug',
      articleTitle: 'Missing',
      comparabilityNotice: null,
      summaryHighlights: [],
      downloadsBasePath: '/downloads/voice-models/2026-11-15',
      entries: [
        {
          id: 'dup-model',
          name: 'Model A',
          provider: 'Provider',
          track: 'realtime',
          deployment: 'closed-api',
          openSource: false,
          license: null,
          toolCalling: true,
          chineseOptimized: false,
          chineseNote: null,
          evidenceTier: 'third-party-aa',
          metrics: {
            compositeIndex: 80, reasoningBba: 95, agenticTask: 60, tauVoice2: null, dynamics: 90,
            ttfaSec: 0.5, interruptStopSec: null, costUsdPerHour: 0, sessionPriceNote: null,
            arenaElo: 1000, arenaEloCi: [1050, 990], arenaSuccess: 85, werNote: null,
            chineseExpressionF1: null, sideTalkResponseRate: null,
          },
          highlights: [],
          notes: null,
          sourceLabel: 'AA',
          sourceUrl: 'https://artificialanalysis.ai/speech-to-speech',
          observedDate: '2026-11-15',
        },
        {
          id: 'dup-model',
          name: 'Model A Duplicate',
          provider: 'Provider',
          track: 'invalid-track',
          deployment: 'closed-api',
          openSource: false,
          license: null,
          toolCalling: false,
          chineseOptimized: false,
          chineseNote: null,
          evidenceTier: 'third-party-aa',
          metrics: {
            compositeIndex: null, reasoningBba: null, agenticTask: null, tauVoice2: null, dynamics: null,
            ttfaSec: -1, interruptStopSec: null, costUsdPerHour: null, sessionPriceNote: null,
            arenaElo: null, arenaEloCi: null, arenaSuccess: null, werNote: null,
            chineseExpressionF1: null, sideTalkResponseRate: null,
          },
          highlights: [],
          notes: null,
          sourceLabel: 'AA',
          sourceUrl: 'not-a-url',
          observedDate: '2026-11-15',
        },
      ],
    },
    {
      editionId: '2026-11-01',
      periodLabel: 'Out of order',
      publishedAt: '2026-11-01',
      articleSlug: 'voice-model-comparison-202610',
      articleTitle: 'Out of order',
      comparabilityNotice: null,
      summaryHighlights: [],
      downloadsBasePath: '/downloads/voice-models/2026-11-01',
      entries: [],
    },
  ],
};

const brokenCheck = validateBenchmarkDataset(brokenDataset, { publishedSlugs });
assert.equal(brokenCheck.valid, false);
assert.ok(brokenCheck.errors.some((e) => e.includes('missing-article-slug')));
assert.ok(brokenCheck.errors.some((e) => e.includes('costUsdPerHour must not be 0')));
assert.ok(brokenCheck.errors.some((e) => e.includes('arenaEloCi')));
assert.ok(brokenCheck.errors.some((e) => e.includes('duplicate entry id')));
assert.ok(brokenCheck.errors.some((e) => e.includes('invalid track')));
assert.ok(brokenCheck.errors.some((e) => e.includes('monotonically increasing')));

// 3. Summary compares latest vs previous edition accurately (and preserves 2026-12-13 diff accuracy)
const dec13Slice = { ...realDataset, editions: realDataset.editions.filter((e) => e.editionId <= '2026-12-13') };
const dec13Summary = buildBiweeklySummary(dec13Slice);
assert.equal(dec13Summary.latestEditionId, '2026-12-13');
assert.equal(dec13Summary.previousEditionId, '2026-11-29');
assert.ok(dec13Summary.added.some((item) => item.id === 'gemini-4-live-high'));
assert.ok(dec13Summary.added.some((item) => item.id === 'moss-live'));
assert.ok(dec13Summary.markdown.includes('Gemini 4 Live (High)'));
assert.ok(dec13Summary.markdown.includes('v2.1'));

const latestSummary = buildBiweeklySummary(realDataset);
assert.equal(latestSummary.latestEditionId, realCheck.stats.latestEditionId);
assert.ok(latestSummary.previousEditionId < latestSummary.latestEditionId);

// 4. Scaffold creates a valid forward edition draft and rejects past/current dates
const latestDate = new Date(`${realCheck.stats.latestEditionId}T00:00:00Z`);
const nextDate = new Date(latestDate.getTime() + 14 * 86400_000).toISOString().slice(0, 10);
const nextSlug = `voice-model-comparison-${nextDate.replace(/-/g, '')}`;
const draft = scaffoldNewEdition(realDataset, {
  editionId: nextDate,
  periodLabel: `Future ${nextDate}`,
});
assert.equal(draft.editionId, nextDate);
assert.equal(draft.articleSlug, nextSlug);
assert.ok(draft.entries.length >= 45);
assert.throws(() => scaffoldNewEdition(realDataset, { editionId: realCheck.stats.latestEditionId }), /strictly greater/);

console.log('voice benchmark sync tests passed');
