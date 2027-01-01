// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, vi } from 'vitest';
import { EditorialHome } from './EditorialHome';
import { selectEditorialHome } from '@/lib/editorial-home';

vi.mock('./EditorialMotion', () => ({ HeroCharacter: () => null, TiltMedia: ({ children }: { children: React.ReactNode }) => children }));

test('homepage shows a video only once in the normal article entry, without a player or dedicated row', () => {
  const model = selectEditorialHome([{ id: 'moment-mina-meeting-video', slug: 'mina-meeting-video', title: 'Mina 会议视频', type: 'post', status: 'published', visibility: 'public', publishedAt: '2026-11-12' }]);
  const document = new DOMParser().parseFromString(renderToStaticMarkup(<EditorialHome {...model} />), 'text/html');
  expect(document.querySelectorAll('a[href="/posts/mina-meeting-video"]')).toHaveLength(1);
  expect(document.querySelector('.editorial-video-feature')).toBeNull();
  expect(document.querySelector('video')).toBeNull();
  expect(document.querySelector('#latest h3')?.textContent).toBe('Mina 会议视频');
  expect(document.querySelector('#latest a[aria-label="Mina 会议视频"]')).not.toBeNull();
});

test('empty collections retain their archive entries and display an honest empty state', () => {
  const document = new DOMParser().parseFromString(renderToStaticMarkup(<EditorialHome {...selectEditorialHome([])} />), 'text/html');
  expect(document.querySelector('#latest')?.textContent).toContain('还没有公开文章');
  expect(document.querySelector('#projects')?.textContent).toContain('还没有公开项目');
  expect(document.querySelector('#latest a')?.getAttribute('href')).toBe('/posts');
  expect(document.querySelector('#projects a')?.getAttribute('href')).toBe('/projects');
});

test('homepage renders configured social profiles as safe external links beside reading', () => {
  const html = renderToStaticMarkup(<EditorialHome articles={[]} projects={[]} socialLinks={[
    { label: 'GitHub', href: 'https://github.com/example' },
    { label: '掘金', href: 'https://juejin.cn/user/123' },
  ]} />);
  expect(html).toContain('aria-label="社交主页"');
  expect(html).toContain('href="https://github.com/example" target="_blank" rel="noopener noreferrer"');
  expect(html).toContain('href="https://juejin.cn/user/123" target="_blank" rel="noopener noreferrer"');
  expect(html).toContain('掘金（在新标签页打开）');
  expect(html).toContain('开始阅读');
});

test('homepage omits empty social navigation when profiles are not configured', () => {
  expect(renderToStaticMarkup(<EditorialHome articles={[]} projects={[]} socialLinks={[]} />)).not.toContain('aria-label="社交主页"');
});

test('homepage gives GitHub and Juejin local brand icons without changing configured links', () => {
  const links = [
    { label: '我的代码', href: 'https://github.com/example' },
    { label: '掘金', href: 'https://juejin.cn/user/123' },
    { label: '其他主页', href: 'https://example.com/github' },
  ];
  const document = new DOMParser().parseFromString(renderToStaticMarkup(
    <EditorialHome articles={[]} projects={[]} socialLinks={links} />,
  ), 'text/html');
  const anchors = document.querySelectorAll('.editorial-social a');
  expect(anchors).toHaveLength(3);
  links.forEach((link, index) => {
    expect(anchors[index]?.getAttribute('href')).toBe(link.href);
    expect(anchors[index]?.textContent).toBe(link.label);
  });
  ['github', 'juejin'].forEach((brand, index) => {
    const icon = anchors[index]?.querySelector('img');
    expect(icon?.getAttribute('src')).toBe(`/images/reference-social/${brand}.svg`);
    expect(icon?.getAttribute('alt')).toBe('');
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
    expect(icon?.getAttribute('width')).toBe('22');
    expect(icon?.getAttribute('height')).toBe('22');
  });
  expect(anchors[2]?.querySelector('img')).toBeNull();
});

