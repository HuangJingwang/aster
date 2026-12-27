'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Check } from 'lucide-react';
import { EditorialImage } from './EditorialImage';

export interface HomeShowcaseWork {
  id: string;
  index: string;
  href: string;
  displayUrl: string;
  tabLabel: string;
  title: string;
  note: string;
  summary: string;
  highlights: string[];
  ctaLabel: string;
  emblemSrc: string;
  emblemAlt: string;
  previewSrc: string;
  previewAlt: string;
}

export function HomeShowcaseStage({ works }: { works: HomeShowcaseWork[] }) {
  const [activeId, setActiveId] = useState(works[0]?.id ?? '');
  const activeWork = works.find((work) => work.id === activeId) ?? works[0];

  if (!activeWork) return null;

  return (
    <div className="home-showcase">
      <div className="home-showcase__tabs" role="tablist" aria-label="代表作切换">
        {works.map((work) => {
          const isActive = work.id === activeWork.id;
          return (
            <div
              key={work.id}
              className={`home-showcase__tab-card${isActive ? ' is-active' : ''}`}
            >
              <button
                type="button"
                role="tab"
                id={`showcase-tab-${work.id}`}
                aria-selected={isActive}
                aria-controls={`showcase-panel-${work.id}`}
                className="home-showcase__tab-btn"
                onClick={() => setActiveId(work.id)}
              >
                <span className="home-showcase__tab-emblem" aria-hidden="true">
                  <EditorialImage
                    src={work.emblemSrc}
                    alt={work.emblemAlt}
                    width="34"
                    height="34"
                    loading="eager"
                    decoding="async"
                  />
                </span>
                <span className="home-showcase__tab-meta">
                  <strong>{work.tabLabel}</strong>
                  <small>{work.note}</small>
                </span>
              </button>
              <Link
                href={work.href}
                className="home-showcase__tab-open"
                aria-label={`打开 ${work.title}`}
                title={`打开 ${work.title}`}
              >
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`showcase-panel-${activeWork.id}`}
        aria-labelledby={`showcase-tab-${activeWork.id}`}
        className="home-showcase__stage"
      >
        <div className="home-showcase__copy">
          <p className="home-showcase__kicker">
            <span>{activeWork.index}</span>
            <span aria-hidden="true">/</span>
            <span>{activeWork.note}</span>
          </p>
          <h3>{activeWork.title}</h3>
          <p className="home-showcase__summary">{activeWork.summary}</p>
          <ul className="home-showcase__highlights">
            {activeWork.highlights.map((item) => (
              <li key={item}>
                <Check size={14} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="home-showcase__actions">
            <Link className="home-btn home-btn--primary" href={activeWork.href}>
              {activeWork.ctaLabel}
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            <Link className="home-btn home-btn--ghost" href="/projects">
              全部项目
            </Link>
          </div>
        </div>

        <Link
          href={activeWork.href}
          className="home-showcase__window"
          aria-label={`进入体验：${activeWork.title}`}
        >
          <div className="home-showcase__window-bar" aria-hidden="true">
            <span className="home-showcase__dots">
              <i />
              <i />
              <i />
            </span>
            <span className="home-showcase__url">{activeWork.displayUrl}</span>
            <span className="home-showcase__window-go">
              <ArrowUpRight size={13} />
            </span>
          </div>
          <div className="home-showcase__window-body">
            <EditorialImage
              key={activeWork.id}
              src={activeWork.previewSrc}
              alt={activeWork.previewAlt}
              width="1280"
              height="800"
              loading="eager"
              decoding="async"
            />
          </div>
        </Link>
      </div>
    </div>
  );
}
