export type LabNodeId =
  | 'audio-vad'
  | 'screen-collector'
  | 'foreground-loop'
  | 'background-worker'
  | 'tool-gateway'
  | 'output-stream';

export type WaterfallLaneId =
  | 'audio-vad'
  | 'screen-collector'
  | 'foreground-loop'
  | 'background-worker'
  | 'tool-gateway'
  | 'output-stream';

export type NodeRuntimeState =
  | 'idle'
  | 'active'
  | 'buffering'
  | 'retrying'
  | 'interrupted'
  | 'recovered';

export type SimPresetId =
  | 'normal-turn'
  | 'barge-in'
  | 'tool-timeout-idempotent'
  | 'screen-collector-dedup'
  | 'rtc-jitter-recovery';

export type FaultInjectionId =
  | 'barge-in'
  | 'tool-timeout'
  | 'screen-number-edit'
  | 'subtitle-noise'
  | 'rtc-jitter'
  | 'permission-revoke';

export type VoiceArchParadigmId = 'hybrid-dual' | 'native-duplex' | 'cascaded-pipeline';
export type TurnEagernessId = 'conservative' | 'balanced' | 'preemptive';

export interface VoiceArchParadigmSpec {
  id: VoiceArchParadigmId;
  label: string;
  badge: string;
  ttfaMultiplier: number;
  bargeInMs: number;
  summary: string;
  tradeoff: string;
}

export interface VoiceModelProfileSpec {
  id: string;
  label: string;
  provider: string;
  baseTtfaMs: number;
  costUsdPerHour: number;
  note: string;
}

export interface LabNodeSpec {
  id: LabNodeId;
  title: string;
  shortLabel: string;
  subtitle: string;
  tier: 'input' | 'core' | 'execution';
  x: number;
  y: number;
  designSummary: string;
  keyMechanisms: string[];
  articleSlug: string;
  articleTitle: string;
}

export interface LabEdgeSpec {
  id: string;
  from: LabNodeId;
  to: LabNodeId;
  label: string;
}

export interface SimMetricsDelta {
  ttfaMs?: number;
  bargeInRecoveryMs?: number;
  logicalWritesDelta?: number;
  duplicateWritesDelta?: number;
  vlmTriggeredDelta?: number;
  vlmSavedDelta?: number;
  requestVersionSet?: number;
  cursorSeqDelta?: number;
}

export interface SimEventStep {
  id: string;
  atMs: number;
  durationMs: number;
  lane: WaterfallLaneId;
  nodeId: LabNodeId;
  edgeId?: string;
  title: string;
  detail: string;
  severity: 'info' | 'success' | 'warning' | 'interrupt' | 'recovery';
  nodeStates: Partial<Record<LabNodeId, NodeRuntimeState>>;
  tags: string[];
  payload?: Record<string, string | number | boolean>;
  metricsDelta?: SimMetricsDelta;
  injectedFault?: FaultInjectionId;
  boundRequestVersion?: number;
  atomicGroupId?: string;
  superseded?: boolean;
}

export interface SimPresetSpec {
  id: SimPresetId;
  title: string;
  badge: string;
  summary: string;
  learningGoal: string;
  steps: SimEventStep[];
}

export interface FaultInjectorSpec {
  id: FaultInjectionId;
  label: string;
  shortDesc: string;
  targetNode: LabNodeId;
}

export interface SimMetrics {
  ttfaMs: number | null;
  bargeInRecoveryMs: number | null;
  logicalWrites: number;
  duplicateWrites: number;
  vlmCallsTriggered: number;
  vlmCallsSaved: number;
  vlmDedupRatePct: number | null;
  estimatedSavedUsd: number;
  eventsProcessed: number;
  requestVersion: number;
  cursorSeq: number;
  activeOperationKey: string | null;
  supersededCount: number;
}

export interface SimState {
  presetId: SimPresetId;
  steps: SimEventStep[];
  stepIndex: number; // number of executed steps (0 = initial idle before step 1)
  currentMs: number;
  nodeStates: Record<LabNodeId, NodeRuntimeState>;
  activeEdgeIds: string[];
  nodeLastPayload: Partial<Record<LabNodeId, Record<string, string | number | boolean>>>;
  faultCount: number;
  completed: boolean;
  metrics: SimMetrics;
}
