'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import {
  Disc3,
  FileText,
  GitBranch,
  Globe,
  Hash,
  LayoutGrid,
  RotateCcw,
  Search,
  Shuffle,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { RecommendedShare } from '@/lib/recommended-shares';
import { categoryOrder } from '@/lib/recommended-shares';
import { filterRecommendations, getRecommendationKind, type RecommendationKind } from '@/lib/recommendation-filter';
import { RecommendationCard } from './RecommendationCard';

type Filters = { query: string; tag: string; kind: RecommendationKind };
const defaults: Filters = { query: '', tag: '全部', kind: 'all' };

const KIND_OPTIONS = [
  { value: 'all', label: '全部资源' },
  { value: 'website', label: '网站' },
  { value: 'opensource', label: '开源项目' },
  { value: 'article', label: '转载文章' },
  { value: 'favorite', label: '日常爱好' },
] as const;

const KIND_ICONS: Record<RecommendationKind, LucideIcon> = {
  all: LayoutGrid,
  website: Globe,
  opensource: GitBranch,
  article: FileText,
  favorite: Disc3,
};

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

  const kindCounts = useMemo(() => {
    const counts: Record<RecommendationKind, number> = {
      all: resources.length,
      website: 0,
      opensource: 0,
      article: 0,
      favorite: 0,
    };
    for (const resource of resources) {
      counts[getRecommendationKind(resource)] += 1;
    }
    return counts;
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
  const hasActiveFilter = Boolean(filters.query.trim()) || filters.tag !== '全部' || filters.kind !== 'all';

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
        <div className="share-page__filters resource-toolbar">
          <div className="resource-toolbar__primary">
            <div className="resource-kind-filter" role="group" aria-label="资源类型">
              {KIND_OPTIONS.map(item => {
                const Icon = KIND_ICONS[item.value];
                const isActive = filters.kind === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={isActive}
                    data-count={kindCounts[item.value]}
                    onClick={() => update({ kind: item.value })}
                  >
                    {isActive && (
                      <motion.span
                        aria-hidden="true"
                        className="reader-kind-indicator"
                        layoutId={reduced ? undefined : 'selected-kind'}
                        initial={false}
                        transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                      />
                    )}
                    <Icon size={14} className="resource-kind-filter__icon" aria-hidden="true" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            <label className="share-page__search resource-search-pill">
              <span className="sr-only">搜索资源</span>
              <Search size={14} className="resource-search-pill__icon" aria-hidden="true" />
              <input
                type="search"
                value={filters.query}
                placeholder="搜索名称、标签或简介"
                onChange={event => update({ query: event.currentTarget.value })}
              />
              {filters.query ? (
                <button
                  type="button"
                  className="resource-search-pill__clear"
                  aria-label="清空搜索"
                  onClick={() => update({ query: '' })}
                >
                  <X size={13} aria-hidden="true" />
                </button>
              ) : null}
            </label>
          </div>

          <div className="resource-toolbar__secondary">
            <div className="resource-topic-bar" role="group" aria-label="推荐主题">
              <span className="resource-topic-bar__label" aria-hidden="true">
                <Hash size={12} />
                <span>主题</span>
              </span>
              <div className="resource-topic-pills">
                {availableTags.map(tag => {
                  const isSelected = filters.tag === tag;
                  return (
                    <button
                      key={tag}
                      type="button"
                      className={`resource-topic-pill${isSelected ? ' is-active' : ''}`}
                      aria-pressed={isSelected}
                      onClick={() => update({ tag })}
                    >
                      {tag === '全部' ? '不限主题' : tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="resource-results-bar">
              <p className="resource-results" role="status">{results.length} 项资源</p>
              {hasActiveFilter ? (
                <button
                  type="button"
                  className="resource-reset-btn"
                  onClick={() => update(defaults)}
                >
                  <RotateCcw size={12} aria-hidden="true" />
                  <span>重置</span>
                </button>
              ) : null}
              {results.length > 1 ? (
                <button type="button" className="resource-random-btn" onClick={pickRandom}>
                  <Shuffle size={13} aria-hidden="true" />
                  <span>手气不错</span>
                </button>
              ) : null}
            </div>
          </div>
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
