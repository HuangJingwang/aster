import { SIM_PRESETS } from './voice-agent-presets';
import type {
  FaultInjectionId,
  LabNodeId,
  NodeRuntimeState,
  SimEventStep,
  SimPresetId,
  SimPresetSpec,
  SimState,
} from './voice-agent-types';

const ESTIMATED_VLM_CALL_USD = 0.0042;

function createInitialNodeStates(): Record<LabNodeId, NodeRuntimeState> {
  return {
    'audio-vad': 'idle',
    'screen-collector': 'idle',
    'foreground-loop': 'idle',
    'background-worker': 'idle',
    'tool-gateway': 'idle',
    'output-stream': 'idle',
  };
}

export function getPresetById(presetId: SimPresetId): SimPresetSpec {
  return SIM_PRESETS.find((preset) => preset.id === presetId) ?? SIM_PRESETS[0]!;
}

export function createSimState(presetId: SimPresetId = 'normal-turn'): SimState {
  const preset = getPresetById(presetId);
  return {
    presetId: preset.id,
    steps: preset.steps.map((s) => ({ ...s, tags: [...s.tags] })),
    stepIndex: 0,
    currentMs: 0,
    nodeStates: createInitialNodeStates(),
    activeEdgeIds: [],
    nodeLastPayload: {},
    faultCount: 0,
    completed: false,
    metrics: {
      ttfaMs: null,
      bargeInRecoveryMs: null,
      logicalWrites: 0,
      duplicateWrites: 0,
      vlmCallsTriggered: 0,
      vlmCallsSaved: 0,
      vlmDedupRatePct: null,
      estimatedSavedUsd: 0,
      eventsProcessed: 0,
      requestVersion: 1,
      cursorSeq: 0,
      activeOperationKey: null,
      supersededCount: 0,
    },
  };
}

export function resetSim(presetId: SimPresetId): SimState {
  return createSimState(presetId);
}

export function stepSim(state: SimState): SimState {
  const rawStep = state.steps[state.stepIndex];
  if (!rawStep) {
    return { ...state, completed: true };
  }

  const isSuperseded =
    rawStep.boundRequestVersion !== undefined && rawStep.boundRequestVersion < state.metrics.requestVersion;

  let step: SimEventStep = rawStep;
  let nextSteps = state.steps;

  if (isSuperseded) {
    step = {
      ...rawStep,
      title: `[superseded 拦截] 已丢弃过期 req v${rawStep.boundRequestVersion}：${rawStep.title}`,
      detail: `当前要求版本已升至 v${state.metrics.requestVersion}，自动拦截并丢弃绑定旧版本 v${rawStep.boundRequestVersion} 的过期口播/输出，避免旧回复覆盖新意图。`,
      severity: 'interrupt',
      nodeStates: {
        [rawStep.nodeId]: 'interrupted',
        'output-stream': 'interrupted',
      },
      tags: ['superseded', `v${rawStep.boundRequestVersion}→v${state.metrics.requestVersion}`],
      payload: {
        ...(rawStep.payload ?? {}),
        superseded: true,
        staleRequestVersion: rawStep.boundRequestVersion!,
        currentRequestVersion: state.metrics.requestVersion,
      },
      metricsDelta: undefined,
      superseded: true,
    };
    nextSteps = state.steps.map((item, idx) => (idx === state.stepIndex ? step : item));
  }

  const nextNodeStates: Record<LabNodeId, NodeRuntimeState> = {
    ...state.nodeStates,
    ...step.nodeStates,
  };

  const nextPayloads = { ...state.nodeLastPayload };
  if (step.payload) {
    nextPayloads[step.nodeId] = step.payload;
  }

  const d = step.metricsDelta ?? {};
  const vlmCallsTriggered = state.metrics.vlmCallsTriggered + (d.vlmTriggeredDelta ?? 0);
  const vlmCallsSaved = state.metrics.vlmCallsSaved + (d.vlmSavedDelta ?? 0);
  const totalVisualChecks = vlmCallsTriggered + vlmCallsSaved;
  const vlmDedupRatePct =
    totalVisualChecks > 0 ? Number(((vlmCallsSaved / totalVisualChecks) * 100).toFixed(1)) : null;

  const opKey =
    typeof step.payload?.operationId === 'string'
      ? step.payload.operationId
      : state.metrics.activeOperationKey;

  // Strictly monotonic requestVersion invariant (never regresses after a barge-in upgrade)
  const nextRequestVersion =
    d.requestVersionSet !== undefined
      ? Math.max(state.metrics.requestVersion, d.requestVersionSet)
      : state.metrics.requestVersion;

  const nextStepIndex = state.stepIndex + 1;
  const nextMs = Math.max(state.currentMs, step.atMs + step.durationMs);

  return {
    ...state,
    steps: nextSteps,
    stepIndex: nextStepIndex,
    currentMs: nextMs,
    nodeStates: nextNodeStates,
    activeEdgeIds: step.edgeId ? [step.edgeId] : [],
    nodeLastPayload: nextPayloads,
    completed: nextStepIndex >= nextSteps.length,
    metrics: {
      ttfaMs: d.ttfaMs !== undefined ? d.ttfaMs : state.metrics.ttfaMs,
      bargeInRecoveryMs:
        d.bargeInRecoveryMs !== undefined ? d.bargeInRecoveryMs : state.metrics.bargeInRecoveryMs,
      logicalWrites: state.metrics.logicalWrites + (d.logicalWritesDelta ?? 0),
      duplicateWrites: state.metrics.duplicateWrites + (d.duplicateWritesDelta ?? 0),
      vlmCallsTriggered,
      vlmCallsSaved,
      vlmDedupRatePct,
      estimatedSavedUsd: Number((vlmCallsSaved * ESTIMATED_VLM_CALL_USD).toFixed(4)),
      eventsProcessed: state.metrics.eventsProcessed + 1,
      requestVersion: nextRequestVersion,
      cursorSeq: state.metrics.cursorSeq + (d.cursorSeqDelta ?? 0),
      activeOperationKey: opKey,
      supersededCount: state.metrics.supersededCount + (isSuperseded ? 1 : 0),
    },
  };
}

