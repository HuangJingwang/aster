import {
  COMPARABLE_METRIC_KEYS,
  DEFAULT_COMPARABILITY,
  NON_NEGATIVE_METRIC_KEYS,
  VOICE_DEPLOYMENT_TYPES,
  VOICE_EVIDENCE_TIERS,
  VOICE_MODEL_TRACKS,
  computeEditionDiff,
  formatComparabilitySummary,
  resolveEditionComparability,
  type ComparableMetricKey,
  type EditionDiffSummary,
  type EditionMetricChangeRecord,
  type EntryMetricDiff,
  type VoiceBenchmarkComparability,
  type VoiceBenchmarkDataset,
  type VoiceBenchmarkEdition,
  type VoiceBenchmarkEntry,
  type VoiceBenchmarkMetrics,
  type VoiceDeploymentType,
  type VoiceEvidenceTier,
  type VoiceModelTrack,
} from '@starry-summer/shared';

export {
  COMPARABLE_METRIC_KEYS,
  DEFAULT_COMPARABILITY,
  NON_NEGATIVE_METRIC_KEYS,
  VOICE_DEPLOYMENT_TYPES,
  VOICE_EVIDENCE_TIERS,
  VOICE_MODEL_TRACKS,
  computeEditionDiff,
  formatComparabilitySummary,
  resolveEditionComparability,
};

export type {
  ComparableMetricKey,
  EditionDiffSummary,
  EditionMetricChangeRecord,
  EntryMetricDiff,
  VoiceBenchmarkComparability,
  VoiceBenchmarkDataset,
  VoiceBenchmarkEdition,
  VoiceBenchmarkEntry,
  VoiceBenchmarkMetrics,
  VoiceDeploymentType,
  VoiceEvidenceTier,
  VoiceModelTrack,
};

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
    insight: '越靠近左下角代表越快且越省钱；连线上的模型没有被其他模型在速度和价格上同时超过。',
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

export interface ScenarioScoreResult {
  score: number | null;
  reasons: string[];
  partial: boolean;
}

