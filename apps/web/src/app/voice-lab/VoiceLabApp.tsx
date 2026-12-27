'use client';

import Link from 'next/link';
import { useEffect, useMemo, useReducer } from 'react';
import { ArrowUpRight } from 'lucide-react';

import {
  LAB_NODES,
  SIM_PRESETS,
  VOICE_ARCH_PARADIGMS,
  VOICE_MODEL_PROFILES,
  createSimState,
  getExecutedSteps,
  getPresetById,
  injectFault,
  replaySimToIndex,
  resetSim,
  stepSim,
  type FaultInjectionId,
  type LabNodeId,
  type SimEventStep,
  type SimPresetId,
  type SimState,
  type TurnEagernessId,
  type VoiceArchParadigmId,
} from '@/lib/voice-agent-sim';

import { VoiceLabAuditLog } from './VoiceLabAuditLog';
import { SPEED_OPTIONS, VoiceLabControlDeck } from './VoiceLabControlDeck';
import { VoiceLabInspector } from './VoiceLabInspector';
import { VoiceLabMetrics } from './VoiceLabMetrics';
import { VoiceLabTopologySvg } from './VoiceLabTopologySvg';
import { VoiceLabWaterfall } from './VoiceLabWaterfall';

const FURTHER_READING = [
  {
    slug: 'mina-agent-architecture',
    kicker: '总览架构',
    title: 'Mina Agent 架构设计 · 从多路输入流到可控输出流',
    summary: '讲清公共时间线、持续会议理解、主控按需决策、Public/Private 权限边界以及提案到正式结果的完整链路。',
  },
  {
    slug: 'video-collector-architecture',
    kicker: '视觉采集与去重',
    title: 'AI 会议探索-让 Mina 看懂共享屏幕，定时截个图不就行了？',
    summary: '拆解 VisualObserverSession 独立订阅、dHash + 8×8 局部块如何区分“420 点红圈”与“6 点改数字”，以及单槽防积压与可见区间。',
  },
  {
    slug: 'voice-agent-practice-03-background-memory',
    kicker: '前后台分离',
    title: 'Voice Agent 实践与落地（三）：前后台分离与记忆管理',
    summary: '为什么第二句“截止时间改成明天下午五点”不会打乱第一轮创建？拆解要求版本 v1/v2、superseded 拦截与双状态机。',
  },
  {
    slug: 'voice-agent-practice-04-write-once',
    kicker: '幂等与重试',
    title: 'Voice Agent 实践与落地（四）：工具调用超时，怎样重试才不会重复写入？',
    summary: '面对“数据库已提交但响应丢失”的最苛刻故障，用 operation_id (K1) 原键核实与重放守住“重复写入 = 0”红线。',
  },
];

interface VoiceLabUiState {
  sim: SimState;
  isPlaying: boolean;
  speed: number;
  selectedNodeId: LabNodeId;
  selectedStepId: string | null;
  logFilter: 'all' | LabNodeId;
  paradigmId: VoiceArchParadigmId;
  modelProfileId: string;
  turnEagerness: TurnEagernessId;
}

type VoiceLabAction =
  | { type: 'SELECT_PRESET'; presetId: SimPresetId }
  | { type: 'TICK_STEP' }
  | { type: 'MANUAL_STEP' }
  | { type: 'STEP_BACK' }
  | { type: 'TOGGLE_PLAY' }
  | { type: 'RUN_ALL' }
  | { type: 'RESET' }
  | { type: 'SET_SPEED'; speed: number }
  | { type: 'INJECT_FAULT'; faultId: FaultInjectionId }
  | { type: 'SELECT_NODE'; nodeId: LabNodeId }
  | { type: 'SELECT_STEP'; step: SimEventStep }
  | { type: 'SET_LOG_FILTER'; filter: 'all' | LabNodeId }
  | { type: 'SET_PARADIGM'; paradigmId: VoiceArchParadigmId }
  | { type: 'SET_MODEL_PROFILE'; modelProfileId: string }
  | { type: 'SET_TURN_EAGERNESS'; turnEagerness: TurnEagernessId };

