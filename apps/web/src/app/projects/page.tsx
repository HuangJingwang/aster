import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { AuthorshipBadge } from '@/components/AuthorshipBadge';
import { EditorialImage } from '@/components/EditorialImage';
import { hasWorkMacroVisual, WorkMacroVisual } from '@/components/WorkMacroVisual';

import { SiteShell } from '@/components/SiteShell';
import { ReaderReveal } from '@/components/ReaderMotion';
import { TiltMedia } from '@/components/EditorialMotion';
import { getContentHref, type SiteContentItem } from '@/lib/content';
import { getProjectVisual } from '@/lib/project-visual';
import { loadPublicPageMetadata } from '@/lib/page-metadata';
import { loadSiteContent } from '@/lib/public-content';

export function generateMetadata() {
  return loadPublicPageMetadata({
    title: '项目',
    description: '个人项目、技术实践与开发过程记录。',
    path: '/projects',
  });
}

const DISPLAY_LINK_LABELS: Record<string, string> = {
  Website: '官方网站',
  GitHub: 'GitHub',
  Demo: '在线体验',
  Article: '深度文章',
};

const FLAGSHIP_PROJECT_SLUGS = new Set([
  'voice-ai-benchmark',
  'voice-agent-lab',
  'agentic-self-heal-harness',
  'personal-llm-wiki',
]);

