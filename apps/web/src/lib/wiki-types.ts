export type WikiCardType = 'concept' | 'pattern' | 'decision';

export interface WikiProvenanceItem {
  sourceId: string;
  title: string;
  date: string;
  kind: string;
  href?: string;
}

export interface WikiHeadingItem {
  depth: number;
  text: string;
  slug: string;
}

export interface WikiCardRaw {
  id: string;
  slug: string;
  type: WikiCardType;
  title: string;
  description: string;
  domain: string;
  domainLabel: string;
  tags: string[];
  status: string;
  updatedAt: string;
  sourcesCount: number;
  managedBy: string;
  hasHumanNotes: boolean;
  humanNotes: string;
  bodyMarkdown: string;
  outgoingIds: string[];
  provenance: WikiProvenanceItem[];
}

export interface WikiGraphEdge {
  source: string;
  target: string;
  relation: string;
  weight: number;
}

export interface WikiDatasetRaw {
  version: number;
  syncedAt: string;
  inspiration: {
    name: string;
    url: string;
  };
  cards: WikiCardRaw[];
  edges: WikiGraphEdge[];
}

export interface RenderedWikiCard extends WikiCardRaw {
  bodyHtml: string;
  humanNotesHtml: string;
  headings: WikiHeadingItem[];
  charCount: number;
  blockCount: number;
  degree: number;
}

export interface RenderedWikiDataset {
  version: number;
  syncedAt: string;
  inspiration: {
    name: string;
    url: string;
  };
  cards: RenderedWikiCard[];
  edges: WikiGraphEdge[];
}

export interface WikiDomainMeta {
  id: string;
  label: string;
  icon: string;
  color: string;
  cover: {
    c1: string;
    c2: string;
    c3: string;
    accent: string;
    glow: string;
  };
}

export const WIKI_DOMAIN_ORDER = [
  'ai-agent',
  'backend-distributed',
  'knowledge-architecture',
  'testing-qa',
  'frontend-ui',
  'security-auth',
  'general-engineering',
] as const;

export const WIKI_DOMAIN_META: Record<string, WikiDomainMeta> = {
  'ai-agent': {
    id: 'ai-agent',
    label: '语音与 AI',
    icon: '🎙️',
    color: '#7da2f8',
    cover: { c1: '#122138', c2: '#1d3b5c', c3: '#2c6b8e', accent: '#f4b740', glow: '#64b5f6' },
  },
  'backend-distributed': {
    id: 'backend-distributed',
    label: '后端与并发',
    icon: '⚡',
    color: '#e59a5c',
    cover: { c1: '#1f1924', c2: '#3b2434', c3: '#6b3a3a', accent: '#f0a05a', glow: '#e07a5f' },
  },
  'knowledge-architecture': {
    id: 'knowledge-architecture',
    label: '知识库与检索',
    icon: '📚',
    color: '#b58cf2',
    cover: { c1: '#1a182d', c2: '#2d2854', c3: '#483d82', accent: '#b794f4', glow: '#7aa2f7' },
  },
  'testing-qa': {
    id: 'testing-qa',
    label: '测试与评测',
    icon: '🧪',
    color: '#66c496',
    cover: { c1: '#132623', c2: '#1e423b', c3: '#2b6b5b', accent: '#66c496', glow: '#81e6d9' },
  },
  'frontend-ui': {
    id: 'frontend-ui',
    label: '前端交互',
    icon: '🎨',
    color: '#e8c068',
    cover: { c1: '#241d15', c2: '#423220', c3: '#694d2c', accent: '#f6c86e', glow: '#ed8936' },
  },
  'security-auth': {
    id: 'security-auth',
    label: '权限与安全',
    icon: '🔐',
    color: '#ea7e85',
    cover: { c1: '#26171c', c2: '#45222c', c3: '#6b303f', accent: '#f28b92', glow: '#fc8181' },
  },
  'general-engineering': {
    id: 'general-engineering',
    label: '其他笔记',
    icon: '📝',
    color: '#9aa3b2',
    cover: { c1: '#1b1f27', c2: '#2a3140', c3: '#3d485d', accent: '#90cdf4', glow: '#a0aec0' },
  },
};

export const WIKI_TYPE_META: Record<WikiCardType, { label: string; shortLabel: string; icon: string }> = {
  concept: { label: '知识点', shortLabel: '知识点', icon: '📄' },
  pattern: { label: '踩坑经验', shortLabel: '踩坑', icon: '⚠️' },
  decision: { label: '方案选择', shortLabel: '选型', icon: '🧭' },
};

export function getWikiDomainMeta(domain: string): WikiDomainMeta {
  return WIKI_DOMAIN_META[domain] ?? WIKI_DOMAIN_META['general-engineering']!;
}

export function getWikiCardIcon(card: Pick<WikiCardRaw, 'type' | 'domain'>): string {
  if (card.type === 'concept') return getWikiDomainMeta(card.domain).icon;
  return WIKI_TYPE_META[card.type]?.icon ?? '📄';
}

