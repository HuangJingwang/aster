'use client';

import { Fragment } from 'react';
import { ArrowDown, ArrowUp, Check, Download, ExternalLink, Search, Sparkles } from 'lucide-react';

import {
  formatMetricValue,
  formatSignedDelta,
  type BenchmarkSortKey,
  type EditionDiffSummary,
  type VoiceBenchmarkEdition,
  type VoiceBenchmarkEntry,
  type VoiceModelTrack,
} from '@/lib/voice-benchmark';

import { EVIDENCE_LABELS, TRACK_LABELS } from './voice-benchmark-labels';

interface VoiceBenchmarkTableProps {
  currentEdition: VoiceBenchmarkEdition;
  filteredEntries: VoiceBenchmarkEntry[];
  track: 'all' | VoiceModelTrack;
  trackCounts: Record<'all' | VoiceModelTrack, number>;
  query: string;
  openSourceOnly: boolean;
  toolCallingOnly: boolean;
  chineseOptimizedOnly: boolean;
  thirdPartyOnly: boolean;
  sortKey: BenchmarkSortKey;
  compareIds: string[];
  expandedRowId: string | null;
  latencyCostParetoIds: Set<string>;
  editionDiff: EditionDiffSummary;
  compareSlot: React.ReactNode;
  onSelectTrack: (track: 'all' | VoiceModelTrack) => void;
  onChangeQuery: (query: string) => void;
  onToggleOpenSource: () => void;
  onToggleToolCalling: () => void;
  onToggleChinese: () => void;
  onToggleThirdParty: () => void;
  onChangeSortKey: (sortKey: BenchmarkSortKey) => void;
  onToggleCompare: (id: string) => void;
  onToggleExpandRow: (id: string) => void;
  onResetFilters: () => void;
}

