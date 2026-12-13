import { normalize, filterStudies, territorialMatches, studyTerritories, studyMapTargets, inReviewWindow, REVIEW_LABEL, deduplicateStudies, toCSV } from './core.js?v=20261213';
import { createSearchIndex, searchSuggestions, remainingQuery, suggestionText } from './search.js?v=20261213';
import { initMobileNavigation } from './mobile.js?v=20261213';
import { initLanguage, language, locale, number, t } from './i18n.js';
import { categoryLabel } from './i18n-catalog.js';
import { initAppearance, initPreferencesMenu } from './preferences.js';
import { createStudyLocales } from './study-locales.js';

const $ = id => document.getElementById(id);
const category = value => categoryLabel(value, language());
const studyLocales = createStudyLocales();
const asList = value => Array.isArray(value) ? value : [];
const PAGE_SIZE = 12;
const scientificNames = ['q', 'theme', 'year', 'type', 'scope', 'approach', 'period', 'cefavelaOnly'];
const filterNames = [...scientificNames, 'uf', 'municipality', 'fcu'];
const defaultFilters = () => ({ ...Object.fromEntries(filterNames.map(key => [key, ''])), period: 'all', cefavelaOnly: false });
const control = key => $(key === 'cefavelaOnly' ? 'cefavela-only' : key);
const state = {
  status: 'loading', studies: [], catalog: { states: [], municipalities: [], fcus: [] },
  filters: defaultFilters(), rows: [], page: 1, selectedStudy: null, studyFocus: null,
  counts: { uf: new Map(), municipality: new Map(), fcu: new Map() },
  geometry: { status: 'loading', level: 'state', path: '', featureCount: 0 },
  map: null, layer: null, tiles: null, geometrySequence: 0, controller: null
};
const geometryCache = new Map();
let municipalities = new Map(), fcus = new Map(), states = new Map(), searchIndex = null;
let studiesById = new Map();
let activeStudyTrigger = null;
let mobileNavigation;
let originalSummary = false;
let zoomControls;
let mapAttribution;
let mapMessage = null;
let mapMessageIsError = false;

// The same state powers the interface, exports and cartographic integrations.
window.CefavelaResearch = Object.freeze({
  getState: () => ({
    status: state.status, filters: { ...state.filters }, selected: { uf: state.filters.uf, municipality: state.filters.municipality, fcu: state.filters.fcu },
    resultIds: state.rows.map(row => row.id), filteredCount: state.rows.length, totalCount: state.studies.length,
    geometry: { ...state.geometry }, page: state.page,
    selectedStudy: state.selectedStudy ? { id: state.selectedStudy.id, fcuIds: [...getStudyTerritories(state.selectedStudy).fcuIds], municipalityIds: [...getStudyTerritories(state.selectedStudy).cityIds], ufs: [...getStudyTerritories(state.selectedStudy).ufs], focus: state.studyFocus ? { ...state.studyFocus } : null } : null
  }),
  get map() { return state.map; }
});

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function button(text, onClick, className = 'text-button') {
  const node = element('button', text, className);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}
