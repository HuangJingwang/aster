import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const AUDIO_EXTENSIONS = new Set(['.mp3', '.m4a', '.wav', '.ogg', '.flac', '.aac']);
const COVER_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
const DEFAULT_COVER = '/images/recommended-shares/zhao-lei-shuqianjie-shaonian.jpg';
const ZHAO_LEI_HINTS = ['赵雷', '署前街', '小行迹', '我记得', '程艾影', '三里屯', '阿卜杜拉', '船长', '少女'];

export function parseAudioFilename(filename) {
  const rawBase = basename(filename, extname(filename)).trim();
  const cleaned = rawBase.replace(/^\d+\s*[.\-_、]\s*/, '').trim();
  const dashSplit = cleaned.split(/\s+[-–—]\s+/);

  if (dashSplit.length >= 2) {
    const first = dashSplit[0].trim();
    const second = dashSplit.slice(1).join(' - ').trim();
    if (first && second) {
      return {
        artist: first,
        title: second,
        album: guessAlbum(first, second),
      };
    }
  }

  const artist = ZHAO_LEI_HINTS.some((hint) => cleaned.includes(hint)) ? '赵雷' : 'Aster.H 歌单';
  return {
    title: cleaned || '未命名曲目',
    artist,
    album: guessAlbum(artist, cleaned),
  };
}

function guessAlbum(artist, title) {
  const combined = `${artist} ${title}`;
  if (ZHAO_LEI_HINTS.some((hint) => combined.includes(hint))) {
    return '署前街少年';
  }
  return '日常歌单';
}

export function buildSafeAudioSlug(filename) {
  const rawExt = extname(filename);
  const ext = rawExt.toLowerCase();
  const base = basename(filename, rawExt).trim();
  const ascii = base
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 56);

  if (ascii && ascii.length >= 3) {
    return `${ascii}${ext}`;
  }

  const hash = createHash('sha1').update(base).digest('hex').slice(0, 10);
  return `track-${hash}${ext}`;
}

export function probeAudioDurationSec(filePath) {
  try {
    const out = execFileSync('afinfo', [filePath], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const match = out.match(/estimated duration:\s*([0-9.]+)\s*sec/i);
    if (match) {
      return Math.round(Number(match[1]));
    }
  } catch {
    // Non-macOS or unsupported codec: try ffprobe next
  }

  try {
    const out = execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    );
    const num = Number(out.trim());
    if (Number.isFinite(num) && num > 0) {
      return Math.round(num);
    }
  } catch {
    // Fallback to 0 (browser metadata resolves duration automatically on load)
  }

  return 0;
}

export function findCoverForSlug(audioDir, slugWithoutExt, artist, title) {
  for (const ext of COVER_EXTENSIONS) {
    const candidate = `${slugWithoutExt}${ext}`;
    if (existsSync(join(audioDir, candidate))) {
      return `/audio/${candidate}`;
    }
  }
  const combined = `${artist} ${title}`;
  if (ZHAO_LEI_HINTS.some((hint) => combined.includes(hint))) {
    return DEFAULT_COVER;
  }
  return DEFAULT_COVER;
}

