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

  const jpeg = await readFile(new URL('../public/assets/aref-azizian.jpg', import.meta.url));
  const created = await admin('people', 'POST', { ...initial.people[0], name: 'New member', photo: 'data:image/jpeg;base64,' + jpeg.toString('base64') });
  assert.equal(created.status, 201);
  const memberId = (await created.json()).id;
  const memberPath = 'people/' + memberId;
  const profile = (await site()).people.find(p => p.id === memberId);
  assert.ok(profile.photo.startsWith('/api/people/'));
  const portrait = await request(profile.photo);
  assert.equal(portrait.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual(Buffer.from(await portrait.arrayBuffer()), jpeg);
  profile.name = 'Edited member';
  profile.teaching = 'Teaching assistant, Numerical Analysis (2025).';
  profile.bio = 'First paragraph.\n\nSecond paragraph.';
  assert.equal((await admin(memberPath, 'PUT', profile)).status, 200);
  const edited = (await site()).people.find(p => p.id === memberId);
  assert.equal(edited.bio, profile.bio);
  assert.equal(edited.teaching, profile.teaching);
  assert.equal((await admin(memberPath, 'PUT', profile)).status, 409);
  assert.equal((await request(profile.photo, { method: 'HEAD' })).status, 200);
  assert.equal((await admin(memberPath, 'DELETE', { revision: 2 })).status, 200);
  assert.equal((await request(profile.photo)).status, 404);

  const category = await admin('categories', 'POST', { label: 'Inverse problems' });
  assert.equal(category.status, 201);
  const categoryId = (await category.json()).id;
  const manual = await admin('manual-papers', 'POST', { title: 'New manual paper', year: 2024, group: 'other' });
  assert.equal(manual.status, 201);
  const manualPath = 'manual-papers/' + (await manual.json()).id;
  assert.equal((await admin(manualPath, 'PUT', { title: 'Changed title', year: 2024, group: categoryId, revision: 1 })).status, 200);
  assert.equal((await admin(manualPath, 'DELETE', { revision: 1 })).status, 409);

  const record = { key: 'conf/test/Smith', title: 'Concurrent import', year: 2024, kind: 'Conference paper' };
  const payload = { group: 'other', records: [record] };
  const results = await Promise.all([admin('import', 'POST', payload), admin('import', 'POST', payload)]);
  assert.deepEqual(results.map(r => r.status), [200, 200]);
  assert.deepEqual((await Promise.all(results.map(r => r.json()))).map(r => r.added).sort(), [0, 1]);
  assert.equal((await admin('papers/category', 'PUT', { key: record.key, group: 'numerics' })).status, 200);
  assert.deepEqual((await site()).papers.find(p => p.key === record.key).areas, [seed.groups.numerics]);
  assert.equal((await admin('papers/category', 'PUT', { key: record.key, groups: [categoryId, 'numerics'] })).status, 200);
  const categorized = await site();
  assert.equal(categorized.groups[categoryId], 'Inverse problems');
  assert.deepEqual(categorized.papers.find(p => p.key === record.key).groups, [categoryId, 'numerics']);
  assert.deepEqual(categorized.papers.find(p => p.key === record.key).areas, ['Inverse problems', seed.groups.numerics]);
  assert.equal((await admin('categories/' + categoryId, 'DELETE')).status, 200);
  const afterRemoval = await site();
  assert.ok(!Object.hasOwn(afterRemoval.groups, categoryId));
  const reassigned = afterRemoval.papers.find(p => p.key === record.key);
  assert.equal(reassigned.group, 'numerics');
  assert.deepEqual(reassigned.groups, ['numerics']);
  assert.deepEqual(reassigned.areas, [seed.groups.numerics]);
  assert.equal(afterRemoval.papers.find(p => manualPath.endsWith('/' + p.id)).group, 'other');
  assert.equal((await admin(manualPath, 'DELETE', { revision: 3 })).status, 200);
  assert.equal((await admin('dblp', 'POST', { source: 'invalid' })).status, 400);
}
