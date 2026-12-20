import { ID_RE, LIMITS, TEMPLATE_IDS, randomId, type CreateBoardRequest } from '../shared/protocol';
import { BoardRoom, statsStub, type Env } from './room';
import { STAT_KEYS, Stats, type StatsSnapshot } from './stats';

export { BoardRoom, Stats };

const CSP = [
  "default-src 'self'",
  "script-src 'self' https://challenges.cloudflare.com",
  "frame-src https://challenges.cloudflare.com",
  "connect-src 'self'",
  "img-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'"
].join('; ');

function secure(res: Response, path: string): Response {
  const r = new Response(res.body, res);
  const h = r.headers;
  h.set('Content-Security-Policy', CSP);
  h.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains');
  h.set('Referrer-Policy', 'no-referrer');
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  // Los tableros nunca se indexan.
  if (path.startsWith('/b/') || path.startsWith('/api/')) h.set('X-Robots-Tag', 'noindex, nofollow');
  return r;
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });

async function verifyTurnstile(env: Env, token: string | undefined, ip: string | null): Promise<boolean> {
  if (!env.TURNSTILE_SECRET) return true; // Sin secreto configurado (desarrollo local).
  if (!token) return false;
  const body = new FormData();
  body.append('secret', env.TURNSTILE_SECRET);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
  const data = (await r.json()) as { success?: boolean };
  return !!data.success;
}

// Las cifras pequeñas no salen ni por la API: al principio no deben delatar poco uso.
const STATS_MIN = 1000;
function publicStats(s: StatsSnapshot) {
  const total = Object.fromEntries(STAT_KEYS.map((k) => [k, s.total[k] >= STATS_MIN ? s.total[k] : null]));
  return { total, at: s.at };
}

async function api(request: Request, env: Env, url: URL, ctx: ExecutionContext): Promise<Response> {
  const path = url.pathname;

  if (path === '/api/config' && request.method === 'GET') {
    return json({ turnstileSiteKey: env.TURNSTILE_SECRET ? env.TURNSTILE_SITE_KEY || null : null });
  }

  // Contador de la portada. Se cachea un minuto en el borde para no despertar al objeto en cada visita.
  if (path === '/api/stats' && request.method === 'GET') {
    const cache = caches.default;
    const cacheKey = new Request(url.origin + '/api/stats');
    const hit = await cache.match(cacheKey);
    if (hit) return hit;
    let res: Response;
    try {
      res = json(publicStats(await statsStub(env).read()));
    } catch {
      return json({ error: 'unavailable' }, 503);
    }
    res.headers.set('Cache-Control', 'public, max-age=60');
    ctx.waitUntil(cache.put(cacheKey, res.clone()));
    return res;
  }

  if (path === '/api/boards' && request.method === 'POST') {
    const len = Number(request.headers.get('Content-Length') ?? 0);
    if (len > 8192) return json({ error: 'invalid' }, 413);
    let body: CreateBoardRequest;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'invalid' }, 400);
    }
    if (!TEMPLATE_IDS.includes(body.template)) return json({ error: 'invalid' }, 400);
    // La IP solo se usa en memoria para la verificación; no se guarda.
    if (!(await verifyTurnstile(env, body.turnstileToken, request.headers.get('CF-Connecting-IP'))))
      return json({ error: 'turnstile' }, 403);
    const id = randomId();
    const stub = env.BOARDS.get(env.BOARDS.idFromName(id));
    const keys = await stub.init({
      id,
      title: String(body.title ?? '').slice(0, LIMITS.boardTitle),
      template: body.template,
      lang: String(body.lang ?? 'en'),
      columns: Array.isArray(body.columns) ? body.columns.slice(0, LIMITS.maxColumns) : undefined
    });
    ctx.waitUntil(statsStub(env).add({ boards: 1 }).catch(() => undefined));
    return json({ id, ...keys }, 201);
  }

  const m = path.match(/^\/api\/boards\/([^/]+)\/ws$/);
  if (m && ID_RE.test(m[1])) {
    if (request.headers.get('Upgrade') !== 'websocket') return json({ error: 'upgrade' }, 426);
    const stub = env.BOARDS.get(env.BOARDS.idFromName(m[1]));
    return stub.fetch(request);
  }

  return json({ error: 'not_found' }, 404);
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      const res = await api(request, env, url, ctx);
      return res.status === 101 ? res : secure(res, url.pathname);
    }
    return secure(await env.ASSETS.fetch(request), url.pathname);
  }
} satisfies ExportedHandler<Env>;
