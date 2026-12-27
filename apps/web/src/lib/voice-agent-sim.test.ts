import { describe, expect, test } from 'vitest';

import {
  FAULT_INJECTORS,
  LAB_EDGES,
  LAB_NODES,
  SIM_PRESETS,
  createSimState,
  getExecutedSteps,
  injectFault,
  resetSim,
  runPresetToCompletion,
  stepSim,
} from './voice-agent-sim';

describe('Mina / Voice Agent deterministic simulation engine', () => {
  test('models all 6 architecture nodes, directed edges, 5 presets, and 5 fault injectors', () => {
    expect(LAB_NODES).toHaveLength(6);
    expect(LAB_EDGES.length).toBeGreaterThanOrEqual(8);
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
    ]);

    const nodeIds = new Set(LAB_NODES.map((n) => n.id));
    for (const edge of LAB_EDGES) {
      expect(nodeIds.has(edge.from)).toBe(true);
      expect(nodeIds.has(edge.to)).toBe(true);
    }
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

  test('executes barge-in with <50ms stop latency and request version upgrade v1 -> v2', () => {
    const final = runPresetToCompletion('barge-in');
    expect(final.completed).toBe(true);
    expect(final.metrics.bargeInRecoveryMs).toBeLessThan(50);
    expect(final.metrics.bargeInRecoveryMs).toBe(38);
    expect(final.metrics.requestVersion).toBe(2);
    expect(final.metrics.duplicateWrites).toBe(0);
  });

  test('proves write-once idempotency invariant under tool-timeout-idempotent (writes=1, duplicates=0)', () => {
    const final = runPresetToCompletion('tool-timeout-idempotent');
    expect(final.completed).toBe(true);
    expect(final.metrics.activeOperationKey).toBe('K1');
    expect(final.metrics.logicalWrites).toBe(1);
    expect(final.metrics.duplicateWrites).toBe(0);
    expect(final.metrics.ttfaMs).toBe(310);
  });

  test('simulates screen-collector-dedup L1/L2 funnel accurately (subtitle/circles blocked, 6px number edit passed)', () => {
    const final = runPresetToCompletion('screen-collector-dedup');
    expect(final.completed).toBe(true);
    expect(final.metrics.vlmCallsTriggered).toBe(3);
    expect(final.metrics.vlmCallsSaved).toBe(3);
    expect(final.metrics.vlmDedupRatePct).toBe(50);
    expect(final.metrics.estimatedSavedUsd).toBeGreaterThan(0);
  });

  test('simulates rtc-jitter-recovery with cursor catch-up and recovered node states', () => {
    const final = runPresetToCompletion('rtc-jitter-recovery');
    expect(final.completed).toBe(true);
    expect(final.metrics.cursorSeq).toBe(14);
    expect(final.nodeStates['background-worker']).toBe('recovered');
    expect(final.nodeStates['screen-collector']).toBe('recovered');
  });

  test('supports mid-run live fault injection while preserving duplicateWrites === 0 invariant', () => {
    let state = createSimState('normal-turn');
    state = stepSim(state);
    state = stepSim(state);

    // Inject barge-in, tool-timeout, subtitle-noise, and screen-number-edit mid-flight
    state = injectFault(state, 'barge-in');
    state = stepSim(state);
    expect(state.metrics.bargeInRecoveryMs).toBe(42);
    expect(state.metrics.requestVersion).toBe(2);

    state = injectFault(state, 'tool-timeout');
    state = injectFault(state, 'subtitle-noise');
    state = injectFault(state, 'screen-number-edit');
    state = injectFault(state, 'rtc-jitter');

    while (!state.completed) {
      state = stepSim(state);
    }

    expect(state.faultCount).toBe(5);
    expect(state.metrics.duplicateWrites).toBe(0);
    expect(state.metrics.vlmCallsSaved).toBeGreaterThanOrEqual(3);
    expect(state.metrics.vlmCallsTriggered).toBeGreaterThanOrEqual(1);
    expect(getExecutedSteps(state).length).toBe(state.steps.length);

    // Reset restores pristine idle state
    const reset = resetSim('normal-turn');
    expect(reset.stepIndex).toBe(0);
    expect(reset.faultCount).toBe(0);
    expect(reset.metrics.eventsProcessed).toBe(0);
  });
});
