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
  }
  for (const [url, target] of [['/index.html?a=1', '/?a=1'], ['/index/', '/'], ['/index', '/'], ['/admin/', '/admin'], ['/people.html', '/people']]) {
    const res = await server.fetch(url, { redirect: 'manual' });
    assert.ok([301, 302, 307, 308].includes(res.status), url);
    const location = new URL(res.headers.get('location'), 'http://localhost');
    assert.equal(location.pathname + location.search, target);
  }
  assert.equal((await server.fetch('/missing')).status, 404);
  await verifyCatalogue((path, options) => server.fetch(path, options), token);
});