test('flagship projects ship verified OG preview assets and concise 4-tag stack', () => {
  const items = JSON.parse(readFileSync(join(process.cwd(), 'content/public-content.json'), 'utf8')) as Array<{
    id: string;
    coverImageUrl?: string;
    coverAltText?: string;
    project?: { stack?: string[] };
  }>;
  const harness = items.find((item) => item.id === 'project-agentic-self-heal-harness');
  expect(harness).toBeDefined();
  expect(harness?.coverImageUrl).toBe('/images/projects/agentic-self-heal-harness-cover.jpg');
  expect(harness?.coverAltText?.length).toBeGreaterThan(5);
  expect(existsSync(join(process.cwd(), 'public', harness!.coverImageUrl!.replace(/^\//, '')))).toBe(true);
  expect(harness?.project?.stack).toEqual(['Python 3', 'Git Worktree', 'Circuit Breaker', 'Web Studio']);

  const wikiData = JSON.parse(readFileSync(join(process.cwd(), 'content/wiki-data.json'), 'utf8')) as {
    cards?: Array<{ id: string }>;
    inspiration?: { url?: string };
  };
  expect(wikiData.cards?.length).toBeGreaterThanOrEqual(20);
  expect(wikiData.inspiration?.url).toBe('https://github.com/siyuan-note/siyuan');
  expect(items.find((item) => item.id === 'project-personal-llm-wiki')).toBeUndefined();

  const voiceBench = items.find((item) => item.id === 'project-voice-benchmark');
  expect(voiceBench?.coverImageUrl).toBe('/images/projects/voice-benchmark-cover.jpg');
  expect(existsSync(join(process.cwd(), 'public', voiceBench!.coverImageUrl!.replace(/^\//, '')))).toBe(true);

  const voiceLab = items.find((item) => item.id === 'project-voice-lab');
  expect(voiceLab?.coverImageUrl).toBe('/images/projects/voice-lab-cover.jpg');
  expect(existsSync(join(process.cwd(), 'public', voiceLab!.coverImageUrl!.replace(/^\//, '')))).toBe(true);
});

test('homepage renders marketing landing-page hero, interactive showcase stage, vinyl story, and compact writing index', () => {
  const css = readFileSync(join(process.cwd(), 'src/app/styles/home-features.css'), 'utf8');
  expect(css).toContain('.home-landing-hero');
  expect(css).toContain('.home-showcase__stage');
  expect(css).toContain('.home-vinyl-sleeve');
  expect(css).toContain('.home-writing-row');
  expect(css).not.toMatch(/flex:\s*1\s+1\s+0/);
  const html = renderToStaticMarkup(
    <EditorialHome
      articles={[{ id: 'a1', slug: 'a1', title: 'Test', type: 'post', status: 'published', visibility: 'public', publishedAt: '2026-12-27' }]}
      projects={[]}
      curatedShares={[{
        name: 'Superpowers',
        url: 'https://github.com/obra/superpowers',
        logo: 'SP',
        avatarSrc: '/images/recommended-shares/superpowers-avatar.jpg',
        avatarAlt: 'Superpowers GitHub 项目图标',
        description: 'test',
        tags: ['开源项目'],
        stars: 5,
      }]}
    />,
  );
  expect(html).toContain('home-landing-hero');
  expect(html).toContain('很高兴认识你，');
  expect(html).toContain('Nice to meet you.');
  expect(html).toContain('抓到一个逛到底的朋友！');
  expect(html).toContain('home-showcase__stage');
  for (const fontFile of ['fonts/caveat-greeting.woff2', 'fonts/kuaile-closing.woff2']) {
    const fontPath = join(process.cwd(), 'public', fontFile);
    expect(existsSync(fontPath)).toBe(true);
    expect(readFileSync(fontPath).subarray(0, 4).toString()).toBe('wOF2');
  }
  expect(html).toContain('home-vinyl-sleeve');
  expect(html).toContain('赵雷《署前街少年》');
  expect(html).toContain('/images/recommended-shares/zhao-lei-shuqianjie-shaonian.jpg');
  expect(html).toContain('home-music-cover');
  expect(html).toContain('home-mini-picks__avatar');
  expect(html).toContain('home-writing-row');
  expect(html).toContain('/projects/qq-fish');
  expect(html).toContain('href="/guitar"');
  expect(html).toContain('弹一会儿吉他');
  expect(html).toContain('民谣六线谱 · 指法图与打点器');
  expect(html.indexOf('id="projects"')).toBeLessThan(html.indexOf('id="latest"'));
  for (const cover of [
    'images/projects/voice-benchmark-cover.jpg',
    'images/projects/voice-lab-cover.jpg',
    'images/projects/personal-llm-wiki-cover.jpg',
    'images/projects/agentic-self-heal-harness-cover.jpg',
    'images/recommended-shares/zhao-lei-shuqianjie-shaonian.jpg',
  ]) {
    expect(existsSync(join(process.cwd(), 'public', cover))).toBe(true);
  }
});