function safeURL(value) {
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : null; }
  catch { return null; }
}
function externalLink(text, value, className) {
  const href = safeURL(value);
  if (!href) return null;
  const link = element('a', text, className);
  link.href = href; link.target = '_blank'; link.rel = 'noopener noreferrer';
  return link;
}
function isValidated(study) {
  return ['conferido na fonte', 'validado', 'validada', 'validated', 'verified', 'verificado', 'conferido'].includes(normalize(study.bibliographic_status));
}
function authorText(study) {
  return asList(study.authors_full).length ? study.authors_full.join('; ') : study.authors || t('unknownAuthor');
}
async function fetchJSON(path, signal) {
  const response = await fetch(path, { signal });
  if (!response.ok) throw new Error(t('fetchError', { path, status: response.status }));
  return response.json();
}
function fillSelect(id, items, placeholder, selected = '') {
  const select = $(id), fragment = document.createDocumentFragment();
  fragment.append(new Option(placeholder, ''));
  for (const [value, label] of items) fragment.append(new Option(label, String(value)));
  select.replaceChildren(fragment); select.value = selected;
}
function uniqueValues(field) {
  return [...new Set(state.studies.flatMap(study => field === 'theme' ? [study.theme, ...asList(study.themes)] : [study[field]]).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), 'pt-BR'));
}
function buildIndexes() {
  studiesById = new Map(state.studies.map(study => [String(study.id), study]));
  municipalities = new Map(state.catalog.municipalities.map(item => [String(item.id), item]));
  fcus = new Map(state.catalog.fcus.map(item => [String(item.id), item]));
  states = new Map(state.catalog.states.map(item => [item.uf, item]));
  searchIndex = createSearchIndex(state.studies, state.catalog);
}
function getStudyTerritories(study) {
  return studyTerritories(study, state.catalog);
}
function countTerritories(rows) {
  const counts = { uf: new Map(), municipality: new Map(), fcu: new Map() };
  const add = (map, ids) => { for (const id of ids) map.set(id, (map.get(id) || 0) + 1); };
  for (const row of rows) {
    const { fcuIds, cityIds, ufs } = getStudyTerritories(row);
    add(counts.uf, ufs); add(counts.municipality, cityIds); add(counts.fcu, fcuIds);
  }
  return counts;
}
function updateTerritoryControls() {
  const selected = state.filters;
  fillSelect('uf', state.catalog.states.map(item => [item.uf, `${item.name} · ${number(state.counts.uf.get(item.uf) || 0)}`]), t('allBrazil'), selected.uf);
  const cities = state.catalog.municipalities.filter(item => item.uf === selected.uf);
  fillSelect('municipality', cities.map(item => [item.id, `${item.name} · ${number(state.counts.municipality.get(String(item.id)) || 0)}`]), selected.uf ? t('allMunicipalities') : t('selectState'), selected.municipality);
  $('municipality').disabled = !selected.uf;
  const communities = state.catalog.fcus.filter(item => String(item.municipality_id) === selected.municipality);
  fillSelect('fcu', communities.map(item => [item.id, `${item.name} · ${number(state.counts.fcu.get(String(item.id)) || 0)}`]), selected.municipality ? (communities.length ? t('allFcus') : t('noFcus')) : t('selectMunicipality'), selected.fcu);
  $('fcu').disabled = !selected.municipality || !communities.length;
}
function locationName() {
  return fcus.get(state.filters.fcu)?.name || municipalities.get(state.filters.municipality)?.name || states.get(state.filters.uf)?.name || 'Brasil';
}
function updateContext() {
  const f = state.filters;
  $('result-context').textContent = [f.uf ? [locationName(), f.uf].join(' · ') : t('allBrazil'), f.period === 'recent' ? REVIEW_LABEL : t('includesHistorical')].join(' · ');
  if (state.selectedStudy) { updateStudyMapContext(); return; }
  renderMapLegend(false);
  $('map-title').textContent = locationName();
  const trail = $('breadcrumbs'); trail.replaceChildren();
  const entries = [{ name: 'Brasil', selection: {} }];
  if (f.uf) entries.push({ name: f.uf, selection: { uf: f.uf } });
  if (f.municipality) entries.push({ name: municipalities.get(f.municipality)?.name || f.municipality, selection: { uf: f.uf, municipality: f.municipality } });
  if (f.fcu) entries.push({ name: fcus.get(f.fcu)?.name || f.fcu, selection: { uf: f.uf, municipality: f.municipality, fcu: f.fcu } });
  entries.forEach((entry, index) => {
    if (index) trail.append(element('span', '/', 'separator'));
    if (index === entries.length - 1) { const label = element('span', entry.name); label.setAttribute('aria-current', 'location'); trail.append(label); }
    else trail.append(button(entry.name, () => selectTerritory(entry.selection)));
  });
  const hasFCUs = state.catalog.fcus.some(item => String(item.municipality_id) === f.municipality);
  $('map-instruction').textContent = f.fcu ? t('selectedFcuPrompt') : f.municipality ? (hasFCUs ? t('mapFcuPrompt') : t('mapNoFcus')) : f.uf ? t('mapMunicipalityPrompt') : t('mapStatePrompt');
  const cartographicNote = fcus.get(f.fcu)?.cartographic_note;
  $('cartographic-note').textContent = cartographicNote ? t('cartographyNote', { note: cartographicNote }) : '';
  $('cartographic-note').hidden = !cartographicNote;
}
function renderMapLegend(studyMode) {
  const legend = document.querySelector('.map-legend'); legend.replaceChildren();
  const fcuView = Boolean(state.filters.municipality && state.geometry.level === 'fcu' && state.geometry.featureCount > 1);
  const entries = studyMode ? [['legend-swatch no-data', t('mapReferenceBorders')], ['legend-outline', t('mapStudyTerritory')]] : [[`legend-swatch ${fcuView ? 'fcu-no-data' : 'no-data'}`, t('noneInRange')], [`legend-swatch ${fcuView ? 'fcu-with-data' : 'with-data'}`, t('hasStudies')], ['legend-outline', t('selection')]];
  for (const [className, text] of entries) { const item = element('div'); item.append(element('span', null, className), document.createTextNode(text)); legend.append(item); }
}
function renderChips() {
  const box = $('active-filters'); box.replaceChildren();
  const initial = defaultFilters();
  box.closest('.filter-panel').dataset.hasFilters = String(filterNames.some(key => state.filters[key] !== initial[key]));
  const labels = { q: t('search'), theme: t('topic'), year: t('year'), type: t('typeShort'), scope: t('scope'), approach: t('approach'), period: t('period'), cefavelaOnly: t('collectionShort') };
  for (const key of scientificNames) if (state.filters[key]) {
    const value = key === 'period' ? (state.filters[key] === 'recent' ? REVIEW_LABEL : t('allCollection')) : key === 'cefavelaOnly' ? t('pilotShort') : ['theme', 'type', 'scope', 'approach'].includes(key) ? category(state.filters[key]) : state.filters[key];
    const chip = button(`${labels[key]}: ${value} ×`, () => {
      state.filters[key] = key === 'period' ? (state.filters.period === 'recent' ? 'all' : 'recent') : key === 'cefavelaOnly' ? false : '';
      if (key === 'period' && state.filters.period === 'recent' && state.filters.year && !inReviewWindow({ year: state.filters.year })) {
        state.filters.year = ''; syncControl('year');
      }
      syncControl(key); state.page = 1; hideSuggestions(); render();
      if (key === 'theme') $('q').focus({ preventScroll: true });
    }, 'filter-chip');
    chip.dataset.filter = key;
    if (key === 'period' && state.filters.period === 'all') chip.dataset.default = 'true';
    chip.setAttribute('aria-label', key === 'period' ? t('changePeriod', { value }) : t('removeFilter', { label: labels[key], value })); box.append(chip);
  }
  for (const key of ['uf', 'municipality', 'fcu']) if (state.filters[key]) {
    const value = key === 'uf' ? state.filters.uf : (key === 'municipality' ? municipalities : fcus).get(state.filters[key])?.name || state.filters[key];
    const chip = button(`${key === 'fcu' ? 'FCU' : key === 'municipality' ? t('municipality') : 'UF'}: ${value} ×`, () => selectTerritory(key === 'uf' ? {} : key === 'municipality' ? { uf: state.filters.uf } : { uf: state.filters.uf, municipality: state.filters.municipality }), 'filter-chip');
    chip.setAttribute('aria-label', t('removeTerritory', { value })); box.append(chip);
  }
}
function syncControl(key) { if (key === 'cefavelaOnly') control(key).checked = state.filters[key]; else control(key).value = state.filters[key]; }
function updateOverview() {
  const rows = state.filters.period === 'recent' ? state.studies.filter(study => inReviewWindow(study)) : state.studies;
  const totals = countTerritories(rows), historical = state.studies.filter(study => !inReviewWindow(study)).length;
  $('total-studies').textContent = number(rows.length); $('total-municipalities').textContent = number(totals.municipality.size); $('total-fcus').textContent = number(totals.fcu.size);
  const historicalLabel = `${number(historical)} ${t(historical === 1 ? 'study' : 'studies')}`;
  $('coverage-period').textContent = state.filters.period === 'recent'
    ? [t('recentCoverage', { years: REVIEW_LABEL }), historical ? t('historicalCount', { count: historicalLabel }) : ''].filter(Boolean).join(' · ')
    : t('fullCoverage', { count: historicalLabel, years: REVIEW_LABEL });
}
function studyLocation(study) {
  const cityNames = [...getStudyTerritories(study).cityIds].map(id => municipalities.get(id)?.name).filter(Boolean);
  const names = [...new Set([...asList(study.communities), ...cityNames])];
  return [category(study.scope || 'Abrangência indeterminada'), ...names.slice(0, 2), names.length > 2 ? t('moreTerritories', { count: number(names.length - 2) }) : ''].filter(Boolean).join(' · ');
}
function themeTag(theme) {
  const tag = button(category(theme), () => {
    const wasStudyOpen = Boolean(state.selectedStudy);
    if (wasStudyOpen) closeStudy(false);
    state.filters.theme = theme; syncControl('theme'); state.page = 1;
    hideSuggestions(); render();
    if (wasStudyOpen) loadGeometry();
    const chip = document.querySelector('#active-filters [data-filter="theme"]');
    chip?.focus({ preventScroll: true });
    chip?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, 'theme-tag theme-filter');
  tag.setAttribute('aria-label', t('filterTopic', { topic: category(theme) }));
  tag.setAttribute('aria-pressed', String(state.filters.theme === theme));
  return tag;
}
function studyCard(study) {
  const card = element('article', null, 'study-card'); card.dataset.studyId = study.id;
  const meta = element('div', null, 'study-meta');
  meta.append(study.theme ? themeTag(study.theme) : element('span', t('unclassifiedTopic'), 'theme-tag'), element('span', study.year || t('undated'), 'year'), element('span', '·'), element('span', category(study.publication_type) || t('publication')));
  const h3 = element('h3', null, 'study-title');
  const title = button(study.title, event => openStudy(study, event.currentTarget), ''); title.dataset.studyId = study.id; h3.append(title);
  card.append(meta, h3, element('p', authorText(study), 'study-authors'));
  if (study.summary) {
    card.append(element('p', null, 'study-summary'), element('p', null, 'summary-caption'));
    updateCardSummary(card, study);
  }
  const place = element('p', studyLocation(study), 'study-place');
  card.append(place);
  const actions = element('div', null, 'study-actions');
  const details = button(t('details'), event => openStudy(study, event.currentTarget)); details.dataset.studyId = study.id; actions.append(details);
  const link = externalLink(study.access_label === 'Ver no ResearchGate' ? t('researchGate') : study.access_label || t('mainOriginal'), study.access_url || study.original_url || study.url || (study.doi ? `https://doi.org/${study.doi}` : null)); if (link) actions.append(link);
  card.append(actions); return card;
}
function renderResults() {
  const sorted = [...state.rows];
  const sort = $('sort').value;
  sorted.sort((a, b) => sort === 'title' ? a.title.localeCompare(b.title, 'pt-BR') : ((Number(a.year) || 0) - (Number(b.year) || 0)) * (sort === 'oldest' ? 1 : -1) || a.title.localeCompare(b.title, 'pt-BR'));
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE)); state.page = Math.min(state.page, pages);
  $('result-count').textContent = number(sorted.length); $('result-word').textContent = t(sorted.length === 1 ? 'study' : 'studies');
  $('results').dataset.count = String(sorted.length); $('results').setAttribute('aria-busy', 'false');
  const fragment = document.createDocumentFragment();
  if (!sorted.length) {
    const empty = element('div', null, 'empty-state');
    empty.append(element('h3', t('emptyTitle')), element('p', t('emptyText')));
    if (scientificNames.some(key => key !== 'period' && state.filters[key])) empty.append(button(t('clearScientific'), clearScientific, 'button'));
    else if (state.filters.uf) empty.append(button(t('viewBrazil'), () => selectTerritory({}), 'button'));
    if (state.filters.period === 'recent') empty.append(button(t('includeHistorical'), () => { state.filters.period = 'all'; syncControl('period'); render(); }, 'text-button'));
    fragment.append(empty);
  } else for (const study of sorted.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE)) fragment.append(studyCard(study));
  $('results').replaceChildren(fragment);
  $('pagination').hidden = pages <= 1; $('page-label').textContent = t('pageOf', { page: number(state.page), pages: number(pages) });
  $('previous-page').disabled = state.page <= 1; $('next-page').disabled = state.page >= pages;
  $('export-csv').disabled = $('export-json').disabled = !sorted.length;
  $('announcement').textContent = t(sorted.length === 1 ? 'resultAnnouncementOne' : 'resultAnnouncementMany', { count: number(sorted.length), place: locationName() });
}
function render() {
  const scienceFilters = Object.fromEntries(scientificNames.map(key => [key, state.filters[key]]));
  const scienceRows = filterStudies(state.studies, scienceFilters, state.catalog);
  state.counts = countTerritories(scienceRows);
  state.rows = scienceRows.filter(study => territorialMatches(study, state.filters, state.catalog));
  updateTerritoryControls(); updateOverview(); updateContext(); renderChips(); renderResults();
  if (state.layer) state.layer.eachLayer(layer => {
    if (layer.setStyle) layer.setStyle(featureStyle(layer.feature));
    layer.setTooltipContent(tooltipContent(layer.feature));
  });
}
function clearScientific() {
  for (const name of scientificNames) { state.filters[name] = defaultFilters()[name]; syncControl(name); }
  hideSuggestions();
  state.page = 1; render();
}
function selectTerritory(selection) {
  if (state.selectedStudy) closeStudy(false);
  let { uf = '', municipality = '', fcu = '' } = selection;
  if (fcu) { const found = fcus.get(String(fcu)); if (found) { municipality = String(found.municipality_id); uf = found.uf; } }
  if (municipality) { const found = municipalities.get(String(municipality)); if (found) uf = found.uf; }
  const changed = uf !== state.filters.uf || String(municipality) !== state.filters.municipality || String(fcu) !== state.filters.fcu;
  state.filters.uf = uf; state.filters.municipality = String(municipality); state.filters.fcu = String(fcu);
  if (changed && uf) {
    const territory_level = fcu ? 'fcu' : municipality ? 'municipality' : 'state';
    const territory_id = String(fcu || municipality || uf);
    document.dispatchEvent(new CustomEvent('research:territory', { detail: { territory_level, territory_id } }));
  }
  state.page = 1; $('territory-search').value = ''; hideSuggestions();
  render(); loadGeometry();
}
function hideSuggestions() {
  for (const [input, box] of [['q', 'search-suggestions'], ['territory-search', 'territory-search-results']]) { $(box).hidden = true; $(input).setAttribute('aria-expanded', 'false'); }
}
function searchPlaces(inputId = 'territory-search') {
  const input = $(inputId), query = input.value, box = $(inputId === 'q' ? 'search-suggestions' : 'territory-search-results');
  if (normalize(query).length < 2) { hideSuggestions(); return; }
  const matches = searchSuggestions(searchIndex, query, { placesOnly: inputId !== 'q' });
  box.replaceChildren(); box.hidden = false;
  input.setAttribute('aria-expanded', 'true');
  if (!matches.length) { box.append(element('p', inputId === 'q' ? t('noSearchSuggestions') : t('noPlaces'))); return; }
  box.append(element('p', inputId === 'q' ? t('selectSearchSuggestion') : t('selectPlaceSuggestion')));
  for (const match of matches) {
    const item = button('', () => {
      if (match.kind === 'study') { hideSuggestions(); openStudy(match.study, input); return; }
      if (inputId === 'q') { state.filters.q = remainingQuery(query, match); syncControl('q'); }
      if (match.kind === 'theme') { state.filters.theme = match.key; syncControl('theme'); state.page = 1; hideSuggestions(); render(); input.focus(); return; }
      selectTerritory(match.level === 'state' ? { uf: match.uf } : match.level === 'municipality' ? { municipality: match.key } : { fcu: match.key });
      input.focus();
    }, '');
    const text = suggestionText(match);
    item.append(element('strong', text.label), element('small', text.context)); item.dataset.suggestionKind = match.kind;
    if (match.level) { item.dataset.placeLevel = match.level; item.dataset.placeId = match.key; }
    if (match.kind === 'study') item.dataset.studyId = match.key;
    box.append(item);
  }
}

