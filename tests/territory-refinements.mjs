/** Browser proof for theme chips and readable municipal FCUs, against real data. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const { chromium } = await import(process.env.CEFAVELA_PLAYWRIGHT ? pathToFileURL(process.env.CEFAVELA_PLAYWRIGHT).href : 'playwright');
const base = (process.env.CEFAVELA_BASE_URL || 'http://127.0.0.1:8798/').replace(/\/?$/, '/');
const output = path.resolve(process.env.CEFAVELA_QA_OUTPUT || 'test-results/territory-refinements');
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true, ...(process.platform === 'win32' ? { channel: 'msedge' } : {}) });
const report = { base, checkedAt: new Date().toISOString(), checks: [], pageErrors: [], ok: false };
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
page.on('pageerror', e => report.pageErrors.push(e.message));
const state = () => page.evaluate(() => window.CefavelaResearch.getState());
const ready = () => page.waitForFunction(() => document.body.dataset.state === 'ready' && window.CefavelaResearch.getState().geometry.status === 'ready');
const check = (name, data = {}) => { report.checks.push({ name, ...data }); console.log('PASS ' + name); };
const chip = () => page.locator('#active-filters button').filter({ hasText: /^Tema:/ });
const chooseCity = async (uf, id) => {
  if (!await page.locator('#advanced-filters').evaluate(el => el.open)) await page.locator('#advanced-filters>summary').click();
  await page.locator('#uf').selectOption(uf); await ready();
  await page.locator('#municipality').selectOption(id); await ready();
};
try {
  assert.equal((await page.goto(base)).status(), 200); await ready();
  const data = await (await page.request.get(base + 'studies.json')).json();
  const catalog = await (await page.request.get(base + 'data/territories.json')).json();
  const initial = await state();
  const firstTag = page.locator('.study-card .theme-tag').first();
  const theme = await firstTag.innerText();
  assert.equal(await firstTag.evaluate(n => n.tagName), 'BUTTON', 'A tag deve ser um botão acessível');
  await firstTag.click();
  assert.equal((await state()).filters.theme, theme);
  assert.ok((await state()).resultIds.every(id => {
    const row = data.find(s => s.id === id); return [row.theme, ...(row.themes || [])].includes(theme);
  }));
  assert.equal(await chip().count(), 1);
  assert.equal(await chip().evaluate(n => document.activeElement === n), true);
  assert.equal(await page.locator('#advanced-filters').evaluate(n => n.open), false);
  await page.screenshot({ path: path.join(output, 'theme-chip-desktop.png'), fullPage: true });
  await chip().click();
  assert.deepEqual((await state()).resultIds, initial.resultIds);
  assert.equal(await chip().count(), 0);
  check('Tag filtra, mostra um único chip no topo e remoção restaura resultados sem abrir controles');

  await chooseCity('SP', '3550308');
  const cityBefore = await state();
  const cityTag = page.locator('.study-card .theme-tag').first();
  const cityTheme = await cityTag.innerText();
  await cityTag.focus(); await page.keyboard.press('Enter');
  assert.equal((await state()).filters.theme, cityTheme);
  assert.equal((await state()).filters.municipality, '3550308');
  assert.equal((await state()).filters.period, cityBefore.filters.period);
  await chip().click();
  assert.deepEqual((await state()).resultIds, cityBefore.resultIds);
  assert.deepEqual((await state()).selected, cityBefore.selected);
  check('Tag por teclado e remoção preservam município, período e resultados territoriais');

  const cityFCUs = catalog.fcus.filter(f => String(f.municipality_id) === '3550308');
  const extent = await page.evaluate(items => {
    const map = window.CefavelaResearch.map, bounds = window.L.latLngBounds([]);
    for (const f of items) { const [w, s, e, n] = f.bbox; bounds.extend([[s, w], [n, e]]); }
    const nw = map.latLngToContainerPoint(bounds.getNorthWest()), se = map.latLngToContainerPoint(bounds.getSouthEast());
    const size = map.getSize();
    return { zoom: map.getZoom(), occupied: Math.max((se.x - nw.x) / size.x, (se.y - nw.y) / size.y), contained: map.getBounds().contains(bounds) };
  }, cityFCUs);
  report.municipalMap = extent;
  await page.screenshot({ path: path.join(output, 'municipal-map.png'), fullPage: true });
  assert.ok(extent.contained, 'O conjunto das FCUs deve continuar no enquadramento');
  assert.ok(extent.occupied >= .72, 'As FCUs devem ocupar o mapa sem o excesso de área municipal vazia');
  assert.equal(await page.locator('#map path[data-territory-level="fcu"]').count(), cityFCUs.length);
  const contrast = await page.locator('#map path[data-territory-level="fcu"]').evaluateAll(paths => {
    const luminance = hex => {
      const rgb = hex.replace('#', '').match(/../g).map(v => parseInt(v, 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
      return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
    };
    return Math.min(...paths.map(p => 1.05 / (luminance(p.getAttribute('stroke')) + .05)));
  });
  assert.ok(contrast >= 3, 'Contornos de FCU precisam se distinguir do fundo claro');
  await page.screenshot({ path: path.join(output, 'sao-paulo-fcus-desktop.png'), fullPage: true });
  check('São Paulo enquadra todas as FCUs, incluindo as sem estudos, com contornos legíveis', { ...extent, minimumStrokeContrast: contrast, fcus: cityFCUs.length });

  await page.locator('.study-title button').first().click(); await ready();
  const detailTheme = await page.locator('#study-content .theme-tag').first().innerText();
  await page.locator('#study-content .theme-tag').first().click(); await ready();
  assert.equal((await state()).selectedStudy, null);
  assert.equal((await state()).filters.theme, detailTheme);
  assert.equal((await state()).filters.municipality, '3550308');
  await chip().click();
  check('Tema no detalhe retorna à lista filtrada e mantém o território escolhido');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#advanced-filters>summary').click();
  await page.locator('.study-card .theme-tag').first().click();
  assert.equal(await chip().isVisible(), true);
  const chipBox = await chip().boundingBox();
  assert.ok(chipBox.y >= 0 && chipBox.y + chipBox.height <= 844);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.screenshot({ path: path.join(output, 'theme-chip-mobile.png'), fullPage: true });
  await chip().click();
  check('No celular a tag leva ao chip removível sem transbordamento ou controles adicionais');

  await chooseCity('MG', '3147303');
  assert.equal((await state()).geometry.status, 'ready');
  assert.equal((await state()).selected.municipality, '3147303');
  assert.equal(await page.locator('#map path[data-territory-level="fcu"]').count(), 0);
  assert.equal((await state()).geometry.featureCount, 1);
  assert.equal((await state()).geometry.level, 'municipality');
  assert.equal(await page.locator('#map path[data-territory-level="municipality"]').getAttribute('stroke'), '#a32c00');
  assert.equal(await page.locator('.map-legend .fcu-no-data').count(), 0);
  check('Município sem FCU mantém seu enquadramento e estado cartográfico válido');

  await page.setViewportSize({ width: 1440, height: 1000 });
  const multi = data.find(s => s.doi === '10.1371/journal.pgph.0005406');
  assert.equal(multi.fcu_ids.length, 8);
  await page.locator('#q').fill(multi.title);
  await page.locator(`#search-suggestions [data-study-id="${multi.id}"]`).click(); await ready();
  const mapped = await state();
  assert.equal(mapped.selectedStudy.id, multi.id);
  assert.equal(mapped.geometry.targetCount, 8);
  assert.equal(mapped.geometry.mappedCount, 8);
  assert.equal(mapped.geometry.partial, true);
  assert.equal(await page.locator('#map path[data-territory-level="fcu"]').count(), 8);
  assert.equal(await page.locator('[data-study-focus^="fcu:"]').count(), 8);
  assert.match(await page.locator('#study-map-note').innerText(), /Cobertura cartográfica parcial/);
  assert.equal(await page.locator('#study-content a[href*="0005406.g002"]').count(), 1);
  await page.screenshot({ path: path.join(output, 'multiple-fcus-evidence.png'), fullPage: true });
  check('Trabalho real abre suas oito FCUs em outro município, conserva cobertura parcial e fonte da figura');
  assert.deepEqual(report.pageErrors, []);
  report.ok = true;
} finally {
  await fs.writeFile(path.join(output, 'browser-report.json'), JSON.stringify(report, null, 2));
  await browser.close();
}
