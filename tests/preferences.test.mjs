import test from 'node:test';
import assert from 'node:assert/strict';
import { detectLanguage, loadPreference, savePreference } from '../assets/preferences.js';
import { createStudyLocales } from '../assets/study-locales.js';
import { createHash } from 'node:crypto';
import { filterStudies } from '../assets/core.js';
import { createSearchIndex, remainingQuery, searchSuggestions } from '../assets/search.js';

test('idioma do navegador e preferências persistem ou funcionam com storage bloqueado', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    assert.equal(detectLanguage(['de-DE', 'es-MX', 'en-US']), 'es');
    assert.equal(detectLanguage(['en-GB', 'pt-BR']), 'en');
    assert.equal(detectLanguage(['ja-JP']), 'pt');
    const values = new Map();
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) } });
    savePreference('theme', 'dark');
    savePreference('language', 'es');
    savePreference('language', 'ja');
    assert.equal(loadPreference('theme'), 'dark');
    assert.equal(loadPreference('language'), 'es');
    values.set('cefavela-research:theme', 'invalid');
    assert.equal(loadPreference('theme'), null);
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('Blocked'); } });
    assert.equal(loadPreference('language'), null);
    assert.doesNotThrow(() => savePreference('theme', 'light'));
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});

test('busca temática combina saúde em português, inglês e espanhol com o topônimo original', () => {
  const catalog = { states: [], municipalities: [], fcus: [] };
  const health = { id: 'saude', title: 'Marco recente', theme: 'Saúde e bem-estar', communities: ['Paraisópolis'] };
  const housing = { id: 'moradia', title: 'Outra produção', theme: 'Urbanização e habitação', communities: ['Paraisópolis'] };
  const studies = [health, housing];
  const index = createSearchIndex(studies, catalog);
  for (const q of ['saúde em Paraisópolis', 'health in Paraisópolis', 'salud en Paraisópolis']) {
    assert.deepEqual(filterStudies(studies, { q }, catalog).map(study => study.id), [health.id]);
    const choice = searchSuggestions(index, q).find(item => item.kind === 'theme');
    assert.equal(choice.key, health.theme);
    assert.equal(remainingQuery(q, choice), 'paraisopolis');
  }
});

test('sínteses são sob demanda, descartam resposta atrasada e mantêm original sem tradução', async () => {
  const requests = [];
  const service = createStudyLocales((path, { signal }) => new Promise(resolve => requests.push({ path, signal, resolve })));
  const study = { id: 'one', summary: 'Síntese original' };
  const summary_sha256 = { one: createHash('sha256').update(study.summary).digest('hex') };
  const response = (language, summaries) => ({ ok: true, json: async () => ({ language, summaries, summary_sha256 }) });
  service.select('pt');
  assert.deepEqual(requests, []);
  let obsolete = false;
  service.select('en', () => { obsolete = true; });
  assert.equal(service.summary(study).loading, true);
  const complete = new Promise(resolve => service.select('es', () => {
    if (!service.summary(study).loading) resolve();
  }));
  assert.equal(requests[0].signal.aborted, true);
  assert.deepEqual(requests.map(item => item.path), ['data/locales/en/summaries.json', 'data/locales/es/summaries.json']);
  requests[1].resolve(response('es', { one: 'Síntesis traducida' }));
  await complete;
  requests[0].resolve(response('en', { one: 'Obsolete translation' }));
  await Promise.resolve();
  assert.equal(obsolete, false);
  assert.deepEqual(service.summary(study), { original: 'Síntese original', translation: 'Síntesis traducida', loading: false });
  const failed = new Promise(resolve => service.select('en', resolve));
  requests[2].resolve({ ok: false });
  await failed;
  assert.deepEqual(service.summary(study), { original: 'Síntese original', translation: '', loading: false });
  assert.equal(study.summary, 'Síntese original');
});
