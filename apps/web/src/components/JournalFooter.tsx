import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { SiteRuntimeCounter } from './SiteRuntimeCounter';

const footerGroups = [
  {
    heading: '内容',
    links: [
      { href: '/posts', label: '文章' },
      { href: '/wiki', label: '知识库' },
      { href: '/projects', label: '项目' },
      { href: '/moments', label: '推荐分享' },
      { href: '/leetcode', label: '刷题日记' },
    ],
  },
  {
    heading: '索引',
    links: [
      { href: '/series', label: '专题' },
      { href: '/categories', label: '分类' },
      { href: '/tags', label: '标签' },
      { href: '/archives', label: '归档' },
    ],
  },
  {
    heading: '更多',
    links: [
      { href: '/guestbook', label: '留言板' },
      { href: '/voice-benchmark', label: '语音基准' },
      { href: '/voice-lab', label: '架构沙箱' },
      { href: '/guitar', label: '吉他练习' },
      { href: '/search', label: '搜索' },
      { href: '/notes', label: '笔记' },
      { href: '/about', label: '关于' },
    ],
  },
];

export function JournalFooter() {
  return <footer className="journal-footer">
    <div className="journal-footer__main">
      <div className="journal-footer__brand">
        <p className="journal-footer__title">Aster</p>
        <p className="journal-footer__tagline">写代码，听歌，打游戏，也留一点记录。</p>
        <Link className="journal-footer__cta" href="/about" prefetch={false}>认识一下 <ArrowUpRight size={15} aria-hidden="true" /></Link>
      </div>
      <nav className="journal-footer__columns" aria-label="浏览内容">
        {footerGroups.map(group => <div key={group.heading} className="journal-footer__group">
          <p>{group.heading}</p>
          <ul>{group.links.map(link => <li key={link.href}><Link href={link.href} prefetch={false}>{link.label}</Link></li>)}</ul>
        </div>)}
      </nav>
    </div>
    <div className="journal-footer__bottom">
      <span className="journal-footer__copy">
        <span>© Aster.H</span>
        <span aria-hidden="true">·</span>
        <SiteRuntimeCounter />
      </span>
      <nav aria-label="页脚导航">
        <Link className="journal-footer__home-only" href="/archives" prefetch={false}>归档</Link>
        <Link className="journal-footer__home-only" href="/series" prefetch={false}>专题</Link>
        <Link className="journal-footer__home-only" href="/categories" prefetch={false}>分类</Link>
        <Link className="journal-footer__home-only" href="/tags" prefetch={false}>标签</Link>
        <a href="https://github.com/HuangJingwang" target="_blank" rel="noopener noreferrer">GitHub</a>
        <a href="/rss.xml">RSS ↗</a>
      </nav>
    </div>
  </footer>;
}
