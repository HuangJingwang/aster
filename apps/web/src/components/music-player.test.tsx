// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';
import {
  FAVORITE_ALBUM_DEFAULTS,
  formatTrackTime,
  isSupportedAudioFile,
  loadMusicPlaylist,
  parseBrowserAudioFilename,
} from '@/lib/music-playlist';
import { GlobalMusicDock } from './GlobalMusicDock';
import { HomeVinylPlayer } from './HomeVinylPlayer';
import { MusicPlayerProvider } from './MusicPlayerProvider';

const mockPathname = vi.hoisted(() => vi.fn(() => '/'));
vi.mock('next/navigation', () => ({ usePathname: () => mockPathname() }));

describe('global vinyl music player', () => {
  test('formats track durations cleanly and parses local browser audio filenames', () => {
    expect(formatTrackTime(0)).toBe('00:00');
    expect(formatTrackTime(65)).toBe('01:05');
    expect(formatTrackTime(263.8)).toBe('04:23');

    expect(parseBrowserAudioFilename('01. 赵雷 - 小行迹.mp3')).toEqual({
      artist: '赵雷',
      title: '小行迹',
    });
    expect(parseBrowserAudioFilename('深夜随想.m4a')).toEqual({
      artist: '本地试听',
      title: '深夜随想',
    });
    expect(isSupportedAudioFile({ name: 'song.MP3', type: '' })).toBe(true);
    expect(isSupportedAudioFile({ name: 'notes.txt', type: 'text/plain' })).toBe(false);
    expect(FAVORITE_ALBUM_DEFAULTS.lyrics).toHaveLength(4);

    const playlist = loadMusicPlaylist();
    expect(playlist.tracks.length).toBeGreaterThanOrEqual(1);
    expect(playlist.tracks[0]?.coverSrc).toContain('/images/recommended-shares/');
  });

  test('renders homepage vinyl turntable with local playback trigger and lyrics', () => {
    const html = renderToStaticMarkup(
      <MusicPlayerProvider initialTracks={loadMusicPlaylist().tracks}>
        <HomeVinylPlayer />
      </MusicPlayerProvider>,
    );
    expect(html).toContain('home-vinyl-card');
    expect(html).toContain('home-vinyl-disc');
    expect(html).toContain('赵雷《署前街少年》');
    expect(html).toContain('去向同样地方的人很多');
  });

  test('renders persistent bottom-right mini dock on public routes and hides on admin routes', () => {
    mockPathname.mockReturnValue('/');
    const publicHtml = renderToStaticMarkup(
      <MusicPlayerProvider initialTracks={loadMusicPlaylist().tracks}>
        <GlobalMusicDock />
      </MusicPlayerProvider>,
    );
    expect(publicHtml).toContain('music-dock');
    expect(publicHtml).toContain('全站迷你音乐播放器');

    mockPathname.mockReturnValue('/admin/assets');
    const adminHtml = renderToStaticMarkup(
      <MusicPlayerProvider initialTracks={loadMusicPlaylist().tracks}>
        <GlobalMusicDock />
      </MusicPlayerProvider>,
    );
    expect(adminHtml).not.toContain('music-dock');
  });
});