export interface ParetoLabelPlacement {
  id: string;
  text: string;
  x: number;
  y: number;
  anchor: 'start' | 'middle' | 'end';
  box: { left: number; right: number; top: number; bottom: number };
  needsLeader: boolean;
  leaderX: number;
  leaderY: number;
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

export function getOptimalRegionHint(preset: Pick<ParetoPreset, 'xKey' | 'xDirection' | 'yDirection'>): string {
  if (preset.xDirection === 'lower' && preset.yDirection === 'lower') {
    return '↙ 最优区域：更快且更省';
  }
  if (preset.xDirection === 'lower' && preset.yDirection === 'higher') {
    return preset.xKey === 'costUsdPerHour' ? '↖ 最优区域：更强且更省' : '↖ 最优区域：更强且更快';
  }
  if (preset.xDirection === 'higher' && preset.yDirection === 'higher') {
    return '↗ 最优区域：双维更强';
  }
  return '↘ 最优区域：更强且更低';
}

const MONTH_SHORT_EN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

export function formatEditionSpan(
  editions: Pick<VoiceBenchmarkEdition, 'editionId' | 'periodLabel'>[],
  style: 'english' | 'compact' = 'english',
): string {
  if (editions.length === 0) return '';
  const first = editions[0]!;
  const last = editions[editions.length - 1]!;
  const fy = first.editionId.slice(0, 4);
  const fm = Number(first.editionId.slice(5, 7));
  const ly = last.editionId.slice(0, 4);
  const lm = Number(last.editionId.slice(5, 7));

  if (style === 'compact') {
    if (fy === ly) {
      return `${fy}.${String(fm).padStart(2, '0')}–${String(lm).padStart(2, '0')}`;
    }
    return `${fy}.${String(fm).padStart(2, '0')}–${ly}.${String(lm).padStart(2, '0')}`;
  }

  const fLabel = MONTH_SHORT_EN[fm - 1] ?? String(fm);
  const lLabel = MONTH_SHORT_EN[lm - 1] ?? String(lm);
  if (fy === ly) {
    return `${fLabel} → ${lLabel} ${ly}`;
  }
  return `${fLabel} ${fy} → ${lLabel} ${ly}`;
}

export function getFastestQualifiedEntry(entries: VoiceBenchmarkEntry[]): VoiceBenchmarkEntry | null {
  const qualifiedWithIndex = entries.filter(
    (entry) =>
      entry.metrics.ttfaSec !== null &&
      entry.evidenceTier === 'third-party-aa' &&
      entry.metrics.compositeIndex !== null,
  );
  if (qualifiedWithIndex.length > 0) {
    return [...qualifiedWithIndex].sort((a, b) => a.metrics.ttfaSec! - b.metrics.ttfaSec!)[0] ?? null;
  }

  const fallback = entries.filter(
    (entry) =>
      entry.metrics.ttfaSec !== null &&
      entry.evidenceTier === 'third-party-aa' &&
      entry.metrics.reasoningBba !== null &&
      entry.metrics.reasoningBba >= 75,
  );
  return [...fallback].sort((a, b) => a.metrics.ttfaSec! - b.metrics.ttfaSec!)[0] ?? null;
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

  if (scenario === 'best-value') {
    if (m.costUsdPerHour === null) {
      return { score: null, reasons: ['缺少测试成本报价'], partial: true };
    }
    const hasQuality = m.compositeIndex !== null || m.reasoningBba !== null || m.arenaElo !== null;
    if (!hasQuality) {
      return { score: null, reasons: ['缺少质量基准分'], partial: true };
    }

    const costScore = clamp01(1 - (m.costUsdPerHour - 0.5) / 8.5);
    const reasoningScore = m.reasoningBba !== null ? clamp01((m.reasoningBba - 50) / 50) : 0.25;
    const ttfaScore = m.ttfaSec !== null ? clamp01(1 - (m.ttfaSec - 0.35) / 2.2) : 0.2;
    const indexScore =
      m.compositeIndex !== null
        ? clamp01((m.compositeIndex - 50) / 42)
        : m.arenaElo !== null
          ? clamp01((m.arenaElo - 800) / 320) * 0.75
          : 0.2;

    const total = costScore * 0.4 + reasoningScore * 0.26 + ttfaScore * 0.18 + indexScore * 0.16;
    const reasons: string[] = [];
    if (m.costUsdPerHour <= 3.5) reasons.push(`低成本 ($${m.costUsdPerHour.toFixed(2)}/h)`);
    if (m.reasoningBba !== null && m.reasoningBba >= 95) reasons.push(`高推理 (${m.reasoningBba}%)`);
    if (m.ttfaSec !== null && m.ttfaSec <= 0.9) reasons.push(`响应快 (${m.ttfaSec}s)`);
    if (m.compositeIndex !== null && m.compositeIndex >= 85 && reasons.length < 3) {
      reasons.push(`综合指数 ${m.compositeIndex}`);
    }

    return {
      score: Number((total * 100).toFixed(1)),
      reasons: reasons.slice(0, 3),
      partial: m.ttfaSec === null || m.reasoningBba === null || m.compositeIndex === null,
    };
  }

  if (scenario === 'low-latency-support') {
    if (m.ttfaSec === null) {
      return { score: null, reasons: ['缺少首音延迟 TTFA 实测'], partial: true };
    }
    const hasQualityOrSatisfaction =
      m.arenaElo !== null || m.arenaSuccess !== null || m.compositeIndex !== null || m.agenticTask !== null;
    if (!hasQualityOrSatisfaction) {
      return { score: null, reasons: ['缺少满意度或质量基准分'], partial: true };
    }
    if (m.reasoningBba !== null && m.reasoningBba < 70) {
      return { score: null, reasons: ['语音推理低于客服准入门槛 (<70%)'], partial: true };
    }

    const ttfaScore = clamp01(1 - (m.ttfaSec - 0.3) / 1.8);
    const eloScore = m.arenaElo !== null ? clamp01((m.arenaElo - 800) / 320) : 0.2;
    const successScore = m.arenaSuccess !== null ? clamp01((m.arenaSuccess - 50) / 48) : 0.2;
    const taskScore =
      m.agenticTask !== null
        ? clamp01(m.agenticTask / 85)
        : m.compositeIndex !== null
          ? clamp01((m.compositeIndex - 50) / 42) * 0.8
          : 0.2;

    const total = ttfaScore * 0.36 + eloScore * 0.28 + successScore * 0.22 + taskScore * 0.14;
    const reasons: string[] = [];
    if (m.ttfaSec <= 0.7) reasons.push(`超快接话 (${m.ttfaSec}s)`);
    if (m.arenaElo !== null && m.arenaElo >= 1020) reasons.push(`高偏好 (${m.arenaElo} Elo)`);
    if (m.arenaSuccess !== null && m.arenaSuccess >= 90) reasons.push(`高成功率 (${m.arenaSuccess}%)`);
    if (m.agenticTask !== null && m.agenticTask >= 70 && reasons.length < 3) {
      reasons.push(`任务完成 (${m.agenticTask}%)`);
    }

    return {
      score: Number((total * 100).toFixed(1)),
      reasons: reasons.slice(0, 3),
      partial: m.arenaElo === null || m.arenaSuccess === null,
    };
  }

  if (scenario === 'realtime-meeting') {
    const numericCount = [m.agenticTask, m.ttfaSec, m.dynamics, m.compositeIndex, m.reasoningBba].filter(
      (v) => v !== null,
    ).length;
    if (numericCount < 2) {
      return { score: null, reasons: ['实测数值指标不足（至少需 2 项）'], partial: true };
    }
    if (m.reasoningBba !== null && m.reasoningBba < 70) {
      return { score: null, reasons: ['语音推理低于会议助手门槛 (<70%)'], partial: true };
    }

    const taskScore =
      m.agenticTask !== null
        ? clamp01(m.agenticTask / 85)
        : m.compositeIndex !== null
          ? clamp01((m.compositeIndex - 50) / 45) * 0.65
          : 0.2;
    const ttfaScore = m.ttfaSec !== null ? clamp01(1 - (m.ttfaSec - 0.35) / 2.2) : 0.2;
    const dynamicsScore = m.dynamics !== null ? clamp01((m.dynamics - 50) / 50) : 0.25;
    const toolScore = entry.toolCalling === true ? 1 : 0;
    const chineseScore = entry.chineseOptimized ? 1 : 0.2;
    const sideTalkBonus = m.sideTalkResponseRate !== null && m.sideTalkResponseRate <= 15 ? 0.04 : 0;

    const total = Math.min(
      1,
      taskScore * 0.34 + ttfaScore * 0.24 + dynamicsScore * 0.22 + toolScore * 0.1 + chineseScore * 0.1 + sideTalkBonus,
    );

    const reasons: string[] = [];
    if (m.agenticTask !== null && m.agenticTask >= 65) reasons.push(`任务执行强 (${m.agenticTask}%)`);
    if (m.ttfaSec !== null && m.ttfaSec <= 0.85) reasons.push(`低首音 (${m.ttfaSec}s)`);
    if (m.dynamics !== null && m.dynamics >= 94) reasons.push(`交互自然 (${m.dynamics}%)`);
    if (m.sideTalkResponseRate !== null && m.sideTalkResponseRate <= 15) {
      reasons.push(`旁人抗干扰 (${m.sideTalkResponseRate}%)`);
    }
    if (entry.toolCalling === true && reasons.length < 3) reasons.push('支持工具调用');
    if (entry.chineseOptimized && reasons.length < 3) reasons.push('中文生态适配');

    return {
      score: Number((total * 100).toFixed(1)),
      reasons: reasons.slice(0, 3),
      partial: m.agenticTask === null || m.ttfaSec === null || m.dynamics === null,
    };
  }

  // private-open-source: fixed full-weight denominator with conservative low baselines for missing metrics
  if (!entry.openSource) {
    return { score: null, reasons: ['非开源权重'], partial: true };
  }

  const openBase = 1.0;
  const reasoningScore = m.reasoningBba !== null ? clamp01(m.reasoningBba / 100) : 0.2;
  const ttfaScore = m.ttfaSec !== null ? clamp01(1 - (m.ttfaSec - 0.2) / 2.0) : 0.15;
  const chineseScore =
    m.chineseExpressionF1 !== null
      ? clamp01(m.chineseExpressionF1)
      : entry.chineseOptimized
        ? 0.85
        : 0.15;
  const readinessScore =
    m.compositeIndex !== null
      ? clamp01((m.compositeIndex - 40) / 55)
      : m.agenticTask !== null
        ? clamp01(m.agenticTask / 85)
        : m.sideTalkResponseRate !== null && m.sideTalkResponseRate <= 10
          ? 0.9
          : 0.15;

  const total = openBase * 0.2 + reasoningScore * 0.35 + ttfaScore * 0.22 + chineseScore * 0.13 + readinessScore * 0.1;
  const reasons: string[] = [entry.license ? `开源 (${entry.license})` : '开放权重'];
  if (m.reasoningBba !== null && m.reasoningBba >= 90) reasons.push(`高推理 (${m.reasoningBba}%)`);
  if (m.ttfaSec !== null && m.ttfaSec <= 1.5) reasons.push(`首音 ${m.ttfaSec}s`);
  if (entry.chineseOptimized && reasons.length < 3) reasons.push('中文支持');
  if (m.sideTalkResponseRate !== null && m.sideTalkResponseRate <= 10 && reasons.length < 3) {
    reasons.push(`极低误触 (${m.sideTalkResponseRate}%)`);
  }
  if (m.chineseExpressionF1 !== null && reasons.length < 3) {
    reasons.push(`中文表达 F1 ${m.chineseExpressionF1}`);
  }

  return {
    score: Number((total * 100).toFixed(1)),
    reasons: reasons.slice(0, 3),
    partial: m.reasoningBba === null || m.ttfaSec === null,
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

  const frontier = points
    .filter((pt) => pt.isPareto)
    .sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));

