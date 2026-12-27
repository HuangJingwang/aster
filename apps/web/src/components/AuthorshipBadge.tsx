import type { ContentAuthorship, ContentSourceType } from '@starry-summer/shared';
import { Sparkles } from 'lucide-react';

import { getAuthorshipDisplay } from '@/lib/content-authorship';

interface AuthorshipBadgeProps {
  authorship?: ContentAuthorship;
  sourceType?: ContentSourceType;
  size?: 'sm' | 'md';
  className?: string;
}

export function AuthorshipBadge({ authorship, sourceType, size = 'md', className }: AuthorshipBadgeProps) {
  const display = getAuthorshipDisplay(authorship, sourceType);

  if (!display) {
    return null;
  }

  const classes = [
    'authorship-badge',
    `authorship-badge--${display.tone}`,
    size === 'sm' ? 'authorship-badge--sm' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span className={classes} data-authorship={authorship} title={display.title}>
      <Sparkles size={size === 'sm' ? 10 : 11} strokeWidth={2.1} aria-hidden="true" />
      <span>{display.label}</span>
    </span>
  );
}
