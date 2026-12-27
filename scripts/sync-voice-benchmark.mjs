import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  COMPARABLE_METRIC_KEYS,
  computeEditionDiff,
  validateBenchmarkDataset as sharedValidateBenchmarkDataset,
} from '../packages/shared/src/voice-benchmark-core.js';

const defaultSnapshotsPath = 'apps/web/content/voice-benchmark/snapshots.json';
const defaultPublicContentPath = 'apps/web/content/public-content.json';
const defaultPublicDir = 'apps/web/public';

const METRIC_LABELS = {
  ttfaSec: 'TTFA',
  costUsdPerHour: '成本',
  reasoningBba: 'BBA 推理',
  agenticTask: '任务完成',
  compositeIndex: '综合指数',
  arenaElo: 'Arena Elo',
};

function formatSummaryDelta(key, value) {
  const sign = value > 0 ? '+' : '-';
  const abs = Math.abs(value);
  if (key === 'costUsdPerHour') return `${METRIC_LABELS[key]}: ${sign}$${abs.toFixed(2)}/h`;
  if (key === 'ttfaSec') return `${METRIC_LABELS[key]}: ${sign}${abs.toFixed(2)}s`;
  if (key === 'arenaElo') return `${METRIC_LABELS[key]}: ${sign}${Math.round(abs)}`;
  return `${METRIC_LABELS[key] ?? key}: ${sign}${abs}`;
}

export function createEditionCsvReader(publicDir = defaultPublicDir) {
  return (edition) => {
    if (!edition?.downloadsBasePath) return null;
    const relativeBase = edition.downloadsBasePath.replace(/^\/+/, '');
    const baseDir = join(publicDir, relativeBase);
    const s2sPath = join(baseDir, 'speech-to-speech.csv');
    const arenaPath = join(baseDir, 'speech-agent-arena.csv');
    const result = {};
    if (existsSync(s2sPath)) result.s2sCsv = readFileSync(s2sPath, 'utf8');
    if (existsSync(arenaPath)) result.arenaCsv = readFileSync(arenaPath, 'utf8');
    return Object.keys(result).length > 0 ? result : null;
  };
}

export function validateBenchmarkDataset(dataset, options = {}) {
  const readEditionCsvs =
    options.readEditionCsvs !== undefined
      ? options.readEditionCsvs
      : options.publicDir
        ? createEditionCsvReader(options.publicDir)
        : null;

  return sharedValidateBenchmarkDataset(dataset, {
    ...options,
    readEditionCsvs,
  });
}

export function buildBiweeklySummary(dataset) {
  const editions = dataset.editions ?? [];
  if (editions.length === 0) {
    return {
      latestEditionId: null,
      previousEditionId: null,
      comparability: null,
      added: [],
      removed: [],
      metricChanges: [],
      markdown: 'No editions found.',
    };
  }

  const latest = editions.at(-1);
  const previous = editions.length > 1 ? editions.at(-2) : null;
  const diff = computeEditionDiff(latest, previous);

  const added = latest.entries
    .filter((entry) => diff.addedIds.has(entry.id))
    .map((entry) => ({
      id: entry.id,
      name: entry.name,
      provider: entry.provider,
      track: entry.track,
      ttfaSec: entry.metrics.ttfaSec,
      costUsdPerHour: entry.metrics.costUsdPerHour,
      highlight: entry.highlights?.[0] ?? null,
    }));

  const removed = diff.removedEntries.map((entry) => ({
    id: entry.id,
    name: entry.name,
    provider: entry.provider,
  }));

  const metricChanges = diff.metricChanges;
  const blockedMetrics = COMPARABLE_METRIC_KEYS.filter((key) => diff.comparability[key] === false);

  const lines = [
    `# Voice Benchmark 双周变化摘要 · ${latest.editionId}（${latest.periodLabel}）`,
    '',
    `- 关联文章：\`/posts/${latest.articleSlug}\`（${latest.articleTitle}）`,
    `- 收录规模：本期 **${latest.entries.length}** 条${previous ? `（上期 ${previous.editionId} 为 ${previous.entries.length} 条）` : ''}`,
    `- 变更统计：新增 **${added.length}** 项，移除 **${removed.length}** 项，可比数值变动 **${metricChanges.length}** 项`,
  ];

  if (latest.comparabilityNotice) {
    lines.push(`- 口径提醒：${latest.comparabilityNotice}`);
  }

  if (blockedMetrics.length > 0) {
    const blockedNotes = blockedMetrics
      .map((key) => `${METRIC_LABELS[key] ?? key}${diff.comparability.reasons[key] ? `（${diff.comparability.reasons[key]}）` : ''}`)
      .join('；');
    lines.push(`- 已自动屏蔽不可比维度：${blockedNotes}`);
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
    lines.push('', '## 同模型可比数值变动');
    for (const item of metricChanges.slice(0, 12)) {
      const parts = Object.entries(item.deltas).map(([k, v]) => formatSummaryDelta(k, v));
      lines.push(`- **${item.name}**：${parts.join('，')}`);
    }
    if (metricChanges.length > 12) {
      lines.push(`- ... 另有 ${metricChanges.length - 12} 项数值变动`);
    }
  }

  return {
    latestEditionId: latest.editionId,
    previousEditionId: previous?.editionId ?? null,
    comparability: diff.comparability,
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
      highlights: [...(entry.highlights ?? [])],
      observedDate: editionId,
    }));

  return {
    editionId,
    periodLabel,
    publishedAt: editionId,
    articleSlug,
    articleTitle: `${editionId.slice(0, 4)} 年 ${Number(editionId.slice(5, 7))} 月 Voice 模型对比（${periodLabel}）`,
    comparability: {
      compositeIndex: true,
      reasoningBba: true,
      agenticTask: true,
      arenaElo: true,
      ttfaSec: true,
      costUsdPerHour: true,
      reasons: {},
    },
    comparabilityNotice: '草稿待核验：请核对 Artificial Analysis 与 Speech Agent Arena 是否发生评分口径或重拟合变化，并更新 comparability 布尔位。',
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
    skipCsvCheck: false,
    scaffoldEdition: null,
    periodLabel: null,
    articleSlug: null,
    snapshotsPath: defaultSnapshotsPath,
    publicContentPath: defaultPublicContentPath,
    publicDir: defaultPublicDir,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--validate') args.validate = true;
    else if (token === '--summary') args.summary = true;
    else if (token === '--json') args.json = true;
    else if (token === '--write') args.write = true;
    else if (token === '--skip-csv-check') args.skipCsvCheck = true;
    else if (token === '--scaffold-edition') args.scaffoldEdition = argv[++i] ?? null;
    else if (token === '--period') args.periodLabel = argv[++i] ?? null;
    else if (token === '--article-slug') args.articleSlug = argv[++i] ?? null;
    else if (token === '--snapshots') args.snapshotsPath = argv[++i] ?? defaultSnapshotsPath;
    else if (token === '--public-content') args.publicContentPath = argv[++i] ?? defaultPublicContentPath;
    else if (token === '--public-dir') args.publicDir = argv[++i] ?? defaultPublicDir;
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
  const result = validateBenchmarkDataset(dataset, {
    publishedSlugs,
    publicDir: args.skipCsvCheck ? null : args.publicDir,
  });
  if (!result.valid) {
    for (const err of result.errors) {
      console.error(`Voice benchmark validation error: ${err}`);
    }
    return 1;
  }

  console.log(
    `Voice benchmark validation passed (${result.stats.editionCount} editions, latest ${result.stats.latestEditionId} with ${result.stats.latestEntryCount} entries, CSV reconciled)`,
  );
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exit(runCli());
}