function buildInjectedSteps(state: SimState, faultId: FaultInjectionId, baseMs: number): SimEventStep[] {
  const seqNum = state.faultCount + 1;
  const nextVersion = state.metrics.requestVersion + 1;
  const opKey = state.metrics.activeOperationKey ?? `K-INJ-${seqNum}`;
  const groupId = `atomic-${faultId}-${seqNum}`;

  if (faultId === 'barge-in') {
    return [
      {
        id: `inj-barge-${seqNum}-1`,
        atMs: baseMs,
        durationMs: 42,
        lane: 'audio-vad',
        nodeId: 'audio-vad',
        edgeId: 'vad-to-fg',
        title: `[实时注入] 抢话打断！42ms 内清队列并截断旧播报`,
        detail: `手动注入参会人插话，音频直连信号中断当前输出流，旧任务播报标记 superseded，要求版本升至 v${nextVersion}。`,
        severity: 'interrupt',
        nodeStates: { 'audio-vad': 'interrupted', 'foreground-loop': 'interrupted', 'output-stream': 'interrupted' },
        tags: ['手动注入', 'Barge-in 42ms', `req v${nextVersion}`],
        payload: { injected: true, stopLatencyMs: 42, requestVersion: nextVersion },
        metricsDelta: { bargeInRecoveryMs: 42, requestVersionSet: nextVersion, cursorSeqDelta: 1 },
        injectedFault: faultId,
        atomicGroupId: groupId,
      },
      {
        id: `inj-barge-${seqNum}-2`,
        atMs: baseMs + 60,
        durationMs: 180,
        lane: 'output-stream',
        nodeId: 'output-stream',
        edgeId: 'fg-to-out',
        title: `[恢复] 保留已播截断上下文，平滑接续 v${nextVersion} 新意图`,
        detail: `前台完成新意图受理并向后台派发修订，业务库已有提交不受停播影响；后续残留旧版本步骤将被自动拦截。`,
        severity: 'recovery',
        nodeStates: { 'audio-vad': 'idle', 'foreground-loop': 'recovered', 'output-stream': 'recovered' },
        tags: ['接续恢复', `req v${nextVersion}`],
        payload: { recovered: true, requestVersion: nextVersion },
        injectedFault: faultId,
        atomicGroupId: groupId,
      },
    ];
  }

  if (faultId === 'tool-timeout') {
    const needsInitialWrite = state.metrics.logicalWrites === 0;
    return [
      {
        id: `inj-timeout-${seqNum}-1`,
        atMs: baseMs,
        durationMs: 240,
        lane: 'tool-gateway',
        nodeId: 'tool-gateway',
        edgeId: 'bg-to-tool',
        title: needsInitialWrite
          ? `[实时注入] 首次落库已提交但回执超时！锁定原键 ${opKey} 禁止换键`
          : `[实时注入] 工具回执超时！保持原键 ${opKey} 禁止换键`,
        detail: needsInitialWrite
          ? `当前尚无落库记录：模拟事务首次写入（op=${opKey}）已提交但响应丢失，后台锁定同一键发起幂等重放。`
          : `模拟写入超时回执丢失；前台不阻塞继续对话，后台锁定原操作键 ${opKey} 发起幂等重放。`,
        severity: 'warning',
        nodeStates: { 'background-worker': 'retrying', 'tool-gateway': 'retrying', 'foreground-loop': 'active' },
        tags: ['手动注入', `op=${opKey}`, '同键重试'],
        payload: {
          injected: true,
          operationId: opKey,
          dbCommitted: true,
          retryMode: 'same-key-replay',
        },
        metricsDelta: {
          logicalWritesDelta: needsInitialWrite ? 1 : 0,
          cursorSeqDelta: 1,
        },
        injectedFault: faultId,
        atomicGroupId: groupId,
      },
      {
        id: `inj-timeout-${seqNum}-2`,
        atMs: baseMs + 260,
        durationMs: 160,
        lane: 'tool-gateway',
        nodeId: 'tool-gateway',
        edgeId: 'tool-to-out',
        title: `[幂等闭环] ${opKey} 命中唯一约束回执，重复写入严格 = 0`,
        detail: `服务端识别同一操作键 ${opKey} 并直接返回原提案回执，写入幂等不变量（有效写入 ≥ 1、重复写入 = 0）保持成立。`,
        severity: 'success',
        nodeStates: { 'background-worker': 'recovered', 'tool-gateway': 'recovered', 'output-stream': 'recovered' },
        tags: ['Write-Once', '重复写入=0'],
        payload: { operationId: opKey, duplicateWrites: 0, idempotentHit: true },
        metricsDelta: { duplicateWritesDelta: 0, cursorSeqDelta: 1 },
        injectedFault: faultId,
        atomicGroupId: groupId,
      },
    ];
  }

  if (faultId === 'screen-number-edit') {
    return [
      {
        id: `inj-num-${seqNum}-1`,
        atMs: baseMs,
        durationMs: 200,
        lane: 'screen-collector',
        nodeId: 'screen-collector',
        edgeId: 'screen-to-bg',
        title: `[实时注入] 表格单元格改数字（仅 6 点变化）→ 8×8 局部块穿透 L1`,
        detail: `模拟报表局部微改单个数字，8×8 网格检测到 4 个集中双向亮度变化点，精准放行至 L2 VLM 重新识别并刷新时间线。`,
        severity: 'warning',
        nodeStates: { 'screen-collector': 'active', 'background-worker': 'active' },
        tags: ['手动注入', '8×8 局部块', 'L2 VLM +1'],
        payload: { injected: true, changedPixels: 6, dHashDelta: 0, vlmCalled: true },
        metricsDelta: { vlmTriggeredDelta: 1, cursorSeqDelta: 1 },
        injectedFault: faultId,
      },
    ];
  }

  if (faultId === 'subtitle-noise') {
    return [
      {
        id: `inj-noise-${seqNum}-1`,
        atMs: baseMs,
        durationMs: 140,
        lane: 'screen-collector',
        nodeId: 'screen-collector',
        title: `[实时注入] 字幕滚动 + 红圈批注噪音 → L1 门控拦截复用`,
        detail: `裁掉底部 20% 字幕区并与原页比对（Pearson=0.995、无局部改字），成功省下 1 次视觉模型调用。`,
        severity: 'success',
        nodeStates: { 'screen-collector': 'recovered' },
        tags: ['手动注入', 'L1 拦截', '省 VLM +1'],
        payload: { injected: true, reason: 'l1_dedup_blocked', vlmCalled: false },
        metricsDelta: { vlmSavedDelta: 1 },
        injectedFault: faultId,
      },
    ];
  }

  if (faultId === 'rtc-jitter') {
    return [
      {
        id: `inj-jitter-${seqNum}-1`,
        atMs: baseMs,
        durationMs: 220,
        lane: 'background-worker',
        nodeId: 'background-worker',
        edgeId: 'vad-to-bg',
        title: `[实时注入] RTC 网络抖动！单槽保序 + cursor 补拉恢复`,
        detail: `媒体轨瞬断重连后 epoch 递增作废脏帧，后台沿游标 seq #${state.metrics.cursorSeq} 补齐漏收事件并去重恢复。`,
        severity: 'recovery',
        nodeStates: { 'audio-vad': 'recovered', 'screen-collector': 'recovered', 'background-worker': 'recovered' },
        tags: ['手动注入', 'epoch 递增', '游标续传'],
        payload: { injected: true, cursorFrom: state.metrics.cursorSeq, recoveredEvents: 2 },
        metricsDelta: { cursorSeqDelta: 2, vlmSavedDelta: 1 },
        injectedFault: faultId,
      },
    ];
  }

  // permission-revoke (audience change / side-talk / permission_version circuit breaker)
  const nextPermVersion = seqNum + 1;
  return [
    {
      id: `inj-perm-${seqNum}-1`,
      atMs: baseMs,
      durationMs: 55,
      lane: 'output-stream',
      nodeId: 'output-stream',
      edgeId: 'fg-to-out',
      title: `[实时注入] 成员变更/权限收缩！permission_version v${nextPermVersion} 熔断清队`,
      detail: `检测到非授权旁听成员入会或文档权限被撤销：输出流立即清空排队中的私密摘要播报，要求版本升至 v${nextVersion} 防止越权泄露。`,
      severity: 'interrupt',
      nodeStates: { 'foreground-loop': 'interrupted', 'output-stream': 'interrupted', 'tool-gateway': 'idle' },
      tags: ['手动注入', `perm v${nextPermVersion}`, '权限熔断'],
      payload: {
        injected: true,
        permissionVersion: nextPermVersion,
        action: 'flush_private_queue',
        requestVersion: nextVersion,
      },
      metricsDelta: { requestVersionSet: nextVersion, cursorSeqDelta: 1 },
      injectedFault: faultId,
    },
  ];
}