function featureLevel(feature) { return feature._level || state.geometry.level; }
function featureKey(feature) {
  const props = feature.properties;
  return featureLevel(feature) === 'state' ? props.uf : String(props.id);
}
function featureCount(feature) {
  const level = featureLevel(feature);
  return state.counts[level === 'state' ? 'uf' : level].get(featureKey(feature)) || 0;
}
function featureStyle(feature) {
  const level = featureLevel(feature), key = featureKey(feature), count = featureCount(feature);
  if (state.selectedStudy) {
    const focus = state.studyFocus?.level === level && state.studyFocus.id === key;
    return { color: feature._studyLinked ? 'var(--rust)' : 'var(--map-border)', weight: feature._studyLinked ? (focus ? 4 : 2.5) : .8, opacity: 1, fillColor: level === 'fcu' ? 'var(--map-fcu)' : 'var(--map-area)', fillOpacity: feature._studyLinked ? .65 : .13 };
  }
  const selected = level === 'state' ? key === state.filters.uf : key === state.filters[level];
  if (level === 'fcu') {
    return { color: selected ? 'var(--rust)' : count ? 'var(--map-fcu-border)' : 'var(--map-fcu-empty-border)', weight: selected ? 2.5 : 1.1, opacity: 1,
      fillColor: count ? 'var(--map-fcu)' : 'var(--map-fcu-empty)', fillOpacity: count ? .85 : .58 };
  }
  if (level === 'municipality' && state.filters.municipality && state.geometry.level === 'fcu') {
    return { color: 'var(--map-city-border)', weight: 1, opacity: .9, fillColor: 'var(--map-city)', fillOpacity: .18 };
  }
  return { color: selected ? 'var(--rust)' : 'var(--map-border)', weight: selected ? 2.5 : .9, opacity: 1,
    fillColor: count ? 'var(--map-area)' : 'var(--map-empty)', fillOpacity: selected ? .2 : .78 };
}
function tooltipContent(feature) {
  const box = element('div', null, 'territory-tooltip');
  if (state.selectedStudy) {
    box.append(element('strong', feature.properties.name), element('span', feature._studyLinked ? t('documentedTerritory') : t('referenceTerritory')));
    return box;
  }
  box.append(element('strong', feature.properties.name), element('span', t('territoryCount', { count: `${number(featureCount(feature))} ${t(featureCount(feature) === 1 ? 'study' : 'studies')}` })));
  if (featureLevel(feature) === 'fcu' && fcus.get(featureKey(feature))?.municipality_geometry_conflict) box.append(element('span', t('borderConflict')));
  return box;
}
function onEachFeature(feature, layer) {
  layer.bindTooltip(tooltipContent(feature), { sticky: true, direction: 'top' });
  const activate = () => {
    const level = featureLevel(feature), key = featureKey(feature);
    if (state.selectedStudy) { if (feature._studyLinked) focusStudyTerritory(level, key); return; }
    selectTerritory(level === 'state' ? { uf: key } : level === 'municipality' ? { municipality: key } : { fcu: key });
  };
  layer.on('click', activate);
  layer.on('mouseover', () => { layer.setStyle({ weight: 2, color: 'var(--focus)' }); });
  layer.on('mouseout', () => layer.setStyle(featureStyle(feature)));
  layer.on('add', () => {
    const path = layer.getElement?.();
    if (path) {
      const interactive = !state.selectedStudy || feature._studyLinked;
      path.setAttribute('tabindex', interactive ? '0' : '-1'); path.setAttribute('role', interactive ? 'button' : 'img');
      updateFeatureLabel(layer);
      path.dataset.territoryId = featureKey(feature); path.dataset.territoryLevel = featureLevel(feature);
      if (feature._studyLinked) path.dataset.studyTerritory = 'true';
      path.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activate(); } });
    }
  });
}
function updateFeatureLabel(layer) {
  const feature = layer.feature;
  const label = state.selectedStudy ? (feature._studyLinked ? 'territoryThisStudy' : 'referenceBorder') : 'selectTerritory';
  layer.getElement?.()?.setAttribute('aria-label', `${feature.properties.name}. ${t(label)}`);
}
function translateMapControls() {
  if (!state.map) return;
  for (const [className, key] of [['leaflet-control-zoom-in', 'zoomIn'], ['leaflet-control-zoom-out', 'zoomOut']]) {
    const control = zoomControls.getContainer().querySelector('.' + className);
    control.setAttribute('aria-label', t(key));
    control.title = t(key);
  }
  const attribution = `${t('mapBorders')}: <a href="https://www.ibge.gov.br/geociencias/" target="_blank" rel="noopener noreferrer">IBGE</a>`;
  if (mapAttribution !== attribution) {
    if (mapAttribution) state.map.attributionControl.removeAttribution(mapAttribution);
    state.map.attributionControl.addAttribution(attribution);
    mapAttribution = attribution;
  }
}
function initMap() {
  if (!window.L) throw new Error(t('mapLibraryError'));
  if (state.map) return;
  state.map = L.map('map', { zoomControl: false, minZoom: 3, maxZoom: 19, zoomSnap: .25, preferCanvas: false, scrollWheelZoom: false, attributionControl: true });
  zoomControls = L.control.zoom({ position: 'bottomright' }).addTo(state.map);
  state.map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener noreferrer">Leaflet</a>');
  translateMapControls();
  state.map.fitBounds([[-34.0, -74.0], [5.5, -34.5]], { padding: [15, 15], animate: false });
  mobileNavigation.lock();
  new ResizeObserver(([entry]) => {
    if (!entry.contentRect.width || !entry.contentRect.height) return;
    state.map.invalidateSize({ pan: false });
    if (state.geometry.status === 'ready') fitSelection();
  }).observe($('map'));
}
function fitSelection() {
  if (!state.map) return;
  if (state.selectedStudy) {
    const plan = studyMapTargets(state.selectedStudy, state.catalog);
    const targets = state.studyFocus ? plan.targets.filter(item => item.level === state.studyFocus.level && String(item.id) === state.studyFocus.id) : plan.targets;
    if (plan.national && !state.studyFocus || !targets.length) { state.map.fitBounds([[-34.0, -74.0], [5.5, -34.5]], { padding: [20, 20], animate: false }); return; }
    const bounds = L.latLngBounds([]);
    for (const item of targets) if (item.bbox?.length === 4) { const [w, s, e, n] = item.bbox; bounds.extend([[s, w], [n, e]]); }
    if (!bounds.isValid() && state.layer?.getBounds().isValid()) bounds.extend(state.layer.getBounds());
    if (bounds.isValid()) state.map.fitBounds(bounds, { padding: [35, 35], maxZoom: targets.every(item => item.level === 'fcu') ? 17 : 13, animate: false });
    return;
  }
  if (state.filters.municipality && !state.filters.fcu && state.geometry.status === 'ready') {
    const bounds = L.latLngBounds([]);
    state.layer?.eachLayer(layer => {
      if (featureLevel(layer.feature) === 'fcu' && layer.getBounds?.().isValid()) bounds.extend(layer.getBounds());
    });
    if (bounds.isValid()) {
      state.map.fitBounds(bounds, { padding: [30, 35], maxZoom: 15, animate: false });
      return;
    }
  }
  const item = fcus.get(state.filters.fcu) || municipalities.get(state.filters.municipality) || states.get(state.filters.uf);
  if (item?.bbox?.length === 4) {
    const [west, south, east, north] = item.bbox;
    state.map.fitBounds([[south, west], [north, east]], { padding: [30, 35], maxZoom: state.filters.fcu ? 17 : state.filters.municipality ? 13 : 8, animate: false });
  } else if (state.layer?.getBounds().isValid()) state.map.fitBounds(state.layer.getBounds(), { padding: [25, 25], maxZoom: state.filters.fcu ? 17 : 13, animate: false });
}
function setMapStatus(key, error = false) {
  mapMessage = key; mapMessageIsError = error;
  const message = key ? t(key) : '';
  const box = $('map-status'); box.replaceChildren(); box.hidden = !message; box.classList.toggle('error', error);
  if (message) { if (!error) box.append(element('span', null, 'spinner')); box.append(document.createTextNode(message)); }
  $('retry-map').hidden = !error;
}
async function getGeometry(path, signal) {
  if (geometryCache.has(path)) return geometryCache.get(path);
  const json = await fetchJSON(path, signal);
  if (json.type !== 'FeatureCollection' || !Array.isArray(json.features)) throw new Error(t('badGeometry'));
  geometryCache.set(path, json); return json;
}
async function loadGeometry() {
  const sequence = ++state.geometrySequence;
  state.controller?.abort(); state.controller = new AbortController();
  const { signal } = state.controller;
  const study = state.selectedStudy;
  state.geometry = { status: 'loading', level: study ? 'study' : state.filters.municipality ? 'fcu' : state.filters.uf ? 'municipality' : 'state', path: '', paths: [], featureCount: 0, partial: false, errors: [] };
  $('map').dataset.state = 'loading'; setMapStatus('loadingBorders');
  try {
    initMap();
    if (state.layer) { state.map.removeLayer(state.layer); state.layer = null; }
    const selected = { ...state.filters }; let features = [], paths = [];
    if (study) {
      const plan = studyMapTargets(study, state.catalog);
      paths = ['data/brazil-states.geojson', ...new Set(plan.targets.map(item => item.path).filter(Boolean))];
      paths = [...new Set(paths)];
      const datasets = await loadGeometryBatch(paths, signal);
      if (sequence !== state.geometrySequence || signal.aborted) return;
      for (const { path, data, error } of datasets) {
        if (error) { state.geometry.errors.push({ path, message: error.message }); continue; }
        const wanted = plan.targets.filter(item => item.path === path);
        for (const feature of data.features) {
          const target = wanted.find(item => (item.level === 'state' ? feature.properties.uf : String(feature.properties.id)) === String(item.id));
          if (target) features.push({ ...feature, _level: target.level, _studyLinked: true });
          else if (path === 'data/brazil-states.geojson') features.push({ ...feature, _level: 'state', _studyLinked: false });
        }
      }
      if (sequence !== state.geometrySequence || signal.aborted) return;
      const mapped = features.filter(feature => feature._studyLinked).length;
      state.geometry.targetCount = plan.targets.length; state.geometry.mappedCount = mapped;
      state.geometry.nominalNames = plan.nominalNames;
      state.geometry.partial = Boolean(plan.mappingIncomplete || plan.nominalNames.length || plan.unknownIds.length || mapped < plan.targets.length || state.geometry.errors.length);
    } else if (!selected.uf) {
      paths = ['data/brazil-states.geojson'];
      const data = await getGeometry(paths[0], signal);
      features = data.features.map(feature => ({ ...feature, _level: 'state' }));
    } else {
      const city = municipalities.get(selected.municipality);
      const stateCity = city || state.catalog.municipalities.find(item => item.uf === selected.uf);
      const cityPath = stateCity?.geometry_path || `data/municipalities/${selected.uf}.geojson`;
      paths.push(cityPath);
      const data = await getGeometry(cityPath, signal);
      features = data.features.filter(feature => !selected.municipality || String(feature.properties.id) === selected.municipality).map(feature => ({ ...feature, _level: 'municipality' }));
      if (sequence !== state.geometrySequence) return;
      if (city?.fcu_path) {
        paths.push(city.fcu_path);
        const fcuData = await getGeometry(city.fcu_path, signal);
        features.push(...fcuData.features.map(feature => ({ ...feature, _level: 'fcu' })));
      }
    }
    if (sequence !== state.geometrySequence || signal.aborted) return;
    state.geometry.path = paths.join(' + ');
    state.geometry.paths = paths;
    if (!features.length) throw new Error(t('emptyGeometry'));
    if (!study && selected.municipality) state.geometry.level = features.some(feature => featureLevel(feature) === 'fcu') ? 'fcu' : 'municipality';
    state.layer = L.geoJSON({ type: 'FeatureCollection', features }, { style: featureStyle, onEachFeature }).addTo(state.map);
    state.geometry.status = 'ready'; state.geometry.featureCount = features.length;
    $('map').dataset.state = 'ready'; $('map').dataset.level = state.geometry.level; $('map').dataset.featureCount = String(features.length);
    fitSelection(); setMapStatus('');
    if (study) {
      updateStudyMapContext();
      if (state.geometry.errors.length) setMapStatus('partialBorders', true);
    } else renderMapLegend(false);
  } catch (error) {
    if (sequence !== state.geometrySequence || error.name === 'AbortError') return;
    state.geometry.status = 'error'; state.geometry.error = error.message;
    $('map').dataset.state = 'error';
    setMapStatus('mapFailed', true);
  }
}
async function loadGeometryBatch(paths, signal) {
  let cursor = 0;
  const results = new Array(paths.length);
  await Promise.all(Array.from({ length: Math.min(4, paths.length) }, async () => {
    while (cursor < paths.length && !signal.aborted) {
      const index = cursor++, path = paths[index];
      try { results[index] = { path, data: await getGeometry(path, signal) }; }
      catch (error) { if (error.name === 'AbortError') throw error; results[index] = { path, error }; }
    }
  }));
  return results.filter(Boolean);
}