  return { points, frontier, frontierIds };
}

function estimateLabelWidth(text: string): number {
  let width = 8;
  for (const ch of text) {
    width += /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? 11.2 : 6.7;
  }
  return Math.ceil(width);
}

function boxesOverlap(
  a: { left: number; right: number; top: number; bottom: number },
  b: { left: number; right: number; top: number; bottom: number },
  pad = 3,
): boolean {
  return !(a.right + pad < b.left || a.left - pad > b.right || a.bottom + pad < b.top || a.top - pad > b.bottom);
}

function segmentIntersectsBox(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  box: { left: number; right: number; top: number; bottom: number },
): boolean {
  // Sample 9 points along segment for fast, deterministic envelope avoidance
  for (let s = 1; s < 9; s += 1) {
    const t = s / 9;
    const px = x1 + (x2 - x1) * t;
    const py = y1 + (y2 - y1) * t;
    if (px >= box.left - 2 && px <= box.right + 2 && py >= box.top - 2 && py <= box.bottom + 2) {
      return true;
    }
  }
  return false;
}

export function computeParetoLabelLayout(
  allPoints: Array<{ id: string; label: string; cx: number; cy: number; priority: number; showLabel: boolean }>,
  frontierCoords: Array<{ cx: number; cy: number }>,
  bounds: { left: number; right: number; top: number; bottom: number },
): Map<string, ParetoLabelPlacement> {
  const placedBoxes: Array<{ left: number; right: number; top: number; bottom: number }> = [];
  const placements = new Map<string, ParetoLabelPlacement>();

  const targets = allPoints
    .filter((pt) => pt.showLabel)
    .sort((a, b) => (b.priority !== a.priority ? b.priority - a.priority : a.cy !== b.cy ? a.cy - b.cy : a.cx - b.cx));

  const labelHeight = 16;

  // Candidate offsets across 8 directions and expanding radii for dense clusters
  const candidateTemplates: Array<{ dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }> = [
    { dx: 12, dy: 0, anchor: 'start' },
    { dx: -12, dy: 0, anchor: 'end' },
    { dx: 10, dy: -16, anchor: 'start' },
    { dx: 10, dy: 18, anchor: 'start' },
    { dx: -10, dy: -16, anchor: 'end' },
    { dx: -10, dy: 18, anchor: 'end' },
    { dx: 0, dy: -18, anchor: 'middle' },
    { dx: 0, dy: 20, anchor: 'middle' },
    { dx: 16, dy: -32, anchor: 'start' },
    { dx: 16, dy: 34, anchor: 'start' },
    { dx: -16, dy: -32, anchor: 'end' },
    { dx: -16, dy: 34, anchor: 'end' },
    { dx: 0, dy: -36, anchor: 'middle' },
    { dx: 0, dy: 38, anchor: 'middle' },
    { dx: 24, dy: -50, anchor: 'start' },
    { dx: 24, dy: 52, anchor: 'start' },
    { dx: -24, dy: -50, anchor: 'end' },
    { dx: -24, dy: 52, anchor: 'end' },
    { dx: 36, dy: -18, anchor: 'start' },
    { dx: 36, dy: 20, anchor: 'start' },
    { dx: -36, dy: -18, anchor: 'end' },
    { dx: -36, dy: 20, anchor: 'end' },
    { dx: 48, dy: -40, anchor: 'start' },
    { dx: 48, dy: 42, anchor: 'start' },
    { dx: 0, dy: -56, anchor: 'middle' },
    { dx: 0, dy: 58, anchor: 'middle' },
    { dx: 64, dy: -22, anchor: 'start' },
    { dx: 64, dy: 24, anchor: 'start' },
  ];

  for (const target of targets) {
    const width = estimateLabelWidth(target.label);
    let best: {
      score: number;
      x: number;
      y: number;
      anchor: 'start' | 'middle' | 'end';
      box: { left: number; right: number; top: number; bottom: number };
    } | null = null;

    for (const cand of candidateTemplates) {
      let x = target.cx + cand.dx;
      let y = target.cy + cand.dy;
      const anchor = cand.anchor;

      // Clamp gracefully inside bounds
      const halfW = width / 2;
      if (anchor === 'start') {
        x = Math.max(bounds.left, Math.min(bounds.right - width, x));
      } else if (anchor === 'end') {
        x = Math.max(bounds.left + width, Math.min(bounds.right, x));
      } else {
        x = Math.max(bounds.left + halfW, Math.min(bounds.right - halfW, x));
      }
      y = Math.max(bounds.top + labelHeight / 2, Math.min(bounds.bottom - labelHeight / 2, y));

      const left = anchor === 'start' ? x : anchor === 'end' ? x - width : x - halfW;
      const right = left + width;
      const top = y - labelHeight / 2;
      const bottom = y + labelHeight / 2;
      const box = { left, right, top, bottom };

      let penalty = 0;

      // Out-of-bounds guard (only triggers if width exceeds plot width)
      if (left < bounds.left || right > bounds.right || top < bounds.top || bottom > bounds.bottom) {
        penalty += 100_000;
      }

      // Label-to-label overlap: strictly avoid
      for (const existing of placedBoxes) {
        if (boxesOverlap(box, existing, 4)) {
          penalty += 50_000;
        }
      }

      // Label-to-dot overlap (including own dot and neighbor dots)
      for (const pt of allPoints) {
        const dotBox = { left: pt.cx - 8, right: pt.cx + 8, top: pt.cy - 8, bottom: pt.cy + 8 };
        if (boxesOverlap(box, dotBox, 1)) {
          penalty += pt.id === target.id ? 8_000 : 1_800;
        }
      }

      // Frontier polyline crossing avoidance
      for (let k = 0; k < frontierCoords.length - 1; k += 1) {
        const p1 = frontierCoords[k]!;
        const p2 = frontierCoords[k + 1]!;
        if (segmentIntersectsBox(p1.cx, p1.cy, p2.cx, p2.cy, box)) {
          penalty += 320;
        }
      }

      // Prefer closer placement when collision-free
      const dist = Math.hypot(x - target.cx, y - target.cy);
      penalty += dist * 2.2;

      if (!best || penalty < best.score) {
        best = { score: penalty, x, y, anchor, box };
      }
    }

    if (best) {
      placedBoxes.push(best.box);
      const leaderX =
        best.anchor === 'start'
          ? best.box.left - 2
          : best.anchor === 'end'
            ? best.box.right + 2
            : (best.box.left + best.box.right) / 2;
      const leaderY = best.y;
      const needsLeader = Math.hypot(leaderX - target.cx, leaderY - target.cy) > 15;
      placements.set(target.id, {
        id: target.id,
        text: target.label,
        x: best.x,
        y: best.y,
        anchor: best.anchor,
        box: best.box,
        needsLeader,
        leaderX,
        leaderY,
      });
    }
  }

  return placements;
}

