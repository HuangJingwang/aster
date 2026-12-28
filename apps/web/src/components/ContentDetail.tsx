import { EditorialImage } from './EditorialImage';
import { renderMarkdown } from '@starry-summer/markdown';
import Link from 'next/link';
import { cookies } from 'next/headers';

import { canShowComments, estimateReadingTime, getAuthorshipDisplay, getContentHref, getContentTaxonomyLinkGroups, getSeriesHref, type AdjacentContent, type SiteContentItem } from '@/lib/content';
import { getContentCover } from '@/lib/content-cover';
import { buildContentTableOfContents } from '@/lib/content-toc';
import type { CommentTargetType } from '@/lib/interaction-client';
import { loadApprovedComments, type PublicComment } from '@/lib/public-comments';
import { loadReaderSession } from '@/lib/reader-auth';
import { splitAnchoredComments } from '@/lib/selection-comments';
import { CodeCopyEnhancer } from './CodeCopyEnhancer';
import { CommentForm } from './CommentForm';
import { GiscusDiscussion } from './GiscusDiscussion';
import { InlineCommentLayer } from './InlineCommentLayer';
import { LikeButton } from './LikeButton';
import { SiteLikePill } from './SiteLikePill';
import { ViewTracker } from './ViewTracker';
import { XMindPreviewEnhancer } from './XMindPreviewEnhancer';
import { ArticleImageLightbox } from './ArticleImageLightbox';
import { ArticleReadingGuide } from './ArticleReadingGuide';
import { ArticleShareButton } from './ArticleShareButton';
import { AuthorshipBadge } from './AuthorshipBadge';

function isCommentTargetType(type: SiteContentItem['type']): type is CommentTargetType {
  return type === 'post' || type === 'note' || type === 'project';
}

export async function ContentDetail({ item, adjacent }: { item: SiteContentItem; adjacent?: AdjacentContent }) {
  const interactionsEnabled = Boolean(process.env.NEXT_PUBLIC_INTERACTION_BASE_URL?.trim());
  const markdown = item.bodyMarkdown || item.summary || '';
  const bodyHtml = await renderMarkdown(markdown);
  const tableOfContents = buildContentTableOfContents(markdown);
  const readingTime = estimateReadingTime(markdown);
  const updatedAt = item.updatedAt && item.updatedAt !== item.publishedAt ? item.updatedAt : undefined;
  const taxonomyGroups = getContentTaxonomyLinkGroups(item);
  const authorshipDisplay = getAuthorshipDisplay(item.authorship, item.sourceType);
  const cover = getContentCover(item);
  const showHeroCover = Boolean(cover && !markdown.includes(cover.imageUrl));
  const cookieHeader = (await cookies()).toString();
  const readerSession = await loadReaderSession({ cookieHeader });
  const approvedComments = interactionsEnabled && isCommentTargetType(item.type) && canShowComments(item)
    ? await loadApprovedComments(item.type, item.id)
    : [];
  const { anchored: anchoredComments, regular: regularComments } = splitAnchoredComments(approvedComments);
  const collection = item.type === 'project' ? { href: '/projects', label: '项目记录' } : item.type === 'note' ? { href: '/notes', label: '笔记' } : item.type === 'moment' ? { href: '/moments', label: '推荐分享' } : { href: '/posts', label: '文章' };
  const commentSection = isCommentTargetType(item.type) && canShowComments(item) ? (
    interactionsEnabled ? (
      <section className="detail-comments" aria-label="评论" id="comments">
        <h2>评论</h2>
        <CommentList comments={regularComments} />
        <CommentForm
          targetType={item.type}
          targetId={item.id}
          reader={readerSession.authenticated ? readerSession : null}
          loginNextPath={`${getContentHref(item)}#comments`}
        />
      </section>
    ) : (
      <section className="detail-comments detail-comments--giscus" aria-label="评论与讨论" id="comments">
        <div className="detail-comments__head">
          <h2>评论与讨论</h2>
          <p>登录 GitHub 即可留言，也支持直接在下方点表情互动。</p>
        </div>
        <GiscusDiscussion mapping="pathname" label={`${item.title} 评论区`} />
      </section>
    )
  ) : null;

  return (
    <div className={`detail-shell reader-page ${tableOfContents.length ? 'detail-shell--with-toc' : 'detail-shell--no-toc'}`}>
      <ViewTracker targetType={item.type} targetId={item.id} />
      <article className="detail">
        <header className={`journal-article-hero${showHeroCover ? '' : ' journal-article-hero--text'}`}>
        <div className="journal-article-intro">
        <nav className="journal-breadcrumb" aria-label="阅读路径"><Link href="/">首页</Link><span>/</span><Link href={collection.href}>{collection.label}</Link><span>/</span><span>THE JOURNAL</span></nav>
        <h1>{item.title}</h1>
        <div className="detail__meta">
          <span>Aster.H</span>
          <time dateTime={item.publishedAt}>{item.publishedAt}</time>
          {updatedAt ? <time dateTime={updatedAt}>更新于 {updatedAt}</time> : null}
          <span>{readingTime}</span>
          <span>{item.sourceType === 'repost' ? '转载' : '原创'}</span>
          <AuthorshipBadge authorship={item.authorship} sourceType={item.sourceType} />
          {item.sourceType === 'repost' && item.sourceUrl ? (
            <a href={item.sourceUrl} target="_blank" rel="nofollow noopener noreferrer">
              原文
            </a>
          ) : null}
          {interactionsEnabled ? <LikeButton targetType={item.type} targetId={item.id} initialCount={item.likeCount ?? 0} /> : null}
        </div>
        {item.summary && <p className="journal-article-standfirst">{item.summary}</p>}
        {authorshipDisplay ? (
          <p className={`detail-authorship-note detail-authorship-note--${authorshipDisplay.tone}`} role="note">
            <strong>{authorshipDisplay.label}</strong>
            <span>{authorshipDisplay.detailNote}</span>
          </p>
        ) : null}
        </div>
        {showHeroCover && cover ? <figure className="reader-cover"><EditorialImage src={cover.imageUrl} alt={cover.altText} /></figure> : null}
        </header>
        <div className="journal-article-grid">
        <ArticleReadingGuide headings={tableOfContents} />
        <div className="journal-article-main">
        {item.type === 'project' && item.project ? <ProjectMeta item={item} /> : null}
        <div className={`detail-reader ${tableOfContents.length ? 'detail-reader--with-external-toc' : 'detail-reader--no-toc'}`}>
          <div className="detail-reader__main">
            <CodeCopyEnhancer />
            <div className="detail__body" dangerouslySetInnerHTML={{ __html: bodyHtml }} />
            <ArticleImageLightbox />
            <XMindPreviewEnhancer />
            {interactionsEnabled && isCommentTargetType(item.type) && canShowComments(item) ? (
              <InlineCommentLayer
                targetType={item.type}
                targetId={item.id}
                reader={readerSession.authenticated ? readerSession : null}
                loginNextPath={`${getContentHref(item)}#comments`}
                comments={anchoredComments}
              />
            ) : null}
          </div>
        </div>
        <div className="reader-article-footer-bar">
          {(item.series?.length || taxonomyGroups.length) ? <details className="reader-article-details"><summary>系列、分类与标签</summary><div className="journal-article-taxonomy">
        {item.series && item.series.length > 0 ? (
          <div className="detail-taxonomy" aria-label="所属系列">
            <span>系列</span>
            {item.series.map((series) => (
              <Link key={series} href={getSeriesHref(series)}>
                {series}
              </Link>
            ))}
          </div>
        ) : null}
        {taxonomyGroups.map((group) => (
          <div key={group.ariaLabel} className="detail-taxonomy" data-taxonomy={group.label} aria-label={group.ariaLabel}>
            <span>{group.label}</span>
            {group.items.map((item) => (
              <Link key={item.href} href={item.href}>
                {item.label}
              </Link>
            ))}
          </div>
        ))}
        </div>
        </details> : <span />}
          <div className="reader-article-actions">
            <SiteLikePill
              targetType={item.type}
              targetId={item.slug || item.id}
              label="喜欢这篇"
              initialCount={item.likeCount ?? 0}
            />
            <ArticleShareButton />
          </div>
        </div>
        {adjacent ? (
          <nav className="adjacent-content" aria-label="相邻内容">
            {adjacent.previous ? (
              <a href={getContentHref(adjacent.previous)}>
                <span>上一篇</span>
                <strong>{adjacent.previous.title}</strong>
              </a>
            ) : (
              <span className="adjacent-content__empty">没有更早内容</span>
            )}
            {adjacent.next ? (
              <a href={getContentHref(adjacent.next)}>
                <span>下一篇</span>
                <strong>{adjacent.next.title}</strong>
              </a>
            ) : (
              <span className="adjacent-content__empty">没有更新内容</span>
            )}
          </nav>
        ) : null}
        {commentSection}
        </div>
        </div>
      </article>
    </div>
  );
}

