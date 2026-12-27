import { isAiAuthorship } from './content-authorship';
import { getPublicContent } from './content-public';
import type { SiteContentItem } from './content-types';

export function selectEditorialHome(content: SiteContentItem[]) {
  const visible = getPublicContent(content).slice().sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  const allArticles = visible.filter(item => item.type === 'post' || item.type === 'note');
  const topFive = allArticles.slice(0, 5);
  const hasHumanInTopFive = topFive.some(item => !isAiAuthorship(item.authorship));
  const latestHuman = hasHumanInTopFive ? undefined : allArticles.slice(5).find(item => !isAiAuthorship(item.authorship));
  const articles = latestHuman ? [...topFive.slice(0, 4), latestHuman] : topFive;

  return {
    articles,
    projects: visible.filter(item => item.type === 'project').slice(0, 4),
    hasNotes: visible.some(item => item.type === 'note'),
  };
}

export { getArticleHeading as getHomeArticleHeading } from './article-heading';
