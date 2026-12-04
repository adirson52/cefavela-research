/** Accent-insensitive text search; geographic identifiers remain exact strings. */
export function normalize(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');
}

const indexes = new WeakMap();
const list = value => Array.isArray(value) ? value : [];
function indexFor(catalog) {
  if (!indexes.has(catalog)) indexes.set(catalog, {
    municipalities: new Map(list(catalog.municipalities).map(item => [String(item.id), item])),
    fcus: new Map(list(catalog.fcus).map(item => [String(item.id), item]))
  });
  return indexes.get(catalog);
}

/** A broader publication is never assigned to a narrower place by inference. */
export function territorialMatches(study, selection = {}, catalog = {}) {
  const fcu = String(selection.fcu || selection.fcu_id || '');
  const municipality = String(selection.municipality || selection.municipality_id || '');
  const uf = String(selection.uf || '').toUpperCase();
  if (!fcu && !municipality && !uf) return true;
  const territories = list(study.territories);
  const fcuIds = new Set([...list(study.fcu_ids), ...territories.map(item => item.fcu_id).filter(Boolean)].map(String));
  if (fcu && !fcuIds.has(fcu)) return false;
  const index = indexFor(catalog);
  const municipalityIds = new Set([...list(study.municipality_ids), ...territories.map(item => item.municipality_id).filter(Boolean), ...[...fcuIds].map(id => index.fcus.get(id)?.municipality_id).filter(Boolean)].map(String));
  if (municipality && !municipalityIds.has(municipality)) return false;
  if (uf) {
    const ufs = new Set([...territories.map(item => item.uf), ...[...municipalityIds].map(id => index.municipalities.get(id)?.uf), ...[...fcuIds].map(id => index.fcus.get(id)?.uf)].filter(Boolean).map(item => String(item).toUpperCase()));
    if (!ufs.has(uf)) return false;
  }
  return true;
}

export function filterStudies(studies, filters = {}, catalog = {}) {
  const tokens = normalize(filters.q || filters.query).split(' ').filter(Boolean);
  return studies.filter(study => {
    if (filters.theme && study.theme !== filters.theme) return false;
    if (filters.year && String(study.year) !== String(filters.year)) return false;
    if ((filters.type || filters.publication_type) && study.publication_type !== (filters.type || filters.publication_type)) return false;
    if (filters.scope && study.scope !== filters.scope) return false;
    if (tokens.length) {
      const text = normalize([study.title, study.authors, ...list(study.authors_full), study.summary, study.theme, study.subtheme, ...list(study.keywords), ...list(study.communities), ...list(study.territories).map(item => item.name), study.doi].join(' '));
      if (!tokens.every(token => text.includes(token))) return false;
    }
    return territorialMatches(study, filters, catalog);
  });
}

/** Complete rows, including nested evidence; UTF-8 BOM supports spreadsheet apps. */
export function toCSV(studies) {
  const fields = [...new Set(studies.flatMap(study => Object.keys(study)))];
  function cell(value) {
    let text = value != null && typeof value === 'object' ? JSON.stringify(value) : String(value ?? '');
    if (/^[\s\u0000-\u001f]*[=+@-]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }
  return '\uFEFF' + [fields.map(cell).join(';'), ...studies.map(study => fields.map(field => cell(study[field])).join(';'))].join('\r\n');
}
