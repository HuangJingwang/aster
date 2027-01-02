'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Disc3,
  FolderUp,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AUDIO_FILE_ACCEPT, DEFAULT_MUSIC_COVER, formatTrackTime } from '@/lib/music-playlist';
import { EditorialImage } from './EditorialImage';
import { useMusicPlayer } from './MusicPlayerProvider';

export function GlobalMusicDock() {
  const pathname = usePathname();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const {
    tracks,
    activeTrack,
    isPlaying,
    currentTime,
    duration,
    isMuted,
    errorMessage,
    dockOpen,
    setDockOpen,
    togglePlay,
    playTrack,
    nextTrack,
    prevTrack,
    seekTo,
    toggleMute,
    addLocalFiles,
  } = useMusicPlayer();

  if (
    pathname.startsWith('/admin') ||
    pathname === '/fleet-flagship' ||
    pathname === '/creative-preview'
  ) {
    return null;
  }

  const hasAudio = Boolean(activeTrack?.audioSrc);
  const coverSrc = activeTrack?.coverSrc || DEFAULT_MUSIC_COVER;
  const maxDuration = duration > 0 ? duration : activeTrack?.durationSec || 100;
  const progressPercent = maxDuration > 0 ? Math.min(100, (currentTime / maxDuration) * 100) : 0;

  function handleQuickToggle() {
    if (hasAudio) {
      togglePlay();
    } else {
      setDockOpen(true);
    }
  }

  return (
    <aside className="music-dock" aria-label="全站迷你音乐播放器">
      {dockOpen ? (
        <section className="music-dock__panel" aria-label="歌单与播放控制">
          <div className="music-dock__panel-head">
            <div className="music-dock__panel-track">
              <span className={`music-dock__panel-cover${isPlaying ? ' is-spinning' : ''}`}>
                <EditorialImage
                  src={coverSrc}
                  alt={activeTrack ? `${activeTrack.title} 封面` : '专辑封面'}
                  width="88"
                  height="88"
                  loading="lazy"
                  decoding="async"
                  fallback={<Disc3 size={18} aria-hidden="true" />}
                />
              </span>
              <div className="music-dock__panel-meta">
                <strong>{activeTrack?.title ?? '未选择曲目'}</strong>
                <span>
                  {activeTrack?.artist ?? 'Aster.H'} · {activeTrack?.album ?? '日常歌单'}
                </span>
              </div>
            </div>
            <button
              type="button"
              className="music-icon-btn"
              onClick={() => setDockOpen(false)}
              aria-label="收起播放器"
            >
              <ChevronDown size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="music-dock__scrubber">
            <input
              type="range"
              min={0}
              max={maxDuration}
              step={0.5}
              value={hasAudio ? Math.min(currentTime, maxDuration) : 0}
              disabled={!hasAudio}
              onChange={(event) => seekTo(Number(event.target.value))}
              aria-label="播放进度条"
              style={{ '--music-progress': `${hasAudio ? progressPercent : 0}%` } as React.CSSProperties}
            />
            <div className="music-dock__times">
              <span>{formatTrackTime(currentTime)}</span>
              <span>{formatTrackTime(duration || activeTrack?.durationSec || 0)}</span>
            </div>
          </div>

          <div className="music-dock__controls">
            <button
              type="button"
              className="music-icon-btn"
              onClick={prevTrack}
              disabled={tracks.length <= 1}
              aria-label="上一首"
            >
              <SkipBack size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="music-dock__play-main"
              onClick={() => (hasAudio ? togglePlay() : fileInputRef.current?.click())}
              aria-label={hasAudio ? (isPlaying ? '暂停播放' : '开始播放') : '选择本地音频试听'}
            >
              {isPlaying ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="music-icon-btn"
              onClick={nextTrack}
              disabled={tracks.length <= 1}
              aria-label="下一首"
            >
              <SkipForward size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="music-icon-btn"
              onClick={toggleMute}
              disabled={!hasAudio}
              aria-label={isMuted ? '取消静音' : '静音'}
            >
              {isMuted ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
            </button>
          </div>

          {errorMessage ? (
            <p className="music-dock__notice" role="status" aria-live="polite">
              {errorMessage}
            </p>
          ) : null}

          <ul className="music-dock__list" aria-label="站内歌单列表">
            {tracks.map((track, idx) => {
              const active = track.id === activeTrack?.id;
              return (
                <li key={track.id}>
                  <button
                    type="button"
                    className={`music-dock__list-item${active ? ' is-active' : ''}`}
                    onClick={() => playTrack(track.id)}
                  >
                    <span className="music-dock__list-num">{String(idx + 1).padStart(2, '0')}</span>
                    <span className="music-dock__list-copy">
                      <strong>{track.title}</strong>
                      <small>
                        {track.artist}
                        {track.isLocalPreview ? ' · 本地试听' : !track.audioSrc ? ' · 待上传音频' : ''}
                      </small>
                    </span>
                    <span className="music-dock__list-dur">
                      {track.durationSec > 0 ? formatTrackTime(track.durationSec) : track.audioSrc ? '可播' : '未传'}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="music-dock__footer">
            <button
              type="button"
              className="music-dock__upload-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              <FolderUp size={13} aria-hidden="true" />
              <span>选本地 MP3/M4A 试听</span>
            </button>
            <Link href="/moments?kind=favorite" prefetch={false} className="music-dock__share-link">
              推荐分享 <ArrowUpRight size={12} aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : null}

      <div className={`music-dock__pill${isPlaying ? ' is-playing' : ''}${!isPlaying && !dockOpen ? ' is-compact' : ''}`}>
        <button
          type="button"
          className="music-dock__pill-main"
          onClick={() => setDockOpen((prev) => !prev)}
          aria-expanded={dockOpen}
          aria-label={dockOpen ? '收起迷你歌单' : '展开迷你歌单'}
        >
          <span className={`music-dock__disc${isPlaying ? ' is-spinning' : ''}`}>
            <EditorialImage
              src={coverSrc}
              alt=""
              width="64"
              height="64"
              loading="lazy"
              decoding="async"
              fallback={<Disc3 size={14} aria-hidden="true" />}
            />
          </span>
          <span className="music-dock__pill-text">
            <strong>{activeTrack?.title ?? '日常歌单'}</strong>
            <small>
              {isPlaying ? (
                <span className="music-eq" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              ) : null}
              {isPlaying ? `${activeTrack?.artist ?? ''}` : hasAudio ? `${activeTrack?.artist ?? ''} · 点击播放` : '点此选歌试听'}
            </small>
          </span>
        </button>

        <button
          type="button"
          className="music-dock__pill-play"
          onClick={handleQuickToggle}
          aria-label={hasAudio ? (isPlaying ? '暂停播放' : '播放当前曲目') : '打开歌单导入音频'}
        >
          {isPlaying ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
        </button>

        <button
          type="button"
          className="music-dock__pill-expand"
          onClick={() => setDockOpen((prev) => !prev)}
          aria-label={dockOpen ? '收起歌单' : '展开歌单'}
        >
          {dockOpen ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronUp size={14} aria-hidden="true" />}
        </button>

        {hasAudio ? (
          <span
            className="music-dock__pill-bar"
            style={{ width: `${progressPercent}%` }}
            aria-hidden="true"
          />
        ) : null}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept={AUDIO_FILE_ACCEPT}
        multiple
        hidden
        onChange={(event) => {
          if (event.target.files?.length) {
            addLocalFiles(event.target.files);
            event.target.value = '';
          }
        }}
      />
    </aside>
  );
}
