import Link from 'next/link';
import { Archive, ArrowRight, ArrowUpRight, Bookmark, Code2, Layers } from 'lucide-react';
import type { SiteContentItem } from '@/lib/content-types';
import { getHomeArticleHeading } from '@/lib/editorial-home';
import { getContentCover } from '@/lib/content-cover';
import type { SiteSocialLink } from '@/lib/settings';
import { getContentHref } from '@/lib/content-routing';
import { EditorialImage } from './EditorialImage';
import { AuthorshipBadge } from './AuthorshipBadge';
import { HeroCharacter, TiltMedia } from './EditorialMotion';

function buildHomeEntries(hasNotes: boolean) {
  return [
    { href: '/moments', label: '推荐分享', description: '挑出来的工具、网站与开源项目', icon: Bookmark },
    hasNotes
      ? { href: '/notes', label: '笔记', description: '零散想法与顺手记下的片段', icon: Layers }
      : { href: '/series', label: '专题', description: '按主题连贯读完一个长期系列', icon: Layers },
    { href: '/leetcode', label: '刷题日记', description: '算法思路记录与定期复习', icon: Code2 },
    { href: '/archives', label: '全部归档', description: '按时间轴回看写过的全部内容', icon: Archive },
  ];
}

export interface HomeBenchmarkSummary {
  editionCount: number;
  spanLabel: string;
}

interface HomeWorkShowcase {
  href: string;
  title: string;
  note: string;
  description: string;
  previewSrc: string;
  previewAlt: string;
}

function buildFeaturedWorks(benchmarkSummary: HomeBenchmarkSummary): HomeWorkShowcase[] {
  return [
    {
      href: '/voice-benchmark',
      title: '中文 Voice AI 评测基准站',
      note: `${benchmarkSummary.editionCount} 期快照 · 速度 × 成本`,
      description: '把双周跟踪的 67 款语音模型速度和价格做成一张可筛选的活表，方便自己做选型权衡。',
      previewSrc: '/images/projects/voice-benchmark-cover.jpg',
      previewAlt: 'VOICE BENCHMARK · SPEED × COST：暖白洞石面上暗钛抛物线轨道托起四颗哑光陶瓷前沿球体与三颗磨砂玻璃对照点',
    },
    {
      href: '/voice-lab',
      title: 'Mina / Voice Agent 推演沙箱',
      note: '6 节点交互沙箱',
      description: '把实时语音助手的前后台解耦、抢话停播和超时幂等重放，做成能一步步点着看的交互手记。',
      previewSrc: '/images/projects/voice-lab-cover.jpg',
      previewAlt: 'VOICE AGENT LAB · DUAL-LOOP SANDBOX：双平行哑光象牙白精密轨道、陶土声波旋钮、深岩状态块与青灰陶瓷核验环',
    },
    {
      href: '/projects/agentic-self-heal-harness',
      title: 'Agentic Self-Heal Harness',
      note: '隔离分支 · 四层熔断',
      description: '给自动修 Bug 的 Coding Agent 加上护栏：隔离 worktree、防循环熔断与反删断言。',
      previewSrc: '/images/projects/agentic-self-heal-harness-cover.jpg',
      previewAlt: 'SELF-HEAL HARNESS · ISOLATED GUARDRAIL：深灰页岩底座上的拉丝铝主干轨与钴蓝隔离卡槽、陶土熔断拨片及黄铜青灰核验珠',
    },
    {
      href: '/projects/personal-llm-wiki',
      title: 'Personal OKF / LLM Wiki',
      note: '离线知识图谱',
      description: '自己用的离线知识编译工具，把博客和复盘整理成双向链接卡片，断网也能多跳检索。',
      previewSrc: '/images/projects/personal-llm-wiki-cover.jpg',
      previewAlt: 'PERSONAL LLM WIKI · OFFLINE KNOWLEDGE：洞石拼白蜡木索引盒盛装彩色标签棉纸卡片，旁置黄铜串联五球陶瓷知识星图镇纸',
    },
  ];
}

