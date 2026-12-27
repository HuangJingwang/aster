'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { Shuffle } from 'lucide-react';
import type { RecommendedShare } from '@/lib/recommended-shares';
import { categoryOrder } from '@/lib/recommended-shares';
import { filterRecommendations, type RecommendationKind } from '@/lib/recommendation-filter';
import { RecommendationCard } from './RecommendationCard';

type Filters = { query: string; tag: string; kind: RecommendationKind };
const defaults: Filters = { query: '', tag: '全部', kind: 'all' };

export function RecommendedShareGrid({ resources }: { resources: RecommendedShare[] }) {
  const motionId = useId();
  const reduced = useReducedMotion();
  const [filters, setFilters] = useState<Filters>(defaults);
  const [pickedUrl, setPickedUrl] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);

  const availableTags = useMemo(() => {
    const tags = new Set(resources.flatMap(resource => resource.tags));
    return categoryOrder.filter(tag => tag === '全部' || tags.has(tag));
  }, [resources]);

  useEffect(() => {
    function restore() {
      const params = new URLSearchParams(window.location.search);
      const kind = params.get('kind');
      const tag = params.get('tag') ?? '全部';
      setFilters({
        query: params.get('q') ?? '',
        tag: availableTags.includes(tag) ? tag : '全部',
        kind: kind === 'website' || kind === 'opensource' || kind === 'article' || kind === 'favorite' ? kind : 'all',
      });
    }
    restore();
    window.addEventListener('popstate', restore);
    return () => {
      window.removeEventListener('popstate', restore);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [availableTags]);

  function update(patch: Partial<Filters>) {
    const next = { ...filters, ...patch };
    setFilters(next);
    setPickedUrl(null);
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries({ q: next.query, tag: next.tag === '全部' ? '' : next.tag, kind: next.kind === 'all' ? '' : next.kind })) {
      if (value) url.searchParams.set(key, value); else url.searchParams.delete(key);
    }
    window.history.replaceState(window.history.state, '', url);
  }

  const results = filterRecommendations(resources, filters.query, filters.tag, filters.kind);

  function pickRandom() {
    if (results.length === 0) return;
    const pool = results.length > 1 ? results.filter(item => item.url !== pickedUrl) : results;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    if (!chosen) return;
    setPickedUrl(chosen.url);
    const cardEl = gridRef.current?.querySelector<HTMLElement>(`[data-share-url="${CSS.escape(chosen.url)}"]`);
    cardEl?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setPickedUrl(null), 2600);
  }

  return (
    <LayoutGroup id={motionId}>
      <section className="share-page__panel reader-filter-motion" aria-label="推荐资源">
        <div className="share-page__filters">
          <label className="share-page__search">
            <span>搜索资源</span>
            <input type="search" value={filters.query} placeholder="搜索名称、标签或简介" onChange={event => update({ query: event.currentTarget.value })} />
          </label>
          <div className="resource-filter-group">
            <span>资源类型</span>
            <div className="resource-kind-filter" aria-label="资源类型">
              {([
                { value: 'all', label: '全部资源' },
                { value: 'website', label: '网站' },
                { value: 'opensource', label: '开源项目' },
                { value: 'article', label: '转载文章' },
                { value: 'favorite', label: '日常爱好' },
              ] as const).map(item => (
                <button key={item.value} type="button" aria-pressed={filters.kind === item.value} onClick={() => update({ kind: item.value })}>
                  {filters.kind === item.value && (
                    <motion.span
                      aria-hidden="true"
                      className="reader-kind-indicator"
                      layoutId={reduced ? undefined : 'selected-kind'}
                      initial={false}
                      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                    />
                  )}
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <label className="resource-topic-select">
            <span>主题</span>
            <select aria-label="推荐主题" value={filters.tag} onChange={event => update({ tag: event.target.value })}>
              {availableTags.map(tag => (
                <option key={tag} value={tag}>{tag === '全部' ? '不限主题' : tag}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="resource-results-bar">
          <p className="resource-results" role="status">{results.length} 项资源</p>
          {results.length > 1 ? (
            <button type="button" className="resource-random-btn" onClick={pickRandom}>
              <Shuffle size={13} aria-hidden="true" />
              <span>手气不错</span>
            </button>
          ) : null}
        </div>

        <div className="resource-grid" ref={gridRef}>
          {results.map((resource, index) => (
            <div
              key={resource.url}
              data-share-url={resource.url}
              className={pickedUrl === resource.url ? 'resource-card-slot is-picked' : 'resource-card-slot'}
            >
              <RecommendationCard resource={resource} animated index={index} />
            </div>
          ))}
        </div>

        {!results.length && (
          <div className="editorial-empty">
            <p>没有找到相关资源，试试其他关键词。</p>
            <button type="button" onClick={() => update(defaults)}>清除筛选</button>
          </div>
        )}
      </section>
    </LayoutGroup>
  );
}
