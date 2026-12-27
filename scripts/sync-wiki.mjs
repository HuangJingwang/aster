import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_SOURCE_DIR = '../personal-llm-wiki';
const DEFAULT_OUTPUT_PATH = 'apps/web/content/wiki-data.json';
const DEFAULT_PUBLIC_CONTENT_PATH = 'apps/web/content/public-content.json';

const AUTO_BLOCK_RE = /<!--\s*WIKI:AUTO:START\s*-->([\s\S]*?)<!--\s*WIKI:AUTO:END\s*-->/;
const HUMAN_BLOCK_RE = /<!--\s*WIKI:HUMAN:START\s*-->([\s\S]*?)<!--\s*WIKI:HUMAN:END\s*-->/;
const HUMAN_PLACEHOLDER_RE = /<!--\s*在此区块自由补充个人笔记[\s\S]*?-->/g;
const WIKILINK_RE = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;

const LEAK_RULES = [
  { name: 'local-user-path', pattern: /(?:\/Users\/|\/home\/|C:\\Users\\)[A-Za-z0-9._-]+/g },
  { name: 'private-ipv4', pattern: /\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})\b/g },
  { name: 'internal-domain', pattern: /\b[a-z0-9.-]+\.(?:corp|internal|lan|localdomain)\b/gi },
  { name: 'bearer-or-api-secret', pattern: /\b(?:Bearer\s+[A-Za-z0-9._-]{16,}|sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16})\b/g },
];

export const DOMAIN_LABELS = {
  'ai-agent': '语音与 AI',
  'backend-distributed': '后端与并发',
  'knowledge-architecture': '知识库与检索',
  'testing-qa': '测试与评测',
  'frontend-ui': '前端交互',
  'security-auth': '权限与安全',
  'general-engineering': '其他笔记',
};

function unquoteYamlScalar(raw) {
  const s = String(raw ?? '').trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  }
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (/^-?\d+$/.test(s)) return Number(s);
  return s;
}

function parseInlineArray(raw) {
  const inner = raw.trim().slice(1, -1).trim();
  if (!inner) return [];
  const items = [];
  let cur = '';
  let quote = null;
  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];
    if (quote) {
      if (ch === '\\' && i + 1 < inner.length) {
        cur += inner[i + 1];
        i += 1;
      } else if (ch === quote) {
        quote = null;
      } else {
        cur += ch;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === ',') {
      if (cur.trim()) items.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) items.push(cur.trim());
  return items;
}

export function parseVaultMarkdown(rawText) {
  const fmMatch = String(rawText ?? '').match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
  const meta = {};
  const bodyRaw = fmMatch ? fmMatch[2] : String(rawText ?? '');

  if (fmMatch) {
    const lines = fmMatch[1].split('\n');
    let currentListKey = null;
    let currentObj = null;

    for (const line of lines) {
      if (!line.trim()) continue;
      if (currentListKey && /^\s+-\s+/.test(line)) {
        const rest = line.replace(/^\s+-\s+/, '');
        const kv = rest.match(/^([A-Za-z0-9_]+)\s*:\s*(.*)$/);
        if (kv) {
          currentObj = { [kv[1]]: unquoteYamlScalar(kv[2]) };
          meta[currentListKey].push(currentObj);
        } else {
          currentObj = null;
          meta[currentListKey].push(unquoteYamlScalar(rest));
        }
        continue;
      }
      if (currentListKey && currentObj && /^\s{4,}[A-Za-z0-9_]+\s*:/.test(line)) {
        const kv = line.trim().match(/^([A-Za-z0-9_]+)\s*:\s*(.*)$/);
        if (kv) currentObj[kv[1]] = unquoteYamlScalar(kv[2]);
        continue;
      }

      currentListKey = null;
      currentObj = null;
      const topKv = line.match(/^([A-Za-z0-9_]+)\s*:\s*(.*)$/);
      if (!topKv) continue;
      const [, key, valRaw] = topKv;
      const valTrim = valRaw.trim();
      if (!valTrim) {
        meta[key] = [];
        currentListKey = key;
      } else if (valTrim.startsWith('[') && valTrim.endsWith(']')) {
        meta[key] = parseInlineArray(valTrim);
      } else {
        meta[key] = unquoteYamlScalar(valTrim);
      }
    }
  }

  const autoMatch = bodyRaw.match(AUTO_BLOCK_RE);
  const humanMatch = bodyRaw.match(HUMAN_BLOCK_RE);
  const autoMarkdown = (autoMatch ? autoMatch[1] : bodyRaw)
    .replace(HUMAN_BLOCK_RE, '')
    .trim();
  const humanNotes = (humanMatch ? humanMatch[1] : '')
    .replace(HUMAN_PLACEHOLDER_RE, '')
    .trim();

  return { meta, autoMarkdown, humanNotes };
}

