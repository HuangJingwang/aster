import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { EditorialImage } from './EditorialImage';
import type { SiteContentItem } from '@/lib/content-types';
import { getHomeArticleHeading } from '@/lib/editorial-home';
import { getContentCover } from '@/lib/content-cover';
import type { SiteSocialLink } from '@/lib/settings';
import { getContentHref } from '@/lib/content-routing';
import { HeroCharacter } from './EditorialMotion';

function buildHomeEntries(hasNotes: boolean) {
  return [
    { href: '/moments', label: '推荐分享', description: '工具、网站与开源项目' },
    hasNotes
      ? { href: '/notes', label: '笔记', description: '零散想法与技术片段' }
      : { href: '/series', label: '专题', description: '按系列连贯读长期主题' },
    { href: '/leetcode', label: '刷题日记', description: 'LeetCode 进度与复习' },
    { href: '/archives', label: '归档', description: '按时间回看全部内容' },
  ];
}

export interface HomeBenchmarkSummary {
  editionCount: number;
  spanLabel: string;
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
  const showCraftStage = projects.length > 0 || articles.length > 0;

  return <main id="main-content" tabIndex={-1} className="editorial-home editorial-home--compact">
    <section className="editorial-hero" aria-labelledby="home-title">
      <div className="editorial-hero__lead">
        <p className="editorial-now-pill">
          <span className="editorial-now-dot" aria-hidden="true" />
          <span>NOW · 实时语音系统 · Agent 自愈护栏 · 本地知识编译</span>
        </p>
        <h1 id="home-title" aria-label="Aster，Aster.H 的个人博客"><span aria-hidden="true">ASTER<span className="editorial-period">.</span></span></h1>
        <div className="editorial-hero__intro">
          <p>你好，我是 Aster.H。</p>
          <p>做能跑、能测的 AI 工程工具，也把真实踩坑与架构取舍写成公开笔记。</p>
          <div className="editorial-hero__actions">
            <Link className="editorial-action" href="/posts">开始阅读 <ArrowUpRight size={17} aria-hidden="true" /></Link>
            <Link className="editorial-action-secondary" href="/voice-benchmark">语音活榜单 <ArrowUpRight size={15} aria-hidden="true" /></Link>
            <Link className="editorial-action-secondary" href="/voice-lab">架构沙箱 <ArrowUpRight size={15} aria-hidden="true" /></Link>
            {socialLinks.length > 0 && <nav className="editorial-social" aria-label="社交主页">{socialLinks.map(link => <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={`${link.label}（在新标签页打开）`}><SocialIcon href={link.href} /><span>{link.label}</span><ArrowUpRight size={14} aria-hidden="true" /></a>)}</nav>}
          </div>
        </div>
      </div>
      <HeroCharacter />
    </section>

    <section className="home-craft-stage" id="projects" aria-labelledby="projects-title">
      <div className="home-section-head">
        <div>
          <h2 id="projects-title">代表作品与交互实验</h2>
          <p className="home-section-sub">把实时语音评测、状态机沙箱、Agent 自愈与个人知识引擎做成可直接打开的公开作品</p>
        </div>
        <Link href="/projects">全部项目 <ArrowUpRight size={14} aria-hidden="true" /></Link>
      </div>

