import Link from 'next/link';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Feather,
  Play,
  Sparkles,
} from 'lucide-react';
import type { SiteContentItem } from '@/lib/content-types';
import { getHomeArticleHeading } from '@/lib/editorial-home';
import { buildHomeEntries, buildShowcaseWorks, type HomeBenchmarkSummary } from '@/lib/home-showcase';
import { FAVORITE_ALBUM_DEFAULTS } from '@/lib/music-playlist';
import type { RecommendedShare } from '@/lib/recommended-shares';
import type { SiteSocialLink } from '@/lib/settings';
import { getContentHref } from '@/lib/content-routing';
import { AuthorshipBadge } from './AuthorshipBadge';
import { EditorialImage } from './EditorialImage';
import { HeroCharacter } from './EditorialMotion';
import { HomeLiveGreeting } from './HomeLiveGreeting';
import { HomeShowcaseStage } from './HomeShowcaseStage';
import { HomeVinylPlayer } from './HomeVinylPlayer';
import { SiteLikePill } from './SiteLikePill';

export type { HomeBenchmarkSummary };

export function EditorialHome({
  articles,
  projects,
  moments = [],
  motto = '去向同样地方的人很多，而走在角落的人却只有我。',
  tagline: _tagline = '平时写后端和 AI，下班和朋友打游戏。',
  favoriteShare,
  curatedShares = [],
  totalShareCount = 22,
  wikiCardCount = 35,
  studyDays = 20,
  socialLinks = [],
  hasNotes = false,
  benchmarkSummary = { editionCount: 5, spanLabel: '2026.11–12' },
}: {
  articles: SiteContentItem[];
  projects: SiteContentItem[];
  moments?: SiteContentItem[];
  motto?: string;
  tagline?: string;
  favoriteShare?: RecommendedShare;
  curatedShares?: RecommendedShare[];
  totalShareCount?: number;
  wikiCardCount?: number;
  studyDays?: number;
  socialLinks?: SiteSocialLink[];
  hasNotes?: boolean;
  benchmarkSummary?: HomeBenchmarkSummary;
}) {
  const homeEntries = buildHomeEntries(hasNotes);
  const showcaseWorks = buildShowcaseWorks(benchmarkSummary, wikiCardCount);
  const showWorks = projects.length > 0 || articles.length > 0;
  const latestMoment = moments[0];
  const musicName = favoriteShare?.name ?? FAVORITE_ALBUM_DEFAULTS.name;
  const musicDesc = favoriteShare?.description ?? FAVORITE_ALBUM_DEFAULTS.description;
  const musicAttr = favoriteShare?.attribution ?? FAVORITE_ALBUM_DEFAULTS.attribution;
  const musicCover = favoriteShare?.avatarSrc ?? FAVORITE_ALBUM_DEFAULTS.coverSrc;
  const musicCoverAlt = favoriteShare?.avatarAlt ?? FAVORITE_ALBUM_DEFAULTS.coverAlt;

  return (
    <main id="main-content" tabIndex={-1} className="editorial-home editorial-home--compact">
      {/* Chapter 1: Full-Viewport Personal Brand Hero */}
      <section className="editorial-hero home-landing-hero" aria-labelledby="home-title">
        <div className="home-landing-hero__grid">
          <div className="editorial-hero__lead">
            <div className="home-greeting-bar">
              <HomeLiveGreeting />
            </div>

            <h1 id="home-title" aria-label="Aster，Aster.H 的个人博客">
              <span aria-hidden="true">
                <span className="home-hero-greeting">
                  我是 Aster.H<span className="editorial-period">.</span>
                </span>
                <span className="home-hero-statement">
                  <span className="home-hero-statement__zh">
                    很高兴认识你<span className="home-hero-statement__comma">，</span>
                  </span>
                  <span className="home-hero-statement__en">Nice to meet you.</span>
                </span>
              </span>
            </h1>

            <div className="editorial-hero__intro">
              {motto ? (
                <figure className="home-hero-lyric">
                  <blockquote className="home-hero-lyric__line">“{motto}”</blockquote>
                  <figcaption>
                    <a
                      className="home-hero-lyric__track"
                      href="#music-player"
                      aria-label="跳转到常听歌单：赵雷《小行迹》"
                    >
                      <span className="home-hero-lyric__cover" aria-hidden="true">
                        <EditorialImage
                          src={musicCover}
                          alt=""
                          width="18"
                          height="18"
                          loading="eager"
                          decoding="async"
                        />
                      </span>
                      <span className="home-hero-lyric__meta">赵雷 · 《小行迹》</span>
                      <span className="home-hero-lyric__play" aria-hidden="true">
                        <Play size={8} fill="currentColor" />
                      </span>
                    </a>
                  </figcaption>
                </figure>
              ) : null}

              <div className="home-hero-cta">
                <a className="home-btn home-btn--primary" href="#projects">
                  看看我做的作品
                  <ArrowDown size={15} aria-hidden="true" />
                </a>
                <Link className="home-btn home-btn--outline" href="/posts">
                  开始阅读
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
                <Link className="editorial-text-link" href="/about">关于我</Link>
                {socialLinks.length > 0 && (
                  <nav className="editorial-social" aria-label="社交主页">
                    {socialLinks.map((link) => (
                      <a
                        key={link.href}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${link.label}（在新标签页打开）`}
                      >
                        <SocialIcon href={link.href} />
                        <span>{link.label}</span>
                        <ArrowUpRight size={13} aria-hidden="true" />
                      </a>
                    ))}
                  </nav>
                )}
              </div>
            </div>
          </div>

          <div className="home-hero-visual">
            <div className="home-hero-stage" aria-hidden="false">
              <div className="home-hero-ring" aria-hidden="true" />
              <div className="home-hero-portrait">
                <HeroCharacter />
              </div>

              <a className="home-float-chip home-float-chip--music" href="#music-player">
                <span className="home-float-chip__cover" aria-hidden="true">
                  <EditorialImage
                    src={musicCover}
                    alt=""
                    width="32"
                    height="32"
                    loading="eager"
                    decoding="async"
                  />
                </span>
                <span>
                  <small>常听</small>
                  <strong>署前街少年</strong>
                </span>
              </a>

              <Link className="home-float-chip home-float-chip--wiki" href="/wiki">
                <span className="home-float-chip__dot" aria-hidden="true" />
                <span>
                  <small>离线知识库</small>
                  <strong>{wikiCardCount > 0 ? `${wikiCardCount} 张技术卡片` : '双向图谱笔记'}</strong>
                </span>
              </Link>
            </div>
          </div>
        </div>

        <ul className="home-proof-strip" aria-label="站内亮点导览">
          <li>
            <Link href="/voice-benchmark">
              <strong>67 款模型</strong>
              <span>Voice AI 双周实测</span>
            </Link>
          </li>
          <li>
            <Link href="/voice-lab">
              <strong>6 节点沙箱</strong>
              <span>Mina 实时语音推演</span>
            </Link>
          </li>
          <li>
            <Link href="/wiki">
              <strong>{wikiCardCount > 0 ? `${wikiCardCount} 张卡片` : '离线图谱'}</strong>
              <span>个人知识编译工作台</span>
            </Link>
          </li>
          <li>
            <Link href="/leetcode">
              <strong>{studyDays > 0 ? `${studyDays} 天打卡` : '持续复盘'}</strong>
              <span>Hot100 刷题日记</span>
            </Link>
          </li>
        </ul>
      </section>

      {/* Chapter 2: Interactive Featured Works Showcase */}
      <section className="home-chapter home-chapter--showcase" id="projects" aria-labelledby="projects-title">
        <div className="home-chapter__head home-chapter__head--center">
          <p className="home-chapter__eyebrow">ASTER · SIDE PROJECTS</p>
          <h2 id="projects-title">几个能直接点开玩的东西</h2>
          <p>选一个先看看界面，点进去就能直接试。</p>
          <Link className="home-chapter__all-link" href="/projects">
            浏览全部项目 <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </div>

        {showWorks ? (
          <HomeShowcaseStage works={showcaseWorks} />
        ) : (
          <p className="editorial-empty">还没有公开项目。</p>
        )}
      </section>

      {/* Chapter 3: Beyond the Code — Life, Music & Curated Taste */}
      <section className="home-chapter home-chapter--story" aria-labelledby="life-section-title">
        <div className="home-chapter__head">
          <div>
            <p className="home-chapter__eyebrow">BEYOND CODE · 代码之外</p>
            <h2 id="life-section-title">最近在听，还有平时折腾的小玩意</h2>
          </div>
          <Link id="recommendations" className="home-chapter__link" href="/moments">
            推荐分享 <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <div className="home-story-grid">
          <HomeVinylPlayer
            fallbackName={musicName}
            fallbackDesc={musicDesc}
            fallbackAttr={musicAttr}
            fallbackCover={musicCover}
            fallbackCoverAlt={musicCoverAlt}
          />

          <div className="home-story-stack">
            <article className="home-story-panel home-story-panel--note" aria-labelledby="daily-moment-title">
              <div className="home-story-panel__head">
                <h3 id="daily-moment-title">
                  <Feather size={14} aria-hidden="true" />
                  随手记 · 碎片
                </h3>
                {latestMoment ? (
                  <time dateTime={latestMoment.publishedAt}>
                    {latestMoment.publishedAt.slice(0, 10).replaceAll('-', '.')}
                  </time>
                ) : null}
              </div>
              {latestMoment ? (
                <>
                  <p className="home-moment-title">{latestMoment.title}</p>
                  {latestMoment.summary ? <p className="home-moment-text">{latestMoment.summary}</p> : null}
                </>
              ) : (
                <p className="home-moment-text">平时冒出来的小想法和日常碎片，都会随手记在这儿。</p>
              )}
            </article>

            <Link className="home-story-panel home-story-panel--fish" href="/projects/qq-fish">
              <span className="home-fish-badge" aria-hidden="true">
                <EditorialImage
                  src="/images/projects/qq-fish/whale-portrait.png"
                  alt=""
                  width="44"
                  height="44"
                  loading="eager"
                  decoding="async"
                />
              </span>
              <span className="home-fish-feature__copy">
                <span className="home-fish-feature__tag">日常彩蛋</span>
                <strong>在 QQ 里养了只大肥鱼</strong>
                <small>因为可爱接进了 QQ，顺手装上记忆、表情包和软乎乎的声音。</small>
              </span>
              <ArrowUpRight size={15} className="home-fish-feature__arrow" aria-hidden="true" />
            </Link>

            <article className="home-story-panel" aria-labelledby="daily-picks-title">
              <div className="home-story-panel__head">
                <h3 id="daily-picks-title">
                  <Sparkles size={14} aria-hidden="true" />
                  顺手收藏的好工具
                </h3>
                <Link href="/moments">
                  全部 {totalShareCount} 项 <ArrowUpRight size={12} aria-hidden="true" />
                </Link>
              </div>
              {curatedShares.length > 0 && (
                <ul className="home-mini-picks" aria-label="顺手收藏的好工具">
                  {curatedShares.map((share) => (
                    <li key={share.name}>
                      <a href={share.url} target="_blank" rel="noopener noreferrer">
                        {share.avatarSrc ? (
                          <span className="home-mini-picks__avatar" aria-hidden="true">
                            <EditorialImage
                              src={share.avatarSrc}
                              alt=""
                              width="20"
                              height="20"
                              loading="eager"
                              decoding="async"
                            />
                          </span>
                        ) : null}
                        <span className="home-mini-picks__name">{share.name}</span>
                        <span className="home-mini-picks__tag">{share.tags[0] ?? '推荐'}</span>
                        <ArrowUpRight size={12} aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          </div>
        </div>
      </section>

      {/* Chapter 4: Quiet Single-Line Reading Directory */}
      <section className="home-chapter home-chapter--writing" id="latest" aria-labelledby="latest-title">
        <div className="home-chapter__head">
          <div>
            <p className="home-chapter__eyebrow">WRITING · 文章目录</p>
            <h2 id="latest-title">最近写下的</h2>
          </div>
          <div className="home-section-head__links">
            {articles.length > 0 ? <Link href="/posts?authorship=human">只看手写</Link> : null}
            <Link href="/posts">全部文章 <ArrowUpRight size={15} aria-hidden="true" /></Link>
          </div>
        </div>

        {articles.length > 0 ? (
          <ul className="home-writing-index">
            {articles.map((item, idx) => <CompactArticleRow key={item.id} item={item} index={idx + 1} />)}
          </ul>
        ) : (
          <p className="editorial-empty">还没有公开文章。</p>
        )}
      </section>

      {/* Chapter 5: Honest Personal Closing Band + Quiet Exploration Strip */}
      <section className="home-closing-band" aria-labelledby="closing-cta-title">
        <div className="home-closing-band__copy">
          <p className="home-chapter__eyebrow">GUESTBOOK · 留个脚印</p>
          <h2 id="closing-cta-title">逛到这儿了，留句话或者点个赞再走？</h2>
          <p>聊技术、推一首你单曲循环的歌，或者顺手吐槽两句都行，留言板直接连着 GitHub Discussions。</p>
        </div>
        <div className="home-closing-band__actions">
          <Link className="home-btn home-btn--primary" href="/guestbook">
            去留言板坐坐
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <SiteLikePill targetType="site" targetId="home" label="给小站点个赞" />
          <Link className="home-btn home-btn--outline" href="/about">
            关于我
          </Link>
        </div>
      </section>

      <nav className="home-explore-strip" aria-label="更多栏目">
        {homeEntries.map((entry) => {
          const Icon = entry.icon;
          return (
            <Link key={entry.href} href={entry.href} className="home-explore-link">
              <span className="home-explore-link__top">
                <span className="home-explore-link__label">
                  <Icon size={15} aria-hidden="true" />
                  {entry.label}
                </span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </span>
              <p>{entry.description}</p>
            </Link>
          );
        })}
      </nav>
    </main>
  );
}

function CompactArticleRow({ item, index }: { item: SiteContentItem; index: number }) {
  const heading = getHomeArticleHeading(item);
  const dateText = item.publishedAt.slice(0, 10).replaceAll('-', '.');
  return (
    <li>
      <Link
        className="home-writing-row"
        href={getContentHref(item)}
        aria-label={item.title}
      >
        <span className="home-writing-row__meta">
          <span className="home-writing-row__num" aria-hidden="true">
            {String(index).padStart(2, '0')}
          </span>
          <time className="home-writing-row__date" dateTime={item.publishedAt}>
            {dateText}
          </time>
        </span>
        <span className="home-writing-row__main">
          <span className="home-writing-row__title-line">
            <h3>{heading.title}</h3>
            {heading.issue ? <span className="home-article-issue">#{heading.issue}</span> : null}
          </span>
          {item.summary ? <span className="home-writing-row__excerpt">{item.summary}</span> : null}
        </span>
        <span className="home-writing-row__tail">
          <AuthorshipBadge authorship={item.authorship} sourceType={item.sourceType} size="sm" />
          <span className="home-writing-row__arrow-circle" aria-hidden="true">
            <ArrowUpRight size={14} className="home-writing-row__arrow" />
          </span>
        </span>
      </Link>
    </li>
  );
}

function SocialIcon({ href }: { href: string }) {
  let host: string;
  try {
    host = new URL(href).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return null;
  }
  const brand = host === 'github.com' ? 'github' : host === 'juejin.cn' ? 'juejin' : null;
  return brand ? (
    <img
      className={`editorial-social__icon editorial-social__icon--${brand}`}
      src={`/images/reference-social/${brand}.svg`}
      width="22"
      height="22"
      alt=""
      aria-hidden="true"
    />
  ) : null;
}
