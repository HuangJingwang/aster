import { expect, test } from 'vitest';
import { buildArchiveSortHref, filterArchive } from './archive-filter';
import type { SortableArchiveGroup } from '@/components/ContentArchiveMarkup';

const groups: SortableArchiveGroup[] = [{ year: '2026', items: Array.from({ length: 25 }, (_, i) => ({ id: String(i), title: `文章 ${i}`, href: `/posts/${i}`, pinned: false, dateLabel: '09-10', dateTime: '2026-09-10', statsLabel: '', taxonomyItems: [{ href: '/tags/java', label: i % 2 ? 'Java' : 'React' }] })) }];
test('filters the complete archive without dropping articles or changing their order', () => {
  expect(filterArchive(groups, {}).groups[0]?.items.map(i => i.id)).toEqual(groups[0]!.items.map(i => i.id));
  expect(filterArchive(groups, { tag: 'Java' }).total).toBe(12);
  expect(filterArchive(groups, { query: '文章 2' }).total).toBe(6);
  expect(filterArchive(groups, { query: 'missing' })).toEqual({ groups: [], total: 0 });
});
test('changing sort keeps query and taxonomy filters while resetting pagination', () => {
  expect(buildArchiveSortHref('/posts', 'popular', 'voice', 'Agent')).toBe('/posts?sort=popular&q=voice&tag=Agent');
  expect(buildArchiveSortHref('/posts', 'popular', 'voice', 'Agent', 'human')).toBe('/posts?sort=popular&q=voice&tag=Agent&authorship=human');
  expect(buildArchiveSortHref('/posts', 'latest', '', '', 'ai')).toBe('/posts?authorship=ai');
  expect(buildArchiveSortHref('/posts', 'latest', '', '')).toBe('/posts');
});

test('filters archive by hand-written vs AI-labeled authorship', () => {
  const mixed: SortableArchiveGroup[] = [
    {
      year: '2026',
      items: [
        { id: 'h1', title: '手写文章', href: '/posts/h1', pinned: false, dateLabel: '05-30', dateTime: '2026-05-30', statsLabel: '', taxonomyItems: [] },
        { id: 'a1', title: 'AI 润色文章', href: '/posts/a1', pinned: false, authorship: 'ai-assisted', dateLabel: '08-31', dateTime: '2026-08-31', statsLabel: '', taxonomyItems: [] },
        { id: 'a2', title: 'AI 撰写文章', href: '/posts/a2', pinned: false, authorship: 'ai-generated', dateLabel: '12-27', dateTime: '2026-12-27', statsLabel: '', taxonomyItems: [] },
      ],
    },
  ];

  expect(filterArchive(mixed, { authorship: 'human' }).groups[0]?.items.map(i => i.id)).toEqual(['h1']);
  expect(filterArchive(mixed, { authorship: 'ai' }).groups[0]?.items.map(i => i.id)).toEqual(['a1', 'a2']);
  expect(filterArchive(mixed, { authorship: 'all' }).total).toBe(3);
});
