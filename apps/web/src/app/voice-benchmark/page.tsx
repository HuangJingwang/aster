import type { Metadata } from 'next';

import { SiteShell } from '@/components/SiteShell';
import { buildPageMetadata, resolvePublicSiteUrl } from '@/lib/seo';
import { loadSiteSettings } from '@/lib/settings-repository';
import { loadVoiceBenchmarkDataset } from '@/lib/voice-benchmark-repository';

import '../styles/voice-shared.css';
import '../styles/voice-benchmark.css';
import { VoiceBenchmarkApp } from './VoiceBenchmarkApp';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await loadSiteSettings();

  return buildPageMetadata(
    {
      title: '中文 Voice AI 评测基准站',
      description: '基于双周公开实测快照的 Voice AI 活榜单：涵盖实时端到端 S2S、ASR、TTS 与开源可部署模型，提供延迟 × 成本最优边界分析、双期 Diff 与多模型并排对比。',
      path: '/voice-benchmark',
    },
    settings,
    resolvePublicSiteUrl({
      configuredUrl: process.env.PUBLIC_SITE_URL,
      productionHost: process.env.VERCEL_PROJECT_PRODUCTION_URL,
    }),
  );
}

export default function VoiceBenchmarkPage() {
  const dataset = loadVoiceBenchmarkDataset();

  return (
    <SiteShell>
      <main className="page-main voice-benchmark-page">
        <VoiceBenchmarkApp dataset={dataset} />
      </main>
    </SiteShell>
  );
}
