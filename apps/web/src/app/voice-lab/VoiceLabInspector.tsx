'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

import type { LabNodeSpec, NodeRuntimeState } from '@/lib/voice-agent-sim';

interface VoiceLabInspectorProps {
  selectedNode: LabNodeSpec;
  runtimeState: NodeRuntimeState;
  payload?: Record<string, string | number | boolean>;
}

export function VoiceLabInspector({ selectedNode, runtimeState, payload }: VoiceLabInspectorProps) {
  return (
    <aside className="vl-inspector-card" aria-label="节点原理检视面板">
      <div className="vl-inspector-head">
        <span className="vl-kicker v-kicker">NODE INSPECTOR</span>
        <span className={`vl-state-pill vl-state-pill--${runtimeState}`}>{runtimeState}</span>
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

      {payload && (
        <div className="vl-inspector-block">
          <h4>当前节点最新上下文载荷</h4>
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
