export const VOICE_MODEL_TRACKS = ['realtime', 'asr', 'tts'];
export const VOICE_DEPLOYMENT_TYPES = ['closed-api', 'managed-agent', 'open-weights'];
export const VOICE_EVIDENCE_TIERS = ['third-party-aa', 'arena-human', 'vendor-self-test', 'academic-bench'];

export const NON_NEGATIVE_METRIC_KEYS = [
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

export const COMPARABLE_METRIC_KEYS = [
  'compositeIndex',
  'reasoningBba',
  'agenticTask',
  'arenaElo',
  'ttfaSec',
  'costUsdPerHour',
];

export const DEFAULT_COMPARABILITY = Object.freeze({
  compositeIndex: true,
  reasoningBba: true,
  agenticTask: true,
  arenaElo: true,
  ttfaSec: true,
  costUsdPerHour: true,
  reasons: Object.freeze({}),
});

const validTracks = new Set(VOICE_MODEL_TRACKS);
const validDeployments = new Set(VOICE_DEPLOYMENT_TYPES);
const validEvidenceTiers = new Set(VOICE_EVIDENCE_TIERS);
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Resolves explicit data-driven comparability metadata for an edition.
 * Defaults missing keys conservatively to `true` only when `comparability` is absent
 * in synthetic fixtures; production validation strictly requires all keys.
 */
export function resolveEditionComparability(edition) {
  const raw = edition?.comparability;
  if (!raw || typeof raw !== 'object') {
    return {
      compositeIndex: true,
      reasoningBba: true,
      agenticTask: true,
      arenaElo: true,
      ttfaSec: true,
      costUsdPerHour: true,
      reasons: {},
    };
  }
  const reasons = {};
  if (raw.reasons && typeof raw.reasons === 'object') {
    for (const key of COMPARABLE_METRIC_KEYS) {
      if (typeof raw.reasons[key] === 'string' && raw.reasons[key].trim().length > 0) {
        reasons[key] = raw.reasons[key].trim();
      }
    }
  }
  return {
    compositeIndex: raw.compositeIndex !== false,
    reasoningBba: raw.reasoningBba !== false,
    agenticTask: raw.agenticTask !== false,
    arenaElo: raw.arenaElo !== false,
    ttfaSec: raw.ttfaSec !== false,
    costUsdPerHour: raw.costUsdPerHour !== false,
    reasons,
  };
}

export function formatComparabilitySummary(comparability) {
  const blocked = COMPARABLE_METRIC_KEYS.filter((key) => comparability[key] === false);
  if (blocked.length === 0) return null;
  const reasonTexts = blocked
    .map((key) => comparability.reasons?.[key])
    .filter((text) => typeof text === 'string' && text.length > 0);
  if (reasonTexts.length > 0) {
    return reasonTexts.join('；');
  }
  return `本期以下指标存在口径变化，暂不计算跨期涨跌：${blocked.join(', ')}`;
}

function diffNum(a, b, threshold = 0.005) {
  if (typeof a !== 'number' || typeof b !== 'number') return null;
  const delta = Number((b - a).toFixed(3));
  return Math.abs(delta) >= threshold ? delta : null;
}

/**
 * Computes edition-over-edition diffs strictly governed by `current.comparability`.
 * Shared between Next.js UI and CLI summary generator to guarantee zero drift.
 */
export function computeEditionDiff(current, previous) {
  const comparability = resolveEditionComparability(current);
  const comparabilityWarning = formatComparabilitySummary(comparability);
  const addedIds = new Set();
  const byId = new Map();
  const metricChanges = [];

  if (!previous) {
    for (const entry of current.entries) {
      byId.set(entry.id, {
        id: entry.id,
        name: entry.name,
        provider: entry.provider,
        isNew: false,
        ttfaDeltaSec: null,
        costDeltaUsd: null,
        reasoningDelta: null,
        agenticDelta: null,
        indexDelta: null,
        eloDelta: null,
        comparabilityWarning: null,
      });
    }
    return {
      currentEditionId: current.editionId,
      previousEditionId: null,
      comparability,
      comparabilityWarning,
      addedIds,
      removedEntries: [],
      byId,
      metricChanges,
      changedCount: 0,
      eloComparable: comparability.arenaElo,
      indexComparable: comparability.compositeIndex,
      reasoningComparable: comparability.reasoningBba,
      agenticComparable: comparability.agenticTask,
      ttfaComparable: comparability.ttfaSec,
      costComparable: comparability.costUsdPerHour,
    };
  }

  const prevMap = new Map(previous.entries.map((entry) => [entry.id, entry]));
  const currMap = new Map(current.entries.map((entry) => [entry.id, entry]));
  const removedEntries = previous.entries.filter((entry) => !currMap.has(entry.id));

  let changedCount = 0;

  for (const curr of current.entries) {
    const prev = prevMap.get(curr.id);
    if (!prev) {
      addedIds.add(curr.id);
      byId.set(curr.id, {
        id: curr.id,
        name: curr.name,
        provider: curr.provider,
        isNew: true,
        ttfaDeltaSec: null,
        costDeltaUsd: null,
        reasoningDelta: null,
        agenticDelta: null,
        indexDelta: null,
        eloDelta: null,
        comparabilityWarning: null,
      });
      continue;
    }

    const ttfaDeltaSec = comparability.ttfaSec ? diffNum(prev.metrics.ttfaSec, curr.metrics.ttfaSec, 0.005) : null;
    const costDeltaUsd = comparability.costUsdPerHour ? diffNum(prev.metrics.costUsdPerHour, curr.metrics.costUsdPerHour, 0.005) : null;
    const reasoningDelta = comparability.reasoningBba ? diffNum(prev.metrics.reasoningBba, curr.metrics.reasoningBba, 0.15) : null;
    const agenticDelta = comparability.agenticTask ? diffNum(prev.metrics.agenticTask, curr.metrics.agenticTask, 0.1) : null;
    const indexDelta = comparability.compositeIndex ? diffNum(prev.metrics.compositeIndex, curr.metrics.compositeIndex, 0.1) : null;
    const eloDelta = comparability.arenaElo ? diffNum(prev.metrics.arenaElo, curr.metrics.arenaElo, 1) : null;

    const deltas = {};
    if (ttfaDeltaSec !== null) deltas.ttfaSec = ttfaDeltaSec;
    if (costDeltaUsd !== null) deltas.costUsdPerHour = costDeltaUsd;
    if (reasoningDelta !== null) deltas.reasoningBba = reasoningDelta;
    if (agenticDelta !== null) deltas.agenticTask = agenticDelta;
    if (indexDelta !== null) deltas.compositeIndex = indexDelta;
    if (eloDelta !== null) deltas.arenaElo = eloDelta;

    const hasChange = Object.keys(deltas).length > 0;
    if (hasChange) {
      changedCount += 1;
      metricChanges.push({
        id: curr.id,
        name: curr.name,
        provider: curr.provider,
        deltas,
      });
    }

    byId.set(curr.id, {
      id: curr.id,
      name: curr.name,
      provider: curr.provider,
      isNew: false,
      ttfaDeltaSec,
      costDeltaUsd,
      reasoningDelta,
      agenticDelta,
      indexDelta,
      eloDelta,
      comparabilityWarning,
    });
  }

  return {
    currentEditionId: current.editionId,
    previousEditionId: previous.editionId,
    comparability,
    comparabilityWarning,
    addedIds,
    removedEntries,
    byId,
    metricChanges,
    changedCount,
    eloComparable: comparability.arenaElo,
    indexComparable: comparability.compositeIndex,
    reasoningComparable: comparability.reasoningBba,
    agenticComparable: comparability.agenticTask,
    ttfaComparable: comparability.ttfaSec,
    costComparable: comparability.costUsdPerHour,
  };
}

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

export function parseCsvRows(csvText) {
  const trimmed = String(csvText ?? '').replace(/^\uFEFF/, '').trim();
  if (!trimmed) return [];
  const lines = trimmed.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0]).map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    const row = {};
    for (let i = 0; i < headers.length; i += 1) {
      row[headers[i]] = (values[i] ?? '').trim();
    }
    return row;
  });
}