export function EditorialHome({
  articles,
  projects,
  socialLinks = [],
  hasNotes = false,
  benchmarkSummary = { editionCount: 5, spanLabel: '2026.11–12' },
}: {
  articles: SiteContentItem[];
  projects: SiteContentItem[];
  socialLinks?: SiteSocialLink[];
  hasNotes?: boolean;
  benchmarkSummary?: HomeBenchmarkSummary;
}) {
  const homeEntries = buildHomeEntries(hasNotes);
  const featuredWorks = buildFeaturedWorks(benchmarkSummary);
  const showWorks = projects.length > 0 || articles.length > 0;
  const [leadArticle, ...secondaryArticles] = articles;

  return <main id="main-content" tabIndex={-1} className="editorial-home editorial-home--compact">
    <section className="editorial-hero" aria-labelledby="home-title">
      <div className="editorial-hero__lead">
        <h1 id="home-title" aria-label="Aster，Aster.H 的个人博客">
          <span aria-hidden="true">ASTER<span className="editorial-period">.</span></span>
        </h1>
        <div className="editorial-hero__intro">
          <p>你好，我是 Aster.H。</p>
          <p>
            写代码，也认真把做过的事记下来。这段时间主要在折腾实时语音交互、Coding Agent 的工程边界，顺手也做点自己天天用得上的小作品。
          </p>
          <div className="editorial-hero__actions">
            <Link className="editorial-action" href="/posts">开始阅读 <ArrowRight size={16} aria-hidden="true" /></Link>
            <Link className="editorial-text-link" href="/about">关于我</Link>
            {socialLinks.length > 0 && (
              <nav className="editorial-social" aria-label="社交主页">
                {socialLinks.map(link => (
                  <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={`${link.label}（在新标签页打开）`}>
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
      <div className="editorial-hero__figure">
        <HeroCharacter />
      </div>
    </section>

    <section className="home-magazine-section" id="latest" aria-labelledby="latest-title">
      <div className="home-section-head">
        <div className="home-section-head__copy">
          <h2 id="latest-title">最近写作</h2>
          <p>工程实践、系统拆解与双周观察</p>
        </div>
        <Link href="/posts">全部文章 <ArrowUpRight size={15} aria-hidden="true" /></Link>
      </div>

      {leadArticle ? (
        <div className={`home-writing-spread${secondaryArticles.length === 0 ? ' home-writing-spread--single' : ''}`}>
          <LeadArticleCard item={leadArticle} />
          {secondaryArticles.length > 0 && (
            <ul className="home-writing-index">
              {secondaryArticles.map((item) => <SecondaryArticleRow key={item.id} item={item} />)}
            </ul>
          )}
        </div>
      ) : (
        <p className="editorial-empty">还没有公开文章。</p>
      )}
    </section>

    <section className="home-magazine-section" id="projects" aria-labelledby="projects-title">
      <div className="home-section-head">
        <div className="home-section-head__copy">
          <h2 id="projects-title">做的几个作品</h2>
          <p>能直接点开体验的评测榜、推演沙箱与开源小件</p>
        </div>
        <Link href="/projects">全部项目 <ArrowUpRight size={15} aria-hidden="true" /></Link>
      </div>

      {showWorks ? (
        <ul className="home-works-grid">
          {featuredWorks.map((work) => (
            <li key={work.href}>
              <Link href={work.href} className="home-work-card">
                <div className="home-work-card__media">
                  <EditorialImage
                    src={work.previewSrc}
                    alt={work.previewAlt}
                    width="1024"
                    height="640"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="home-work-card__caption">
                  <div className="home-work-card__head">
                    <span className="home-work-card__title">
                      {work.title}
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </span>
                    <span className="home-work-card__note">{work.note}</span>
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

    <nav className="home-explore-strip" aria-label="更多栏目">
      {homeEntries.map((entry) => {
        const Icon = entry.icon;
        return (
          <Link key={entry.href} id={entry.href === '/moments' ? 'recommendations' : undefined} href={entry.href} className="home-explore-link">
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

function LeadArticleCard({ item }: { item: SiteContentItem }) {
  const heading = getHomeArticleHeading(item);
  const cover = getContentCover(item);
  return (
    <article className="home-lead-article">
      <Link className="home-lead-article__link" href={getContentHref(item)} aria-label={item.title}>
        {cover && (
          <TiltMedia className="home-lead-article__tilt">
            <div className="home-lead-article__media">
              <EditorialImage
                src={cover.imageUrl}
                alt={cover.altText}
                width="960"
                height="600"
                loading="eager"
                decoding="async"
              />
            </div>
          </TiltMedia>
        )}
        <div className="home-lead-article__body">
          <div className="home-lead-article__meta">
            <time dateTime={item.publishedAt}>{item.publishedAt.slice(0, 10).replaceAll('-', '.')}</time>
            {heading.kicker ? <><span>·</span><span>{heading.kicker}</span></> : null}
            {heading.issue ? <span className="home-article-issue">#{heading.issue}</span> : null}
            <AuthorshipBadge authorship={item.authorship} sourceType={item.sourceType} size="sm" />
          </div>
          <h3>{heading.title}</h3>
          {item.summary && <p className="home-lead-article__summary">{item.summary}</p>}
          <span className="home-lead-article__more">
            阅读全文 <ArrowRight size={14} aria-hidden="true" />
          </span>
        </div>
      </Link>
    </article>
  );
}

function SecondaryArticleRow({ item }: { item: SiteContentItem }) {
  const heading = getHomeArticleHeading(item);
  const cover = getContentCover(item);
  return (
    <li>
      <Link className={`home-writing-item${cover ? ' home-writing-item--with-thumb' : ''}`} href={getContentHref(item)} aria-label={item.title}>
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
              width="272"
              height="172"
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
  return brand ? <img className={`editorial-social__icon editorial-social__icon--${brand}`} src={`/images/reference-social/${brand}.svg`} width="22" height="22" alt="" aria-hidden="true" /> : null;
}
