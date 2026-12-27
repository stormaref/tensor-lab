import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { verifyCatalogue } from './catalogue-contract.mjs';
import { test } from 'node:test';
import { createTestHarness, unstable_splitSqlQuery } from 'wrangler';

test('Cloudflare routes, authentication and concurrent catalogue updates', async t => {
  const token = randomUUID();
  const server = createTestHarness({ workers: [{ configPath: 'wrangler.jsonc', secrets: { TENSOR_ADMIN_TOKEN: token } }] });
  t.after(() => server.close());
  await server.listen();
  const { DB } = await server.getWorker().getEnv();
  for (const file of (await readdir('migrations')).sort()) {
    const sql = await readFile('migrations/' + file, 'utf8');
    await DB.batch(unstable_splitSqlQuery(sql).map(stmt => DB.prepare(stmt)));
  }
  for (const page of ['/', '/people', '/publications', '/admin']) {
    const res = await server.fetch(page);
    assert.equal(res.status, 200, page);
    assert.match(res.headers.get('content-security-policy'), /frame-ancestors 'none'/);
    const html = await res.text();
    const canonical = new URL(page, process.env.SITE_ORIGIN || 'https://tensor-lab.stormaref.workers.dev');
    assert.ok(html.includes(`<link rel="canonical" href="${canonical.href}">`), page);
    assert.ok(html.includes(`property="og:url" content="${canonical.href}"`), page);
    assert.ok(html.includes(`property="og:image" content="${canonical.origin}/assets/tensor-lab-preview.jpg?v=10"`), page);
    assert.ok(html.includes('name="twitter:card" content="summary_large_image"'), page);
    assert.ok(html.includes('rel="icon" href="/favicon-32.png?v=9"'), page);
    assert.ok(html.includes('rel="mask-icon" href="/safari-pinned-tab.svg?v=9"'), page);
  }
  for (const path of ['/people/mostafa-shamsi', '/people/aref-azizian/']) {
    const profile = await server.fetch(path);
    assert.equal(profile.status, 200, path);
    assert.match(await profile.text(), /data-page="people"/);
  }
  const mark = await (await server.fetch("/assets/tensor-lab-logo.svg")).text();
  assert.doesNotMatch(mark, /\sstyle\s*=/i, "The cube mark must work under style-src self");
  assert.match((await server.fetch('/assets/tensor-lab-preview.jpg?v=10', { method: 'HEAD' })).headers.get('content-type'), /^image\/jpeg/);
  assert.match((await server.fetch('/favicon.svg', { method: 'HEAD' })).headers.get('content-type'), /^image\/svg\+xml/);
  assert.match((await server.fetch('/favicon-32.png?v=9', { method: 'HEAD' })).headers.get('content-type'), /^image\/png/);
  assert.match((await server.fetch('/safari-pinned-tab.svg?v=9', { method: 'HEAD' })).headers.get('content-type'), /^image\/svg\+xml/);
  for (const [url, target] of [['/index.html?a=1', '/?a=1'], ['/index/', '/'], ['/index', '/'], ['/admin/', '/admin'], ['/people.html', '/people']]) {
    const res = await server.fetch(url, { redirect: 'manual' });
    assert.ok([301, 302, 307, 308].includes(res.status), url);
    const location = new URL(res.headers.get('location'), 'http://localhost');
    assert.equal(location.pathname + location.search, target);
  }
  assert.equal((await server.fetch('/missing')).status, 404);
  await verifyCatalogue((path, options) => server.fetch(path, options), token);
});
