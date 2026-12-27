import { readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

import type { VoiceBenchmarkDataset } from './voice-benchmark';

const defaultSnapshotsPath = join(process.cwd(), 'content', 'voice-benchmark', 'snapshots.json');

interface CacheEntry {
  mtimeMs: number;
  size: number;
  dataset: VoiceBenchmarkDataset;
}

const datasetCache = new Map<string, CacheEntry>();

export function loadVoiceBenchmarkDataset(filePath = defaultSnapshotsPath): VoiceBenchmarkDataset {
  const resolvedPath = resolve(filePath);
  const stat = statSync(resolvedPath);
  const cached = datasetCache.get(resolvedPath);

  if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) {
    return cached.dataset;
  }

  const parsed = JSON.parse(readFileSync(resolvedPath, 'utf8')) as VoiceBenchmarkDataset;
  datasetCache.set(resolvedPath, {
    mtimeMs: stat.mtimeMs,
    size: stat.size,
    dataset: parsed,
  });
  return parsed;
}

export function clearVoiceBenchmarkCache(): void {
  datasetCache.clear();
}
