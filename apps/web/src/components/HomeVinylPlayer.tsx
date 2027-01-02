'use client';

import { useRef } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Disc3,
  FolderUp,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AUDIO_FILE_ACCEPT, FAVORITE_ALBUM_DEFAULTS, formatTrackTime } from '@/lib/music-playlist';
import { EditorialImage } from './EditorialImage';
import { useMusicPlayer } from './MusicPlayerProvider';

export function HomeVinylPlayer({
  fallbackName = FAVORITE_ALBUM_DEFAULTS.name,
  fallbackDesc = FAVORITE_ALBUM_DEFAULTS.description,
  fallbackAttr = FAVORITE_ALBUM_DEFAULTS.attribution,
  fallbackCover = FAVORITE_ALBUM_DEFAULTS.coverSrc,
  fallbackCoverAlt = FAVORITE_ALBUM_DEFAULTS.coverAlt,
}: {
  fallbackName?: string;
  fallbackDesc?: string;
  fallbackAttr?: string;
  fallbackCover?: string;
  fallbackCoverAlt?: string;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const {
    tracks,
    activeTrack,
    isPlaying,
    currentTime,
    duration,
    isMuted,
    errorMessage,
    togglePlay,
    playTrack,
    nextTrack,
    prevTrack,
    seekTo,
    toggleMute,
    addLocalFiles,
  } = useMusicPlayer();

  const hasAudio = Boolean(activeTrack?.audioSrc);
  const coverSrc = activeTrack?.coverSrc || fallbackCover;
  const coverAlt = activeTrack ? `${activeTrack.artist}《${activeTrack.album}》专辑封面` : fallbackCoverAlt;
  const headingLabel = activeTrack?.isLocalPreview || hasAudio
    ? `${activeTrack?.title ?? ''} · ${activeTrack?.artist ?? ''}`
    : fallbackName;
  const subLabel = activeTrack?.note || (hasAudio ? `${activeTrack?.album ?? '日常歌单'} · 点击右下角切页不断音` : fallbackDesc);
  const metaLabel = hasAudio
    ? `${activeTrack?.album ?? '日常歌单'}${activeTrack?.isLocalPreview ? ' · 浏览器本地试听' : ' · 站内歌单'}`
    : fallbackAttr;
  const maxDuration = duration > 0 ? duration : activeTrack?.durationSec || 100;
  const progressPercent = maxDuration > 0 ? Math.min(100, (currentTime / maxDuration) * 100) : 0;

  function handlePrimaryPlayClick() {
    if (hasAudio) {
      togglePlay();
    } else {
      fileInputRef.current?.click();
    }
  }

  return (
    <article className="home-vinyl-card" id="music-player" aria-labelledby="daily-music-title">
      <div className="home-vinyl-card__top">
        <span className="home-card-kicker" id="daily-music-title">
          <Disc3 size={14} className={isPlaying ? 'vinyl-icon-spin' : undefined} aria-hidden="true" />
          {isPlaying ? '正在播放' : '最近常听'}
        </span>
        <Link href="/moments?kind=favorite" prefetch={false}>
          日常爱好 <ArrowUpRight size={13} aria-hidden="true" />
        </Link>
      </div>

      <div className={`home-vinyl-player${isPlaying ? ' is-playing' : ''}`}>
        <button
          type="button"
          className="home-vinyl-sleeve home-vinyl-sleeve--interactive"
          onClick={handlePrimaryPlayClick}
          aria-label={hasAudio ? (isPlaying ? '暂停播放' : '播放当前曲目') : '选择本地 MP3 或 M4A 立即试听'}
        >
          <span className={`home-vinyl-disc${isPlaying ? ' is-spinning' : ''}`} aria-hidden="true" />
          <span className="home-music-cover">
            <EditorialImage
              src={coverSrc}
              alt={coverAlt}
              width="200"
              height="200"
              loading="lazy"
              decoding="async"
              fallback={<Disc3 size={24} aria-hidden="true" />}
            />
            <span className="home-vinyl-play-badge" aria-hidden="true">
              {isPlaying ? <Pause size={15} /> : <Play size={15} />}
            </span>
          </span>
        </button>

        <div className="home-vinyl-meta">
          <div className="home-music-copy">
            <strong>{headingLabel}</strong>
            <small>{subLabel}</small>
            <em>{metaLabel}</em>
          </div>

          <div className="home-vinyl-controls">
            <div className="home-vinyl-buttons">
              {tracks.length > 1 ? (
                <button type="button" className="music-icon-btn" onClick={prevTrack} aria-label="上一首">
                  <SkipBack size={14} aria-hidden="true" />
                </button>
              ) : null}
              <button
                type="button"
                className="music-play-pill"
                onClick={handlePrimaryPlayClick}
              >
                {hasAudio ? (
                  isPlaying ? (
                    <>
                      <Pause size={13} aria-hidden="true" />
                      <span>暂停</span>
                    </>
                  ) : (
                    <>
                      <Play size={13} aria-hidden="true" />
                      <span>播放</span>
                    </>
                  )
                ) : (
                  <>
                    <FolderUp size={13} aria-hidden="true" />
                    <span>选本地 MP3/M4A 试听</span>
                  </>
                )}
              </button>
              {tracks.length > 1 ? (
                <button type="button" className="music-icon-btn" onClick={nextTrack} aria-label="下一首">
                  <SkipForward size={14} aria-hidden="true" />
                </button>
              ) : null}
              {hasAudio ? (
                <button
                  type="button"
                  className="music-icon-btn"
                  onClick={toggleMute}
                  aria-label={isMuted ? '取消静音' : '静音'}
                >
                  {isMuted ? <VolumeX size={14} aria-hidden="true" /> : <Volume2 size={14} aria-hidden="true" />}
                </button>
              ) : null}
            </div>

            {hasAudio ? (
              <div className="home-vinyl-progress">
                <input
                  type="range"
                  min={0}
                  max={maxDuration}
                  step={0.5}
                  value={Math.min(currentTime, maxDuration)}
                  onChange={(event) => seekTo(Number(event.target.value))}
                  aria-label="播放进度"
                  style={{ '--music-progress': `${progressPercent}%` } as React.CSSProperties}
                />
                <span className="home-vinyl-time">
                  {formatTrackTime(currentTime)} / {formatTrackTime(duration || activeTrack?.durationSec || 0)}
                </span>
              </div>
            ) : (
              <p className="home-vinyl-hint">
                把歌曲放到 <code>apps/web/public/audio/</code> 并同步即可永久在线播放
              </p>
            )}
          </div>
        </div>
      </div>

      {tracks.length > 1 ? (
        <ul className="home-vinyl-tracklist" aria-label="歌单曲目">
          {tracks.slice(0, 5).map((track, idx) => {
            const active = track.id === activeTrack?.id;
            return (
              <li key={track.id}>
                <button
                  type="button"
                  className={`home-vinyl-track${active ? ' is-active' : ''}`}
                  onClick={() => playTrack(track.id)}
                >
                  <span className="home-vinyl-track__index">{String(idx + 1).padStart(2, '0')}</span>
                  <span className="home-vinyl-track__title">{track.title}</span>
                  <span className="home-vinyl-track__artist">{track.artist}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      {errorMessage ? (
        <p className="home-vinyl-status" role="status" aria-live="polite">
          {errorMessage}
        </p>
      ) : null}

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

      <figure className="home-lyric-card" aria-label="喜欢的歌词">
        <blockquote>
          {FAVORITE_ALBUM_DEFAULTS.lyrics.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </blockquote>
        <figcaption>{FAVORITE_ALBUM_DEFAULTS.credit}</figcaption>
      </figure>
    </article>
  );
}
