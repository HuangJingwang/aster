import type { GuitarLocalData, GuitarSong } from './guitar-types';

export const GUITAR_STORAGE_KEY = 'aster-guitar-practice-v1';

const EMPTY_DATA: GuitarLocalData = {
  lyricsBySong: {},
  customSongs: [],
};

export function loadGuitarLocalData(): GuitarLocalData {
  if (typeof window === 'undefined') return { lyricsBySong: {}, customSongs: [] };
  try {
    const raw = window.localStorage.getItem(GUITAR_STORAGE_KEY);
    if (!raw) return { lyricsBySong: {}, customSongs: [] };
    const parsed = JSON.parse(raw) as Partial<GuitarLocalData>;
    return {
      lyricsBySong: parsed && typeof parsed.lyricsBySong === 'object' && parsed.lyricsBySong ? parsed.lyricsBySong : {},
      customSongs: Array.isArray(parsed?.customSongs) ? parsed.customSongs.filter(isValidSong) : [],
    };
  } catch {
    return { ...EMPTY_DATA, lyricsBySong: {}, customSongs: [] };
  }
}

export function saveGuitarLocalData(data: GuitarLocalData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUITAR_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

function isValidSong(value: unknown): value is GuitarSong {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<GuitarSong>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.title === 'string' &&
    Array.isArray(candidate.sections) &&
    candidate.sections.length > 0
  );
}
