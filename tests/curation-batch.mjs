/** Exercise every new reference through the actual search, detail and map. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.env.CEFAVELA_PLAYWRIGHT).href);
const base=(process.env.CEFAVELA_BASE_URL||'http://127.0.0.1:8798/').replace(/\/?$/,'/');
const out=path.resolve(process.env.CEFAVELA_QA_OUTPUT||'test-results/curation');
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const report={base,checkedAt:new Date().toISOString(),checks:[],errors:[],ok:false};
page.on('pageerror',error=>report.errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')report.errors.push(message.text());});
const ready=()=>page.waitForFunction(()=>CefavelaResearch.getState().status==='ready'&&CefavelaResearch.getState().geometry.status==='ready');
try{
  assert.equal((await page.goto(base)).status(),200);await ready();
  const studies=await(await page.request.get(base+'studies.json')).json();
  const batchFile=process.env.CEFAVELA_CURATION_ROUND||'2026-12-05-lote30.json';
  const batch=await(await page.request.get(base+'data/curation-rounds/'+batchFile)).json();
  const included=batch.decisions.filter(d=>d.outcome==='ready');
  assert.equal(included.length,batch.new_inclusions);
  for(const decision of included){
    const study=studies.find(s=>s.doi===decision.doi);assert.ok(study);
    await page.locator('#clear-all').click();
    if(!await page.locator('#advanced-filters').evaluate(el=>el.open))await page.locator('#advanced-filters>summary').click();
    await page.locator('#period').selectOption('all');
    await page.locator('#q').fill(study.title);
    await page.waitForFunction(id=>CefavelaResearch.getState().resultIds.length===1&&CefavelaResearch.getState().resultIds[0]===id,study.id);
    await page.locator(`#results button[data-study-id="${study.id}"]`).first().click();await ready();
    const state=await page.evaluate(()=>CefavelaResearch.getState());
    assert.equal(state.selectedStudy.id,study.id);
    // A publication may have FCUs in one city and municipal evidence in another.
    const citiesWithFCUs=new Set(study.territories.filter(t=>t.level==='fcu'&&t.fcu_id).map(t=>t.municipality_id));
    const expectedTargets=study.fcu_ids.length+study.municipality_ids.filter(id=>!citiesWithFCUs.has(id)).length;
    assert.equal(state.geometry.targetCount,expectedTargets);
    assert.equal(state.geometry.mappedCount,state.geometry.targetCount);
    assert.equal(state.geometry.partial,!study.territorial_review.mapping_complete);
    assert.ok(await page.locator('#study-content a').evaluateAll((links,url)=>links.some(link=>link.href===url),study.original_url));
    report.checks.push({doi:study.doi,mapped:state.geometry.mappedCount,partial:state.geometry.partial});
    if(study.fcu_ids.length===8)await page.screenshot({path:path.join(out,'oito-favelas.png'),fullPage:true});
    await page.locator('[data-close-study]').click();await ready();
  }
  assert.deepEqual(report.errors,[]);report.ok=true;
}catch(error){report.error=error.stack;process.exitCode=1;console.error(error.stack);}
finally{await fs.writeFile(path.join(out,'curation-browser.json'),JSON.stringify(report,null,2));await browser.close();console.log(JSON.stringify({ok:report.ok,checks:report.checks.length,errors:report.errors}));}
