'use client';

import { ShieldCheck } from 'lucide-react';

import type { SimMetrics } from '@/lib/voice-agent-sim';

export function VoiceLabMetrics({ metrics }: { metrics: SimMetrics }) {
  return (
    <section className="vl-metrics-grid" aria-label="实时工程指标仪表盘">
      <article className="vl-metric-card">
        <span className="vl-metric-card__label">TTFA 首音延迟</span>
        <strong className="vl-metric-card__value">
          {metrics.ttfaMs !== null ? `${metrics.ttfaMs} ms` : '—'}
        </strong>
        <span className="vl-metric-card__sub">前台受理不等待后台落库</span>
      </article>

      <article className="vl-metric-card">
        <span className="vl-metric-card__label">打断恢复耗时</span>
        <strong className="vl-metric-card__value">
          {metrics.bargeInRecoveryMs !== null ? `${metrics.bargeInRecoveryMs} ms` : '—'}
        </strong>
        <span className="vl-metric-card__sub">
          {metrics.bargeInRecoveryMs !== null && metrics.bargeInRecoveryMs < 50
            ? '音频直连清队列（< 50ms 达标）'
            : '目标红线 < 50ms 清空待播队列'}
        </span>
      </article>

      <article className={`vl-metric-card vl-metric-card--guard${metrics.eventsProcessed === 0 ? ' is-idle' : ''}`}>
        <span className="vl-metric-card__label">
          <ShieldCheck size={14} aria-hidden="true" />
          工具重复写入（红线 = 0）
        </span>
        <strong className="vl-metric-card__value">{metrics.duplicateWrites}</strong>
        <span className="vl-metric-card__sub">
          {metrics.eventsProcessed === 0
            ? '等待执行步骤后实时核验'
            : `有效写入 ${metrics.logicalWrites} 次${metrics.activeOperationKey ? ` · 当前键 ${metrics.activeOperationKey}` : ''}`}
        </span>
      </article>

      <article className="vl-metric-card">
        <span className="vl-metric-card__label">L1 拦截省下 VLM 调用</span>
        <strong className="vl-metric-card__value">{metrics.vlmCallsSaved} 次</strong>
        <span className="vl-metric-card__sub">
          触发 L2 {metrics.vlmCallsTriggered} 次
          {metrics.vlmDedupRatePct !== null
            ? ` · 拦截率 ${metrics.vlmDedupRatePct}% · 省 $${metrics.estimatedSavedUsd.toFixed(4)}`
            : ' · 等待画面事件'}
        </span>
      </article>

      <article className="vl-metric-card">
        <span className="vl-metric-card__label">要求版本 / 续读游标</span>
        <strong className="vl-metric-card__value">
          v{metrics.requestVersion} · #{metrics.cursorSeq}
        </strong>
        <span className="vl-metric-card__sub">
          已处理 {metrics.eventsProcessed} 条事件
          {metrics.supersededCount > 0 ? ` · 拦截过期 ${metrics.supersededCount} 条` : ''}
        </span>
      </article>
    </section>
  );
}
