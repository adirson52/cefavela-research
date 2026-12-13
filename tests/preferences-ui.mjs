import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const { chromium } = await import(process.env.CEFAVELA_PLAYWRIGHT ? pathToFileURL(process.env.CEFAVELA_PLAYWRIGHT).href : 'playwright');
const base = (process.env.CEFAVELA_BASE_URL || 'http://127.0.0.1:8798/').replace(/\/?$/, '/');
const output = path.resolve(process.env.CEFAVELA_QA_OUTPUT || 'test-results/preferences');
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true, ...(process.platform === 'win32' ? { channel: 'msedge' } : {}) });
const report = { base, checkedAt: new Date().toISOString(), checks: [], pageErrors: [], ok: false };
const mark = message => { report.checks.push(message); console.log('PASS ' + message); };
const ready = page => page.waitForFunction(() => document.body.dataset.state === 'ready' && window.CefavelaResearch.getState().geometry.status === 'ready');
const openMenu = async page => { if (!(await page.locator('#preferences-menu').evaluate(menu => menu.open))) await page.locator('#preferences-menu > summary').click(); };
const preference = async (page, key, value) => { await openMenu(page); await page.locator(`#${key}-preference`).selectOption(value); };
const root = page => page.locator('html').evaluate(el => ({ language: el.lang, theme: el.dataset.theme, mode: el.dataset.themePreference }));
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
const screen = (page, name) => page.screenshot({ path: path.join(output, name + '.png') });
async function prepare(options) {
  const page = await browser.newPage(options);
  page.on('pageerror', error => report.pageErrors.push(error.message));
  return page;
}