function focusStudyTerritory(level, id) {
  if (!state.selectedStudy) return;
  state.studyFocus = { level, id: String(id) };
  if (state.layer) state.layer.eachLayer(layer => layer.setStyle?.(featureStyle(layer.feature)));
  updateStudyMapContext(); fitSelection();
  mobileNavigation?.showMap();
}
function updateStudyMapContext() {
  if (!state.selectedStudy) return;
  renderMapLegend(true);
  const plan = studyMapTargets(state.selectedStudy, state.catalog), focus = plan.targets.find(item => item.level === state.studyFocus?.level && String(item.id) === state.studyFocus.id);
  $('map-title').textContent = focus ? focus.name : plan.national ? t('nationalMapTitle') : t('studyMapTitle');
  $('breadcrumbs').replaceChildren(button(t('backToSelection'), () => closeStudy()), element('span', '/', 'separator'), element('span', t('publicationSelected')));
  $('map-instruction').textContent = plan.national ? t('nationalMapInstruction') : plan.targets.length ? t(plan.targets.length === 1 ? 'mappedTerritory' : 'mappedTerritories', { count: number(plan.targets.length) }) : t('noConfirmedTerritory');
  const partial = state.geometry.partial || plan.mappingIncomplete || plan.nominalNames.length || plan.unknownIds.length;
  const nominalNote = plan.nominalNames.length > 4 ? t('namesNotMapped', { count: number(plan.nominalNames.length) }) : plan.nominalNames.length ? t('namesNotMappedList', { names: plan.nominalNames.join('; ') }) : '';
  const note = partial ? [t('partialCoverage'), nominalNote, state.geometry.errors?.length ? t('limitsRetry') : '', t('studyHasSources')].filter(Boolean).join(' ') : '';
  $('cartographic-note').textContent = note; $('cartographic-note').hidden = !note;
  $('study-map-note') && ($('study-map-note').textContent = note || (plan.national ? t('nationalMapNote') : plan.targets.length ? t('studyMapNote') : t('noUnsupportedLinks')));
  for (const node of document.querySelectorAll('[data-study-focus]')) node.setAttribute('aria-pressed', String(node.dataset.studyFocus === `${state.studyFocus?.level}:${state.studyFocus?.id}`));
}
function toggleTiles() {
  if (!state.map) return;
  if ($('show-tiles').checked) {
    state.tiles ||= L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>', crossOrigin: true });
    state.tiles.on('tileerror', () => {
      $('announcement').textContent = t('streetMapError');
    });
    state.tiles.addTo(state.map);
  } else if (state.tiles) state.map.removeLayer(state.tiles);
}

