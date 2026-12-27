import Link from 'next/link';
import {
  Archive,
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Bookmark,
  BookOpen,
  Code2,
  Disc3,
  Feather,
  Layers,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Workflow,
} from 'lucide-react';
import type { SiteContentItem } from '@/lib/content-types';
import { getHomeArticleHeading } from '@/lib/editorial-home';
import { getContentCover } from '@/lib/content-cover';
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
  tone: 'blue' | 'terracotta' | 'sage' | 'slate';
  icon: typeof AudioLines;
}

function buildFeaturedWorks(benchmarkSummary: HomeBenchmarkSummary): HomeWorkItem[] {
  return [
    {
      href: '/voice-benchmark',
      title: '中文 Voice AI 评测基准站',
      note: `${benchmarkSummary.editionCount} 期快照 · 速度 × 成本`,
      description: '把双周跟踪的 67 款语音模型速度和价格做成可筛选的活表，方便自己做选型。',
      tone: 'blue',
      icon: AudioLines,
    },
    {
      href: '/voice-lab',
      title: 'Mina / Voice Agent 推演沙箱',
      note: '6 节点交互手记',
      description: '把实时语音助手的前后台解耦、抢话停播和超时幂等重放，做成一步步可点着看的沙箱。',
      tone: 'terracotta',
      icon: Workflow,
    },
    {
      href: '/wiki',
      title: '个人知识库',
      note: '思源风三栏工作台',
      description: '本机收集脱敏后同步到站内，把日常技术复盘与 Voice AI 笔记连成随时可翻的离线图谱。',
      tone: 'sage',
      icon: BookOpen,
    },
    {
      href: '/projects/agentic-self-heal-harness',
      title: 'Agentic Self-Heal Harness',
      note: '隔离分支 · 四层熔断',
      description: '给自动修 Bug 的 Coding Agent 加上护栏：隔离 worktree、防循环熔断与反删断言。',
      tone: 'slate',
      icon: ShieldCheck,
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
  wikiCardCount?: number;
  studyDays?: number;
  socialLinks?: SiteSocialLink[];
  hasNotes?: boolean;
  benchmarkSummary?: HomeBenchmarkSummary;
}) {
  const homeEntries = buildHomeEntries(hasNotes);
  const featuredWorks = buildFeaturedWorks(benchmarkSummary);
  const showWorks = projects.length > 0 || articles.length > 0;
  const latestMoment = moments[0];
  const musicName = favoriteShare?.name ?? '赵雷《署前街少年》';
  const musicDesc = favoriteShare?.description ?? '平时常听的一张专辑，尤其是《小行迹》。';
  const musicAttr = favoriteShare?.attribution ?? '专辑 · 包含《小行迹》《我记得》等';
  const musicCover = favoriteShare?.avatarSrc ?? '/images/recommended-shares/zhao-lei-shuqianjie-shaonian.jpg';
  const musicCoverAlt = favoriteShare?.avatarAlt ?? '赵雷《署前街少年》专辑封面';
  const musicHref = favoriteShare?.url ?? '/moments';
  const musicExternal = /^https?:\/\//i.test(musicHref);

  return <main id="main-content" tabIndex={-1} className="editorial-home editorial-home--compact">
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

    <div className="home-living-layout">
      <section className="home-timeline-col" id="latest" aria-labelledby="latest-title">
        <div className="home-section-head">
          <div className="home-section-head__copy">
            <h2 id="latest-title">最近写下的</h2>
            <p>技术实践，也有平时真正想说的话</p>
          </div>
          <div className="home-section-head__links">
            {articles.length > 0 ? <Link href="/posts?authorship=human">只看手写</Link> : null}
            <Link href="/posts">全部文章 <ArrowUpRight size={15} aria-hidden="true" /></Link>
          </div>
        </div>

        {articles.length > 0 ? (
          <ul className="home-writing-index">
            {articles.map((item) => <TimelineArticleRow key={item.id} item={item} />)}
          </ul>
        ) : (
          <p className="editorial-empty">还没有公开文章。</p>
        )}
      </section>

      <aside className="home-daily-rail" aria-label="日常碎片与近况">
        <section className="home-daily-card home-daily-card--note" aria-labelledby="daily-moment-title">
          <div className="home-daily-card__head">
            <h2 id="daily-moment-title">
              <Feather size={14} aria-hidden="true" />
              随手记 · 碎片
            </h2>
          </div>
          {latestMoment ? (
            <div className="home-moment-body">
              <p className="home-moment-title">{latestMoment.title}</p>
              {latestMoment.summary ? <p className="home-moment-text">{latestMoment.summary}</p> : null}
              <div className="home-moment-foot">
                <time dateTime={latestMoment.publishedAt}>
                  {latestMoment.publishedAt.slice(0, 10).replaceAll('-', '.')}
                </time>
                <Link href="/guestbook">来聊两句 →</Link>
              </div>
            </div>
          ) : (
            <div className="home-moment-body">
              <p className="home-moment-text">平时冒出来的小想法和日常碎片都会记在这里，路过也可以去留言板打个招呼。</p>
              <div className="home-moment-foot">
                <span>ASTER · 日常</span>
                <Link href="/guestbook">去留言板 →</Link>
              </div>
            </div>
          )}
        </section>

        <section className="home-daily-card home-daily-card--music" aria-labelledby="daily-music-title">
          <div className="home-daily-card__head">
            <h2 id="daily-music-title">
              <Disc3 size={14} className="home-vinyl-icon" aria-hidden="true" />
              最近在听 &amp; 喜欢
            </h2>
            <Link id="recommendations" href="/moments">推荐分享 <ArrowUpRight size={13} aria-hidden="true" /></Link>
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
                width="112"
                height="112"
                loading="eager"
                decoding="async"
                fallback={<Disc3 size={20} aria-hidden="true" />}
              />
            </span>
            <span className="home-music-copy">
              <strong>{musicName}</strong>
              <small>{musicDesc}</small>
              <em>{musicAttr}</em>
            </span>
            <ArrowUpRight size={14} className="home-music-arrow" aria-hidden="true" />
          </a>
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
        </section>

        <section className="home-daily-card" aria-labelledby="daily-footprint-title">
          <div className="home-daily-card__head">
            <h2 id="daily-footprint-title">
              <Sparkles size={14} aria-hidden="true" />
              日常足迹
            </h2>
          </div>
          <ul className="home-footprint-list">
            <li>
              <Link href="/wiki">
                <BookOpen size={15} aria-hidden="true" />
                <span>
                  <strong>个人知识库</strong>
                  <small>{wikiCardCount > 0 ? `已沉淀 ${wikiCardCount} 张技术卡片` : '离线双向笔记工作台'}</small>
                </span>
                <ArrowUpRight size={13} aria-hidden="true" />
              </Link>
            </li>
            <li>
              <Link href="/leetcode">
                <Code2 size={15} aria-hidden="true" />
                <span>
                  <strong>刷题日记</strong>
                  <small>{studyDays > 0 ? `Hot100 复习 · 累计打卡 ${studyDays} 天` : '算法思路与定期复习'}</small>
                </span>
                <ArrowUpRight size={13} aria-hidden="true" />
              </Link>
            </li>
            <li>
              <Link href="/projects/qq-fish">
                <span className="home-fish-badge" aria-hidden="true">
                  <EditorialImage
                    src="/images/projects/qq-fish/whale-portrait.png"
                    alt=""
                    width="28"
                    height="28"
                    loading="eager"
                    decoding="async"
                  />
                </span>
                <span>
                  <strong>在 QQ 里养了只大肥鱼</strong>
                  <small>装上记忆、表情包和声音的小折腾</small>
                </span>
                <ArrowUpRight size={13} aria-hidden="true" />
              </Link>
            </li>
          </ul>
        </section>
      </aside>
    </div>

    <section className="home-works-section" id="projects" aria-labelledby="projects-title">
      <div className="home-section-head">
        <div className="home-section-head__copy">
          <h2 id="projects-title">顺手做的小东西</h2>
          <p>写给自己的工具、实验和日常小玩意</p>
        </div>
        <Link href="/projects">全部项目 <ArrowUpRight size={15} aria-hidden="true" /></Link>
      </div>

      {showWorks ? (
        <ul className="home-works-grid">
          {featuredWorks.map((work) => {
            const Icon = work.icon;
            return (
              <li key={work.href}>
                <Link href={work.href} className="home-work-tile">
                  <div className="home-work-tile__top">
                    <span className={`home-work-tile__icon home-work-tile__icon--${work.tone}`} aria-hidden="true">
                      <Icon size={17} />
                    </span>
                    <span className="home-work-tile__note">{work.note}</span>
                  </div>
                  <div className="home-work-tile__body">
                    <span className="home-work-tile__title">
                      {work.title}
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </span>
                    <p>{work.description}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="editorial-empty">还没有公开项目。</p>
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
  </main>;
}

function TimelineArticleRow({ item }: { item: SiteContentItem }) {
  const heading = getHomeArticleHeading(item);
  const cover = getContentCover(item);
  return (
    <li>
      <Link
        className={`home-writing-item${cover ? ' home-writing-item--with-thumb' : ''}`}
        href={getContentHref(item)}
        aria-label={item.title}
      >
        <div className="home-writing-item__copy">
          <div className="home-writing-item__meta">
            <time dateTime={item.publishedAt}>{item.publishedAt.slice(0, 10).replaceAll('-', '.')}</time>
            {heading.kicker ? <><span>·</span><span>{heading.kicker}</span></> : null}
            {heading.issue ? <span className="home-article-issue">#{heading.issue}</span> : null}
            <AuthorshipBadge authorship={item.authorship} sourceType={item.sourceType} size="sm" />
          </div>
          <h3>{heading.title}</h3>
          {item.summary && <p>{item.summary}</p>}
        </div>
        {cover && (
          <span className="home-writing-item__thumb">
            <EditorialImage
              src={cover.thumbnailUrl ?? cover.imageUrl}
              alt={cover.altText}
              width="232"
              height="148"
              loading="eager"
              decoding="async"
            />
          </span>
        )}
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