function parseOptionalNumber(raw) {
  if (raw === undefined || raw === null || raw === '') return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Reconciles a snapshot edition against its raw `speech-to-speech.csv` and `speech-agent-arena.csv` files.
 */
export function reconcileEditionWithCsvs(edition, csvFiles = {}) {
  const errors = [];
  const prefix = `editions (${edition?.editionId ?? 'unknown'}) CSV reconciliation`;
  const byName = new Map((edition?.entries ?? []).map((entry) => [entry.name, entry]));

  if (typeof csvFiles.s2sCsv === 'string') {
    const rows = parseCsvRows(csvFiles.s2sCsv);
    for (const row of rows) {
      const modelName = row.model;
      if (!modelName) continue;
      const entry = byName.get(modelName);
      if (!entry) {
        errors.push(`${prefix}: missing speech-to-speech.csv model "${modelName}"`);
        continue;
      }
      const csvCost = parseOptionalNumber(row.cost);
      const checks = [
        ['compositeIndex', parseOptionalNumber(row.index), 0.01],
        ['reasoningBba', parseOptionalNumber(row.reasoning), Number.isInteger(parseOptionalNumber(row.reasoning)) && entry.notes?.includes('整数') ? 0.5 : 0.01],
        ['dynamics', parseOptionalNumber(row.dynamics), 0.01],
        ['agenticTask', parseOptionalNumber(row.agentic), 0.01],
        ['ttfaSec', parseOptionalNumber(row.ttfa), 0.01],
        ['costUsdPerHour', csvCost === 0 ? null : csvCost, 0.01],
      ];
      for (const [metricKey, expected, tol] of checks) {
        if (expected === null) continue;
        const actual = entry.metrics?.[metricKey];
        if (typeof actual !== 'number' || Math.abs(actual - expected) > tol) {
          errors.push(
            `${prefix}: "${modelName}" metric "${metricKey}" mismatch (csv=${expected}, json=${String(actual)})`,
          );
        }
      }
    }
  }

  if (typeof csvFiles.arenaCsv === 'string') {
    const rows = parseCsvRows(csvFiles.arenaCsv);
    for (const row of rows) {
      const modelName = row.model;
      if (!modelName) continue;
      const entry = byName.get(modelName);
      if (!entry) {
        errors.push(`${prefix}: missing speech-agent-arena.csv model "${modelName}"`);
        continue;
      }
      const expectedElo = parseOptionalNumber(row.elo);
      if (expectedElo !== null && entry.metrics?.arenaElo !== expectedElo) {
        errors.push(
          `${prefix}: "${modelName}" arenaElo mismatch (csv=${expectedElo}, json=${String(entry.metrics?.arenaElo)})`,
        );
      }
      const expectedSuccess = parseOptionalNumber(row.success);
      if (expectedSuccess !== null) {
        const actualSuccess = entry.metrics?.arenaSuccess;
        if (typeof actualSuccess !== 'number' || Math.abs(actualSuccess - expectedSuccess) > 0.01) {
          errors.push(
            `${prefix}: "${modelName}" arenaSuccess mismatch (csv=${expectedSuccess}, json=${String(actualSuccess)})`,
          );
        }
      }
      const expectedLow = parseOptionalNumber(row.elo_ci_low);
      const expectedHigh = parseOptionalNumber(row.elo_ci_high);
      if (expectedLow !== null && expectedHigh !== null) {
        const ci = entry.metrics?.arenaEloCi;
        if (!Array.isArray(ci) || ci[0] !== expectedLow || ci[1] !== expectedHigh) {
          errors.push(
            `${prefix}: "${modelName}" arenaEloCi mismatch (csv=[${expectedLow},${expectedHigh}], json=${JSON.stringify(ci)})`,
          );
        }
      }
    }
  }

  return errors;
}

export function validateBenchmarkDataset(dataset, options = {}) {
  const errors = [];
  const publishedSlugs = options.publishedSlugs ?? null;
  const readEditionCsvs = options.readEditionCsvs ?? null;

  if (!dataset || typeof dataset !== 'object') {
    return { valid: false, errors: ['Dataset root must be a JSON object'] };
  }

  if (dataset.schemaVersion !== 1) {
    errors.push(`Unsupported schemaVersion: ${String(dataset.schemaVersion)}`);
  }

  if (!datePattern.test(dataset.updatedAt ?? '')) {
    errors.push(`updatedAt must match YYYY-MM-DD, got "${String(dataset.updatedAt)}"`);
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

    if (!datePattern.test(edition.editionId ?? '')) {
      errors.push(`${prefix}: editionId must match YYYY-MM-DD`);
    } else if (previousEditionId && edition.editionId <= previousEditionId) {
      errors.push(`${prefix}: editionId must be strictly monotonically increasing after ${previousEditionId}`);
    }
    previousEditionId = edition.editionId ?? previousEditionId;

    if (!edition.periodLabel || typeof edition.periodLabel !== 'string') {
      errors.push(`${prefix}: periodLabel is required`);
    }
    if (!datePattern.test(edition.publishedAt ?? '')) {
      errors.push(`${prefix}: publishedAt must match YYYY-MM-DD`);
    }
    if (!edition.articleSlug || typeof edition.articleSlug !== 'string') {
      errors.push(`${prefix}: articleSlug is required`);
    } else if (publishedSlugs && !publishedSlugs.has(edition.articleSlug)) {
      errors.push(`${prefix}: articleSlug "${edition.articleSlug}" does not exist in public-content.json`);
    }

    if (!edition.comparability || typeof edition.comparability !== 'object') {
      errors.push(`${prefix}: comparability object is required`);
    } else {
      for (const key of COMPARABLE_METRIC_KEYS) {
        if (typeof edition.comparability[key] !== 'boolean') {
          errors.push(`${prefix}: comparability.${key} must be a boolean`);
        } else if (
          edition.comparability[key] === false &&
          (!edition.comparability.reasons ||
            typeof edition.comparability.reasons[key] !== 'string' ||
            edition.comparability.reasons[key].trim().length === 0)
        ) {
          errors.push(`${prefix}: comparability.reasons.${key} must explain why "${key}" is non-comparable`);
        }
      }
      if (edition.comparability.reasons !== undefined && (typeof edition.comparability.reasons !== 'object' || edition.comparability.reasons === null || Array.isArray(edition.comparability.reasons))) {
        errors.push(`${prefix}: comparability.reasons must be a plain object`);
      }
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
      if (typeof entry.openSource !== 'boolean') {
        errors.push(`${ePrefix}: openSource must be a boolean`);
      }
      if (typeof entry.chineseOptimized !== 'boolean') {
        errors.push(`${ePrefix}: chineseOptimized must be a boolean`);
      }
      if (entry.toolCalling !== null && typeof entry.toolCalling !== 'boolean') {
        errors.push(`${ePrefix}: toolCalling must be a boolean or null`);
      }
      if (!Array.isArray(entry.highlights) || entry.highlights.some((h) => typeof h !== 'string' || h.trim().length === 0)) {
        errors.push(`${ePrefix}: highlights must be an array of non-empty strings`);
      }
      if (!datePattern.test(entry.observedDate ?? '')) {
        errors.push(`${ePrefix}: observedDate must match YYYY-MM-DD`);
      }
      if (!entry.sourceUrl || !/^https?:\/\//i.test(entry.sourceUrl)) {
        errors.push(`${ePrefix}: sourceUrl must be a valid http(s) URL`);
      }
      if (!entry.metrics || typeof entry.metrics !== 'object') {
        errors.push(`${ePrefix}: metrics object is required`);
        continue;
      }

      for (const key of NON_NEGATIVE_METRIC_KEYS) {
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

    if (typeof readEditionCsvs === 'function') {
      const csvFiles = readEditionCsvs(edition);
      if (csvFiles) {
        errors.push(...reconcileEditionWithCsvs(edition, csvFiles));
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