function createInitialUiState(): VoiceLabUiState {
  const baseSim = createSimState('normal-turn');
  const liveSim = replaySimToIndex(baseSim, Math.min(5, Math.max(0, baseSim.steps.length - 1)));
  const lastStep = liveSim.steps[liveSim.stepIndex - 1] ?? null;
  return {
    sim: liveSim,
    isPlaying: false,
    speed: 1,
    selectedNodeId: lastStep?.nodeId ?? 'foreground-loop',
    selectedStepId: lastStep?.id ?? null,
    logFilter: 'all',
    paradigmId: 'hybrid-dual',
    modelProfileId: 'mina-local',
    turnEagerness: 'balanced',
  };
}

function voiceLabReducer(state: VoiceLabUiState, action: VoiceLabAction): VoiceLabUiState {
  switch (action.type) {
    case 'SELECT_PRESET': {
      const baseSim = createSimState(action.presetId);
      const nextSim = replaySimToIndex(baseSim, Math.min(2, Math.max(0, baseSim.steps.length - 1)));
      const lastStep = nextSim.steps[nextSim.stepIndex - 1] ?? null;
      return {
        ...state,
        sim: nextSim,
        isPlaying: false,
        selectedNodeId: lastStep?.nodeId ?? nextSim.steps[0]?.nodeId ?? 'foreground-loop',
        selectedStepId: lastStep?.id ?? null,
        logFilter: 'all',
      };
    }
    case 'TICK_STEP': {
      if (state.sim.completed) {
        return { ...state, isPlaying: false };
      }
      const nextSim = stepSim(state.sim);
      const lastStep = nextSim.steps[nextSim.stepIndex - 1];
      return {
        ...state,
        sim: nextSim,
        isPlaying: nextSim.completed ? false : state.isPlaying,
        selectedNodeId: lastStep ? lastStep.nodeId : state.selectedNodeId,
        selectedStepId: lastStep ? lastStep.id : state.selectedStepId,
      };
    }
    case 'MANUAL_STEP': {
      const nextSim = stepSim(state.sim);
      const lastStep = nextSim.steps[nextSim.stepIndex - 1];
      return {
        ...state,
        sim: nextSim,
        isPlaying: false,
        selectedNodeId: lastStep ? lastStep.nodeId : state.selectedNodeId,
        selectedStepId: lastStep ? lastStep.id : state.selectedStepId,
      };
    }
    case 'STEP_BACK': {
      if (state.sim.stepIndex <= 0) return state;
      const prevSim = replaySimToIndex(state.sim, state.sim.stepIndex - 1);
      const lastStep = prevSim.steps[prevSim.stepIndex - 1];
      return {
        ...state,
        sim: prevSim,
        isPlaying: false,
        selectedNodeId: lastStep ? lastStep.nodeId : state.selectedNodeId,
        selectedStepId: lastStep ? lastStep.id : null,
      };
    }
    case 'TOGGLE_PLAY': {
      if (state.sim.completed) {
        return {
          ...state,
          sim: resetSim(state.sim.presetId),
          isPlaying: true,
          selectedStepId: null,
        };
      }
      return { ...state, isPlaying: !state.isPlaying };
    }
    case 'RUN_ALL': {
      let cursor = state.sim;
      while (!cursor.completed) {
        cursor = stepSim(cursor);
      }
      const lastStep = cursor.steps[cursor.stepIndex - 1];
      return {
        ...state,
        sim: cursor,
        isPlaying: false,
        selectedNodeId: lastStep ? lastStep.nodeId : state.selectedNodeId,
        selectedStepId: lastStep ? lastStep.id : state.selectedStepId,
      };
    }
    case 'RESET': {
      return {
        ...state,
        sim: resetSim(state.sim.presetId),
        isPlaying: false,
        selectedStepId: null,
      };
    }
    case 'SET_SPEED': {
      return { ...state, speed: action.speed };
    }
    case 'INJECT_FAULT': {
      const injected = injectFault(state.sim, action.faultId);
      const stepped = stepSim(injected);
      const lastStep = stepped.steps[stepped.stepIndex - 1];
      return {
        ...state,
        sim: stepped,
        selectedNodeId: lastStep ? lastStep.nodeId : state.selectedNodeId,
        selectedStepId: lastStep ? lastStep.id : state.selectedStepId,
      };
    }
    case 'SELECT_NODE': {
      return { ...state, selectedNodeId: action.nodeId, selectedStepId: null };
    }
    case 'SELECT_STEP': {
      return {
        ...state,
        selectedNodeId: action.step.nodeId,
        selectedStepId: action.step.id,
      };
    }
    case 'SET_LOG_FILTER': {
      return { ...state, logFilter: action.filter };
    }
    case 'SET_PARADIGM': {
      return { ...state, paradigmId: action.paradigmId };
    }
    case 'SET_MODEL_PROFILE': {
      return { ...state, modelProfileId: action.modelProfileId };
    }
    case 'SET_TURN_EAGERNESS': {
      return { ...state, turnEagerness: action.turnEagerness };
    }
  }
}

