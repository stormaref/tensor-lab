const recordTypes = { article: 'Journal article', inproceedings: 'Conference paper', proceedings: 'Proceedings', book: 'Book', incollection: 'Book chapter', phdthesis: 'PhD thesis', mastersthesis: 'Master’s thesis', www: 'Web publication', data: 'Dataset' };
export function parseBibliography(xml) {
  // DBLP exports can use named character entities from their external DTD.
  if (/<!ENTITY|<!DOCTYPE[^>]*\[/i.test(xml)) throw Error('Use an unmodified DBLP author XML export.');
  const entities = document.createElement('textarea');
  const normalized = xml.replace(/&([a-zA-Z][a-zA-Z0-9]+);/g, (entity, name) => {
    if (['amp', 'lt', 'gt', 'quot', 'apos'].includes(name)) return entity;
    entities.innerHTML = entity;
    return entities.value === entity ? entity : [...entities.value].map(c => '&#' + c.codePointAt(0) + ';').join('');
  });
  const doc = new DOMParser().parseFromString(normalized, 'application/xml');
  if (doc.querySelector('parsererror') || doc.documentElement.localName !== 'dblpperson') throw Error('Choose the XML export for a DBLP author profile.');
  const records = [];
  for (const r of doc.documentElement.children) {
    if (r.localName !== 'r') continue;
    const item = r.firstElementChild;
    if (!item || !Object.hasOwn(recordTypes, item.localName)) continue;
    const values = tag => Array.from(item.children).filter(n => n.localName === tag).map(n => n.textContent.replace(/\s+/g, ' ').trim());
    const authors = values('author');
    const record = {
      key: item.getAttribute('key'), title: values('title')[0] || '', year: Number(values('year')[0]),
      authors: (authors.length ? authors : values('editor')).join(', '), venue: values('journal')[0] || values('booktitle')[0] || values('publisher')[0] || values('school')[0] || '',
      doi: values('ee').find(url => /^https:\/\/doi\.org\//i.test(url)) || '', kind: recordTypes[item.localName]
    };
    if (!record.key || !record.title || !record.year) throw Error('A DBLP record is missing its key, title, or year. Nothing was imported.');
    records.push(record);
  }
  if (!records.length) throw Error('No publication records were found in this author export.');
  return { author: doc.documentElement.getAttribute('name') || 'DBLP author', records };
}
