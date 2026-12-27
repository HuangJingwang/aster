'use client';

import { LAB_NODES, type LabNodeId, type SimEventStep } from '@/lib/voice-agent-sim';

interface VoiceLabAuditLogProps {
  filteredLogs: SimEventStep[];
  logFilter: 'all' | LabNodeId;
  selectedStepId: string | null;
  onChangeFilter: (filter: 'all' | LabNodeId) => void;
  onSelectStep: (step: SimEventStep) => void;
}

export function VoiceLabAuditLog({
  filteredLogs,
  logFilter,
  selectedStepId,
  onChangeFilter,
  onSelectStep,
}: VoiceLabAuditLogProps) {
  return (
    <section className="vl-audit-card" aria-labelledby="vl-audit-title">
      <div className="vl-audit-head">
        <div>
          <p className="vl-kicker v-kicker">EVENT AUDIT LOG · 状态转换审计流</p>
          <h2 id="vl-audit-title">实时事件追踪（{filteredLogs.length}）</h2>
        </div>
        <div className="vl-log-filters" role="group" aria-label="按模块过滤审计日志">
          <button
            type="button"
            aria-pressed={logFilter === 'all'}
            className={logFilter === 'all' ? 'is-active' : undefined}
            onClick={() => onChangeFilter('all')}
          >
            全部模块
          </button>
          {LAB_NODES.map((node) => (
            <button
              key={node.id}
              type="button"
              aria-pressed={logFilter === node.id}
              className={logFilter === node.id ? 'is-active' : undefined}
              onClick={() => onChangeFilter(node.id)}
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
            const isSelected = selectedStepId === step.id;
            return (
              <li key={step.id}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  className={`vl-audit-item vl-audit-item--${step.severity}${isSelected ? ' is-selected' : ''}`}
                  onClick={() => onSelectStep(step)}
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
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
