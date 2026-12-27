import { describe, expect, test } from 'vitest';

import {
  PARETO_PRESETS,
  computeEditionDiff,
  computeParetoFrontier,
  computeParetoLabelLayout,
  filterBenchmarkEntries,
  formatEditionSpan,
  formatMetricValue,
  formatSignedDelta,
  getEditionById,
  getFastestQualifiedEntry,
  getOptimalRegionHint,
  getPreviousEdition,
  scoreEntryForScenario,
  sortBenchmarkEntries,
} from './voice-benchmark';
import { clearVoiceBenchmarkCache, loadVoiceBenchmarkDataset } from './voice-benchmark-repository';

describe('voice benchmark core library', () => {
  const dataset = loadVoiceBenchmarkDataset();

  test('loads all verified biweekly editions with mtime caching, zero $0 costs, and complete 2026-12-27 Arena entries', () => {
    const cachedAgain = loadVoiceBenchmarkDataset();
    expect(cachedAgain).toBe(dataset);
    clearVoiceBenchmarkCache();
    const reloaded = loadVoiceBenchmarkDataset();
    expect(reloaded).not.toBe(dataset);

    const editionIds = reloaded.editions.map((e) => e.editionId);
    expect(editionIds.slice(0, 5)).toEqual([
      '2026-11-01',
      '2026-11-15',
      '2026-11-29',
      '2026-12-13',
      '2026-12-27',
    ]);

    for (const edition of reloaded.editions) {
      expect(edition.entries.length).toBeGreaterThan(50);
      expect(edition.comparability).toBeDefined();
      for (const entry of edition.entries) {
        expect(entry.metrics.costUsdPerHour).not.toBe(0);
      }
    }

    // Verify all 8 reconciled Arena-only models exist in 2026-12-27
    const dec27 = getEditionById(reloaded, '2026-12-27');
    expect(dec27.entries.length).toBeGreaterThanOrEqual(67);
    const ids27 = new Set(dec27.entries.map((e) => e.id));
    for (const expectedId of [
      'cartesia-managed-agents',
      'elevenlabs-agents-october-2026-default-cascaded-system',
      'elevenlabs-agents-july-2026-default-cascaded-system',
      'inworld-realtime',
      'nova-sonic',
      'deepgram-voice-agent',
      'nova-2-5-sonic',
      'retell-ai-default-agent',
    ]) {
      expect(ids27.has(expectedId)).toBe(true);
    }

    // Verify realtime1-mini notes and legacy Cekura v1.0 interruptStopSec cleanup
    const rt1Mini = dec27.entries.find((e) => e.id === 'realtime1-mini')!;
    expect(rt1Mini.notes).toContain('fish_omni');
    expect(rt1Mini.notes).toContain('TTS');
    expect(rt1Mini.notes).toContain('$500k');

    const qwenPlus27 = dec27.entries.find((e) => e.id === 'qwen-audio-3-0-realtime-plus')!;
    expect(qwenPlus27.metrics.interruptStopSec).toBeNull();
    expect(qwenPlus27.notes).toContain('CK-Turn v2.0');
  });

  test('filters entries accurately including corrected sov-omni-1-mini track in 2026-12-13', () => {
    const dec13 = getEditionById(dataset, '2026-12-13');

    const openModels = filterBenchmarkEntries(dec13.entries, { openSourceOnly: true });
    expect(openModels.length).toBeGreaterThanOrEqual(10);
    expect(openModels.every((m) => m.openSource)).toBe(true);

    const asrModels = filterBenchmarkEntries(dec13.entries, { track: 'asr' });
    expect(asrModels.some((m) => m.id === 'elevenlabs-scribe-v3-live')).toBe(true);
    expect(asrModels.some((m) => m.id === 'qwen-audio-3-1-understanding')).toBe(true);
    expect(asrModels.some((m) => m.id === 'sov-omni-1-mini')).toBe(false);

    const realtimeModels = filterBenchmarkEntries(dec13.entries, { track: 'realtime' });
    expect(realtimeModels.some((m) => m.id === 'sov-omni-1-mini')).toBe(true);

    const chineseTools = filterBenchmarkEntries(dec13.entries, {
      chineseOptimizedOnly: true,
      toolCallingOnly: true,
    });
    expect(chineseTools.some((m) => m.id === 'qwen-audio-3-0-realtime-plus')).toBe(true);
    expect(chineseTools.every((m) => m.chineseOptimized && m.toolCalling === true)).toBe(true);

    const geminiSearch = filterBenchmarkEntries(dec13.entries, { query: 'Gemini 4 Live' });
    expect(geminiSearch.map((m) => m.id)).toContain('gemini-4-live-high');
  });

  test('sorts ascending/descending while always placing null metrics at the end', () => {
    const dec13 = getEditionById(dataset, '2026-12-13');
    const byTtfa = sortBenchmarkEntries(dec13.entries, 'ttfaSec');
    const firstNullIndex = byTtfa.findIndex((e) => e.metrics.ttfaSec === null);
    expect(firstNullIndex).toBeGreaterThan(0);
    expect(byTtfa.slice(firstNullIndex).every((e) => e.metrics.ttfaSec === null)).toBe(true);
    expect(byTtfa[0]!.metrics.ttfaSec).toBeLessThanOrEqual(byTtfa[1]!.metrics.ttfaSec!);

    const byIndex = sortBenchmarkEntries(dec13.entries, 'compositeIndex');
    expect(byIndex[0]!.id).toBe('phonic-1-1-high');
    expect(byIndex[0]!.metrics.compositeIndex).toBe(90.2);
  });

  test('computes strict 2D Pareto frontier, dynamic region hints, and collision-free label layouts across all 4 tabs', () => {
    expect(getOptimalRegionHint(PARETO_PRESETS[0]!)).toBe('↙ 最优区域：更快且更省');
    expect(getOptimalRegionHint(PARETO_PRESETS[1]!)).toBe('↖ 最优区域：更强且更快');
    expect(getOptimalRegionHint(PARETO_PRESETS[2]!)).toBe('↖ 最优区域：更强且更省');
    expect(getOptimalRegionHint(PARETO_PRESETS[3]!)).toBe('↖ 最优区域：更强且更快');

    for (const edId of ['2026-12-13', '2026-12-27']) {
      const edition = getEditionById(dataset, edId);
      const realtime = filterBenchmarkEntries(edition.entries, { track: 'realtime' });

      for (const preset of PARETO_PRESETS) {
        const result = computeParetoFrontier(realtime, preset);
        expect(result.frontier.length).toBeGreaterThanOrEqual(2);

        // Non-frontier dominance check
        for (const pt of result.points) {
          if (pt.isPareto) continue;
          const nx = (v: number) => (preset.xDirection === 'higher' ? v : -v);
          const ny = (v: number) => (preset.yDirection === 'higher' ? v : -v);
          const dominatedByFrontier = result.frontier.some(
            (f) => nx(f.x) >= nx(pt.x) && ny(f.y) >= ny(pt.y) && (nx(f.x) > nx(pt.x) || ny(f.y) > ny(pt.y)),
          );
          expect(dominatedByFrontier).toBe(true);
        }

        // Collision-free label layout verification
        const xs = result.points.map((p) => p.x);
        const ys = result.points.map((p) => p.y);
        const xSpan = Math.max(Math.max(...xs) - Math.min(...xs), 0.25);
        const ySpan = Math.max(Math.max(...ys) - Math.min(...ys), 0.25);
        const xMin = Math.max(0, Math.min(...xs) - xSpan * 0.08);
        const xMax = Math.max(...xs) + xSpan * 0.1;
        const yMin = Math.max(0, Math.min(...ys) - ySpan * 0.1);
        const yMax = Math.max(...ys) + ySpan * 0.1;
        const plotW = 840 - 68 - 34;
        const plotH = 400 - 34 - 54;
        const toX = (v: number) => 68 + ((v - xMin) / Math.max(xMax - xMin, 1e-6)) * plotW;
        const toY = (v: number) => 34 + plotH - ((v - yMin) / Math.max(yMax - yMin, 1e-6)) * plotH;

        const allPoints = result.points.map((pt) => ({
          id: pt.entry.id,
          label: pt.entry.name.replace(/\s*\([^)]*\)/g, ''),
          cx: toX(pt.x),
          cy: toY(pt.y),
          priority: pt.isPareto ? 1 : 0,
          showLabel: pt.isPareto,
        }));
        const frontierCoords = result.frontier.map((pt) => ({ cx: toX(pt.x), cy: toY(pt.y) }));
        const bounds = { left: 74, right: 800, top: 40, bottom: 340 };
        const placements = [...computeParetoLabelLayout(allPoints, frontierCoords, bounds).values()];

        for (let i = 0; i < placements.length; i += 1) {
          const a = placements[i]!.box;
          expect(a.left).toBeGreaterThanOrEqual(bounds.left - 1);
          expect(a.right).toBeLessThanOrEqual(bounds.right + 1);
          expect(a.top).toBeGreaterThanOrEqual(bounds.top - 1);
          expect(a.bottom).toBeLessThanOrEqual(bounds.bottom + 1);
          for (let j = i + 1; j < placements.length; j += 1) {
            const b = placements[j]!.box;
            const overlaps = !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
            expect(overlaps, `${edId} ${preset.id}: label overlap between ${placements[i]!.id} and ${placements[j]!.id}`).toBe(false);
          }
        }
      }
    }
  });

  test('computes data-driven biweekly diffs across all editions without fake 2026-12-27 Elo/index deltas', () => {
    const dec27 = getEditionById(dataset, '2026-12-27');
    const dec13 = getPreviousEdition(dataset, '2026-12-27')!;
    const dec27Diff = computeEditionDiff(dec27, dec13);

    expect(dec27Diff.indexComparable).toBe(false);
    expect(dec27Diff.eloComparable).toBe(false);
    expect(dec27Diff.costComparable).toBe(true);
    expect(dec27Diff.changedCount).toBe(1);
    expect(dec27Diff.byId.get('qwen-audio-3-0-realtime-flash')?.costDeltaUsd).toBe(-4.18);
    expect(dec27Diff.byId.get('qwen-audio-3-0-realtime-flash')?.eloDelta).toBeNull();
    expect(dec27Diff.byId.get('gemini-4-live-high')?.indexDelta).toBeNull();
    expect(dec27Diff.byId.get('gemini-4-live-high')?.eloDelta).toBeNull();
    expect(dec27Diff.removedEntries.some((e) => e.id === 'cartesia-managed-agents')).toBe(false);
    expect(dec27Diff.addedIds.has('nova-2-5-sonic')).toBe(true);
    expect(dec27Diff.addedIds.has('retell-ai-default-agent')).toBe(true);

    // 2026-11-29 explicitly disables agenticTask and arenaElo comparability
    const nov29 = getEditionById(dataset, '2026-11-29');
    const nov15 = getPreviousEdition(dataset, '2026-11-29')!;
    const nov29Diff = computeEditionDiff(nov29, nov15);
    expect(nov29Diff.agenticComparable).toBe(false);
    expect(nov29Diff.eloComparable).toBe(false);

    // 2026-11-15 disables reasoningBba comparability (integer->decimal)
    const nov01 = getPreviousEdition(dataset, '2026-11-15')!;
    const nov15Diff = computeEditionDiff(nov15, nov01);
    expect(nov15Diff.reasoningComparable).toBe(false);
    expect(nov15Diff.byId.get('qwen-audio-3-0-realtime-plus')?.reasoningDelta).toBeNull();
  });

  test('enforces scenario eligibility gates, fixed denominators, Hero KPI quality filter, and currency sign formatting', () => {
    const dec27 = getEditionById(dataset, '2026-12-27');
    const gemini4 = dec27.entries.find((e) => e.id === 'gemini-4-live-high')!;
    const ming = dec27.entries.find((e) => e.id === 'ming-3-0-audio-flash')!;
    const rt1Mini = dec27.entries.find((e) => e.id === 'realtime1-mini')!;
    const sovOmni = dec27.entries.find((e) => e.id === 'sov-omni-1-mini')!;
    const inkling = dec27.entries.find((e) => e.id === 'inkling-interaction')!;
    const raon = dec27.entries.find((e) => e.id === 'raon-speechchat')!;
    const cartesia = dec27.entries.find((e) => e.id === 'cartesia-managed-agents')!;
    const grok = dec27.entries.find((e) => e.id === 'grok-voice-3-0')!;

    // best-value rejects models missing costUsdPerHour (Inkling)
    expect(scoreEntryForScenario(inkling, 'best-value').score).toBeNull();
    expect(scoreEntryForScenario(rt1Mini, 'best-value').score).toBeGreaterThan(75);

    // low-latency-support rejects low-reasoning Raon (57.5%) and TTFA-less Cartesia
    expect(scoreEntryForScenario(raon, 'low-latency-support').score).toBeNull();
    expect(scoreEntryForScenario(cartesia, 'low-latency-support').score).toBeNull();
    expect(scoreEntryForScenario(grok, 'low-latency-support').score).toBeGreaterThan(75);

    // realtime-meeting scores well-evaluated models cleanly
    expect(scoreEntryForScenario(gemini4, 'realtime-meeting').score).toBeGreaterThan(75);

    // private-open-source: missing TTFA (sov-omni) must NOT beat Ming or Realtime1-Mini
    expect(scoreEntryForScenario(gemini4, 'private-open-source').score).toBeNull();
    const mingScore = scoreEntryForScenario(ming, 'private-open-source').score!;
    const rt1Score = scoreEntryForScenario(rt1Mini, 'private-open-source').score!;
    const sovScore = scoreEntryForScenario(sovOmni, 'private-open-source').score!;
    expect(mingScore).toBeGreaterThan(70);
    expect(rt1Score).toBeGreaterThan(sovScore);
    expect(mingScore).toBeGreaterThan(sovScore);

    // Hero KPI fastest TTFA excludes low-reasoning Raon (0.04s, compositeIndex=null)
    const fastest = getFastestQualifiedEntry(dec27.entries);
    expect(fastest?.id).toBe('gemini-4-live-high');

    // Currency formatting & dynamic edition span
    expect(formatMetricValue(null, 's')).toBe('—');
    expect(formatMetricValue(-4.18, '$/h')).toBe('-$4.18');
    expect(formatSignedDelta(-4.18, '$/h', true)).toEqual({ text: '-$4.18', tone: 'good' });
    expect(formatSignedDelta(1.25, '$/h', true)).toEqual({ text: '+$1.25', tone: 'bad' });
    expect(formatEditionSpan(dataset.editions, 'english')).toBe('NOV → DEC 2026');
    expect(formatEditionSpan(dataset.editions, 'compact')).toBe('2026.11–12');
  });
});