export function VoiceBenchmarkTable({
  currentEdition,
  filteredEntries,
  track,
  trackCounts,
  query,
  openSourceOnly,
  toolCallingOnly,
  chineseOptimizedOnly,
  thirdPartyOnly,
  sortKey,
  compareIds,
  expandedRowId,
  latencyCostParetoIds,
  editionDiff,
  compareSlot,
  onSelectTrack,
  onChangeQuery,
  onToggleOpenSource,
  onToggleToolCalling,
  onToggleChinese,
  onToggleThirdParty,
  onChangeSortKey,
  onToggleCompare,
  onToggleExpandRow,
  onResetFilters,
}: VoiceBenchmarkTableProps) {
  const handleExportCsv = () => {
    const headers = ['model', 'provider', 'track', 'deployment', 'compositeIndex', 'reasoningBba', 'agenticTask', 'ttfaSec', 'interruptStopSec', 'costUsdPerHour', 'arenaElo'];
    const escCsv = (val: unknown) => {
      const s = val === null || val === undefined ? '' : String(val);
      return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
    };
    const lines = [
      headers.join(','),
      ...filteredEntries.map((e) =>
        [
          e.name,
          e.provider,
          e.track,
          e.deployment,
          e.metrics.compositeIndex,
          e.metrics.reasoningBba,
          e.metrics.agenticTask,
          e.metrics.ttfaSec,
          e.metrics.interruptStopSec,
          e.metrics.costUsdPerHour,
          e.metrics.arenaElo,
        ]
          .map(escCsv)
          .join(','),
      ),
    ];
    const blob = new Blob([lines.join('\n') + '\n'], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voice-benchmark-${currentEdition.editionId}-filtered.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const renderSortHeader = (key: BenchmarkSortKey, label: string, lowerBetter = false) => {
    const active = sortKey === key;
    return (
      <th className="vb-num" aria-sort={active ? (lowerBetter ? 'ascending' : 'descending') : 'none'}>
        <button
          type="button"
          className={`vb-sort-th${active ? ' is-active' : ''}`}
          onClick={() => onChangeSortKey(key)}
        >
          <span>{label}</span>
          {active ? (lowerBetter ? <ArrowUp size={12} aria-hidden="true" /> : <ArrowDown size={12} aria-hidden="true" />) : null}
        </button>
      </th>
    );
  };

  return (
    <section className="vb-board-section" aria-labelledby="vb-board-title">
      <div className="vb-section-head v-section-head">
        <div>
          <p className="vb-kicker v-kicker">结构化全量榜单 · {currentEdition.editionId}</p>
          <h2 id="vb-board-title">
            模型实测明细
            <span className="vb-count-pill">
              {filteredEntries.length} / {currentEdition.entries.length}
            </span>
          </h2>
        </div>
        <div className="vb-track-tabs" role="group" aria-label="赛道切换">
          {(['all', 'realtime', 'asr', 'tts'] as const).map((t) => {
            const count = trackCounts[t];
            const isEmpty = t !== 'all' && count === 0;
            const active = track === t;
            const handleExportCsv = () => {
    const headers = ['model', 'provider', 'track', 'deployment', 'compositeIndex', 'reasoningBba', 'agenticTask', 'ttfaSec', 'interruptStopSec', 'costUsdPerHour', 'arenaElo'];
    const escCsv = (val: unknown) => {
      const s = val === null || val === undefined ? '' : String(val);
      return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
    };
    const lines = [
      headers.join(','),
      ...filteredEntries.map((e) =>
        [
          e.name,
          e.provider,
          e.track,
          e.deployment,
          e.metrics.compositeIndex,
          e.metrics.reasoningBba,
          e.metrics.agenticTask,
          e.metrics.ttfaSec,
          e.metrics.interruptStopSec,
          e.metrics.costUsdPerHour,
          e.metrics.arenaElo,
        ]
          .map(escCsv)
          .join(','),
      ),
    ];
    const blob = new Blob([lines.join('\n') + '\n'], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voice-benchmark-${currentEdition.editionId}-filtered.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const renderSortHeader = (key: BenchmarkSortKey, label: string, lowerBetter = false) => {
    const active = sortKey === key;
    return (
      <th className="vb-num" aria-sort={active ? (lowerBetter ? 'ascending' : 'descending') : 'none'}>
        <button
          type="button"
          className={`vb-sort-th${active ? ' is-active' : ''}`}
          onClick={() => onChangeSortKey(key)}
        >
          <span>{label}</span>
          {active ? (lowerBetter ? <ArrowUp size={12} aria-hidden="true" /> : <ArrowDown size={12} aria-hidden="true" />) : null}
        </button>
      </th>
    );
  };

  return (
              <button
                key={t}
                type="button"
                aria-pressed={active}
                disabled={isEmpty}
                title={isEmpty ? `本期（${currentEdition.editionId}）暂无 ${TRACK_LABELS[t]} 收录条目` : undefined}
                className={`${active ? 'is-active' : ''}${isEmpty ? ' is-empty' : ''}`.trim() || undefined}
                onClick={() => onSelectTrack(t)}
              >
                {TRACK_LABELS[t]}
                <span>{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="vb-filter-bar">
        <label className="vb-search-box">
          <Search size={15} aria-hidden="true" />
          <span className="sr-only">搜索模型、厂商或开源协议</span>
          <input
            type="search"
            value={query}
            onChange={(e) => onChangeQuery(e.target.value)}
            placeholder="搜索模型名、厂商、MIT / Apache、中文或亮点…"
          />
        </label>

        <div className="vb-filter-toggles" role="group" aria-label="快捷筛选">
          <button
            type="button"
            aria-pressed={openSourceOnly}
            className={openSourceOnly ? 'is-active' : undefined}
            onClick={onToggleOpenSource}
          >
            仅开源权重
          </button>
          <button
            type="button"
            aria-pressed={toolCallingOnly}
            className={toolCallingOnly ? 'is-active' : undefined}
            onClick={onToggleToolCalling}
          >
            支持工具调用
          </button>
          <button
            type="button"
            aria-pressed={chineseOptimizedOnly}
            className={chineseOptimizedOnly ? 'is-active' : undefined}
            onClick={onToggleChinese}
          >
            中文生态
          </button>
          <button
            type="button"
            aria-pressed={thirdPartyOnly}
            className={thirdPartyOnly ? 'is-active' : undefined}
            onClick={onToggleThirdParty}
          >
            仅第三方主榜
          </button>
        </div>

        <label className="vb-sort-select">
          <span>排序</span>
          <select value={sortKey} onChange={(e) => onChangeSortKey(e.target.value as BenchmarkSortKey)}>
            <option value="compositeIndex">AA 综合指数（高→低）</option>
            <option value="ttfaSec">首音 TTFA（快→慢）</option>
            <option value="costUsdPerHour">测试成本（低→高）</option>
            <option value="agenticTask">τ-Voice 任务完成（高→低）</option>
            <option value="reasoningBba">BBA 语音推理（高→低）</option>
            <option value="arenaElo">Arena 偏好 Elo（高→低）</option>
            <option value="scenarioScore">场景适配分（高→低）</option>
          </select>
        </label>
        <button type="button" className="vb-export-btn" onClick={handleExportCsv} title="导出当前筛选结果为 CSV">
          <Download size={13} aria-hidden="true" />
          导出 CSV
        </button>
      </div>

      {compareSlot}

      {filteredEntries.length === 0 ? (
        <div className="vb-empty-panel">
          <p>当前期数（{currentEdition.editionId}）与筛选组合下暂无匹配条目。</p>
          {track !== 'all' ? (
            <p>提示：部分期数未单列独立 ASR 或 TTS 条目，可切换至「全部赛道」或历史期数查看完整收录。</p>
          ) : null}
          <button type="button" className="vb-ghost-btn" onClick={onResetFilters}>
            重置全部筛选
          </button>
        </div>
      ) : (
        <div className="vb-table-wrap">
          <table className="vb-table">
            <thead>
              <tr>
                <th className="vb-col-check">对比</th>
                <th>模型 / 配置</th>
                {renderSortHeader('compositeIndex', '综合指数')}
                {renderSortHeader('reasoningBba', 'BBA 推理')}
                {renderSortHeader('agenticTask', '任务完成')}
                {renderSortHeader('ttfaSec', '首音 TTFA', true)}
                {renderSortHeader('costUsdPerHour', '测试成本', true)}
                {renderSortHeader('arenaElo', 'Arena Elo')}
                <th className="vb-col-action">详情</th>
              </tr>
            </thead>
            <tbody>
              {filteredEntries.map((entry) => {
                const isCompared = compareIds.includes(entry.id);
                const isPareto = latencyCostParetoIds.has(entry.id);
                const diff = editionDiff.byId.get(entry.id);
                const isExpanded = expandedRowId === entry.id;
                const ttfaDelta = formatSignedDelta(diff?.ttfaDeltaSec ?? null, 's', true);
                const costDelta = formatSignedDelta(diff?.costDeltaUsd ?? null, '$/h', true);
                const eloDelta = formatSignedDelta(diff?.eloDelta ?? null, '', false);

                const handleExportCsv = () => {
    const headers = ['model', 'provider', 'track', 'deployment', 'compositeIndex', 'reasoningBba', 'agenticTask', 'ttfaSec', 'interruptStopSec', 'costUsdPerHour', 'arenaElo'];
    const escCsv = (val: unknown) => {
      const s = val === null || val === undefined ? '' : String(val);
      return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
    };
    const lines = [
      headers.join(','),
      ...filteredEntries.map((e) =>
        [
          e.name,
          e.provider,
          e.track,
          e.deployment,
          e.metrics.compositeIndex,
          e.metrics.reasoningBba,
          e.metrics.agenticTask,
          e.metrics.ttfaSec,
          e.metrics.interruptStopSec,
          e.metrics.costUsdPerHour,
          e.metrics.arenaElo,
        ]
          .map(escCsv)
          .join(','),
      ),
    ];
    const blob = new Blob([lines.join('\n') + '\n'], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voice-benchmark-${currentEdition.editionId}-filtered.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const renderSortHeader = (key: BenchmarkSortKey, label: string, lowerBetter = false) => {
    const active = sortKey === key;
    return (
      <th className="vb-num" aria-sort={active ? (lowerBetter ? 'ascending' : 'descending') : 'none'}>
        <button
          type="button"
          className={`vb-sort-th${active ? ' is-active' : ''}`}
          onClick={() => onChangeSortKey(key)}
        >
          <span>{label}</span>
          {active ? (lowerBetter ? <ArrowUp size={12} aria-hidden="true" /> : <ArrowDown size={12} aria-hidden="true" />) : null}
        </button>
      </th>
    );
  };

  return (
                  <Fragment key={entry.id}>
                    <tr className={`vb-row${isCompared ? ' is-compared' : ''}${isExpanded ? ' is-expanded' : ''}`}>
                      <td className="vb-col-check" data-label="对比">
                        <button
                          type="button"
                          className={`vb-check-btn${isCompared ? ' is-checked' : ''}`}
                          aria-pressed={isCompared}
                          aria-label={`${isCompared ? '移出' : '加入'}对比：${entry.name}`}
                          onClick={() => onToggleCompare(entry.id)}
                        >
                          {isCompared ? <Check size={13} aria-hidden="true" /> : null}
                        </button>
                      </td>
                      <td className="vb-col-model">
                        <div className="vb-model-title">
                          <strong>{entry.name}</strong>
                          <span className="vb-model-provider">{entry.provider}</span>
                        </div>
                        <div className="vb-model-badges">
                          <span className="vb-badge">{TRACK_LABELS[entry.track]}</span>
                          {isPareto && (
                            <span className="vb-badge vb-badge--accent">
                              <Sparkles size={10} aria-hidden="true" /> Pareto 前沿
                            </span>
                          )}
                          {diff?.isNew && <span className="vb-badge vb-badge--signal">本期新增</span>}
                          {entry.openSource && (
                            <span className="vb-badge vb-badge--open">开源 · {entry.license ?? '权重'}</span>
                          )}
                          {entry.deployment === 'managed-agent' && <span className="vb-badge">级联托管</span>}
                          {entry.evidenceTier !== 'third-party-aa' && entry.evidenceTier !== 'arena-human' && (
                            <span className="vb-badge vb-badge--warn">{EVIDENCE_LABELS[entry.evidenceTier]}</span>
                          )}
                        </div>
                      </td>
                      <td className="vb-num" data-label="综合指数" data-empty={entry.metrics.compositeIndex === null ? 'true' : undefined}>
                        <div className="vb-num-val">
                          <span>{formatMetricValue(entry.metrics.compositeIndex, 'score')}</span>
                        </div>
                      </td>
                      <td className="vb-num" data-label="BBA 推理" data-empty={entry.metrics.reasoningBba === null ? 'true' : undefined}>
                        <div className="vb-num-val">
                          <span>{formatMetricValue(entry.metrics.reasoningBba, '%')}</span>
                        </div>
                      </td>
                      <td className="vb-num" data-label="任务完成" data-empty={entry.metrics.agenticTask === null ? 'true' : undefined}>
                        <div className="vb-num-val">
                          <span>{formatMetricValue(entry.metrics.agenticTask, '%')}</span>
                          {entry.metrics.tauVoice2 !== null && (
                            <small className="vb-sub-metric">v2: {entry.metrics.tauVoice2}%</small>
                          )}
                        </div>
                      </td>
                      <td className="vb-num" data-label="首音 TTFA" data-empty={entry.metrics.ttfaSec === null ? 'true' : undefined}>
                        <div className="vb-num-val">
                          <span>{formatMetricValue(entry.metrics.ttfaSec, 's')}</span>
                          {ttfaDelta && <small className={`vb-delta vb-delta--${ttfaDelta.tone}`}>{ttfaDelta.text}</small>}
                        </div>
                      </td>
                      <td className="vb-num" data-label="测试成本" data-empty={entry.metrics.costUsdPerHour === null ? 'true' : undefined}>
                        <div className="vb-num-val">
                          <span>{formatMetricValue(entry.metrics.costUsdPerHour, '$/h')}</span>
                          {costDelta && <small className={`vb-delta vb-delta--${costDelta.tone}`}>{costDelta.text}</small>}
                        </div>
                      </td>
                      <td className="vb-num" data-label="Arena Elo" data-empty={entry.metrics.arenaElo === null ? 'true' : undefined}>
                        <div className="vb-num-val">
                          <span>{formatMetricValue(entry.metrics.arenaElo, 'Elo')}</span>
                          {eloDelta && <small className={`vb-delta vb-delta--${eloDelta.tone}`}>{eloDelta.text}</small>}
                        </div>
                      </td>
                      <td className="vb-col-action">
                        <button
                          type="button"
                          className="vb-expand-btn"
                          aria-expanded={isExpanded}
                          aria-label={`${isExpanded ? '收起' : '展开'} ${entry.name} 详情`}
                          onClick={() => onToggleExpandRow(entry.id)}
                        >
                          {isExpanded ? '收起' : '详情'}
                        </button>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="vb-detail-row">
                        <td colSpan={9}>
                          <div className="vb-row-detail">
                            <div className="vb-row-detail__grid">
                              <div className="vb-row-detail__meta">
                                {entry.chineseNote && (
                                  <p>
                                    <b>中文覆盖：</b>
                                    {entry.chineseNote}
                                  </p>
                                )}
                                {entry.metrics.sessionPriceNote && (
                                  <p>
                                    <b>计费 / 部署补充：</b>
                                    {entry.metrics.sessionPriceNote}
                                  </p>
                                )}
                                {entry.metrics.werNote && (
                                  <p>
                                    <b>转写 / WER 说明：</b>
                                    {entry.metrics.werNote}
                                  </p>
                                )}
                                {entry.metrics.interruptStopSec !== null && (
                                  <p>
                                    <b>打断停声实测：</b>
                                    {entry.metrics.interruptStopSec}s
                                    {entry.metrics.sideTalkResponseRate !== null
                                      ? ` · 旁人误响应率 ${entry.metrics.sideTalkResponseRate}%`
                                      : ''}
                                  </p>
                                )}
                                {entry.metrics.arenaEloCi && (
                                  <p>
                                    <b>Arena 95% 置信区间：</b>
                                    {entry.metrics.arenaEloCi[0]}–{entry.metrics.arenaEloCi[1]}
                                    {entry.metrics.arenaSuccess !== null ? ` · 真人成功率 ${entry.metrics.arenaSuccess}%` : ''}
                                  </p>
                                )}
                              </div>
                              <div className="vb-row-detail__notes">
                                {entry.highlights.length > 0 && (
                                  <ul>
                                    {entry.highlights.map((h) => (
                                      <li key={h}>{h}</li>
                                    ))}
                                  </ul>
                                )}
                                {entry.notes && <p className="vb-row-detail__caveat">口径备注：{entry.notes}</p>}
                                <a
                                  href={entry.sourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="vb-source-link"
                                >
                                  来源：{entry.sourceLabel}（{entry.observedDate} 核验）
                                  <ExternalLink size={12} aria-hidden="true" />
                                </a>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
