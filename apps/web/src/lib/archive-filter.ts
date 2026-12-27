import type { SortableArchiveGroup } from '@/components/ContentArchiveMarkup';
import { isAiAuthorship, type ContentAuthorshipFilter } from '@/lib/content-authorship';

export function buildArchiveSortHref(
  baseHref: string,
  sort: 'latest' | 'popular',
  query = '',
  tag = '',
  authorship: ContentAuthorshipFilter = 'all',
) {
  const params = new URLSearchParams();
  if (sort === 'popular') params.set('sort', sort);
  if (query) params.set('q', query);
  if (tag) params.set('tag', tag);
  if (authorship !== 'all') params.set('authorship', authorship);
  return params.size ? `${baseHref}?${params}` : baseHref;
}

export function filterArchive(
  groups: SortableArchiveGroup[],
  { query = '', tag = '', authorship = 'all' }: { query?: string; tag?: string; authorship?: ContentAuthorshipFilter },
) {
  const normalized = query.trim().toLocaleLowerCase();
  const filtered = groups
    .flatMap(group => group.items.map(item => ({ year: group.year, headingLabel: group.headingLabel, item })))
    .filter(({ item }) =>
      (!normalized || [item.title, item.excerpt ?? '', ...item.taxonomyItems.map(t => t.label)].some(value => value.toLocaleLowerCase().includes(normalized))) &&
      (!tag || item.taxonomyItems.some(t => t.label === tag)) &&
      (authorship === 'all' || (authorship === 'ai' ? isAiAuthorship(item.authorship) : !isAiAuthorship(item.authorship))),
    );
  const selected: SortableArchiveGroup[] = [];
  for (const { year, headingLabel, item } of filtered) {
    const group = selected.find(group => group.year === year);
    if (group) group.items.push(item);
    else selected.push({ year, ...(headingLabel ? { headingLabel } : {}), items: [item] });
  }
  return { groups: selected, total: filtered.length };
}
