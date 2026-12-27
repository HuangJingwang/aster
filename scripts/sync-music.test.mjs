import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildSafeAudioSlug, parseAudioFilename, syncMusicPlaylist, validateMusicPlaylist } from './sync-music.mjs';

const parsedPair = parseAudioFilename('01 - 赵雷 - 小行迹.mp3');
assert.equal(parsedPair.artist, '赵雷');
assert.equal(parsedPair.title, '小行迹');
assert.equal(parsedPair.album, '署前街少年');

const parsedSingle = parseAudioFilename('我记得.m4a');
assert.equal(parsedSingle.title, '我记得');
assert.equal(parsedSingle.artist, '赵雷');
assert.equal(parsedSingle.album, '署前街少年');

assert.equal(buildSafeAudioSlug('My Favorite Song.MP3'), 'my-favorite-song.mp3');
assert.match(buildSafeAudioSlug('赵雷 - 小行迹.mp3'), /^track-[a-f0-9]{10}\.mp3$/);

const tempRoot = mkdtempSync(join(tmpdir(), 'aster-music-sync-'));
try {
  const coverDir = join(tempRoot, 'apps/web/public/images/recommended-shares');
  mkdirSync(coverDir, { recursive: true });
  writeFileSync(join(coverDir, 'zhao-lei-shuqianjie-shaonian.jpg'), 'fake-jpg');
  mkdirSync(join(tempRoot, 'apps/web/content'), { recursive: true });
  writeFileSync(
    join(tempRoot, 'apps/web/content/music-playlist.json'),
    JSON.stringify({ updatedAt: '2026-12-28', tracks: [] }),
  );

  const srcSong = join(tempRoot, '赵雷 - 小行迹.mp3');
  writeFileSync(srcSong, 'fake-mp3-bytes');

  const syncResult = syncMusicPlaylist({
    repoRoot: tempRoot,
    inputFiles: [srcSong],
    now: new Date('2026-12-28T00:00:00Z'),
  });
  assert.equal(syncResult.trackCount, 1);
  assert.equal(syncResult.localCount, 1);

  const saved = JSON.parse(readFileSync(syncResult.playlistPath, 'utf8'));
  assert.equal(saved.tracks[0].title, '小行迹');
  assert.equal(saved.tracks[0].artist, '赵雷');
  assert.equal(saved.tracks[0].album, '署前街少年');
  assert.match(saved.tracks[0].audioSrc, /^\/audio\/track-[a-f0-9]{10}\.mp3$/);

  const validation = validateMusicPlaylist(tempRoot);
  assert.equal(validation.trackCount, 1);
  assert.equal(validation.playableCount, 1);
} finally {
  rmSync(tempRoot, { recursive: true, force: true });
}

console.log('music sync tests passed');
