import Link from 'next/link';
import {
  Archive,
  ArrowDown,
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
import { HomeShowcaseStage, type HomeShowcaseWork } from './HomeShowcaseStage';

const lyricLines = [
  '去向同样地方的人很多',
  '而走在角落的人却只有我',
  '我只想静静离开独自徘徊',
  '在这陌生却最自由的时刻',
] as const;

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

function buildShowcaseWorks(benchmarkSummary: HomeBenchmarkSummary, wikiCardCount: number): HomeShowcaseWork[] {
  return [
    {
      id: 'voice-benchmark',
      index: '01',
      href: '/voice-benchmark',
      displayUrl: 'asterh.me/voice-benchmark',
      tabLabel: 'Voice AI 评测站',
      title: '中文 Voice AI 评测基准站',
      note: `${benchmarkSummary.editionCount} 期快照 · 速度 × 成本`,
      summary: '把双周持续追踪的 67 款语音模型速度和价格整理成可交互的评测活表，帮你一眼看清性价比折中边界，不再凭感觉盲选模型。',
      highlights: [
        '收录 67 款实时语音与多模态模型，支持按期回看演变',
        '支持对数/线性视角切换、最优折中连线与多模型并排对比',
        '内置月度通话分钟数成本估算与 CSV 一键导出',
      ],
      ctaLabel: '进入评测基准站',
      emblemSrc: '/images/projects/voice-benchmark-avatar.svg',
      emblemAlt: '中文 Voice AI 评测基准站图标',
      previewSrc: '/images/projects/voice-benchmark-preview.png',
      previewAlt: '中文 Voice AI 评测基准站多目标权衡散点图界面预览',
    },
    {
      id: 'voice-lab',
      index: '02',
      href: '/voice-lab',
      displayUrl: 'asterh.me/voice-lab',
      tabLabel: 'Mina 推演沙箱',
      title: 'Mina / Voice Agent 推演沙箱',
      note: '6 节点交互手记',
      summary: '把实时语音会议助手最容易踩坑的工程链路做成能单步推进、能随时注入故障的交互沙箱，把并发时序拆开给你看。',
      highlights: [
        '6 模块实时拓扑联动，直观演示前后台解耦与共享屏幕采集',
        '一键注入抢话打断、工具超时、屏幕改数字、网络抖动等 6 类故障',
        '支持键盘步进、回退重放与 Write-Once 幂等收口验证',
      ],
      ctaLabel: '打开推演沙箱',
      emblemSrc: '/images/projects/voice-lab-avatar.svg',
      emblemAlt: 'Mina Voice Agent 推演沙箱图标',
      previewSrc: '/images/projects/voice-lab-notebook.png',
      previewAlt: 'Mina Voice Agent 推演沙箱六模块拓扑交互界面预览',
    },
    {
      id: 'personal-wiki',
      index: '03',
      href: '/wiki',
      displayUrl: 'asterh.me/wiki',
      tabLabel: '个人知识库',
      title: '编译型个人知识库',
      note: wikiCardCount > 0 ? `已沉淀 ${wikiCardCount} 张卡片` : '思源风三栏工作台',
      summary: '把散落在本机、博客和复盘里的工程经验按 OKF 0.2 结构整理成双向链接卡片，经脱敏同步到站内，断网也能顺手翻阅。',
      highlights: [
        `已沉淀 ${wikiCardCount > 0 ? wikiCardCount : 35} 张结构化卡片，涵盖概念、模式与架构决策`,
        '思源笔记风三栏布局，支持图谱漫游、反链跳转与关键词过滤',
        '人机分区维护：机器负责提炼归档，人工备注保留个人判断',
      ],
      ctaLabel: '浏览知识库',
      emblemSrc: '/images/projects/personal-llm-wiki-avatar.svg',
      emblemAlt: '个人知识库离线图谱图标',
      previewSrc: '/images/projects/personal-llm-wiki-workbench.png',
      previewAlt: '编译型个人知识库图谱与阅读工作台界面预览',
    },
    {
      id: 'self-heal-harness',
      index: '04',
      href: '/projects/agentic-self-heal-harness',
      displayUrl: 'asterh.me/projects/agentic-self-heal-harness',
      tabLabel: 'Agent 自愈护栏',
      title: 'Agentic Self-Heal Harness',
      note: '隔离分支 · 四层熔断',
      summary: '给自动修 Bug 的 Coding Agent 装上一套确定性工程护栏：把盲目循环重试收敛成可审计、可回滚、防删测试的安全闭环。',
      highlights: [
        '每次修复跑在独立 Git Worktree，绝不污染主工作区',
        '4 层防循环熔断账本 + 脱敏证据归档，超限自动收手交人审批',
        '反测试作弊守卫，拦截 Agent 通过删断言「伪造绿灯」',
      ],
      ctaLabel: '查看架构详情',
      emblemSrc: '/images/projects/agentic-self-heal-harness-avatar.svg',
      emblemAlt: 'Agentic Self-Heal Harness 护栏图标',
      previewSrc: '/images/projects/agentic-self-heal-harness-studio.png',
      previewAlt: 'Agentic Self-Heal Harness 验证健康度与工单审批台界面预览',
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
  const showcaseWorks = buildShowcaseWorks(benchmarkSummary, wikiCardCount);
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
      {/* Chapter 1: Full-Viewport Personal Brand Hero */}
      <section className="editorial-hero home-landing-hero" aria-labelledby="home-title">
        <div className="home-landing-hero__grid">
          <div className="editorial-hero__lead">
            <div className="home-status-badge">
              <span className="home-living-dot" aria-hidden="true" />
              <span>ASTER · 个人主页 · 正在折腾 Voice AI 与 Agent</span>
            </div>

            <h1 id="home-title" aria-label="Aster，Aster.H 的个人博客">
              <span aria-hidden="true">
                <span className="home-hero-greeting">
                  <HomeLiveGreeting />，我是 Aster.H<span className="editorial-period">.</span>
                </span>
                <span className="home-hero-statement">
                  写代码，造好玩的小工具，也留一点真正想说的话。
                </span>
              </span>
            </h1>

            <div className="editorial-hero__intro">
              <p>{tagline}</p>
              {motto ? <p className="home-hero-motto">“{motto}”</p> : null}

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

              <Link className="home-float-chip home-float-chip--music" href="/moments?kind=favorite">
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
              </Link>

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
              <span>Hot100 算法刷题日记</span>
            </Link>
          </li>
        </ul>
      </section>

      {/* Chapter 2: Interactive Featured Works Showcase */}
      <section className="home-chapter home-chapter--showcase" id="projects" aria-labelledby="projects-title">
        <div className="home-chapter__head home-chapter__head--center">
          <p className="home-chapter__eyebrow">FEATURED WORKS · 代表作</p>
          <h2 id="projects-title">顺手做的小东西，都能直接点开体验</h2>
          <p>不是停在想法里的草稿——选一个先看实时界面，再直接点进去玩。</p>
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

      {/* Chapter 3: Behind the Code — Life, Music & Curated Taste */}
      <section className="home-chapter home-chapter--story" aria-labelledby="life-section-title">
        <div className="home-chapter__head">
          <div>
            <p className="home-chapter__eyebrow">BEYOND CODE · 日常与温度</p>
            <h2 id="life-section-title">写代码之外，也留一点自己的喜好</h2>
          </div>
          <Link id="recommendations" className="home-chapter__link" href="/moments">
            推荐分享 <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <div className="home-story-grid">
          <article className="home-vinyl-card" aria-labelledby="daily-music-title">
            <div className="home-vinyl-card__top">
              <span className="home-card-kicker" id="daily-music-title">
                <Disc3 size={14} aria-hidden="true" />
                最近常听
              </span>
              <Link href="/moments?kind=favorite">
                日常爱好 <ArrowUpRight size={13} aria-hidden="true" />
              </Link>
            </div>

            <a
              className="home-vinyl-feature"
              href={musicHref}
              target={musicExternal ? '_blank' : undefined}
              rel={musicExternal ? 'noopener noreferrer' : undefined}
            >
              <span className="home-vinyl-sleeve">
                <span className="home-vinyl-disc" aria-hidden="true" />
                <span className="home-music-cover">
                  <EditorialImage
                    src={musicCover}
                    alt={musicCoverAlt}
                    width="200"
                    height="200"
                    loading="eager"
                    decoding="async"
                    fallback={<Disc3 size={24} aria-hidden="true" />}
                  />
                </span>
              </span>
              <span className="home-music-copy">
                <strong>{musicName}</strong>
                <small>{musicDesc}</small>
                <em>{musicAttr}</em>
              </span>
              <ArrowUpRight size={16} className="home-music-arrow" aria-hidden="true" />
            </a>

            <figure className="home-lyric-card" aria-label="喜欢的歌词">
              <blockquote>
                {lyricLines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </blockquote>
              <figcaption>—— 赵雷《小行迹》</figcaption>
            </figure>
          </article>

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
                <p className="home-moment-text">平时冒出来的小想法和日常碎片都会记在这里，路过也可以去留言板打个招呼。</p>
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
            <p className="home-chapter__eyebrow">WRITING · 写作目录</p>
            <h2 id="latest-title">最近写下的</h2>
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

      {/* Chapter 5: Warm Personal Closing CTA + Quiet Exploration Strip */}
      <section className="home-closing-band" aria-labelledby="closing-cta-title">
        <div className="home-closing-band__copy">
          <p className="home-chapter__eyebrow">SAY HELLO · 路过打个招呼</p>
          <h2 id="closing-cta-title">逛完了？欢迎来留言板坐坐</h2>
          <p>不管是聊 Voice AI、Agent 工程，还是顺便聊聊最近在玩的游戏、常听的歌，都很欢迎留一句话。</p>
        </div>
        <div className="home-closing-band__actions">
          <Link className="home-btn home-btn--primary" href="/guestbook">
            去留言板说两句
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <Link className="home-btn home-btn--outline" href="/about">
            关于 Aster.H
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
