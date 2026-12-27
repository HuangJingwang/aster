import type { Metadata } from 'next';

import rawWikiData from '../../content/wiki-data.json';
import { EditorialHome } from '@/components/EditorialHome';
import { SiteShell } from '@/components/SiteShell';
import { getPublicContent } from '@/lib/content-public';
import { selectEditorialHome } from '@/lib/editorial-home';
import { loadSiteContent } from '@/lib/public-content';
import { recommendedShares } from '@/lib/recommended-shares';
import { loadSiteSettings } from '@/lib/settings-repository';
import { loadRepositoryStudyDashboard } from '@/lib/study-repository';
import { formatEditionSpan } from '@/lib/voice-benchmark';
import { loadVoiceBenchmarkDataset } from '@/lib/voice-benchmark-repository';
import './styles/home-features.css';

export const metadata: Metadata = {
  title: 'Aster · Aster.H 的个人博客',
  description: '平时写代码，下班和朋友打游戏。Aster.H 的文章、小项目与推荐分享。',
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
};

export default async function HomePage() {
  const [content, settings, studyResult] = await Promise.all([
    loadSiteContent(),
    loadSiteSettings(),
    loadRepositoryStudyDashboard(),
  ]);
  const benchmarkDataset = loadVoiceBenchmarkDataset();
  const benchmarkSummary = {
    editionCount: benchmarkDataset.editions.length,
    spanLabel: formatEditionSpan(benchmarkDataset.editions, 'compact'),
  };
  const publicItems = getPublicContent(content);
  const moments = publicItems
    .filter((item) => item.type === 'moment')
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 2);
  const favoriteShare = recommendedShares.find((item) => item.kind === 'favorite');
  const curatedShares = recommendedShares.filter((item) => item.kind !== 'favorite').slice(0, 3);
  const wikiCardCount = Array.isArray((rawWikiData as { cards?: unknown[] }).cards)
    ? (rawWikiData as { cards: unknown[] }).cards.length
    : 0;
  const studySummary = studyResult.dashboard.summary;

  return (
    <SiteShell>
      <EditorialHome
        {...selectEditorialHome(content)}
        moments={moments}
        motto={settings.hero?.motto}
        tagline={settings.hero?.tagline}
        favoriteShare={favoriteShare}
        curatedShares={curatedShares}
        totalShareCount={recommendedShares.length}
        wikiCardCount={wikiCardCount}
        studyDays={studySummary.totalDays}
        socialLinks={settings.profile?.socialLinks}
        benchmarkSummary={benchmarkSummary}
      />
    </SiteShell>
  );
}
