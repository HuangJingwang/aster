import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';

import { AuthorshipBadge } from './AuthorshipBadge';
import { ContentCard } from './ContentCard';
import type { SiteContentItem } from '@/lib/content';

const basePost: SiteContentItem = {
  id: 'post-1',
  slug: 'sample-post',
  title: '示例文章',
  type: 'post',
  status: 'published',
  visibility: 'public',
  publishedAt: '2026-12-27',
  summary: '示例摘要',
  sourceType: 'original',
};

describe('AuthorshipBadge', () => {
  test('renders nothing for hand-written items and distinct pills for AI tiers', () => {
    expect(renderToStaticMarkup(<AuthorshipBadge />)).toBe('');
    expect(renderToStaticMarkup(<AuthorshipBadge authorship="human" />)).toBe('');

    const assisted = renderToStaticMarkup(<AuthorshipBadge authorship="ai-assisted" sourceType="original" />);
    expect(assisted).toContain('AI 润色');
    expect(assisted).toContain('authorship-badge--assisted');

    const translated = renderToStaticMarkup(<AuthorshipBadge authorship="ai-assisted" sourceType="repost" />);
    expect(translated).toContain('AI 译制');

    const generated = renderToStaticMarkup(<AuthorshipBadge authorship="ai-generated" sourceType="original" />);
    expect(generated).toContain('AI 撰写');
    expect(generated).toContain('authorship-badge--generated');
  });

  test('renders badge on AI-labeled ContentCard while keeping hand-written card clean', () => {
    const humanCard = renderToStaticMarkup(<ContentCard item={basePost} />);
    expect(humanCard).not.toContain('authorship-badge');

    const aiCard = renderToStaticMarkup(<ContentCard item={{ ...basePost, authorship: 'ai-generated' }} />);
    expect(aiCard).toContain('authorship-badge');
    expect(aiCard).toContain('AI 撰写');
  });
});
