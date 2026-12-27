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

test('project-agentic-self-heal-harness ships a local SVG cover and concise 4-tag stack', () => {
  const items = JSON.parse(readFileSync(join(process.cwd(), 'content/public-content.json'), 'utf8')) as Array<{
    id: string;
    coverImageUrl?: string;
    coverAltText?: string;
    project?: { stack?: string[] };
  }>;
  const harness = items.find((item) => item.id === 'project-agentic-self-heal-harness');
  expect(harness).toBeDefined();
  expect(harness?.coverImageUrl).toBe('/images/projects/agentic-self-heal-harness-avatar.svg');
  expect(harness?.coverAltText?.length).toBeGreaterThan(5);
  expect(existsSync(join(process.cwd(), 'public', harness!.coverImageUrl!.replace(/^\//, '')))).toBe(true);
  expect(harness?.project?.stack).toEqual(['Python 3', 'Git Worktree', 'Circuit Breaker', 'Web Studio']);

  const wiki = items.find((item) => item.id === 'project-personal-llm-wiki');
  expect(wiki).toBeDefined();
  expect(wiki?.coverImageUrl).toBe('/images/projects/personal-llm-wiki-avatar.svg');
  expect(existsSync(join(process.cwd(), 'public', wiki!.coverImageUrl!.replace(/^\//, '')))).toBe(true);

  const voiceBench = items.find((item) => item.id === 'project-voice-benchmark');
  expect(voiceBench?.coverImageUrl).toBe('/images/projects/voice-benchmark-avatar.svg');
  expect(existsSync(join(process.cwd(), 'public', voiceBench!.coverImageUrl!.replace(/^\//, '')))).toBe(true);

  const voiceLab = items.find((item) => item.id === 'project-voice-lab');
  expect(voiceLab?.coverImageUrl).toBe('/images/projects/voice-lab-avatar.svg');
  expect(existsSync(join(process.cwd(), 'public', voiceLab!.coverImageUrl!.replace(/^\//, '')))).toBe(true);
});

test('homepage renders a visual magazine writing spread and framed project gallery previews', () => {
  const css = readFileSync(join(process.cwd(), 'src/app/styles/home-features.css'), 'utf8');
  expect(css).toContain('.home-writing-spread');
  expect(css).toContain('.home-writing-index');
  expect(css).toContain('.home-works-grid');
  expect(css).not.toMatch(/flex:\s*1\s+1\s+0/);
  for (const preview of [
    'images/projects/voice-benchmark-preview.png',
    'images/projects/voice-lab-notebook.png',
    'images/projects/agentic-self-heal-harness-studio.png',
    'images/projects/personal-llm-wiki-workbench.png',
    'images/personal-llm-wiki-design/cover.jpg',
    'images/agentic-self-heal-harness-design/cover.jpg',
    'images/mina-agent-architecture/cover.jpg',
  ]) {
    expect(existsSync(join(process.cwd(), 'public', preview))).toBe(true);
  }
});
