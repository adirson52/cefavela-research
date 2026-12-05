/** Prove newly curated many-to-many associations in the real public interface. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.CEFAVELA_PLAYWRIGHT?pathToFileURL(process.env.CEFAVELA_PLAYWRIGHT).href:'playwright');
const base=(process.env.CEFAVELA_BASE_URL||'http://127.0.0.1:8798/').replace(/\/?$/,'/');
const output=path.resolve(process.env.CEFAVELA_QA_OUTPUT||'test-results/municipal-followup');
await fs.mkdir(output,{recursive:true});
const report={base,checkedAt:new Date().toISOString(),checks:[],pageErrors:[],consoleErrors:[],failedOwnResponses:[],ok:false};
const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})});
const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
page.on('pageerror',e=>report.pageErrors.push(e.message));
page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)report.failedOwnResponses.push({url:r.url(),status:r.status()});});
const state=()=>page.evaluate(()=>CefavelaResearch.getState());
const ready=()=>page.waitForFunction(()=>document.body.dataset.state==='ready'&&CefavelaResearch.getState().geometry.status==='ready');
const check=(name,info={})=>{report.checks.push({name,...info});console.log('PASS '+name);};
async function allYears(){
  if(!await page.locator('#advanced-filters').evaluate(el=>el.open))await page.locator('#advanced-filters>summary').click();
  await page.locator('#period').selectOption('all');
}
async function download(button,name){
  if(!await page.locator(button).isVisible())await page.locator('.export-menu summary').click();
  const [item]=await Promise.all([page.waitForEvent('download'),page.locator(button).click()]);
  const dest=path.join(output,name);await item.saveAs(dest);return fs.readFile(dest,'utf8');
}
try{
  assert.equal((await page.goto(base)).status(),200);await ready();
  const studies=await(await page.request.get(base+'studies.json')).json();
  const followup=await(await page.request.get(base+'data/municipal-followup.json')).json();
  const discovery=await(await page.request.get(base+'data/discovery-status.json')).json();
  assert.equal(followup.summary.valid_decisions,462);
  assert.ok(discovery.individually_screened_unique>=1489);
  assert.equal(discovery.published_studies,studies.length);
  const multi=followup.decisions.filter(d=>d.added_fcu_ids.length>1).sort((a,b)=>b.added_fcu_ids.length-a.added_fcu_ids.length)[0];
  assert.ok(multi,'Esta edição deve conter ao menos um novo estudo com múltiplas FCUs comprovadas');
  const study=studies.find(s=>s.id===multi.id);
  await allYears();
  await page.locator('#q').fill(study.title);
  await page.locator(`#search-suggestions [data-study-id="${study.id}"]`).click();await ready();
  const mapped=await state();
  assert.equal(mapped.selectedStudy.id,study.id);
  assert.deepEqual(new Set(mapped.selectedStudy.fcuIds),new Set(study.fcu_ids));
  assert.equal(mapped.geometry.targetCount,study.fcu_ids.length);
  assert.equal(mapped.geometry.mappedCount,study.fcu_ids.length);
  assert.equal(mapped.geometry.partial,!multi.mapping_complete);
  assert.equal(await page.locator('#map path[data-territory-level="fcu"]').count(),study.fcu_ids.length);
  assert.equal(await page.locator('[data-study-focus^="fcu:"]').count(),study.fcu_ids.length);
  await page.screenshot({path:path.join(output,'new-multiple-fcus.png'),fullPage:true});
  check('Novo estudo abre todos os seus vínculos comprovados, com completude explícita',{doi:study.doi,fcus:study.fcu_ids.length});
  await page.locator('[data-study-focus^="fcu:"]').first().click();await ready();
  assert.ok((await state()).selectedStudy.focus);
  await page.locator('#view-study-territories').click();await ready();
  assert.equal((await state()).selectedStudy.focus,null);
  check('Foco em uma favela retorna ao conjunto completo do estudo');
  await page.locator('[data-close-study]').click();
  await page.locator('#clear-all').click();
  await allYears();
  await page.locator('#q').fill(study.title);
  await page.waitForFunction(id=>CefavelaResearch.getState().resultIds.length===1&&CefavelaResearch.getState().resultIds[0]===id,study.id);
  const exported=JSON.parse(await download('#export-json','new-study.json'));
  assert.equal(exported.length,1);
  assert.deepEqual(exported[0].fcu_ids,study.fcu_ids);
  assert.deepEqual(exported[0].territorial_review_history,study.territorial_review_history);
  const csv=await download('#export-csv','new-study.csv');
  for(const id of study.fcu_ids)assert.ok(csv.includes(id));
  check('CSV e JSON exportam todos os novos vínculos e preservam histórico documental');
  await page.locator('#q').fill('');
  if(!await page.locator('#advanced-filters').evaluate(el=>el.open))await page.locator('#advanced-filters>summary').click();
  const first=study.territories.find(t=>t.level==='fcu');
  await page.locator('#uf').selectOption(first.uf);await ready();
  await page.locator('#municipality').selectOption(first.municipality_id);await ready();
  await page.locator('#fcu').selectOption(first.fcu_id);await ready();
  assert.ok((await state()).resultIds.includes(study.id));
  const expected=studies.filter(s=>s.fcu_ids.includes(first.fcu_id)).map(s=>s.id);
  assert.deepEqual(new Set((await state()).resultIds),new Set(expected));
  check('Selecionar a FCU recupera o novo trabalho e todos os demais vínculos daquele território',{fcu:first.fcu_id,count:expected.length});
  await page.setViewportSize({width:390,height:844});await ready();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.screenshot({path:path.join(output,'new-fcu-mobile.png'),fullPage:true});
  assert.deepEqual(report.pageErrors,[]);assert.deepEqual(report.consoleErrors,[]);assert.deepEqual(report.failedOwnResponses,[]);
  check('Consulta territorial mobile carrega sem transbordamento, falhas próprias ou erros de console');
  report.ok=true;
}finally{
  await fs.writeFile(path.join(output,'browser-report.json'),JSON.stringify(report,null,2));
  await browser.close();
}
