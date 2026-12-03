import Link from 'next/link';

import { SiteShell } from '@/components/SiteShell';
import { getContentHref, getSeriesHref, groupContentBySeries } from '@/lib/content';
import { loadPublicPageMetadata } from '@/lib/page-metadata';
import { loadSiteContent } from '@/lib/public-content';

export function generateMetadata() {
  return loadPublicPageMetadata({
    title: '专题',
    description: '连续写作、项目日志和长期主题的完整上下文。',
    path: '/series',
  });
}

export default async function SeriesPage() {
  const content = await loadSiteContent();
  const groups = groupContentBySeries(content);

  return (
    <SiteShell>
      <main className="page-main">
        <div className="page-title">
          <p className="eyebrow">连续写作</p>
          <h1>专题</h1>
          <p>把连续写作、项目日志和长期主题串起来，方便按一条线索回看完整上下文。</p>
        </div>
        <nav className="journal-taxonomy-index journal-taxonomy-index--directory" aria-label="专题索引">
          {groups.map((group) => (
            <Link key={group.key} href={getSeriesHref(group.label)}>
              {group.label}
              <span>{group.items.length} 篇</span>
            </Link>
          ))}
        </nav>
        <div className="taxonomy-directory-grid">
          {groups.map((group) => {
            const href = getSeriesHref(group.label);
            const previewItems = group.items.slice(0, 3);
            return (
              <section key={group.key} className="taxonomy-directory-card" aria-labelledby={`series-${group.key}`}>
                <div className="taxonomy-directory-card__heading">
                  <h2 id={`series-${group.key}`}>
                    <Link href={href}>{group.label}</Link>
                  </h2>
                  <span>{group.items.length} 篇内容</span>
                </div>
                <ol className="taxonomy-directory-card__list">
                  {previewItems.map((item) => (
                    <li key={`${group.key}-${item.id}`}>
                      <Link href={getContentHref(item)}>
                        <time dateTime={item.publishedAt}>{item.publishedAt}</time>
                        <span>{item.title}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
                {group.items.length > previewItems.length ? (
                  <Link className="taxonomy-directory-card__more" href={href}>
                    查看全部 {group.items.length} 篇 →
                  </Link>
                ) : null}
              </section>
            );
          })}
        </div>
        <p className="archive-total">共 {groups.length} 个专题 · 选择系列继续阅读</p>
      </main>
    </SiteShell>
  );
}
