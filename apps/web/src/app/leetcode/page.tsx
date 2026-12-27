import Link from 'next/link';

import { SiteShell } from '@/components/SiteShell';
import { loadRepositoryStudyDashboard } from '@/lib/study-repository';

import { StudySnapshotHero } from './StudySnapshotHero';
import { buildLeetCodeArchiveViewModel } from './leetcode-view-model';

export default async function LeetCodeArchivePage() {
  const { dashboard } = await loadRepositoryStudyDashboard();
  const viewModel = buildLeetCodeArchiveViewModel(dashboard);

  return (
    <SiteShell>
      <main className="study-archive-page">
        <header className="page-title"><p className="eyebrow">刷题记录</p><h1>刷题日记</h1><p>偶尔刷两道题保持手感，把卡壳的思路记下来防忘。</p></header>
        <StudySnapshotHero viewModel={viewModel} />

        <p className="study-return-home">
          <Link href="/">返回首页</Link>
        </p>
      </main>
    </SiteShell>
  );
}
