import { describe, expect, test } from 'vitest';

import {
  PARETO_PRESETS,
  computeEditionDiff,
  computeParetoFrontier,
  filterBenchmarkEntries,
  formatMetricValue,
  getEditionById,
  getPreviousEdition,
  scoreEntryForScenario,
  sortBenchmarkEntries,
} from './voice-benchmark';
import { loadVoiceBenchmarkDataset } from './voice-benchmark-repository';

describe('voice benchmark core library', () => {
  const dataset = loadVoiceBenchmarkDataset();

  test('loads all verified biweekly editions with zero unverified $0 cost values', () => {
    const editionIds = dataset.editions.map((e) => e.editionId);
    expect(editionIds.slice(0, 5)).toEqual([
      '2026-11-01',
      '2026-11-15',
      '2026-11-29',
      '2026-12-13',
      '2026-12-27',
    ]);
    expect(dataset.editions.length).toBeGreaterThanOrEqual(5);

    for (const edition of dataset.editions) {
      expect(edition.entries.length).toBeGreaterThan(50);
      for (const entry of edition.entries) {
        expect(entry.metrics.costUsdPerHour).not.toBe(0);
      }
    }
  });

  test('filters entries by track, open source, tool calling, chinese optimization, and search query', () => {
    const latest = getEditionById(dataset, '2026-12-13');

    const openModels = filterBenchmarkEntries(latest.entries, { openSourceOnly: true });
    expect(openModels.length).toBeGreaterThanOrEqual(10);
    expect(openModels.every((m) => m.openSource)).toBe(true);

    const asrModels = filterBenchmarkEntries(latest.entries, { track: 'asr' });
    expect(asrModels.some((m) => m.id === 'elevenlabs-scribe-v3-live')).toBe(true);
    expect(asrModels.some((m) => m.id === 'sov-omni-1-mini')).toBe(true);

    const chineseTools = filterBenchmarkEntries(latest.entries, {
      chineseOptimizedOnly: true,
      toolCallingOnly: true,
    });
    expect(chineseTools.some((m) => m.id === 'qwen-audio-3-0-realtime-plus')).toBe(true);
    expect(chineseTools.every((m) => m.chineseOptimized && m.toolCalling === true)).toBe(true);

    const geminiSearch = filterBenchmarkEntries(latest.entries, { query: 'Gemini 4 Live' });
    expect(geminiSearch.map((m) => m.id)).toContain('gemini-4-live-high');
  });

  test('sorts ascending/descending while always placing null metrics at the end', () => {
    const latest = getEditionById(dataset, '2026-12-13');
    const byTtfa = sortBenchmarkEntries(latest.entries, 'ttfaSec');
    const firstNullIndex = byTtfa.findIndex((e) => e.metrics.ttfaSec === null);
    expect(firstNullIndex).toBeGreaterThan(0);
    expect(byTtfa.slice(firstNullIndex).every((e) => e.metrics.ttfaSec === null)).toBe(true);
    expect(byTtfa[0]!.metrics.ttfaSec).toBeLessThanOrEqual(byTtfa[1]!.metrics.ttfaSec!);

    const byIndex = sortBenchmarkEntries(latest.entries, 'compositeIndex');
    expect(byIndex[0]!.id).toBe('phonic-1-1-high');
    expect(byIndex[0]!.metrics.compositeIndex).toBe(90.2);
  });

  test('computes strict 2D Pareto frontier for latency vs cost and agentic vs latency', () => {
    const latest = getEditionById(dataset, '2026-12-13');
    const realtime = filterBenchmarkEntries(latest.entries, { track: 'realtime' });

    const latencyCostPreset = PARETO_PRESETS.find((p) => p.id === 'latency-vs-cost')!;
    const lcResult = computeParetoFrontier(realtime, latencyCostPreset);
    expect(lcResult.frontier.length).toBeGreaterThanOrEqual(2);
    // Gemini 4 Live High (0.41s, $4.15), Gemini 3.8 Live (1.18s, $0.84), Deepslate Opal (0.44s, $1.32) should be Pareto non-dominated
    expect(lcResult.frontierIds.has('gemini-4-live-high')).toBe(true);
    expect(lcResult.frontierIds.has('gemini-3-8-live')).toBe(true);
    expect(lcResult.frontierIds.has('deepslate-opal')).toBe(true);

    // Every non-frontier point must be strictly dominated by at least one frontier point
    for (const pt of lcResult.points) {
      if (pt.isPareto) continue;
      const dominatedByFrontier = lcResult.frontier.some(
        (f) => f.x <= pt.x && f.y <= pt.y && (f.x < pt.x || f.y < pt.y),
      );
      expect(dominatedByFrontier).toBe(true);
    }

    const agenticLatencyPreset = PARETO_PRESETS.find((p) => p.id === 'agentic-vs-latency')!;
    const alResult = computeParetoFrontier(realtime, agenticLatencyPreset);
    expect(alResult.frontierIds.has('gemini-4-live-high')).toBe(true);
    expect(alResult.frontierIds.has('phonic-1-1-high')).toBe(true);
  });

  test('computes biweekly diffs while respecting comparability guardrails', () => {
    const dec = getEditionById(dataset, '2026-12-13');
    const nov29 = getPreviousEdition(dataset, '2026-12-13')!;
    const decDiff = computeEditionDiff(dec, nov29);

    expect(decDiff.addedIds.has('gemini-4-live-high')).toBe(true);
    expect(decDiff.addedIds.has('moss-live')).toBe(true);
    // Dec 13 had AA v2.1 refit, so cross-edition Elo/Index deltas are intentionally withheld
    expect(decDiff.eloComparable).toBe(false);
    expect(decDiff.indexComparable).toBe(false);
    expect(decDiff.byId.get('phonic-1-1-high')?.eloDelta).toBeNull();
    expect(decDiff.byId.get('deepslate-opal')?.costDeltaUsd).toBe(-5.16);

    // Nov 15 vs Nov 1 had BBA integer->decimal precision update only, should not flag fake reasoning delta
    const nov15 = getEditionById(dataset, '2026-11-15');
    const nov01 = getPreviousEdition(dataset, '2026-11-15')!;
    const nov15Diff = computeEditionDiff(nov15, nov01);
    expect(nov15Diff.byId.get('qwen-audio-3-0-realtime-plus')?.reasoningDelta).toBeNull();
    expect(nov15Diff.addedIds.has('higgs-realtime-duplex-45b')).toBe(true);
  });

  test('scores entries transparently across engineering scenarios and formats nulls honestly', () => {
    const latest = getEditionById(dataset, '2026-12-13');
    const gemini4 = latest.entries.find((e) => e.id === 'gemini-4-live-high')!;
    const ming = latest.entries.find((e) => e.id === 'ming-3-0-audio-flash')!;

    const meetingScore = scoreEntryForScenario(gemini4, 'realtime-meeting');
    expect(meetingScore.score).toBeGreaterThan(75);
    expect(meetingScore.reasons.length).toBeGreaterThan(0);

    const openScoreClosed = scoreEntryForScenario(gemini4, 'private-open-source');
    expect(openScoreClosed.score).toBeNull();

    const openScoreMing = scoreEntryForScenario(ming, 'private-open-source');
    expect(openScoreMing.score).toBeGreaterThan(70);
    expect(openScoreMing.reasons).toContain('开源 (MIT)');

    expect(formatMetricValue(null, 's')).toBe('—');
    expect(formatMetricValue(0.41, 's')).toBe('0.41s');
    expect(formatMetricValue(4.15, '$/h')).toBe('$4.15');
    expect(formatMetricValue(97.9, '%')).toBe('97.9%');
  });
});
