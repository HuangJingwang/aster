import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

import { GiscusDiscussion } from '@/components/GiscusDiscussion';
import { ReaderReveal } from '@/components/ReaderMotion';
import { SiteLikePill } from '@/components/SiteLikePill';
import { SiteShell } from '@/components/SiteShell';
import { loadPublicPageMetadata } from '@/lib/page-metadata';

export function generateMetadata() {
  return loadPublicPageMetadata({
    title: '留言板',
    description: '路过打个招呼、聊技术、推首歌或提建议，登录 GitHub 即可留言互动。',
    path: '/guestbook',
  });
}

export default function GuestbookPage() {
  return (
    <SiteShell>
      <main className="page-main narrow guestbook-page guestbook-page--giscus">
        <ReaderReveal className="guestbook-hero">
          <p className="eyebrow">GUESTBOOK · 留言板</p>
          <h1>留一句话再走吧</h1>
          <p className="guestbook-hero__lead">
            路过打个招呼、聊聊 Voice AI / Agent、推荐一首你最近在单曲循环的歌，或者吐槽哪页样式顺眼与否都欢迎。登录 GitHub 即可直接发布，留言同步保存在仓库 Discussions 里。
          </p>
          <div className="guestbook-hero__actions">
            <SiteLikePill targetType="site" targetId="home" label="给小站点个赞" />
            <Link className="guestbook-hero__link" href="/about">
              关于我 <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
            <Link className="guestbook-hero__link" href="/posts">
              去看看文章 <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </ReaderReveal>

        <section className="guestbook-board" aria-label="公开留言区">
          <GiscusDiscussion mapping="specific" term="guestbook" label="站点留言板" />
        </section>
      </main>
    </SiteShell>
  );
}
