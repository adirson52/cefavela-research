/** Real touch gestures: the page must scroll over the map until navigation is requested. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const { chromium } = await import(process.env.CEFAVELA_PLAYWRIGHT ? pathToFileURL(process.env.CEFAVELA_PLAYWRIGHT).href : 'playwright');
const base = (process.env.CEFAVELA_BASE_URL || 'http://127.0.0.1:8798/').replace(/\/?$/, '/');
const output = path.resolve(process.env.CEFAVELA_QA_OUTPUT || 'test-results/mobile');
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true, ...(process.platform === 'win32' ? { channel: 'msedge' } : {}) });
const report = { base, checkedAt: new Date().toISOString(), checks: [], errors: [], ok: false };
const context = await browser.newContext({ locale: 'pt-BR', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const page = await context.newPage();
page.on('pageerror', e => report.errors.push(e.message));
page.on('console', e => { if (e.type() === 'error') report.errors.push(e.text()); });
const cdp = await context.newCDPSession(page);
const ready = () => page.waitForFunction(() => document.body.dataset.state === 'ready' && window.CefavelaResearch.getState().geometry.status === 'ready');
const check = (name, data = {}) => { report.checks.push({ name, ...data }); console.log('PASS ' + name); };
const position = () => page.evaluate(() => ({ y: scrollY, center: window.CefavelaResearch.map.getCenter(), zoom: window.CefavelaResearch.map.getZoom() }));
async function showMap() {
  if (!await page.locator('#map').isVisible()) await page.locator('#mobile-map-link').tap();
  await page.locator('#map').evaluate(el => window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 120));
  return page.locator('#map').boundingBox();
}
async function swipe(x, y, dx, dy) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= 12; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / 12, y: y + dy * i / 12 }] });
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await new Promise(resolve => setTimeout(resolve, 350));
}
try {
  assert.equal((await page.goto(base)).status(), 200); await ready();
  const search = page.locator('#q');
  const suggestions = page.locator('#search-suggestions');
  const clear = page.locator('#clear-all');
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    for (const { query, hasMatches } of [
      { query: 'zzzxxyy-sem-resultado', hasMatches: false },
      { query: 'Rocinha', hasMatches: true },
    ]) {
      await search.fill(query);
      assert.equal(await suggestions.isVisible(), true);
      const suggestionCount = await suggestions.locator('button').count();
      assert.equal(suggestionCount > 0, hasMatches);
      await clear.tap({ timeout: 2500 });
      await ready();
      assert.equal(await search.inputValue(), '');
      assert.equal(await suggestions.isVisible(), false);
      assert.equal(await page.evaluate(() => {
        const { filteredCount, totalCount } = window.CefavelaResearch.getState();
        return filteredCount === totalCount;
      }), true);
      check('Limpar tudo recebe toque com sugestões abertas', { width, suggestionCount });
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  let box = await showMap(), before = await position();
  await swipe(box.x + box.width / 2, box.y + box.height * .5, 0, 150);
  let after = await position();
  report.initialGesture = { before, after };
  assert.ok(before.y - after.y > 75, 'Um dedo sobre o mapa deve rolar a página por padrão');
  assert.deepEqual(after.center, before.center, 'A rolagem não deve mover o mapa');
  check('Um dedo rola a página sobre o mapa sem deslocar o território', { scrollDelta: before.y - after.y });

  await showMap();
  assert.equal(await page.locator('#map-interaction').getAttribute('aria-pressed'), 'false');
  await page.locator('#map-interaction').tap();
  assert.equal(await page.locator('#map-interaction').getAttribute('aria-pressed'), 'true');
  box = await showMap(); before = await position();
  await swipe(box.x + box.width * .65, box.y + box.height * .65, -85, -45);
  after = await position();
  assert.ok(Math.abs(after.y - before.y) < 3, 'A navegação solicitada deve manipular o mapa');
  assert.notDeepEqual(after.center, before.center);
  await page.locator('#map-interaction').tap();
  box = await showMap(); before = await position();
  await swipe(box.x + box.width / 2, box.y + box.height * .5, 0, 150);
  after = await position();
  assert.ok(before.y - after.y > 75);
  check('Botão ativa o arrasto cartográfico e devolve a rolagem');

  await page.locator('#advanced-filters>summary').click();
  await page.locator('#uf').selectOption('SP'); await ready();
  await page.locator('#municipality').selectOption('3550308'); await ready();
  const city = await page.evaluate(() => window.CefavelaResearch.getState());
  assert.equal(city.geometry.level, 'fcu');
  assert.ok(city.geometry.featureCount > 0);
  await page.locator('#mobile-show-results').tap();
  assert.equal(await page.locator('#advanced-filters').evaluate(el => el.open), false);
  assert.equal(await page.locator('#results-title').evaluate(el => document.activeElement === el), true);
  check('Filtros territoriais atualizam o mapa e retornam aos resultados');

  await page.locator('#mobile-map-link').tap();
  assert.ok((await page.locator('.map-panel').boundingBox()).y >= 0);
  await page.locator('#map-interaction').tap();
  await page.locator('#mobile-results-link').tap();
  await page.locator('.study-card .study-title').first().click(); await ready();
  assert.equal(await page.locator('#map-interaction').getAttribute('aria-pressed'), 'false');
  assert.equal(await page.locator('.map-panel').evaluate(el => getComputedStyle(el).position), 'static');
  const details = await page.locator('#study-title').boundingBox();
  assert.ok(details.y >= 0 && details.y < 844, 'A ficha deve abrir na leitura, sem mapa fixo cobrindo o título');
  await page.screenshot({ path: path.join(output, 'mobile-study.png'), fullPage: true });
  await page.locator('[data-close-study]').tap();
  check('Ficha abre para leitura sem mapa fixo e restaura a lista');

  const studies = await (await page.request.get(base + 'studies.json')).json();
  const multi = studies.find(s => s.doi === '10.5752/p.2318-2962.2025v35n83p1297');
  await page.locator('#q').fill(multi.title);
  await page.locator(`#search-suggestions [data-study-id="${multi.id}"]`).tap(); await ready();
  assert.ok((await page.locator('#study-map-note').innerText()).length < 300, 'O aviso não deve despejar dezenas de nomes antes dos controles');
  assert.equal(await page.locator('#study-unmapped').evaluate(el => el.open), false);
  await page.locator('#study-unmapped>summary').tap();
  assert.match(await page.locator('#study-unmapped').innerText(), /Malvinas I/);
  await page.locator('#study-unmapped>summary').tap();
  await page.locator('#view-study-territories').tap();
  let mapState = await page.evaluate(() => window.CefavelaResearch.getState());
  assert.equal(mapState.geometry.mappedCount, 9);
  assert.equal(mapState.geometry.partial, true);
  assert.equal(await page.locator('#map-title').evaluate(el => document.activeElement === el), true);
  assert.equal(await page.locator('#map-interaction').getAttribute('aria-pressed'), 'false');
  await page.locator('#mobile-results-link').tap();
  assert.equal(await page.locator('#study-title').evaluate(el => document.activeElement === el), true);
  await page.locator('[data-study-focus^="fcu:"]').first().tap();
  mapState = await page.evaluate(() => window.CefavelaResearch.getState());
  assert.equal(mapState.selectedStudy.id, multi.id);
  assert.equal(await page.locator('#map-title').evaluate(el => document.activeElement === el), true);
  await page.locator('#mobile-results-link').tap();
  await page.screenshot({ path: path.join(output, 'mobile-study-viewport.png') });
  await page.locator('[data-close-study]').tap();
  check('Ficha com nove FCUs alterna entre leitura, todos os territórios e uma favela');
  await page.locator('#clear-all').tap(); await ready();
  await page.locator('.study-summary').first().waitFor();

  for (const width of [360, 390, 430, 720]) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => scrollTo(0, 0));
    const size = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - innerWidth,
      text: parseFloat(getComputedStyle(document.querySelector('.study-summary')).fontSize),
      input: parseFloat(getComputedStyle(document.querySelector('#q')).fontSize),
      button: document.querySelector('#mobile-map-link').getBoundingClientRect().height,
      closed: !document.querySelector('#advanced-filters').open
    }));
    assert.ok(size.overflow <= 1, 'Sem rolagem horizontal');
    assert.ok(size.text >= 16 && size.input >= 16, 'Texto e campo principal legíveis');
    assert.ok(size.button >= 44, 'Controle de mapa com alvo de toque confortável');
    assert.ok(size.closed);
    await page.screenshot({ path: path.join(output, `mobile-${width}.png`), fullPage: true });
    check('Leitura e layout móvel ' + width, size);
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  assert.equal(await page.locator('#map-interaction').isVisible(), false);
  assert.equal(await page.evaluate(() => window.CefavelaResearch.map.dragging.enabled()), true);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.locator('#map-interaction').getAttribute('aria-pressed'), 'false');
  await page.locator('#mobile-map-link').tap();
  await page.locator('#map-interaction').focus(); await page.keyboard.press('Enter');
  assert.equal(await page.locator('#map-interaction').getAttribute('aria-pressed'), 'true');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#map-interaction').getAttribute('aria-pressed'), 'false');
  check('Mudança de largura preserva desktop e botão funciona por teclado');
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(() => innerWidth === 844 && document.querySelector('#map-interaction').getBoundingClientRect().height > 0 && document.querySelector('.map-panel').dataset.mapLocked === 'true');
  assert.equal(await page.locator('#map-interaction').isVisible(), true, 'Celular na horizontal mantém controle de rolagem');
  assert.equal(await page.evaluate(() => window.CefavelaResearch.map.dragging.enabled()), false);
  check('Celular na horizontal também começa com rolagem livre');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addStyleTag({ content: ':root{font-size:32px!important}' });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Texto ampliado não cria rolagem horizontal');
  check('Texto ampliado a 200% mantém leitura na largura do celular');
  assert.deepEqual(report.errors, []);
  report.ok = true;
} catch (error) {
  report.viewport = await page.evaluate(() => ({ width: innerWidth, height: innerHeight, coarse: matchMedia('(pointer: coarse)').matches, locked: document.querySelector('.map-panel').dataset.mapLocked, display: getComputedStyle(document.querySelector('.mobile-map-control')).display, visualWidth: visualViewport.width }));
  console.error(report.viewport);
  report.failure = error.stack; console.error(error.stack); process.exitCode = 1;
} finally {
  await fs.writeFile(path.join(output, 'mobile-report.json'), JSON.stringify(report, null, 2));
  await browser.close();
}
