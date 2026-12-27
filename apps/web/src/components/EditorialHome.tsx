import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import type { SiteContentItem } from '@/lib/content-types';
import { getHomeArticleHeading } from '@/lib/editorial-home';
import type { SiteSocialLink } from '@/lib/settings';
import { getContentHref } from '@/lib/content-routing';
import { HeroCharacter } from './EditorialMotion';

function buildHomeEntries(hasNotes: boolean) {
  return [
    { href: '/moments', label: '推荐分享' },
    hasNotes ? { href: '/notes', label: '笔记' } : { href: '/series', label: '专题' },
    { href: '/leetcode', label: '刷题日记' },
    { href: '/archives', label: '全部归档' },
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
  const showWorks = projects.length > 0 || articles.length > 0;

  return <main id="main-content" tabIndex={-1} className="editorial-home editorial-home--compact">
    <section className="editorial-hero" aria-labelledby="home-title">
      <div className="editorial-hero__lead">
        <h1 id="home-title" aria-label="Aster，Aster.H 的个人博客">
          <span aria-hidden="true">ASTER<span className="editorial-period">.</span></span>
        </h1>
        <div className="editorial-hero__intro">
          <p>你好，我是 Aster.H。</p>
          <p>
            写代码，也习惯把做过的事记下来。这段时间大多在折腾实时语音交互、让 Coding Agent 老实干活的工程边界，顺手也做点自己每天用得上的小工具。
          </p>
          <p>这里没有太多规矩，放认真写过的文章、做完的几个作品，和沿途记下的想法。</p>
          <div className="editorial-hero__links">
            <Link className="editorial-text-cta" href="/posts">开始阅读 <ArrowRight size={15} aria-hidden="true" /></Link>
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
      <HeroCharacter />
    </section>

    <section className="home-prose-section" id="latest" aria-labelledby="latest-title">
      <div className="home-prose-head">
        <h2 id="latest-title">最近写作</h2>
        <Link href="/posts">全部文章 <ArrowUpRight size={14} aria-hidden="true" /></Link>
      </div>

      {articles.length > 0 ? (
        <ul className="home-writing-index">
          {articles.map((item) => <WritingLine key={item.id} item={item} />)}
        </ul>
      ) : (
        <p className="editorial-empty">还没有公开文章。</p>
      )}
    </section>

    <section className="home-prose-section" id="projects" aria-labelledby="projects-title">
      <div className="home-prose-head">
        <h2 id="projects-title">做过的东西</h2>
        <Link href="/projects">全部项目 <ArrowUpRight size={14} aria-hidden="true" /></Link>
      </div>

      {showWorks ? (
        <ul className="home-works-grid">
          <li>
            <Link href="/voice-benchmark" className="home-work-item">
              <span className="home-work-item__title">中文 Voice AI 评测基准站 <ArrowUpRight size={14} aria-hidden="true" /></span>
              <p>把双周跟踪的 67 款语音模型速度和价格整理成了一张活表（{benchmarkSummary.editionCount} 期快照 · 速度 × 成本），方便自己选型。</p>
            </Link>
          </li>
          <li>
            <Link href="/voice-lab" className="home-work-item">
              <span className="home-work-item__title">Mina / Voice Agent 推演沙箱 <ArrowUpRight size={14} aria-hidden="true" /></span>
              <p>把实时语音助手的前后台解耦、抢话停播和超时幂等重放，做成了一个能一步步点着看的交互笔记。</p>
            </Link>
          </li>
          <li>
            <Link href="/projects/agentic-self-heal-harness" className="home-work-item">
              <span className="home-work-item__title">Agentic Self-Heal Harness <ArrowUpRight size={14} aria-hidden="true" /></span>
              <p>给自动修 Bug 的 Coding Agent 加了一层确定性护栏：隔离分支、防循环熔断与反删断言，不让它改坏主分支。</p>
            </Link>
          </li>
          <li>
            <Link href="/projects/personal-llm-wiki" className="home-work-item">
              <span className="home-work-item__title">Personal OKF / LLM Wiki <ArrowUpRight size={14} aria-hidden="true" /></span>
              <p>自己用的离线知识编译小工具，把散落的博客和复盘整理成双向链接 Markdown，断网也能多跳检索。</p>
            </Link>
          </li>
        </ul>
      ) : (
        <p className="editorial-empty">还没有公开项目。</p>
      )}
    </section>

    <nav className="home-quiet-links" aria-label="更多栏目">
      <span className="home-quiet-links__label">顺路看看</span>
      <div>
        {homeEntries.map((entry) => (
          <Link key={entry.href} id={entry.href === '/moments' ? 'recommendations' : undefined} href={entry.href}>
            {entry.label}
          </Link>
        ))}
      </div>
    </nav>
  </main>;
}

function WritingLine({ item }: { item: SiteContentItem }) {
  const heading = getHomeArticleHeading(item);
  return (
    <li>
      <Link className="home-writing-line" href={getContentHref(item)} aria-label={item.title}>
        <span className="home-writing-line__title">
          <h3>{heading.title}</h3>
          {heading.issue ? <span className="home-writing-line__issue">#{heading.issue}</span> : null}
        </span>
        <time className="home-writing-line__date" dateTime={item.publishedAt}>
          {item.publishedAt.slice(0, 10).replaceAll('-', '.')}
        </time>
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