function metadataItem(label, value) {
  const item = element('div'); item.append(element('dt', label), element('dd', value || t('unspecified'))); return item;
}
function addSource(box, label, value) {
  const link = externalLink(label, value); if (!link) return;
  link.append(element('small', new URL(link.href).hostname)); box.append(link);
}
function openStudy(study, trigger) {
  mobileNavigation.lock();
  state.selectedStudy = study; state.studyFocus = null;
  originalSummary = false;
  activeStudyTrigger = trigger;
  hideSuggestions();
  renderStudy();
  $('result-view').hidden = true;
  $('study-dialog').hidden = false;
  $('study-dialog').scrollTop = 0;
  document.body.dataset.studyOpen = 'true';
  mobileNavigation.refresh();
  loadGeometry();
  if (mobileNavigation.isMobile) mobileNavigation.showResults();
  else $('study-title').focus({ preventScroll: true });
}
function renderStudy() {
  const study = state.selectedStudy;
  const body = element('div', null, 'dialog-body');
  const meta = element('div', null, 'study-meta');
  for (const theme of new Set([study.theme, ...asList(study.themes)].filter(Boolean))) meta.append(themeTag(theme));
  meta.append(element('span', study.year), element('span', '·'), element('span', category(study.publication_type)));
  if (!inReviewWindow(study)) meta.append(element('span', t('historical'), 'historical-tag'));
  const title = element('h2', study.title); title.id = 'study-title'; title.tabIndex = -1;
  body.append(meta, title, element('p', authorText(study), 'full-authors'));
  const original = externalLink(study.access_label === 'Ver no ResearchGate' ? t('researchGate') : study.access_label || t('mainOriginal'), study.access_url || study.original_url || study.url || (study.doi ? `https://doi.org/${study.doi}` : null), 'button primary');
  if (original) body.append(original);
  if (study.publication_access?.note) body.append(element('p', study.publication_access.note, 'review-note'));
  const mapActions = element('section', null, 'study-map-actions');
  const all = button(t('allStudyTerritories'), () => { state.studyFocus = null; updateStudyMapContext(); if (state.layer) state.layer.eachLayer(layer => layer.setStyle?.(featureStyle(layer.feature))); fitSelection(); mobileNavigation?.showMap(); }, 'button');
  all.id = 'view-study-territories'; mapActions.append(all);
  const note = element('p'); note.id = 'study-map-note'; mapActions.append(note);
  const mapPlan = studyMapTargets(study, state.catalog);
  if (mapPlan.nominalNames.length > 4) {
    const names = element('details'); names.id = 'study-unmapped';
    names.append(element('summary', t('unmappedNames', { count: number(mapPlan.nominalNames.length) })), element('p', mapPlan.nominalNames.join('; ')));
    mapActions.append(names);
  }
  const territoryList = element('div', null, 'study-territory-list');
  for (const target of mapPlan.targets) {
    const context = target.level === 'fcu' ? `FCU · ${municipalities.get(String(target.municipality_id))?.name || ''} · ${target.uf}` : `${t(target.level)} · ${target.uf}`;
    const place = button('', () => focusStudyTerritory(target.level, target.id), 'study-territory-button');
    place.dataset.studyFocus = `${target.level}:${target.id}`; place.setAttribute('aria-pressed', 'false');
    place.append(element('strong', target.name), element('small', context)); territoryList.append(place);
  }
  mapActions.append(territoryList); body.append(mapActions);
  if (study.summary) {
    const summary = element('section');
    summary.id = 'study-summary';
    body.append(summary);
  }
  const metadata = element('dl', null, 'metadata-grid');
  metadata.append(metadataItem(t('scope'), category(study.scope)), metadataItem(t('approach'), category(study.research_approach || 'Não identificada')), metadataItem(t('researchDesign'), asList(study.research_design).join(' · ') || t('unknownDesign')), metadataItem(t('bibliographicValidation'), category(study.bibliographic_status)), metadataItem(t('territorialLink'), category(study.territory_status)), metadataItem(t('atlasInclusion'), category(study.atlas_status) || t('bibliographicVerified')), metadataItem(t('formalReview'), category(study.review_status) || t('reviewNotAssessed')));
  if (study.doi) metadata.append(metadataItem('DOI', study.doi));
  if (study.validation?.checked_at) metadata.append(metadataItem(t('sourceChecked'), study.validation.checked_at));
  body.append(metadata);
  body.append(element('p', t('reviewNote'), 'review-note'));
  if (study.method_evidence && (study.method_evidence.excerpt || study.method_evidence.source_url)) {
    const evidence = element('section', null, 'territory-evidence'); evidence.append(element('h3', t('methodsSource')));
    if (study.method_evidence.excerpt) evidence.append(element('blockquote', study.method_evidence.excerpt));
    if (study.method_evidence.reading_level) evidence.append(element('small', t('readingLevel', { level: category(study.method_evidence.reading_level) })));
    const source = externalLink(t('viewMethodsSource'), study.method_evidence.source_url); if (source) evidence.append(source);
    body.append(evidence);
  }
  const collection = study.collection?.cefavela;
  if (collection?.status === 'confirmed') {
    const evidence = element('section', null, 'collection-evidence'); evidence.append(element('h3', t('pilotFull')), element('p', collection.note || t('confirmedLink')));
    const source = externalLink(t('cefavelaSource'), collection.evidence_url); if (source) evidence.append(source);
    body.append(evidence);
  }
  body.append(element('h3', t('territoriesAndEvidence')));
  if (study.territorial_review?.note) body.append(element('p', study.territorial_review.note, 'review-note'));
  const territories = asList(study.territories);
  if (!territories.length) {
    body.append(element('p', t('noTerritoriesNote')));
  } else for (const item of territories) {
    const evidence = element('section', null, 'territory-evidence');
    const levelLabels = { national: 'Nacional', regional: 'Regional', state: 'Estadual', metropolitan: 'Metropolitana', municipality: 'Municipal', fcu: 'FCU', undetermined: 'Abrangência indeterminada' };
    evidence.append(element('strong', item.name || category(levelLabels[item.level]) || t('undeterminedTerritory')));
    evidence.append(element('small', [category(levelLabels[item.level]), item.uf, item.municipality_id ? t('ibgeMunicipality', { id: item.municipality_id }) : '', item.fcu_id ? `FCU ${item.fcu_id}` : ''].filter(Boolean).join(' · ')));
    if (item.evidence_excerpt) evidence.append(element('blockquote', item.evidence_excerpt));
    if (item.evidence_kind) evidence.append(element('small', t('evidence', { kind: category(item.evidence_kind) })));
    if (item.note) evidence.append(element('p', item.note));
    const source = externalLink(t('viewTerritorialEvidence'), item.evidence_url); if (source) evidence.append(source);
    body.append(evidence);
  }
  if (asList(study.communities).length) body.append(element('p', t('namedCommunities', { names: study.communities.join('; ') })));
  body.append(element('h3', t('publicationSources')));
  const sources = element('div', null, 'source-links');
  addSource(sources, study.publication_access?.status === 'publisher_maintenance' ? t('sourceMaintenance') : t('mainOriginal'), study.original_url || study.url || (study.doi ? `https://doi.org/${study.doi}` : null));
  for (const link of asList(study.alternative_links)) addSource(sources, link.label === 'Acesso alternativo · ResearchGate' ? `${t('alternativeAccess')} · ResearchGate` : link.label || t('alternativeAccess'), link.url);
  if (study.doi) addSource(sources, t('resolveDoi'), `https://doi.org/${study.doi}`);
  addSource(sources, t('validationSource'), study.validation?.source_url || study.source_url);
  addSource(sources, t('sourceMetadata'), study.validation?.metadata_api_url);
  if (study.evidence_url) addSource(sources, t('territorialEvidence'), study.evidence_url);
  addSource(sources, t('territorialReview'), study.territorial_review?.source_url);
  for (const source of asList(study.territorial_review?.supporting_sources)) {
    addSource(sources, source.purpose || t('supplementaryEvidence'), source.url);
  }
  body.append(sources);
  if (study.bibliographic_source) body.append(element('p', t('bibliographyOrigin', { source: study.bibliographic_source })));
  if (study.validation?.method) body.append(element('p', t('verification', { method: study.validation.method })));
  if (asList(study.related_versions).length) body.append(element('p', t('relatedVersions', { versions: study.related_versions.join('; ') })));
  $('study-content').replaceChildren(body);
  updateDetailSummary();
  updateStudyMapContext();
}
function updateCardSummary(card, study) {
  const { original, translation, loading } = studyLocales.summary(study);
  const text = card.querySelector('.study-summary');
  if (!text) return;
  text.textContent = translation || original;
  text.lang = translation ? locale() : 'pt-BR';
  const caption = card.querySelector('.summary-caption');
  caption.textContent = t(translation ? 'autoSummary' : loading ? 'loadingSummary' : 'originalSummary');
  caption.hidden = language() === 'pt';
}
function updateDetailSummary() {
  const section = $('study-summary');
  if (!section || !state.selectedStudy) return;
  const { original, translation, loading } = studyLocales.summary(state.selectedStudy);
  const text = element('div', translation && !originalSummary ? translation : original, 'detail-summary');
  text.id = 'study-summary-text';
  text.lang = translation && !originalSummary ? locale() : 'pt-BR';
  let focusTarget;
  const restoreFocus = section.contains(document.activeElement);
  section.replaceChildren(element('h3', t('summary')));
  if (language() !== 'pt') {
    const key = translation ? (originalSummary ? 'originalSummary' : 'autoSummary') : loading ? 'loadingSummary' : 'unavailableSummary';
    const controls = element('div', null, 'summary-disclosure');
    controls.append(element('p', t(key), 'summary-caption'));
    if (translation) {
      focusTarget = button(t(originalSummary ? 'showTranslation' : 'showOriginal'), () => {
        originalSummary = !originalSummary;
        updateDetailSummary();
      });
      focusTarget.setAttribute('aria-controls', text.id);
      controls.append(focusTarget);
    }
    section.append(controls);
  }
  section.append(text);
  if (restoreFocus) focusTarget?.focus();
}
function loadSummaries() {
  studyLocales.select(language(), updatedId => {
    for (const card of $('results').querySelectorAll('.study-card')) {
      if (updatedId !== undefined && String(updatedId) !== card.dataset.studyId) continue;
      const study = studiesById.get(card.dataset.studyId);
      if (study) updateCardSummary(card, study);
    }
    if (updatedId === undefined || updatedId === state.selectedStudy?.id) updateDetailSummary();
  });
}
function closeStudy(reload = true) {
  if (!state.selectedStudy) return;
  state.selectedStudy = null; state.studyFocus = null;
  $('study-dialog').hidden = true; $('result-view').hidden = false; delete document.body.dataset.studyOpen;
  mobileNavigation.refresh();
  updateContext();
  if (reload) {
    loadGeometry();
    if (mobileNavigation.isMobile) mobileNavigation.showResults();
    const triggerId = activeStudyTrigger?.dataset.studyId;
    const fallback = triggerId && [...$('results').querySelectorAll('.study-title button')].find(item => item.dataset.studyId === triggerId);
    const target = activeStudyTrigger?.isConnected ? activeStudyTrigger : fallback || $('q');
    target?.focus({ preventScroll: true });
    if (mobileNavigation?.isMobile) target?.scrollIntoView({ block: 'start', behavior: 'auto' });
  }
  activeStudyTrigger = null;
}
function download(type) {
  if (!state.rows.length) return;
  const content = type === 'csv' ? toCSV(state.rows) : JSON.stringify(state.rows, null, 2);
  const blob = new Blob([content], { type: type === 'csv' ? 'text/csv;charset=utf-8' : 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob), link = element('a'); link.href = url;
  link.download = `cefavela-research-${new Date().toISOString().slice(0, 10)}.${type}`;
  document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  document.querySelector('.export-menu').open = false;
  $('announcement').textContent = t('exportReady', { count: number(state.rows.length), format: type.toUpperCase() });
}

function wireEvents() {
  $('filters').addEventListener('submit', event => { event.preventDefault(); hideSuggestions(); });
  for (const key of scientificNames) control(key).addEventListener(key === 'q' ? 'input' : 'change', () => {
    state.filters[key] = key === 'cefavelaOnly' ? control(key).checked : control(key).value;
    if (key === 'year' && state.filters.year && !inReviewWindow({ year: state.filters.year })) { state.filters.period = 'all'; syncControl('period'); }
    if (key === 'period' && state.filters.period === 'recent' && state.filters.year && !inReviewWindow({ year: state.filters.year })) { state.filters.year = ''; syncControl('year'); }
    state.page = 1; render();
    if (key === 'q') searchPlaces('q');
  });
  $('uf').addEventListener('change', () => selectTerritory({ uf: $('uf').value }));
  $('municipality').addEventListener('change', () => selectTerritory({ uf: state.filters.uf, municipality: $('municipality').value }));
  $('fcu').addEventListener('change', () => selectTerritory({ uf: state.filters.uf, municipality: state.filters.municipality, fcu: $('fcu').value }));
  $('clear-all').addEventListener('click', () => { for (const key of scientificNames) { state.filters[key] = defaultFilters()[key]; syncControl(key); } selectTerritory({}); });
  $('reset-map').addEventListener('click', () => selectTerritory({}));
  $('fit-map').addEventListener('click', fitSelection); $('retry-map').addEventListener('click', loadGeometry);
  $('show-tiles').addEventListener('change', toggleTiles);
  $('sort').addEventListener('change', () => { state.page = 1; renderResults(); });
  $('territory-search').addEventListener('input', () => searchPlaces());
  for (const inputId of ['q', 'territory-search']) {
    const input = $(inputId), box = $(inputId === 'q' ? 'search-suggestions' : 'territory-search-results');
    input.addEventListener('keydown', event => {
      if (event.key === 'Escape') { hideSuggestions(); event.stopPropagation(); }
      if (event.key === 'ArrowDown') { event.preventDefault(); if (box.hidden) searchPlaces(inputId); box.querySelector('button')?.focus(); }
    });
    box.addEventListener('keydown', event => {
      const options = [...box.querySelectorAll('button')], index = options.indexOf(document.activeElement);
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); const next = index + (event.key === 'ArrowDown' ? 1 : -1); (options[next] || input).focus(); }
      if (event.key === 'Escape') { hideSuggestions(); input.focus(); event.stopPropagation(); }
    });
    input.closest('.search-field').addEventListener('focusout', event => { if (!event.currentTarget.contains(event.relatedTarget)) { box.hidden = true; input.setAttribute('aria-expanded', 'false'); } });
  }
  document.addEventListener('click', event => { if (!event.target.closest('.search-field')) hideSuggestions(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && state.selectedStudy && !$('methodology-dialog').open) closeStudy(); });
  $('previous-page').addEventListener('click', () => { state.page--; renderResults(); $('results').scrollTop = 0; });
  $('next-page').addEventListener('click', () => { state.page++; renderResults(); $('results').scrollTop = 0; });
  $('export-csv').addEventListener('click', () => download('csv')); $('export-json').addEventListener('click', () => download('json'));
  for (const opener of document.querySelectorAll('[data-open-methodology]')) opener.addEventListener('click', () => $('methodology-dialog').showModal());
  document.querySelector('[data-close-study]').addEventListener('click', () => closeStudy());
  for (const closer of document.querySelectorAll('[data-close-dialog]')) closer.addEventListener('click', () => closer.closest('dialog').close());
  for (const dialog of document.querySelectorAll('dialog')) dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
}
async function init() {
  state.status = 'loading'; document.body.dataset.state = 'loading';
  renderAppStatus();
  $('results').setAttribute('aria-busy', 'true');
  try {
    const [studies, catalog] = await Promise.all([fetchJSON('studies.json'), fetchJSON('data/territories.json')]);
    if (!Array.isArray(studies) || !Array.isArray(catalog.states) || !Array.isArray(catalog.municipalities) || !Array.isArray(catalog.fcus)) throw new Error(t('badCatalog'));
    state.studies = deduplicateStudies(studies.filter(isValidated)); state.catalog = catalog;
    state.catalog.states.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    state.catalog.municipalities.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    state.catalog.fcus.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    buildIndexes();
    populateFilters();
    for (const id of [...scientificNames, 'uf', 'territory-search', 'clear-all', 'reset-map', 'sort']) control(id).disabled = false;
    render(); await loadGeometry();
    state.status = 'ready'; document.body.dataset.state = 'ready'; $('app-status').hidden = true;
  } catch (error) {
    state.status = 'error'; document.body.dataset.state = 'error';
    renderAppStatus();
    setMapStatus('mapAwaitingCatalog', true);
  }
}

