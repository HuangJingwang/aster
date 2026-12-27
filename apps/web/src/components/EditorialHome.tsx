import Link from 'next/link';
import {
  Archive,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Code2,
  Feather,
  Layers,
  Music2,
  Play,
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
import { HomeVinylPlayer } from './HomeVinylPlayer';

function buildHomeEntries(hasNotes: boolean) {
  return [
    { href: '/moments', label: '推荐分享', description: '常用工具、开源仓库和循环的歌', icon: Bookmark },
    hasNotes
      ? { href: '/notes', label: '笔记', description: '零碎想法和随手记的片段', icon: Layers }
      : { href: '/series', label: '专题', description: '同一个坑连续写下来的系列', icon: Layers },
    { href: '/wiki', label: '个人知识库', description: '离线整理的双向技术卡片', icon: BookOpen },
    { href: '/leetcode', label: '刷题日记', description: '偶尔练手保持手感的解题记录', icon: Code2 },
    { href: '/archives', label: '全部归档', description: '按时间倒着翻站里的全部内容', icon: Archive },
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
      summary: '每隔两周测一次市面上的语音模型，把 67 款模型的延迟和价格做成能筛选、能算账的活表，选型前直接对照着看。',
      highlights: [
        '收录 67 款实时语音与多模态模型，能按期对比变化',
        '支持对数/线性散点图切换、折中边界连线与多模型并排',
        '内置月度通话分钟成本估算，也能直接导出 CSV',
      ],
      ctaLabel: '进入评测站',
      emblemSrc: '/images/projects/voice-benchmark-cover.jpg',
      emblemAlt: '中文 Voice AI 评测基准站作品封面缩略图',
      previewSrc: '/images/projects/voice-benchmark-cover.jpg',
      previewAlt: '中文 Voice AI 评测基准站工业设计雕塑封面：速度与成本最优折中曲线',
    },
    {
      id: 'voice-lab',
      index: '02',
      href: '/voice-lab',
      displayUrl: 'asterh.me/voice-lab',
      tabLabel: 'Mina 推演沙箱',
      title: 'Mina / Voice Agent 推演沙箱',
      note: '6 节点交互手记',
      summary: '做实时语音会议助手时踩过不少并发坑，干脆把前后台解耦、抢话停播和超时重试做成能一步步点着看的沙箱。',
      highlights: [
        '6 模块拓扑实时联动，直观看到前后台解耦和共享屏幕采集',
        '支持手动注入抢话打断、工具超时、屏幕改数字等 6 类故障',
        '键盘就能单步推进或回退，看清 Write-Once 幂等怎么兜底',
      ],
      ctaLabel: '打开推演沙箱',
      emblemSrc: '/images/projects/voice-lab-cover.jpg',
      emblemAlt: 'Mina Voice Agent 推演沙箱作品封面缩略图',
      previewSrc: '/images/projects/voice-lab-cover.jpg',
      previewAlt: 'Mina Voice Agent 推演沙箱工业设计雕塑封面：前后台双循环硬件滑轨模型',
    },
    {
      id: 'personal-wiki',
      index: '03',
      href: '/wiki',
      displayUrl: 'asterh.me/wiki',
      tabLabel: '个人知识库',
      title: '编译型个人知识库',
      note: wikiCardCount > 0 ? `已沉淀 ${wikiCardCount} 张卡片` : '思源风三栏工作台',
      summary: '平时踩过的坑、读过的文章太散，按 OKF 0.2 整理成双向链接卡片，本机脱敏后同步到站里，方便自己随时翻。',
      highlights: [
        `已有 ${wikiCardCount > 0 ? wikiCardCount : 35} 张卡片，分概念、工程模式和架构决策`,
        '思源笔记风三栏布局，支持图谱漫游、反链跳转和搜索过滤',
        '人机分区维护：机器负责整理索引，人工备注只留自己的判断',
      ],
      ctaLabel: '逛逛知识库',
      emblemSrc: '/images/projects/personal-llm-wiki-cover.jpg',
      emblemAlt: '个人知识库作品封面缩略图',
      previewSrc: '/images/projects/personal-llm-wiki-cover.jpg',
      previewAlt: '编译型个人知识库工业设计雕塑封面：木石索引卡片盒与知识关系节点模型',
    },
    {
      id: 'self-heal-harness',
      index: '04',
      href: '/projects/agentic-self-heal-harness',
      displayUrl: 'asterh.me/projects/agentic-self-heal-harness',
      tabLabel: 'Agent 自愈护栏',
      title: 'Agentic Self-Heal Harness',
      note: '隔离分支 · 四层熔断',
      summary: '让 Coding Agent 自己修 Bug 最怕死循环或乱删测试，给它套了层本地护栏：隔离分支跑、超限就熔断、修完人审批。',
      highlights: [
        '每次修复都在独立 Git Worktree 里跑，不碰主工作区',
        '4 层熔断账本 + 脱敏证据留存，连败自动停手交给人看',
        '防作弊守卫专门盯着 Agent，防止它删断言凑绿灯',
      ],
      ctaLabel: '查看架构详情',
      emblemSrc: '/images/projects/agentic-self-heal-harness-cover.jpg',
      emblemAlt: 'Agentic Self-Heal Harness 作品封面缩略图',
      previewSrc: '/images/projects/agentic-self-heal-harness-cover.jpg',
      previewAlt: 'Agentic Self-Heal Harness 工业设计雕塑封面：隔离导轨与安全熔断机械护栏',
    },
  ];
}

export function EditorialHome({
  articles,
  projects,
  moments = [],
  motto = '去向同样地方的人很多，而走在角落的人却只有我。',
  tagline = '平时写后端和 AI，下班和朋友打游戏。',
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
                  {tagline}
                </span>
              </span>
            </h1>

            <div className="editorial-hero__intro">
              {motto ? (
                <a className="home-hero-lyric" href="#music-player" aria-label="跳转到常听歌单：赵雷《小行迹》">
                  <span className="home-hero-lyric__icon" aria-hidden="true">
                    <Music2 size={14} />
                  </span>
                  <span className="home-hero-lyric__body">
                    <span className="home-hero-lyric__line">{motto}</span>
                    <span className="home-hero-lyric__meta">
                      赵雷 · 《小行迹》
                      <Play size={10} aria-hidden="true" />
                    </span>
                  </span>
                </a>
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
            {articles.map((item) => <CompactArticleRow key={item.id} item={item} />)}
          </ul>
        ) : (
          <p className="editorial-empty">还没有公开文章。</p>
        )}
      </section>

      {/* Chapter 5: Honest Personal Closing Band + Quiet Exploration Strip */}
      <section className="home-closing-band" aria-labelledby="closing-cta-title">
        <div className="home-closing-band__copy">
          <p className="home-chapter__eyebrow">ABOUT · 认识一下</p>
          <h2 id="closing-cta-title">逛到这儿了，去关于页看看歌词票根？</h2>
          <p>那边有我最喜欢的《小行迹》年度听歌纪念票，也写了这个小站是怎么一点点搭起来的。</p>
        </div>
        <div className="home-closing-band__actions">
          <Link className="home-btn home-btn--primary" href="/about">
            去关于页看看
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <a
            className="home-btn home-btn--outline"
            href="https://github.com/HuangJingwang"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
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