try {
  const page = await prepare({ locale: 'en-GB', viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  const requested = [];
  page.on('request', request => {
    const match = request.url().match(/\/data\/locales\/(en|es)\/summaries\.json$/);
    if (match) requested.push(match[1]);
  });
  await page.addInitScript(() => {
    window.__preferences = [];
    for (const kind of ['language', 'theme']) document.addEventListener('research:' + kind, event => window.__preferences.push(event.detail));
  });
  await page.goto(base); await ready(page);
  assert.deepEqual(await root(page), { language: 'en', theme: 'dark', mode: 'auto' });
  assert.deepEqual(requested, ['en']);
  assert.equal(await page.locator('#page-title').innerText(), 'Research meets territory.');
  const catalogue = await (await page.request.get(base + 'studies.json')).json();
  assert.equal(await page.locator('#result-count').innerText(), catalogue.length.toLocaleString('en-GB'));
  assert.equal(await page.locator('.leaflet-control-zoom-in').getAttribute('aria-label'), 'Zoom in');
  assert.ok(await page.locator('#usage-consent').count());
  assert.ok(await noOverflow(page));
  const dark = await page.locator('.results-panel').evaluate(node => getComputedStyle(node).backgroundColor);
  const mapDark = await page.locator('#map path').first().evaluate(node => getComputedStyle(node).fill);
  const card = page.locator('.study-card').first();
  const studyId = await card.getAttribute('data-study-id');
  const source = catalogue.find(study => study.id === studyId);
  const enSidecar = await (await page.request.get(base + 'data/locales/en/summaries.json')).json();
  await card.getByRole('button', { name: source.title, exact: true }).click(); await ready(page);
  await page.waitForFunction(value => document.getElementById('study-summary-text')?.textContent === value, enSidecar.summaries[studyId]);
  assert.equal(await page.locator('#study-title').innerText(), source.title);
  assert.equal(await page.locator('.full-authors').innerText(), source.authors_full.join('; '));
  assert.match(await page.locator('#study-summary .summary-caption').innerText(), /Machine translation/);
  await screen(page, 'desktop-en-dark-study');
  await page.getByRole('button', { name: 'View original summary' }).click();
  assert.equal(await page.locator('#study-summary-text').innerText(), source.summary);
  assert.equal(await page.locator('#study-summary-text').getAttribute('lang'), 'pt-BR');
  await preference(page, 'language', 'es');
  const esSidecar = await (await page.request.get(base + 'data/locales/es/summaries.json')).json();
  await page.waitForFunction(value => document.getElementById('study-summary-text')?.textContent === value, esSidecar.summaries[studyId]);
  assert.equal(await page.locator('#study-title').innerText(), source.title);
  assert.equal(await page.locator('#page-title').innerText(), 'La investigación se encuentra con el territorio.');
  assert.equal(await page.locator('.leaflet-control-zoom-out').getAttribute('aria-label'), 'Alejar mapa');
  await preference(page, 'theme', 'light');
  assert.notEqual(await page.locator('.results-panel').evaluate(node => getComputedStyle(node).backgroundColor), dark);
  assert.notEqual(await page.locator('#map path').first().evaluate(node => getComputedStyle(node).fill), mapDark);
  assert.deepEqual(await page.evaluate(() => window.__preferences), [{ language: 'es' }, { theme: 'light' }]);
  assert.deepEqual(requested, ['en', 'es']);
  await page.locator('[data-close-study]').click(); await ready(page);
  await page.reload(); await ready(page);
  assert.deepEqual(await root(page), { language: 'es', theme: 'light', mode: 'light' });
  await preference(page, 'theme', 'auto');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
  await preference(page, 'theme', 'light');
  await page.locator('#q').fill('salud en Paraisópolis');
  assert.ok(await page.locator('.study-card').count());
  assert.match(await page.locator('#search-suggestions').innerText(), /Salud y bienestar/);
  await page.locator('#q').press('Escape');
  await screen(page, 'desktop-es-light-search');
  mark('Inglês inicial, espanhol durante a ficha, sínteses reais, original acessível e modo automático/forçado persistido.');

  await page.goto(base + 'docs/como-funciona.html');
  assert.equal((await root(page)).language, 'es');
  assert.match(await page.locator('h1').innerText(), /^La investigación científica/);
  assert.match(await page.locator('.chips').innerText(), /Salud y bienestar/);
  assert.equal(await page.locator('b[data-num="studies"]').innerText(), String(catalogue.length));
  await page.goto(base + 'contribuir.html');
  assert.equal((await root(page)).theme, 'light');
  assert.equal(await page.locator('h1').innerText(), 'Sugerir una publicación');
  await page.locator('#reference').fill('referência inválida');
  await page.locator('#prepare').click();
  assert.match(await page.locator('#submit-status').innerText(), /Introduce un DOI válido/);
  await preference(page, 'language', 'pt');
  assert.match(await page.locator('#submit-status').innerText(), /Cole um DOI válido/);
  mark('Ajuda e formulário traduzidos em navegação direta, com tema persistido e erro de validação reativo.');
  await page.close();

  const curated = await prepare({ locale: 'en-GB', viewport: { width: 1440, height: 900 } });
  const revised = { ...source, summary: 'Síntese revisada após a tradução.' };
  const added = { ...source, id: 'qa-added', doi: '10.1000/qa-added', title: 'Nova pesquisa', summary: 'Nova síntese em português.' };
  const unchanged = catalogue.find(row => row.id !== studyId && enSidecar.summaries[row.id]);
  await curated.route('**/studies.json', route => route.fulfill({ json: [revised, added, unchanged] }));
  await curated.goto(base); await ready(curated);
  await curated.waitForFunction(() => document.querySelectorAll('.study-card .summary-caption').length === 3 &&
    [...document.querySelectorAll('.study-card .summary-caption')].filter(el => el.textContent === 'Original summary').length === 2);
  const cardById = id => curated.locator('.study-card[data-study-id="' + id + '"]');
  assert.equal(await cardById(unchanged.id).locator('.study-summary').textContent(), enSidecar.summaries[unchanged.id]);
  for (const row of [revised, added]) {
    assert.equal(await cardById(row.id).locator('.study-summary').textContent(), row.summary);
    await cardById(row.id).locator('.study-title button').click();
    assert.equal(await curated.locator('#study-summary-text').textContent(), row.summary);
    assert.equal(await curated.locator('#study-summary-text').getAttribute('lang'), 'pt-BR');
    assert.match(await curated.locator('#study-summary .summary-caption').innerText(), /Translation unavailable/);
    await curated.locator('[data-close-study]').click();
  }
  await curated.close();
  mark('Curadoria simulada conserva português em cartões e fichas novos ou revisados e traduz o estudo inalterado.');

  const mobile = await prepare({ locale: 'pt-BR', viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true });
  await mobile.goto(base); await ready(mobile);
  assert.equal((await root(mobile)).language, 'pt-BR');
  assert.equal(await mobile.locator('#results-panel').isVisible(), true);
  assert.equal(await mobile.locator('#map-panel').isVisible(), false);
  assert.equal(await mobile.locator('#advanced-filters').evaluate(node => node.open), false);
  assert.equal(await mobile.locator('#mobile-results-link').getAttribute('aria-selected'), 'true');
  assert.ok(await noOverflow(mobile));
  await screen(mobile, 'mobile-360-pt-results');
  await mobile.locator('#mobile-results-link').focus();
  await mobile.keyboard.press('ArrowRight');
  assert.equal(await mobile.locator('#mobile-map-link').getAttribute('aria-selected'), 'true');
  assert.equal(await mobile.locator('#map-panel').isVisible(), true);
  await mobile.setViewportSize({ width: 390, height: 844 });
  await preference(mobile, 'theme', 'dark');
  await preference(mobile, 'language', 'es');
  await mobile.locator('#preferences-menu > summary').click();
  assert.ok(await noOverflow(mobile));
  await screen(mobile, 'mobile-390-es-map-dark');
  await mobile.setViewportSize({ width: 844, height: 390 });
  assert.equal(await mobile.locator('#map-interaction').isVisible(), true);
  assert.ok(await noOverflow(mobile));
  await mobile.locator('#mobile-results-link').click();
  assert.ok(await noOverflow(mobile));
  assert.equal(await mobile.locator('#map-panel').isVisible(), false);
  await screen(mobile, 'mobile-landscape-es-results');
  mark('Resultados primeiro em 360 px, abas por teclado, 390 px e paisagem 844×390 sem overflow.');
  await mobile.close();

  const blocked = await prepare({ locale: 'pt-BR', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await blocked.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError'); } }));
  let releaseEnglish;
  const englishStarted = new Promise(resolve => { releaseEnglish = resolve; });
  let finishEnglish;
  const englishHold = new Promise(resolve => { finishEnglish = resolve; });
  await blocked.route('**/data/locales/en/summaries.json', async route => {
    releaseEnglish();
    await englishHold;
    await route.fulfill({ json: { language: 'en', summaries: { [studyId]: 'Stale translation' } } }).catch(() => {});
  });
  await blocked.route('**/data/locales/es/summaries.json', route => route.fulfill({ status: 503 }));
  await blocked.goto(base); await ready(blocked);
  await blocked.locator('.study-title button').first().click(); await ready(blocked);
  await preference(blocked, 'language', 'en');
  await englishStarted;
  await preference(blocked, 'language', 'es');
  finishEnglish();
  await blocked.waitForFunction(() => /Traducción no disponible/.test(document.querySelector('#study-summary')?.textContent));
  assert.equal(await blocked.locator('#study-summary-text').innerText(), source.summary);
  await preference(blocked, 'theme', 'dark');
  assert.deepEqual(await root(blocked), { language: 'es', theme: 'dark', mode: 'dark' });
  assert.equal(await blocked.locator('#study-title').innerText(), source.title);
  assert.equal(await blocked.locator('#study-summary-text').getAttribute('lang'), 'pt-BR');
  mark('Storage bloqueado permite idioma e tema na sessão. Falha ES e resposta EN antiga mantêm a síntese original.');
  await blocked.close();
  assert.deepEqual(report.pageErrors, []);
  report.ok = true;
} catch (error) {
  report.failure = error.stack;
  console.error(error.stack);
  process.exitCode = 1;
} finally {
  await fs.writeFile(path.join(output, 'preferences-report.json'), JSON.stringify(report, null, 2));
  await browser.close();
}