export default async function ProjectsPage() {
  const projects = await loadSiteContent('project');
  const featured = projects.filter((item) => FLAGSHIP_PROJECT_SLUGS.has(item.slug ?? ''));
  const others = projects.filter((item) => !FLAGSHIP_PROJECT_SLUGS.has(item.slug ?? ''));
  const showcaseList = featured.length > 0 ? featured : projects;

  return (
    <SiteShell>
      <main className="page-main projects-page">
        <ReaderReveal className="page-title-row">
          <div className="page-title">
            <p className="eyebrow">项目记录</p>
            <h1>个人项目</h1>
            <p>把想法做出来，再把过程留下来。</p>
          </div>
        </ReaderReveal>

        <section className="projects-section" aria-labelledby="projects-featured-title">
          <div className="projects-section__head">
            <h2 id="projects-featured-title">精选代表作</h2>
            <span>{showcaseList.length} 项主力开源与交互作品</span>
          </div>
          <div className="projects-page__grid">
            {showcaseList.map((item, index) => (
              <ReaderReveal key={item.id} index={index}><ProjectShowcaseCard item={item} /></ReaderReveal>
            ))}
          </div>
        </section>

        {others.length > 0 && (
          <section className="projects-archive-section" aria-labelledby="projects-others-title">
            <div className="projects-section__head">
              <h2 id="projects-others-title">更多实践与早期项目</h2>
              <span>{others.length} 项历史与工具探索</span>
            </div>
            <ul className="projects-compact-list">
              {others.map((item) => {
                const href = getContentHref(item);
                const tags = getProjectTags(item).slice(0, 3);
                const links = getProjectLinks(item);
                const year = new Date(item.publishedAt).getFullYear();
                return (
                  <li key={item.id} className="projects-compact-row">
                    <div className="projects-compact-row__main">
                      <div className="projects-compact-row__title">
                        <Link href={href}>{item.title}</Link>
                        <AuthorshipBadge authorship={item.authorship} sourceType={item.sourceType} size="sm" />
                        <time dateTime={item.publishedAt}>{Number.isFinite(year) ? year : 'NOW'}</time>
                      </div>
                      {item.summary ? <p>{item.summary}</p> : null}
                      {tags.length > 0 ? (
                        <div className="projects-compact-row__tags">
                          {tags.map((tag) => <span key={tag}>{tag}</span>)}
                        </div>
                      ) : null}
                    </div>
                    <div className="projects-compact-row__actions">
                      <Link href={href}>详情 <ArrowUpRight size={13} aria-hidden="true" /></Link>
                      {links.slice(0, 2).map((link) => (
                        <Link
                          key={`${item.id}-${link.label}`}
                          href={link.href}
                          rel={link.external ? 'noopener noreferrer' : undefined}
                          target={link.external ? '_blank' : undefined}
                        >
                          {DISPLAY_LINK_LABELS[link.label] ?? link.label}
                          {link.external ? <ArrowUpRight size={13} aria-hidden="true" /> : null}
                        </Link>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </main>
    </SiteShell>
  );
}

function ProjectShowcaseCard({ item }: { item: SiteContentItem }) {
  const href = getContentHref(item);
  const cover = getProjectVisual(item);
  const projectTags = getProjectTags(item);
  const projectLinks = getProjectLinks(item);
  const hasDemo = projectLinks.some((link) => link.label === 'Demo');
  const year = new Date(item.publishedAt).getFullYear();

  return (
    <article className="project-showcase-card">
      <div className="project-showcase-card__header">
        {hasWorkMacroVisual(item.slug) ? (
          <Link aria-label={`查看项目：${item.title}`} className="project-showcase-card__thumbnail" href={href}>
            <WorkMacroVisual slug={item.slug} />
          </Link>
        ) : cover ? (
          <Link aria-label={`查看项目：${item.title}`} className="project-showcase-card__thumbnail" href={href}>
            <TiltMedia className="reader-project-media"><EditorialImage src={cover.imageUrl} alt={cover.altText} loading="lazy" decoding="async" /></TiltMedia>
          </Link>
        ) : null}

        <div className="project-showcase-card__intro">
          <div className="project-showcase-card__title-row">
            <h2>
              <Link href={href}>{item.title}</Link>
            </h2>
            <AuthorshipBadge authorship={item.authorship} sourceType={item.sourceType} size="sm" />
            <time dateTime={item.publishedAt}>{Number.isFinite(year) ? year : 'NOW'}</time>
          </div>

          {projectTags.length > 0 && (
            <div className="project-showcase-card__tags" aria-label="项目标签">
              {projectTags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
          )}

          {item.summary && <p className="project-showcase-card__description">{item.summary}</p>}

          <div className="project-showcase-card__links">
            {projectLinks
              .filter((link) => link.label === 'Demo')
              .map((link) => (
                <Link
                  key={`${link.label}-${link.href}`}
                  className="project-link--primary"
                  href={link.href}
                  rel={link.external ? 'noopener noreferrer' : undefined}
                  target={link.external ? '_blank' : undefined}
                >
                  {DISPLAY_LINK_LABELS[link.label] ?? link.label}
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              ))}
            <Link className={hasDemo ? undefined : 'project-link--primary'} href={href}>项目详情</Link>
            {projectLinks
              .filter((link) => link.label !== 'Demo')
              .map((link) => (
                <Link
                  key={`${link.label}-${link.href}`}
                  href={link.href}
                  rel={link.external ? 'noopener noreferrer' : undefined}
                  target={link.external ? '_blank' : undefined}
                >
                  {DISPLAY_LINK_LABELS[link.label] ?? link.label}
                </Link>
              ))}
          </div>
        </div>
      </div>
    </article>
  );
}

function getProjectTags(item: SiteContentItem): string[] {
  const tags = item.project?.stack?.length
    ? item.project.stack
    : [...(item.tags ?? []), ...(item.categories ?? []), ...(item.series ?? [])];

  return [...new Set(tags.map((tag) => tag.trim()).filter(Boolean))].slice(0, 5);
}

function getProjectLinks(item: SiteContentItem): Array<{ label: string; href: string; external?: boolean }> {
  const links = item.project?.links;
  return [
    { label: 'Website', href: links?.website },
    { label: 'GitHub', href: links?.repository },
    { label: 'Demo', href: links?.demo },
    { label: 'Article', href: links?.article },
  ]
    .filter((link): link is { label: string; href: string } => Boolean(link.href?.trim()))
    .map((link) => ({ ...link, external: /^https?:\/\//i.test(link.href) }));
}