function populateFilters() {
  $('period').querySelector('option[value="all"]').textContent = t('allCollection');
  $('period').querySelector('option[value="recent"]').textContent = t('onlyYears', { years: REVIEW_LABEL });
  const specs = [['theme', 'theme', 'allTopics'], ['year', 'year', 'allYears'], ['type', 'publication_type', 'allTypes'], ['scope', 'scope', 'allScopes'], ['approach', 'research_approach', 'allApproaches']];
  for (const [id, field, label] of specs) {
    const values = id === 'approach' ? [...new Set(state.studies.map(study => study[field] || 'Não identificada'))] : uniqueValues(field);
    if (id === 'year') values.sort((a, b) => b - a);
    else values.sort((a, b) => category(a).localeCompare(category(b), locale()));
    fillSelect(id, values.map(value => [value, id === 'year' ? value : category(value)]), t(label), state.filters[id]);
  }
}
function renderAppStatus() {
  const box = $('app-status');
  box.hidden = state.status === 'ready';
  box.classList.toggle('error', state.status === 'error');
  if (state.status === 'loading') box.replaceChildren(element('span', null, 'spinner'), document.createTextNode(t('loadingCatalog')));
  if (state.status === 'error') {
    box.replaceChildren(element('span', t('catalogFailed')), button(t('retry'), init, 'button'));
    const empty = element('div', null, 'empty-state');
    empty.append(element('h3', t('catalogUnavailable')), element('p', t('catalogUnavailableText')));
    $('results').replaceChildren(empty);
    $('results').setAttribute('aria-busy', 'false');
  }
}
function updateLanguage() {
  originalSummary = false;
  loadSummaries();
  renderAppStatus();
  setMapStatus(mapMessage, mapMessageIsError);
  translateMapControls();
  if (!searchIndex) return;
  populateFilters();
  render();
  state.layer?.eachLayer(updateFeatureLabel);
  if (state.selectedStudy) renderStudy();
  if (!$('search-suggestions').hidden) searchPlaces('q');
  else if (!$('territory-search-results').hidden) searchPlaces();
}

initLanguage();
initAppearance();
initPreferencesMenu();
mobileNavigation = initMobileNavigation(() => state.map);
document.addEventListener('research:language', updateLanguage);
loadSummaries();
wireEvents();
init();
