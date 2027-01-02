import { readFileSync, statSync } from 'node:fs';
import { expect, test } from 'vitest';
const css = readFileSync(new URL('./styles/editorial.css', import.meta.url), 'utf8');
test('the new home and resource system keeps theme, accessibility and responsive contracts', () => {
  expect(css).toContain(":root[data-theme='summer-day'] .journal-shell");
  expect(css).toContain('--journal-bg: #0a0e14');
  expect(css).toContain('--journal-bg: #f6f7f9');
  expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  expect(css).toContain('@media (prefers-reduced-transparency: reduce)');
  expect(css).toContain('env(safe-area-inset-bottom)');
  expect(css).toContain('.editorial-project-slot { position: static;');
  expect(css).toContain('.resource-card .sr-only { position: absolute;');
  expect(css).toContain('.share-page__search > span { position: static;');
  expect(css).toContain('.editorial-archive-filter input::placeholder { color: var(--journal-muted);');
  expect(css).not.toMatch(/(?:^|\n)\s*(?:body|input|button)\s*\{/);
});

test('the editorial theme toggle keeps its hit area aligned with the visible control', () => {
  expect(css).toMatch(/\.editorial-header \.theme-toggle\s*\{[^}]*width:\s*44px;[^}]*height:\s*44px;/);
  expect(css).toMatch(/\.editorial-header \.theme-toggle button\s*\{[^}]*width:\s*44px;[^}]*height:\s*44px;/);
});

test('reader theme controls reset legacy glass backgrounds and shadows', () => {
  const selector = ':root[data-theme] .journal-chrome .editorial-header .theme-toggle';
  const wrapper = css.slice(css.indexOf(`${selector} {`)).split('}')[0];
  expect(wrapper).toContain('background: transparent;');
  expect(wrapper).toContain('box-shadow: none;');
  expect(wrapper).toContain('backdrop-filter: none;');
  for (const state of ['hover', 'focus-visible']) {
    const control = css.slice(css.indexOf(`${selector} button:${state} {`)).split('}')[0];
    expect(control).toContain('background: var(--journal-surface);');
    expect(control).toContain('box-shadow: none;');
  }
});

test('the shortcut navigation is hidden on desktop and sticks below the mobile header', () => {
  expect(css).toMatch(/\.editorial-dock\s*\{[^}]*display:\s*none;/);
  const mobileDock = css.match(/@media \(max-width: 767px\)\s*\{[\s\S]*?\.editorial-dock\s*\{([^}]*)\}/)?.[1];
  expect(mobileDock).toContain('display: flex;');
  expect(mobileDock).toContain('position: sticky;');
  expect(mobileDock).toContain('top: 0;');
  expect(css).toMatch(/@media \(max-width: 767px\)\s*\{[\s\S]*?\.journal-chrome\s*\{\s*height:\s*64px;/);
});

test('art lettering stays self-hosted, lightweight and inner page headings share the upright editorial display system', () => {
  const face = css.match(/@font-face\s*\{[^}]*Aster Display[^}]*\}/)?.[0];
  expect(face).toContain("url('/fonts/aster-display.woff2')");
  expect(face).toContain('font-display: swap');
  expect(css).toContain('.editorial-section__heading h2 {');
  expect(css).toContain('.page-title h1');
  expect(css).toContain('font-family: var(--journal-editorial); font-style: normal;');
  expect(css).not.toMatch(/(?:body|\.editorial-lead h3|\.editorial-reading__list h3|\.projects-page \.page-title h1|\.share-page__heading h1)\s*\{[^}]*var\(--journal-art\)/);
  const font = new URL('../../public/fonts/aster-display.woff2', import.meta.url);
  expect(readFileSync(font).subarray(0, 4).toString()).toBe('wOF2');
  expect(statSync(font).size).toBeLessThan(30_000);
  expect(readFileSync(new URL('../../public/fonts/SmileySans-OFL.txt', import.meta.url), 'utf8')).toContain('SIL OPEN FONT LICENSE');
});

test('navigation layering, reading progress, and homepage column balance regressions stay fixed', () => {
  const layoutCss = readFileSync(new URL('./styles/editorial-layout.css', import.meta.url), 'utf8');
  const journalCss = readFileSync(new URL('./styles/journal.css', import.meta.url), 'utf8');
  const readerCss = readFileSync(new URL('./styles/reader.css', import.meta.url), 'utf8');
  const homeFeaturesCss = readFileSync(new URL('./styles/home-features.css', import.meta.url), 'utf8');

  const chromeZ = Number(layoutCss.match(/\.journal-chrome\s*\{[^}]*z-index:\s*(\d+)/)?.[1] ?? 0);
  const dockZ = Number(css.match(/\.editorial-dock\s*\{[^}]*z-index:\s*(\d+)/)?.[1] ?? 0);
  expect(chromeZ).toBeGreaterThan(dockZ);
  expect(layoutCss).toMatch(/\.editorial-brand\s*\{[^}]*min-height:\s*44px;/);
  expect(journalCss).not.toContain('#00e676');
  expect(journalCss).toContain('--journal-reading-color: var(--journal-accent);');
  expect(readerCss).toContain(":root[data-theme='summer-night'] img[src*=\"/images/voice-ai-and-voice-agents-primer/\"][src$=\".svg\"]");
  expect(homeFeaturesCss).toContain('.home-writing-index');
  expect(homeFeaturesCss).toContain('.home-landing-hero');
  expect(homeFeaturesCss).toContain('.home-showcase__stage');
  expect(homeFeaturesCss).toContain('transform: none !important;');
  expect(layoutCss).toContain('.editorial-directory nav a.editorial-directory__mobile-only { display: none; }');
  expect(layoutCss).toMatch(/\.editorial-primary-nav a\s*\{[^}]*white-space:\s*nowrap;/);
  expect(css).toContain('--journal-ok:');
  expect(css).toContain('--journal-danger:');
});

test('root canvas backgrounds match both public themes to prevent white or black scroll flashes', () => {
  const baseCss = readFileSync(new URL('./styles/base.css', import.meta.url), 'utf8');
  expect(baseCss).toMatch(/:root\[data-theme='summer-day'\]\s*\{[^}]*--canvas-bg:\s*#f6f7f9;/);
  expect(baseCss).toMatch(/:root\[data-theme='summer-night'\]\s*\{[^}]*--canvas-bg:\s*#0a0e14;/);
  expect(baseCss).toMatch(/html\s*\{[^}]*background-color:\s*var\(--canvas-bg,\s*var\(--bg\)\);/);
  expect(baseCss).toMatch(/body\s*\{[^}]*background-color:\s*var\(--canvas-bg,\s*var\(--bg\)\);/);
});
