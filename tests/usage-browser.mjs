/** Browser integration under the public origin, with collection intercepted (zero production writes). */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.env.CEFAVELA_PLAYWRIGHT).href);
const local=process.env.CEFAVELA_BASE_URL || 'http://127.0.0.1:8798/';
const base='https://adirson52.github.io/cefavela-research/';
const endpoint='https://preditor-fcu-master.vercel.app/api/collect-research';
const out=process.env.CEFAVELA_QA_OUTPUT || 'test-results/usage-browser';
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const report={ok:false,productionWrites:0,at:new Date().toISOString(),checks:[]};
async function context(options={}) {
  const ctx=await browser.newContext({locale:'pt-BR',viewport:{width:390,height:844},...options});
  const packets=[];
  await ctx.route(base+'**',async route=>{
    const url=new URL(route.request().url());
    const response=await ctx.request.get(local+url.pathname.replace('/cefavela-research/','')+url.search);
    await route.fulfill({response});
  });
  await ctx.route(endpoint,async route=>{
    const headers={'Access-Control-Allow-Origin':'https://adirson52.github.io','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'};
    if(route.request().method()==='OPTIONS') return route.fulfill({status:204,headers});
    packets.push(route.request().postDataJSON());
    await route.fulfill({status:202,contentType:'application/json',headers,body:'{"accepted":true}'});
  });
  return {ctx,packets};
}
try {
  const {ctx,packets}=await context();const page=await ctx.newPage();
  await page.goto(base);await page.waitForFunction(()=>document.body.dataset.state==='ready');
  await page.waitForTimeout(100);
  assert.ok(packets.some(p=>p.event_name==='page_view'));
  assert.ok(packets.some(p=>p.event_name==='session_start'));
  const secret='private-typed-test@example.invalid';
  await page.locator('#q').fill(secret);await page.waitForTimeout(1300);
  assert.ok(packets.some(p=>p.event_name==='search'&&p.properties.has_query));
  assert.ok(!JSON.stringify(packets).includes(secret));
  report.checks.push('Page/session/search collected without typed content');
  await page.locator('#clear-all').click();
  await page.locator('#results button[data-study-id]').first().click();
  await page.waitForTimeout(150);
  assert.ok(packets.some(p=>p.event_name==='study_open'));
  await page.evaluate(()=>document.addEventListener('click',e=>{if(e.target.closest('#study-content a'))e.preventDefault();},true));
  await page.locator('#study-content a').first().click();await page.waitForTimeout(150);
  assert.ok(packets.some(p=>p.event_name==='outbound_click'));
  report.checks.push('Study opening and source clicks collected');
  await page.locator('[data-close-study]').click();
  await page.locator('#preferences-menu>summary').click();
  await page.locator('#language-preference').selectOption('en');
  await page.locator('#theme-preference').selectOption('dark');await page.waitForTimeout(150);
  assert.ok(packets.some(p=>p.event_name==='language_change'&&p.properties.language==='en'));
  assert.ok(packets.some(p=>p.event_name==='theme_change'&&p.properties.theme==='dark'));
  await page.locator('#usage-consent').uncheck();
  const disabledCount=packets.length;
  await page.locator('#language-preference').selectOption('es');await page.waitForTimeout(150);
  assert.equal(packets.length,disabledCount);
  await page.reload();await page.waitForFunction(()=>document.body.dataset.state==='ready');await page.waitForTimeout(100);
  assert.equal(packets.length,disabledCount);
  report.checks.push('Language/theme events and persistent opt-out');
  report.packets=packets.map(p=>({name:p.event_name,properties:p.properties}));
  await ctx.close();
  for(const key of ['globalPrivacyControl','doNotTrack']) {
    const setup=await context();
    await setup.ctx.addInitScript(({key})=>Object.defineProperty(Navigator.prototype,key,{get:()=>key==='doNotTrack'?'1':true,configurable:true}),{key});
    const p=await setup.ctx.newPage();await p.goto(base);await p.waitForFunction(()=>document.body.dataset.state==='ready');
    await p.locator('#q').fill('Rocinha');await p.waitForTimeout(1300);
    assert.equal(setup.packets.length,0);
    report.checks.push(key+' sends zero events');await setup.ctx.close();
  }
  report.ok=true;
} catch(error) {report.error=error.stack;process.exitCode=1;}
finally {await fs.writeFile(path.join(out,'usage-browser.json'),JSON.stringify(report,null,2));await browser.close();}
console.log(JSON.stringify({ok:report.ok,checks:report.checks,productionWrites:0,error:report.error}));