export function getRelatedWikiCards(
  cardId: string,
  cards: RenderedWikiCard[],
  edges: WikiGraphEdge[],
): RenderedWikiCard[] {
  const byId = new Map(cards.map((c) => [c.id, c]));
  const relatedIds = new Set<string>();
  const current = byId.get(cardId);
  for (const outId of current?.outgoingIds ?? []) {
    if (outId !== cardId && byId.has(outId)) relatedIds.add(outId);
  }
  for (const e of edges) {
    if (e.source === cardId && e.target !== cardId && byId.has(e.target)) relatedIds.add(e.target);
    if (e.target === cardId && e.source !== cardId && byId.has(e.source)) relatedIds.add(e.source);
  }
  return [...relatedIds]
    .map((id) => byId.get(id)!)
    .sort((a, b) => b.sourcesCount - a.sourcesCount || a.title.localeCompare(b.title, 'zh-CN'));
}

export function searchWikiCards(
  cards: RenderedWikiCard[],
  query: string,
  typeFilter: WikiCardType | '' = '',
): RenderedWikiCard[] {
  const q = query.trim().toLowerCase();
  const terms = q ? q.split(/\s+/).filter(Boolean) : [];
  const filtered = cards.filter((c) => {
    if (typeFilter && c.type !== typeFilter) return false;
    if (!terms.length) return true;
    const haystack = `${c.title}\n${c.description}\n${c.domainLabel}\n${c.tags.join(' ')}\n${c.bodyMarkdown}\n${c.humanNotes}`.toLowerCase();
    return terms.every((t) => haystack.includes(t));
  });

  if (!terms.length) return filtered;
  return filtered.sort((a, b) => {
    const score = (c: RenderedWikiCard) => {
      let s = 0;
      const tLow = c.title.toLowerCase();
      const dLow = c.description.toLowerCase();
      for (const term of terms) {
        if (tLow.includes(term)) s += 10;
        if (dLow.includes(term)) s += 4;
        if (c.tags.some((tg) => tg.toLowerCase().includes(term))) s += 6;
      }
      return s;
    };
    return score(b) - score(a) || b.sourcesCount - a.sourcesCount;
  });
}

export function buildWikiContextPack(
  card: RenderedWikiCard,
  related: RenderedWikiCard[],
  localNote = '',
): string {
  const parts = [
    `# ${card.title}`,
    '',
    card.description,
    '',
  ];
  const mergedHuman = [card.humanNotes, localNote.trim()].filter(Boolean).join('\n\n');
  if (mergedHuman) {
    parts.push('## 我的补充理解', '', mergedHuman, '');
  }
  parts.push(card.bodyMarkdown, '');
  if (related.length > 0) {
    parts.push('---', '', '## 关联背景笔记', '');
    for (const rel of related.slice(0, 4)) {
      parts.push(`### ${rel.title}`, '', rel.description, '', rel.bodyMarkdown.slice(0, 700), '');
    }
  }
  return parts.join('\n').trim() + '\n';
}

export interface ConstellationNodePos {
  id: string;
  title: string;
  domain: string;
  type: WikiCardType;
  degree: number;
  x: number;
  y: number;
}

export function computeConstellationLayout(
  cards: RenderedWikiCard[],
  edges: WikiGraphEdge[],
  width = 280,
  height = 236,
): ConstellationNodePos[] {
  const cx = width / 2;
  const cy = height / 2;
  const maxR = Math.min(width, height) * 0.41;

  const sorted = [...cards].sort((a, b) => b.degree - a.degree || a.id.localeCompare(b.id));
  const positioned = sorted.map((c, idx) => {
    const t = (idx + 0.5) / Math.max(sorted.length, 1);
    const r = maxR * Math.sqrt(t) * 0.96;
    const angle = idx * 2.399963229728653;
    return {
      id: c.id,
      title: c.title,
      domain: c.domain,
      type: c.type,
      degree: c.degree,
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
      vx: 0,
      vy: 0,
    };
  });

  const byId = new Map(positioned.map((n) => [n.id, n]));
  for (let iter = 0; iter < 85; iter += 1) {
    for (let i = 0; i < positioned.length; i += 1) {
      for (let j = i + 1; j < positioned.length; j += 1) {
        const a = positioned[i]!;
        const b = positioned[j]!;
        const dx = b.x - a.x || 0.4;
        const dy = b.y - a.y || 0.4;
        const d2 = dx * dx + dy * dy + 12;
        const d = Math.sqrt(d2);
        const f = 340 / d2;
        a.vx -= (dx / d) * f;
        a.vy -= (dy / d) * f;
        b.vx += (dx / d) * f;
        b.vy += (dy / d) * f;
      }
    }
    for (const e of edges) {
      const a = byId.get(e.source);
      const b = byId.get(e.target);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const f = (d - 42) * 0.022;
      a.vx += (dx / d) * f;
      a.vy += (dy / d) * f;
      b.vx -= (dx / d) * f;
      b.vy -= (dy / d) * f;
    }
    for (const n of positioned) {
      n.vx += (cx - n.x) * 0.028;
      n.vy += (cy - n.y) * 0.028;
      n.vx *= 0.72;
      n.vy *= 0.72;
      n.x += n.vx;
      n.y += n.vy;
      const dx = n.x - cx;
      const dy = n.y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > maxR) {
        n.x = cx + (dx / dist) * maxR;
        n.y = cy + (dy / dist) * maxR;
      }
    }
  }

  return positioned.map(({ id, title, domain, type, degree, x, y }) => ({
    id,
    title,
    domain,
    type,
    degree,
    x: Number(x.toFixed(1)),
    y: Number(y.toFixed(1)),
  }));
}

