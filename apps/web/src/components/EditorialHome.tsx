import Link from 'next/link';
import {
  Archive,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Code2,
  Disc3,
  Feather,
  Layers,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import type { SiteContentItem } from '@/lib/content-types';
import { getHomeArticleHeading } from '@/lib/editorial-home';
import type { RecommendedShare } from '@/lib/recommended-shares';
import type { SiteSocialLink } from '@/lib/settings';
import { getContentHref } from '@/lib/content-routing';
import { AuthorshipBadge } from './AuthorshipBadge';
import { EditorialImage } from './EditorialImage';
import { HeroCharacter } from './EditorialMotion';
import { HomeLiveGreeting } from './HomeLiveGreeting';

function buildHomeEntries(hasNotes: boolean) {
  return [
    { href: '/moments', label: '推荐分享', description: '收藏的工具、网站，还有常听的歌', icon: Bookmark },
    hasNotes
      ? { href: '/notes', label: '笔记', description: '零散想法与顺手记下的片段', icon: Layers }
      : { href: '/series', label: '专题', description: '按主题连贯读完一个长期系列', icon: Layers },
    { href: '/leetcode', label: '刷题日记', description: '算法思路记录与定期复习', icon: Code2 },
    { href: '/guestbook', label: '留言板', description: '路过聊两句，聊聊代码或游戏', icon: MessageCircle },
    { href: '/archives', label: '全部归档', description: '按时间轴回看写过的全部内容', icon: Archive },
  ];
}

export interface HomeBenchmarkSummary {
  editionCount: number;
  spanLabel: string;
}

interface HomeWorkItem {
  href: string;
  title: string;
  note: string;
  description: string;
  emblemSrc: string;
  emblemAlt: string;
}

function buildFeaturedWorks(benchmarkSummary: HomeBenchmarkSummary, wikiCardCount: number): HomeWorkItem[] {
  return [
    {
      href: '/voice-benchmark',
      title: '中文 Voice AI 评测基准站',
      note: `${benchmarkSummary.editionCount} 期快照 · 速度 × 成本`,
      description: '把双周跟踪的 67 款语音模型速度和价格做成可筛选的活表，方便自己做选型。',
      emblemSrc: '/images/projects/voice-benchmark-avatar.svg',
      emblemAlt: '中文 Voice AI 评测基准站图标',
    },
    {
      href: '/voice-lab',
      title: 'Mina / Voice Agent 推演沙箱',
      note: '6 节点交互手记',
      description: '把实时语音助手的前后台解耦、抢话停播与幂等重放，做成可步进的交互沙箱。',
      emblemSrc: '/images/projects/voice-lab-avatar.svg',
      emblemAlt: 'Mina Voice Agent 推演沙箱图标',
    },
    {
      href: '/wiki',
      title: '个人知识库',
      note: wikiCardCount > 0 ? `已沉淀 ${wikiCardCount} 张卡片` : '思源风三栏工作台',
      description: '本机收集脱敏后同步到站内，把技术复盘与 Voice AI 笔记连成离线图谱。',
      emblemSrc: '/images/projects/personal-llm-wiki-avatar.svg',
      emblemAlt: '个人知识库离线图谱图标',
    },
    {
      href: '/projects/agentic-self-heal-harness',
      title: 'Agentic Self-Heal Harness',
      note: '隔离分支 · 四层熔断',
      description: '给自动修 Bug 的 Coding Agent 加上护栏：隔离 worktree、熔断与反删断言。',
      emblemSrc: '/images/projects/agentic-self-heal-harness-avatar.svg',
      emblemAlt: 'Agentic Self-Heal Harness 护栏图标',
    },
  ];
}

export function EditorialHome({
  articles,
  projects,
  moments = [],
  motto = '去向同样地方的人很多，而走在角落的人却只有我。',
  tagline = '平时写代码，下班和朋友打游戏。这里记下做过的事，也留一点自己真正想说的话。',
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
  const featuredWorks = buildFeaturedWorks(benchmarkSummary, wikiCardCount);
  const showWorks = projects.length > 0 || articles.length > 0;
  const latestMoment = moments[0];
  const musicName = favoriteShare?.name ?? '赵雷《署前街少年》';
  const musicDesc = favoriteShare?.description ?? '平时常听的一张专辑，尤其是《小行迹》。';
  const musicAttr = favoriteShare?.attribution ?? '专辑 · 包含《小行迹》《我记得》等';
  const musicCover = favoriteShare?.avatarSrc ?? '/images/recommended-shares/zhao-lei-shuqianjie-shaonian.jpg';
  const musicCoverAlt = favoriteShare?.avatarAlt ?? '赵雷《署前街少年》专辑封面';
  const musicHref = favoriteShare?.url ?? '/moments';
  const musicExternal = /^https?:\/\//i.test(musicHref);

  return (
    <main id="main-content" tabIndex={-1} className="editorial-home editorial-home--compact">
      <section className="editorial-hero home-room-hero" aria-labelledby="home-title">
        <div className="editorial-hero__lead">
          <p className="home-eyebrow">ASTER · 个人主页</p>
          <h1 id="home-title" aria-label="Aster，Aster.H 的个人博客">
            <span aria-hidden="true">
              <HomeLiveGreeting />，<span className="home-hero-name">我是 Aster.H<span className="editorial-period">.</span></span>
            </span>
          </h1>
          <div className="editorial-hero__intro">
            <p>{tagline}</p>
            {motto ? <blockquote className="home-motto">{motto}</blockquote> : null}

            <div className="home-living-pills" aria-label="近期状态与日常角落">
              <span className="home-living-pill">
                <span className="home-living-dot" aria-hidden="true" />
                正在折腾 · Voice AI 与 Agent
              </span>
              <Link className="home-living-pill home-living-pill--link" href="/moments">
                <Disc3 size={13} aria-hidden="true" />
                常听 · {musicName}
              </Link>
              <Link className="home-living-pill home-living-pill--link" href="/guestbook">
                <MessageCircle size={13} aria-hidden="true" />
                留言板坐坐
              </Link>
            </div>

            <div className="editorial-hero__actions">
              <Link className="home-read-link" href="/posts">
                开始阅读 <ArrowRight size={15} aria-hidden="true" />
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

        <div className="home-avatar-medallion">
          <HeroCharacter />
        </div>
      </section>

      <section className="home-works-section" id="projects" aria-labelledby="projects-title">
        <div className="home-section-head">
          <div className="home-section-head__copy">
            <h2 id="projects-title">顺手做的小东西</h2>
            <p>写给自己的工具、推演沙箱与离线知识库</p>
          </div>
          <Link href="/projects">全部项目 <ArrowUpRight size={15} aria-hidden="true" /></Link>
        </div>

        {showWorks ? (
          <ul className="home-works-grid">
            {featuredWorks.map((work) => (
              <li key={work.href}>
                <Link href={work.href} className="home-work-tile">
                  <span className="home-work-tile__emblem" aria-hidden="true">
                    <EditorialImage
                      src={work.emblemSrc}
                      alt={work.emblemAlt}
                      width="60"
                      height="60"
                      loading="eager"
                      decoding="async"
                    />
                  </span>
                  <div className="home-work-tile__body">
                    <div className="home-work-tile__top">
                      <span className="home-work-tile__title">
                        {work.title}
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </span>
                      <span className="home-work-tile__note">{work.note}</span>
                    </div>
                    <p>{work.description}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="editorial-empty">还没有公开项目。</p>
        )}
      </section>

      <section className="home-life-section" aria-labelledby="life-section-title">
        <div className="home-section-head">
          <div className="home-section-head__copy">
            <h2 id="life-section-title">生活碎片与近况</h2>
            <p>代码之外常听的歌、随手记下的念头和日常小折腾</p>
          </div>
          <Link id="recommendations" href="/moments">推荐分享 <ArrowUpRight size={15} aria-hidden="true" /></Link>
        </div>

        <div className="home-life-grid">
          <article className="home-life-card home-life-card--music" aria-labelledby="daily-music-title">
            <div className="home-life-card__head">
              <h3 id="daily-music-title">
                <Disc3 size={14} aria-hidden="true" />
                最近在听
              </h3>
              <Link href="/moments?kind=favorite">日常爱好 <ArrowUpRight size={12} aria-hidden="true" /></Link>
            </div>
            <a
              className="home-music-item"
              href={musicHref}
              target={musicExternal ? '_blank' : undefined}
              rel={musicExternal ? 'noopener noreferrer' : undefined}
            >
              <span className="home-music-cover">
                <EditorialImage
                  src={musicCover}
                  alt={musicCoverAlt}
                  width="136"
                  height="136"
                  loading="eager"
                  decoding="async"
                  fallback={<Disc3 size={22} aria-hidden="true" />}
                />
              </span>
              <span className="home-music-copy">
                <strong>{musicName}</strong>
                <small>{musicDesc}</small>
                <em>{musicAttr}</em>
              </span>
              <ArrowUpRight size={14} className="home-music-arrow" aria-hidden="true" />
            </a>
            <div className="home-life-card__foot">
              <span>写代码和打游戏间隙的循环歌单</span>
              <Link href="/moments">去听听看 →</Link>
            </div>
          </article>

          <article className="home-life-card home-life-card--note" aria-labelledby="daily-moment-title">
            <div className="home-life-card__head">
              <h3 id="daily-moment-title">
                <Feather size={14} aria-hidden="true" />
                随手记 · 碎片
              </h3>
              <Link href="/guestbook">留言板 <ArrowUpRight size={12} aria-hidden="true" /></Link>
            </div>
            {latestMoment ? (
              <div className="home-moment-body">
                <div className="home-moment-head">
                  <p className="home-moment-title">{latestMoment.title}</p>
                  <time dateTime={latestMoment.publishedAt}>
                    {latestMoment.publishedAt.slice(0, 10).replaceAll('-', '.')}
                  </time>
                </div>
                {latestMoment.summary ? <p className="home-moment-text">{latestMoment.summary}</p> : null}
              </div>
            ) : (
              <div className="home-moment-body">
                <p className="home-moment-text">平时冒出来的小想法和日常碎片都会记在这里，路过也可以去留言板打个招呼。</p>
              </div>
            )}
            <Link className="home-fish-feature" href="/projects/qq-fish">
              <span className="home-fish-badge" aria-hidden="true">
                <EditorialImage
                  src="/images/projects/qq-fish/whale-portrait.png"
                  alt=""
                  width="34"
                  height="34"
                  loading="eager"
                  decoding="async"
                />
              </span>
              <span className="home-fish-feature__copy">
                <strong>在 QQ 里养了只大肥鱼</strong>
                <small>装上记忆、表情包和声音的小折腾</small>
              </span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </article>

          <article className="home-life-card" aria-labelledby="daily-picks-title">
            <div className="home-life-card__head">
              <h3 id="daily-picks-title">
                <Sparkles size={14} aria-hidden="true" />
                顺手收藏 &amp; 习惯
              </h3>
              <Link href="/moments">全部 {totalShareCount} 项 <ArrowUpRight size={12} aria-hidden="true" /></Link>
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
            <Link className="home-habit-row" href="/leetcode">
              <Code2 size={15} aria-hidden="true" />
              <span className="home-habit-row__copy">
                <strong>刷题日记</strong>
                <small>{studyDays > 0 ? `Hot100 复习 · 累计打卡 ${studyDays} 天` : '算法思路与定期复习'}</small>
              </span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </article>
        </div>
      </section>

      <section className="home-notes-section" id="latest" aria-labelledby="latest-title">
        <div className="home-section-head">
          <div className="home-section-head__copy">
            <h2 id="latest-title">最近写下的</h2>
            <p>挑几篇近期的，完整内容都在文章页</p>
          </div>
          <div className="home-section-head__links">
            {articles.length > 0 ? <Link href="/posts?authorship=human">只看手写</Link> : null}
            <Link href="/posts">全部文章 <ArrowUpRight size={15} aria-hidden="true" /></Link>
          </div>
        </div>

        {articles.length > 0 ? (
          <ul className="home-writing-index">
            {articles.map((item) => <CompactArticleRow key={item.id} item={item} />)}
          </ul>
        ) : (
          <p className="editorial-empty">还没有公开文章。</p>
        )}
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

function CompactArticleRow({ item }: { item: SiteContentItem }) {
  const heading = getHomeArticleHeading(item);
  return (
    <li>
      <Link
        className="home-writing-row"
        href={getContentHref(item)}
        aria-label={item.title}
      >
        <time className="home-writing-row__date" dateTime={item.publishedAt}>
          {item.publishedAt.slice(0, 10).replaceAll('-', '.')}
        </time>
        <span className="home-writing-row__main">
          <h3>{heading.title}</h3>
          {heading.issue ? <span className="home-article-issue">#{heading.issue}</span> : null}
        </span>
        <span className="home-writing-row__tail">
          <AuthorshipBadge authorship={item.authorship} sourceType={item.sourceType} size="sm" />
          <ArrowUpRight size={14} className="home-writing-row__arrow" aria-hidden="true" />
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
