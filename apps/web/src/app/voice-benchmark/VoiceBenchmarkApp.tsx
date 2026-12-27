'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, GitCompareArrows, Link2 } from 'lucide-react';

import {
  PARETO_PRESETS,
  SCENARIO_DEFINITIONS,
  computeEditionDiff,
  computeParetoFrontier,
  filterBenchmarkEntries,
  formatMetricValue,
  getEditionById,
  getFastestQualifiedEntry,
  getPreviousEdition,
  scoreEntryForScenario,
  sortBenchmarkEntries,
  type BenchmarkScenarioId,
  type BenchmarkSortKey,
  type VoiceBenchmarkDataset,
  type VoiceBenchmarkEntry,
  type VoiceModelTrack,
} from '@/lib/voice-benchmark';

import { VoiceBenchmarkCompareMatrix } from './VoiceBenchmarkCompareMatrix';
import { VoiceBenchmarkHero } from './VoiceBenchmarkHero';
import { VoiceBenchmarkParetoChart } from './VoiceBenchmarkParetoChart';
import { VoiceBenchmarkTable } from './VoiceBenchmarkTable';
import { VoiceBenchmarkTimeline } from './VoiceBenchmarkTimeline';
import { DEPLOYMENT_LABELS } from './voice-benchmark-labels';