function ProjectMeta({ item }: { item: SiteContentItem }) {
  const project = item.project;

  if (!project) {
    return null;
  }

  const links = [
    ['官网', project.links?.website],
    ['GitHub', project.links?.repository],
    ['演示', project.links?.demo],
    ['文章', project.links?.article],
  ].filter(([, href]) => Boolean(href)) as Array<[string, string]>;

  return (
    <section className="project-meta" aria-label="项目信息">
      <div>
        <span>状态</span>
        <strong>{formatProjectStatus(project.status)}</strong>
      </div>
      {project.stack && project.stack.length > 0 ? (
        <div>
          <span>技术栈</span>
          <ul>
            {project.stack.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {project.startedAt || project.endedAt ? (
        <div>
          <span>周期</span>
          <strong>
            {project.startedAt ?? '未知'} - {project.endedAt ?? '至今'}
          </strong>
        </div>
      ) : null}
      {links.length > 0 ? (
        <div>
          <span>链接</span>
          <p>
            {links.map(([label, href]) => (
              <a key={label} href={href} target="_blank" rel="nofollow noopener noreferrer">
                {label}
              </a>
            ))}
          </p>
        </div>
      ) : null}
    </section>
  );
}

function formatProjectStatus(status: NonNullable<SiteContentItem['project']>['status'] | undefined): string {
  const labels: Record<string, string> = {
    active: '进行中',
    paused: '暂停',
    completed: '已完成',
    archived: '已归档',
  };

  return labels[String(status ?? 'active')] ?? String(status ?? 'active');
}

function CommentList({ comments }: { comments: PublicComment[] }) {
  return comments.length > 0 ? (
    <ol className="detail-comments__list">
      {comments.map((comment) => (
        <li key={comment.id}>
          <div>
            <strong>{comment.authorName || '匿名读者'}</strong>
            {comment.createdAt ? <time dateTime={comment.createdAt}>{comment.createdAt.slice(0, 10)}</time> : null}
          </div>
          <p>{comment.body}</p>
        </li>
      ))}
    </ol>
  ) : (
    <p className="detail-comments__empty">暂无公开评论。</p>
  );
}
