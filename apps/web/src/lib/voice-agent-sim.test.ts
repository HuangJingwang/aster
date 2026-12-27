import { describe, expect, test } from 'vitest';

import {
  FAULT_INJECTORS,
  LAB_EDGES,
  LAB_NODES,
  SIM_PRESETS,
  VOICE_ARCH_PARADIGMS,
  VOICE_MODEL_PROFILES,
  WATERFALL_LANES,
  createSimState,
  getExecutedSteps,
  injectFault,
  replaySimToIndex,
  resetSim,
  runPresetToCompletion,
  stepSim,
} from './voice-agent-sim';

describe('Mina / Voice Agent deterministic simulation engine', () => {
  test('models all 6 architecture nodes, 6 waterfall lanes, directed edges, 5 presets, and 6 fault injectors', () => {
    expect(LAB_NODES).toHaveLength(6);
    expect(WATERFALL_LANES).toHaveLength(6);
    expect(WATERFALL_LANES.some((lane) => lane.id === 'output-stream')).toBe(true);
    expect(LAB_EDGES.length).toBeGreaterThanOrEqual(8);
    expect(VOICE_ARCH_PARADIGMS).toHaveLength(3);
    expect(VOICE_MODEL_PROFILES.length).toBeGreaterThanOrEqual(4);
    expect(SIM_PRESETS.map((p) => p.id)).toEqual([
      'normal-turn',
      'barge-in',
      'tool-timeout-idempotent',
      'screen-collector-dedup',
      'rtc-jitter-recovery',
    ]);
    expect(FAULT_INJECTORS.map((f) => f.id)).toEqual([
      'barge-in',
      'tool-timeout',
      'screen-number-edit',
      'subtitle-noise',
      'rtc-jitter',
      'permission-revoke',
    ]);

    const nodeIds = new Set(LAB_NODES.map((n) => n.id));
    for (const edge of LAB_EDGES) {
      expect(nodeIds.has(edge.from)).toBe(true);
      expect(nodeIds.has(edge.to)).toBe(true);
    }

    // Time-travel replay & permission-revoke fault verification
    let state = stepSim(stepSim(createSimState('normal-turn')));
    const injected = stepSim(injectFault(state, 'permission-revoke'));
    expect(injected.metrics.requestVersion).toBe(2);
    expect(injected.nodeStates['output-stream']).toBe('interrupted');
    const rewound = replaySimToIndex(injected, 2);
    expect(rewound.stepIndex).toBe(2);
    expect(rewound.metrics.requestVersion).toBe(1);
  });

  test('executes normal-turn deterministically with low TTFA and single clean write', () => {
    const final = runPresetToCompletion('normal-turn');
    expect(final.completed).toBe(true);
    expect(final.metrics.ttfaMs).toBe(420);
    expect(final.metrics.logicalWrites).toBe(1);
    expect(final.metrics.duplicateWrites).toBe(0);
    expect(final.metrics.activeOperationKey).toBe('K101');
    expect(final.metrics.vlmCallsSaved).toBe(1);
  });

  test('executes barge-in with <50ms stop latency, request version v1 -> v2, and coherent rev=1 -> rev=2', () => {
    const final = runPresetToCompletion('barge-in');
    expect(final.completed).toBe(true);
    expect(final.metrics.bargeInRecoveryMs).toBeLessThan(50);
    expect(final.metrics.bargeInRecoveryMs).toBe(38);
    expect(final.metrics.requestVersion).toBe(2);
    expect(final.metrics.duplicateWrites).toBe(0);
    const bi5 = final.steps.find((s) => s.id === 'bi-5')!;
    const bi6 = final.steps.find((s) => s.id === 'bi-6')!;
    expect(bi5.payload?.expectedRevision).toBe(1);
    expect(bi6.payload?.revision).toBe(2);
  });

  test('proves write-once idempotency invariant under tool-timeout-idempotent (writes=1, duplicates=0)', () => {
    const final = runPresetToCompletion('tool-timeout-idempotent');
    expect(final.completed).toBe(true);
    expect(final.metrics.activeOperationKey).toBe('K1');
    expect(final.metrics.logicalWrites).toBe(1);
    expect(final.metrics.duplicateWrites).toBe(0);
    expect(final.metrics.ttfaMs).toBe(310);
  });

  test('simulates screen-collector-dedup L1/L2 funnel with badge strictly matching actual 50% rate', () => {
    const preset = SIM_PRESETS.find((p) => p.id === 'screen-collector-dedup')!;
    const final = runPresetToCompletion('screen-collector-dedup');
    expect(final.completed).toBe(true);
    expect(final.metrics.vlmCallsTriggered).toBe(3);
    expect(final.metrics.vlmCallsSaved).toBe(3);
    expect(final.metrics.vlmDedupRatePct).toBe(50);
    expect(preset.badge).toContain('50%');
    expect(final.metrics.estimatedSavedUsd).toBeGreaterThan(0);
  });

  test('simulates rtc-jitter-recovery with cursor catch-up and recovered node states', () => {
    const final = runPresetToCompletion('rtc-jitter-recovery');
    expect(final.completed).toBe(true);
    expect(final.metrics.cursorSeq).toBe(14);
    expect(final.nodeStates['background-worker']).toBe('recovered');
    expect(final.nodeStates['screen-collector']).toBe('recovered');
  });

  test('enforces strictly monotonic requestVersion and auto-converts stale bound steps to superseded after barge-in', () => {
    let state = createSimState('normal-turn');
    state = stepSim(state); // nt-1
    state = stepSim(state); // nt-2

    // Inject barge-in before nt-4 (which is boundRequestVersion: 1)
    state = injectFault(state, 'barge-in');
    state = stepSim(state); // inj-barge-1-1 -> v2
    expect(state.metrics.requestVersion).toBe(2);

    while (!state.completed) {
      state = stepSim(state);
      // Request version must NEVER regress back to 1
      expect(state.metrics.requestVersion).toBeGreaterThanOrEqual(2);
    }

    expect(state.metrics.supersededCount).toBeGreaterThanOrEqual(2);
    const supersededSteps = state.steps.filter((s) => s.superseded);
    expect(supersededSteps.some((s) => s.id === 'nt-4')).toBe(true);
    expect(supersededSteps.some((s) => s.id === 'nt-5')).toBe(true);
    expect(supersededSteps[0]!.tags).toContain('superseded');
  });

  test('injectFault preserves parallel offsets, never splits atomic recovery pairs, and establishes first write on tool-timeout', () => {
    // 1. Injecting tool-timeout at step 0 establishes logicalWrites === 1 and duplicateWrites === 0
    let zeroWriteState = createSimState('screen-collector-dedup');
    zeroWriteState = injectFault(zeroWriteState, 'tool-timeout');
    zeroWriteState = stepSim(zeroWriteState);
    expect(zeroWriteState.metrics.logicalWrites).toBe(1);
    expect(zeroWriteState.metrics.duplicateWrites).toBe(0);

    // Injecting another fault mid-pair must NOT split the pending inj-timeout-1-2 recovery step
    const beforeSecondInject = zeroWriteState.steps[zeroWriteState.stepIndex]!;
    expect(beforeSecondInject.id).toBe('inj-timeout-1-2');
    zeroWriteState = injectFault(zeroWriteState, 'subtitle-noise');
    expect(zeroWriteState.steps[zeroWriteState.stepIndex]!.id).toBe('inj-timeout-1-2');

    // 2. Preserving relative parallel offsets in normal-turn after injection
    let parallelState = createSimState('normal-turn');
    const origNt4 = parallelState.steps.find((s) => s.id === 'nt-4')!.atMs;
    const origNt5 = parallelState.steps.find((s) => s.id === 'nt-5')!.atMs;
    const origNt6 = parallelState.steps.find((s) => s.id === 'nt-6')!.atMs;
    parallelState = stepSim(parallelState); // nt-1
    parallelState = injectFault(parallelState, 'subtitle-noise');
    const newNt4 = parallelState.steps.find((s) => s.id === 'nt-4')!.atMs;
    const newNt5 = parallelState.steps.find((s) => s.id === 'nt-5')!.atMs;
    const newNt6 = parallelState.steps.find((s) => s.id === 'nt-6')!.atMs;
    expect(newNt5 - newNt4).toBe(origNt5 - origNt4);
    expect(newNt6 - newNt4).toBe(origNt6 - origNt4);

    // 3. Full multi-fault run preserves duplicateWrites === 0 & clean reset
    let state = createSimState('normal-turn');
    state = stepSim(state);
    state = injectFault(state, 'barge-in');
    state = stepSim(state);
    state = injectFault(state, 'tool-timeout');
    state = injectFault(state, 'subtitle-noise');
    state = injectFault(state, 'screen-number-edit');
    state = injectFault(state, 'rtc-jitter');
    while (!state.completed) {
      state = stepSim(state);
    }
    expect(state.faultCount).toBe(5);
    expect(state.metrics.duplicateWrites).toBe(0);
    expect(getExecutedSteps(state).length).toBe(state.steps.length);

    const reset = resetSim('normal-turn');
    expect(reset.stepIndex).toBe(0);
    expect(reset.faultCount).toBe(0);
    expect(reset.metrics.eventsProcessed).toBe(0);
  });
});