export function computeFullGraphLayout(
  cards: RenderedWikiCard[],
  edges: WikiGraphEdge[],
  width = 960,
  height = 490,
): ConstellationNodePos[] {
  const domains = [...new Set(cards.map((c) => c.domain))];
  const centers = new Map<string, { x: number; y: number }>();
  const rx = width * 0.36;
  const ry = height * 0.33;
  domains.forEach((dom, idx) => {
    const angle = (2 * Math.PI * idx) / Math.max(domains.length, 1) - Math.PI / 2;
    centers.set(dom, {
      x: width / 2 + rx * Math.cos(angle),
      y: height / 2 + ry * Math.sin(angle),
    });
  });

  const positioned = cards.map((c, idx) => {
    const center = centers.get(c.domain) ?? { x: width / 2, y: height / 2 };
    const angle = (idx * 2.39996) % (2 * Math.PI);
    const dist = 42 + (idx % 4) * 26;
    return {
      id: c.id,
      title: c.title,
      domain: c.domain,
      type: c.type,
      degree: c.degree,
      x: center.x + Math.cos(angle) * dist,
      y: center.y + Math.sin(angle) * dist,
      vx: 0,
      vy: 0,
    };
  });

  const byId = new Map(positioned.map((n) => [n.id, n]));
  for (let iter = 0; iter < 120; iter += 1) {
    for (let i = 0; i < positioned.length; i += 1) {
      for (let j = i + 1; j < positioned.length; j += 1) {
        const a = positioned[i]!;
        const b = positioned[j]!;
        const dx = b.x - a.x || 0.5;
        const dy = b.y - a.y || 0.5;
        const d2 = dx * dx + dy * dy + 25;
        const d = Math.sqrt(d2);
        let f = 6800 / d2;
        if (d < 96) f += (96 - d) * 0.55;
        a.vx -= (dx / d) * f;
        a.vy -= (dy / d) * f;
        b.vx += (dx / d) * f;
        b.vy += (dy / d) * f;
      }
    }
    for (const e of edges) {
      const a = byId.get(e.source);
      const b = byId.get(e.target);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const f = (d - 155) * 0.016;
      a.vx += (dx / d) * f;
      a.vy += (dy / d) * f;
      b.vx -= (dx / d) * f;
      b.vy -= (dy / d) * f;
    }
    for (const n of positioned) {
      const c = centers.get(n.domain) ?? { x: width / 2, y: height / 2 };
      n.vx += (c.x - n.x) * 0.018;
      n.vy += (c.y - n.y) * 0.018;
      n.vx *= 0.72;
      n.vy *= 0.72;
      n.x += n.vx;
      n.y += n.vy;
    }
  }

  // Normalize cleanly across full canvas + anti-overlap label relaxation
  const padX = 76;
  const padY = 38;
  const padBottom = 42;
  if (positioned.length > 1) {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const n of positioned) {
      if (n.x < minX) minX = n.x;
      if (n.x > maxX) maxX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.y > maxY) maxY = n.y;
    }
    const spanX = Math.max(maxX - minX, 1);
    const spanY = Math.max(maxY - minY, 1);
    for (const n of positioned) {
      n.x = padX + ((n.x - minX) / spanX) * (width - padX * 2);
      n.y = padY + ((n.y - minY) / spanY) * (height - padY - padBottom);
    }
    for (let pass = 0; pass < 36; pass += 1) {
      for (let i = 0; i < positioned.length; i += 1) {
        for (let j = i + 1; j < positioned.length; j += 1) {
          const a = positioned[i]!;
          const b = positioned[j]!;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minDx = 132;
          const minDy = 52;
          if (Math.abs(dx) < minDx && Math.abs(dy) < minDy) {
            const ox = (minDx - Math.abs(dx)) * 0.3;
            const oy = (minDy - Math.abs(dy)) * 0.42;
            const sx = dx >= 0 ? 1 : -1;
            const sy = dy >= 0 ? 1 : -1;
            if (Math.abs(dx) / minDx > Math.abs(dy) / minDy) {
              a.x -= sx * ox;
              b.x += sx * ox;
            } else {
              a.y -= sy * oy;
              b.y += sy * oy;
            }
          }
        }
      }
      for (const n of positioned) {
        n.x = Math.max(padX, Math.min(width - padX, n.x));
        n.y = Math.max(padY, Math.min(height - padBottom, n.y));
      }
    }
  }

  return positioned.map(({ id, title, domain, type, degree, x, y }) => ({
    id,
    title,
    domain,
    type,
    degree,
    x: Number(x.toFixed(1)),
    y: Number(y.toFixed(1)),
  }));
}
