'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

import { formatEditionSpan, type VoiceBenchmarkDataset } from '@/lib/voice-benchmark';

interface VoiceBenchmarkTimelineProps {
  dataset: VoiceBenchmarkDataset;
  currentEditionId: string;
  onSelectEdition: (editionId: string) => void;
}

export function VoiceBenchmarkTimeline({
  dataset,
  currentEditionId,
  onSelectEdition,
}: VoiceBenchmarkTimelineProps) {
  const spanLabel = formatEditionSpan(dataset.editions, 'english');
  const latestFirstEditions = [...dataset.editions].reverse();

  return (
    <>
      <section className="vb-timeline-section" aria-labelledby="vb-timeline-title">
        <div className="vb-section-head v-section-head">
          <div>
            <p className="vb-kicker v-kicker">历期演进雷达 · {spanLabel}</p>
            <h2 id="vb-timeline-title">双周模型演进时间轴（最新期在前）</h2>
          </div>
        </div>
        <div className="vb-timeline-grid">
          {latestFirstEditions.map((ed) => {
            const isCurrent = ed.editionId === currentEditionId;
            return (
              <article key={ed.editionId} className={`vb-timeline-card${isCurrent ? ' is-current' : ''}`}>
                <div className="vb-timeline-card__head">
                  <time dateTime={ed.publishedAt}>{ed.editionId}</time>
                  <span>{ed.entries.length} 项配置</span>
                </div>
                <h3>{ed.periodLabel}</h3>
                <ul>
                  {ed.summaryHighlights.map((highlight) => (
                    <li key={highlight}>{highlight}</li>
                  ))}
                </ul>
                <div className="vb-timeline-card__foot">
                  <button type="button" className="vb-ghost-btn" onClick={() => onSelectEdition(ed.editionId)}>
                    {isCurrent ? '当前查看中' : '切换到此期快照'}
                  </button>
                  <Link href={`/posts/${ed.articleSlug}`}>
                    读原文 <ArrowUpRight size={13} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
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
