import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {createStudyLocales} from '../assets/study-locales.js';

const digest=summary=>createHash('sha256').update(summary).digest('hex');
const source=new Map(JSON.parse(fs.readFileSync(new URL('../studies.json',import.meta.url))).map(s=>[s.id,s.summary]));

for(const language of ['en','es']) test(language+' sidecar validates versioned translations independently of later curation',()=>{
  const file=JSON.parse(fs.readFileSync(new URL('../data/locales/'+language+'/summaries.json',import.meta.url)));
  assert.equal(file.language,language);
  assert.match(file.source_sha256,/^[a-f0-9]{64}$/);
  assert.match(file.method,/automatic assistance translation/i);
  assert.ok(Object.keys(file.summaries).length);
  assert.deepEqual(Object.keys(file.summary_sha256).sort(),Object.keys(file.summaries).sort());
  for(const [id,translated] of Object.entries(file.summaries)) {
    assert.match(file.summary_sha256[id],/^[a-f0-9]{64}$/,id);
    assert.ok(typeof translated==='string' && translated.trim(),id);
    assert.ok(!/XQZ\s*\d|XPN\d|947520\d|\uFFFD/.test(translated),id);
    const original=source.get(id);
    if(original && digest(original)===file.summary_sha256[id]) {
      assert.ok(translated.length>=original.length*.55,id+': possible truncated summary');
    }
  }
});

test('new, revised and unversioned summaries remain in Portuguese while unaffected records still translate',async()=>{
  const original='Síntese em português';
  const file={language:'en',source_sha256:'0'.repeat(64),summaries:{one:'Translated',two:'Obsolete',three:'Unversioned'},
    summary_sha256:{one:digest(original),two:digest(original)}};
  const service=createStudyLocales(async()=>({ok:true,json:async()=>file}));
  const unchanged={id:'one',summary:original};
  const changed={id:'two',summary:original+' com correção'};
  const missing={id:'new',summary:'Nova ficha'};
  const unversioned={id:'three',summary:original};
  const ready=new Promise(resolve=>service.select('en',()=>{
    if(!service.summary(unchanged).loading && !service.summary(changed).loading)resolve();
  }));
  await ready;
  assert.equal(service.summary(unchanged).translation,'Translated');
  for(const study of [changed,missing,unversioned]){
    assert.deepEqual(service.summary(study),{original:study.summary,translation:'',loading:false});
  }
  unchanged.summary='Editada depois da verificação';
  assert.equal(service.summary(unchanged).translation,'');
  service.select('pt');
  assert.equal(service.summary(unchanged).loading,false);
});

test('a delayed version check cannot paint a stale language or changed source',async()=>{
  const original='Resumo do estudo';
  const study={id:'one',summary:original};
  let release;
  const service=createStudyLocales(async()=>({ok:true,json:async()=>({
    language:'en',summaries:{one:'Translation'},summary_sha256:{one:digest(original)}
  })}),()=>new Promise(resolve=>{release=resolve;}));
  let updates=0;
  await new Promise(resolve=>service.select('en',()=>{updates++;resolve();}));
  assert.deepEqual(service.summary(study),{original,translation:'',loading:true});
  service.select('pt');
  release(digest(original));await new Promise(resolve=>setImmediate(resolve));
  assert.equal(updates,1);
  assert.deepEqual(service.summary(study),{original,translation:'',loading:false});
  study.summary='Resumo revisado';service.select('en');
  assert.equal(service.summary(study).translation,'');
});

test('a failed Web Crypto check keeps the original and ends the loading state', async()=>{
  const study={id:'one',summary:'Resumo'};
  const file={language:'en',summaries:{one:'Translation'},summary_sha256:{one:digest(study.summary)}};
  const service=createStudyLocales(async()=>({ok:true,json:async()=>file}),async()=>{throw Error('Unavailable');});
  await new Promise(resolve=>service.select('en',()=>{if(!service.summary(study).loading)resolve();}));
  assert.deepEqual(service.summary(study),{original:study.summary,translation:'',loading:false});
});
