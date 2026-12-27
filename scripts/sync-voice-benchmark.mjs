import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const defaultSnapshotsPath = 'apps/web/content/voice-benchmark/snapshots.json';
const defaultPublicContentPath = 'apps/web/content/public-content.json';

const validTracks = new Set(['realtime', 'asr', 'tts']);
const validDeployments = new Set(['closed-api', 'managed-agent', 'open-weights']);
const validEvidenceTiers = new Set(['third-party-aa', 'arena-human', 'vendor-self-test', 'academic-bench']);
const nonNegativeMetrics = [
  'compositeIndex',
  'reasoningBba',
  'agenticTask',
  'tauVoice2',
  'dynamics',
  'ttfaSec',
  'interruptStopSec',
  'costUsdPerHour',
  'arenaElo',
  'arenaSuccess',
  'chineseExpressionF1',
  'sideTalkResponseRate',
];

export function validateBenchmarkDataset(dataset, options = {}) {
  const errors = [];
  const publishedSlugs = options.publishedSlugs ?? null;

  if (!dataset || typeof dataset !== 'object') {
    return { valid: false, errors: ['Dataset root must be a JSON object'] };
  }

  if (dataset.schemaVersion !== 1) {
    errors.push(`Unsupported schemaVersion: ${String(dataset.schemaVersion)}`);
  }

  if (!dataset.methodology || !Array.isArray(dataset.methodology.principles) || dataset.methodology.principles.length === 0) {
    errors.push('Dataset methodology.principles must be a non-empty array');
  }

  if (!Array.isArray(dataset.editions) || dataset.editions.length === 0) {
    errors.push('Dataset editions must be a non-empty array');
    return { valid: false, errors };
  }

  let previousEditionId = null;

  for (let i = 0; i < dataset.editions.length; i += 1) {
    const edition = dataset.editions[i];
    const prefix = `editions[${i}] (${edition?.editionId ?? 'unknown'})`;

    if (!edition || typeof edition !== 'object') {
      errors.push(`${prefix}: edition must be an object`);
      continue;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(edition.editionId ?? '')) {
      errors.push(`${prefix}: editionId must match YYYY-MM-DD`);
    } else if (previousEditionId && edition.editionId <= previousEditionId) {
      errors.push(`${prefix}: editionId must be strictly monotonically increasing after ${previousEditionId}`);
    }
    previousEditionId = edition.editionId ?? previousEditionId;

    if (!edition.periodLabel || typeof edition.periodLabel !== 'string') {
      errors.push(`${prefix}: periodLabel is required`);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(edition.publishedAt ?? '')) {
      errors.push(`${prefix}: publishedAt must match YYYY-MM-DD`);
    }
    if (!edition.articleSlug || typeof edition.articleSlug !== 'string') {
      errors.push(`${prefix}: articleSlug is required`);
    } else if (publishedSlugs && !publishedSlugs.has(edition.articleSlug)) {
      errors.push(`${prefix}: articleSlug "${edition.articleSlug}" does not exist in public-content.json`);
    }

    if (!Array.isArray(edition.entries) || edition.entries.length === 0) {
      errors.push(`${prefix}: entries must be a non-empty array`);
      continue;
    }

    const seenIds = new Set();

    for (let j = 0; j < edition.entries.length; j += 1) {
      const entry = edition.entries[j];
      const ePrefix = `${prefix}.entries[${j}] (${entry?.id ?? 'unknown'})`;

      if (!entry.id || typeof entry.id !== 'string' || !/^[a-z0-9-]+$/.test(entry.id)) {
        errors.push(`${ePrefix}: id must be lowercase kebab-case`);
      } else if (seenIds.has(entry.id)) {
        errors.push(`${ePrefix}: duplicate entry id "${entry.id}" inside edition`);
      } else {
        seenIds.add(entry.id);
      }

      if (!entry.name || !entry.provider) {
        errors.push(`${ePrefix}: name and provider are required`);
      }
      if (!validTracks.has(entry.track)) {
        errors.push(`${ePrefix}: invalid track "${entry.track}"`);
      }
      if (!validDeployments.has(entry.deployment)) {
        errors.push(`${ePrefix}: invalid deployment "${entry.deployment}"`);
      }
      if (!validEvidenceTiers.has(entry.evidenceTier)) {
        errors.push(`${ePrefix}: invalid evidenceTier "${entry.evidenceTier}"`);
      }
      if (!entry.sourceUrl || !/^https?:\/\//i.test(entry.sourceUrl)) {
        errors.push(`${ePrefix}: sourceUrl must be a valid http(s) URL`);
      }
      if (!entry.metrics || typeof entry.metrics !== 'object') {
        errors.push(`${ePrefix}: metrics object is required`);
        continue;
      }

      for (const key of nonNegativeMetrics) {
        const val = entry.metrics[key];
        if (val !== null && val !== undefined) {
          if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
            errors.push(`${ePrefix}: metric "${key}" must be a non-negative finite number or null`);
          }
        }
      }

      if (entry.metrics.costUsdPerHour === 0) {
        errors.push(`${ePrefix}: costUsdPerHour must not be 0 (unverified $0.00 placeholders must be stored as null with a note)`);
      }

      if (entry.metrics.arenaEloCi !== null) {
        const ci = entry.metrics.arenaEloCi;
        if (!Array.isArray(ci) || ci.length !== 2 || typeof ci[0] !== 'number' || typeof ci[1] !== 'number' || ci[0] > ci[1]) {
          errors.push(`${ePrefix}: arenaEloCi must be [low, high] numeric tuple or null`);
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    stats: {
      editionCount: dataset.editions.length,
      latestEditionId: dataset.editions.at(-1)?.editionId ?? null,
      latestEntryCount: dataset.editions.at(-1)?.entries?.length ?? 0,
    },
  };
}

export function buildBiweeklySummary(dataset) {
  const editions = dataset.editions ?? [];
  if (editions.length === 0) {
    return { latestEditionId: null, previousEditionId: null, added: [], removed: [], metricChanges: [], markdown: 'No editions found.' };
  }

  const latest = editions.at(-1);
  const previous = editions.length > 1 ? editions.at(-2) : null;
  const prevById = new Map((previous?.entries ?? []).map((entry) => [entry.id, entry]));
  const currById = new Map(latest.entries.map((entry) => [entry.id, entry]));

  const added = latest.entries
    .filter((entry) => !prevById.has(entry.id))
    .map((entry) => ({
      id: entry.id,
      name: entry.name,
      provider: entry.provider,
      track: entry.track,
      ttfaSec: entry.metrics.ttfaSec,
      costUsdPerHour: entry.metrics.costUsdPerHour,
      highlight: entry.highlights?.[0] ?? null,
    }));

  const removed = (previous?.entries ?? [])
    .filter((entry) => !currById.has(entry.id))
    .map((entry) => ({ id: entry.id, name: entry.name, provider: entry.provider }));

  const metricChanges = [];
  for (const curr of latest.entries) {
    const prev = prevById.get(curr.id);
    if (!prev) continue;
    const deltas = {};
    for (const key of ['ttfaSec', 'costUsdPerHour', 'reasoningBba', 'agenticTask', 'compositeIndex', 'arenaElo']) {
      const a = prev.metrics[key];
      const b = curr.metrics[key];
      if (typeof a === 'number' && typeof b === 'number' && Math.abs(b - a) >= 0.005) {
        deltas[key] = Number((b - a).toFixed(3));
      }
    }
    if (Object.keys(deltas).length > 0) {
      metricChanges.push({ id: curr.id, name: curr.name, provider: curr.provider, deltas });
    }
  }

  const lines = [
    `# Voice Benchmark 双周变化摘要 · ${latest.editionId}（${latest.periodLabel}）`,
    '',
    `- 关联文章：\`/posts/${latest.articleSlug}\`（${latest.articleTitle}）`,
    `- 收录规模：本期 **${latest.entries.length}** 条${previous ? `（上期 ${previous.editionId} 为 ${previous.entries.length} 条）` : ''}`,
    `- 变更统计：新增 **${added.length}** 项，移除 **${removed.length}** 项，数值变动 **${metricChanges.length}** 项`,
  ];

  if (latest.comparabilityNotice) {
    lines.push(`- 口径提醒：${latest.comparabilityNotice}`);
  }

  if (added.length > 0) {
    lines.push('', '## 新增模型与配置');
    for (const item of added) {
      const meta = [
        item.provider,
        item.track,
        item.ttfaSec !== null ? `TTFA ${item.ttfaSec}s` : null,
        item.costUsdPerHour !== null ? `$${item.costUsdPerHour}/h` : null,
      ]
        .filter(Boolean)
        .join(' · ');
      lines.push(`- **${item.name}** (${meta})${item.highlight ? ` — ${item.highlight}` : ''}`);
    }
  }

  if (removed.length > 0) {
    lines.push('', '## 较上期移除条目');
    for (const item of removed) {
      lines.push(`- ${item.name} (${item.provider})`);
    }
  }

  if (metricChanges.length > 0) {
    lines.push('', '## 同模型数值变动（请结合口径提醒解读）');
    for (const item of metricChanges.slice(0, 12)) {
      const parts = Object.entries(item.deltas).map(([k, v]) => `${k}: ${v > 0 ? `+${v}` : v}`);
      lines.push(`- **${item.name}**：${parts.join('，')}`);
    }
    if (metricChanges.length > 12) {
      lines.push(`- ... 另有 ${metricChanges.length - 12} 项数值变动`);
    }
  }

  return {
    latestEditionId: latest.editionId,
    previousEditionId: previous?.editionId ?? null,
    added,
    removed,
    metricChanges,
    markdown: `${lines.join('\n')}\n`,
  };
}

export function scaffoldNewEdition(dataset, options) {
  const editionId = options.editionId;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(editionId ?? '')) {
    throw new Error(`Invalid editionId "${editionId}". Expected YYYY-MM-DD.`);
  }

  const latest = dataset.editions?.at(-1);
  if (latest && editionId <= latest.editionId) {
    throw new Error(`New editionId "${editionId}" must be strictly greater than latest "${latest.editionId}".`);
  }

  const compactDate = editionId.replaceAll('-', '');
  const articleSlug = options.articleSlug || `voice-model-comparison-${compactDate}`;
  const periodLabel = options.periodLabel || `${editionId} 双周观察`;

  const carriedEntries = (latest?.entries ?? [])
    .filter((entry) => entry.evidenceTier === 'third-party-aa' || entry.evidenceTier === 'arena-human')
    .map((entry) => ({
      ...entry,
      highlights: [],
      observedDate: editionId,
    }));

  return {
    editionId,
    periodLabel,
    publishedAt: editionId,
    articleSlug,
    articleTitle: `${editionId.slice(0, 4)} 年 ${Number(editionId.slice(5, 7))} 月 Voice 模型对比（${periodLabel}）`,
    comparabilityNotice: '草稿待核验：请核对 Artificial Analysis 与 Speech Agent Arena 是否发生评分口径或重拟合变化。',
    summaryHighlights: ['TODO: 填写本期核心模型发布、延迟/成本变化与口径边界观察'],
    downloadsBasePath: `/downloads/voice-models/${editionId}`,
    entries: carriedEntries,
  };
}

function loadPublishedSlugs(publicContentPath) {
  if (!existsSync(publicContentPath)) return null;
  const raw = JSON.parse(readFileSync(publicContentPath, 'utf8'));
  const items = Array.isArray(raw) ? raw : raw.items ?? [];
  return new Set(items.map((item) => item.slug).filter(Boolean));
}

function parseCliArgs(argv) {
  const args = {
    validate: false,
    summary: false,
    json: false,
    write: false,
    scaffoldEdition: null,
    periodLabel: null,
    articleSlug: null,
    snapshotsPath: defaultSnapshotsPath,
    publicContentPath: defaultPublicContentPath,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--validate') args.validate = true;
    else if (token === '--summary') args.summary = true;
    else if (token === '--json') args.json = true;
    else if (token === '--write') args.write = true;
    else if (token === '--scaffold-edition') args.scaffoldEdition = argv[++i] ?? null;
    else if (token === '--period') args.periodLabel = argv[++i] ?? null;
    else if (token === '--article-slug') args.articleSlug = argv[++i] ?? null;
    else if (token === '--snapshots') args.snapshotsPath = argv[++i] ?? defaultSnapshotsPath;
    else if (token === '--public-content') args.publicContentPath = argv[++i] ?? defaultPublicContentPath;
  }

  return args;
}

export function runCli(argv = process.argv.slice(2)) {
  const args = parseCliArgs(argv);
  const dataset = JSON.parse(readFileSync(args.snapshotsPath, 'utf8'));

  if (args.scaffoldEdition) {
    const draft = scaffoldNewEdition(dataset, {
      editionId: args.scaffoldEdition,
      periodLabel: args.periodLabel,
      articleSlug: args.articleSlug,
    });
    if (args.write) {
      const updated = {
        ...dataset,
        updatedAt: args.scaffoldEdition,
        editions: [...dataset.editions, draft],
      };
      writeFileSync(args.snapshotsPath, `${JSON.stringify(updated, null, 2)}\n`, 'utf8');
      console.log(`Scaffolded edition ${draft.editionId} (${draft.entries.length} carried entries) into ${args.snapshotsPath}`);
    } else {
      console.log(JSON.stringify(draft, null, 2));
    }
    return 0;
  }

  if (args.summary) {
    const summary = buildBiweeklySummary(dataset);
    console.log(args.json ? JSON.stringify(summary, null, 2) : summary.markdown);
    return 0;
  }

  // Default or --validate
  const publishedSlugs = loadPublishedSlugs(args.publicContentPath);
  const result = validateBenchmarkDataset(dataset, { publishedSlugs });
  if (!result.valid) {
    for (const err of result.errors) {
      console.error(`Voice benchmark validation error: ${err}`);
    }
    return 1;
  }

  console.log(
    `Voice benchmark validation passed (${result.stats.editionCount} editions, latest ${result.stats.latestEditionId} with ${result.stats.latestEntryCount} entries)`,
  );
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exit(runCli());
}
