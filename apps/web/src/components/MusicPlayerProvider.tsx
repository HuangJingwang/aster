'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_MUSIC_COVER,
  loadMusicPlaylist,
  type MusicTrack,
} from '@/lib/music-playlist';

export interface MusicPlayerContextValue {
  tracks: MusicTrack[];
  activeTrack: MusicTrack | null;
  activeIndex: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isMuted: boolean;
  errorMessage: string | null;
  dockOpen: boolean;
  hasPlayableTracks: boolean;
  setDockOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  togglePlay: () => void;
  playTrack: (trackId: string) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seekTo: (seconds: number) => void;
  toggleMute: () => void;
  addLocalFiles: (files: FileList | File[]) => void;
}

const fallbackTracks = loadMusicPlaylist().tracks;

const defaultContext: MusicPlayerContextValue = {
  tracks: fallbackTracks,
  activeTrack: fallbackTracks[0] ?? null,
  activeIndex: 0,
  isPlaying: false,
  currentTime: 0,
  duration: fallbackTracks[0]?.durationSec ?? 0,
  isMuted: false,
  errorMessage: null,
  dockOpen: false,
  hasPlayableTracks: fallbackTracks.some((track) => Boolean(track.audioSrc)),
  setDockOpen: () => {},
  togglePlay: () => {},
  playTrack: () => {},
  nextTrack: () => {},
  prevTrack: () => {},
  seekTo: () => {},
  toggleMute: () => {},
  addLocalFiles: () => {},
};

const MusicPlayerContext = createContext<MusicPlayerContextValue>(defaultContext);

