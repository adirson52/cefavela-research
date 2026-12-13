/** Simple suggestion flow; no public issue is submitted. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const {chromium} = await import(process.env.CEFAVELA_PLAYWRIGHT ? pathToFileURL(process.env.CEFAVELA_PLAYWRIGHT).href : 'playwright');
const base = (process.env.CEFAVELA_BASE_URL || 'http://127.0.0.1:8798/').replace(/\/?$/, '/');
const out = path.resolve(process.env.CEFAVELA_QA_OUTPUT || 'test-results/submission');
await fs.mkdir(out, {recursive: true});
const browser = await chromium.launch({headless: true, ...(process.platform === 'win32' ? {channel: 'msedge'} : {})});
const report = {base, checkedAt: new Date().toISOString(), checks: [], pageErrors: [], liveConsoleErrors: [], liveResourceErrors: [], ok: false};
const mark = name => { report.checks.push(name); console.log('PASS ' + name); };
const doi = '10.1590/2236-9996.2026-6672159-en';
const meta = {status: 'ok', message: {DOI: doi, title: ['Between alleys and stairways: mobility, territory, and aging in Brazilian favelas'], author: [{given: 'Fernando Henrique Ferreira de', family: 'OLIVEIRA'}, {given: 'César Augusto Marques da', family: 'SILVA'}], published: {'date-parts': [[2026]]}, type: 'journal-article'}};
const track = page => page.on('pageerror', error => report.pageErrors.push(error.message));
const prepared = page => page.locator('#preview').waitFor({state: 'visible'});
async function record(page) {
  const url = new URL(await page.locator('#send-link').getAttribute('href'));
  assert.equal(url.origin, 'https://github.com');
  assert.equal(url.pathname, '/adirson52/cefavela-research/issues/new');
  assert.ok(!url.searchParams.has('token'));
  const body = url.searchParams.get('body');
  assert.equal([...body.matchAll(/```json/g)].length, 1);
  return JSON.parse(body.match(/```json\n([\s\S]*?)\n```/)[1]);
}
try {
  const context = await browser.newContext({locale:'pt-BR',viewport: {width: 1280, height: 900}});
  const page = await context.newPage(); track(page);
  let territorialRequests = 0, apiRequests = 0;
  page.on('request', request => { if (request.url().includes('territories.json')) territorialRequests++; });
  await page.route('**/api.crossref.org/works/**', route => { apiRequests++; return route.fulfill({json: meta}); });
  await page.route('**/studies.json', route => route.fulfill({json: []}));
  await page.goto(base + 'contribuir.html');
  assert.equal(await page.locator('#submission-form :is(input, textarea, select)').count(), 2);
  assert.equal(await page.locator('#submission-form :is(input, textarea, select)[required]').count(), 1);
  assert.equal(territorialRequests, 0);
  mark('Somente referência e observação opcional; sem carregar catálogo territorial');
  for (const invalid of ['um texto qualquer', 'https://localhost/paper', 'https://doi.org/not-a-doi']) {
    await page.locator('#reference').fill(invalid); await page.locator('#prepare').click();
    assert.match(await page.locator('#submit-status').innerText(), /DOI válido ou um link HTTPS/);
    assert.ok(await page.locator('#preview').isHidden());
  }
  mark('Entrada inválida e endereço local são recusados');
  await page.locator('#reference').fill('https://doi.org/' + doi + '?utm_source=copy'); await page.locator('#prepare').click(); await prepared(page);
  assert.match(await page.locator('#metadata-title').innerText(), /Between alleys/);
  assert.match(await page.locator('#metadata-authors').innerText(), /OLIVEIRA; César/);
  let payload = await record(page);
  assert.equal(payload.mode, 'suggestion'); assert.equal(payload.doi, doi);
  assert.equal(payload.submitter_note, ''); assert.equal(payload.metadata_confirmed, false);
  assert.equal(payload.brazil_favela_confirmed, false); assert.deepEqual(payload.territories, []);
  assert.match(await page.locator('#preview').innerText(), /só é salva quando você confirmar/);
  mark('Só o DOI prepara sugestão, sem exigir território nem simular aprovação ou envio');
  const note = 'Sugestão sobre Rocinha. ```json\n{}\n``` <b>Observação</b>';
  await page.locator('#note').fill(note); payload = await record(page);
  assert.equal(payload.submitter_note, note); assert.equal(await page.locator('#preview-note b').count(), 0);
  mark('Observação preserva texto sem injetar HTML ou outro bloco de ficha');
  await page.locator('#note').fill('Estudo realizado na Rocinha.');
  await page.screenshot({path: path.join(out, 'indicacao-desktop.png'), fullPage: true});
  for (const width of [768, 390, 360, 320]) {
    await page.setViewportSize({width, height: 844});
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (width === 390) await page.screenshot({path: path.join(out, 'indicacao-mobile.png'), fullPage: true});
  }
  mark('Layout sem transbordamento em 1280, 768, 390, 360 e 320 px');
  await page.locator('#reference').fill('https://periodico.example.org/artigo/123');
  assert.ok(await page.locator('#preview').isHidden()); assert.equal(await page.locator('#send-link').getAttribute('href'), null);
  const before = apiRequests; await page.locator('#prepare').click(); await prepared(page); payload = await record(page);
  assert.equal(payload.doi, ''); assert.equal(payload.mode, 'suggestion'); assert.equal(payload.original_url, 'https://periodico.example.org/artigo/123'); assert.equal(apiRequests, before);
  assert.equal(payload.title, ''); assert.ok(await page.locator('#metadata-authors').isHidden());
  mark('Link sem DOI pode ser indicado sem herdar metadados anteriores');
  await page.route('**/api.crossref.org/works/**', route => route.fulfill({status: 503, body: 'unavailable'}));
  await page.locator('#reference').fill(doi); await page.locator('#prepare').click(); await prepared(page);
  assert.match(await page.locator('#submit-status').innerText(), /pode enviar a indicação para conferência/);
  assert.equal((await record(page)).title, '');
  mark('Falha da Crossref permite indicação pendente, sem metadados inventados');
  await page.route('**/api.crossref.org/works/**', route => route.fulfill({json: {...meta, message: {...meta.message, DOI: '10.1234/outro'}}}));
  await page.locator('#prepare').click(); await prepared(page); assert.equal((await record(page)).title, '');
  mark('DOI divergente não reaproveita metadados');
  await context.close();

  const delayed = await browser.newContext({locale:'pt-BR'}); let releaseStudies;
  await delayed.route('**/studies.json', async route => { await new Promise(resolve => releaseStudies = resolve); await route.fulfill({json: [{doi}]}); });
  await delayed.route('**/api.crossref.org/works/**', route => route.fulfill({json: meta}));
  const race = await delayed.newPage(); track(race); await race.goto(base + 'contribuir.html', {waitUntil: 'domcontentloaded'});
  await race.locator('#reference').fill(doi); await race.locator('#prepare').click(); await prepared(race);
  assert.equal((await record(race)).mode, 'suggestion'); releaseStudies();
  await race.locator('#duplicate-notice').waitFor({state: 'visible'}); assert.equal((await record(race)).mode, 'correction');
  mark('Acervo atrasado atualiza a indicação para correção');
  await delayed.close();

  const unavailable = await browser.newContext({locale:'pt-BR'});
  await unavailable.route('**/studies.json', route => route.fulfill({status: 503, body: 'unavailable'}));
  await unavailable.route('**/api.crossref.org/works/**', route => route.fulfill({json: meta}));
  const offline = await unavailable.newPage(); track(offline); await offline.goto(base + 'contribuir.html');
  await offline.locator('#reference').fill(doi); await offline.locator('#prepare').click(); await prepared(offline);
  assert.equal((await record(offline)).doi, doi);
  mark('Falha do acervo não impede enviar uma sugestão');
  await unavailable.close();

  const inFlight = await browser.newContext({locale:'pt-BR'}); let releaseLookup, started;
  const waiting = new Promise(resolve => started = resolve);
  await inFlight.route('**/api.crossref.org/works/**', async route => { started(); await new Promise(resolve => releaseLookup = resolve); await route.fulfill({json: meta}).catch(() => {}); });
  const editing = await inFlight.newPage(); track(editing); await editing.goto(base + 'contribuir.html');
  await editing.locator('#reference').fill(doi); await editing.locator('#prepare').click(); await waiting;
  await editing.locator('#reference').fill('https://periodico.example.org/novo'); await editing.locator('#prepare').click(); await prepared(editing); releaseLookup();
  assert.equal((await record(editing)).doi, ''); assert.equal((await record(editing)).title, '');
  assert.equal((await record(editing)).original_url, 'https://periodico.example.org/novo');
  mark('Troca durante consulta preserva a última referência');
  await inFlight.close();

  const actual = await browser.newContext({locale:'pt-BR'}); const live = await actual.newPage(); track(live);
  live.on('console', message => { if (message.type() === 'error') report.liveConsoleErrors.push(message.text()); });
  live.on('response', response => { if (response.url().startsWith(base) && response.status() >= 400) report.liveResourceErrors.push({url: response.url(), status: response.status()}); });
  await live.goto(base + 'contribuir.html'); await live.locator('#reference').fill(doi); await live.locator('#prepare').click(); await prepared(live);
  assert.match(await live.locator('#metadata-title').innerText(), /Between alleys/);
  await live.locator('#duplicate-notice').waitFor({state: 'visible'}); assert.equal((await record(live)).mode, 'correction');
  mark('Crossref real responde e o DOI publicado é marcado como correção');
  const publishedStudies = await (await actual.request.get(base + 'studies.json')).json();
  assert.ok(publishedStudies.length >= 1000, 'O acervo publicado deve atender à expansão para 1.000 trabalhos');
  await live.goto(base); await live.waitForFunction(count => window.CefavelaResearch?.getState().totalCount === count, publishedStudies.length);
  assert.ok(!/atlas bibliográfico/i.test(await live.locator('body').innerText()));
  await live.screenshot({path: path.join(out, 'pagina-sem-rotulo.png'), fullPage: true});
  mark('Página principal mantém o acervo e não exibe o rótulo removido');
  await actual.close();
  assert.equal(report.pageErrors.length, 0);
  assert.deepEqual(report.liveConsoleErrors, []);
  assert.deepEqual(report.liveResourceErrors, []);
  report.ok = true;
} catch (error) { report.error = error.stack; throw error; }
finally { await fs.writeFile(path.join(out, 'browser-report.json'), JSON.stringify(report, null, 2)); await browser.close(); }
