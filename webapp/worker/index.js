import { addCategory, catalogue, changeMember, changePapers, removeCategory } from './catalogue.js';
import { bibliography } from './dblp.js';
import { readBody } from './body.js';
import { ApiError, check } from './validation.js';

const ok = { ok: true };
const routes = [
  { path: /^\/healthz$/, methods: ['GET', 'HEAD'], async run({ db }) {
    await db.prepare('SELECT revision FROM catalogue_version WHERE id = 1').first();
    return new Response(null, { status: 204 });
  } },
  { path: /^\/api\/site$/, methods: ['GET', 'HEAD'], run: ({ db }) => catalogue(db) },
  { path: /^\/api\/people\/([^/]+)\/portrait$/, methods: ['GET', 'HEAD'], async run({ db, id }) {
    const row = await db.prepare('SELECT portrait FROM members WHERE id = ? AND profile IS NOT NULL AND portrait IS NOT NULL').bind(id).first();
    check(row, 'Portrait not found.', 404);
    return new Response(new Uint8Array(row.portrait), { headers: { 'Content-Type': 'image/jpeg' } });
  } },
  { path: /^\/api\/admin\/session$/, methods: ['GET', 'HEAD'], run: () => ok },
  { path: /^\/api\/admin\/people$/, methods: ['POST'], status: 201, limit: 256 * 1024, run: ({ db, input }) => changeMember(db, 'POST', null, input) },
  { path: /^\/api\/admin\/people\/([^/]+)$/, methods: ['PUT', 'DELETE'], limit: 256 * 1024, run: ({ db, method, id, input }) => changeMember(db, method, id, input) },
  { path: /^\/api\/admin\/manual-papers$/, methods: ['POST'], status: 201, limit: 128000,
    run: ({ db, input }) => changePapers(db, 'POST', null, input) },
  { path: /^\/api\/admin\/manual-papers\/([^/]+)$/, methods: ['PUT', 'DELETE'], limit: 128000,
    run: ({ db, method, id, input }) => changePapers(db, method, id, input) },
  { path: /^\/api\/admin\/dblp$/, methods: ['POST'], run: ({ input }) => bibliography(input.source) },
  { path: /^\/api\/admin\/import$/, methods: ['POST'], limit: 8 << 20, run: ({ db, input }) => changePapers(db, 'import', null, input) },
  { path: /^\/api\/admin\/categories$/, methods: ['POST'], status: 201, limit: 4096, run: ({ db, input }) => addCategory(db, input) },
  { path: /^\/api\/admin\/categories\/([^/]+)$/, methods: ['DELETE'], body: false, run: ({ db, id }) => removeCategory(db, id) },
  { path: /^\/api\/admin\/papers\/category$/, methods: ['PUT'], limit: 4096, run: ({ db, input }) => changePapers(db, 'category', null, input) }
];

async function authenticate(request, env) {
  const key = request.headers.get('CF-Connecting-IP') || 'local';
  const { success } = await env.ADMIN_LIMIT.limit({ key });
  check(success, 'Too many requests. Please try again.', 429);
  const digest = s => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  const [expected, supplied] = await Promise.all([
    digest('Bearer ' + env.TENSOR_ADMIN_TOKEN), digest(request.headers.get('Authorization') || '')
  ]);
  check(env.TENSOR_ADMIN_TOKEN?.length >= 32 && crypto.subtle.timingSafeEqual(expected, supplied),
    'Administrator access is required.', 401);
  if (!['HEAD', 'GET'].includes(request.method)) {
    const origin = request.headers.get('Origin');
    check(request.headers.get('Sec-Fetch-Site') !== 'cross-site' && (!origin || origin === new URL(request.url).origin),
      'Invalid request origin.', 403);
  }
}

async function api(request, env, path) {
  if (path.startsWith('/api/admin/')) await authenticate(request, env);
  const route = routes.find(r => r.path.test(path));
  check(route, 'Not found.', 404);
  const method = request.method;
  check(route.methods.includes(method), 'Method not allowed.', 405);
  let input;
  if (route.body !== false && !['GET', 'HEAD'].includes(method)) {
    check(request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() === 'application/json', 'Send JSON data.', 415);
    const raw = await readBody(request, route.limit || 64000);
    try { input = JSON.parse(raw); } catch { throw new ApiError(400, 'Invalid JSON payload.'); }
    check(input && typeof input === 'object' && !Array.isArray(input), 'Invalid JSON payload.');
  }
  const id = route.path.exec(path)[1];
  const result = await route.run({ db: env.DB, method, id, input });
  return result instanceof Response ? result : Response.json(result, { status: route.status || 200 });
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (!path.startsWith('/api/') && path !== '/healthz') return env.ASSETS.fetch(request);
    let response;
    try {
      response = await api(request, env, path);
    } catch (error) {
      if (!(error instanceof ApiError)) console.error('Tensor API error', error.message);
      response = Response.json({ error: error instanceof ApiError ? error.message : 'The site database is unavailable. Please try again.' },
        { status: error instanceof ApiError ? error.status : 500 });
    }
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; sandbox");
    response.headers.set('Referrer-Policy', 'no-referrer');
    return request.method === 'HEAD' ? new Response(null, response) : response;
  }
};
