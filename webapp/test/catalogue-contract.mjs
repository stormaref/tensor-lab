import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

export async function verifyCatalogue(request, token) {
  const site = async () => (await request('/api/site')).json();
  const admin = (path, method, body, extra = {}) => request('/api/admin/' + path, {
    method, headers: { authorization: 'Bearer ' + token, 'Content-Type': 'application/json', ...extra },
    body: JSON.stringify(body)
  });

  assert.equal((await request('/healthz')).status, 204);
  assert.equal((await request('/api/admin/session')).status, 401);
  assert.equal((await admin('session', 'GET')).status, 200);
  assert.equal((await admin('people', 'POST', {}, { origin: 'https://other.example' })).status, 403);
  const seed = JSON.parse(await readFile(new URL('../../api/internal/services/seed.json', import.meta.url)));
  const initial = await site();
  assert.deepEqual(initial.people, seed.people);
  assert.deepEqual(initial.papers.map(p => p.id), seed.papers.map(p => p.id));

  const created = await admin('people', 'POST', { ...initial.people[0], name: 'New member' });
  assert.equal(created.status, 201);
  const memberPath = 'people/' + (await created.json()).id;
  const profile = { ...initial.people[0], name: 'Edited member', revision: 1 };
  assert.equal((await admin(memberPath, 'PUT', profile)).status, 200);
  assert.equal((await admin(memberPath, 'PUT', profile)).status, 409);
  assert.equal((await admin(memberPath, 'DELETE', { revision: 2 })).status, 200);

  const manual = await admin('manual-papers', 'POST', { title: 'New manual paper', year: 2024, group: 'other' });
  assert.equal(manual.status, 201);
  const manualPath = 'manual-papers/' + (await manual.json()).id;
  assert.equal((await admin(manualPath, 'PUT', { title: 'Changed title', year: 2024, group: 'other', revision: 1 })).status, 200);
  assert.equal((await admin(manualPath, 'DELETE', { revision: 1 })).status, 409);

  const record = { key: 'conf/test/Smith', title: 'Concurrent import', year: 2024, kind: 'Conference paper' };
  const payload = { group: 'other', records: [record] };
  const results = await Promise.all([admin('import', 'POST', payload), admin('import', 'POST', payload)]);
  assert.deepEqual(results.map(r => r.status), [200, 200]);
  assert.deepEqual((await Promise.all(results.map(r => r.json()))).map(r => r.added).sort(), [0, 1]);
  assert.equal((await admin('papers/category', 'PUT', { key: record.key, group: 'numerics' })).status, 200);
  assert.deepEqual((await site()).papers.find(p => p.key === record.key).areas, [seed.groups.numerics]);
  assert.equal((await admin(manualPath, 'DELETE', { revision: 2 })).status, 200);
  assert.equal((await admin('dblp', 'POST', { source: 'invalid' })).status, 400);
}