export function formatMetricValue(value: number | null, unit: '%' | 's' | '$/h' | 'Elo' | 'score'): string {
  if (value === null || !Number.isFinite(value)) return '—';
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  if (unit === '%') return `${sign}${abs.toFixed(1)}%`;
  if (unit === 's') return `${sign}${abs.toFixed(2)}s`;
  if (unit === '$/h') return `${sign}$${abs.toFixed(2)}`;
  if (unit === 'Elo') return `${sign}${Math.round(abs)}`;
  return `${sign}${abs.toFixed(1)}`;
}

export function formatSignedDelta(
  value: number | null,
  unit: string,
  lowerIsBetter = false,
): { text: string; tone: 'good' | 'bad' | 'neutral' } | null {
  if (value === null || value === 0 || !Number.isFinite(value)) return null;
  const sign = value > 0 ? '+' : '-';
  const abs = Math.abs(value);
  let text: string;
  if (unit === '$/h') {
    text = `${sign}$${abs.toFixed(2)}`;
  } else if (unit === 's') {
    text = `${sign}${abs.toFixed(2)}s`;
  } else {
    const numStr = Number.isInteger(abs) ? String(abs) : abs.toFixed(1);
    text = `${sign}${numStr}${unit}`;
  }
  const isGood = lowerIsBetter ? value < 0 : value > 0;
  return { text, tone: isGood ? 'good' : 'bad' };
}
