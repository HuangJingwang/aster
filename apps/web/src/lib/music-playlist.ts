import rawMusicPlaylist from '../../content/music-playlist.json';

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  coverSrc: string;
  audioSrc: string;
  durationSec: number;
  note?: string;
  externalUrl?: string;
  isLocalPreview?: boolean;
}

export interface MusicPlaylistData {
  updatedAt: string;
  tracks: MusicTrack[];
}

export const DEFAULT_MUSIC_COVER = '/images/recommended-shares/zhao-lei-shuqianjie-shaonian.jpg';

export const AUDIO_FILE_ACCEPT = 'audio/*,.mp3,.m4a,.wav,.ogg,.flac';

export const FAVORITE_ALBUM_DEFAULTS = {
  name: '赵雷《署前街少年》',
  trackName: '小行迹',
  artist: '赵雷',
  album: '署前街少年',
  description: '平时常听的一张专辑，尤其是《小行迹》。',
  attribution: '专辑 · 包含《小行迹》《我记得》等',
  coverSrc: DEFAULT_MUSIC_COVER,
  coverAlt: '赵雷《署前街少年》专辑封面',
  credit: '—— 赵雷《小行迹》',
  lyrics: [
    '去向同样地方的人很多',
    '而走在角落的人却只有我',
    '我只想静静离开独自徘徊',
    '在这陌生却最自由的时刻',
  ] as const,
} as const;

export function isSupportedAudioFile(file: Pick<File, 'type' | 'name'>): boolean {
  return file.type.startsWith('audio/') || /\.(mp3|m4a|wav|ogg|flac|aac)$/i.test(file.name);
}

export function parseBrowserAudioFilename(filename: string): { title: string; artist: string } {
  const withoutExt = filename.replace(/\.[^.]+$/, '').trim();
  const cleaned = withoutExt.replace(/^\d+\s*[.\-_、]\s*/, '').trim();
  const parts = cleaned.split(/\s+[-–—]\s+/);
  if (parts.length >= 2 && parts[0]?.trim() && parts[1]?.trim()) {
    return {
      artist: parts[0].trim(),
      title: parts.slice(1).join(' - ').trim(),
    };
  }
  return {
    title: cleaned || '本地音频',
    artist: '本地试听',
  };
}

export function normalizeMusicTrack(input: Partial<MusicTrack>, index = 0): MusicTrack {
  const title = (input.title ?? '').trim() || `未命名曲目 ${index + 1}`;
  const artist = (input.artist ?? '').trim() || 'Aster.H 歌单';
  const album = (input.album ?? '').trim() || '日常歌单';
  const coverSrc = (input.coverSrc ?? '').trim() || DEFAULT_MUSIC_COVER;
  const audioSrc = (input.audioSrc ?? '').trim();
  const durationSec = typeof input.durationSec === 'number' && Number.isFinite(input.durationSec) && input.durationSec > 0
    ? Math.round(input.durationSec)
    : 0;
  const id = (input.id ?? '').trim() || `track-${index + 1}`;

  return {
    id,
    title,
    artist,
    album,
    coverSrc,
    audioSrc,
    durationSec,
    note: input.note?.trim() || undefined,
    externalUrl: input.externalUrl?.trim() || undefined,
    isLocalPreview: input.isLocalPreview || undefined,
  };
}

export function loadMusicPlaylist(): MusicPlaylistData {
  const data = rawMusicPlaylist as Partial<MusicPlaylistData>;
  const tracks = Array.isArray(data.tracks)
    ? data.tracks.map((track, index) => normalizeMusicTrack(track, index))
    : [];

  return {
    updatedAt: typeof data.updatedAt === 'string' && data.updatedAt.trim() ? data.updatedAt : '2026-12-28',
    tracks,
  };
}

export function formatTrackTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return '00:00';
  }
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