export function stripLeadingTitleAndLead(markdown, title, description) {
  let body = String(markdown ?? '').trim();
  body = body.replace(/^#\s+[^\n]+\n+/, '');
  if (description) {
    const firstPara = body.match(/^([^\n#>-][^\n]*)\n*/);
    if (firstPara && firstPara[1].trim() === description.trim()) {
      body = body.slice(firstPara[0].length);
    }
  }
  return body.trim();
}

export function findWikiLeaks(text) {
  const leaks = [];
  const source = String(text ?? '');
  for (const rule of LEAK_RULES) {
    const matches = source.match(rule.pattern);
    if (matches) {
      for (const hit of matches) {
        leaks.push({ rule: rule.name, match: hit });
      }
    }
  }
  return leaks;
}

function buildPublicHrefLookup(publicContentPath) {
  const lookup = new Map();
  if (!publicContentPath || !existsSync(publicContentPath)) return lookup;
  const raw = JSON.parse(readFileSync(publicContentPath, 'utf8'));
  const items = Array.isArray(raw) ? raw : raw.items ?? [];
  for (const item of items) {
    if (!item?.slug || item.status !== 'published' || item.visibility !== 'public') continue;
    const prefix =
      item.type === 'project'
        ? '/projects/'
        : item.type === 'note'
          ? '/notes/'
          : item.type === 'moment'
            ? '/moments/'
            : '/posts/';
    lookup.set(item.slug, `${prefix}${item.slug}`);
  }
  return lookup;
}

export function buildWikiDatasetFromLocalVault(sourceDir, options = {}) {
  const vaultDir = join(sourceDir, 'vault');
  const graphPath = join(sourceDir, 'data', 'graph.json');
  const hrefLookup = buildPublicHrefLookup(options.publicContentPath ?? DEFAULT_PUBLIC_CONTENT_PATH);

  if (!existsSync(vaultDir)) {
    throw new Error(`Local wiki vault not found at ${vaultDir}`);
  }

  const folderTypes = [
    { dir: 'concepts', pageType: 'concept' },
    { dir: 'patterns', pageType: 'pattern' },
    { dir: 'decisions', pageType: 'decision' },
  ];

  const cards = [];
  for (const { dir, pageType } of folderTypes) {
    const subDir = join(vaultDir, dir);
    if (!existsSync(subDir)) continue;
    for (const file of readdirSync(subDir).filter((f) => f.endsWith('.md')).sort()) {
      const raw = readFileSync(join(subDir, file), 'utf8');
      const { meta, autoMarkdown, humanNotes } = parseVaultMarkdown(raw);
      const slug = String(meta.slug || file.replace(/\.md$/, ''));
      const id = String(meta.id || `${pageType}/${slug}`);
      const title = String(meta.title || slug);
      const description = String(meta.description || '');
      const domain = String(meta.domain || 'general-engineering');
      const bodyMarkdown = stripLeadingTitleAndLead(autoMarkdown, title, description);

      const provenance = (Array.isArray(meta.provenance) ? meta.provenance : [])
        .filter((p) => p && typeof p === 'object')
        .map((p) => {
          const sourceId = String(p.source_id || '');
          const asterSlug = sourceId.startsWith('aster:') ? sourceId.slice('aster:'.length) : '';
          const href = asterSlug ? hrefLookup.get(asterSlug) ?? null : null;
          return {
            sourceId,
            title: String(p.title || sourceId),
            date: String(p.date || ''),
            kind: String(p.kind || ''),
            ...(href ? { href } : {}),
          };
        });

      const outgoingIds = [];
      const seenOut = new Set();
      for (const m of autoMarkdown.matchAll(WIKILINK_RE)) {
        const target = m[1].trim();
        if (target && target !== id && !seenOut.has(target)) {
          seenOut.add(target);
          outgoingIds.push(target);
        }
      }

      cards.push({
        id,
        slug,
        type: pageType,
        title,
        description,
        domain,
        domainLabel: DOMAIN_LABELS[domain] ?? domain,
        tags: Array.isArray(meta.tags) ? meta.tags.map(String) : [],
        status: String(meta.status || 'active'),
        updatedAt: String(meta.source_latest_at || meta.updated_at || ''),
        sourcesCount: Number(meta.sources_count || provenance.length),
        managedBy: String(meta.managed_by || 'auto'),
        hasHumanNotes: humanNotes.length > 0,
        humanNotes,
        bodyMarkdown,
        outgoingIds,
        provenance,
      });
    }
  }

  const validIds = new Set(cards.map((c) => c.id));
  for (const c of cards) {
    c.outgoingIds = c.outgoingIds.filter((tid) => validIds.has(tid));
  }

  let edges = [];
  if (existsSync(graphPath)) {
    const rawGraph = JSON.parse(readFileSync(graphPath, 'utf8'));
    edges = (rawGraph.edges ?? [])
      .filter((e) => validIds.has(e.source) && validIds.has(e.target) && e.source !== e.target)
      .map((e) => ({
        source: String(e.source),
        target: String(e.target),
        relation: String(e.relation || 'relates_to'),
        weight: Number(e.weight || 1),
      }));
  }

  if (edges.length === 0) {
    const seenEdge = new Set();
    for (const c of cards) {
      for (const target of c.outgoingIds) {
        const key = `${c.id}->${target}`;
        if (!seenEdge.has(key)) {
          seenEdge.add(key);
          edges.push({ source: c.id, target, relation: 'relates_to', weight: 1.5 });
        }
      }
    }
  }

  const latestDate = cards
    .map((c) => c.updatedAt)
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort()
    .at(-1) ?? new Date().toISOString().slice(0, 10);

  return {
    version: 1,
    syncedAt: latestDate,
    inspiration: {
      name: '思源笔记 (SiYuan)',
      url: 'https://github.com/siyuan-note/siyuan',
    },
    cards,
    edges,
  };
}

export function validateWikiDataset(dataset) {
  const errors = [];
  if (!dataset || typeof dataset !== 'object') {
    return { valid: false, errors: ['Dataset must be an object'] };
  }
  const cards = Array.isArray(dataset.cards) ? dataset.cards : [];
  const edges = Array.isArray(dataset.edges) ? dataset.edges : [];
  if (cards.length === 0) {
    errors.push('Dataset must contain at least one wiki card');
  }

  const ids = new Set();
  for (const card of cards) {
    if (!card.id || !card.title) {
      errors.push(`Card missing id or title: ${JSON.stringify(card).slice(0, 80)}`);
      continue;
    }
    if (ids.has(card.id)) errors.push(`Duplicate card id: ${card.id}`);
    ids.add(card.id);
    const leaks = findWikiLeaks(`${card.title}\n${card.description}\n${card.bodyMarkdown}\n${card.humanNotes}`);
    for (const lk of leaks) {
      errors.push(`Potential sensitive leak (${lk.rule}) in ${card.id}: ${lk.match}`);
    }
  }

  for (const card of cards) {
    for (const target of card.outgoingIds ?? []) {
      if (!ids.has(target)) errors.push(`Broken outgoing link ${card.id} -> ${target}`);
    }
  }
  for (const edge of edges) {
    if (!ids.has(edge.source) || !ids.has(edge.target)) {
      errors.push(`Broken graph edge: ${edge.source} -> ${edge.target}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

function main(argv = process.argv.slice(2)) {
  const validateOnly = argv.includes('--validate');
  const sourceIdx = argv.indexOf('--source');
  const sourceArg = sourceIdx >= 0 ? argv[sourceIdx + 1] : process.env.WIKI_SOURCE_DIR || DEFAULT_SOURCE_DIR;
  const outIdx = argv.indexOf('--out');
  const outPath = resolve(outIdx >= 0 ? argv[outIdx + 1] : DEFAULT_OUTPUT_PATH);

  if (validateOnly) {
    if (!existsSync(outPath)) {
      console.error(`Wiki dataset missing: ${outPath}`);
      process.exit(1);
    }
    const dataset = JSON.parse(readFileSync(outPath, 'utf8'));
    const result = validateWikiDataset(dataset);
    if (!result.valid) {
      for (const err of result.errors) console.error(`Wiki validation error: ${err}`);
      process.exit(1);
    }
    console.log(`Wiki dataset valid: ${dataset.cards.length} cards, ${dataset.edges.length} edges (0 leaks, 0 broken links)`);
    return;
  }

  const sourceDir = resolve(sourceArg);
  const dataset = buildWikiDatasetFromLocalVault(sourceDir, {
    publicContentPath: resolve(DEFAULT_PUBLIC_CONTENT_PATH),
  });
  const check = validateWikiDataset(dataset);
  if (!check.valid) {
    for (const err of check.errors) console.error(`Wiki sync blocked: ${err}`);
    process.exit(1);
  }
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, `${JSON.stringify(dataset, null, 2)}\n`, 'utf8');
  console.log(`Synced ${dataset.cards.length} cards & ${dataset.edges.length} edges -> ${outPath}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