function parseBrowserAudioFilename(filename: string): { title: string; artist: string } {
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

export function MusicPlayerProvider({
  initialTracks,
  children,
}: {
  initialTracks: MusicTrack[];
  children: ReactNode;
}) {
  const [tracks, setTracks] = useState<MusicTrack[]>(initialTracks);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(initialTracks[0]?.durationSec ?? 0);
  const [isMuted, setIsMuted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dockOpen, setDockOpen] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlsRef = useRef<string[]>([]);
  const shouldAutoplayRef = useRef(false);

  const activeTrack = tracks[activeIndex] ?? tracks[0] ?? null;
  const hasPlayableTracks = useMemo(
    () => tracks.some((track) => Boolean(track.audioSrc)),
    [tracks],
  );

  // Revoke any local blob URLs on unmount
  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  // Sync audio element source when active track changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const src = activeTrack?.audioSrc ?? '';
    setCurrentTime(0);
    setDuration(activeTrack?.durationSec ?? 0);
    setErrorMessage(null);

    if (!src) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      setIsPlaying(false);
      shouldAutoplayRef.current = false;
      return;
    }

    if (audio.getAttribute('src') !== src) {
      audio.src = src;
      audio.load();
    }

    if (shouldAutoplayRef.current) {
      shouldAutoplayRef.current = false;
      const promise = audio.play();
      if (promise) {
        promise
          .then(() => setIsPlaying(true))
          .catch(() => {
            setIsPlaying(false);
            setErrorMessage('浏览器拦截了自动播放，再点一次播放即可。');
          });
      }
    }
  }, [activeTrack?.id, activeTrack?.audioSrc, activeTrack?.durationSec]);

  // Sync mute state
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const selectIndexAndPlay = useCallback((nextIndex: number) => {
    setTracks((currentTracks) => {
      if (currentTracks.length === 0) return currentTracks;
      const bounded = ((nextIndex % currentTracks.length) + currentTracks.length) % currentTracks.length;
      const target = currentTracks[bounded];
      setActiveIndex(bounded);
      if (target?.audioSrc) {
        shouldAutoplayRef.current = true;
      }
      return currentTracks;
    });
  }, []);

  const nextTrack = useCallback(() => {
    if (tracks.length <= 1) return;
    selectIndexAndPlay(activeIndex + 1);
  }, [activeIndex, selectIndexAndPlay, tracks.length]);

  const prevTrack = useCallback(() => {
    if (tracks.length <= 1) return;
    selectIndexAndPlay(activeIndex - 1);
  }, [activeIndex, selectIndexAndPlay, tracks.length]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !activeTrack?.audioSrc) {
      setDockOpen(true);
      setErrorMessage('还没放进本地 MP3 / M4A，可以先点下方选歌试听。');
      return;
    }

    setErrorMessage(null);
    if (audio.paused) {
      if (audio.getAttribute('src') !== activeTrack.audioSrc) {
        audio.src = activeTrack.audioSrc;
        audio.load();
      }
      const promise = audio.play();
      if (promise) {
        promise
          .then(() => setIsPlaying(true))
          .catch(() => {
            setIsPlaying(false);
            setErrorMessage('音频暂时无法播放，请检查文件格式是否为 MP3 / M4A。');
          });
      }
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, [activeTrack]);

  const playTrack = useCallback(
    (trackId: string) => {
      const idx = tracks.findIndex((item) => item.id === trackId);
      if (idx === -1) return;
      const target = tracks[idx];
      if (!target?.audioSrc) {
        setActiveIndex(idx);
        setDockOpen(true);
        setErrorMessage('这首歌还没放入音频文件，可以先选本地 MP3 / M4A 试听。');
        return;
      }
      if (idx === activeIndex) {
        togglePlay();
        return;
      }
      shouldAutoplayRef.current = true;
      setActiveIndex(idx);
    },
    [activeIndex, togglePlay, tracks],
  );

  const seekTo = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(seconds)) return;
    const clamped = Math.max(0, Math.min(seconds, audio.duration || seconds));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const addLocalFiles = useCallback((fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((file) =>
      file.type.startsWith('audio/') || /\.(mp3|m4a|wav|ogg|flac|aac)$/i.test(file.name),
    );
    if (files.length === 0) {
      setErrorMessage('请选择 MP3、M4A、WAV、OGG 或 FLAC 音频文件。');
      return;
    }

    const addedTracks: MusicTrack[] = files.map((file, index) => {
      const objectUrl = URL.createObjectURL(file);
      objectUrlsRef.current.push(objectUrl);
      const { title, artist } = parseBrowserAudioFilename(file.name);
      return {
        id: `local-${Date.now()}-${index}`,
        title,
        artist,
        album: '本地试听',
        coverSrc: DEFAULT_MUSIC_COVER,
        audioSrc: objectUrl,
        durationSec: 0,
        isLocalPreview: true,
      };
    });

    setTracks((prev) => {
      const realExisting = prev.filter((track) => Boolean(track.audioSrc));
      const nextList = [...realExisting, ...addedTracks];
      const targetIdx = realExisting.length;
      shouldAutoplayRef.current = true;
      setActiveIndex(targetIdx);
      return nextList;
    });
    setErrorMessage(null);
  }, []);

  // Native OS Media Session metadata & hardware controls (macOS Control Center / AirPods)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !activeTrack) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: activeTrack.title,
        artist: activeTrack.artist,
        album: activeTrack.album,
        artwork: activeTrack.coverSrc
          ? [{ src: activeTrack.coverSrc, sizes: '400x400', type: 'image/jpeg' }]
          : [],
      });
      navigator.mediaSession.setActionHandler('play', togglePlay);
      navigator.mediaSession.setActionHandler('pause', togglePlay);
      navigator.mediaSession.setActionHandler('previoustrack', tracks.length > 1 ? prevTrack : null);
      navigator.mediaSession.setActionHandler('nexttrack', tracks.length > 1 ? nextTrack : null);
    } catch {
      // Ignore in unsupported environments
    }
  }, [activeTrack, nextTrack, prevTrack, togglePlay, tracks.length]);

  const value = useMemo<MusicPlayerContextValue>(
    () => ({
      tracks,
      activeTrack,
      activeIndex,
      isPlaying,
      currentTime,
      duration,
      isMuted,
      errorMessage,
      dockOpen,
      hasPlayableTracks,
      setDockOpen,
      togglePlay,
      playTrack,
      nextTrack,
      prevTrack,
      seekTo,
      toggleMute,
      addLocalFiles,
    }),
    [
      tracks,
      activeTrack,
      activeIndex,
      isPlaying,
      currentTime,
      duration,
      isMuted,
      errorMessage,
      dockOpen,
      hasPlayableTracks,
      togglePlay,
      playTrack,
      nextTrack,
      prevTrack,
      seekTo,
      toggleMute,
      addLocalFiles,
    ],
  );

  return (
    <MusicPlayerContext.Provider value={value}>
      <audio
        ref={audioRef}
        preload="metadata"
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => {
          const metaDuration = event.currentTarget.duration;
          if (Number.isFinite(metaDuration) && metaDuration > 0) {
            setDuration(metaDuration);
          }
        }}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          if (tracks.length > 1) {
            selectIndexAndPlay(activeIndex + 1);
          } else {
            setIsPlaying(false);
          }
        }}
        onError={() => {
          setIsPlaying(false);
          if (activeTrack?.audioSrc) {
            setErrorMessage('音频加载失败，请确认文件完整且浏览器支持该编码。');
          }
        }}
      />
      {children}
    </MusicPlayerContext.Provider>
  );
}

export function useMusicPlayer() {
  return useContext(MusicPlayerContext);
}
