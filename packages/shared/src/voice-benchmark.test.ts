import { describe, expect, test } from 'vitest';

import {
  COMPARABLE_METRIC_KEYS,
  computeEditionDiff,
  parseCsvRows,
  reconcileEditionWithCsvs,
  resolveEditionComparability,
  validateBenchmarkDataset,
  type VoiceBenchmarkEdition,
  type VoiceBenchmarkEntry,
} from './voice-benchmark';

function makeEntry(overrides: Partial<VoiceBenchmarkEntry> = {}): VoiceBenchmarkEntry {
  return {
    id: 'model-a',
    name: 'Model A',
    provider: 'Acme',
    track: 'realtime',
    deployment: 'closed-api',
    openSource: false,
    license: null,
    toolCalling: true,
    chineseOptimized: false,
    chineseNote: null,
    evidenceTier: 'third-party-aa',
    metrics: {
      compositeIndex: 86.6,
      reasoningBba: 97.9,
      agenticTask: 75,
      tauVoice2: null,
      dynamics: 95.6,
      ttfaSec: 0.41,
      interruptStopSec: null,
      costUsdPerHour: 4.15,
      sessionPriceNote: null,
      arenaElo: 1023,
      arenaEloCi: [999, 1047],
      arenaSuccess: 90.7,
      werNote: null,
      chineseExpressionF1: null,
      sideTalkResponseRate: null,
    },
    highlights: ['Baseline model'],
    notes: null,
    sourceLabel: 'Artificial Analysis',
    sourceUrl: 'https://artificialanalysis.ai/speech-to-speech',
    observedDate: '2026-12-13',
    ...overrides,
  };
}

function makeEdition(overrides: Partial<VoiceBenchmarkEdition> = {}): VoiceBenchmarkEdition {
  return {
    editionId: '2026-12-13',
    periodLabel: '2026.12',
    publishedAt: '2026-12-13',
    articleSlug: 'voice-model-comparison-202612',
    articleTitle: 'Test',
    comparability: {
      compositeIndex: true,
      reasoningBba: true,
      agenticTask: true,
      arenaElo: true,
      ttfaSec: true,
      costUsdPerHour: true,
      reasons: {},
    },
    comparabilityNotice: null,
    summaryHighlights: ['Highlight'],
    downloadsBasePath: '/downloads/voice-models/2026-12-13',
    entries: [makeEntry()],
    ...overrides,
  };
}

describe('shared voice-benchmark core', () => {
  test('computeEditionDiff obeys explicit comparability flags instead of notice prose regexes', () => {
    const prev = makeEdition({
      editionId: '2026-12-13',
      entries: [makeEntry({ id: 'qwen', name: 'Qwen', metrics: { ...makeEntry().metrics, compositeIndex: 75.5, arenaElo: 851, costUsdPerHour: 4.77 } })],
    });
    const curr = makeEdition({
      editionId: '2026-12-27',
      comparabilityNotice: 'Plain notice without special regex keywords',
      comparability: {
        compositeIndex: false,
        reasoningBba: true,
        agenticTask: true,
        arenaElo: false,
        ttfaSec: true,
        costUsdPerHour: true,
        reasons: {
          compositeIndex: 'Display rounded to integer',
          arenaElo: 'Arena pool expanded and refitted',
        },
      },
      entries: [makeEntry({ id: 'qwen', name: 'Qwen', metrics: { ...makeEntry().metrics, compositeIndex: 75, arenaElo: 821, costUsdPerHour: 0.59 } })],
    });

    const diff = computeEditionDiff(curr, prev);
    expect(diff.indexComparable).toBe(false);
    expect(diff.eloComparable).toBe(false);
    expect(diff.costComparable).toBe(true);
    expect(diff.changedCount).toBe(1);
    expect(diff.byId.get('qwen')?.indexDelta).toBeNull();
    expect(diff.byId.get('qwen')?.eloDelta).toBeNull();
    expect(diff.byId.get('qwen')?.costDeltaUsd).toBe(-4.18);
    expect(diff.metricChanges).toEqual([
      { id: 'qwen', name: 'Qwen', provider: 'Acme', deltas: { costUsdPerHour: -4.18 } },
    ]);
  });

  test('reconcileEditionWithCsvs catches missing Arena/S2S rows and metric mismatches', () => {
    const edition = makeEdition({
      entries: [makeEntry({ name: 'Model A' })],
    });
    const s2sCsv = [
      'provider,model,index,reasoning,dynamics,agentic,elo,success,ttfa,cost',
      'Acme,Model A,86.6,97.9,95.6,75,1023,90.7,0.41,4.15',
      'Acme,Model Missing,80,95,90,60,1000,88,0.5,2.0',
    ].join('\n');
    const arenaCsv = [
      'rank,rank_range,model,elo,elo_ci_low,elo_ci_high,samples,success',
      '1,1-2,"Model A",1023,999,1047,500,90.7',
      '2,1-3,"Arena Missing, Oct 2026",1100,1080,1120,700,92.1',
    ].join('\n');

    expect(parseCsvRows(arenaCsv)[1]?.model).toBe('Arena Missing, Oct 2026');
    const errors = reconcileEditionWithCsvs(edition, { s2sCsv, arenaCsv });
    expect(errors).toHaveLength(2);
    expect(errors[0]).toContain('Model Missing');
    expect(errors[1]).toContain('Arena Missing, Oct 2026');
  });

  test('validateBenchmarkDataset enforces comparability reasons whenever any dimension is false', () => {
    const bad = {
      schemaVersion: 1,
      updatedAt: '2026-12-27',
      methodology: { title: 'M', principles: ['P'], metricDefinitions: [] },
      editions: [
        makeEdition({
          comparability: {
            compositeIndex: true,
            reasoningBba: false,
            agenticTask: true,
            arenaElo: true,
            ttfaSec: true,
            costUsdPerHour: true,
            reasons: {},
          },
        }),
      ],
    };
    const res = validateBenchmarkDataset(bad);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('comparability.reasons.reasoningBba'))).toBe(true);
    expect(resolveEditionComparability(null)).toEqual({
      compositeIndex: true,
      reasoningBba: true,
      agenticTask: true,
      arenaElo: true,
      ttfaSec: true,
      costUsdPerHour: true,
      reasons: {},
    });
    expect(COMPARABLE_METRIC_KEYS).toHaveLength(6);
  });
});
