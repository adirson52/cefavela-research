import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const base = process.env.CEFAVELA_TEST_URL || 'http://127.0.0.1:8798';
const output = process.env.CEFAVELA_QA_OUTPUT || fileURLToPath(new URL('../../resultados/testes/interface_v2/', import.meta.url));
const playwrightModule = process.env.CEFAVELA_PLAYWRIGHT || 'playwright';
const playwright = /^(?:[A-Za-z]:[\\/]|\/)/.test(playwrightModule) ? pathToFileURL(playwrightModule).href : playwrightModule;
const waitReady = page => page.waitForFunction(() => window.CefavelaResearch?.getState().status === 'ready' && window.CefavelaResearch.getState().geometry.status === 'ready');
const current = page => page.evaluate(() => window.CefavelaResearch.getState());
const close = async page => { await page.locator('[data-close-study]').click(); await waitReady(page); };

test('interface v2: busca, mapa da publicação, retorno ao recorte, falhas e mobile', { timeout: 120000 }, async t => {
  try { const response = await fetch(base); if (!response.ok) throw new Error('HTTP '+response.status); }
  catch { t.skip(`Servidor de teste indisponível em ${base}`); return; }
  let chromium, browser;
  try { ({ chromium } = await import(playwright)); }
  catch { t.skip('Playwright indisponível; instale a dependência de teste ou informe CEFAVELA_PLAYWRIGHT.'); return; }
  try { browser = await chromium.launch({ channel: process.env.CEFAVELA_BROWSER_CHANNEL || 'msedge', headless: true }); }
  catch { t.skip('Navegador de teste indisponível; informe CEFAVELA_BROWSER_CHANNEL ou instale o navegador.'); return; }
  const checks = [], errors = [];
  await mkdir(output, { recursive: true });
  const catalog = JSON.parse(await readFile(new URL('../data/territories.json', import.meta.url), 'utf8'));
  const sp = catalog.fcus.find(item => item.name === 'Paraisópolis' && String(item.municipality_id) === '3550308');
  const rj = catalog.fcus.find(item => item.name === 'Rocinha' && String(item.municipality_id) === '3304557');
  assert.ok(sp && rj);
  const year = new Date().getFullYear();
  const common = { authors_full: ['Álvaro Gonçalves'], year, theme: 'Saúde', themes: ['Saúde', 'Habitação'], research_approach: 'Métodos mistos', research_design: ['Transversal'], method_evidence:{source_url:'https://example.org/metodo',excerpt:'Evidência sintética exclusiva do teste.',reading_level:'Resumo'}, publication_type: 'Artigo científico', bibliographic_status: 'Conferido na fonte', original_url: 'https://example.org/publicacao', territories: [], municipality_ids: [], fcu_ids: [], communities: [] };
  const fixture = [
    { ...common, id: 'qa-multi', doi: '10.1000/qa-multi', title: 'Pesquisa comparada em duas comunidades', fcu_ids: [sp.id, rj.id], municipality_ids: [sp.municipality_id, rj.municipality_id], communities: [sp.name, rj.name], scope: 'Múltiplas FCUs', collection: { cefavela: { status: 'confirmed', note: 'Fonte sintética exclusiva do teste.', evidence_url: 'https://example.org/colecao' } } },
    { ...common, id: 'qa-nominal', doi: '10.1000/qa-nominal', title: 'Três comunidades e seu território', fcu_ids: [sp.id], municipality_ids: [sp.municipality_id], communities: [sp.name, 'Comunidade nominal A', 'Comunidade nominal B'], scope: 'Múltiplas FCUs' },
    { ...common, id: 'qa-national', doi: '10.1000/qa-national', title: 'Estudo nacional', scope: 'Nacional', territories: [{level:'national',name:'Brasil'}] },
    { ...common, id: 'qa-mapping-partial', doi: '10.1000/qa-mapping-partial', title: 'Territórios ainda em conferência', scope: 'Municipal', fcu_ids: [rj.id], municipality_ids: [rj.municipality_id], communities: [rj.name], territorial_review: { mapping_complete: false } },
    { ...common, id: 'qa-unknown', doi: '10.1000/qa-unknown', title: 'Território ainda indeterminado', scope: 'Indeterminada', research_approach: 'Não identificada', collection: { cefavela: { status: 'candidate' } } },
    { ...common, id: 'qa-historical', doi: '10.1000/qa-history', title: 'Estudo histórico municipal', scope: 'Municipal', year: year - 15, in_review_window: true, municipality_ids: ['3147303'] }
  ];
  const useFixture = page => page.route('**/studies.json', route => route.fulfill({ json: fixture }));
  const openByQuery = async (page, id, text) => {
    await page.locator('#q').fill(text);
    await page.locator(`#search-suggestions [data-study-id="${id}"]`).click();
    await waitReady(page);
  };
  try {
    const page = await browser.newPage({ locale: 'pt-BR', viewport: { width: 1440, height: 1000 } });
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base); await waitReady(page);
    assert.equal(await page.locator('#advanced-filters').getAttribute('open'), null);
    assert.equal((await current(page)).filters.period, 'all');
    assert.equal(await page.locator('#q').isVisible(), true);
    assert.equal(await page.locator('#uf').isVisible(), false);
    await page.screenshot({ path: output + '/desktop-public.png', fullPage: true });
    checks.push('Dados públicos: busca principal visível, avançados recolhidos, acervo todo na abertura.');

    await useFixture(page); await page.reload(); await waitReady(page);
    assert.equal((await current(page)).filteredCount, fixture.length);
    await page.locator('#q').fill('saúde em Paraisópolis');
    assert.equal((await current(page)).filteredCount, 3); // includes the historical municipality homonym
    const suggestions = await page.locator('#search-suggestions').innerText();
    assert.match(suggestions, /Município · MG/); assert.match(suggestions, /FCU · São Paulo · SP/);
    await page.locator(`#search-suggestions [data-place-id="${sp.id}"]`).click();
    await waitReady(page);
    let state = await current(page);
    assert.equal(state.filters.fcu, sp.id); assert.equal(state.filters.q, 'saude');
    const filtersBefore = state.filters;
    await page.locator('.study-title [data-study-id="qa-multi"]').click(); await waitReady(page);
    state = await current(page);
    assert.deepEqual(state.filters, filtersBefore);
    assert.deepEqual(state.selectedStudy.fcuIds, [sp.id, rj.id]);
    assert.equal(state.geometry.level, 'study'); assert.equal(state.geometry.mappedCount, 2);
    assert.equal(await page.locator('#map [data-study-territory="true"]').count(), 2);
    assert.equal(await page.locator('#study-dialog').isVisible(), true);
    assert.equal(await page.locator('dialog[open]').count(), 0);
    assert.match(await page.locator('#study-content').innerText(),/Métodos mistos/);
    assert.match(await page.locator('#study-content').innerText(),/Transversal/);
    assert.equal(await page.locator('#study-content a').filter({hasText:'Fonte do vínculo CEFAVELA'}).getAttribute('href'),'https://example.org/colecao');
    assert.equal(await page.locator('#study-content a').filter({hasText:'Ver publicação original'}).first().getAttribute('href'),'https://example.org/publicacao');
    await page.locator(`[data-study-focus="fcu:${rj.id}"]`).click();
    assert.equal((await current(page)).selectedStudy.focus.id, rj.id);
    assert.equal((await current(page)).filters.fcu, sp.id);
    await page.locator('#view-study-territories').click();
    assert.equal((await current(page)).selectedStudy.focus, null);
    const boundsContainBoth = await page.evaluate(([first,second]) => {
      const bounds = window.CefavelaResearch.map.getBounds();
      return [first,second].every(item => bounds.contains([(item.bbox[1]+item.bbox[3])/2,(item.bbox[0]+item.bbox[2])/2]));
    }, [sp,rj]);
    assert.equal(boundsContainBoth, true);
    await page.screenshot({ path: output + '/desktop-multiple-fixture.png', fullPage: true });
    await close(page); assert.deepEqual((await current(page)).filters, filtersBefore);
    assert.equal((await current(page)).geometry.level, 'fcu');
    checks.push('Consulta composta, homônimos MG/SP, duas FCUs em UFs distintas, foco individual, enquadramento conjunto e retorno aos filtros.');

    await page.locator('#clear-all').click(); await waitReady(page);
    await page.locator('#advanced-filters>summary').click();
    await page.locator('#cefavela-only').check(); assert.deepEqual((await current(page)).resultIds,['qa-multi']);
    await page.locator('#cefavela-only').uncheck();
    await page.locator('#approach').selectOption('Não identificada'); assert.deepEqual((await current(page)).resultIds,['qa-unknown']);
    await page.locator('#approach').selectOption('');
    await page.locator('#period').selectOption('all'); assert.equal((await current(page)).filteredCount, fixture.length);
    await page.locator('#year').selectOption(String(year - 15));
    assert.deepEqual((await current(page)).resultIds, ['qa-historical']);
    await page.getByRole('button', {name:'Mudar período: Todo o acervo', exact:true}).click();
    assert.equal((await current(page)).filters.year, '');
    assert.equal((await current(page)).filteredCount, fixture.length - 1);
    await page.locator('#period').selectOption('all');
    await page.locator('.export-menu>summary').click();
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#export-json').click();
    const download = await downloadPromise, stream = await download.createReadStream(), buffers = [];
    for await (const chunk of stream) buffers.push(chunk);
    assert.deepEqual(JSON.parse(Buffer.concat(buffers).toString('utf8')),fixture);
    await page.locator('#clear-all').click(); await waitReady(page);
    assert.equal((await current(page)).filters.period,'all');
    await openByQuery(page, 'qa-nominal', 'Três comunidades');
    assert.equal((await current(page)).geometry.partial,true);
    assert.equal((await current(page)).geometry.mappedCount,1);
    assert.match(await page.locator('#study-map-note').innerText(),/Comunidade nominal A/);
    await close(page);
    await openByQuery(page, 'qa-mapping-partial', 'Territórios ainda em conferência');
    assert.equal((await current(page)).geometry.partial,true);
    assert.equal((await current(page)).geometry.mappedCount,1);
    assert.match(await page.locator('#study-map-note').innerText(),/Cobertura cartográfica parcial/);
    await close(page);
    await openByQuery(page, 'qa-national', 'Estudo nacional');
    assert.equal((await current(page)).geometry.mappedCount,0);
    assert.equal(await page.locator('#map [data-study-territory]').count(),0);
    assert.match(await page.locator('#map-instruction').innerText(),/Abrangência nacional/);
    await close(page);
    await openByQuery(page, 'qa-unknown', 'ainda indeterminado');
    assert.equal((await current(page)).geometry.mappedCount,0);
    assert.equal(await page.locator('#map [data-study-territory]').count(),0);
    await close(page);
    checks.push('Coleção confirmed, candidato excluído, abordagem, histórico, cartografia parcial, nacional e indeterminado sem vínculos fictícios.');

    const failure = await browser.newPage({ locale: 'pt-BR', viewport: { width: 1440, height: 1000 } });
    failure.on('pageerror', error => errors.push(error.message));
    await useFixture(failure);
    let failOnce = true;
    await failure.route(`**/data/fcus/${rj.municipality_id}.geojson`, route => {
      if (failOnce) { failOnce = false; return route.fulfill({ status:503, body:'Falha simulada' }); }
      return route.continue();
    });
    await failure.goto(base); await waitReady(failure);
    await openByQuery(failure,'qa-multi','Pesquisa comparada');
    assert.equal((await current(failure)).geometry.partial,true);
    assert.equal((await current(failure)).geometry.mappedCount,1);
    assert.equal(await failure.locator('#retry-map').isVisible(),true);
    await failure.locator('#retry-map').click(); await waitReady(failure);
    assert.equal((await current(failure)).geometry.mappedCount,2);
    assert.equal((await current(failure)).geometry.partial,false);
    const race = await browser.newPage({ locale: 'pt-BR' });
    race.on('pageerror', error => errors.push(error.message));
    await useFixture(race);
    await race.route('**/data/fcus/*.geojson', async route => { await new Promise(resolve=>setTimeout(resolve,350)); await route.continue().catch(()=>{}); });
    await race.goto(base); await waitReady(race);
    await race.locator('#q').fill('Pesquisa comparada');
    await race.locator('#search-suggestions [data-study-id="qa-multi"]').click();
    await race.waitForFunction(()=>window.CefavelaResearch.getState().geometry.status==='loading');
    await race.locator('[data-close-study]').click(); await waitReady(race);
    await new Promise(resolve=>setTimeout(resolve,500));
    assert.equal((await current(race)).selectedStudy,null);
    assert.equal((await current(race)).geometry.level,'state');
    checks.push('Falha parcial mantém o restante do mapa; nova tentativa recupera; fechar a ficha prevalece sobre carregamento anterior.');

    const mobile = await browser.newPage({ locale: 'pt-BR', viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 1 });
    mobile.on('pageerror', error => errors.push(error.message));
    await mobile.goto(base); await waitReady(mobile);
    assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
    await mobile.screenshot({ path: output + '/mobile-public.png', fullPage:true });
    await useFixture(mobile); await mobile.reload(); await waitReady(mobile);
    await openByQuery(mobile,'qa-multi','Pesquisa comparada');
    assert.equal(await mobile.locator('#map').isVisible(), false);
    assert.equal(await mobile.locator('#mobile-results-link').getAttribute('aria-selected'), 'true');
    assert.equal(await mobile.locator('#study-dialog').isVisible(),true);
    assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
    await mobile.locator('#view-study-territories').click();
    assert.equal(await mobile.locator('#map').isVisible(), true);
    assert.equal(await mobile.locator('#study-dialog').isVisible(), false);
    await mobile.locator('#mobile-results-link').click();
    assert.equal(await mobile.locator('#study-title').evaluate(node => node === document.activeElement), true);
    await mobile.screenshot({ path: output + '/mobile-multiple-fixture.png' });
    await close(mobile);
    await mobile.locator('#q').fill('Paraisópolis');
    await mobile.locator('#q').press('ArrowDown');
    assert.equal(await mobile.evaluate(()=>document.activeElement?.closest('#search-suggestions')!==null),true);
    await mobile.keyboard.press('Escape');
    assert.equal(await mobile.locator('#search-suggestions').isVisible(),false);
    assert.equal(await mobile.locator('#q').evaluate(node=>node===document.activeElement),true);
    await mobile.locator('#q').fill('Rocinha'); await mobile.locator('#clear-all').focus();
    assert.equal(await mobile.locator('#search-suggestions').isVisible(),false);
    checks.push('Mobile sem overflow: mapa e ficha acessíveis por abas, sugestões por teclado, Escape e blur.');
    assert.deepEqual(errors,[]);
    await writeFile(output + '/certificate.json', JSON.stringify({ checked_at:new Date().toISOString(),base,checks,pageerrors:errors,fixture:'Somente interceptação local de studies.json; dados públicos preservados.' },null,2));
  } finally { await browser.close(); }
});
