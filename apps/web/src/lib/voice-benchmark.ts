export type VoiceModelTrack = 'realtime' | 'asr' | 'tts';
export type VoiceDeploymentType = 'closed-api' | 'managed-agent' | 'open-weights';
export type VoiceEvidenceTier = 'third-party-aa' | 'arena-human' | 'vendor-self-test' | 'academic-bench';

export interface VoiceBenchmarkMetrics {
  compositeIndex: number | null;
  reasoningBba: number | null;
  agenticTask: number | null;
  tauVoice2: number | null;
  dynamics: number | null;
  ttfaSec: number | null;
  interruptStopSec: number | null;
  costUsdPerHour: number | null;
  sessionPriceNote: string | null;
  arenaElo: number | null;
  arenaEloCi: [number, number] | null;
  arenaSuccess: number | null;
  werNote: string | null;
  chineseExpressionF1: number | null;
  sideTalkResponseRate: number | null;
}

export interface VoiceBenchmarkEntry {
  id: string;
  name: string;
  provider: string;
  track: VoiceModelTrack;
  deployment: VoiceDeploymentType;
  openSource: boolean;
  license: string | null;
  toolCalling: boolean | null;
  chineseOptimized: boolean;
  chineseNote: string | null;
  evidenceTier: VoiceEvidenceTier;
  metrics: VoiceBenchmarkMetrics;
  highlights: string[];
  notes: string | null;
  sourceLabel: string;
  sourceUrl: string;
  observedDate: string;
}

export interface VoiceBenchmarkEdition {
  editionId: string;
  periodLabel: string;
  publishedAt: string;
  articleSlug: string;
  articleTitle: string;
  comparabilityNotice: string | null;
  summaryHighlights: string[];
  downloadsBasePath: string;
  entries: VoiceBenchmarkEntry[];
}

export interface VoiceBenchmarkDataset {
  schemaVersion: number;
  updatedAt: string;
  methodology: {
    title: string;
    principles: string[];
    metricDefinitions: Array<{
      key: string;
      label: string;
      unit: string;
      direction: 'higher' | 'lower' | 'info';
      description: string;
    }>;
  };
  editions: VoiceBenchmarkEdition[];
}

export type BenchmarkSortKey =
  | 'compositeIndex'
  | 'ttfaSec'
  | 'costUsdPerHour'
  | 'reasoningBba'
  | 'agenticTask'
  | 'arenaElo'
  | 'scenarioScore';

export type BenchmarkScenarioId =
  | 'all'
  | 'realtime-meeting'
  | 'low-latency-support'
  | 'best-value'
  | 'private-open-source';

export interface BenchmarkFilterOptions {
  track?: 'all' | VoiceModelTrack;
  openSourceOnly?: boolean;
  toolCallingOnly?: boolean;
  chineseOptimizedOnly?: boolean;
  thirdPartyOnly?: boolean;
  query?: string;
  scenario?: BenchmarkScenarioId;
}

export type ParetoAxisKey = 'ttfaSec' | 'costUsdPerHour' | 'agenticTask' | 'compositeIndex' | 'arenaElo' | 'reasoningBba';

export interface ParetoPreset {
  id: 'latency-vs-cost' | 'agentic-vs-latency' | 'index-vs-cost' | 'elo-vs-latency';
  label: string;
  xKey: ParetoAxisKey;
  xLabel: string;
  xUnit: string;
  xDirection: 'higher' | 'lower';
  yKey: ParetoAxisKey;
  yLabel: string;
  yUnit: string;
  yDirection: 'higher' | 'lower';
  insight: string;
}

