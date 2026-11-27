import reassignCategory from '../../api/internal/services/remove_category.sql';
import { check, field, importedPaper, manualPaper, member, portrait, recordKey } from './validation.js';

const selectPapers = "SELECT dblp_key, paper FROM imported_papers ORDER BY CASE WHEN dblp_key LIKE 'seed:%' THEN 0 ELSE 1 END, rowid";
const selectCategories = 'SELECT id, label FROM paper_categories ORDER BY rowid';
const categoryMap = rows => Object.fromEntries(rows.results.map(row => [row.id, row.label]));
const version = 'SELECT revision FROM catalogue_version WHERE id = 1';

function readPaper(row) {
  const paper = JSON.parse(row.paper);
  if (recordKey.test(row.dblp_key)) paper.key = row.dblp_key;
  else paper.revision ||= 1;
  return paper;
}

export async function catalogue(db) {
  const [people, papers, categories] = await db.batch([
    db.prepare('SELECT id, profile, revision FROM members WHERE profile IS NOT NULL ORDER BY rowid'),
    db.prepare(selectPapers), db.prepare(selectCategories)
  ]);
  return {
    groups: categoryMap(categories),
    people: people.results.map(row => ({ ...JSON.parse(row.profile), id: row.id, revision: row.revision })),
    papers: papers.results.map(readPaper)
  };
}

export async function changeMember(db, method, id, input) {
  if (method === 'POST') {
    id = crypto.randomUUID().replaceAll('-', '');
    const { photo, bytes } = portrait(input.photo, '', id, 1);
    const profile = member(input, photo);
    await db.prepare('INSERT INTO members (id, profile, revision, portrait) VALUES (?, ?, 1, ?)')
      .bind(id, JSON.stringify({ ...profile, id, featured: [], revision: 1 }), bytes).run();
    return { id };
  }
  const row = await db.prepare('SELECT profile, revision FROM members WHERE id = ? AND profile IS NOT NULL').bind(id).first();
  check(row, 'This member has been removed.', 404);
  const conflict = 'This profile changed. Reload the directory and try again.';
  check(row.revision === input.revision, conflict, 409);
  const previous = JSON.parse(row.profile);
  let document = null, bytes = null, keep = false;
  if (method !== 'DELETE') {
    const upload = portrait(input.photo, previous.photo, id, row.revision + 1);
    bytes = upload.bytes;
    keep = upload.photo === previous.photo && bytes === null;
    document = JSON.stringify({ ...member(input, upload.photo), id, revision: row.revision + 1, featured: previous.featured });
  }
  const result = await db.prepare('UPDATE members SET profile = ?, portrait = CASE WHEN ? THEN portrait ELSE ? END, revision = revision + 1 WHERE id = ? AND revision = ?')
    .bind(document, Number(keep), bytes, id, row.revision).run();
  check(result.meta.changes === 1, conflict, 409);
  return { ok: true };
}

function areasFor(group, categories) {
  check(typeof group === 'string' && Object.hasOwn(categories, group), 'Choose a publication category.');
  return group === 'other' ? [] : [categories[group]];
}

function identities(paper) {
  const title = paper.title.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return [paper.year + ':' + title, paper.doi?.toLowerCase(), paper.url?.toLowerCase()].filter(Boolean);
}

