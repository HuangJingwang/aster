import type { Metadata } from 'next';

import { loadSiteContent } from '@/lib/public-content';
import { EditorialHome } from '@/components/EditorialHome';
import { SiteShell } from '@/components/SiteShell';
import { selectEditorialHome } from '@/lib/editorial-home';
import { loadSiteSettings } from '@/lib/settings-repository';
import { formatEditionSpan } from '@/lib/voice-benchmark';
import { loadVoiceBenchmarkDataset } from '@/lib/voice-benchmark-repository';
import '@fontsource/lxgw-wenkai-tc/400.css';
import './styles/home-features.css';

export const metadata: Metadata = {
  title: 'Aster · Aster.H 的个人博客',
  description: '平时写代码，下班和朋友打游戏。Aster.H 的文章、小项目与推荐分享。',
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
};

export default async function HomePage() {
  const [content, settings] = await Promise.all([loadSiteContent(), loadSiteSettings()]);
  const benchmarkDataset = loadVoiceBenchmarkDataset();
  const benchmarkSummary = {
    editionCount: benchmarkDataset.editions.length,
    spanLabel: formatEditionSpan(benchmarkDataset.editions, 'compact'),
  };

  return (
    <SiteShell>
      <EditorialHome
        {...selectEditorialHome(content)}
        socialLinks={settings.profile.socialLinks}
        benchmarkSummary={benchmarkSummary}
      />
    </SiteShell>
  );
}
