// @vitest-environment jsdom

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { GISCUS_CONFIG, isGiscusSetupError, resolveGiscusTheme } from '@/lib/giscus';
import {
  buildPublicLikeGetRequest,
  buildPublicLikePostRequest,
  parseLikeResponseText,
} from '@/lib/interaction-client';
import { GiscusDiscussion } from './GiscusDiscussion';
import { SiteLikePill } from './SiteLikePill';

describe('Giscus discussion & Cloudflare Worker like pill', () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    document.documentElement.dataset.theme = 'summer-day';
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  test('resolves Giscus light/dark theme and injects configured script attributes', async () => {
    expect(resolveGiscusTheme('summer-day')).toBe('noborder_light');
    expect(resolveGiscusTheme('summer-night')).toBe('noborder_dark');

    await act(async () => {
      root.render(<GiscusDiscussion mapping="specific" term="guestbook" label="站点留言板" />);
    });

    const script = host.querySelector<HTMLScriptElement>('script[src="https://giscus.app/client.js"]');
    expect(script).not.toBeNull();
    expect(script?.getAttribute('data-repo')).toBe(GISCUS_CONFIG.repo);
    expect(script?.getAttribute('data-repo-id')).toBe(GISCUS_CONFIG.repoId);
    expect(script?.getAttribute('data-category-id')).toBe(GISCUS_CONFIG.categoryId);
    expect(script?.getAttribute('data-mapping')).toBe('specific');
    expect(script?.getAttribute('data-term')).toBe('guestbook');
    expect(script?.getAttribute('data-theme')).toBe('noborder_light');

    expect(isGiscusSetupError('Discussion not found')).toBe(false);
    expect(isGiscusSetupError('giscus is not installed on this repository')).toBe(true);

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          origin: 'https://giscus.app',
          data: { giscus: { error: 'Discussion not found' } },
        }),
      );
    });
    expect(host.querySelector('.giscus-fallback')).toBeNull();
    expect(host.querySelector('.giscus-mount')?.classList.contains('is-hidden')).toBe(false);

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          origin: 'https://giscus.app',
          data: { giscus: { error: 'giscus is not installed on this repository' } },
        }),
      );
    });
    expect(host.querySelector('.giscus-fallback')).not.toBeNull();
  });

  test('parses Worker JSON and plain numeric like payloads and updates live count on click', async () => {
    expect(parseLikeResponseText('42')).toEqual({
      count: 42,
      clicksToday: 1,
      remainingToday: 0,
      rateLimited: false,
    });
    expect(
      parseLikeResponseText(JSON.stringify({ count: 18, clicksToday: 2, remainingToday: 3, rateLimited: false })),
    ).toEqual({
      count: 18,
      clicksToday: 2,
      remainingToday: 3,
      rateLimited: false,
    });

    vi.stubEnv('NEXT_PUBLIC_LIKES_WORKER_URL', 'https://aster-interactions.example.workers.dev');
    expect(buildPublicLikeGetRequest('site', 'home')?.url).toBe(
      'https://aster-interactions.example.workers.dev/likes/site/home',
    );
    expect(buildPublicLikePostRequest('post', 'voice-ai')?.init.method).toBe('POST');

    const fetchMock = vi.fn(async (_input: unknown, init?: RequestInit) => {
      if (init?.method === 'POST') {
        return new Response(JSON.stringify({ count: 13, clicksToday: 1, remainingToday: 4, rateLimited: false }), {
          status: 200,
        });
      }
      return new Response(JSON.stringify({ count: 12, clicksToday: 0, remainingToday: 5, rateLimited: false }), {
        status: 200,
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    await act(async () => {
      root.render(<SiteLikePill targetType="site" targetId="home" label="给小站点个赞" />);
    });

    expect(host.querySelector('.site-like-pill__count')?.textContent).toBe('12');

    const button = host.querySelector<HTMLButtonElement>('.site-like-pill')!;
    await act(async () => button.click());

    expect(host.querySelector('.site-like-pill__count')?.textContent).toBe('13');
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(host.querySelector('.site-like-notice')?.textContent).toContain('收到你的喜欢');
  });
});
