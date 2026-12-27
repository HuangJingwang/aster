'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

import type { LabNodeSpec, NodeRuntimeState, SimEventStep } from '@/lib/voice-agent-sim';

const STATE_LABELS: Record<NodeRuntimeState, string> = {
  idle: '待命',
  active: '运行中',
  buffering: '缓冲保序',
  retrying: '幂等重试',
  interrupted: '打断拦截',
  recovered: '已恢复',
};

interface VoiceLabInspectorProps {
  selectedNode: LabNodeSpec;
  runtimeState: NodeRuntimeState;
  payload?: Record<string, string | number | boolean>;
  selectedStep?: SimEventStep | null;
}

export function VoiceLabInspector({ selectedNode, runtimeState, payload, selectedStep }: VoiceLabInspectorProps) {
  const effectiveState = selectedStep?.nodeStates?.[selectedNode.id] ?? runtimeState;
  return (
    <aside className="vl-inspector-card" aria-label="节点原理检视面板">
      <div className="vl-inspector-head">
        <span className="vl-kicker v-kicker">NODE INSPECTOR</span>
        <span className={`vl-state-pill vl-state-pill--${effectiveState}`}>{STATE_LABELS[effectiveState]}</span>
      </div>
      <h3>{selectedNode.title}</h3>
      <p className="vl-inspector-subtitle">{selectedNode.subtitle}</p>
      {selectedStep && (
        <div className="vl-inspector-step-box">
          <span className="vl-inspector-step-time">+{selectedStep.atMs} ms · 耗时 {selectedStep.durationMs} ms</span>
          <strong>{selectedStep.title}</strong>
          <p>{selectedStep.detail}</p>
        </div>
      )}
      <p className="vl-inspector-desc">{selectedNode.designSummary}</p>

      <div className="vl-inspector-block">
        <h4>核心工程机制</h4>
        <ul>
          {selectedNode.keyMechanisms.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {payload && (
        <div className="vl-inspector-block">
          <h4>{selectedStep ? '当前选中事件载荷' : '当前节点最新上下文载荷'}</h4>
          <div className="vl-payload-pills">
            {Object.entries(payload).map(([k, v]) => (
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
  );
}
