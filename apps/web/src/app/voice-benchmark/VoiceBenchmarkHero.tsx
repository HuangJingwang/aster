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
        <p className="v-story-tag">语音模型观察手记 · {currentEdition.periodLabel}</p>
        <h1>中文 Voice AI 评测基准站</h1>
        <p className="vb-hero__lead v-hero__lead">
          每隔两周顺手测一次市面上的语音模型，参数太多记不住，干脆画成一张能直接戳着看的图——越靠左下越快越省，没测到的指标统一留空「—」，绝不编造。
        </p>

        {/* Quiet inline typographic facts — NO corporate KPI cards */}
        <div className="vb-story-stats" aria-label="本期关键指标">
          <span className="vb-story-stat">
            收录 <b>{kpiStats.totalCount}</b> 款
            {previousEdition ? <small>（较上期 +{kpiStats.addedCount}）</small> : null}
          </span>
          <i aria-hidden="true" />
          <span className="vb-story-stat">
            最优折中 <b>{kpiStats.paretoCount}</b> 款
          </span>
          <i aria-hidden="true" />
          <span className="vb-story-stat">
            最快首音 <b>{kpiStats.fastest ? formatMetricValue(kpiStats.fastest.metrics.ttfaSec, 's') : '—'}</b>
            {kpiStats.fastest ? <small>（{kpiStats.fastest.name}）</small> : null}
          </span>
          <i aria-hidden="true" />
          <span className="vb-story-stat">
            综合最高 <b>{kpiStats.topIndex ? formatMetricValue(kpiStats.topIndex.metrics.compositeIndex, 'score') : '—'}</b>
            {kpiStats.topIndex ? <small>（{kpiStats.topIndex.name}）</small> : null}
          </span>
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
                  title={ed.periodLabel}
                  className={active ? 'is-active' : undefined}
                  onClick={() => onSelectEdition(ed.editionId)}
                >
                  <span className="vb-edition-pills__date">{ed.editionId}</span>
                  <span className="vb-edition-pills__label">{ed.periodLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="vb-edition-links">
            <Link className="vb-inline-link" href={`/posts/${currentEdition.articleSlug}`}>
              读本期长文
              <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
            <Link className="vb-inline-link" href="/voice-lab">
              Mina 沙箱
              <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
            <a className="vb-inline-link" href={`${currentEdition.downloadsBasePath}/speech-to-speech.csv`} download>
              <Download size={13} aria-hidden="true" />
              CSV
            </a>
            {previousEdition && (
              <button
                type="button"
                className={`vb-inline-link vb-diff-toggle-btn${showDiffDetails ? ' is-open' : ''}`}
                aria-expanded={showDiffDetails}
                onClick={onToggleDiffDetails}
              >
                <GitCompareArrows size={13} aria-hidden="true" />
                对比上期（+{editionDiff.addedIds.size}/-{editionDiff.removedEntries.length}）
                {showDiffDetails ? <ChevronUp size={12} aria-hidden="true" /> : <ChevronDown size={12} aria-hidden="true" />}
              </button>
            )}
          </div>
        </div>

        <details className="vb-notice-details">
          <summary className="vb-notice-summary">
            <AlertTriangle size={12} aria-hidden="true" className="vb-notice-icon" />
            <span>口径与跨期边界</span>
            {blockedDimensions.length > 0 && (
              <span className="vb-notice-pill">
                跨期不直比：{blockedDimensions.map((key) => COMPARABLE_METRIC_LABELS[key]).join(' / ')}
              </span>
            )}
          </summary>
          <p className="vb-notice-body">{currentEdition.comparabilityNotice}</p>
        </details>
      </header>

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
