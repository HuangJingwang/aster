'use client';

import Link from 'next/link';
import { ArrowUpRight, Check } from 'lucide-react';

import { formatEditionSpan, type VoiceBenchmarkDataset } from '@/lib/voice-benchmark';

interface VoiceBenchmarkTimelineProps {
  dataset: VoiceBenchmarkDataset;
  currentEditionId: string;
  onSelectEdition: (editionId: string) => void;
}

function splitHighlightLead(text: string): { lead: string; rest: string } | null {
  const colonIndex = text.indexOf('：');
  if (colonIndex > 0 && colonIndex <= 28) {
    return {
      lead: text.slice(0, colonIndex + 1),
      rest: text.slice(colonIndex + 1).trim(),
    };
  }
  return null;
}

export function VoiceBenchmarkTimeline({
  dataset,
  currentEditionId,
  onSelectEdition,
}: VoiceBenchmarkTimelineProps) {
  const spanLabel = formatEditionSpan(dataset.editions, 'english');
  const latestFirstEditions = [...dataset.editions].reverse();
  const totalEditions = dataset.editions.length;

  return (
    <>
      <section className="vb-timeline-section" aria-labelledby="vb-timeline-title">
        <div className="vb-section-head v-section-head">
          <div>
            <p className="v-story-tag">历期观察足迹 · {spanLabel}</p>
            <h2 id="vb-timeline-title">双周模型演进时间轴</h2>
          </div>
          <p className="vb-timeline-lead">
            共 {totalEditions} 期双周快照，按时间倒序排列，随时切换上方榜单与散点图
          </p>
        </div>

        <ol className="vb-timeline-list">
          {latestFirstEditions.map((ed, idx) => {
            const isCurrent = ed.editionId === currentEditionId;
            const editionNumber = totalEditions - idx;
            const prevEdition = latestFirstEditions[idx + 1];
            const entryDelta = prevEdition ? ed.entries.length - prevEdition.entries.length : null;

            return (
              <li
                key={ed.editionId}
                className={`vb-timeline-card${isCurrent ? ' is-current' : ''}`}
              >
                <div className="vb-timeline-card__rail">
                  <span className="vb-timeline-node" aria-hidden="true" />
                  <div className="vb-timeline-rail-meta">
                    <div className="vb-timeline-rail-top">
                      <time dateTime={ed.publishedAt}>{ed.editionId}</time>
                      <span className="vb-timeline-seq">#{String(editionNumber).padStart(2, '0')}</span>
                    </div>
                    <h3>{ed.periodLabel}</h3>
                    <div className="vb-timeline-counts">
                      <span>{ed.entries.length} 项配置</span>
                      {entryDelta !== null && entryDelta > 0 ? (
                        <span className="vb-timeline-delta">+{entryDelta}</span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <article className="vb-timeline-card__body">
                  <div className="vb-timeline-card__bar">
                    <span className={`vb-timeline-status${isCurrent ? ' is-current' : ''}`}>
                      {isCurrent ? '当前快照 · 本期要点' : '历史快照 · 本期要点'}
                    </span>
                    <div className="vb-timeline-card__actions">
                      <button
                        type="button"
                        className={`vb-timeline-switch${isCurrent ? ' is-current' : ''}`}
                        onClick={() => onSelectEdition(ed.editionId)}
                        aria-pressed={isCurrent}
                      >
                        {isCurrent ? (
                          <>
                            <Check size={12} aria-hidden="true" />
                            <span>当前查看中</span>
                          </>
                        ) : (
                          <span>切换到此期</span>
                        )}
                      </button>
                      <Link className="vb-timeline-article-link" href={`/posts/${ed.articleSlug}`}>
                        读原文 <ArrowUpRight size={13} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>

                  <ul className="vb-timeline-points">
                    {ed.summaryHighlights.map((highlight) => {
                      const split = splitHighlightLead(highlight);
                      return (
                        <li key={highlight}>
                          {split ? (
                            <>
                              <strong>{split.lead}</strong>
                              {split.rest}
                            </>
                          ) : (
                            highlight
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </article>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="vb-methodology" aria-labelledby="vb-methodology-title">
        <h2 id="vb-methodology-title">{dataset.methodology.title}</h2>
        <div className="vb-methodology-grid">
          <div className="vb-methodology-principles">
            <h3>评测边界与数据纪律</h3>
            <ul>
              {dataset.methodology.principles.map((principle) => (
                <li key={principle}>{principle}</li>
              ))}
            </ul>
          </div>
          <div className="vb-methodology-defs">
            <h3>核心指标口径</h3>
            <dl>
              {dataset.methodology.metricDefinitions.map((def) => (
                <div key={def.key}>
                  <dt>
                    {def.label} <span>{def.unit}</span>
                  </dt>
                  <dd>{def.description}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </>
  );
}
