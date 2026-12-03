import Link from 'next/link';

import { SiteShell } from '@/components/SiteShell';
import { getCategoryHref, getContentHref, groupContentByCategory } from '@/lib/content';
import { loadPublicPageMetadata } from '@/lib/page-metadata';
import { loadSiteContent } from '@/lib/public-content';

export function generateMetadata() {
  return loadPublicPageMetadata({
    title: '分类',
    description: '按主题整理公开内容，把文章、日常和项目放回长期线索里。',
    path: '/categories',
  });
}

export default async function CategoriesPage() {
  const content = await loadSiteContent();
  const groups = groupContentByCategory(content);

  return (
    <SiteShell>
      <main className="page-main">
        <div className="page-title">
          <p className="eyebrow">主题分类</p>
          <h1>分类</h1>
          <p>按主题整理公开内容，把文章、日常和项目放回它们所属的长期线索里。</p>
        </div>
        <nav className="journal-taxonomy-index journal-taxonomy-index--directory" aria-label="分类索引">
          {groups.map((group) => (
            <Link key={group.key} href={getCategoryHref(group.label)}>
              {group.label}
              <span>{group.items.length} 篇</span>
            </Link>
          ))}
        </nav>
        <div className="taxonomy-directory-grid">
          {groups.map((group) => {
            const href = getCategoryHref(group.label);
            const previewItems = group.items.slice(0, 3);
            return (
              <section key={group.key} className="taxonomy-directory-card" aria-labelledby={`category-${group.key}`}>
                <div className="taxonomy-directory-card__heading">
                  <h2 id={`category-${group.key}`}>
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
        <p className="archive-total">共 {groups.length} 个主题分类 · 选择主题继续阅读</p>
      </main>
    </SiteShell>
  );
}
