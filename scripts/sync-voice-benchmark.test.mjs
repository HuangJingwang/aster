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

// 1. Validate real repository snapshots.json against public-content.json AND raw CSV downloads
const realCheck = validateBenchmarkDataset(realDataset, {
  publishedSlugs,
  publicDir: 'apps/web/public',
});
assert.equal(realCheck.valid, true, `Expected real snapshots.json to be valid, got: ${realCheck.errors.join('; ')}`);
assert.ok(realCheck.stats.editionCount >= 5, `Expected >= 5 editions, got ${realCheck.stats.editionCount}`);
assert.ok(realCheck.stats.latestEditionId >= '2026-12-27');
assert.ok(realCheck.stats.latestEntryCount >= 67, `Expected >= 67 entries in 2026-12-27, got ${realCheck.stats.latestEntryCount}`);

// 2. Reject non-monotonic edition IDs, missing comparability, missing article slugs, duplicate ids, unverified $0 cost, and CSV mismatches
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
      comparability: {
        compositeIndex: false,
        reasoningBba: true,
        agenticTask: true,
        arenaElo: true,
        ttfaSec: true,
        costUsdPerHour: true,
        reasons: {},
      },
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
          highlights: [''],
          notes: null,
          sourceLabel: 'AA',
          sourceUrl: 'not-a-url',
          observedDate: 'bad-date',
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
assert.ok(brokenCheck.errors.some((e) => e.includes('comparability.reasons.compositeIndex')));
assert.ok(brokenCheck.errors.some((e) => e.includes('comparability object is required')));
assert.ok(brokenCheck.errors.some((e) => e.includes('costUsdPerHour must not be 0')));
assert.ok(brokenCheck.errors.some((e) => e.includes('arenaEloCi')));
assert.ok(brokenCheck.errors.some((e) => e.includes('duplicate entry id')));
assert.ok(brokenCheck.errors.some((e) => e.includes('invalid track')));
assert.ok(brokenCheck.errors.some((e) => e.includes('highlights must be an array of non-empty strings')));
assert.ok(brokenCheck.errors.some((e) => e.includes('observedDate must match YYYY-MM-DD')));
assert.ok(brokenCheck.errors.some((e) => e.includes('monotonically increasing')));

// 3. Summary respects explicit comparability across 2026-12-13 and 2026-12-27
const dec13Slice = { ...realDataset, editions: realDataset.editions.filter((e) => e.editionId <= '2026-12-13') };
const dec13Summary = buildBiweeklySummary(dec13Slice);
assert.equal(dec13Summary.latestEditionId, '2026-12-13');
assert.equal(dec13Summary.previousEditionId, '2026-11-29');
assert.equal(dec13Summary.comparability.compositeIndex, false);
assert.equal(dec13Summary.comparability.arenaElo, false);
assert.ok(dec13Summary.added.some((item) => item.id === 'gemini-4-live-high'));
assert.ok(dec13Summary.added.some((item) => item.id === 'moss-live'));
assert.ok(dec13Summary.markdown.includes('Gemini 4 Live (High)'));
assert.ok(dec13Summary.markdown.includes('v2.1'));

const latestSummary = buildBiweeklySummary(realDataset);
assert.equal(latestSummary.latestEditionId, '2026-12-27');
assert.equal(latestSummary.previousEditionId, '2026-12-13');
assert.equal(latestSummary.comparability.compositeIndex, false);
assert.equal(latestSummary.comparability.arenaElo, false);
// Must NOT emit fake Elo or integer-rounded compositeIndex changes in 2026-12-27
assert.equal(latestSummary.metricChanges.length, 1);
assert.equal(latestSummary.metricChanges[0].id, 'qwen-audio-3-0-realtime-flash');
assert.equal(latestSummary.metricChanges[0].deltas.costUsdPerHour, -4.18);
assert.ok(latestSummary.markdown.includes('-$4.18/h'), 'Expected properly formatted negative currency -$4.18/h');
assert.ok(!latestSummary.markdown.includes('$-4.18'), 'Must never format negative currency as $-4.18');
// Must NOT falsely remove any of the 6 carried Arena-only models
assert.ok(!latestSummary.removed.some((r) => r.id === 'cartesia-managed-agents'));
assert.ok(!latestSummary.removed.some((r) => r.id === 'deepgram-voice-agent'));
assert.ok(latestSummary.added.some((a) => a.id === 'nova-2-5-sonic'));
assert.ok(latestSummary.added.some((a) => a.id === 'retell-ai-default-agent'));

// 4. Scaffold preserves carried highlights, includes comparability, and rejects past/current dates
const latestDate = new Date(`${realCheck.stats.latestEditionId}T00:00:00Z`);
const nextDate = new Date(latestDate.getTime() + 14 * 86400_000).toISOString().slice(0, 10);
const nextSlug = `voice-model-comparison-${nextDate.replace(/-/g, '')}`;
const draft = scaffoldNewEdition(realDataset, {
  editionId: nextDate,
  periodLabel: `Future ${nextDate}`,
});
assert.equal(draft.editionId, nextDate);
assert.equal(draft.articleSlug, nextSlug);
assert.ok(draft.comparability && typeof draft.comparability.arenaElo === 'boolean');
assert.ok(draft.entries.length >= 65);
const carriedGemini4 = draft.entries.find((e) => e.id === 'gemini-4-live-high');
assert.ok(carriedGemini4 && carriedGemini4.highlights.length > 0, 'scaffoldNewEdition must preserve carried highlights');
assert.throws(() => scaffoldNewEdition(realDataset, { editionId: realCheck.stats.latestEditionId }), /strictly greater/);

console.log('voice benchmark sync tests passed');
