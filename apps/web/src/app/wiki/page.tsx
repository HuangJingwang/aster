import type { Metadata } from 'next';

import { SiteShell } from '@/components/SiteShell';
import { buildPageMetadata, resolvePublicSiteUrl } from '@/lib/seo';
import { loadSiteSettings } from '@/lib/settings-repository';
import { loadRenderedWikiDataset } from '@/lib/wiki';

import '../styles/wiki-workspace.css';
import { WikiWorkspace } from './WikiWorkspace';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await loadSiteSettings();

  return buildPageMetadata(
    {
      title: '个人知识库',
      description: '本机收集脱敏后同步到站内的个人技术知识库，按主题整理 Voice AI、后端与工程踩坑笔记；工作台界面灵感源自思源笔记（SiYuan）。',
      path: '/wiki',
    },
    settings,
    resolvePublicSiteUrl({
      configuredUrl: process.env.PUBLIC_SITE_URL,
      productionHost: process.env.VERCEL_PROJECT_PRODUCTION_URL,
    }),
  );
}

export default async function WikiPage() {
  const dataset = await loadRenderedWikiDataset();

  return (
    <SiteShell>
      <main className="page-main wiki-page">
        <WikiWorkspace dataset={dataset} />
      </main>
    </SiteShell>
  );
}
