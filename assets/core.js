import { topicSearchTerms } from './i18n-catalog.js';

/** Accent-insensitive text search; geographic identifiers remain exact strings. */
export function normalize(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');
}

const indexes = new WeakMap();
const list = value => Array.isArray(value) ? value : [];
export const REVIEW_END_YEAR = new Date().getFullYear();
export const REVIEW_START_YEAR = REVIEW_END_YEAR - 9;
export const REVIEW_LABEL = `${REVIEW_START_YEAR}–${REVIEW_END_YEAR}`;
const queryStopwords = new Set(['a', 'as', 'o', 'os', 'e', 'em', 'no', 'na', 'nos', 'nas', 'de', 'do', 'da', 'dos', 'das', 'sobre', 'para', 'por', 'com', 'and', 'the', 'in', 'of', 'on', 'with', 'at', 'for', 'about', 'en', 'el', 'la', 'los', 'las', 'del', 'y', 'con']);
export function queryTokens(query) {
  const original = String(query ?? '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}./_-]+/gu, ' ').split(/\s+/).filter(Boolean);
  const all = original.map(normalize);
  const tokens = all.filter((token, i) => !queryStopwords.has(token) || original[i] === 'pará' || (token === 'para' && ['no', 'em', 'do', 'in', 'en', 'de'].includes(all[i - 1])));
  // A geographic name such as Pará must remain searchable even without accents.
  return tokens.length ? tokens : all;
}
function indexFor(catalog) {
  if (!indexes.has(catalog)) indexes.set(catalog, {
    states: new Map(list(catalog.states).map(item => [String(item.uf), item])),
    municipalities: new Map(list(catalog.municipalities).map(item => [String(item.id), item])),
    fcus: new Map(list(catalog.fcus).map(item => [String(item.id), item])),
    search: new WeakMap()
  });
  return indexes.get(catalog);
}

/** Only documented identifiers are used; a name never creates a geographic link. */
export function studyTerritories(study, catalog = {}) {
  const territories = list(study.territories), index = indexFor(catalog);
  const fcuIds = new Set([...list(study.fcu_ids), ...territories.map(item => item.fcu_id).filter(Boolean)].map(value => String(value)));
  const cityIds = new Set([...list(study.municipality_ids), ...territories.map(item => item.municipality_id).filter(Boolean), ...[...fcuIds].map(id => index.fcus.get(id)?.municipality_id).filter(Boolean)].map(value => String(value)));
  const ufs = new Set([...territories.map(item => item.uf), ...[...cityIds].map(id => index.municipalities.get(id)?.uf), ...[...fcuIds].map(id => index.fcus.get(id)?.uf)].filter(Boolean).map(value => String(value).toUpperCase()));
  return { fcuIds, cityIds, ufs };
}

export function studySearchText(study, catalog = {}) {
  const index = indexFor(catalog);
  if (!index.search.has(study)) {
    const { fcuIds, cityIds, ufs } = studyTerritories(study, catalog);
    index.search.set(study, normalize([
      study.title, ...list(study.alternative_titles), study.authors, ...list(study.authors_full), study.summary,
      ...[study.theme, ...list(study.themes)].filter(Boolean).map(topicSearchTerms), study.subtheme, ...list(study.keywords), ...list(study.communities),
      ...list(study.territories).map(item => item.name), study.doi,
      ...[...fcuIds].flatMap(id => [id, index.fcus.get(id)?.name]),
      ...[...cityIds].flatMap(id => [id, index.municipalities.get(id)?.name]),
      ...[...ufs].flatMap(uf => [uf, index.states.get(uf)?.name])
    ].filter(Boolean).join(' ')));
  }
  return index.search.get(study);
}

export function inReviewWindow(study, referenceYear = REVIEW_END_YEAR) {
  // The persisted flag describes its collection run; UI follows the current year.
  return Number(study.year) >= referenceYear - 9 && Number(study.year) <= referenceYear;
}

/** Cartographic targets use the finest documented level in each municipality. */
export function studyMapTargets(study, catalog = {}) {
  const index = indexFor(catalog), { fcuIds, cityIds } = studyTerritories(study, catalog);
  const targets = [], fcuCities = new Set();
  for (const id of fcuIds) {
    const item = index.fcus.get(id);
    if (!item) continue;
    const city = index.municipalities.get(String(item.municipality_id));
    fcuCities.add(String(item.municipality_id));
    targets.push({ ...item, id, level: 'fcu', path: city?.fcu_path });
  }
  for (const id of cityIds) {
    const item = index.municipalities.get(id);
    if (item && !fcuCities.has(id)) targets.push({ ...item, id, level: 'municipality', path: item.geometry_path || `data/municipalities/${item.uf}.geojson` });
  }
  for (const uf of new Set(list(study.territories).filter(item => item.level === 'state').map(item => item.uf).filter(Boolean))) {
    const item = index.states.get(uf);
    if (item && !targets.some(target => target.uf === uf)) targets.push({ ...item, id: uf, level: 'state', path: 'data/brazil-states.geojson' });
  }
  const linkedNames = new Set([...targets.filter(item => item.level === 'fcu').map(item => normalize(item.name)), ...list(study.territories).filter(item => item.fcu_id && index.fcus.has(String(item.fcu_id))).map(item => normalize(item.name))]);
  const nominalNames = [...new Set([...list(study.communities), ...list(study.territories).filter(item => item.level === 'fcu' && !item.fcu_id).map(item => item.name)].filter(Boolean))].filter(name => !linkedNames.has(normalize(name)));
  const mappingIncomplete = (fcuIds.size > 0 || cityIds.size > 0) && (typeof study.territorial_review?.mapping_complete === 'boolean' ? !study.territorial_review.mapping_complete : study.territory_mapping?.fcu_complete === false);
  return { targets, nominalNames, mappingIncomplete, unknownIds: [...fcuIds].filter(id => !index.fcus.has(id)), national: normalize(study.scope) === 'nacional' || list(study.territories).some(item => item.level === 'national') };
}

export function deduplicateStudies(studies) {
  const seen = new Set();
  return studies.filter(study => {
    const keys = [study.id && `id:${study.id}`, study.doi && `doi:${normalize(study.doi).replace(/^https?:\/\/(dx\.)?doi\.org\//, '')}`].filter(Boolean);
    if (keys.some(key => seen.has(key))) return false;
    keys.forEach(key => seen.add(key));
    return true;
  });
}

/** A broader publication is never assigned to a narrower place by inference. */
export function territorialMatches(study, selection = {}, catalog = {}) {
  const fcu = String(selection.fcu || selection.fcu_id || '');
  const municipality = String(selection.municipality || selection.municipality_id || '');
  const uf = String(selection.uf || '').toUpperCase();
  if (!fcu && !municipality && !uf) return true;
  const { fcuIds, cityIds: municipalityIds, ufs } = studyTerritories(study, catalog);
  if (fcu && !fcuIds.has(fcu)) return false;
  if (municipality && !municipalityIds.has(municipality)) return false;
  if (uf && !ufs.has(uf)) return false;
  return true;
}

export function filterStudies(studies, filters = {}, catalog = {}) {
  const tokens = queryTokens(filters.q || filters.query);
  return deduplicateStudies(studies).filter(study => {
    if (filters.theme && ![study.theme, ...list(study.themes)].includes(filters.theme)) return false;
    if (filters.year && String(study.year) !== String(filters.year)) return false;
    if ((filters.type || filters.publication_type) && study.publication_type !== (filters.type || filters.publication_type)) return false;
    if (filters.scope && study.scope !== filters.scope) return false;
    if (filters.approach && (study.research_approach || 'Não identificada') !== filters.approach) return false;
    if (filters.period === 'recent' && !inReviewWindow(study)) return false;
    if ((filters.cefavelaOnly || filters['cefavela-only']) && study.collection?.cefavela?.status !== 'confirmed') return false;
    if (tokens.length) {
      const text = studySearchText(study, catalog);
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
