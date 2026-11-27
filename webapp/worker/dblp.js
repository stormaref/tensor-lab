import query from '../../api/internal/services/bibliography.rq';
import { readBody } from './body.js';
import { ApiError, check, field, recordKey } from './validation.js';

const kinds = new Map(Object.entries({ article: 'Journal article', inproceedings: 'Conference paper',
  proceedings: 'Proceedings', book: 'Book', incollection: 'Book chapter', phdthesis: 'PhD thesis', mastersthesis: 'Master’s thesis' }));
const sizeLimit = 8 << 20;
const upstreamError = 'DBLP could not return this profile. Retry or upload its XML export.';

function parseBindings(payload, pid) {
  const invalid = 'DBLP returned incomplete publication data. Retry or upload the author XML export.';
  const rows = payload?.results?.bindings;
  check(Array.isArray(rows) && !(payload.meta?.['result-size-total'] > rows.length), invalid, 502);
  check(rows.length, 'No publications were found for this DBLP profile.', 404);
  const records = [];
  let author = pid, previousOrdinal = '';
  for (const row of rows) {
    const uri = row.paper?.value || '';
    const prefix = 'https://dblp.org/rec/';
    const key = uri.slice(prefix.length);
    check(uri.startsWith(prefix) && recordKey.test(key), invalid, 502);
    let record = records.at(-1);
    if (record?.key !== key) {
      const year = Number(row.year?.value);
      check(Number.isInteger(year) && year >= 1000 && year <= 2999 && row.title?.value, invalid, 502);
      record = { key, title: row.title.value, year, kind: kinds.get(row.type?.value?.split('#')[1]?.toLowerCase()) || 'Publication',
        authors: '', doi: row.doi?.value || '', venue: row.venue?.value || '' };
      records.push(record);
      previousOrdinal = '';
    }
    const ordinal = row.ordinal?.value;
    if (ordinal && ordinal !== previousOrdinal) {
      record.authors += (record.authors ? ', ' : '') + (row.name?.value || '');
      previousOrdinal = ordinal;
    }
    author = row.profile?.value || author;
  }
  return { author, records };
}

export async function bibliography(source, send = fetch) {
  let pid = field(source, 'DBLP author profile', 400, true);
  if (pid.includes('://')) {
    const url = URL.parse(pid);
    check(url?.origin === 'https://dblp.org' && !url.username && !url.password && url.pathname.startsWith('/pid/'),
      'Use a dblp.org author profile URL or PID.');
    pid = url.pathname.slice(5).replace(/\.(?:html|xml)$/, '');
  }
  check(/^[\w-]+(?:\/[\w-]+)+$/.test(pid), 'Enter a DBLP author PID, such as 31/9367.');
  const get = (url, accept) => send(url, { headers: { Accept: accept }, redirect: 'manual', signal: AbortSignal.timeout(15000) });
  try {
    const xml = await get('https://dblp.org/pid/' + pid + '.xml', 'application/xml');
    if (xml.status === 202 || (xml.status === 200 && xml.headers.get('content-type')?.startsWith('text/html'))) {
      await xml.body?.cancel();
      const url = new URL('https://sparql.dblp.org/sparql');
      url.searchParams.set('query', query.replace('PERSON_PID', pid));
      const response = await get(url, 'application/sparql-results+json');
      check(response.status === 200, upstreamError, 502);
      return Response.json(parseBindings(JSON.parse(await readBody(response, sizeLimit)), pid));
    }
    check(xml.status === 200, upstreamError, 502);
    return new Response(await readBody(xml, sizeLimit), { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(502, upstreamError);
  }
}
