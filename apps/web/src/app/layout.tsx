import type { Metadata } from 'next';

import { GlobalMusicDock } from '@/components/GlobalMusicDock';
import { MusicPlayerProvider } from '@/components/MusicPlayerProvider';
import { PersistentPublicBackground } from '@/components/PersistentPublicBackground';
import { PublicPersistentNav } from '@/components/PublicPersistentNav';
import { getPublicContent } from '@/lib/content-public';
import { getContentHref } from '@/lib/content-routing';
import { loadMusicPlaylist } from '@/lib/music-playlist';
import { buildPublicNavigation } from '@/lib/navigation';
import { loadSiteContent } from '@/lib/public-content';
import { buildSiteMetadata, resolvePublicSiteUrl } from '@/lib/seo';
import { loadSiteSettings } from '@/lib/settings-repository';
import { getThemeInitScript } from '@/lib/site-theme';
import './styles/base.css';
import './styles/public.css';
import './styles/content.css';
import './styles/responsive.css';
import './styles/journal.css';
import './styles/editorial.css';
import './styles/reader.css';
import './styles/writing-collection.css';
import './styles/editorial-layout.css';
import './styles/command-palette.css';
import './styles/music-player.css';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await loadSiteSettings();

  return buildSiteMetadata(
    settings,
    resolvePublicSiteUrl({
      configuredUrl: process.env.PUBLIC_SITE_URL,
      productionHost: process.env.VERCEL_PROJECT_PRODUCTION_URL,
    }),
  );
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [settings, content] = await Promise.all([loadSiteSettings(), loadSiteContent()]);
  const musicPlaylist = loadMusicPlaylist();
  const navItems = buildPublicNavigation(settings.navigation);
  const commandEntries = getPublicContent(content)
    .filter((item) => item.type === 'post' || item.type === 'project')
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 72)
    .map((item) => ({
      id: item.id,
      title: item.title,
      href: getContentHref(item),
      group: item.type === 'project' ? ('project' as const) : ('post' as const),
      meta: `${item.publishedAt.slice(0, 10)}${item.tags?.length ? ` · ${item.tags.slice(0, 3).join(' / ')}` : ''}`,
      keywords: [...(item.tags ?? []), ...(item.categories ?? []), ...(item.series ?? [])].join(' '),
    }));

  return (
    <html lang="zh-CN" data-theme="summer-night" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script id="theme-init" dangerouslySetInnerHTML={{ __html: getThemeInitScript() }} />
      </head>
      <body>
        <MusicPlayerProvider initialTracks={musicPlaylist.tracks}>
          <PersistentPublicBackground />
          <PublicPersistentNav title={settings.profile.title} navItems={navItems} commandEntries={commandEntries} />
          {children}
          <GlobalMusicDock />
        </MusicPlayerProvider>
      </body>
    </html>
  );
}