export function VoiceLabApp() {
  const [state, dispatch] = useReducer(voiceLabReducer, undefined, createInitialUiState);
  const { sim, isPlaying, speed, selectedNodeId, selectedStepId, logFilter, paradigmId, modelProfileId, turnEagerness } = state;

  const currentPreset = useMemo(() => getPresetById(sim.presetId), [sim.presetId]);
  const activeParadigm = useMemo(
    () => VOICE_ARCH_PARADIGMS.find((p) => p.id === paradigmId) ?? VOICE_ARCH_PARADIGMS[0]!,
    [paradigmId],
  );
  const activeModel = useMemo(
    () => VOICE_MODEL_PROFILES.find((m) => m.id === modelProfileId) ?? VOICE_MODEL_PROFILES[0]!,
    [modelProfileId],
  );

  // Dynamic 2026 architecture & Smart Turn v3 / Preemptive Generation projection
  const projectedMetrics = useMemo(() => {
    const turnOffsetMs = turnEagerness === 'preemptive' ? -95 : turnEagerness === 'conservative' ? 140 : 0;
    const isDefaultConfig = paradigmId === 'hybrid-dual' && modelProfileId === 'mina-local' && turnEagerness === 'balanced';
    if (isDefaultConfig) return sim.metrics;
    const baseTtfa = sim.metrics.ttfaMs ?? activeModel.baseTtfaMs;
    const scaledTtfa = Math.max(120, Math.round((activeModel.baseTtfaMs * activeParadigm.ttfaMultiplier) + turnOffsetMs));
    return {
      ...sim.metrics,
      ttfaMs: sim.metrics.ttfaMs !== null ? scaledTtfa : baseTtfa ? scaledTtfa : null,
      bargeInRecoveryMs: sim.metrics.bargeInRecoveryMs !== null ? activeParadigm.bargeInMs : null,
    };
  }, [sim.metrics, paradigmId, modelProfileId, turnEagerness, activeModel, activeParadigm]);

  const selectedNode = useMemo(
    () => LAB_NODES.find((node) => node.id === selectedNodeId) ?? LAB_NODES[0]!,
    [selectedNodeId],
  );
  const executedSteps = useMemo(() => getExecutedSteps(sim), [sim]);
  const latestExecutedStep = executedSteps[executedSteps.length - 1] ?? null;
  const selectedStep = useMemo(
    () => (selectedStepId ? sim.steps.find((s) => s.id === selectedStepId) ?? null : null),
    [sim.steps, selectedStepId],
  );
  const displayTickerStep = selectedStep ?? latestExecutedStep;
  const hasQueuedAtomicFollowup = useMemo(() => {
    const prev = sim.steps[sim.stepIndex - 1];
    const next = sim.steps[sim.stepIndex];
    return Boolean(prev?.atomicGroupId && next?.atomicGroupId && prev.atomicGroupId === next.atomicGroupId);
  }, [sim.steps, sim.stepIndex]);

  const filteredLogs = useMemo(() => {
    const list = logFilter === 'all' ? executedSteps : executedSteps.filter((step) => step.nodeId === logFilter);
    return [...list].reverse();
  }, [executedSteps, logFilter]);

  // URL ?preset= deep-link hydration
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const presetParam = new URLSearchParams(window.location.search).get('preset') as SimPresetId | null;
    if (presetParam && SIM_PRESETS.some((p) => p.id === presetParam)) {
      dispatch({ type: 'SELECT_PRESET', presetId: presetParam });
    }
  }, []);

  // Keyboard shortcuts: Space (Play/Pause), ArrowRight (Step), ArrowLeft (Step Back), R (Reset)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON', 'A'].includes(target.tagName)) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.code === 'Space') {
        event.preventDefault();
        dispatch({ type: 'TOGGLE_PLAY' });
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        dispatch({ type: 'MANUAL_STEP' });
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        dispatch({ type: 'STEP_BACK' });
      } else if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        dispatch({ type: 'RESET' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!isPlaying || sim.completed) return;
    const option = SPEED_OPTIONS.find((item) => item.value === speed) ?? SPEED_OPTIONS[1];
    const timer = window.setTimeout(() => {
      dispatch({ type: 'TICK_STEP' });
    }, option.intervalMs);

    return () => window.clearTimeout(timer);
  }, [isPlaying, sim.completed, sim.stepIndex, speed]);

  return (
    <div className="vl-app">
      <header className="vl-hero v-hero">
        <p className="v-story-tag">Mina 架构互动手记</p>
        <h1>Voice Agent 架构推演实验室</h1>
        <p className="vl-hero__lead v-hero__lead">
          开会时你突然插嘴打断 AI，它怎么在 50 毫秒内闭嘴、后台任务还不乱套？别光看文字了，挑一个场景，直接点下面看数据流怎么跑。
        </p>
        <div className="vl-hero__links">
          <Link className="vl-inline-link" href="/voice-benchmark">
            去看 Voice AI 评测站
            <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
          <span className="vl-dot-sep" aria-hidden="true">·</span>
          <Link className="vl-inline-link" href="/posts/mina-agent-architecture">
            阅读 Mina 架构原文
            <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
        </div>
      </header>

      {/* Calm story chapter pills — NO bulky admin control box */}
      <nav className="vl-preset-strip" aria-label="预设推演剧本">
        <div className="vl-preset-grid" role="group" aria-label="选择体验场景">
          {SIM_PRESETS.map((preset) => {
            const active = sim.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                title={preset.summary}
                className={`vl-preset-card${active ? ' is-active' : ''}`}
                onClick={() => dispatch({ type: 'SELECT_PRESET', presetId: preset.id })}
              >
                <strong>{preset.title}</strong>
                <span className="vl-preset-card__badge">{preset.badge}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Open Exhibition Stage: Interactive Topology + Margin Story Note */}
      <section className="vl-stage-shell" aria-label="实时架构拓扑与节点原理解析">
        <div className="vl-stage-grid">
          <div className="vl-topology-card">
            <VoiceLabTopologySvg
              nodeStates={sim.nodeStates}
              activeEdgeIds={sim.activeEdgeIds}
              selectedNodeId={selectedNodeId}
              onSelectNode={(nodeId) => dispatch({ type: 'SELECT_NODE', nodeId })}
            />

            <VoiceLabControlDeck
              isPlaying={isPlaying}
              completed={sim.completed}
              canStepBack={sim.stepIndex > 0}
              stepIndex={sim.stepIndex}
              totalSteps={sim.steps.length}
              faultCount={sim.faultCount}
              speed={speed}
              currentPreset={currentPreset}
              latestExecutedStep={displayTickerStep}
              isInspectingStep={Boolean(selectedStep && selectedStep.id !== latestExecutedStep?.id)}
              hasQueuedAtomicFollowup={hasQueuedAtomicFollowup}
              onTogglePlay={() => dispatch({ type: 'TOGGLE_PLAY' })}
              onStepBack={() => dispatch({ type: 'STEP_BACK' })}
              onStep={() => dispatch({ type: 'MANUAL_STEP' })}
              onRunAll={() => dispatch({ type: 'RUN_ALL' })}
              onReset={() => dispatch({ type: 'RESET' })}
              onChangeSpeed={(nextSpeed) => dispatch({ type: 'SET_SPEED', speed: nextSpeed })}
              onInjectFault={(faultId) => dispatch({ type: 'INJECT_FAULT', faultId })}
            />
          </div>

          <VoiceLabInspector
            selectedNode={selectedNode}
            runtimeState={sim.nodeStates[selectedNode.id]}
            payload={selectedStep?.payload ?? sim.nodeLastPayload[selectedNode.id]}
            selectedStep={selectedStep}
          />
        </div>
      </section>

      <VoiceLabMetrics metrics={projectedMetrics} />

      <details className="vl-paradigm-details">
        <summary className="vl-paradigm-summary">
          <span>想换一种架构范式或基准模型对比延迟？</span>
          <small>
            当前：{activeParadigm.label.split(' (')[0]} · {activeModel.label}
          </small>
        </summary>
        <section className="vl-paradigm-bar" aria-label="架构范式与基准模型推演配置">
          <div className="vl-paradigm-row">
            <div className="vl-paradigm-group">
              <span className="vl-paradigm-label">架构范式</span>
              <div className="vl-paradigm-pills" role="group" aria-label="切换语音 Agent 架构范式">
                {VOICE_ARCH_PARADIGMS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={paradigmId === p.id}
                    className={paradigmId === p.id ? 'is-active' : undefined}
                    onClick={() => dispatch({ type: 'SET_PARADIGM', paradigmId: p.id })}
                  >
                    {p.label.split(' (')[0]}
                    <small>{p.badge}</small>
                  </button>
                ))}
              </div>
            </div>
            <div className="vl-paradigm-controls">
              <label className="vl-paradigm-select">
                <span>基准模型延迟</span>
                <select
                  value={modelProfileId}
                  onChange={(e) => dispatch({ type: 'SET_MODEL_PROFILE', modelProfileId: e.target.value })}
                >
                  {VOICE_MODEL_PROFILES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="vl-eagerness-group" role="group" aria-label="轮次检测与抢跑生成策略">
                <span>轮次判断：</span>
                {([
                  ['conservative', '稳健停顿'],
                  ['balanced', '语义均衡'],
                  ['preemptive', '抢跑生成 (-95ms)'],
                ] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={turnEagerness === id}
                    className={turnEagerness === id ? 'is-active' : undefined}
                    onClick={() => dispatch({ type: 'SET_TURN_EAGERNESS', turnEagerness: id })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <p className="vl-paradigm-note">
            <b>{activeParadigm.label}</b>：{activeParadigm.summary} · {activeParadigm.tradeoff}（{activeModel.note}）
          </p>
        </section>
      </details>

      <VoiceLabWaterfall
        steps={sim.steps}
        executedCount={sim.stepIndex}
        currentMs={sim.currentMs}
        selectedStepId={selectedStepId}
        onSelectStep={(step) => dispatch({ type: 'SELECT_STEP', step })}
      />

      <VoiceLabAuditLog
        filteredLogs={filteredLogs}
        logFilter={logFilter}
        selectedStepId={selectedStepId}
        onChangeFilter={(filter) => dispatch({ type: 'SET_LOG_FILTER', filter })}
        onSelectStep={(step) => dispatch({ type: 'SELECT_STEP', step })}
      />

      <section className="vl-reading-section" aria-labelledby="vl-reading-title">
        <div className="vl-section-head v-section-head">
          <div>
            <p className="v-story-tag">延伸阅读</p>
            <h2 id="vl-reading-title">沙箱背后的 4 篇深度实践文章</h2>
          </div>
        </div>
        <div className="vl-reading-grid">
          {FURTHER_READING.map((article) => (
            <Link key={article.slug} href={`/posts/${article.slug}`} className="vl-reading-card">
              <span className="vl-reading-card__kicker">{article.kicker}</span>
              <h3>{article.title}</h3>
              <p>{article.summary}</p>
              <span className="vl-reading-card__cta">
                阅读全文 <ArrowUpRight size={14} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
