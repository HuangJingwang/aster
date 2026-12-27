import type { Metadata } from 'next';

import { SiteShell } from '@/components/SiteShell';
import { buildPageMetadata, resolvePublicSiteUrl } from '@/lib/seo';
import { loadSiteSettings } from '@/lib/settings-repository';

import '../styles/voice-shared.css';
import '../styles/voice-lab.css';
import { VoiceLabApp } from './VoiceLabApp';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await loadSiteSettings();

  return buildPageMetadata(
    {
      title: 'Mina / Voice Agent 架构交互沙箱',
      description: '可交互、可注入故障的 Voice Agent 状态机推演沙箱：实时呈现前后台解耦、50ms 抢话打断、Write-Once 幂等重试、L1/L2 共享屏幕去重漏斗与 RTC 游标恢复。',
      path: '/voice-lab',
    },
    settings,
    resolvePublicSiteUrl({
      configuredUrl: process.env.PUBLIC_SITE_URL,
      productionHost: process.env.VERCEL_PROJECT_PRODUCTION_URL,
    }),
  );
}

export default function VoiceLabPage() {
  return (
    <SiteShell>
      <main className="page-main voice-lab-page">
        <VoiceLabApp />
      </main>
    </SiteShell>
  );
}
