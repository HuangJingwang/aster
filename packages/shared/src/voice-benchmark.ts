import {
  COMPARABLE_METRIC_KEYS as RAW_COMPARABLE_METRIC_KEYS,
  DEFAULT_COMPARABILITY as RAW_DEFAULT_COMPARABILITY,
  NON_NEGATIVE_METRIC_KEYS as RAW_NON_NEGATIVE_METRIC_KEYS,
  VOICE_DEPLOYMENT_TYPES as RAW_VOICE_DEPLOYMENT_TYPES,
  VOICE_EVIDENCE_TIERS as RAW_VOICE_EVIDENCE_TIERS,
  VOICE_MODEL_TRACKS as RAW_VOICE_MODEL_TRACKS,
  computeEditionDiff as rawComputeEditionDiff,
  formatComparabilitySummary as rawFormatComparabilitySummary,
  parseCsvRows as rawParseCsvRows,
  reconcileEditionWithCsvs as rawReconcileEditionWithCsvs,
  resolveEditionComparability as rawResolveEditionComparability,
  validateBenchmarkDataset as rawValidateBenchmarkDataset,
} from './voice-benchmark-core.js';

export type VoiceModelTrack = 'realtime' | 'asr' | 'tts';
export type VoiceDeploymentType = 'closed-api' | 'managed-agent' | 'open-weights';
export type VoiceEvidenceTier = 'third-party-aa' | 'arena-human' | 'vendor-self-test' | 'academic-bench';

export type ComparableMetricKey =
  | 'compositeIndex'
  | 'reasoningBba'
  | 'agenticTask'
  | 'arenaElo'
  | 'ttfaSec'
  | 'costUsdPerHour';

export interface VoiceBenchmarkComparability {
  compositeIndex: boolean;
  reasoningBba: boolean;
  agenticTask: boolean;
  arenaElo: boolean;
  ttfaSec: boolean;
  costUsdPerHour: boolean;
  reasons: Partial<Record<ComparableMetricKey, string>>;
}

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
  comparability: VoiceBenchmarkComparability;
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

export interface EditionMetricChangeRecord {
  id: string;
  name: string;
  provider: string;
  deltas: Partial<Record<ComparableMetricKey, number>>;
}

export interface EditionDiffSummary {
  currentEditionId: string;
  previousEditionId: string | null;
  comparability: VoiceBenchmarkComparability;
  comparabilityWarning: string | null;
  addedIds: Set<string>;
  removedEntries: VoiceBenchmarkEntry[];
  byId: Map<string, EntryMetricDiff>;
  metricChanges: EditionMetricChangeRecord[];
  changedCount: number;
  eloComparable: boolean;
  indexComparable: boolean;
  reasoningComparable: boolean;
  agenticComparable: boolean;
  ttfaComparable: boolean;
  costComparable: boolean;
}

export interface EditionCsvFiles {
  s2sCsv?: string;
  arenaCsv?: string;
}

export interface ValidateBenchmarkOptions {
  publishedSlugs?: Set<string> | null;
  readEditionCsvs?: ((edition: VoiceBenchmarkEdition) => EditionCsvFiles | null) | null;
}

export interface ValidateBenchmarkResult {
  valid: boolean;
  errors: string[];
  stats?: {
    editionCount: number;
    latestEditionId: string | null;
    latestEntryCount: number;
  };
}

export const VOICE_MODEL_TRACKS = RAW_VOICE_MODEL_TRACKS as readonly VoiceModelTrack[];
export const VOICE_DEPLOYMENT_TYPES = RAW_VOICE_DEPLOYMENT_TYPES as readonly VoiceDeploymentType[];
export const VOICE_EVIDENCE_TIERS = RAW_VOICE_EVIDENCE_TIERS as readonly VoiceEvidenceTier[];
export const NON_NEGATIVE_METRIC_KEYS = RAW_NON_NEGATIVE_METRIC_KEYS as readonly (keyof VoiceBenchmarkMetrics)[];
export const COMPARABLE_METRIC_KEYS = RAW_COMPARABLE_METRIC_KEYS as readonly ComparableMetricKey[];
export const DEFAULT_COMPARABILITY = RAW_DEFAULT_COMPARABILITY as VoiceBenchmarkComparability;

export function resolveEditionComparability(edition?: Partial<VoiceBenchmarkEdition> | null): VoiceBenchmarkComparability {
  return rawResolveEditionComparability(edition) as VoiceBenchmarkComparability;
}

export function formatComparabilitySummary(comparability: VoiceBenchmarkComparability): string | null {
  return rawFormatComparabilitySummary(comparability);
}

export function computeEditionDiff(
  current: VoiceBenchmarkEdition,
  previous: VoiceBenchmarkEdition | null,
): EditionDiffSummary {
  return rawComputeEditionDiff(current, previous) as EditionDiffSummary;
}

export function parseCsvRows(csvText: string): Record<string, string>[] {
  return rawParseCsvRows(csvText) as Record<string, string>[];
}

export function reconcileEditionWithCsvs(edition: VoiceBenchmarkEdition, csvFiles: EditionCsvFiles): string[] {
  return rawReconcileEditionWithCsvs(edition, csvFiles);
}

export function validateBenchmarkDataset(
  dataset: unknown,
  options: ValidateBenchmarkOptions = {},
): ValidateBenchmarkResult {
  return rawValidateBenchmarkDataset(dataset, options) as ValidateBenchmarkResult;
}