export function injectFault(state: SimState, faultId: FaultInjectionId): SimState {
  // Never split an already-started atomic 2-step fault/recovery pair
  let insertIndex = state.stepIndex;
  const prevStep = state.steps[state.stepIndex - 1];
  if (prevStep?.atomicGroupId) {
    while (insertIndex < state.steps.length && state.steps[insertIndex]?.atomicGroupId === prevStep.atomicGroupId) {
      insertIndex += 1;
    }
  }

  const prefixSteps = state.steps.slice(0, insertIndex);
  const remainingSteps = state.steps.slice(insertIndex);

  const prefixEndMs = prefixSteps.reduce((acc, s) => Math.max(acc, s.atMs + s.durationMs), state.currentMs);
  const baseMs = prefixEndMs + 40;
  const injected = buildInjectedSteps(state, faultId, baseMs);
  const injectedEndMs = injected.reduce((acc, s) => Math.max(acc, s.atMs + s.durationMs), baseMs);

  // Uniform translation shift preserves relative parallel offsets of remaining steps without collapsing them
  const firstRemainingAtMs = remainingSteps.length > 0 ? Math.min(...remainingSteps.map((s) => s.atMs)) : injectedEndMs;
  const shiftDelta = remainingSteps.length > 0 ? Math.max(0, injectedEndMs + 40 - firstRemainingAtMs) : 0;

  const shiftedRemaining = remainingSteps.map((step) => ({
    ...step,
    atMs: step.atMs + shiftDelta,
  }));

  return {
    ...state,
    steps: [...prefixSteps, ...injected, ...shiftedRemaining],
    faultCount: state.faultCount + 1,
    completed: false,
  };
}

export function runPresetToCompletion(presetId: SimPresetId): SimState {
  let state = createSimState(presetId);
  while (!state.completed) {
    state = stepSim(state);
  }
  return state;
}

/**
 * Replays the current timeline (including any injected fault steps) deterministically
 * to any target step index `0..steps.length`, enabling instant step-back & waterfall scrubbing.
 */
export function replaySimToIndex(state: SimState, targetIndex: number): SimState {
  const clamped = Math.max(0, Math.min(state.steps.length, targetIndex));
  const fresh = createSimState(state.presetId);
  let cursor: SimState = {
    ...fresh,
    steps: state.steps.map((s) => ({ ...s, tags: [...s.tags] })),
    faultCount: state.faultCount,
  };
  for (let i = 0; i < clamped; i += 1) {
    cursor = stepSim(cursor);
  }
  return cursor;
}

export function getExecutedSteps(state: SimState): SimEventStep[] {
  return state.steps.slice(0, state.stepIndex);
}