export function VoiceBenchmarkApp({ dataset }: { dataset: VoiceBenchmarkDataset }) {
  const latestEditionId = dataset.editions[dataset.editions.length - 1]?.editionId ?? '';
  const [editionId, setEditionId] = useState<string>(latestEditionId);
  const [track, setTrack] = useState<'all' | VoiceModelTrack>('all');
  const [scenario, setScenario] = useState<BenchmarkScenarioId>('all');
  const [openSourceOnly, setOpenSourceOnly] = useState(false);
  const [toolCallingOnly, setToolCallingOnly] = useState(false);
  const [chineseOptimizedOnly, setChineseOptimizedOnly] = useState(false);
  const [thirdPartyOnly, setThirdPartyOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<BenchmarkSortKey>('compositeIndex');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareExpanded, setCompareExpanded] = useState(false);
  const [showDiffDetails, setShowDiffDetails] = useState(false);
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Hydrate initial view state from URL query params (?edition=&scenario=&compare=)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const edParam = params.get('edition');
    if (edParam && dataset.editions.some((e) => e.editionId === edParam)) {
      setEditionId(edParam);
    }
    const scParam = params.get('scenario') as BenchmarkScenarioId | null;
    if (scParam && SCENARIO_DEFINITIONS.some((s) => s.id === scParam)) {
      setScenario(scParam);
      const def = SCENARIO_DEFINITIONS.find((s) => s.id === scParam);
      if (def) {
        setTrack(def.recommendedTrack);
        setOpenSourceOnly(Boolean(def.openSourceOnly));
        setToolCallingOnly(Boolean(def.toolCallingOnly));
        setSortKey(def.defaultSort);
      }
    }
    const cmpParam = params.get('compare');
    if (cmpParam) {
      const ids = cmpParam.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 4);
      if (ids.length > 0) {
        setCompareIds(ids);
        if (ids.length >= 2) setCompareExpanded(true);
      }
    }
  }, [dataset.editions]);

  const currentEdition = useMemo(() => getEditionById(dataset, editionId), [dataset, editionId]);
  const previousEdition = useMemo(() => getPreviousEdition(dataset, currentEdition.editionId), [dataset, currentEdition.editionId]);
  const editionDiff = useMemo(() => computeEditionDiff(currentEdition, previousEdition), [currentEdition, previousEdition]);

  const trackCounts = useMemo(() => {
    const counts: Record<'all' | VoiceModelTrack, number> = { all: currentEdition.entries.length, realtime: 0, asr: 0, tts: 0 };
    for (const entry of currentEdition.entries) {
      counts[entry.track] += 1;
    }
    return counts;
  }, [currentEdition]);

  const filteredEntries = useMemo(() => {
    const matched = filterBenchmarkEntries(currentEdition.entries, {
      track,
      openSourceOnly,
      toolCallingOnly,
      chineseOptimizedOnly,
      thirdPartyOnly,
      query,
      scenario,
    });
    return sortBenchmarkEntries(matched, sortKey, scenario);
  }, [currentEdition, track, openSourceOnly, toolCallingOnly, chineseOptimizedOnly, thirdPartyOnly, query, sortKey, scenario]);

  const latencyCostParetoIds = useMemo(
    () => computeParetoFrontier(currentEdition.entries, PARETO_PRESETS[0]!).frontierIds,
    [currentEdition],
  );

  const filteredParetoIds = useMemo(
    () => computeParetoFrontier(filteredEntries, PARETO_PRESETS[0]!).frontierIds,
    [filteredEntries],
  );

  const kpiStats = useMemo(() => {
    const fastest = getFastestQualifiedEntry(currentEdition.entries);
    const topIndex =
      [...currentEdition.entries]
        .filter((e) => e.metrics.compositeIndex !== null)
        .sort((a, b) => b.metrics.compositeIndex! - a.metrics.compositeIndex!)[0] ?? null;

    return {
      totalCount: currentEdition.entries.length,
      addedCount: editionDiff.addedIds.size,
      paretoCount: latencyCostParetoIds.size,
      fastest,
      topIndex,
    };
  }, [currentEdition, editionDiff, latencyCostParetoIds]);

  const scenarioTopPicks = useMemo(() => {
    if (scenario === 'all') return [];
    const def = SCENARIO_DEFINITIONS.find((s) => s.id === scenario);
    if (!def) return [];
    const pool = filterBenchmarkEntries(currentEdition.entries, {
      track: def.recommendedTrack,
      openSourceOnly: Boolean(def.openSourceOnly),
      toolCallingOnly: Boolean(def.toolCallingOnly),
      chineseOptimizedOnly,
      thirdPartyOnly,
      query,
    });
    return sortBenchmarkEntries(pool, 'scenarioScore', scenario)
      .map((entry) => ({ entry, evalResult: scoreEntryForScenario(entry, scenario) }))
      .filter((item) => item.evalResult.score !== null)
      .slice(0, 3);
  }, [currentEdition, scenario, chineseOptimizedOnly, thirdPartyOnly, query]);

  const comparedEntries = useMemo(() => {
    const map = new Map(currentEdition.entries.map((entry) => [entry.id, entry]));
    return compareIds.map((id) => map.get(id)).filter((entry): entry is VoiceBenchmarkEntry => Boolean(entry));
  }, [currentEdition, compareIds]);

  const handleSelectScenario = (nextScenario: BenchmarkScenarioId) => {
    setScenario(nextScenario);
    const def = SCENARIO_DEFINITIONS.find((s) => s.id === nextScenario);
    if (!def) return;
    setTrack(def.recommendedTrack);
    setOpenSourceOnly(Boolean(def.openSourceOnly));
    setToolCallingOnly(Boolean(def.toolCallingOnly));
    setChineseOptimizedOnly(false);
    setThirdPartyOnly(false);
    setQuery('');
    setSortKey(def.defaultSort);
  };

  const handleToggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        const next = prev.filter((item) => item !== id);
        if (next.length < 2) setCompareExpanded(false);
        return next;
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const handleQuickCompareTop3 = () => {
    const ids = filteredEntries.slice(0, 3).map((e) => e.id);
    setCompareIds(ids);
    if (ids.length >= 2) setCompareExpanded(true);
  };

  const handleSelectEdition = (nextEditionId: string) => {
    const targetEdition = getEditionById(dataset, nextEditionId);
    setEditionId(nextEditionId);
    setExpandedRowId(null);
    setCompareIds([]);
    setCompareExpanded(false);
    if (track !== 'all' && !targetEdition.entries.some((entry) => entry.track === track)) {
      setTrack('all');
    }
  };

  const handleResetFilters = () => {
    setTrack('all');
    setScenario('all');
    setOpenSourceOnly(false);
    setToolCallingOnly(false);
    setChineseOptimizedOnly(false);
    setThirdPartyOnly(false);
    setQuery('');
    setSortKey('compositeIndex');
  };

  const handleCopyShareLink = () => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.set('edition', currentEdition.editionId);
    if (scenario !== 'all') url.searchParams.set('scenario', scenario);
    else url.searchParams.delete('scenario');
    if (compareIds.length > 0) url.searchParams.set('compare', compareIds.join(','));
    else url.searchParams.delete('compare');
    window.history.replaceState({}, '', url.toString());
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url.toString()).catch(() => {});
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="vb-app">
      <VoiceBenchmarkHero
        editions={dataset.editions}
        currentEdition={currentEdition}
        previousEdition={previousEdition}
        editionDiff={editionDiff}
        kpiStats={kpiStats}
        showDiffDetails={showDiffDetails}
        onSelectEdition={handleSelectEdition}
        onToggleDiffDetails={() => setShowDiffDetails((v) => !v)}
      />

      {/* Scenario Recommendation Chips */}
      <section className="vb-scenario-section" aria-labelledby="vb-scenario-heading">
        <div className="vb-section-head v-section-head">
          <div>
            <p className="vb-kicker v-kicker">选型场景一键 PRESETS</p>
            <h2 id="vb-scenario-heading">按业务目标筛选推荐</h2>
          </div>
          <div className="vb-section-actions">
            <button type="button" className="vb-ghost-btn" onClick={handleCopyShareLink}>
              {copiedLink ? <Check size={14} aria-hidden="true" /> : <Link2 size={14} aria-hidden="true" />}
              {copiedLink ? '已复制链接' : '复制视图链接'}
            </button>
            <button type="button" className="vb-ghost-btn" onClick={handleQuickCompareTop3}>
              <GitCompareArrows size={14} aria-hidden="true" />
              一键并排对比当前 Top 3
            </button>
          </div>
        </div>

        <div className="vb-scenario-chips" role="group" aria-label="场景推荐预设">
          {SCENARIO_DEFINITIONS.map((def) => (
            <button
              key={def.id}
              type="button"
              aria-pressed={scenario === def.id}
              className={`vb-scenario-chip${scenario === def.id ? ' is-active' : ''}`}
              onClick={() => handleSelectScenario(def.id)}
            >
              <strong>{def.label}</strong>
              <span>{def.tagline}</span>
            </button>
          ))}
        </div>

        {scenario !== 'all' && scenarioTopPicks.length > 0 && (
          <div className="vb-picks-grid" aria-label="场景推荐前列">
            {scenarioTopPicks.map(({ entry, evalResult }, idx) => {
              const isPicked = compareIds.includes(entry.id);
              return (
                <article
                  key={entry.id}
                  className={`vb-pick-card${isPicked ? ' is-compared' : ''}`}
                >
                  <div className="vb-pick-card__top">
                    <span className="vb-pick-rank">#{idx + 1} 推荐</span>
                    <span className="vb-pick-score">
                      适配分 <b>{evalResult.score}</b>
                    </span>
                  </div>
                  <h3>{entry.name}</h3>
                  <p className="vb-pick-provider">
                    {entry.provider} · {DEPLOYMENT_LABELS[entry.deployment]}
                  </p>
                  <div className="vb-pick-reasons">
                    {evalResult.reasons.map((r) => (
                      <span key={r}>{r}</span>
                    ))}
                    {evalResult.partial && <span className="is-warn">部分指标待补测</span>}
                  </div>
                  <div className="vb-pick-metrics">
                    <span>TTFA {formatMetricValue(entry.metrics.ttfaSec, 's')}</span>
                    <span>成本 {formatMetricValue(entry.metrics.costUsdPerHour, '$/h')}</span>
                    <span>任务 {formatMetricValue(entry.metrics.agenticTask, '%')}</span>
                  </div>
                  <div className="vb-pick-card__foot">
                    <button
                      type="button"
                      className={`vb-pick-action${isPicked ? ' is-active' : ''}`}
                      onClick={() => handleToggleCompare(entry.id)}
                    >
                      {isPicked ? '✓ 已在对比栏' : '＋ 加入并排对比'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <VoiceBenchmarkParetoChart
        entries={filteredEntries}
        compareIds={compareIds}
        onToggleCompare={handleToggleCompare}
      />

      <VoiceBenchmarkTable
        currentEdition={currentEdition}
        filteredEntries={filteredEntries}
        track={track}
        trackCounts={trackCounts}
        query={query}
        openSourceOnly={openSourceOnly}
        toolCallingOnly={toolCallingOnly}
        chineseOptimizedOnly={chineseOptimizedOnly}
        thirdPartyOnly={thirdPartyOnly}
        sortKey={sortKey}
        compareIds={compareIds}
        expandedRowId={expandedRowId}
        latencyCostParetoIds={filteredParetoIds}
        editionDiff={editionDiff}
        compareSlot={
          <VoiceBenchmarkCompareMatrix
            comparedEntries={comparedEntries}
            compareExpanded={compareExpanded}
            onToggleCompare={handleToggleCompare}
            onToggleExpanded={() => setCompareExpanded((v) => !v)}
            onClearCompare={() => {
              setCompareIds([]);
              setCompareExpanded(false);
            }}
          />
        }
        onSelectTrack={setTrack}
        onChangeQuery={setQuery}
        onToggleOpenSource={() => setOpenSourceOnly((v) => !v)}
        onToggleToolCalling={() => setToolCallingOnly((v) => !v)}
        onToggleChinese={() => setChineseOptimizedOnly((v) => !v)}
        onToggleThirdParty={() => setThirdPartyOnly((v) => !v)}
        onChangeSortKey={setSortKey}
        onToggleCompare={handleToggleCompare}
        onToggleExpandRow={(id) => setExpandedRowId(expandedRowId === id ? null : id)}
        onResetFilters={handleResetFilters}
      />

      <VoiceBenchmarkTimeline
        dataset={dataset}
        currentEditionId={currentEdition.editionId}
        onSelectEdition={handleSelectEdition}
      />
    </div>
  );
}
