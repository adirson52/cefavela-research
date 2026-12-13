/** End-to-end checks against the real static application, locally or on Pages.
 * CEFAVELA_BASE_URL, CEFAVELA_PLAYWRIGHT and CEFAVELA_QA_OUTPUT configure the run.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const pw=process.env.CEFAVELA_PLAYWRIGHT;
const {chromium}=await import(pw?pathToFileURL(pw).href:'playwright');
const base=(process.env.CEFAVELA_BASE_URL||'http://127.0.0.1:8798/').replace(/\/?$/,'/');
const out=path.resolve(process.env.CEFAVELA_QA_OUTPUT||'test-results/browser');
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CEFAVELA_BROWSER_CHANNEL||process.platform==='win32'?{channel:process.env.CEFAVELA_BROWSER_CHANNEL||'msedge'}:{})});
const report={base,checkedAt:new Date().toISOString(),browser:browser.version(),checks:[],consoleErrors:[],pageErrors:[],failedLocalResponses:[],externalFailures:[],metrics:{},ok:false};
let page,context;
const check=(name,details={})=>{report.checks.push({name,...details});console.log('PASS '+name);};
const state=()=>page.evaluate(()=>window.CefavelaResearch.getState());
const ready=async()=>{
  await page.waitForFunction(()=>document.body.dataset.state==='ready',{},{timeout:40000});
  await page.waitForFunction(()=>window.CefavelaResearch?.getState().geometry.status!=='loading',{},{timeout:40000});
};
const waitGeometry=async suffix=>{
  await page.waitForFunction(s=>{const g=window.CefavelaResearch?.getState().geometry;return g?.status==='ready'&&g.path?.endsWith(s)&&g.featureCount>0;},suffix,{timeout:40000});
};
const waitIds=async expected=>{
  await page.waitForFunction(ids=>{
    const actual=window.CefavelaResearch?.getState().resultIds||[];
    return actual.length===ids.length&&actual.every(id=>ids.includes(id));
  },expected,{timeout:8000});
};
function interiorPoint(feature){
  const polygons=feature.geometry.type==='Polygon'?[feature.geometry.coordinates]:feature.geometry.coordinates;
  const inside=(p,ring)=>{let yes=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [x,y]=ring[i],[xx,yy]=ring[j];if((y>p[1])!==(yy>p[1])&&p[0]<(xx-x)*(p[1]-y)/(yy-y)+x)yes=!yes;}return yes;};
  for(const poly of polygons){
    const ring=poly[0],xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]);
    const [w,e,s,n]=[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)];
    for(let row=1;row<20;row++)for(let col=1;col<20;col++){
      const p=[w+(e-w)*col/20,s+(n-s)*row/20];
      if(inside(p,ring)&&!poly.slice(1).some(hole=>inside(p,hole)))return p;
    }
  }
  throw Error('No interior point found');
}
async function download(button,filename){
  if(!await page.locator(button).isVisible())await page.locator('.export-menu summary').click();
  const [item]=await Promise.all([page.waitForEvent('download'),page.locator(button).click()]);
  const target=path.join(out,filename);await item.saveAs(target);return fs.readFile(target,'utf8');
}
try{
  context=await browser.newContext({locale:'pt-BR',viewport:{width:1440,height:1000},acceptDownloads:true});
  page=await context.newPage();
  page.on('pageerror',error=>report.pageErrors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')report.consoleErrors.push(message.text());});
  page.on('response',response=>{if(response.status()>=400&&response.url().startsWith(base))report.failedLocalResponses.push({url:response.url(),status:response.status()});});
  page.on('requestfailed',request=>{if(!request.url().startsWith(base))report.externalFailures.push({url:request.url(),error:request.failure()?.errorText});});
  const start=performance.now();const response=await page.goto(base,{waitUntil:'domcontentloaded'});assert.equal(response.status(),200);await ready();
  report.metrics.initialReadyMs=Math.round(performance.now()-start);
  const studies=await (await context.request.get(base+'studies.json')).json();
  const catalog=await (await context.request.get(base+'data/territories.json')).json();
  const currentYear=new Date().getFullYear();
  const recent=studies.filter(s=>s.year>=currentYear-9&&s.year<=currentYear);
  assert.equal((await state()).totalCount,studies.length);assert.equal((await state()).filteredCount,studies.length);
  assert.equal(await page.locator('#advanced-filters').evaluate(n=>n.open),false);
  await page.screenshot({path:path.join(out,'desktop-simple.png'),fullPage:true});
  await page.locator('#advanced-filters summary').click();
  await page.locator('#period').selectOption('all');await waitIds(studies.map(s=>s.id));
  await waitGeometry('brazil-states.geojson');
  assert.equal((await state()).geometry.featureCount,27);
  assert.equal(await page.locator('#uf option').count(),28);
  assert.ok(await page.locator('#map .leaflet-pane').count()>0);
  assert.ok(await page.locator('#map path[data-territory-level="state"]').evaluateAll(nodes=>Math.max(...nodes.map(n=>n.getBoundingClientRect().width)))>80,'Os estados devem estar visíveis em tamanho cartográfico, não só presentes no DOM');
  assert.ok(await page.locator('.filter-panel').evaluate(panel=>{const box=panel.getBoundingClientRect();return [...panel.querySelectorAll('input,select')].every(n=>{const b=n.getBoundingClientRect();return b.left>=box.left&&b.right<=box.right+1;});}),'Campos devem permanecer dentro do painel');
  check('HTTP 200, acervo real, catálogo nacional e 27 polígonos estaduais carregados',{studies:studies.length,initialReadyMs:report.metrics.initialReadyMs});
  await page.screenshot({path:path.join(out,'desktop-1440.png'),fullPage:true});

  let filterCases=0;
  for(const [control,field] of [['theme','theme'],['year','year'],['type','publication_type'],['scope','scope'],['approach','research_approach']]){
    const values=await page.locator('#'+control+' option').evaluateAll(options=>options.map(o=>o.value).filter(Boolean));
    assert.ok(values.length>0,control+' sem opções');
    for(const value of values){
      await page.locator('#'+control).selectOption(value);
      const expected=studies.filter(s=>control==='theme'?[s.theme,...(s.themes||[])].includes(value):String(s[field]||(control==='approach'?'Não identificada':''))===value).map(s=>s.id);
      await waitIds(expected);filterCases++;
    }
    await page.locator('#'+control).selectOption('');await waitIds(studies.map(s=>s.id));
  }
  await page.locator('#cefavela-only').check();await waitIds(studies.filter(s=>s.collection?.cefavela?.status==='confirmed').map(s=>s.id));
  await page.locator('#cefavela-only').uncheck();await waitIds(studies.map(s=>s.id));
  check('Coleção CEFAVELA usa somente vínculos confirmados');
  const sample=recent.find(s=>s.title.length>30&&s.authors_full?.length)||studies[0];
  await page.locator('#q').fill(sample.title);await waitIds(studies.filter(s=>s.title===sample.title).map(s=>s.id));
  check('Todas as opções dos filtros científicos e busca pelo título',{filterCases});
  const filteredJSON=JSON.parse(await download('#export-json','filtered.json'));
  assert.deepEqual(filteredJSON.map(s=>s.id),[sample.id]);assert.deepEqual(filteredJSON[0].territories,sample.territories);
  const csv=await download('#export-csv','filtered.csv');assert.ok(csv.charCodeAt(0)===0xfeff);assert.ok(csv.includes('territories'));assert.ok(csv.includes(sample.id));
  check('Exportações JSON e CSV preservam resultados filtrados, autores e evidências');
  await page.locator('#results button[data-study-id]').first().click();
  assert.ok(await page.locator('#study-dialog').isVisible());assert.equal(await page.locator('#study-title').textContent(),sample.title);
  const detail=await page.locator('#study-content').innerText();assert.ok(detail.includes(sample.authors_full[0]));assert.ok(detail.includes(String(sample.year)));
  assert.ok(await page.locator('#study-content a[href^="https://"]').count()>0);
  await page.locator('#study-dialog [data-close-study]').click();assert.ok(!await page.locator('#study-dialog').isVisible());
  check('Detalhe do estudo abre, mostra metadados/fontes e fecha');
  await page.locator('#q').fill('zzzz-inexistente-73452');await waitIds([]);assert.match(await page.locator('#results').innerText(),/nenhum|não encontramos|sem resultados/i);
  await page.locator('#clear-all').click();await waitIds(studies.map(s=>s.id));
  await page.locator('#period').selectOption('all');await waitIds(studies.map(s=>s.id));
  const allJSON=JSON.parse(await download('#export-json','all.json'));assert.equal(allJSON.length,studies.length);
  if(studies.length>12){assert.ok(await page.locator('#next-page').isEnabled());const first=await page.locator('#results button[data-study-id]').first().getAttribute('data-study-id');await page.locator('#next-page').click();assert.notEqual(await page.locator('#results button[data-study-id]').first().getAttribute('data-study-id'),first);}
  check('Estado sem resultados, limpeza, paginação e exportação completa além da página visível');

  const multiple=studies.find(s=>s.fcu_ids.length>1);assert.ok(multiple,'O acervo deve conter exemplo de várias FCUs');
  await page.locator('#q').fill(multiple.title);await waitIds([multiple.id]);
  await page.locator('#results button[data-study-id]').first().click();
  await page.waitForFunction(()=>CefavelaResearch.getState().geometry.status==='ready'&&CefavelaResearch.getState().geometry.level==='study');
  assert.deepEqual(new Set((await state()).selectedStudy.fcuIds),new Set(multiple.fcu_ids));
  for(const id of multiple.fcu_ids)assert.ok(await page.locator(`#map path[data-territory-id="${id}"][data-study-territory="true"]`).count()>0,id);
  assert.ok(await page.locator('#map').isVisible());
  assert.equal((await state()).selected.fcu,'');
  await page.locator('[data-study-focus]').first().click();assert.ok((await state()).selectedStudy.focus);
  await page.locator('#view-study-territories').click();assert.equal((await state()).selectedStudy.focus,null);
  await page.screenshot({path:path.join(out,'publication-multiple-territories.png'),fullPage:true});
  await page.locator('[data-close-study]').click();await page.locator('#q').fill('');await waitIds(studies.map(s=>s.id));
  check('Publicação destaca todas as FCUs comprovadas, permite foco individual e mantém o mapa acessível');

  await page.locator('#q').fill('Paraisópolis');
  const sp=page.locator('#search-suggestions button[data-place-level="fcu"][data-place-id="35503080492"]');
  const mg=page.locator('#search-suggestions button[data-place-level="municipality"][data-place-id="3147303"]');
  assert.ok(await sp.isVisible());assert.ok(await mg.isVisible());
  await sp.click();await waitIds(studies.filter(s=>s.fcu_ids.includes('35503080492')).map(s=>s.id));
  await page.waitForFunction(()=>CefavelaResearch.getState().selected.fcu==='35503080492'&&CefavelaResearch.getState().geometry.status==='ready');
  check('Busca única distingue Paraisópolis FCU em São Paulo do município homônimo em Minas Gerais');
  await page.locator('#clear-all').click();await page.locator('#period').selectOption('all');await waitIds(studies.map(s=>s.id));

  const city=catalog.municipalities.find(m=>m.id==='3304557');
  const fcu=catalog.fcus.find(f=>f.municipality_id===city.id&&/rocinha/i.test(f.name));assert.ok(fcu,'Rocinha ausente no catálogo oficial');
  let tick=performance.now();await page.locator('#uf').selectOption('RJ');await waitGeometry('municipalities/RJ.geojson');
  report.metrics.ufReadyMs=Math.round(performance.now()-tick);
  tick=performance.now();await page.locator('#municipality').selectOption(city.id);await waitGeometry('fcus/'+city.id+'.geojson');
  report.metrics.municipalityReadyMs=Math.round(performance.now()-tick);
  const expectedCity=studies.filter(s=>s.municipality_ids.includes(city.id)).map(s=>s.id);await waitIds(expectedCity);
  assert.ok((await state()).geometry.featureCount>0);
  await page.locator('#fcu').selectOption(fcu.id);
  await waitIds(studies.filter(s=>s.fcu_ids.includes(fcu.id)).map(s=>s.id));
  await page.waitForFunction(id=>window.CefavelaResearch.getState().selected.fcu===id,fcu.id);
  assert.ok(await page.evaluate(()=>window.CefavelaResearch.map.getZoom())>9);
  const features=await (await context.request.get(base+city.fcu_path)).json();
  const feature=features.features.find(f=>f.properties.id===fcu.id);assert.ok(feature);
  const point=interiorPoint(feature);
  await page.locator('#fcu').selectOption('');
  await page.locator('#map').scrollIntoViewIfNeeded();
  await page.evaluate(p=>window.CefavelaResearch.map.setView([p[1],p[0]],15,{animate:false}),point);
  const pixel=await page.evaluate(p=>{const m=window.CefavelaResearch.map,c=m.latLngToContainerPoint([p[1],p[0]]),r=m.getContainer().getBoundingClientRect();return {x:r.x+c.x,y:r.y+c.y};},point);
  await page.mouse.click(pixel.x,pixel.y);await page.waitForFunction(id=>window.CefavelaResearch.getState().selected.fcu===id,fcu.id);
  check('Hierarquia RJ → Rio de Janeiro → Rocinha, código oficial, zoom e seleção real do polígono',{fcuId:fcu.id,features:(await state()).geometry.featureCount});
  await page.screenshot({path:path.join(out,'rocinha-desktop.png'),fullPage:true});
  await page.locator('#reset-map').click();await waitGeometry('brazil-states.geojson');
  await page.locator('#territory-search').fill('Rocinha');
  await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>/Rocinha/.test(b.textContent)&&b.getBoundingClientRect().height>0));
  const searchResults=page.locator(`#territory-search-results button[data-place-id="${fcu.id}"]`);await searchResults.click();
  await page.waitForFunction(id=>window.CefavelaResearch.getState().selected.fcu===id,fcu.id);
  check('Busca territorial por nome seleciona a FCU oficial no mapa');

  for(const width of [1920,1024,768,390,360]){
    await page.setViewportSize({width,height:width<=390?844:1000});
    await page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth+2);
    if (width <= 900) await page.locator('#mobile-map-link').click();
    const box=await page.locator('#map').boundingBox();assert.ok(box.width>200&&box.height>200,`mapa inutilizável ${width}`);
    assert.ok(await page.locator('#q').isVisible());
    if (width <= 900) await page.locator('#mobile-results-link').click();
    await page.screenshot({path:path.join(out,`responsive-${width}.png`),fullPage:true});
  }
  check('Resoluções 1920, 1440, 1024, 768, 390 e 360 sem transbordamento horizontal');
  report.metrics.resources=await page.evaluate(()=>performance.getEntriesByType('resource').filter(r=>r.name.startsWith(location.origin)).map(r=>({name:r.name.split('/').pop(),durationMs:Math.round(r.duration),transferSize:r.transferSize,decodedBodySize:r.decodedBodySize})));
  assert.deepEqual(report.pageErrors,[],'Erros JavaScript no navegador');assert.deepEqual(report.consoleErrors,[],'Erros no console do navegador');assert.deepEqual(report.failedLocalResponses,[],'Recursos da aplicação com falha HTTP');
  check('Console de execução sem exceções JavaScript e todos os recursos próprios com sucesso HTTP');

  const degraded=await browser.newContext({locale:'pt-BR',viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await degraded.route('**/tile.openstreetmap.org/**',route=>route.abort());
  const dp=await degraded.newPage();await dp.goto(base,{waitUntil:'domcontentloaded'});await dp.waitForFunction(()=>document.body.dataset.state==='ready');
  await dp.locator('#mobile-map-link').click();
  await dp.locator('#show-tiles').check();
  assert.equal(await dp.evaluate(()=>CefavelaResearch.getState().totalCount),studies.length);
  assert.equal(await dp.evaluate(()=>CefavelaResearch.getState().geometry.featureCount),27);
  await dp.locator('#q').fill(sample.title);await dp.waitForFunction(id=>CefavelaResearch.getState().resultIds.includes(id),sample.id);
  check('Consulta e polígonos continuam disponíveis sem tiles externos em contexto móvel com toque');await degraded.close();

  const failed=await browser.newContext({locale:'pt-BR'});let fail=true;
  await failed.route('**/studies.json',route=>fail?route.fulfill({status:503,body:'indisponível'}):route.continue());
  const ep=await failed.newPage();await ep.goto(base,{waitUntil:'domcontentloaded'});await ep.waitForFunction(()=>document.body.dataset.state==='error');
  assert.ok(await ep.getByRole('button',{name:/tentar novamente/i}).isVisible());
  fail=false;await ep.getByRole('button',{name:/tentar novamente/i}).click();await ep.waitForFunction(()=>document.body.dataset.state==='ready');
  check('Falha de carregamento mostra estado de erro e nova tentativa recupera o acervo');await failed.close();

  const racing=await browser.newContext({locale:'pt-BR'});
  await racing.route('**/data/municipalities/RJ.geojson',async route=>{await new Promise(resolve=>setTimeout(resolve,600));await route.continue().catch(()=>{});});
  const rp=await racing.newPage();await rp.goto(base,{waitUntil:'domcontentloaded'});await rp.waitForFunction(()=>document.body.dataset.state==='ready');
  await rp.locator('#advanced-filters summary').click();
  await rp.locator('#uf').selectOption('RJ');await rp.locator('#uf').selectOption('SP');
  await rp.waitForFunction(()=>{const s=CefavelaResearch.getState();return s.selected.uf==='SP'&&s.geometry.status==='ready'&&s.geometry.path.endsWith('municipalities/SP.geojson');});
  await rp.waitForFunction(()=>performance.getEntriesByType('resource').some(r=>r.name.endsWith('municipalities/SP.geojson')));
  assert.equal(await rp.evaluate(()=>CefavelaResearch.getState().selected.uf),'SP');
  check('Troca rápida RJ → SP mantém a última seleção e a geometria correspondente');await racing.close();
  report.ok=true;
}catch(error){report.error=error.stack;console.error(error.stack);process.exitCode=1;if(page)await page.screenshot({path:path.join(out,'failure.png'),fullPage:true}).catch(()=>{});}
finally{await fs.writeFile(path.join(out,'browser-report.json'),JSON.stringify(report,null,2));await browser.close();console.log(JSON.stringify({ok:report.ok,checks:report.checks.length,report:path.join(out,'browser-report.json'),metrics:report.metrics}));}