function paperChanges(rows, action, id, input, categories) {
  if (action === 'category') {
    const selection = input.groups ?? [input.group];
    check(Array.isArray(selection), 'Choose publication categories.');
    const groups = [...new Set(selection)].filter(group => group !== 'other');
    if (!groups.length) groups.push('other');
    const areas = groups.flatMap(group => areasFor(group, categories));
    check(typeof input.key === 'string' && recordKey.test(input.key), 'Choose an imported paper.');
    const row = rows.find(r => r.dblp_key === input.key);
    check(row, 'Imported paper not found.', 404);
    return { save: [[input.key, { ...readPaper(row), group: groups[0], groups, areas }]], result: { ok: true } };
  }
  if (action === 'import') {
    const areas = areasFor(input.group, categories);
    check(Array.isArray(input.records) && input.records.length && input.records.length <= 5000,
      'Select between 1 and 5,000 publications per import.');
    const known = new Set(rows.flatMap(row => identities(readPaper(row))));
    const keys = new Set(rows.map(r => r.dblp_key));
    const save = [];
    for (const record of input.records) {
      const paper = importedPaper(record, input.group, areas);
      const values = identities(paper);
      if (keys.has(paper.key) || values.some(v => known.has(v))) continue;
      values.forEach(v => known.add(v));
      keys.add(paper.key);
      save.push([paper.key, paper]);
    }
    return { save, result: { added: save.length, skipped: input.records.length - save.length } };
  }

  const papers = rows.map(row => ({ key: row.dblp_key, paper: readPaper(row) }));
  let previous;
  if (id) {
    previous = papers.find(row => !row.paper.key && row.paper.id === id);
    check(previous, 'Manual paper not found.', 404);
    check(previous.paper.revision === input.revision, 'This paper changed. Reload the catalogue and try again.', 409);
  }
  if (action === 'DELETE') return { remove: previous.key, result: { ok: true } };
  areasFor(input.group, categories);
  const paper = manualPaper(input);
  paper.id = id || 'paper-' + crypto.randomUUID();
  paper.revision = (previous?.paper.revision || 0) + 1;
  const values = new Set(identities(paper));
  check(!papers.some(row => row !== previous && identities(row.paper).some(v => values.has(v))),
    'This publication is already in the catalogue.', 409);
  return { save: [[previous?.key || 'manual:' + paper.id, paper]], result: { id: paper.id } };
}

// Each D1 batch is transactional. Apply the whole selection only if the
// snapshot used for duplicate and revision checks is still current.
export async function changePapers(db, action, id, input) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const [counter, rows, categories] = await db.batch([db.prepare(version), db.prepare(selectPapers), db.prepare(selectCategories)]);
    const revision = counter.results[0].revision;
    const { save = [], remove, result } = paperChanges(rows.results, action, id, input, categoryMap(categories));
    if (!save.length && !remove) return result;
    const writes = [];
    if (remove) {
      writes.push(db.prepare('DELETE FROM imported_papers WHERE dblp_key = ? AND (' + version + ') = ?').bind(remove, revision));
    }
    // Pack multiple rows per statement to fit D1's per-request query limit.
    const sql = `INSERT INTO imported_papers (dblp_key, paper)
      SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]') FROM json_each(?)
      WHERE (${version}) = ? ON CONFLICT(dblp_key) DO UPDATE SET paper = excluded.paper`;
    let chunk = [], bytes = 0;
    for (const row of save) {
      const json = JSON.stringify(row);
      const size = new TextEncoder().encode(json).length;
      if (bytes + size > 900000 && chunk.length) {
        writes.push(db.prepare(sql).bind('[' + chunk.join(',') + ']', revision));
        chunk = [];
        bytes = 0;
      }
      chunk.push(json);
      bytes += size + 1;
    }
    if (chunk.length) writes.push(db.prepare(sql).bind('[' + chunk.join(',') + ']', revision));
    writes.push(db.prepare('UPDATE catalogue_version SET revision = revision + 1 WHERE id = 1 AND revision = ?').bind(revision));
    const committed = await db.batch(writes);
    if (committed.at(-1).meta.changes === 1) return result;
  }
  check(false, 'The catalogue is busy. Please try again.', 409);
}

export async function addCategory(db, input) {
  const label = field(input.label, 'category name', 100, true);
  const id = 'cat-' + crypto.randomUUID();
  const [insert] = await db.batch([
    db.prepare('INSERT INTO paper_categories (id, label) VALUES (?, ?) ON CONFLICT(label) DO NOTHING').bind(id, label),
    db.prepare('UPDATE catalogue_version SET revision = revision + 1 WHERE id = 1')
  ]);
  check(insert.meta.changes === 1, 'A category with this name already exists.', 409);
  return { id };
}

export async function removeCategory(db, id) {
  check(id !== 'other', 'Other publications is the fallback category.');
  const [removed] = await db.batch([
    db.prepare('DELETE FROM paper_categories WHERE id = ?').bind(id),
    db.prepare(reassignCategory).bind(id),
    db.prepare('UPDATE catalogue_version SET revision = revision + 1 WHERE id = 1')
  ]);
  check(removed.meta.changes === 1, 'Category not found.', 404);
  return { ok: true };
}