export const PARETO_PRESETS: ParetoPreset[] = [
  {
    id: 'latency-vs-cost',
    label: '首音延迟 vs 测试成本',
    xKey: 'ttfaSec',
    xLabel: '首音时间 TTFA（越低越好）',
    xUnit: 's',
    xDirection: 'lower',
    yKey: 'costUsdPerHour',
    yLabel: '测试成本（越低越好）',
    yUnit: '$/h',
    yDirection: 'lower',
    insight: '越靠近左下角代表越快且越省钱；实线包络为非支配帕累托最优前沿。',
  },
  {
    id: 'agentic-vs-latency',
    label: '任务完成率 vs 首音延迟',
    xKey: 'ttfaSec',
    xLabel: '首音时间 TTFA（越低越好）',
    xUnit: 's',
    xDirection: 'lower',
    yKey: 'agenticTask',
    yLabel: 'τ-Voice 任务完成率（越高越好）',
    yUnit: '%',
    yDirection: 'higher',
    insight: '越靠近左上角代表工具调用完成率越高且开口越快，适合实时 Agent 选型。',
  },
  {
    id: 'index-vs-cost',
    label: 'AA 综合指数 vs 测试成本',
    xKey: 'costUsdPerHour',
    xLabel: '测试成本（越低越好）',
    xUnit: '$/h',
    xDirection: 'lower',
    yKey: 'compositeIndex',
    yLabel: 'AA 综合指数（越高越好）',
    yUnit: '分',
    yDirection: 'higher',
    insight: '越靠近左上角代表性价比越高，直观识别花更少钱拿更高综合分的前沿模型。',
  },
  {
    id: 'elo-vs-latency',
    label: '真人偏好 Elo vs 首音延迟',
    xKey: 'ttfaSec',
    xLabel: '首音时间 TTFA（越低越好）',
    xUnit: 's',
    xDirection: 'lower',
    yKey: 'arenaElo',
    yLabel: 'Speech Agent Arena Elo（越高越好）',
    yUnit: 'Elo',
    yDirection: 'higher',
    insight: '对比真人盲测主观听感偏好与客观首音延迟，识别既自然又不慢的语音模型。',
  },
];

export interface ScenarioDefinition {
  id: BenchmarkScenarioId;
  label: string;
  tagline: string;
  defaultSort: BenchmarkSortKey;
  recommendedTrack: 'all' | VoiceModelTrack;
  openSourceOnly?: boolean;
  toolCallingOnly?: boolean;
}

export const SCENARIO_DEFINITIONS: ScenarioDefinition[] = [
  {
    id: 'all',
    label: '全部总览',
    tagline: '按完整公开口径自由筛选与对比',
    defaultSort: 'compositeIndex',
    recommendedTrack: 'all',
  },
  {
    id: 'realtime-meeting',
    label: '实时会议助手',
    tagline: '看重工具执行、全双工交互与中文会议抗干扰',
    defaultSort: 'scenarioScore',
    recommendedTrack: 'realtime',
    toolCallingOnly: true,
  },
  {
    id: 'low-latency-support',
    label: '低延迟语音客服',
    tagline: '极致首音速度 × 真人通话满意度 × 任务完成',
    defaultSort: 'scenarioScore',
    recommendedTrack: 'realtime',
  },
  {
    id: 'best-value',
    label: '极致性价比',
    tagline: '低测试成本下最大化推理能力与响应速度',
    defaultSort: 'scenarioScore',
    recommendedTrack: 'realtime',
  },
  {
    id: 'private-open-source',
    label: '私有化开源部署',
    tagline: '可自托管开放权重，兼顾显存门槛与中文支持',
    defaultSort: 'scenarioScore',
    recommendedTrack: 'all',
    openSourceOnly: true,
  },
];

export interface ParetoPoint {
  entry: VoiceBenchmarkEntry;
  x: number;
  y: number;
  isPareto: boolean;
}

export interface ParetoResult {
  points: ParetoPoint[];
  frontier: ParetoPoint[];
  frontierIds: Set<string>;
}

export interface EntryMetricDiff {
  id: string;
  name: string;
  provider: string;
  isNew: boolean;
  ttfaDeltaSec: number | null;
  costDeltaUsd: number | null;
  reasoningDelta: number | null;
  agenticDelta: number | null;
  indexDelta: number | null;
  eloDelta: number | null;
  comparabilityWarning: string | null;
}

