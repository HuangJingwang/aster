'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  GitCompareArrows,
  Search,
  Sparkles,
  X,
} from 'lucide-react';

import {
  PARETO_PRESETS,
  SCENARIO_DEFINITIONS,
  computeEditionDiff,
  computeParetoFrontier,
  filterBenchmarkEntries,
  formatMetricValue,
  getEditionById,
  getPreviousEdition,
  scoreEntryForScenario,
  sortBenchmarkEntries,
  type BenchmarkScenarioId,
  type BenchmarkSortKey,
  type VoiceBenchmarkDataset,
  type VoiceBenchmarkEntry,
  type VoiceModelTrack,
} from '@/lib/voice-benchmark';

import { VoiceBenchmarkParetoChart } from './VoiceBenchmarkParetoChart';

const TRACK_LABELS: Record<'all' | VoiceModelTrack, string> = {
  all: '全部赛道',
  realtime: 'Realtime 端到端',
  asr: 'ASR 语音识别',
  tts: 'TTS 与语音表达',
};

const DEPLOYMENT_LABELS: Record<VoiceBenchmarkEntry['deployment'], string> = {
  'closed-api': '商业 API',
  'managed-agent': '级联/托管 Agent',
  'open-weights': '开源/开放权重',
};

const EVIDENCE_LABELS: Record<VoiceBenchmarkEntry['evidenceTier'], string> = {
  'third-party-aa': 'AA 第三方主榜',
  'arena-human': 'Arena 真人盲测',
  'vendor-self-test': '厂商自测 / 公告',
  'academic-bench': '学术研究基准',
};

