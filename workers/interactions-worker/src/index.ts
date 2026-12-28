export interface Env {
  DB: D1Database;
  ALLOWED_ORIGINS?: string;
  ALLOWED_ORIGIN?: string;
  MAX_DAILY_LIKES?: string;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = unknown>(): Promise<T | null>;
  all<T = unknown>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}

const TARGET_TYPE_RE = /^[a-z0-9_-]{1,24}$/;
const TARGET_ID_RE = /^[a-zA-Z0-9._:-]{1,120}$/;
const DEFAULT_MAX_DAILY_LIKES = 5;

const jsonHeaders = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return withCors(new Response(null, { status: 204 }), request, env);
    }

    const url = new URL(request.url);
    const segments = url.pathname.split('/').filter(Boolean);

    try {
      if (request.method === 'GET' && segments.length === 1 && segments[0] === 'health') {
        return withCors(
          Response.json({ ok: true, service: 'aster-interactions' }, { headers: jsonHeaders }),
          request,
          env,
        );
      }

      if (segments[0] === 'likes' && segments.length === 3) {
        const targetType = decodeURIComponent(segments[1] ?? '');
        const targetId = decodeURIComponent(segments[2] ?? '');

        if (!isValidTarget(targetType, targetId)) {
          return withCors(
            Response.json({ message: 'Invalid target' }, { status: 400, headers: jsonHeaders }),
            request,
            env,
          );
        }

        if (request.method === 'GET') {
          return withCors(await getLikeState(env, request, targetType, targetId), request, env);
        }

        if (request.method === 'POST') {
          return withCors(await recordLike(env, request, targetType, targetId), request, env);
        }
      }

      if (request.method === 'POST' && segments[0] === 'views' && segments.length === 3) {
        const targetType = decodeURIComponent(segments[1] ?? '');
        const targetId = decodeURIComponent(segments[2] ?? '');
        if (!isValidTarget(targetType, targetId)) {
          return withCors(
            Response.json({ message: 'Invalid target' }, { status: 400, headers: jsonHeaders }),
            request,
            env,
          );
        }
        return withCors(await incrementViewCounter(env, targetType, targetId), request, env);
      }

      return withCors(Response.json({ message: 'Not found' }, { status: 404, headers: jsonHeaders }), request, env);
    } catch {
      return withCors(
        Response.json({ message: 'Interaction worker error' }, { status: 500, headers: jsonHeaders }),
        request,
        env,
      );
    }
  },
};

function isValidTarget(targetType: string, targetId: string): boolean {
  return TARGET_TYPE_RE.test(targetType) && TARGET_ID_RE.test(targetId);
}

function getMaxDailyLikes(env: Env): number {
  const parsed = Number(env.MAX_DAILY_LIKES ?? DEFAULT_MAX_DAILY_LIKES);
  return Number.isFinite(parsed) && parsed >= 1 && parsed <= 50 ? Math.floor(parsed) : DEFAULT_MAX_DAILY_LIKES;
}

function getUtcDayKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

