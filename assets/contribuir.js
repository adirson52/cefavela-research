import { t } from './i18n.js';
import { initPagePreferences } from './i18n-pages.js';

initPagePreferences();
const $ = id => document.getElementById(id);
const repository = 'https://github.com/adirson52/cefavela-research';
const state = {reference: null, metadata: null, studies: [], ready: false, request: 0, controller: null};
const plain = value => String(value ?? '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
let statusKey = '';
function message(key, error = false) {
  statusKey = key;
  $('submit-status').textContent = key ? t(key) : '';
  $('submit-status').dataset.error = String(error);
}
function normalizeDoi(value) {
  let raw = value.trim();
  if (/^https?:\/\/(dx\.)?doi\.org\//i.test(raw)) raw = decodeURIComponent(new URL(raw).pathname.slice(1));
  const doi = raw.replace(/^doi:\s*/i, '').toLowerCase();
  if (!/^10\.\d{4,9}\/[^\s<>"\\?#]+$/.test(doi) || doi.length > 255) throw Error('DOI inválido.');
  return doi;
}
function reference(value) {
  try {
    const doi = normalizeDoi(value);
    return {doi, original_url: 'https://doi.org/' + doi};
  } catch { /* A publication URL can be indicated before its DOI is identified. */ }
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
        /[\s\\<>]/.test(value) || !url.hostname.includes('.') || /(^|\.)doi\.org$/i.test(url.hostname) ||
        /^(localhost|127\.|10\.|192\.168\.|169\.254\.)/i.test(url.hostname) || /\.(local|internal|localhost)$/i.test(url.hostname)) throw Error();
    return {doi: '', original_url: url.href};
  } catch { throw Error('invalidReference'); }
}
function isDuplicate() {
  return Boolean(state.reference?.doi) && state.studies.some(study => {
    try { return normalizeDoi(study.doi || '') === state.reference.doi; } catch { return false; }
  });
}
function invalidate() {
  state.request++;
  state.controller?.abort();
  state.reference = null;
  state.metadata = null;
  state.ready = false;
  $('preview').hidden = true;
  $('send-link').removeAttribute('href');
  $('prepare').disabled = false;
  message('');
}
function renderPreview() {
  if (!state.ready) return;
  const duplicate = isDuplicate();
  const record = {schema_version: 1, mode: duplicate ? 'correction' : 'suggestion',
    doi: state.reference.doi, original_url: state.reference.original_url,
    title: state.metadata?.title || '', year: state.metadata?.year || null,
    submitter_note: $('note').value.trim(), metadata_confirmed: false,
    brazil_favela_confirmed: false, territories: []};
  // Keep user text inside one JSON fence, including literal backticks in notes.
  const serialized = JSON.stringify(record, null, 2).replace(/`/g, () => String.fromCharCode(92) + 'u0060');
  const body = `<!-- cefavela-submission:v1 -->\nIndicação simples para conferência pela curadoria. Nenhuma classificação ou associação territorial foi aprovada.\n\n\`\`\`json\n${serialized}\n\`\`\`\n\nA curadoria deve completar a ficha de inclusão e conferir as fontes antes de aplicar curadoria-aprovada.\n`;
  const url = new URL(repository + '/issues/new');
  url.searchParams.set('template', 'blank.md');
  url.searchParams.set('title', `[${duplicate ? 'Correção' : 'Indicação'}] ${record.doi || new URL(record.original_url).hostname}`);
  url.searchParams.set('body', body);
  $('metadata-title').textContent = state.metadata?.title || t('referenceToReview');
  $('metadata-authors').textContent = state.metadata?.authors.join('; ') || '';
  $('metadata-authors').hidden = !state.metadata;
  $('metadata-year').textContent = state.metadata ? `${state.metadata.year} · DOI ${record.doi}` : '';
  $('metadata-year').hidden = !state.metadata;
  $('original-link').href = record.original_url;
  $('duplicate-notice').hidden = !duplicate;
  $('duplicate-notice').textContent = t('alreadyInCollection');
  $('preview-note').textContent = record.submitter_note;
  $('preview-note').hidden = !record.submitter_note;
  $('preview').hidden = false;
  $('send-link').hidden = url.href.length > 12000;
  if (url.href.length > 12000) {
    $('send-link').removeAttribute('href');
    message('longLink', true);
    return;
  }
  $('send-link').href = url.href;
}
$('reference').addEventListener('input', invalidate);
$('note').addEventListener('input', () => { if (state.ready) renderPreview(); });
$('submission-form').addEventListener('submit', async event => {
  event.preventDefault();
  invalidate();
  let parsed;
  try { parsed = reference($('reference').value); }
  catch (error) { message(error.message, true); return; }
  state.reference = parsed;
  const request = ++state.request;
  const controller = new AbortController();
  state.controller = controller;
  const timeout = setTimeout(() => controller.abort(), 12000);
  $('prepare').disabled = true;
  let unavailable = false;
  try {
    if (parsed.doi) {
      message('lookingUpReference');
      const response = await fetch('https://api.crossref.org/works/' + encodeURIComponent(parsed.doi), {
        signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer'
      });
      if (!response.ok) throw Error('Consulta indisponível');
      const data = await response.json();
      const meta = data.message;
      if (data.status !== 'ok' || normalizeDoi(meta?.DOI || '') !== parsed.doi) throw Error('DOI divergente');
      const title = plain(meta.title?.[0]).slice(0, 1500);
      const authors = (meta.author || []).map(a => plain(a.name || [a.given, a.family].filter(Boolean).join(' '))).filter(Boolean);
      const year = ['published-print', 'published', 'issued', 'published-online', 'posted', 'approved']
        .map(key => meta[key]?.['date-parts']?.[0]?.[0]).find(Number.isInteger);
      if (!title || !authors.length || !year) throw Error('Metadados incompletos');
      if (request !== state.request) return;
      state.metadata = {title, authors, year};
    }
  } catch { unavailable = true; }
  finally { clearTimeout(timeout); }
  if (request !== state.request) return;
  state.ready = true;
  $('prepare').disabled = false;
  message(unavailable ? 'lookupUnavailable' : 'continueToGithub');
  renderPreview();
});
document.addEventListener('research:language', () => {
  message(statusKey, $('submit-status').dataset.error === 'true');
  renderPreview();
});
// Duplicate detection is helpful, but a catalog outage must not prevent a suggestion.
fetch('studies.json', {credentials: 'omit', signal: AbortSignal.timeout(15000)})
  .then(response => { if (!response.ok) throw Error(); return response.json(); })
  .then(studies => { if (Array.isArray(studies)) state.studies = studies; renderPreview(); })
  .catch(() => {});
