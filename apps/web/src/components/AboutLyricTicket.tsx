'use client';

import { useRef, useState } from 'react';
import { Disc3, FolderUp, Pause, Play } from 'lucide-react';
import { AUDIO_FILE_ACCEPT, FAVORITE_ALBUM_DEFAULTS } from '@/lib/music-playlist';
import { EditorialImage } from './EditorialImage';
import { useMusicPlayer } from './MusicPlayerProvider';
import styles from '@/app/about/about.module.css';

const ALBUM_SWATCHES = [
  { hex: '#C86D48', name: '暮色橘' },
  { hex: '#6B7F6E', name: '晚风绿' },
  { hex: '#D4B06A', name: '街灯黄' },
] as const;

const BARCODE_WEIGHTS = [2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 1, 2, 1, 2, 1, 3, 1, 2];

export function AboutLyricTicket({
  lines,
  credit,
  albumName = FAVORITE_ALBUM_DEFAULTS.album,
  trackName = FAVORITE_ALBUM_DEFAULTS.trackName,
  artistName = FAVORITE_ALBUM_DEFAULTS.artist,
  coverSrc = FAVORITE_ALBUM_DEFAULTS.coverSrc,
}: {
  lines: readonly string[];
  credit: string;
  albumName?: string;
  trackName?: string;
  artistName?: string;
  coverSrc?: string;
}) {
  const [selectedLine, setSelectedLine] = useState(1);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { activeTrack, isPlaying, togglePlay, addLocalFiles } = useMusicPlayer();
  const hasAudio = Boolean(activeTrack?.audioSrc);

  function handlePlayAction() {
    if (hasAudio) {
      togglePlay();
    } else {
      fileInputRef.current?.click();
    }
  }

  return (
    <figure className={styles.reportTicket} aria-label="喜欢的歌词 · 年度听歌票根">
      <div className={styles.reportGlow} aria-hidden="true" />

      {/* Left Main Sheet: Lyric Editorial Spotlight */}
      <div className={styles.reportMain}>
        <div className={styles.reportTopBar}>
          <span className={styles.reportBadge}>
            <span className={styles.reportBadgeDot} aria-hidden="true" />
            ASTER · 年度听歌纪念票
          </span>
          <span className={styles.reportSerial}>NO. 2026 · SIDE A · TRACK 03</span>
        </div>

        <blockquote className={styles.reportQuote}>
          {lines.map((line, idx) => {
            const isActive = idx === selectedLine;
            return (
              <button
                key={line}
                type="button"
                className={`${styles.reportLine}${isActive ? ` ${styles.reportLineActive}` : ''}`}
                aria-pressed={isActive}
                onClick={() => setSelectedLine(idx)}
              >
                <span className={styles.reportLineIndex} aria-hidden="true">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className={styles.reportLineText}>{line}</span>
              </button>
            );
          })}
        </blockquote>

        <div className={styles.reportBottom}>
          <figcaption className={styles.reportCredit}>{credit}</figcaption>

          <div className={styles.reportPalette} aria-label="专辑色温">
            <span className={styles.reportPaletteLabel}>音乐色温</span>
            <span className={styles.reportSwatches}>
              {ALBUM_SWATCHES.map((swatch) => (
                <span
                  key={swatch.name}
                  className={styles.reportSwatch}
                  style={{ backgroundColor: swatch.hex }}
                  title={swatch.name}
                  aria-label={swatch.name}
                />
              ))}
            </span>
          </div>
        </div>
      </div>

      {/* Perforated Ticket Tear-Line with Semicircular Cutouts */}
      <div className={styles.reportTear} aria-hidden="true">
        <span className={styles.reportNotchTop} />
        <span className={styles.reportPerforation} />
        <span className={styles.reportNotchBottom} />
      </div>

      {/* Right Stub: Peeking Vinyl + Commemorative Rubber Stamp + Barcode */}
      <div className={styles.reportStub}>
        <svg
          className={styles.reportStamp}
          viewBox="0 0 112 112"
          width="94"
          height="94"
          aria-hidden="true"
        >
          <defs>
            <path id="aster-stamp-top" d="M 22,68 A 36,36 0 1,1 90,68" />
            <path id="aster-stamp-bot" d="M 90,68 A 36,36 0 0,1 22,68" />
          </defs>
          <circle cx="56" cy="56" r="50" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 2" />
          <circle cx="56" cy="56" r="44" fill="none" stroke="currentColor" strokeWidth="1" />
          <circle cx="56" cy="56" r="28" fill="none" stroke="currentColor" strokeWidth="0.9" opacity="0.7" />
          <text fontSize="6.1" fontWeight="600" letterSpacing="1.15" fill="currentColor">
            <textPath href="#aster-stamp-top" startOffset="50%" textAnchor="middle">
              ASTER · SOUND ARCHIVE
            </textPath>
          </text>
          <text fontSize="6.1" fontWeight="500" letterSpacing="1.2" fill="currentColor" opacity="0.85">
            <textPath href="#aster-stamp-bot" startOffset="50%" textAnchor="middle">
              REPEAT · 2026
            </textPath>
          </text>
          <text x="56" y="54" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="currentColor">
            深夜循环
          </text>
          <text x="56" y="67" textAnchor="middle" fontSize="7.5" letterSpacing="1.2" fill="currentColor" opacity="0.8">
            FOLK · CN
          </text>
        </svg>

        <div className={styles.reportVinylBlock}>
          <button
            type="button"
            className={styles.reportVinylSleeve}
            onClick={handlePlayAction}
            aria-label={hasAudio ? (isPlaying ? '暂停当前歌曲' : '播放当前歌曲') : '选择本地 MP3 或 M4A 试听'}
          >
            <span className={`${styles.reportVinylDisc}${isPlaying ? ` ${styles.reportVinylSpin}` : ''}`} aria-hidden="true" />
            <span className={styles.reportCover}>
              <EditorialImage
                src={activeTrack?.coverSrc || coverSrc}
                alt={`${artistName}《${albumName}》专辑封面`}
                width="176"
                height="176"
                loading="eager"
                decoding="async"
                fallback={<Disc3 size={22} aria-hidden="true" />}
              />
            </span>
          </button>

          <div className={styles.reportTrackMeta}>
            <strong>{trackName}</strong>
            <span>{artistName} · 《{albumName}》</span>
            <button type="button" className={styles.reportPlayBtn} onClick={handlePlayAction}>
              {hasAudio ? (
                isPlaying ? (
                  <>
                    <Pause size={12} aria-hidden="true" />
                    <span>暂停播放</span>
                  </>
                ) : (
                  <>
                    <Play size={12} aria-hidden="true" />
                    <span>播放这首</span>
                  </>
                )
              ) : (
                <>
                  <FolderUp size={12} aria-hidden="true" />
                  <span>选本地歌试听</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className={styles.reportStubMeta}>
          <div className={styles.reportStubRow}>
            <span>场景</span>
            <strong>写完代码的深夜</strong>
          </div>
          <div className={styles.reportStubRow}>
            <span>氛围</span>
            <strong>独自徘徊 · 民谣</strong>
          </div>
        </div>

        <div className={styles.reportBarcodeBlock} aria-hidden="true">
          <div className={styles.reportBarcode}>
            {BARCODE_WEIGHTS.map((weight, idx) => (
              <span key={idx} style={{ width: `${weight}px` }} />
            ))}
          </div>
          <span className={styles.reportBarcodeText}>ASTER-2026-SHUQIANJIE-03</span>
        </div>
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
    </figure>
  );
}