export interface EditionDiffSummary {
  currentEditionId: string;
  previousEditionId: string | null;
  addedIds: Set<string>;
  removedEntries: VoiceBenchmarkEntry[];
  byId: Map<string, EntryMetricDiff>;
  changedCount: number;
  eloComparable: boolean;
  indexComparable: boolean;
}

export interface ScenarioScoreResult {
  score: number | null;
  reasons: string[];
  partial: boolean;
}

export function getEditionById(dataset: VoiceBenchmarkDataset, editionId?: string): VoiceBenchmarkEdition {
  if (editionId) {
    const found = dataset.editions.find((edition) => edition.editionId === editionId);
    if (found) return found;
  }
  const latest = dataset.editions[dataset.editions.length - 1];
  if (!latest) {
    throw new Error('Voice benchmark dataset has no editions.');
  }
  return latest;
}

export function getPreviousEdition(dataset: VoiceBenchmarkDataset, editionId: string): VoiceBenchmarkEdition | null {
  const idx = dataset.editions.findIndex((edition) => edition.editionId === editionId);
  if (idx <= 0) return null;
  return dataset.editions[idx - 1] ?? null;
}

export function filterBenchmarkEntries(
  entries: VoiceBenchmarkEntry[],
  options: BenchmarkFilterOptions = {},
): VoiceBenchmarkEntry[] {
  const query = (options.query ?? '').trim().toLowerCase();

  return entries.filter((entry) => {
    if (options.track && options.track !== 'all' && entry.track !== options.track) {
      return false;
    }
    if (options.openSourceOnly && !entry.openSource) {
      return false;
    }
    if (options.toolCallingOnly && entry.toolCalling !== true) {
      return false;
    }
    if (options.chineseOptimizedOnly && !entry.chineseOptimized) {
      return false;
    }
    if (options.thirdPartyOnly && entry.evidenceTier !== 'third-party-aa' && entry.evidenceTier !== 'arena-human') {
      return false;
    }
    if (query) {
      const haystack = [
        entry.name,
        entry.provider,
        entry.license ?? '',
        entry.chineseNote ?? '',
        entry.notes ?? '',
        entry.sourceLabel,
        ...entry.highlights,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function scoreEntryForScenario(
  entry: VoiceBenchmarkEntry,
  scenario: BenchmarkScenarioId,
): ScenarioScoreResult {
  if (scenario === 'all') {
    return { score: entry.metrics.compositeIndex, reasons: [], partial: entry.metrics.compositeIndex === null };
  }

  const m = entry.metrics;
  const components: Array<{ weight: number; value: number; reason?: string }> = [];

  if (scenario === 'realtime-meeting') {
    if (m.agenticTask !== null) {
      components.push({
        weight: 0.34,
        value: clamp01(m.agenticTask / 85),
        reason: m.agenticTask >= 65 ? `任务执行强 (${m.agenticTask}%)` : undefined,
      });
    }
    if (m.ttfaSec !== null) {
      components.push({
        weight: 0.24,
        value: clamp01(1 - (m.ttfaSec - 0.35) / 2.2),
        reason: m.ttfaSec <= 0.85 ? `低首音 (${m.ttfaSec}s)` : undefined,
      });
    }
    if (m.dynamics !== null) {
      components.push({
        weight: 0.22,
        value: clamp01((m.dynamics - 50) / 50),
        reason: m.dynamics >= 94 ? `交互自然 (${m.dynamics}%)` : undefined,
      });
    }
    if (entry.toolCalling === true) {
      components.push({ weight: 0.1, value: 1, reason: '支持工具调用' });
    }
    if (entry.chineseOptimized) {
      components.push({ weight: 0.1, value: 1, reason: '中文生态适配' });
    }
    if (m.sideTalkResponseRate !== null && m.sideTalkResponseRate <= 15) {
      components.push({ weight: 0.12, value: 1, reason: `旁人抗干扰 (${m.sideTalkResponseRate}%)` });
    }
  } else if (scenario === 'low-latency-support') {
    if (m.ttfaSec !== null) {
      components.push({
        weight: 0.38,
        value: clamp01(1 - (m.ttfaSec - 0.3) / 1.8),
        reason: m.ttfaSec <= 0.7 ? `超快接话 (${m.ttfaSec}s)` : undefined,
      });
    }
    if (m.arenaElo !== null) {
      components.push({
        weight: 0.28,
        value: clamp01((m.arenaElo - 800) / 320),
        reason: m.arenaElo >= 1020 ? `高偏好 (${m.arenaElo} Elo)` : undefined,
      });
    }
    if (m.arenaSuccess !== null) {
      components.push({
        weight: 0.2,
        value: clamp01((m.arenaSuccess - 50) / 48),
        reason: m.arenaSuccess >= 90 ? `高成功率 (${m.arenaSuccess}%)` : undefined,
      });
    }
    if (m.agenticTask !== null) {
      components.push({ weight: 0.14, value: clamp01(m.agenticTask / 85) });
    }
  } else if (scenario === 'best-value') {
    if (m.costUsdPerHour !== null) {
      components.push({
        weight: 0.42,
        value: clamp01(1 - (m.costUsdPerHour - 0.8) / 8.5),
        reason: m.costUsdPerHour <= 3.5 ? `低成本 ($${m.costUsdPerHour}/h)` : undefined,
      });
    }
    if (m.reasoningBba !== null) {
      components.push({
        weight: 0.26,
        value: clamp01((m.reasoningBba - 50) / 50),
        reason: m.reasoningBba >= 95 ? `高推理 (${m.reasoningBba}%)` : undefined,
      });
    }
    if (m.ttfaSec !== null) {
      components.push({
        weight: 0.18,
        value: clamp01(1 - (m.ttfaSec - 0.35) / 2.2),
        reason: m.ttfaSec <= 0.9 ? `响应快 (${m.ttfaSec}s)` : undefined,
      });
    }
    if (m.compositeIndex !== null) {
      components.push({ weight: 0.14, value: clamp01((m.compositeIndex - 50) / 42) });
    }
  } else if (scenario === 'private-open-source') {
    if (!entry.openSource) {
      return { score: null, reasons: ['非开源权重'], partial: true };
    }
    components.push({ weight: 0.25, value: 1, reason: entry.license ? `开源 (${entry.license})` : '开放权重' });
    if (m.reasoningBba !== null) {
      components.push({
        weight: 0.3,
        value: clamp01(m.reasoningBba / 100),
        reason: m.reasoningBba >= 90 ? `高推理 (${m.reasoningBba}%)` : undefined,
      });
    }
    if (m.ttfaSec !== null) {
      components.push({
        weight: 0.2,
        value: clamp01(1 - (m.ttfaSec - 0.2) / 2.0),
        reason: m.ttfaSec <= 1.2 ? `首音 ${m.ttfaSec}s` : undefined,
      });
    }
    if (entry.chineseOptimized) {
      components.push({ weight: 0.15, value: 1, reason: '中文支持' });
    }
    if (m.sideTalkResponseRate !== null && m.sideTalkResponseRate <= 10) {
      components.push({ weight: 0.15, value: 1, reason: `极低误触 (${m.sideTalkResponseRate}%)` });
    }
    if (m.chineseExpressionF1 !== null) {
      components.push({ weight: 0.15, value: clamp01(m.chineseExpressionF1), reason: `中文表达 F1 ${m.chineseExpressionF1}` });
    }
  }

  const totalWeight = components.reduce((sum, c) => sum + c.weight, 0);
  if (totalWeight <= 0) {
    return { score: null, reasons: ['指标待补充'], partial: true };
  }

  // Slight coverage factor so entries with only 1 tiny boolean don't beat fully evaluated entries
  const weightedSum = components.reduce((sum, c) => sum + c.weight * c.value, 0);
  const rawNormalized = weightedSum / totalWeight;
  const coverageFactor = scenario === 'private-open-source' ? 0.72 + 0.28 * Math.min(1, totalWeight / 0.65) : 0.65 + 0.35 * Math.min(1, totalWeight / 0.8);
  const score = Number((rawNormalized * coverageFactor * 100).toFixed(1));
  const reasons = components.map((c) => c.reason).filter((r): r is string => Boolean(r)).slice(0, 3);

  return {
    score,
    reasons,
    partial: totalWeight < 0.55,
  };
}

export function sortBenchmarkEntries(
  entries: VoiceBenchmarkEntry[],
  sortKey: BenchmarkSortKey,
  scenario: BenchmarkScenarioId = 'all',
): VoiceBenchmarkEntry[] {
  const lowerIsBetter = sortKey === 'ttfaSec' || sortKey === 'costUsdPerHour';

  const getValue = (entry: VoiceBenchmarkEntry): number | null => {
    if (sortKey === 'scenarioScore') {
      return scoreEntryForScenario(entry, scenario).score;
    }
    return entry.metrics[sortKey];
  };

  return [...entries].sort((a, b) => {
    const va = getValue(a);
    const vb = getValue(b);

    if (va === null && vb === null) {
      // Deterministic tie-break: compositeIndex desc -> reasoningBba desc -> name asc
      const ca = a.metrics.compositeIndex ?? -1;
      const cb = b.metrics.compositeIndex ?? -1;
      if (ca !== cb) return cb - ca;
      const ra = a.metrics.reasoningBba ?? -1;
      const rb = b.metrics.reasoningBba ?? -1;
      if (ra !== rb) return rb - ra;
      return a.name.localeCompare(b.name);
    }
    if (va === null) return 1;
    if (vb === null) return -1;

    if (va !== vb) {
      return lowerIsBetter ? va - vb : vb - va;
    }
    return a.name.localeCompare(b.name);
  });
}

export function computeParetoFrontier(
  entries: VoiceBenchmarkEntry[],
  preset: ParetoPreset,
): ParetoResult {
  const eligible = entries
    .map((entry) => {
      const x = entry.metrics[preset.xKey];
      const y = entry.metrics[preset.yKey];
      if (typeof x !== 'number' || typeof y !== 'number') return null;
      return { entry, x, y };
    })
    .filter((item): item is { entry: VoiceBenchmarkEntry; x: number; y: number } => item !== null);

  // Transform so that "better" is strictly larger on both axes for domination check
  const normX = (v: number) => (preset.xDirection === 'higher' ? v : -v);
  const normY = (v: number) => (preset.yDirection === 'higher' ? v : -v);

  const frontierIds = new Set<string>();

  for (let i = 0; i < eligible.length; i += 1) {
    const candidate = eligible[i]!;
    const cx = normX(candidate.x);
    const cy = normY(candidate.y);
    let dominated = false;

    for (let j = 0; j < eligible.length; j += 1) {
      if (i === j) continue;
      const other = eligible[j]!;
      const ox = normX(other.x);
      const oy = normY(other.y);

      if (ox >= cx && oy >= cy && (ox > cx || oy > cy)) {
        dominated = true;
        break;
      }
    }

    if (!dominated) {
      frontierIds.add(candidate.entry.id);
    }
  }

  const points: ParetoPoint[] = eligible.map((item) => ({
    ...item,
    isPareto: frontierIds.has(item.entry.id),
  }));

  // Order frontier points by raw X ascending (so SVG polyline draws smoothly left-to-right)
  const frontier = points
    .filter((pt) => pt.isPareto)
    .sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));

  return { points, frontier, frontierIds };
}

export function computeEditionDiff(
  current: VoiceBenchmarkEdition,
  previous: VoiceBenchmarkEdition | null,
): EditionDiffSummary {
  const addedIds = new Set<string>();
  const byId = new Map<string, EntryMetricDiff>();
  const isRefitEdition = Boolean(current.comparabilityNotice && /重拟合|v2\.1/.test(current.comparabilityNotice));
  const isPrecisionOnlyEdition = Boolean(current.comparabilityNotice && /小数|精度/.test(current.comparabilityNotice));

  if (!previous) {
    for (const entry of current.entries) {
      byId.set(entry.id, {
        id: entry.id,
        name: entry.name,
        provider: entry.provider,
        isNew: false,
        ttfaDeltaSec: null,
        costDeltaUsd: null,
        reasoningDelta: null,
        agenticDelta: null,
        indexDelta: null,
        eloDelta: null,
        comparabilityWarning: null,
      });
    }
    return {
      currentEditionId: current.editionId,
      previousEditionId: null,
      addedIds,
      removedEntries: [],
      byId,
      changedCount: 0,
      eloComparable: true,
      indexComparable: true,
    };
  }

  const prevMap = new Map(previous.entries.map((entry) => [entry.id, entry]));
  const currMap = new Map(current.entries.map((entry) => [entry.id, entry]));
  const removedEntries = previous.entries.filter((entry) => !currMap.has(entry.id));

  let changedCount = 0;

  for (const curr of current.entries) {
    const prev = prevMap.get(curr.id);
    if (!prev) {
      addedIds.add(curr.id);
      byId.set(curr.id, {
        id: curr.id,
        name: curr.name,
        provider: curr.provider,
        isNew: true,
        ttfaDeltaSec: null,
        costDeltaUsd: null,
        reasoningDelta: null,
        agenticDelta: null,
        indexDelta: null,
        eloDelta: null,
        comparabilityWarning: null,
      });
      continue;
    }

    const diffNum = (a: number | null, b: number | null, threshold = 0.005): number | null => {
      if (a === null || b === null) return null;
      const delta = Number((b - a).toFixed(3));
      return Math.abs(delta) >= threshold ? delta : null;
    };

    const ttfaDeltaSec = diffNum(prev.metrics.ttfaSec, curr.metrics.ttfaSec);
    const costDeltaUsd = diffNum(prev.metrics.costUsdPerHour, curr.metrics.costUsdPerHour);
    const reasoningDelta = isPrecisionOnlyEdition ? null : diffNum(prev.metrics.reasoningBba, curr.metrics.reasoningBba, 0.15);
    const agenticDelta = diffNum(prev.metrics.agenticTask, curr.metrics.agenticTask, 0.1);
    const indexDelta = isRefitEdition ? null : diffNum(prev.metrics.compositeIndex, curr.metrics.compositeIndex, 0.1);
    const eloDelta = isRefitEdition ? null : diffNum(prev.metrics.arenaElo, curr.metrics.arenaElo, 1);

    const hasChange = [ttfaDeltaSec, costDeltaUsd, reasoningDelta, agenticDelta, indexDelta, eloDelta].some((v) => v !== null);
    if (hasChange) changedCount += 1;

    byId.set(curr.id, {
      id: curr.id,
      name: curr.name,
      provider: curr.provider,
      isNew: false,
      ttfaDeltaSec,
      costDeltaUsd,
      reasoningDelta,
      agenticDelta,
      indexDelta,
      eloDelta,
      comparabilityWarning: isRefitEdition
        ? 'AA v2.1 重拟合，综合分与 Elo 暂不做跨期涨跌结论'
        : isPrecisionOnlyEdition
          ? 'BBA 精度由整数细化为一位小数，不视作能力变动'
          : null,
    });
  }

  return {
    currentEditionId: current.editionId,
    previousEditionId: previous.editionId,
    addedIds,
    removedEntries,
    byId,
    changedCount,
    eloComparable: !isRefitEdition,
    indexComparable: !isRefitEdition,
  };
}

export function formatMetricValue(value: number | null, unit: '%' | 's' | '$/h' | 'Elo' | 'score'): string {
  if (value === null || !Number.isFinite(value)) return '—';
  if (unit === '%') return `${value.toFixed(1)}%`;
  if (unit === 's') return `${value.toFixed(2)}s`;
  if (unit === '$/h') return `$${value.toFixed(2)}`;
  if (unit === 'Elo') return `${Math.round(value)}`;
  return value.toFixed(1);
}
