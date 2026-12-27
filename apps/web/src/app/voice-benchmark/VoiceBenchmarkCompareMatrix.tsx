'use client';

import { useMemo } from 'react';
import { X } from 'lucide-react';

import { formatMetricValue, type VoiceBenchmarkEntry } from '@/lib/voice-benchmark';

import { DEPLOYMENT_LABELS, TRACK_LABELS } from './voice-benchmark-labels';

interface VoiceBenchmarkCompareMatrixProps {
  comparedEntries: VoiceBenchmarkEntry[];
  compareExpanded: boolean;
  onToggleCompare: (id: string) => void;
  onToggleExpanded: () => void;
  onClearCompare: () => void;
}

export function VoiceBenchmarkCompareMatrix({
  comparedEntries,
  compareExpanded,
  onToggleCompare,
  onToggleExpanded,
  onClearCompare,
}: VoiceBenchmarkCompareMatrixProps) {
  const bestCompareValues = useMemo(() => {
    if (comparedEntries.length < 2) return null;
    const maxOf = (getter: (e: VoiceBenchmarkEntry) => number | null) => {
      const vals = comparedEntries.map(getter).filter((v): v is number => v !== null);
      return vals.length > 0 ? Math.max(...vals) : null;
    };
    const minOf = (getter: (e: VoiceBenchmarkEntry) => number | null) => {
      const vals = comparedEntries.map(getter).filter((v): v is number => v !== null);
      return vals.length > 0 ? Math.min(...vals) : null;
    };
    return {
      compositeIndex: maxOf((e) => e.metrics.compositeIndex),
      reasoningBba: maxOf((e) => e.metrics.reasoningBba),
      agenticTask: maxOf((e) => e.metrics.agenticTask),
      dynamics: maxOf((e) => e.metrics.dynamics),
      ttfaSec: minOf((e) => e.metrics.ttfaSec),
      costUsdPerHour: minOf((e) => e.metrics.costUsdPerHour),
      arenaElo: maxOf((e) => e.metrics.arenaElo),
      arenaSuccess: maxOf((e) => e.metrics.arenaSuccess),
    };
  }, [comparedEntries]);

  if (comparedEntries.length === 0) return null;

  return (
    <>
      <div className="vb-compare-bar" role="region" aria-label="已选模型对比栏">
        <div className="vb-compare-bar__left">
          <strong>已选对比（{comparedEntries.length}/4）：</strong>
          <div className="vb-compare-selected-pills">
            {comparedEntries.map((item) => (
              <button
                key={item.id}
                type="button"
                className="vb-selected-chip"
                onClick={() => onToggleCompare(item.id)}
                aria-label={`移出对比：${item.name}`}
              >
                {item.name}
                <X size={12} aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
        <div className="vb-compare-bar__actions">
          <button
            type="button"
            className="vb-primary-btn"
            disabled={comparedEntries.length < 2}
            onClick={onToggleExpanded}
          >
            {compareExpanded ? '收起对比矩阵' : `展开逐项对比 (${comparedEntries.length})`}
          </button>
          <button type="button" className="vb-ghost-btn" onClick={onClearCompare}>
            清空
          </button>
        </div>
      </div>

      {compareExpanded && comparedEntries.length >= 2 && bestCompareValues && (
        <div className="vb-compare-matrix-wrap" role="region" aria-label="多模型并排对比矩阵">
          <table className="vb-compare-matrix">
            <thead>
              <tr>
                <th>对比维度</th>
                {comparedEntries.map((entry) => (
                  <th key={entry.id}>
                    <span className="vb-cm-provider">{entry.provider}</span>
                    <strong>{entry.name}</strong>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>赛道 / 部署架构</th>
                {comparedEntries.map((e) => (
                  <td key={e.id}>
                    {TRACK_LABELS[e.track]} · {DEPLOYMENT_LABELS[e.deployment]}
                  </td>
                ))}
              </tr>
              <tr>
                <th>开源协议 / 工具调用</th>
                {comparedEntries.map((e) => (
                  <td key={e.id}>
                    {e.openSource ? e.license ?? '开放权重' : '闭源商业'} /{' '}
                    {e.toolCalling === true ? '支持工具' : e.toolCalling === false ? '未内置工具' : '未确认'}
                  </td>
                ))}
              </tr>
              <tr>
                <th>AA 综合指数（高优）</th>
                {comparedEntries.map((e) => (
                  <td
                    key={e.id}
                    className={
                      e.metrics.compositeIndex !== null && e.metrics.compositeIndex === bestCompareValues.compositeIndex
                        ? 'is-best'
                        : undefined
                    }
                  >
                    {formatMetricValue(e.metrics.compositeIndex, 'score')}
                  </td>
                ))}
              </tr>
              <tr>
                <th>BBA 语音推理（高优）</th>
                {comparedEntries.map((e) => (
                  <td
                    key={e.id}
                    className={
                      e.metrics.reasoningBba !== null && e.metrics.reasoningBba === bestCompareValues.reasoningBba
                        ? 'is-best'
                        : undefined
                    }
                  >
                    {formatMetricValue(e.metrics.reasoningBba, '%')}
                  </td>
                ))}
              </tr>
              <tr>
                <th>τ-Voice 任务完成（高优）</th>
                {comparedEntries.map((e) => (
                  <td
                    key={e.id}
                    className={
                      e.metrics.agenticTask !== null && e.metrics.agenticTask === bestCompareValues.agenticTask
                        ? 'is-best'
                        : undefined
                    }
                  >
                    {formatMetricValue(e.metrics.agenticTask, '%')}
                  </td>
                ))}
              </tr>
              <tr>
                <th>首音时间 TTFA（低优）</th>
                {comparedEntries.map((e) => (
                  <td
                    key={e.id}
                    className={
                      e.metrics.ttfaSec !== null && e.metrics.ttfaSec === bestCompareValues.ttfaSec
                        ? 'is-best'
                        : undefined
                    }
                  >
                    {formatMetricValue(e.metrics.ttfaSec, 's')}
                  </td>
                ))}
              </tr>
              <tr>
                <th>测试成本 ($/输入小时，低优)</th>
                {comparedEntries.map((e) => (
                  <td
                    key={e.id}
                    className={
                      e.metrics.costUsdPerHour !== null && e.metrics.costUsdPerHour === bestCompareValues.costUsdPerHour
                        ? 'is-best'
                        : undefined
                    }
                  >
                    {formatMetricValue(e.metrics.costUsdPerHour, '$/h')}
                  </td>
                ))}
              </tr>
              <tr>
                <th>Arena 偏好 Elo（高优）</th>
                {comparedEntries.map((e) => (
                  <td
                    key={e.id}
                    className={
                      e.metrics.arenaElo !== null && e.metrics.arenaElo === bestCompareValues.arenaElo
                        ? 'is-best'
                        : undefined
                    }
                  >
                    {formatMetricValue(e.metrics.arenaElo, 'Elo')}
                    {e.metrics.arenaEloCi ? <small> ({e.metrics.arenaEloCi[0]}–{e.metrics.arenaEloCi[1]})</small> : null}
                  </td>
                ))}
              </tr>
              <tr>
                <th>中文覆盖说明</th>
                {comparedEntries.map((e) => (
                  <td key={e.id} className="vb-cm-text">
                    {e.chineseNote ?? '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <th>计费 / 硬件补充</th>
                {comparedEntries.map((e) => (
                  <td key={e.id} className="vb-cm-text">
                    {e.metrics.sessionPriceNote ?? e.metrics.werNote ?? e.notes ?? '—'}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
