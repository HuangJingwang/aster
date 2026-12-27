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