export function syncMusicPlaylist({
  repoRoot = process.cwd(),
  inputFiles = [],
  now = new Date(),
} = {}) {
  const publicDir = join(repoRoot, 'apps/web/public');
  const audioDir = join(publicDir, 'audio');
  const playlistPath = join(repoRoot, 'apps/web/content/music-playlist.json');

  mkdirSync(audioDir, { recursive: true });

  const existing = existsSync(playlistPath)
    ? JSON.parse(readFileSync(playlistPath, 'utf8'))
    : { updatedAt: '', tracks: [] };
  const existingTracks = Array.isArray(existing.tracks) ? existing.tracks : [];
  const byAudioSrc = new Map(existingTracks.filter((item) => item.audioSrc).map((item) => [item.audioSrc, item]));
  const importedHints = new Map();

  for (const rawFile of inputFiles) {
    const sourcePath = resolve(rawFile);
    if (!existsSync(sourcePath)) {
      throw new Error(`找不到音频文件: ${sourcePath}`);
    }
    const ext = extname(sourcePath).toLowerCase();
    if (!AUDIO_EXTENSIONS.has(ext)) {
      throw new Error(`不支持的音频格式 (${ext}): ${sourcePath}`);
    }
    const safeFilename = buildSafeAudioSlug(basename(sourcePath));
    const destPath = join(audioDir, safeFilename);
    if (resolve(sourcePath) !== resolve(destPath)) {
      copyFileSync(sourcePath, destPath);
    }
    importedHints.set(`/audio/${safeFilename}`, parseAudioFilename(basename(sourcePath)));
  }

  const diskAudioFiles = readdirSync(audioDir)
    .filter((file) => AUDIO_EXTENSIONS.has(extname(file).toLowerCase()) && !file.startsWith('.'))
    .sort((a, b) => a.localeCompare(b));

  const syncedTracks = [];

  for (const filename of diskAudioFiles) {
    const audioSrc = `/audio/${filename}`;
    const fullPath = join(audioDir, filename);
    const slugWithoutExt = basename(filename, extname(filename));
    const prev = byAudioSrc.get(audioSrc);
    const parsed = importedHints.get(audioSrc) ?? parseAudioFilename(filename);
    const durationSec = probeAudioDurationSec(fullPath) || prev?.durationSec || 0;
    const title = prev?.title || parsed.title;
    const artist = prev?.artist || parsed.artist;
    const album = prev?.album || parsed.album;
    const coverSrc = prev?.coverSrc || findCoverForSlug(audioDir, slugWithoutExt, artist, title);

    syncedTracks.push({
      id: prev?.id || slugWithoutExt,
      title,
      artist,
      album,
      coverSrc,
      audioSrc,
      durationSec,
      ...(prev?.note ? { note: prev.note } : {}),
      ...(prev?.externalUrl ? { externalUrl: prev.externalUrl } : {}),
    });
  }

  const retainedExternal = existingTracks.filter((item) => /^https?:\/\//i.test(item.audioSrc ?? ''));
  const finalTracks =
    syncedTracks.length > 0 || retainedExternal.length > 0
      ? [...syncedTracks, ...retainedExternal]
      : existingTracks;

  const output = {
    updatedAt: now.toISOString().slice(0, 10),
    tracks: finalTracks,
  };

  writeFileSync(playlistPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  return { playlistPath, audioDir, trackCount: finalTracks.length, localCount: syncedTracks.length };
}

export function validateMusicPlaylist(repoRoot = process.cwd()) {
  const publicDir = join(repoRoot, 'apps/web/public');
  const playlistPath = join(repoRoot, 'apps/web/content/music-playlist.json');

  if (!existsSync(playlistPath)) {
    throw new Error(`Missing playlist file: ${playlistPath}`);
  }

  const parsed = JSON.parse(readFileSync(playlistPath, 'utf8'));
  if (!parsed || !Array.isArray(parsed.tracks)) {
    throw new Error('music-playlist.json must contain a tracks array');
  }

  let playableCount = 0;
  const seenIds = new Set();

  for (const [index, track] of parsed.tracks.entries()) {
    if (!track.id || !track.title) {
      throw new Error(`Track at index ${index} must have id and title`);
    }
    if (seenIds.has(track.id)) {
      throw new Error(`Duplicate track id: ${track.id}`);
    }
    seenIds.add(track.id);

    if (track.coverSrc && track.coverSrc.startsWith('/')) {
      const coverPath = join(publicDir, track.coverSrc.replace(/^\//, ''));
      if (!existsSync(coverPath)) {
        throw new Error(`Missing cover asset for track "${track.title}": ${track.coverSrc}`);
      }
    }

    if (track.audioSrc) {
      playableCount += 1;
      if (track.audioSrc.startsWith('/')) {
        const audioPath = join(publicDir, track.audioSrc.replace(/^\//, ''));
        if (!existsSync(audioPath)) {
          throw new Error(`Missing audio asset for track "${track.title}": ${track.audioSrc}`);
        }
      }
    }
  }

  return { trackCount: parsed.tracks.length, playableCount };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const args = process.argv.slice(2);
  if (args.includes('--validate')) {
    const result = validateMusicPlaylist();
    console.log(`Music playlist valid (${result.trackCount} tracks, ${result.playableCount} playable audio files)`);
  } else {
    const files = args.filter((arg) => !arg.startsWith('--'));
    const result = syncMusicPlaylist({ inputFiles: files });
    console.log(`Music playlist synced (${result.trackCount} tracks, ${result.localCount} local audio files) -> ${result.playlistPath}`);
  }
}
