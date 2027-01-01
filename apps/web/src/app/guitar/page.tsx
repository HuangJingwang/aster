import type { Metadata } from 'next';

import { SiteShell } from '@/components/SiteShell';
import { buildPageMetadata, resolvePublicSiteUrl } from '@/lib/seo';
import { loadSiteSettings } from '@/lib/settings-repository';

import '../styles/guitar.css';
import { GuitarPracticeApp } from './GuitarPracticeApp';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await loadSiteSettings();

  return buildPageMetadata(
    {
      title: '吉他练习台',
      description: '极简、安静、开箱即用的民谣吉他练习小工具：SVG 标准和弦指法图、小节走向谱与高精度 Web Audio API 同屏节拍器，内置《南方姑娘》风格与卡农换和弦练习。',
      path: '/guitar',
    },
    settings,
    resolvePublicSiteUrl({
      configuredUrl: process.env.PUBLIC_SITE_URL,
      productionHost: process.env.VERCEL_PROJECT_PRODUCTION_URL,
    }),
  );
}

export default function GuitarPage() {
  return (
    <SiteShell>
      <main className="page-main guitar-page">
        <GuitarPracticeApp />
      </main>
    </SiteShell>
  );
}
