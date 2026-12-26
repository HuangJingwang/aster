'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  StepForward,
  Zap,
} from 'lucide-react';

import {
  FAULT_INJECTORS,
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

import { VoiceLabTopologySvg } from './VoiceLabTopologySvg';
import { VoiceLabWaterfall } from './VoiceLabWaterfall';

const SPEED_OPTIONS = [
  { value: 0.5, label: '0.5×', intervalMs: 1400 },
  { value: 1, label: '1×', intervalMs: 850 },
  { value: 2, label: '2×', intervalMs: 420 },
] as const;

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

export function VoiceLabApp() {
  const [sim, setSim] = useState<SimState>(() => createSimState('normal-turn'));
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [selectedNodeId, setSelectedNodeId] = useState<LabNodeId>('foreground-loop');
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [logFilter, setLogFilter] = useState<'all' | LabNodeId>('all');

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
    if (!isPlaying) return;
    if (sim.completed) {
      setIsPlaying(false);
      return;
    }
    const option = SPEED_OPTIONS.find((item) => item.value === speed) ?? SPEED_OPTIONS[1];
    const timer = window.setTimeout(() => {
      setSim((prev) => {
        const next = stepSim(prev);
        const lastStep = next.steps[next.stepIndex - 1];
        if (lastStep) {
          setSelectedNodeId(lastStep.nodeId);
          setSelectedStepId(lastStep.id);
        }
        return next;
      });
    }, option.intervalMs);

    return () => window.clearTimeout(timer);
  }, [isPlaying, sim, speed]);

  const handleSelectPreset = (presetId: SimPresetId) => {
    setIsPlaying(false);
    const next = createSimState(presetId);
    setSim(next);
    setSelectedStepId(null);
    setLogFilter('all');
    if (next.steps[0]) {
      setSelectedNodeId(next.steps[0].nodeId);
    }
  };

  const handleStep = () => {
    setIsPlaying(false);
    setSim((prev) => {
      const next = stepSim(prev);
      const lastStep = next.steps[next.stepIndex - 1];
      if (lastStep) {
        setSelectedNodeId(lastStep.nodeId);
        setSelectedStepId(lastStep.id);
      }
      return next;
    });
  };

  const handleTogglePlay = () => {
    if (sim.completed) {
      const restarted = resetSim(sim.presetId);
      setSim(restarted);
      setSelectedStepId(null);
      setIsPlaying(true);
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const handleRunAll = () => {
    setIsPlaying(false);
    setSim((prev) => {
      let cursor = prev;
      while (!cursor.completed) {
        cursor = stepSim(cursor);
      }
      const last = cursor.steps[cursor.stepIndex - 1];
      if (last) {
        setSelectedNodeId(last.nodeId);
        setSelectedStepId(last.id);
      }
      return cursor;
    });
  };

  const handleReset = () => {
    setIsPlaying(false);
    setSim(resetSim(sim.presetId));
    setSelectedStepId(null);
  };

  const handleInjectFault = (faultId: FaultInjectionId) => {
    setSim((prev) => {
      const injected = injectFault(prev, faultId);
      // Immediately execute the first step of the injected fault for instant tactile feedback
      const stepped = stepSim(injected);
      const last = stepped.steps[stepped.stepIndex - 1];
      if (last) {
        setSelectedNodeId(last.nodeId);
        setSelectedStepId(last.id);
      }
      return stepped;
    });
  };

  const handleSelectWaterfallStep = (step: SimEventStep) => {
    setSelectedNodeId(step.nodeId);
    setSelectedStepId(step.id);
  };

  const selectedNodePayload = sim.nodeLastPayload[selectedNode.id];

  return (
    <div className="vl-app">
      {/* Magazine Hero */}
      <header className="vl-hero">
        <div>
          <p className="eyebrow">MINA / VOICE AGENT · 交互式状态机沙箱</p>
          <h1>Voice Agent 架构推演实验室</h1>
          <p className="vl-hero__lead">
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

      {/* 5 Built-in Presets */}
      <section className="vl-presets" aria-labelledby="vl-presets-title">
        <div className="vl-section-head">
          <div>
            <p className="vl-kicker">5 大经典工程剧本 · DETERMINISTIC PRESETS</p>
            <h2 id="vl-presets-title">选择场景一键推演</h2>
          </div>
          <span className="vl-progress-text">
            进度：<b>{sim.stepIndex}</b> / {sim.steps.length} 步
            {sim.faultCount > 0 ? ` · 已实时注入 ${sim.faultCount} 次故障` : ''}
          </span>
        </div>

        <div className="vl-preset-grid" role="tablist" aria-label="预设推演剧本">
          {SIM_PRESETS.map((preset) => {
            const active = sim.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`vl-preset-card${active ? ' is-active' : ''}`}
                onClick={() => handleSelectPreset(preset.id)}
              >
                <span className="vl-preset-card__badge">{preset.badge}</span>
                <strong>{preset.title}</strong>
                <p>{preset.summary}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Transport + Live Fault Injection Control Deck */}
      <section className="vl-control-deck" aria-label="仿真控制台与实时故障注入">
        <div className="vl-transport">
          <button type="button" className="vl-btn vl-btn--primary" onClick={handleTogglePlay}>
            {isPlaying ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
            {isPlaying ? '暂停播放' : sim.completed ? '重新播放' : '播放剧本'}
          </button>
          <button type="button" className="vl-btn" onClick={handleStep} disabled={sim.completed}>
            <StepForward size={15} aria-hidden="true" />
            单步推进
          </button>
          <button type="button" className="vl-btn" onClick={handleRunAll} disabled={sim.completed}>
            <FastForward size={15} aria-hidden="true" />
            直达终态
          </button>
          <button type="button" className="vl-btn" onClick={handleReset}>
            <RotateCcw size={15} aria-hidden="true" />
            重置
          </button>

          <div className="vl-speed-group" role="group" aria-label="播放倍速">
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={speed === opt.value}
                className={speed === opt.value ? 'is-active' : undefined}
                onClick={() => setSpeed(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="vl-fault-bar">
          <span className="vl-fault-bar__label">
            <Zap size={14} aria-hidden="true" />
            运行中实时注入故障：
          </span>
          <div className="vl-fault-buttons">
            {FAULT_INJECTORS.map((fault) => (
              <button
                key={fault.id}
                type="button"
                className="vl-fault-btn"
                title={fault.shortDesc}
                onClick={() => handleInjectFault(fault.id)}
              >
                {fault.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Narrative Ticker */}
        <div className={`vl-ticker vl-ticker--${latestExecutedStep?.severity ?? 'info'}`} aria-live="polite">
          <Activity size={16} aria-hidden="true" />
          <div>
            <strong>
              {latestExecutedStep
                ? `+${latestExecutedStep.atMs} ms · ${latestExecutedStep.title}`
                : `就绪：${currentPreset.title}`}
            </strong>
            <p>{latestExecutedStep ? latestExecutedStep.detail : currentPreset.learningGoal}</p>
          </div>
        </div>
      </section>

      {/* Real-time Engineering Metrics Dashboard */}
      <section className="vl-metrics-grid" aria-label="实时工程指标仪表盘">
        <article className="vl-metric-card">
          <span className="vl-metric-card__label">TTFA 首音延迟</span>
          <strong className="vl-metric-card__value">
            {sim.metrics.ttfaMs !== null ? `${sim.metrics.ttfaMs} ms` : '—'}
          </strong>
          <span className="vl-metric-card__sub">前台受理不等待后台落库</span>
        </article>

        <article className="vl-metric-card">
          <span className="vl-metric-card__label">打断恢复耗时</span>
          <strong className="vl-metric-card__value">
            {sim.metrics.bargeInRecoveryMs !== null ? `${sim.metrics.bargeInRecoveryMs} ms` : '—'}
          </strong>
          <span className="vl-metric-card__sub">
            {sim.metrics.bargeInRecoveryMs !== null && sim.metrics.bargeInRecoveryMs < 50
              ? '音频直连清队列（< 50ms 达标）'
              : '目标红线 < 50ms 清空待播队列'}
          </span>
        </article>

        <article className="vl-metric-card vl-metric-card--guard">
          <span className="vl-metric-card__label">
            <ShieldCheck size={14} aria-hidden="true" />
            工具重复写入（红线 = 0）
          </span>
          <strong className="vl-metric-card__value">{sim.metrics.duplicateWrites}</strong>
          <span className="vl-metric-card__sub">
            有效写入 {sim.metrics.logicalWrites} 次
            {sim.metrics.activeOperationKey ? ` · 当前键 ${sim.metrics.activeOperationKey}` : ''}
          </span>
        </article>

        <article className="vl-metric-card">
          <span className="vl-metric-card__label">L1 拦截省下 VLM 调用</span>
          <strong className="vl-metric-card__value">{sim.metrics.vlmCallsSaved} 次</strong>
          <span className="vl-metric-card__sub">
            触发 L2 {sim.metrics.vlmCallsTriggered} 次
            {sim.metrics.vlmDedupRatePct !== null
              ? ` · 拦截率 ${sim.metrics.vlmDedupRatePct}% · 省 $${sim.metrics.estimatedSavedUsd.toFixed(4)}`
              : ' · 等待画面事件'}
          </span>
        </article>

        <article className="vl-metric-card">
          <span className="vl-metric-card__label">要求版本 / 续读游标</span>
          <strong className="vl-metric-card__value">
            v{sim.metrics.requestVersion} · #{sim.metrics.cursorSeq}
          </strong>
          <span className="vl-metric-card__sub">已处理 {sim.metrics.eventsProcessed} 条状态转换事件</span>
        </article>
      </section>

      {/* Main Stage: Animated SVG Topology + Node Architecture Inspector */}
      <section className="vl-stage-grid" aria-label="实时架构拓扑与节点原理解析">
        <div className="vl-topology-card">
          <div className="vl-card-head">
            <div>
              <p className="vl-kicker">LIVE TOPOLOGY · 实时状态流转</p>
              <h2>六模块交互拓扑图</h2>
            </div>
            <span className="vl-muted-hint">点击任意节点查看设计原理</span>
          </div>
          <VoiceLabTopologySvg
            nodeStates={sim.nodeStates}
            activeEdgeIds={sim.activeEdgeIds}
            selectedNodeId={selectedNodeId}
            onSelectNode={setSelectedNodeId}
          />
        </div>

        <aside className="vl-inspector-card" aria-label="节点原理检视面板">
          <div className="vl-inspector-head">
            <span className="vl-kicker">NODE INSPECTOR</span>
            <span className={`vl-state-pill vl-state-pill--${sim.nodeStates[selectedNode.id]}`}>
              {sim.nodeStates[selectedNode.id]}
            </span>
          </div>
          <h3>{selectedNode.title}</h3>
          <p className="vl-inspector-subtitle">{selectedNode.subtitle}</p>
          <p className="vl-inspector-desc">{selectedNode.designSummary}</p>

          <div className="vl-inspector-block">
            <h4>核心工程机制</h4>
            <ul>
              {selectedNode.keyMechanisms.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          {selectedNodePayload && (
            <div className="vl-inspector-block">
              <h4>当前节点最新上下文载荷</h4>
              <div className="vl-payload-pills">
                {Object.entries(selectedNodePayload).map(([k, v]) => (
                  <span key={k}>
                    <b>{k}:</b> {String(v)}
                  </span>
                ))}
              </div>
            </div>
          )}

          <Link className="vl-inspector-article-link" href={`/posts/${selectedNode.articleSlug}`}>
            <span>深入阅读：{selectedNode.articleTitle}</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </aside>
      </section>

      {/* Millisecond Multi-Lane Waterfall Timeline */}
      <VoiceLabWaterfall
        steps={sim.steps}
        executedCount={sim.stepIndex}
        currentMs={sim.currentMs}
        selectedStepId={selectedStepId}
        onSelectStep={handleSelectWaterfallStep}
      />

      {/* Event Audit Stream */}
      <section className="vl-audit-card" aria-labelledby="vl-audit-title">
        <div className="vl-audit-head">
          <div>
            <p className="vl-kicker">EVENT AUDIT LOG · 状态转换审计流</p>
            <h2 id="vl-audit-title">实时事件追踪（{filteredLogs.length}）</h2>
          </div>
          <div className="vl-log-filters" role="group" aria-label="按模块过滤审计日志">
            <button
              type="button"
              aria-pressed={logFilter === 'all'}
              className={logFilter === 'all' ? 'is-active' : undefined}
              onClick={() => setLogFilter('all')}
            >
              全部模块
            </button>
            {LAB_NODES.map((node) => (
              <button
                key={node.id}
                type="button"
                aria-pressed={logFilter === node.id}
                className={logFilter === node.id ? 'is-active' : undefined}
                onClick={() => setLogFilter(node.id)}
              >
                {node.shortLabel}
              </button>
            ))}
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <p className="vl-audit-empty">
            尚未执行步骤。点击上方「播放剧本」「单步推进」或任意「实时故障注入」按钮开始观察状态机运转。
          </p>
        ) : (
          <ol className="vl-audit-list">
            {filteredLogs.map((step) => {
              const nodeMeta = LAB_NODES.find((n) => n.id === step.nodeId);
              return (
                <li
                  key={step.id}
                  className={`vl-audit-item vl-audit-item--${step.severity}${selectedStepId === step.id ? ' is-selected' : ''}`}
                  onClick={() => handleSelectWaterfallStep(step)}
                >
                  <div className="vl-audit-item__meta">
                    <time>+{step.atMs} ms</time>
                    <span className="vl-audit-node">{nodeMeta?.shortLabel ?? step.nodeId}</span>
                    {step.tags.map((tag) => (
                      <span key={tag} className="vl-audit-tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <strong>{step.title}</strong>
                  <p>{step.detail}</p>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* Further Reading */}
      <section className="vl-reading-section" aria-labelledby="vl-reading-title">
        <div className="vl-section-head">
          <div>
            <p className="vl-kicker">FURTHER READING · 架构原理延伸阅读</p>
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
