import { normalize, queryTokens, studySearchText } from './core.js';

/** Deterministic local suggestions. An ambiguous name stays a list of choices. */
export function createSearchIndex(studies, catalog) {
  const cities = new Map(catalog.municipalities.map(item => [String(item.id), item]));
  const places = [
    ...catalog.states.map(item => ({ ...item, kind: 'place', level: 'state', key: item.uf, label: item.name, context: `Estado · ${item.uf}` })),
    ...catalog.municipalities.map(item => ({ ...item, kind: 'place', level: 'municipality', key: String(item.id), label: item.name, context: `Município · ${item.uf}` })),
    ...catalog.fcus.map(item => ({ ...item, kind: 'place', level: 'fcu', key: String(item.id), label: item.name, context: `FCU · ${cities.get(String(item.municipality_id))?.name || item.municipality_id} · ${item.uf}` }))
  ].map(item => ({ ...item, nameText: normalize(item.name), searchText: normalize(`${item.name} ${item.context} ${item.id}`) }));
  const themes = [...new Set(studies.flatMap(study => [study.theme, ...(study.themes || [])]).filter(Boolean))].map(name => ({ kind: 'theme', key: name, label: name, context: 'Tema', nameText: normalize(name), searchText: normalize(name) }));
  const publications = studies.map(study => ({ kind: 'study', key: study.id, label: study.title, context: `Publicação · ${study.year || 'sem data'}`, nameText: normalize(study.title), searchText: studySearchText(study, catalog), study }));
  return { places, themes, publications };
}

export function remainingQuery(query, suggestion) {
  const excluded = new Set(queryTokens(`${suggestion.label} ${suggestion.context} ${suggestion.key}`));
  return queryTokens(query).filter(token => !excluded.has(token)).join(' ');
}

export function searchSuggestions(index, query, { placesOnly = false, limit = 12 } = {}) {
  const text = normalize(query), tokens = queryTokens(query);
  if (text.length < 2 || !tokens.length) return [];
  const matched = item => tokens.every(token => item.searchText.includes(token));
  const embeddedName = item => item.nameText.length >= 3 && (` ${text} `).includes(` ${item.nameText} `);
  const rank = item => item.nameText === text ? 0 : embeddedName(item) ? 1 : item.nameText.startsWith(text) ? 2 : 3;
  const order = (a, b) => rank(a) - rank(b) || ({ state: 0, municipality: 1, fcu: 2 }[a.level] ?? 3) - ({ state: 0, municipality: 1, fcu: 2 }[b.level] ?? 3) || a.label.localeCompare(b.label, 'pt-BR') || a.context.localeCompare(b.context, 'pt-BR');
  const places = index.places.filter(item => matched(item) || embeddedName(item)).sort(order);
  if (placesOnly) return places.slice(0, limit);
  const themes = index.themes.filter(item => matched(item) || embeddedName(item)).sort(order).slice(0, 2);
  const publications = index.publications.filter(matched).sort(order).slice(0, 3);
  // A long publication list cannot hide the homonymous territorial choices.
  return [...places.slice(0, Math.max(6, limit - themes.length - publications.length)), ...themes, ...publications].slice(0, limit);
}
