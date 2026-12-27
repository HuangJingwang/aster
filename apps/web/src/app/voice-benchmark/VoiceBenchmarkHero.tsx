'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Download,
  GitCompareArrows,
} from 'lucide-react';

import {
  COMPARABLE_METRIC_KEYS,
  formatMetricValue,
  formatSignedDelta,
  type EditionDiffSummary,
  type VoiceBenchmarkEdition,
  type VoiceBenchmarkEntry,
} from '@/lib/voice-benchmark';

import { COMPARABLE_METRIC_LABELS, TRACK_LABELS } from './voice-benchmark-labels';

interface VoiceBenchmarkHeroProps {
  editions: VoiceBenchmarkEdition[];
  currentEdition: VoiceBenchmarkEdition;
  previousEdition: VoiceBenchmarkEdition | null;
  editionDiff: EditionDiffSummary;
  kpiStats: {
    totalCount: number;
    addedCount: number;
    paretoCount: number;
    fastest: VoiceBenchmarkEntry | null;
    topIndex: VoiceBenchmarkEntry | null;
  };
  showDiffDetails: boolean;
  onSelectEdition: (editionId: string) => void;
  onToggleDiffDetails: () => void;
}

export function VoiceBenchmarkHero({
  editions,
  currentEdition,
  previousEdition,
  editionDiff,
  kpiStats,
  showDiffDetails,
  onSelectEdition,
  onToggleDiffDetails,
}: VoiceBenchmarkHeroProps) {
  const blockedDimensions = COMPARABLE_METRIC_KEYS.filter((key) => editionDiff.comparability[key] === false);

  return (
    <>
      <header className="vb-hero v-hero">
        <div className="vb-hero__top">
          <div className="vb-hero__copy">
            <p className="eyebrow">VOICE AI BENCHMARK · 双周活榜单</p>
            <h1>中文 Voice AI 评测基准站</h1>
            <p className="vb-hero__lead v-hero__lead">
              基于公开第三方评测（Artificial Analysis / Speech Agent Arena）与论文基准结构化对齐，缺失指标统一留空显示「—」，绝不编造跑分。
            </p>
          </div>
          <div className="vb-edition-links">
            <Link className="vb-secondary-link" href={`/posts/${currentEdition.articleSlug}`}>
              本期深度长文
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
            <Link className="vb-secondary-link" href="/voice-lab">
              Mina 沙箱
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
            <a className="vb-secondary-link" href={`${currentEdition.downloadsBasePath}/speech-to-speech.csv`} download>
              <Download size={14} aria-hidden="true" />
              原始 CSV
            </a>
          </div>
        </div>

        <div className="vb-edition-bar">
          <div className="vb-edition-pills" role="group" aria-label="选择评测期数">
            {editions.map((ed) => {
              const active = ed.editionId === currentEdition.editionId;
              return (
                <button
                  key={ed.editionId}
                  type="button"
                  aria-pressed={active}
                  className={active ? 'is-active' : undefined}
                  onClick={() => onSelectEdition(ed.editionId)}
                >
                  <span className="vb-edition-pills__date">{ed.editionId}</span>
                  <span className="vb-edition-pills__label">{ed.periodLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="vb-edition-tools">
            {previousEdition && (
              <button
                type="button"
                className={`vb-diff-toggle-btn${showDiffDetails ? ' is-open' : ''}`}
                aria-expanded={showDiffDetails}
                onClick={onToggleDiffDetails}
              >
                <GitCompareArrows size={14} aria-hidden="true" />
                对比上期 Diff（+{editionDiff.addedIds.size} / -{editionDiff.removedEntries.length} / {editionDiff.changedCount} 变动）
                {showDiffDetails ? <ChevronUp size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" />}
              </button>
            )}
          </div>
        </div>
      </header>

      <section className="vb-kpi-grid" aria-label="本期关键指标">
        <article className="vb-kpi-card">
          <span className="vb-kpi-card__label">本期收录配置</span>
          <div className="vb-kpi-card__row">
            <strong className="vb-kpi-card__value">{kpiStats.totalCount}</strong>
            <span className="vb-kpi-card__meta">
              {previousEdition ? `较上期 +${kpiStats.addedCount}` : '首期全量'}
            </span>
          </div>
        </article>
        <article className="vb-kpi-card">
          <span className="vb-kpi-card__label">延迟 × 成本最优选</span>
          <div className="vb-kpi-card__row">
            <strong className="vb-kpi-card__value">{kpiStats.paretoCount} 款</strong>
            <span className="vb-kpi-card__meta">Pareto 最优边界</span>
          </div>
        </article>
        <article className="vb-kpi-card">
          <span className="vb-kpi-card__label">AA 最快首音 TTFA</span>
          <div className="vb-kpi-card__row">
            <strong className="vb-kpi-card__value">
              {kpiStats.fastest ? formatMetricValue(kpiStats.fastest.metrics.ttfaSec, 's') : '—'}
            </strong>
            <span className="vb-kpi-card__meta">{kpiStats.fastest?.name ?? '暂无数据'}</span>
          </div>
        </article>
        <article className="vb-kpi-card">
          <span className="vb-kpi-card__label">AA 综合指数领跑</span>
          <div className="vb-kpi-card__row">
            <strong className="vb-kpi-card__value">
              {kpiStats.topIndex ? formatMetricValue(kpiStats.topIndex.metrics.compositeIndex, 'score') : '—'}
            </strong>
            <span className="vb-kpi-card__meta">{kpiStats.topIndex?.name ?? '暂无数据'}</span>
          </div>
        </article>
      </section>

      <section className="vb-notice-banner" aria-label="口径与双期差异说明">
        <details className="vb-notice-details">
          <summary className="vb-notice-summary">
            <AlertTriangle size={13} aria-hidden="true" className="vb-notice-icon" />
            <span>本期口径说明（{currentEdition.periodLabel}）</span>
            {blockedDimensions.length > 0 && (
              <span className="vb-notice-pill">
                屏蔽跨期：{blockedDimensions.map((key) => COMPARABLE_METRIC_LABELS[key]).join(' / ')}
              </span>
            )}
            <span className="vb-notice-expand">查看边界</span>
          </summary>
          <p className="vb-notice-body">{currentEdition.comparabilityNotice}</p>
        </details>
      </section>

      {showDiffDetails && previousEdition && (
        <section className="vb-diff-drawer" aria-label="双期变更详情">
          <div className="vb-diff-col">
            <h3>本期新增条目（{editionDiff.addedIds.size}）</h3>
            {editionDiff.addedIds.size === 0 ? (
              <p className="vb-muted-text">本期无新增条目。</p>
            ) : (
              <ul>
                {currentEdition.entries
                  .filter((e) => editionDiff.addedIds.has(e.id))
                  .map((e) => (
                    <li key={e.id}>
                      <strong>{e.name}</strong>
                      <span>
                        {e.provider} · {TRACK_LABELS[e.track]}
                      </span>
                      {e.highlights[0] && <p>{e.highlights[0]}</p>}
                    </li>
                  ))}
              </ul>
            )}
          </div>

          <div className="vb-diff-col">
            <h3>同模型可比数值变动（{editionDiff.metricChanges.length}）</h3>
            {editionDiff.metricChanges.length === 0 ? (
              <p className="vb-muted-text">在可比口径下，延续条目无显著数值变动。</p>
            ) : (
              <ul>
                {editionDiff.metricChanges.map((item) => {
                  const parts = Object.entries(item.deltas)
                    .map(([key, val]) => {
                      if (typeof val !== 'number') return null;
                      const unit = key === 'costUsdPerHour' ? '$/h' : key === 'ttfaSec' ? 's' : key === 'arenaElo' ? '' : '%';
                      const lowerIsBetter = key === 'costUsdPerHour' || key === 'ttfaSec';
                      const formatted = formatSignedDelta(val, unit, lowerIsBetter);
                      if (!formatted) return null;
                      return `${COMPARABLE_METRIC_LABELS[key as keyof typeof COMPARABLE_METRIC_LABELS] ?? key} ${formatted.text}`;
                    })
                    .filter((part): part is string => Boolean(part));
                  return (
                    <li key={item.id}>
                      <strong>{item.name}</strong>
                      <span>{item.provider}</span>
                      <p>{parts.join(' · ')}</p>
                    </li>
                  );
                })}
              </ul>
            )}

            <h3 className="vb-diff-subhead">
              较 {previousEdition.editionId} 移出或归档（{editionDiff.removedEntries.length}）
            </h3>
            {editionDiff.removedEntries.length === 0 ? (
              <p className="vb-muted-text">上期所有条目均保留在本期。</p>
            ) : (
              <ul>
                {editionDiff.removedEntries.map((e) => (
                  <li key={e.id}>
                    <strong>{e.name}</strong>
                    <span>{e.provider}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </>
  );
}