function formatDelta(value: number | null, unit: string, lowerIsBetter = false): { text: string; tone: 'good' | 'bad' | 'neutral' } | null {
  if (value === null || value === 0) return null;
  const sign = value > 0 ? '+' : '';
  const text = unit === '$/h' ? `${sign}$${value.toFixed(2)}` : unit === 's' ? `${sign}${value.toFixed(2)}s` : `${sign}${value}${unit}`;
  const isGood = lowerIsBetter ? value < 0 : value > 0;
  return { text, tone: isGood ? 'good' : 'bad' };
}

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

  const kpiStats = useMemo(() => {
    const withTtfa = currentEdition.entries.filter((e) => e.metrics.ttfaSec !== null && e.evidenceTier === 'third-party-aa');
    const fastest = [...withTtfa].sort((a, b) => (a.metrics.ttfaSec! - b.metrics.ttfaSec!))[0] ?? null;
    const topIndex = [...currentEdition.entries]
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
    const pool = filterBenchmarkEntries(currentEdition.entries, {
      openSourceOnly: scenario === 'private-open-source',
      toolCallingOnly: scenario === 'realtime-meeting',
    });
    return sortBenchmarkEntries(pool, 'scenarioScore', scenario)
      .map((entry) => ({ entry, evalResult: scoreEntryForScenario(entry, scenario) }))
      .filter((item) => item.evalResult.score !== null)
      .slice(0, 3);
  }, [currentEdition, scenario]);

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
    setEditionId(nextEditionId);
    setExpandedRowId(null);
    setCompareIds([]);
    setCompareExpanded(false);
  };

  const bestCompareValues = useMemo(() => {
    if (comparedEntries.length < 2) return null;
    const maxOf = (getter: (e: VoiceBenchmarkEntry) => number | null) => {
      const vals = comparedEntries.map(getter).filter((v): v is number => v !== null);
      return vals.length > 0 ? Math.max(...vals) : null;
    };
    const minOf = (getter: (e: VoiceBenchmarkEntry) => number | null) => {
      const vals = comparedEntries.map(getter).filter((v): v is number => v !== null);
      return vals.length > 0 ? Math.min(...vals) : null;
    };
    return {
      compositeIndex: maxOf((e) => e.metrics.compositeIndex),
      reasoningBba: maxOf((e) => e.metrics.reasoningBba),
      agenticTask: maxOf((e) => e.metrics.agenticTask),
      dynamics: maxOf((e) => e.metrics.dynamics),
      ttfaSec: minOf((e) => e.metrics.ttfaSec),
      costUsdPerHour: minOf((e) => e.metrics.costUsdPerHour),
      arenaElo: maxOf((e) => e.metrics.arenaElo),
      arenaSuccess: maxOf((e) => e.metrics.arenaSuccess),
    };
  }, [comparedEntries]);

  return (
    <div className="vb-app">
      {/* Magazine Editorial Hero */}
      <header className="vb-hero">
        <div className="vb-hero__copy">
          <p className="eyebrow">VOICE AI BENCHMARK · 双周活榜单</p>
          <h1>中文 Voice AI 评测基准站</h1>
          <p className="vb-hero__lead">
            沉淀自持续更新的双周语音模型观察：将公开第三方评测（Artificial Analysis / Speech Agent Arena）、论文基准与开源部署实测结构化对齐。
            缺失指标统一留空显示「—」，绝不编造跑分。
          </p>
        </div>

        <div className="vb-edition-bar">
          <div className="vb-edition-pills" role="tablist" aria-label="选择评测期数">
            {dataset.editions.map((ed) => (
              <button
                key={ed.editionId}
                type="button"
                role="tab"
                aria-selected={ed.editionId === currentEdition.editionId}
                className={ed.editionId === currentEdition.editionId ? 'is-active' : undefined}
                onClick={() => handleSelectEdition(ed.editionId)}
              >
                <span className="vb-edition-pills__date">{ed.editionId}</span>
                <span className="vb-edition-pills__label">{ed.periodLabel}</span>
              </button>
            ))}
          </div>

          <div className="vb-edition-links">
            <Link className="vb-primary-link" href={`/posts/${currentEdition.articleSlug}`}>
              阅读本期深度长文
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            <a className="vb-secondary-link" href={`${currentEdition.downloadsBasePath}/speech-to-speech.csv`} download>
              <Download size={14} aria-hidden="true" />
              原始 CSV
            </a>
            <Link className="vb-secondary-link" href="/voice-lab">
              进入 Mina 架构沙箱
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {/* KPI Strip */}
      <section className="vb-kpi-grid" aria-label="本期关键指标">
        <article className="vb-kpi-card">
          <span className="vb-kpi-card__label">本期收录配置</span>
          <strong className="vb-kpi-card__value">{kpiStats.totalCount}</strong>
          <span className="vb-kpi-card__meta">
            {previousEdition ? `较 ${previousEdition.editionId} 新增 +${kpiStats.addedCount} 项` : '首期基准全量快照'}
          </span>
        </article>
        <article className="vb-kpi-card">
          <span className="vb-kpi-card__label">延迟 × 成本帕累托前沿</span>
          <strong className="vb-kpi-card__value">{kpiStats.paretoCount} 款</strong>
          <span className="vb-kpi-card__meta">双维度非支配最优包络</span>
        </article>
        <article className="vb-kpi-card">
          <span className="vb-kpi-card__label">AA 最快首音 TTFA</span>
          <strong className="vb-kpi-card__value">
            {kpiStats.fastest ? formatMetricValue(kpiStats.fastest.metrics.ttfaSec, 's') : '—'}
          </strong>
          <span className="vb-kpi-card__meta">{kpiStats.fastest?.name ?? '暂无数据'}</span>
        </article>
        <article className="vb-kpi-card">
          <span className="vb-kpi-card__label">AA 综合指数领跑</span>
          <strong className="vb-kpi-card__value">
            {kpiStats.topIndex ? formatMetricValue(kpiStats.topIndex.metrics.compositeIndex, 'score') : '—'}
          </strong>
          <span className="vb-kpi-card__meta">{kpiStats.topIndex?.name ?? '暂无数据'}</span>
        </article>
      </section>

      {/* Comparability Notice + Edition Diff Toggle */}
      <section className="vb-notice-banner" aria-label="口径与双期差异说明">
        <div className="vb-notice-banner__main">
          <AlertTriangle size={18} aria-hidden="true" className="vb-notice-icon" />
          <div>
            <strong>本期口径与对比边界（{currentEdition.periodLabel}）</strong>
            <p>{currentEdition.comparabilityNotice}</p>
          </div>
        </div>
        {previousEdition && (
          <button
            type="button"
            className="vb-diff-toggle-btn"
            aria-expanded={showDiffDetails}
            onClick={() => setShowDiffDetails((v) => !v)}
          >
            <GitCompareArrows size={15} aria-hidden="true" />
            对比上期 Diff（+{editionDiff.addedIds.size} 新增 / {editionDiff.removedEntries.length} 移出）
            {showDiffDetails ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
          </button>
        )}
      </section>

      {showDiffDetails && previousEdition && (
        <section className="vb-diff-drawer" aria-label="双期变更详情">
          <div className="vb-diff-col">
            <h3>本期新增条目（{editionDiff.addedIds.size}）</h3>
            {editionDiff.addedIds.size === 0 ? (
              <p className="vb-muted-text">本期无新增条目。</p>
            ) : (
              <ul>
                {currentEdition.entries
                  .filter((e) => editionDiff.addedIds.has(e.id))
                  .map((e) => (
                    <li key={e.id}>
                      <strong>{e.name}</strong>
                      <span>{e.provider} · {TRACK_LABELS[e.track]}</span>
                      {e.highlights[0] && <p>{e.highlights[0]}</p>}
                    </li>
                  ))}
              </ul>
            )}
          </div>
          <div className="vb-diff-col">
            <h3>较 {previousEdition.editionId} 移出或拆分（{editionDiff.removedEntries.length}）</h3>
            {editionDiff.removedEntries.length === 0 ? (
              <p className="vb-muted-text">上期所有条目均保留在本期。</p>
            ) : (
              <ul>
                {editionDiff.removedEntries.map((e) => (
                  <li key={e.id}>
                    <strong>{e.name}</strong>
                    <span>{e.provider}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* Scenario Recommendation Chips */}
      <section className="vb-scenario-section" aria-labelledby="vb-scenario-heading">
        <div className="vb-section-head">
          <div>
            <p className="vb-kicker">选型场景一键 presets</p>
            <h2 id="vb-scenario-heading">按业务目标筛选推荐</h2>
          </div>
          <button type="button" className="vb-ghost-btn" onClick={handleQuickCompareTop3}>
            <GitCompareArrows size={14} aria-hidden="true" />
            一键并排对比当前 Top 3
          </button>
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
            {scenarioTopPicks.map(({ entry, evalResult }, idx) => (
              <article key={entry.id} className="vb-pick-card">
                <div className="vb-pick-card__top">
                  <span className="vb-pick-rank">#{idx + 1} 推荐</span>
                  <span className="vb-pick-score">
                    适配分 <b>{evalResult.score}</b>
                  </span>
                </div>
                <h3>{entry.name}</h3>
                <p className="vb-pick-provider">{entry.provider} · {DEPLOYMENT_LABELS[entry.deployment]}</p>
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
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Interactive SVG Pareto Frontier Chart */}
      <VoiceBenchmarkParetoChart
        entries={filteredEntries}
        compareIds={compareIds}
        onToggleCompare={handleToggleCompare}
      />

      {/* Leaderboard Controls + Table */}
      <section className="vb-board-section" aria-labelledby="vb-board-title">
        <div className="vb-section-head">
          <div>
            <p className="vb-kicker">结构化全量榜单 · {currentEdition.editionId}</p>
            <h2 id="vb-board-title">
              模型实测明细
              <span className="vb-count-pill">{filteredEntries.length} / {currentEdition.entries.length}</span>
            </h2>
          </div>
          <div className="vb-track-tabs" role="tablist" aria-label="赛道切换">
            {(['all', 'realtime', 'asr', 'tts'] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={track === t}
                className={track === t ? 'is-active' : undefined}
                onClick={() => setTrack(t)}
              >
                {TRACK_LABELS[t]}
                <span>{trackCounts[t]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="vb-filter-bar">
          <label className="vb-search-box">
            <Search size={15} aria-hidden="true" />
            <span className="sr-only">搜索模型、厂商或开源协议</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索模型名、厂商、MIT / Apache、中文或亮点…"
            />
          </label>

          <div className="vb-filter-toggles" role="group" aria-label="快捷筛选">
            <button
              type="button"
              aria-pressed={openSourceOnly}
              className={openSourceOnly ? 'is-active' : undefined}
              onClick={() => setOpenSourceOnly((v) => !v)}
            >
              仅开源权重
            </button>
            <button
              type="button"
              aria-pressed={toolCallingOnly}
              className={toolCallingOnly ? 'is-active' : undefined}
              onClick={() => setToolCallingOnly((v) => !v)}
            >
              支持工具调用
            </button>
            <button
              type="button"
              aria-pressed={chineseOptimizedOnly}
              className={chineseOptimizedOnly ? 'is-active' : undefined}
              onClick={() => setChineseOptimizedOnly((v) => !v)}
            >
              中文生态
            </button>
            <button
              type="button"
              aria-pressed={thirdPartyOnly}
              className={thirdPartyOnly ? 'is-active' : undefined}
              onClick={() => setThirdPartyOnly((v) => !v)}
            >
              仅第三方主榜
            </button>
          </div>

          <label className="vb-sort-select">
            <span>排序</span>
            <select value={sortKey} onChange={(e) => setSortKey(e.target.value as BenchmarkSortKey)}>
              <option value="compositeIndex">AA 综合指数 ↓</option>
              <option value="ttfaSec">首音 TTFA ↑（越快越前）</option>
              <option value="costUsdPerHour">测试成本 ↑（越省越前）</option>
              <option value="agenticTask">τ-Voice 任务完成 ↓</option>
              <option value="reasoningBba">BBA 语音推理 ↓</option>
              <option value="arenaElo">Arena 偏好 Elo ↓</option>
              <option value="scenarioScore">场景适配分 ↓</option>
            </select>
          </label>
        </div>

        {/* Multi-Model Side-by-Side Comparison Drawer */}
        {comparedEntries.length > 0 && (
          <div className="vb-compare-bar" role="region" aria-label="已选模型对比栏">
            <div className="vb-compare-bar__left">
              <strong>已选对比（{comparedEntries.length}/4）：</strong>
              <div className="vb-compare-selected-pills">
                {comparedEntries.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="vb-selected-chip"
                    onClick={() => handleToggleCompare(item.id)}
                    aria-label={`移出对比：${item.name}`}
                  >
                    {item.name}
                    <X size={12} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
            <div className="vb-compare-bar__actions">
              <button
                type="button"
                className="vb-primary-btn"
                disabled={comparedEntries.length < 2}
                onClick={() => setCompareExpanded((v) => !v)}
              >
                {compareExpanded ? '收起对比矩阵' : `展开逐项对比 (${comparedEntries.length})`}
              </button>
              <button
                type="button"
                className="vb-ghost-btn"
                onClick={() => {
                  setCompareIds([]);
                  setCompareExpanded(false);
                }}
              >
                清空
              </button>
            </div>
          </div>
        )}

        {compareExpanded && comparedEntries.length >= 2 && bestCompareValues && (
          <div className="vb-compare-matrix-wrap" role="region" aria-label="多模型并排对比矩阵">
            <table className="vb-compare-matrix">
              <thead>
                <tr>
                  <th>对比维度</th>
                  {comparedEntries.map((entry) => (
                    <th key={entry.id}>
                      <span className="vb-cm-provider">{entry.provider}</span>
                      <strong>{entry.name}</strong>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th>赛道 / 部署架构</th>
                  {comparedEntries.map((e) => (
                    <td key={e.id}>{TRACK_LABELS[e.track]} · {DEPLOYMENT_LABELS[e.deployment]}</td>
                  ))}
                </tr>
                <tr>
                  <th>开源协议 / 工具调用</th>
                  {comparedEntries.map((e) => (
                    <td key={e.id}>
                      {e.openSource ? e.license ?? '开放权重' : '闭源商业'} / {e.toolCalling === true ? '支持工具' : e.toolCalling === false ? '未内置工具' : '未确认'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th>AA 综合指数 ↑</th>
                  {comparedEntries.map((e) => (
                    <td key={e.id} className={e.metrics.compositeIndex !== null && e.metrics.compositeIndex === bestCompareValues.compositeIndex ? 'is-best' : undefined}>
                      {formatMetricValue(e.metrics.compositeIndex, 'score')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th>BBA 语音推理 ↑</th>
                  {comparedEntries.map((e) => (
                    <td key={e.id} className={e.metrics.reasoningBba !== null && e.metrics.reasoningBba === bestCompareValues.reasoningBba ? 'is-best' : undefined}>
                      {formatMetricValue(e.metrics.reasoningBba, '%')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th>τ-Voice 任务完成 ↑</th>
                  {comparedEntries.map((e) => (
                    <td key={e.id} className={e.metrics.agenticTask !== null && e.metrics.agenticTask === bestCompareValues.agenticTask ? 'is-best' : undefined}>
                      {formatMetricValue(e.metrics.agenticTask, '%')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th>首音时间 TTFA ↓</th>
                  {comparedEntries.map((e) => (
                    <td key={e.id} className={e.metrics.ttfaSec !== null && e.metrics.ttfaSec === bestCompareValues.ttfaSec ? 'is-best' : undefined}>
                      {formatMetricValue(e.metrics.ttfaSec, 's')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th>测试成本 ($/输入小时) ↓</th>
                  {comparedEntries.map((e) => (
                    <td key={e.id} className={e.metrics.costUsdPerHour !== null && e.metrics.costUsdPerHour === bestCompareValues.costUsdPerHour ? 'is-best' : undefined}>
                      {formatMetricValue(e.metrics.costUsdPerHour, '$/h')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th>Arena 偏好 Elo ↑</th>
                  {comparedEntries.map((e) => (
                    <td key={e.id} className={e.metrics.arenaElo !== null && e.metrics.arenaElo === bestCompareValues.arenaElo ? 'is-best' : undefined}>
                      {formatMetricValue(e.metrics.arenaElo, 'Elo')}
                      {e.metrics.arenaEloCi ? <small> ({e.metrics.arenaEloCi[0]}–{e.metrics.arenaEloCi[1]})</small> : null}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th>中文覆盖说明</th>
                  {comparedEntries.map((e) => (
                    <td key={e.id} className="vb-cm-text">{e.chineseNote ?? '—'}</td>
                  ))}
                </tr>
                <tr>
                  <th>计费 / 硬件补充</th>
                  {comparedEntries.map((e) => (
                    <td key={e.id} className="vb-cm-text">{e.metrics.sessionPriceNote ?? e.metrics.werNote ?? e.notes ?? '—'}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Table View (Desktop) + Card View (Mobile via CSS) */}
        {filteredEntries.length === 0 ? (
          <div className="vb-empty-panel">
            <p>当前期数（{currentEdition.editionId}）与筛选组合下暂无匹配条目。</p>
            {track !== 'all' && currentEdition.editionId === '2026-11-01' ? (
              <p>提示：首期（2026-11-01）未单列独立 ASR 条目，可切换至 2026-11-15 / 11-29 / 12-13 期查看完整增量收录。</p>
            ) : null}
            <button
              type="button"
              className="vb-ghost-btn"
              onClick={() => {
                setTrack('all');
                setScenario('all');
                setOpenSourceOnly(false);
                setToolCallingOnly(false);
                setChineseOptimizedOnly(false);
                setThirdPartyOnly(false);
                setQuery('');
              }}
            >
              重置全部筛选
            </button>
          </div>
        ) : (
          <div className="vb-table-wrap">
            <table className="vb-table">
              <thead>
                <tr>
                  <th className="vb-col-check">对比</th>
                  <th>模型 / 配置</th>
                  <th className="vb-num">综合指数</th>
                  <th className="vb-num">BBA 推理</th>
                  <th className="vb-num">任务完成</th>
                  <th className="vb-num">首音 TTFA</th>
                  <th className="vb-num">测试成本</th>
                  <th className="vb-num">Arena Elo</th>
                  <th className="vb-col-action">详情</th>
                </tr>
              </thead>
              <tbody>
                {filteredEntries.map((entry) => {
                  const isCompared = compareIds.includes(entry.id);
                  const isPareto = latencyCostParetoIds.has(entry.id);
                  const diff = editionDiff.byId.get(entry.id);
                  const isExpanded = expandedRowId === entry.id;
                  const ttfaDelta = formatDelta(diff?.ttfaDeltaSec ?? null, 's', true);
                  const costDelta = formatDelta(diff?.costDeltaUsd ?? null, '$/h', true);
                  const eloDelta = formatDelta(diff?.eloDelta ?? null, '', false);

                  return (
                    <tr key={entry.id} className={`vb-row${isCompared ? ' is-compared' : ''}${isExpanded ? ' is-expanded' : ''}`}>
                      <td className="vb-col-check" data-label="对比">
                        <button
                          type="button"
                          className={`vb-check-btn${isCompared ? ' is-checked' : ''}`}
                          aria-pressed={isCompared}
                          aria-label={`${isCompared ? '移出' : '加入'}对比：${entry.name}`}
                          onClick={() => handleToggleCompare(entry.id)}
                        >
                          {isCompared ? <Check size={13} aria-hidden="true" /> : null}
                        </button>
                      </td>
                      <td className="vb-col-model" data-label="模型 / 配置">
                        <div className="vb-model-title">
                          <strong>{entry.name}</strong>
                          <span className="vb-model-provider">{entry.provider}</span>
                        </div>
                        <div className="vb-model-badges">
                          <span className="vb-badge">{TRACK_LABELS[entry.track]}</span>
                          {isPareto && (
                            <span className="vb-badge vb-badge--accent">
                              <Sparkles size={10} aria-hidden="true" /> Pareto 前沿
                            </span>
                          )}
                          {diff?.isNew && <span className="vb-badge vb-badge--signal">本期新增</span>}
                          {entry.openSource && (
                            <span className="vb-badge vb-badge--open">开源 · {entry.license ?? '权重'}</span>
                          )}
                          {entry.deployment === 'managed-agent' && <span className="vb-badge">级联托管</span>}
                          {entry.evidenceTier !== 'third-party-aa' && entry.evidenceTier !== 'arena-human' && (
                            <span className="vb-badge vb-badge--warn">{EVIDENCE_LABELS[entry.evidenceTier]}</span>
                          )}
                        </div>
                        {isExpanded && (
                          <div className="vb-row-detail">
                            {entry.chineseNote && (
                              <p>
                                <b>中文覆盖：</b>
                                {entry.chineseNote}
                              </p>
                            )}
                            {entry.metrics.sessionPriceNote && (
                              <p>
                                <b>计费 / 部署补充：</b>
                                {entry.metrics.sessionPriceNote}
                              </p>
                            )}
                            {entry.metrics.werNote && (
                              <p>
                                <b>转写 / WER 说明：</b>
                                {entry.metrics.werNote}
                              </p>
                            )}
                            {entry.metrics.interruptStopSec !== null && (
                              <p>
                                <b>打断停声自测：</b>
                                {entry.metrics.interruptStopSec}s
                                {entry.metrics.sideTalkResponseRate !== null ? ` · 旁人误响应率 ${entry.metrics.sideTalkResponseRate}%` : ''}
                              </p>
                            )}
                            {entry.highlights.length > 0 && (
                              <ul>
                                {entry.highlights.map((h) => (
                                  <li key={h}>{h}</li>
                                ))}
                              </ul>
                            )}
                            {entry.notes && <p className="vb-row-detail__caveat">口径备注：{entry.notes}</p>}
                            <a href={entry.sourceUrl} target="_blank" rel="noopener noreferrer" className="vb-source-link">
                              来源：{entry.sourceLabel}（{entry.observedDate} 核验）
                              <ExternalLink size={12} aria-hidden="true" />
                            </a>
                          </div>
                        )}
                      </td>
                      <td className="vb-num" data-label="综合指数">
                        <span>{formatMetricValue(entry.metrics.compositeIndex, 'score')}</span>
                      </td>
                      <td className="vb-num" data-label="BBA 推理">
                        <span>{formatMetricValue(entry.metrics.reasoningBba, '%')}</span>
                      </td>
                      <td className="vb-num" data-label="任务完成">
                        <span>{formatMetricValue(entry.metrics.agenticTask, '%')}</span>
                        {entry.metrics.tauVoice2 !== null && (
                          <small className="vb-sub-metric">v2: {entry.metrics.tauVoice2}%</small>
                        )}
                      </td>
                      <td className="vb-num" data-label="首音 TTFA">
                        <span>{formatMetricValue(entry.metrics.ttfaSec, 's')}</span>
                        {ttfaDelta && <small className={`vb-delta vb-delta--${ttfaDelta.tone}`}>{ttfaDelta.text}</small>}
                      </td>
                      <td className="vb-num" data-label="测试成本">
                        <span>{formatMetricValue(entry.metrics.costUsdPerHour, '$/h')}</span>
                        {costDelta && <small className={`vb-delta vb-delta--${costDelta.tone}`}>{costDelta.text}</small>}
                      </td>
                      <td className="vb-num" data-label="Arena Elo">
                        <span>{formatMetricValue(entry.metrics.arenaElo, 'Elo')}</span>
                        {eloDelta && <small className={`vb-delta vb-delta--${eloDelta.tone}`}>{eloDelta.text}</small>}
                      </td>
                      <td className="vb-col-action" data-label="详情">
                        <button
                          type="button"
                          className="vb-expand-btn"
                          aria-expanded={isExpanded}
                          onClick={() => setExpandedRowId(isExpanded ? null : entry.id)}
                        >
                          {isExpanded ? '收起' : '详情'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Biweekly Evolution Timeline */}
      <section className="vb-timeline-section" aria-labelledby="vb-timeline-title">
        <div className="vb-section-head">
          <div>
            <p className="vb-kicker">历期演进雷达 · OCT → DEC 2026</p>
            <h2 id="vb-timeline-title">双周模型演进时间轴</h2>
          </div>
        </div>
        <div className="vb-timeline-grid">
          {dataset.editions.map((ed) => {
            const isCurrent = ed.editionId === currentEdition.editionId;
            return (
              <article key={ed.editionId} className={`vb-timeline-card${isCurrent ? ' is-current' : ''}`}>
                <div className="vb-timeline-card__head">
                  <time dateTime={ed.publishedAt}>{ed.editionId}</time>
                  <span>{ed.entries.length} 项配置</span>
                </div>
                <h3>{ed.periodLabel}</h3>
                <ul>
                  {ed.summaryHighlights.map((highlight) => (
                    <li key={highlight}>{highlight}</li>
                  ))}
                </ul>
                <div className="vb-timeline-card__foot">
                  <button type="button" className="vb-ghost-btn" onClick={() => handleSelectEdition(ed.editionId)}>
                    {isCurrent ? '当前查看中' : '切换到此期快照'}
                  </button>
                  <Link href={`/posts/${ed.articleSlug}`}>
                    读原文 <ArrowUpRight size={13} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Methodology Transparency */}
      <section className="vb-methodology" aria-labelledby="vb-methodology-title">
        <h2 id="vb-methodology-title">{dataset.methodology.title}</h2>
        <div className="vb-methodology-grid">
          <div className="vb-methodology-principles">
            <h3>评测边界与数据纪律</h3>
            <ul>
              {dataset.methodology.principles.map((principle) => (
                <li key={principle}>{principle}</li>
              ))}
            </ul>
          </div>
          <div className="vb-methodology-defs">
            <h3>核心指标口径</h3>
            <dl>
              {dataset.methodology.metricDefinitions.map((def) => (
                <div key={def.key}>
                  <dt>
                    {def.label} <span>{def.unit}</span>
                  </dt>
                  <dd>{def.description}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </div>
  );
}
