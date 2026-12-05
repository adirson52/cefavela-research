import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import fs from 'node:fs/promises';
const {chromium}=await import(pathToFileURL(process.env.CEFAVELA_PLAYWRIGHT).href);
const base=process.env.CEFAVELA_BASE_URL||'http://127.0.0.1:8798/';
const browser=await chromium.launch({channel:'msedge',headless:true});
const page=await browser.newPage();
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try {
  assert.equal((await page.goto(base)).status(),200);
  await page.waitForFunction(()=>document.body.dataset.state==='ready');
  const data=await(await page.request.get(base+'studies.json')).json();
  const study=data.find(s=>s.doi==='10.64729/an.acervo.v36i1.1875');
  assert.equal(study.original_url,'https://doi.org/'+study.doi);
  for(const width of [1440,390]) {
    await page.setViewportSize({width,height:900});
    await page.locator('#q').fill(study.title);
    await page.locator(`#results button[data-study-id="${study.id}"]`).first().click();
    const primary=page.locator('#study-content a.button.primary');
    assert.equal(await primary.getAttribute('href'),study.access_url);
    assert.equal(await primary.innerText(),'Ver no ResearchGate');
    assert.ok(await page.locator('#study-content').innerText().then(t=>t.includes('página de manutenção')));
    assert.equal(await page.locator('#study-content a').filter({hasText:'Resolver DOI'}).getAttribute('href'),study.original_url);
    await page.locator('[data-close-study]').click();
  }
  assert.deepEqual(errors,[]);
  const report={ok:true,base,doi:study.doi,widths:[1440,390],original:study.original_url,alternative:study.access_url,errors};
  if(process.env.CEFAVELA_ACCESS_REPORT)await fs.writeFile(process.env.CEFAVELA_ACCESS_REPORT,JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
} finally {await browser.close();}