      {showCraftStage ? (
        <div className="home-bento-grid">
          <Link className="home-bento-card home-bento-card--feature home-bento-card--bench" href="/voice-benchmark">
            <div className="home-bento-card__body">
              <div className="home-bento-card__top">
                <span className="home-bento-card__kicker">VOICE BENCHMARK · 在线活榜单</span>
                <span className="home-bento-card__pill">{benchmarkSummary.editionCount} 期快照 · 速度 × 成本</span>
              </div>
              <h3>中文 Voice AI 评测基准站</h3>
              <p>按期切换 {benchmarkSummary.spanLabel} 实测快照，查看延迟 × 成本最优边界、月度通话成本估算与多模型并排对比。</p>
              <span className="home-bento-card__cta">直接打开评测榜单 <ArrowUpRight size={15} aria-hidden="true" /></span>
            </div>
            <span className="home-bento-card__art" aria-hidden="true">
              <EditorialImage src="/images/projects/voice-benchmark-avatar.svg" alt="" width="116" height="116" loading="eager" decoding="async" />
            </span>
          </Link>

          <Link className="home-bento-card home-bento-card--feature home-bento-card--lab" href="/voice-lab">
            <div className="home-bento-card__body">
              <div className="home-bento-card__top">
                <span className="home-bento-card__kicker">VOICE LAB · 交互沙箱</span>
                <span className="home-bento-card__pill">三范式对比 · 6 节点状态机</span>
              </div>
              <h3>Mina / Voice Agent 推演沙箱</h3>
              <p>切换原生全双工、混合双循环与级联架构，步进推演 &lt;50ms 抢话停播、Write-Once 幂等重试与故障恢复。</p>
              <span className="home-bento-card__cta">启动交互式沙箱 <ArrowUpRight size={15} aria-hidden="true" /></span>
            </div>
            <span className="home-bento-card__art" aria-hidden="true">
              <EditorialImage src="/images/projects/voice-lab-avatar.svg" alt="" width="116" height="116" loading="eager" decoding="async" />
            </span>
          </Link>

          <Link className="home-bento-card home-bento-card--compact home-bento-card--harness" href="/projects/agentic-self-heal-harness">
            <div className="home-bento-card__top">
              <span className="home-bento-card__kicker">SELF-HEAL HARNESS · v0.2.0</span>
              <span className="home-bento-card__pill">Git Worktree · 4 层熔断</span>
            </div>
            <div className="home-bento-card__compact-row">
              <div>
                <h3>Agentic Self-Heal Harness</h3>
                <p>零依赖 Agent 自愈底座：隔离分支护栏、反思重试、反测试作弊与 OTel 追踪。</p>
              </div>
              <span className="home-bento-card__mini-art" aria-hidden="true">
                <EditorialImage src="/images/projects/agentic-self-heal-harness-avatar.svg" alt="" width="64" height="64" loading="lazy" />
              </span>
            </div>
            <span className="home-bento-card__cta">了解开源框架 <ArrowUpRight size={15} aria-hidden="true" /></span>
          </Link>

          <Link className="home-bento-card home-bento-card--compact home-bento-card--wiki" href="/projects/personal-llm-wiki">
            <div className="home-bento-card__top">
              <span className="home-bento-card__kicker">PERSONAL LLM WIKI · v0.1.0</span>
              <span className="home-bento-card__pill">OKF 0.2 · FTS5 + PPR</span>
            </div>
            <div className="home-bento-card__compact-row">
              <div>
                <h3>Personal OKF / LLM Wiki</h3>
                <p>离线编译型个人知识库：双向 Markdown、七层脱敏、多跳检索与 Agent 上下文包。</p>
              </div>
              <span className="home-bento-card__mini-art" aria-hidden="true">
                <EditorialImage src="/images/projects/personal-llm-wiki-avatar.svg" alt="" width="64" height="64" loading="lazy" />
              </span>
            </div>
            <span className="home-bento-card__cta">了解知识引擎 <ArrowUpRight size={15} aria-hidden="true" /></span>
          </Link>
        </div>
      ) : (
        <p className="editorial-empty">还没有公开项目。</p>
      )}
    </section>

    <section className="home-writing-index" id="latest" aria-labelledby="latest-title">
      <div className="home-section-head">
        <div>
          <h2 id="latest-title">最近写作</h2>
          <p className="home-section-sub">问题驱动的架构笔记、评测追踪与开源复盘</p>
        </div>
        <Link href="/posts">全部文章 <ArrowUpRight size={14} aria-hidden="true" /></Link>
      </div>

      {articles.length > 0 ? (
        <div className="home-writing-list">
          {articles.map((item) => <WritingIndexRow key={item.id} item={item} />)}
        </div>
      ) : (
        <p className="editorial-empty">还没有公开文章。</p>
      )}
    </section>

    <nav className="home-explore-strip" aria-label="更多栏目">
      {homeEntries.map(entry => (
        <Link key={entry.href} id={entry.href === '/moments' ? 'recommendations' : undefined} href={entry.href}>
          <div className="home-explore-strip__head">
            <span>{entry.label}</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </div>
          <p>{entry.description}</p>
        </Link>
      ))}
    </nav>
  </main>;
}

function WritingIndexRow({ item }: { item: SiteContentItem }) {
  const heading = getHomeArticleHeading(item);
  const cover = getContentCover(item);
  return <Link className={`home-writing-row${cover ? ' home-writing-row--with-thumb' : ''}`} href={getContentHref(item)} aria-label={item.title}>
    <time className="home-writing-row__date" dateTime={item.publishedAt}>{item.publishedAt.slice(0, 10).replaceAll('-', '.')}</time>
    <div className="home-writing-row__main">
      <div className="home-writing-row__meta">
        <span className="home-writing-row__kicker">{heading.kicker}</span>
        {heading.issue ? <span className="home-writing-row__issue">#{heading.issue}</span> : null}
      </div>
      <h3>{heading.title}</h3>
      {item.summary ? <p>{item.summary}</p> : null}
    </div>
    {cover ? (
      <span className="home-writing-row__thumb" aria-hidden="true">
        <EditorialImage src={cover.thumbnailUrl ?? cover.imageUrl} alt="" width="96" height="70" loading="lazy" decoding="async" />
      </span>
    ) : null}
    <span className="home-writing-row__arrow" aria-hidden="true"><ArrowUpRight size={17} /></span>
  </Link>;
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
