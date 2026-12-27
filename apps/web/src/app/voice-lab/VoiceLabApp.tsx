'use client';

import Link from 'next/link';
import { useEffect, useMemo, useReducer } from 'react';
import { ArrowUpRight } from 'lucide-react';

import {
  LAB_NODES,
  SIM_PRESETS,
  createSimState,
  getExecutedSteps,
  getPresetById,
  injectFault,
  resetSim,
  stepSim,
  type FaultInjectionId,
  type LabNodeId,
  type SimEventStep,
  type SimPresetId,
  type SimState,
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
}

type VoiceLabAction =
  | { type: 'SELECT_PRESET'; presetId: SimPresetId }
  | { type: 'TICK_STEP' }
  | { type: 'MANUAL_STEP' }
  | { type: 'TOGGLE_PLAY' }
  | { type: 'RUN_ALL' }
  | { type: 'RESET' }
  | { type: 'SET_SPEED'; speed: number }
  | { type: 'INJECT_FAULT'; faultId: FaultInjectionId }
  | { type: 'SELECT_NODE'; nodeId: LabNodeId }
  | { type: 'SELECT_STEP'; step: SimEventStep }
  | { type: 'SET_LOG_FILTER'; filter: 'all' | LabNodeId };

function createInitialUiState(): VoiceLabUiState {
  return {
    sim: createSimState('normal-turn'),
    isPlaying: false,
    speed: 1,
    selectedNodeId: 'foreground-loop',
    selectedStepId: null,
    logFilter: 'all',
  };
}

function voiceLabReducer(state: VoiceLabUiState, action: VoiceLabAction): VoiceLabUiState {
  switch (action.type) {
    case 'SELECT_PRESET': {
      const nextSim = createSimState(action.presetId);
      return {
        ...state,
        sim: nextSim,
        isPlaying: false,
        selectedNodeId: nextSim.steps[0]?.nodeId ?? 'foreground-loop',
        selectedStepId: null,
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
      return { ...state, selectedNodeId: action.nodeId };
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
  }
}

export function VoiceLabApp() {
  const [state, dispatch] = useReducer(voiceLabReducer, undefined, createInitialUiState);
  const { sim, isPlaying, speed, selectedNodeId, selectedStepId, logFilter } = state;

  const currentPreset = useMemo(() => getPresetById(sim.presetId), [sim.presetId]);
  const selectedNode = useMemo(
    () => LAB_NODES.find((node) => node.id === selectedNodeId) ?? LAB_NODES[0]!,
    [selectedNodeId],
  );
  const executedSteps = useMemo(() => getExecutedSteps(sim), [sim]);
  const latestExecutedStep = executedSteps[executedSteps.length - 1] ?? null;

  const filteredLogs = useMemo(() => {
    const list = logFilter === 'all' ? executedSteps : executedSteps.filter((step) => step.nodeId === logFilter);
    return [...list].reverse();
  }, [executedSteps, logFilter]);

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
        <div>
          <p className="eyebrow">MINA / VOICE AGENT · 交互式状态机沙箱</p>
          <h1>Voice Agent 架构推演实验室</h1>
          <p className="vl-hero__lead v-hero__lead">
            把 Mina 会议助手的真实工程设计做成可步进、可注入故障的确定性状态机：直观看清前后台解耦、&lt;50ms 抢话停播、Write-Once 幂等重放与 L1/L2 共享屏幕去重漏斗。
          </p>
        </div>
        <div className="vl-hero__links">
          <Link className="vl-link-btn" href="/voice-benchmark">
            查看 Voice AI 评测活榜单
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
          <Link className="vl-link-btn vl-link-btn--ghost" href="/posts/mina-agent-architecture">
            阅读 Mina 架构原文
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <section className="vl-presets" aria-labelledby="vl-presets-title">
        <div className="vl-section-head v-section-head">
          <div>
            <p className="vl-kicker v-kicker">5 大经典工程剧本 · DETERMINISTIC PRESETS</p>
            <h2 id="vl-presets-title">选择场景一键推演</h2>
          </div>
          <span className="vl-progress-text">
            进度：<b>{sim.stepIndex}</b> / {sim.steps.length} 步
            {sim.faultCount > 0 ? ` · 已实时注入 ${sim.faultCount} 次故障` : ''}
          </span>
        </div>

        <div className="vl-preset-grid" role="group" aria-label="预设推演剧本">
          {SIM_PRESETS.map((preset) => {
            const active = sim.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                className={`vl-preset-card${active ? ' is-active' : ''}`}
                onClick={() => dispatch({ type: 'SELECT_PRESET', presetId: preset.id })}
              >
                <span className="vl-preset-card__badge">{preset.badge}</span>
                <strong>{preset.title}</strong>
                <p>{preset.summary}</p>
              </button>
            );
          })}
        </div>
      </section>

      <VoiceLabControlDeck
        isPlaying={isPlaying}
        completed={sim.completed}
        speed={speed}
        currentPreset={currentPreset}
        latestExecutedStep={latestExecutedStep}
        onTogglePlay={() => dispatch({ type: 'TOGGLE_PLAY' })}
        onStep={() => dispatch({ type: 'MANUAL_STEP' })}
        onRunAll={() => dispatch({ type: 'RUN_ALL' })}
        onReset={() => dispatch({ type: 'RESET' })}
        onChangeSpeed={(nextSpeed) => dispatch({ type: 'SET_SPEED', speed: nextSpeed })}
        onInjectFault={(faultId) => dispatch({ type: 'INJECT_FAULT', faultId })}
      />

      <VoiceLabMetrics metrics={sim.metrics} />

      <section className="vl-stage-grid" aria-label="实时架构拓扑与节点原理解析">
        <div className="vl-topology-card">
          <div className="vl-card-head">
            <div>
              <p className="vl-kicker v-kicker">LIVE TOPOLOGY · 实时状态流转</p>
              <h2>六模块交互拓扑图</h2>
            </div>
            <span className="vl-muted-hint">点击任意节点查看设计原理</span>
          </div>
          <VoiceLabTopologySvg
            nodeStates={sim.nodeStates}
            activeEdgeIds={sim.activeEdgeIds}
            selectedNodeId={selectedNodeId}
            onSelectNode={(nodeId) => dispatch({ type: 'SELECT_NODE', nodeId })}
          />
        </div>

        <VoiceLabInspector
          selectedNode={selectedNode}
          runtimeState={sim.nodeStates[selectedNode.id]}
          payload={sim.nodeLastPayload[selectedNode.id]}
        />
      </section>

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
            <p className="vl-kicker v-kicker">FURTHER READING · 架构原理延伸阅读</p>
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
