import assert from 'node:assert/strict';
import test from 'node:test';

import worker from './index';

function createMockD1() {
  const counters = new Map<string, number>();
  const limits = new Map<string, number>();

  return {
    prepare(sql: string) {
      const normalized = sql.replace(/\s+/g, ' ').trim();
      return {
        bind(...args: unknown[]) {
          return {
            async first<T = unknown>() {
              if (normalized.startsWith('SELECT count FROM interaction_counters')) {
                const key = `${args[0]}:${args[1]}:${args[2]}`;
                const count = counters.get(key);
                return (count !== undefined ? { count } : null) as T | null;
              }
              if (normalized.startsWith('SELECT clicks FROM like_rate_limits')) {
                const key = `${args[0]}:${args[1]}:${args[2]}`;
                const clicks = limits.get(key);
                return (clicks !== undefined ? { clicks } : null) as T | null;
              }
              return null;
            },
            async all<T = unknown>() {
              return { results: [] as T[] };
            },
            async run() {
              if (normalized.startsWith('INSERT INTO interaction_counters')) {
                const kind = normalized.includes("'like'") ? 'like' : 'view';
                const key = `${args[0]}:${args[1]}:${kind}`;
                counters.set(key, (counters.get(key) ?? 0) + 1);
              }
              if (normalized.startsWith('INSERT INTO like_rate_limits')) {
                const key = `${args[0]}:${args[1]}:${args[2]}`;
                limits.set(key, (limits.get(key) ?? 0) + 1);
              }
              return { success: true };
            },
          };
        },
      };
    },
  };
}

test('Cloudflare Worker serves health, increments likes, enforces daily IP limit, and validates targets', async () => {
  const env = {
    DB: createMockD1(),
    ALLOWED_ORIGINS: 'https://www.asterh.me',
    MAX_DAILY_LIKES: '2',
  };

  const healthRes = await worker.fetch(new Request('https://worker.test/health', {
    headers: { origin: 'https://www.asterh.me' },
  }), env);
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.headers.get('access-control-allow-origin'), 'https://www.asterh.me');
  assert.deepEqual(await healthRes.json(), { ok: true, service: 'aster-interactions' });

  const initialRes = await worker.fetch(new Request('https://worker.test/likes/post/demo-post', {
    headers: { 'cf-connecting-ip': '203.0.113.10' },
  }), env);
  assert.deepEqual(await initialRes.json(), {
    count: 0,
    clicksToday: 0,
    remainingToday: 2,
    rateLimited: false,
  });

  const like1 = await worker.fetch(new Request('https://worker.test/likes/post/demo-post', {
    method: 'POST',
    headers: { 'cf-connecting-ip': '203.0.113.10' },
  }), env);
  assert.deepEqual(await like1.json(), {
    count: 1,
    clicksToday: 1,
    remainingToday: 1,
    rateLimited: false,
  });

  const like2 = await worker.fetch(new Request('https://worker.test/likes/post/demo-post', {
    method: 'POST',
    headers: { 'cf-connecting-ip': '203.0.113.10' },
  }), env);
  assert.deepEqual(await like2.json(), {
    count: 2,
    clicksToday: 2,
    remainingToday: 0,
    rateLimited: false,
  });

  const like3 = await worker.fetch(new Request('https://worker.test/likes/post/demo-post', {
    method: 'POST',
    headers: { 'cf-connecting-ip': '203.0.113.10' },
  }), env);
  assert.deepEqual(await like3.json(), {
    count: 2,
    clicksToday: 2,
    remainingToday: 0,
    rateLimited: true,
  });

  // Different IP can still like
  const otherIpLike = await worker.fetch(new Request('https://worker.test/likes/post/demo-post', {
    method: 'POST',
    headers: { 'cf-connecting-ip': '198.51.100.22' },
  }), env);
  assert.equal(((await otherIpLike.json()) as { count: number }).count, 3);

  // Site-wide home like works too
  const siteLike = await worker.fetch(new Request('https://worker.test/likes/site/home', {
    method: 'POST',
    headers: { 'cf-connecting-ip': '198.51.100.22' },
  }), env);
  assert.equal(((await siteLike.json()) as { count: number }).count, 1);

  // Invalid target is rejected
  const badRes = await worker.fetch(new Request('https://worker.test/likes/post/bad%20id!!', {
    method: 'POST',
  }), env);
  assert.equal(badRes.status, 400);
});
