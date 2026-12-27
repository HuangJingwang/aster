import { ArrowUpRight, Atom, BookOpen, Braces, Code2, FileText, FolderGit2, GitBranch, Rocket, StickyNote } from 'lucide-react';
import Link from 'next/link';

import { SiteShell } from '@/components/SiteShell';
import { loadPublicPageMetadata } from '@/lib/page-metadata';
import { loadSiteSettings } from '@/lib/settings-repository';
import { HeroCharacter } from '@/components/EditorialMotion';
import { AboutPortraitMotion, ReaderReveal } from '@/components/ReaderMotion';
import styles from './about.module.css';

const contentSections = [
  {
    title: '文章与笔记',
    href: '/posts',
    description: '踩过的坑、技术记录，还有偶尔想留下的念头。',
    Icon: BookOpen,
  },
  {
    title: '推荐分享',
    href: '/moments',
    description: '收集一些会反复打开的网站、工具和资料。',
    Icon: StickyNote,
  },
  {
    title: '个人项目',
    href: '/projects',
    description: '做过的小东西，有的为解决实际问题，有的单纯觉得好玩。',
    Icon: FolderGit2,
  },
] as const;

const lyricLines = [
  '去向同样地方的人很多',
  '而走在角落的人却只有我',
  '我只想静静离开独自徘徊',
  '在这陌生却最自由的时刻',
] as const;

const stackItems = [
  { label: 'Next.js', Icon: Code2 },
  { label: 'React', Icon: Atom },
  { label: 'TypeScript', Icon: Braces },
  { label: 'Markdown', Icon: FileText },
  { label: 'GitHub', Icon: GitBranch },
  { label: 'Vercel', Icon: Rocket },
] as const;

const socialIconSources = [
  {
    variant: 'github',
    src: '/images/reference-social/github.svg',
    matches: ['github'],
  },
  {
    variant: 'juejin',
    src: '/images/reference-social/juejin.svg',
    matches: ['juejin', 'juejin.cn', '掘金'],
  },
] as const;

export function generateMetadata() {
  return loadPublicPageMetadata({
    title: '关于',
    description: '关于 Aster.H 和 Aster 个人内容平台。',
    path: '/about',
  });
}

export default async function AboutPage() {
  const settings = await loadSiteSettings();

  return (
    <SiteShell>
      <main className={`page-main narrow about-page ${styles.page}`}>
        <section className={styles.hero} aria-label="关于 Aster">
          <ReaderReveal className={styles.intro}>
            <p className={styles.eyebrow}>关于本站</p>
            <h1><span>你好，我是</span>Aster.H<span className={styles.period}>.</span></h1>
            <p className={styles.lead}>平时写代码，下班和朋友打游戏。这里放我写过的文章、做过的小项目，也留一点自己真正想说的话。</p>
            {settings.profile.socialLinks.length > 0 ? (
              <nav className="about-social" aria-label="社交链接">
                {settings.profile.socialLinks.map((link) => {
                  const socialIcon = getSocialIcon(link);
                  return (
                    <a
                      className={`about-social__link${socialIcon ? ` about-social__link--${socialIcon.variant}` : ''}`}
                      key={`${link.label}-${link.href}`}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${link.label}（在新标签页打开）`}
                    >
                      {socialIcon ? (
                        <img className={`about-social__icon about-social__icon--${socialIcon.variant}`} src={socialIcon.src} alt="" width="20" height="20" aria-hidden="true" />
                      ) : null}
                      <span>{link.label}</span>
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </a>
                  );
                })}
              </nav>
            ) : null}
          </ReaderReveal>
          <div className={styles.portrait}>
            <AboutPortraitMotion><HeroCharacter /></AboutPortraitMotion>
          </div>
        </section>

        <ReaderReveal>
          <figure className={styles.lyric} aria-label="喜欢的歌词">
            <blockquote className={styles.lyricQuote}>
              {lyricLines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </blockquote>
            <figcaption className={styles.lyricCredit}>—— 赵雷《小行迹》</figcaption>
          </figure>
        </ReaderReveal>

        <section className="about-note" aria-labelledby="about-writing">
          <ReaderReveal className={styles.sectionIntro}>
            <h2 id="about-writing">写在这里</h2>
            <p>站里 AI 参与的文章都加了标注，没标的都是我自己慢慢写出来的。</p>
            <Link className={styles.handwrittenLink} href="/posts?authorship=human">
              只看手写文章
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </ReaderReveal>
          <ul className="about-note__list" aria-label="站点内容">
            {contentSections.map(({ title, description, Icon, href }, index) => (
              <ReaderReveal as="li" className="about-note__item" key={title} index={index}>
                <Link className="about-content-link" href={href}>
                  <span className="about-note__item-icon" aria-hidden="true">
                    <Icon size={20} strokeWidth={1.5} />
                  </span>
                  <div>
                    <strong>{title}</strong>
                    <p>{description}</p>
                  </div>
                  <ArrowUpRight className="about-content-link__arrow" size={22} aria-hidden="true" />
                </Link>
              </ReaderReveal>
            ))}
          </ul>
        </section>

        <ReaderReveal className={styles.build}>
          <section className={styles.buildCopy} aria-labelledby="about-building">
            <h2 id="about-building">这个网站怎么搭的</h2>
            <p>页面用 Next.js 和 React 搭建，文章用 Markdown 保存，代码和内容一起放在 GitHub 仓库里，部署在 Vercel。以后要修改、备份或迁移，都有文件可查。</p>
          </section>
          <div className="about-note__meta">
            <h3>技术栈</h3>
            <ul className="about-stack" aria-label="技术栈">
              {stackItems.map(({ label, Icon }) => (
                <li key={label}>
                  <Icon className="about-stack__icon" size={20} strokeWidth={1.5} aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </ReaderReveal>
      </main>
    </SiteShell>
  );
}

function getSocialIcon(link: { label: string; href: string }) {
  const searchable = `${link.label} ${link.href}`.toLowerCase();

  return socialIconSources.find((item) => item.matches.some((match) => searchable.includes(match)));
}
