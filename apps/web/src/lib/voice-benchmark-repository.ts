import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { VoiceBenchmarkDataset } from './voice-benchmark';

const defaultSnapshotsPath = join(process.cwd(), 'content', 'voice-benchmark', 'snapshots.json');

export function loadVoiceBenchmarkDataset(filePath = defaultSnapshotsPath): VoiceBenchmarkDataset {
  return JSON.parse(readFileSync(filePath, 'utf8')) as VoiceBenchmarkDataset;
}
