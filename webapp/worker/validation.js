export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function check(condition, message, status = 400) {
  if (!condition) throw new ApiError(status, message);
}

export function field(value, label, max, required = false) {
  const text = typeof value === 'string' ? value.trim() : '';
  check((value == null || typeof value === 'string') && (!required || text) &&
    [...text].length <= max, 'Check the ' + label + ' field.');
  return text;
}

function validURL(value, schemes) {
  try {
    const url = new URL(value);
    return schemes.includes(url.protocol) && !url.username && !url.password &&
      (url.protocol === 'mailto:' ? !!url.pathname : !!url.hostname);
  } catch {
    return false;
  }
}

export function portrait(value, previous, id, revision) {
  const prefix = 'data:image/jpeg;base64,';
  if (typeof value === 'string' && value.startsWith(prefix)) {
    const encoded = value.slice(prefix.length);
    check(encoded.length <= 174764, 'The portrait is too large.', 413);
    let binary;
    try { binary = atob(encoded); } catch { throw new ApiError(400, 'Choose a valid portrait image.'); }
    check(binary.length <= 131072 && binary.startsWith('\xff\xd8\xff') && binary.endsWith('\xff\xd9'), 'Choose a valid portrait image.');
    return { photo: '/api/people/' + encodeURIComponent(id) + '/portrait?v=' + revision,
      bytes: Uint8Array.from(binary, c => c.charCodeAt(0)).buffer };
  }
  const photo = field(value, 'portrait URL', 1800);
  check(photo === previous || !photo || /^\/?assets\/[\w.-]+$/.test(photo) || validURL(photo, ['https:']), 'Upload a photo or enter a valid HTTPS portrait URL.');
  return { photo, bytes: null };
}

export function member(input, photo) {
  check(typeof input.current === 'boolean', 'Choose a member status.');
  check(Array.isArray(input.links) && input.links.length <= 20, 'Supply up to 20 profile links.');
  return {
    name: field(input.name, 'name', 150, true), role: field(input.role, 'role', 120, true),
    intro: field(input.intro, 'introduction', 600), bio: field(input.bio, 'biography', 5000),
    teaching: field(input.teaching, 'teaching experience', 5000),
    current: input.current, photo,
    links: input.links.map(link => {
      const label = field(link?.label, 'link label', 80, true);
      const url = field(link?.url, 'link URL', 1800, true);
      check(validURL(url, ['http:', 'https:', 'mailto:']), 'Enter a complete web or email link.');
      return { label, url };
    })
  };
}

function tags(input) {
  if (input == null) return [];
  check(Array.isArray(input) && input.length <= 100, 'Use up to 100 tags per field.');
  return [...new Set(input.map(t => field(t, 'tag', 200)).filter(Boolean))];
}

export const recordKey = /^[\w.-]+(?:\/[\w.()+:-]+)+$/;

export function paperYear(year) {
  check(Number.isInteger(year) && year >= 1000 && year <= 2999, 'Enter a publication year between 1000 and 2999.');
  return year;
}

export function manualPaper(input) {
  const url = field(input.url, 'publication URL', 1800);
  check(!url || validURL(url, ['http:', 'https:']), 'Enter a complete HTTP or HTTPS publication URL.');
  const doi = field(input.doi, 'DOI', 500).toLowerCase().replace(/^https:\/\/doi\.org\//, '');
  check(!doi || /^10\.\d{4,9}\/\S+$/.test(doi), 'Enter a valid DOI or its doi.org URL.');
  return {
    title: field(input.title, 'title', 4000, true), authors: field(input.authors, 'authors', 50000),
    venue: field(input.venue, 'venue', 2000), year: paperYear(input.year), url,
    ...(doi && { doi: 'https://doi.org/' + doi }), group: input.group,
    areas: tags(input.areas), methods: tags(input.methods), summary: field(input.summary, 'summary', 10000)
  };
}

export function importedPaper(record, group, areas) {
  const key = field(record?.key, 'record key', 300, true);
  check(recordKey.test(key), 'Invalid DBLP record key.');
  const doi = field(record.doi, 'DOI', 500).toLowerCase();
  return {
    key, id: 'dblp-' + key.replaceAll('/', '~').replaceAll(':', '%3A').replaceAll('+', '%2B'),
    title: field(record.title, 'title', 4000, true), year: paperYear(record.year),
    authors: field(record.authors, 'authors', 50000), venue: field(record.venue, 'venue', 2000),
    ...(doi && { doi }), url: 'https://dblp.org/rec/' + key,
    group, areas, methods: [field(record.kind, 'publication type', 80, true)], summary: ''
  };
}
