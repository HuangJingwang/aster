import '../styles/share.css';
import { RecommendedShareGrid } from '@/components/RecommendedShareGrid';
import { SiteShell } from '@/components/SiteShell';
import { ReaderReveal } from '@/components/ReaderMotion';
import { loadPublicPageMetadata } from '@/lib/page-metadata';
import { recommendedShares } from '@/lib/recommended-shares';

export function generateMetadata() {
  return loadPublicPageMetadata({
    title: '推荐分享',
    description: '收藏常用工具、开源项目、学习资料，也放几样平时喜欢的歌、剧和游戏。',
    path: '/moments',
  });
}

export default function MomentsPage() {
  return (
    <SiteShell>
      <main className="page-main share-page">
        <ReaderReveal className="share-page__heading">
          <p className="eyebrow">资源与爱好</p>
          <h1>推荐分享</h1>
          <p>收藏常用工具、开源项目、学习资料，也放几样平时喜欢的歌、剧和游戏。</p>
        </ReaderReveal>
        <RecommendedShareGrid resources={recommendedShares} />
      </main>
    </SiteShell>
  );
}