async function computeDailyIpHash(request: Request, dayKey: string): Promise<string> {
  const rawIp =
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown';
  const payload = new TextEncoder().encode(`${dayKey}:${rawIp}`);
  const digest = await crypto.subtle.digest('SHA-256', payload);
  return [...new Uint8Array(digest)]
    .slice(0, 12)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

async function readCounter(env: Env, kind: 'like' | 'view', targetType: string, targetId: string): Promise<number> {
  const row = await env.DB.prepare(
    'SELECT count FROM interaction_counters WHERE target_type = ? AND target_id = ? AND kind = ?',
  )
    .bind(targetType, targetId, kind)
    .first<{ count: number }>();

  return Number(row?.count ?? 0);
}

async function readDailyClicks(env: Env, dayKey: string, ipHash: string, targetKey: string): Promise<number> {
  const row = await env.DB.prepare(
    'SELECT clicks FROM like_rate_limits WHERE day_key = ? AND ip_hash = ? AND target_key = ?',
  )
    .bind(dayKey, ipHash, targetKey)
    .first<{ clicks: number }>();

  return Number(row?.clicks ?? 0);
}

async function getLikeState(env: Env, request: Request, targetType: string, targetId: string): Promise<Response> {
  const maxDaily = getMaxDailyLikes(env);
  const dayKey = getUtcDayKey();
  const ipHash = await computeDailyIpHash(request, dayKey);
  const targetKey = `${targetType}:${targetId}`;
  const [count, clicks] = await Promise.all([
    readCounter(env, 'like', targetType, targetId),
    readDailyClicks(env, dayKey, ipHash, targetKey),
  ]);

  return Response.json(
    {
      count,
      clicksToday: clicks,
      remainingToday: Math.max(0, maxDaily - clicks),
      rateLimited: clicks >= maxDaily,
    },
    { headers: jsonHeaders },
  );
}

async function recordLike(env: Env, request: Request, targetType: string, targetId: string): Promise<Response> {
  const maxDaily = getMaxDailyLikes(env);
  const now = new Date();
  const nowIso = now.toISOString();
  const dayKey = getUtcDayKey(now);
  const ipHash = await computeDailyIpHash(request, dayKey);
  const targetKey = `${targetType}:${targetId}`;

  const currentClicks = await readDailyClicks(env, dayKey, ipHash, targetKey);
  if (currentClicks >= maxDaily) {
    const count = await readCounter(env, 'like', targetType, targetId);
    return Response.json(
      {
        count,
        clicksToday: currentClicks,
        remainingToday: 0,
        rateLimited: true,
      },
      { headers: jsonHeaders },
    );
  }

  await env.DB.prepare(
    `
      INSERT INTO like_rate_limits (day_key, ip_hash, target_key, clicks, updated_at)
      VALUES (?, ?, ?, 1, ?)
      ON CONFLICT(day_key, ip_hash, target_key)
      DO UPDATE SET clicks = clicks + 1, updated_at = excluded.updated_at
    `,
  )
    .bind(dayKey, ipHash, targetKey, nowIso)
    .run();

  await env.DB.prepare(
    `
      INSERT INTO interaction_counters (target_type, target_id, kind, count, updated_at)
      VALUES (?, ?, 'like', 1, ?)
      ON CONFLICT(target_type, target_id, kind)
      DO UPDATE SET count = count + 1, updated_at = excluded.updated_at
    `,
  )
    .bind(targetType, targetId, nowIso)
    .run();

  const count = await readCounter(env, 'like', targetType, targetId);
  const nextClicks = currentClicks + 1;

  return Response.json(
    {
      count,
      clicksToday: nextClicks,
      remainingToday: Math.max(0, maxDaily - nextClicks),
      rateLimited: false,
    },
    { headers: jsonHeaders },
  );
}

async function incrementViewCounter(env: Env, targetType: string, targetId: string): Promise<Response> {
  const nowIso = new Date().toISOString();

  await env.DB.prepare(
    `
      INSERT INTO interaction_counters (target_type, target_id, kind, count, updated_at)
      VALUES (?, ?, 'view', 1, ?)
      ON CONFLICT(target_type, target_id, kind)
      DO UPDATE SET count = count + 1, updated_at = excluded.updated_at
    `,
  )
    .bind(targetType, targetId, nowIso)
    .run();

  const count = await readCounter(env, 'view', targetType, targetId);
  return Response.json({ count }, { headers: jsonHeaders });
}

function resolveAllowedOrigin(request: Request, env: Env): string {
  const origin = request.headers.get('origin') ?? '';
  const configured = (env.ALLOWED_ORIGINS || env.ALLOWED_ORIGIN || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (!origin) {
    return configured[0] || '*';
  }

  if (configured.length === 0 || configured.includes('*') || configured.includes(origin)) {
    return origin;
  }

  if (/^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin) || /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(origin)) {
    return origin;
  }

  return configured[0] || 'https://www.asterh.me';
}

function withCors(response: Response, request: Request, env: Env): Response {
  const headers = new Headers(response.headers);
  headers.set('access-control-allow-origin', resolveAllowedOrigin(request, env));
  headers.set('access-control-allow-methods', 'GET,POST,OPTIONS');
  headers.set('access-control-allow-headers', 'content-type');
  headers.set('vary', 'Origin');

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
