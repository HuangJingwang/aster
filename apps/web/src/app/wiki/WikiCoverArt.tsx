'use client';

import { getWikiDomainMeta } from '@/lib/wiki-types';

export function DomainCoverArt({ domain }: { domain: string }) {
  const meta = getWikiDomainMeta(domain);
  const p = meta.cover;
  const gid = `aster_wk_${domain.replace(/[^a-z]/g, '')}`;
  return (
    <svg viewBox="0 0 800 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${gid}_bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={p.c1} />
          <stop offset="52%" stopColor={p.c2} />
          <stop offset="100%" stopColor={p.c3} />
        </linearGradient>
        <radialGradient id={`${gid}_orb`} cx="72%" cy="35%" r="48%">
          <stop offset="0%" stopColor={p.accent} stopOpacity="0.35" />
          <stop offset="55%" stopColor={p.glow} stopOpacity="0.14" />
          <stop offset="100%" stopColor={p.c1} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="180" fill={`url(#${gid}_bg)`} />
      <rect width="800" height="180" fill={`url(#${gid}_orb)`} />
      <g stroke={p.glow} strokeOpacity="0.2" fill="none" strokeWidth="1.2">
        <path d="M0 128 Q 140 72, 290 116 T 590 92 T 800 114" />
        <path d="M0 148 Q 180 100, 350 132 T 650 106 T 800 136" strokeOpacity="0.13" />
        <path d="M0 96 Q 160 138, 340 82 T 640 124 T 800 76" stroke={p.accent} strokeOpacity="0.22" />
      </g>
      <g fill={p.accent} fillOpacity="0.72">
        <circle cx="566" cy="64" r="3.2" />
        <circle cx="628" cy="48" r="2.2" fill="#ffffff" fillOpacity="0.75" />
        <circle cx="684" cy="84" r="4.2" />
        <circle cx="496" cy="96" r="2.4" fill="#ffffff" fillOpacity="0.55" />
        <circle cx="234" cy="58" r="2" />
        <circle cx="152" cy="112" r="2.6" fill="#ffffff" fillOpacity="0.45" />
      </g>
      <g stroke="#ffffff" strokeOpacity="0.18" strokeWidth="0.9">
        <line x1="566" y1="64" x2="628" y2="48" />
        <line x1="566" y1="64" x2="684" y2="84" />
        <line x1="566" y1="64" x2="496" y2="96" />
        <line x1="628" y1="48" x2="684" y2="84" />
      </g>
    </svg>
  );
}
