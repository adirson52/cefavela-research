import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8').replace(/^\uFEFF/,''));
const studies=read('studies.json');
const norm=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const safeURL=s=>{try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password;}catch{return false;}};
const unique=(xs,label)=>assert.equal(new Set(xs).size,xs.length,`${label}: valores duplicados`);

test('o acervo público contém pelo menos 1.000 estudos conferidos, sem candidatos pendentes',()=>{
  assert.ok(Array.isArray(studies));
  const checked=studies.filter(s=>s.bibliographic_status==='Conferido na fonte');
  assert.ok(checked.length>=1000,`Apenas ${checked.length} estudos conferidos`);
  assert.equal(checked.length,studies.length,'Candidatos não validados não podem ser apresentados como acervo conferido');
});

test('identificadores, DOIs e títulos normalizados não se repetem',()=>{
  unique(studies.map(s=>s.id),'id');
  unique(studies.filter(s=>s.doi).map(s=>s.doi.trim().toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//,'')),'DOI');
  unique(studies.map(s=>norm(s.title)),'título normalizado');
});

test('cada estudo tem autoria completa da fonte, síntese, tipo, classificação e validação rastreável',()=>{
  for(const s of studies){
    const check=(v,k)=>assert.ok(v,`${s.id}: ${k}`);
    for(const key of ['id','title','authors','theme','subtheme','publication_type','summary','bibliographic_source','territory_status'])check(typeof s[key]==='string'&&s[key].trim(),key);
    check(!/\bet\s+al\b/i.test(s.authors),'autoria truncada');
    check(Array.isArray(s.authors_full)&&s.authors_full.length>0&&s.authors_full.every(a=>typeof a==='string'&&a.trim()),'authors_full');
    check(Number.isInteger(s.year)&&s.year>=1800&&s.year<=new Date().getFullYear(),'ano');
    check(s.summary.length>=50,'síntese insuficiente');
    check(safeURL(s.url),'url original');
    check(safeURL(s.validation?.source_url),'fonte da validação');
    check(s.validation?.method&&s.validation?.checked_at,'método/data da validação');
    check(Array.isArray(s.territories)&&s.territories.length>0,'relações territoriais explícitas');
    check(Array.isArray(s.related_versions),'versões relacionadas');
    check(typeof s.doi==='string'&&/^10\.\d{4,9}\/\S+$/i.test(s.doi),'DOI obrigatório na edição v2');
    check(safeURL(s.original_url)&&s.original_url.startsWith('https://'),'link original HTTPS obrigatório');
  }
  assert.ok(!JSON.stringify(studies).includes('\uFFFD'),'Há caracteres corrompidos no acervo');
});

test('abordagens e coleção institucional têm evidências separadas, sem confundir validação com revisão formal',()=>{
  const approaches=new Set(['Quantitativa','Qualitativa','Métodos mistos','Não identificada','Não se aplica']);
  for(const s of studies){
    assert.ok(approaches.has(s.research_approach),`${s.id}: abordagem inválida`);
    assert.ok(Array.isArray(s.research_design),`${s.id}: desenho`);
    assert.ok(Array.isArray(s.themes)&&s.themes.includes(s.theme),`${s.id}: tema principal`);
    assert.ok(s.atlas_status&&s.review_status,`${s.id}: estados científicos separados`);
    assert.ok(s.method_evidence&&typeof s.method_evidence==='object',`${s.id}: evidência de método`);
    if(!['Não identificada','Não se aplica'].includes(s.research_approach)){
      assert.ok(safeURL(s.method_evidence.source_url),`${s.id}: fonte do método`);
      assert.ok(s.method_evidence.excerpt?.trim().length>=10,`${s.id}: trecho do método`);
    }
    const c=s.collection?.cefavela;
    assert.ok(c&&['confirmed','candidate','not_assessed'].includes(c.status),`${s.id}: vínculo institucional`);
    if(c.status==='confirmed')assert.ok(safeURL(c.evidence_url)&&c.note?.length>=20,`${s.id}: vínculo sem evidência`);
  }
});

test('a abrangência usa níveis explícitos e cada vínculo tem evidência documental',()=>{
  const scopes=new Set(['Nacional','Regional','Estadual','Metropolitana','Municipal','FCU específica','Múltiplas FCUs','Abrangência indeterminada']);
  const levels=new Set(['national','regional','state','metropolitan','municipality','fcu','undetermined']);
  for(const s of studies){
    assert.ok(scopes.has(s.scope),`${s.id}: abrangência ${s.scope}`);
    for(const t of s.territories??[]){
      assert.ok(levels.has(t.level),`${s.id}: nível territorial`);
      if(t.level==='undetermined')continue;
      assert.ok(safeURL(t.evidence_url),`${s.id}: evidência URL`);
      assert.ok(typeof t.evidence_excerpt==='string'&&t.evidence_excerpt.trim().length>=15,`${s.id}: evidência textual`);
      assert.ok(['title','abstract','full_text','methods','repository_record'].includes(t.evidence_kind),`${s.id}: evidência não pode vir da afiliação`);
    }
  }
});

test('o catálogo nacional contém todas as UFs e códigos oficiais únicos',()=>{
  const t=read('data/territories.json');
  assert.equal(t.states.length,27);
  assert.ok(t.municipalities.length>=5570,'catálogo municipal nacional incompleto');
  assert.ok(t.fcus.length>=10000,'catálogo nacional de FCUs incompleto');
  for(const [name,rows] of Object.entries({states:t.states,municipalities:t.municipalities,fcus:t.fcus})){
    unique(rows.map(r=>r.id),name);
    for(const row of rows){
      assert.equal(typeof row.id,'string');
      assert.ok(row.name&&row.uf,`${name} ${row.id}: nome/UF`);
      assert.ok(row.bbox?.length===4&&row.bbox.every(Number.isFinite),`${name} ${row.id}: bbox`);
      const [w,s,e,n]=row.bbox;assert.ok(w<=e&&s<=n,`${name} ${row.id}: bbox invertida`);
    }
  }
});

test('as associações municipais e de FCU referenciam o catálogo oficial e municípios consistentes',()=>{
  const t=read('data/territories.json');
  const cities=new Map(t.municipalities.map(r=>[r.id,r]));
  const fcus=new Map(t.fcus.map(r=>[r.id,r]));
  for(const f of t.fcus){assert.ok(cities.has(f.municipality_id),`FCU ${f.id}: município órfão`);assert.equal(cities.get(f.municipality_id).uf,f.uf);}
  for(const s of studies){
    unique(s.municipality_ids,`${s.id}: municípios`);unique(s.fcu_ids,`${s.id}: FCUs`);
    for(const id of s.municipality_ids)assert.ok(cities.has(id),`${s.id}: município desconhecido ${id}`);
    for(const id of s.fcu_ids){
      const f=fcus.get(id);assert.ok(f,`${s.id}: FCU desconhecida ${id}`);
      assert.ok(s.municipality_ids.includes(f.municipality_id),`${s.id}: FCU fora dos municípios associados`);
      assert.ok(s.territories.some(r=>r.fcu_id===id&&r.municipality_id===f.municipality_id&&r.level==='fcu'),`${s.id}: FCU sem evidência própria`);
    }
    for(const r of s.territories??[]){
      if(r.municipality_id){assert.ok(cities.has(r.municipality_id));if(r.uf)assert.equal(cities.get(r.municipality_id).uf,r.uf);}
      if(r.fcu_id){assert.ok(fcus.has(r.fcu_id));assert.equal(fcus.get(r.fcu_id).municipality_id,r.municipality_id);}
    }
  }
});

test('Rocinha tem vínculo documental e complexos não são convertidos em uma FCU por semelhança de nome',()=>{
  const study=studies.find(s=>s.doi==='10.1590/0101-6628.035');
  assert.ok(study,'Estudo participativo do PAC não integrado');
  assert.ok(study.fcu_ids.includes('33045570053'),'Rocinha pesquisada e comprovada deve ser vinculada');
  assert.ok(!study.fcu_ids.includes('33045570252'),'Complexo do Alemão não equivale automaticamente ao Morro do Alemão');
  assert.ok(!study.fcu_ids.includes('33045571089'),'Manguinhos não equivale automaticamente a Vitória de Manguinhos');
  const crossCity=studies.find(s=>s.doi==='10.3390/geographies6020058');
  if(crossCity){assert.ok(crossCity.fcu_ids.includes('33045570722'));assert.ok(!crossCity.fcu_ids.includes('33041440011'),'Santa Luzia de outra cidade não pode ser associada');}
});

test('cada geometria catalogada é um polígono local e os arquivos estão íntegros',()=>{
  const t=read('data/territories.json');
  const paths=new Set(['data/brazil-states.geojson',...t.municipalities.flatMap(m=>[m.geometry_path,m.fcu_path]).filter(Boolean)]);
  const ids={state:new Set(),municipality:new Set(),fcu:new Set()};
  for(const p of paths){
    assert.ok(!p.includes('..')&&!/^(https?:|\/|[A-Z]:)/i.test(p),`path não local ${p}`);
    const collection=read(p);assert.equal(collection.type,'FeatureCollection');
    const kind=p.includes('/fcus/')?'fcu':p.includes('/municipalities/')?'municipality':'state';
    for(const f of collection.features){
      assert.equal(f.type,'Feature');assert.ok(['Polygon','MultiPolygon'].includes(f.geometry?.type),`${p}: geometria incorreta`);
      assert.equal(typeof f.properties.id,'string');assert.ok(!ids[kind].has(f.properties.id),`${p}: polígono duplicado`);ids[kind].add(f.properties.id);
      assert.ok(f.geometry.coordinates.length>0,`${p}: vazio`);
    }
  }
  assert.equal(ids.state.size,t.states.length);assert.equal(ids.municipality.size,t.municipalities.length);assert.equal(ids.fcu.size,t.fcus.length);
});

test('revisão territorial conserva decisões rastreáveis e distingue múltiplas FCUs de complexos inteiros',()=>{
  const review=read('data/territorial-review.json');
  assert.equal(review.summary.total,review.decisions.length);
  unique(review.decisions.map(d=>d.id),'decisão territorial');
  assert.equal(review.summary.errors,0);
  assert.equal(review.summary.missing_decisions,0);
  for(const s of studies.filter(s=>s.territorial_review)){
    const r=s.territorial_review;
    assert.equal(typeof r.mapping_complete,'boolean',`${s.id}: completude explícita`);
    assert.ok(safeURL(r.source_url)&&r.source_url.startsWith('https://'),`${s.id}: fonte da revisão`);
    assert.match(r.source_sha256,/^[a-f0-9]{64}$/);
    assert.ok(r.note?.length>=20,`${s.id}: decisão individual`);
    for(const source of r.supporting_sources||[]){assert.ok(safeURL(source.url));assert.match(source.sha256,/^[a-f0-9]{64}$/);}
  }
  const food=studies.find(s=>s.doi==='10.1371/journal.pgph.0005406');
  assert.equal(food.fcu_ids.length,8,'Figura 2 tem oito correspondências seguras, não todas as comunidades do complexo');
  assert.equal(food.territorial_review.mapping_complete,false);
  assert.ok(food.territorial_review.supporting_sources.some(s=>s.url.includes('.g002')),'Figura examinada precisa permanecer citável');
  const journalism=studies.find(s=>s.doi==='10.5007/1984-6924.2026.e109073');
  assert.ok(journalism.fcu_ids.includes('33045570109'),'Parque União foi pesquisado');
  assert.ok(!journalism.fcu_ids.includes('33045570077'),'Residência do jornalista no Vidigal não comprova território pesquisado');
});

test('seguimento municipal preserva a revisão anterior e publica somente vínculos conferidos',()=>{
  const followup=read('data/municipal-followup.json');
  const prior=read('data/territorial-review.json');
  const summary=followup.summary;
  assert.equal(summary.target_count,462);
  assert.equal(summary.valid_decisions,462);
  assert.equal(summary.decisions,462);
  assert.equal(summary.missing_decisions,0);
  assert.deepEqual(summary.extra_decisions,[]);
  assert.equal(summary.errors,0);
  assert.equal(summary.links_pending_second_ai_check,0);
  assert.equal(summary.applied,true);
  unique(followup.decisions.map(d=>d.id),'seguimento municipal');
  const old=new Map(prior.decisions.map(d=>[d.id,d]));
  const current=new Map(studies.map(s=>[s.id,s]));
  for(const decision of followup.decisions){
    const s=current.get(decision.id);
    assert.ok(s,`${decision.id}: estudo preservado`);
    const revisions=[s.territorial_review,...s.territorial_review_history];
    const followed=revisions.find(r=>r.round===followup.edition);
    assert.ok(followed,'A decisão histórica deve permanecer acessível após novas revisões');
    assert.equal(followed.mapping_complete,decision.mapping_complete);
    const history=revisions.find(r=>r.round===prior.edition);
    assert.ok(history,'A decisão original deve ser preservada');
    assert.equal(history.round,prior.edition);
    assert.equal(history.source_sha256,old.get(s.id).source_sha256);
    assert.equal(history.note,old.get(s.id).note);
    assert.ok(decision.followup_action.length>=15);
    assert.equal(typeof decision.new_source_consulted,'boolean');
    if(decision.reading_level==='previous_evidence_only'){
      assert.equal(decision.new_source_consulted,false);
      assert.equal(decision.added_fcu_ids.length,0);
    }
    for(const id of decision.added_fcu_ids)assert.ok(s.fcu_ids.includes(id));
  }
  for(const d of prior.decisions){
    for(const id of d.added_fcu_ids)assert.ok(current.get(d.id).fcu_ids.includes(id),'vínculo anterior preservado');
  }
  const historical=studies.filter(s=>old.has(s.id));
  assert.equal(summary.after.study_fcu_links,historical.reduce((n,s)=>n+s.fcu_ids.length,0));
  assert.equal(summary.after.studies_with_fcu,historical.filter(s=>s.fcu_ids.length).length);
  assert.equal(summary.after.multiple_fcu_studies,historical.filter(s=>s.fcu_ids.length>1).length);
  assert.equal(summary.after.fcus,new Set(historical.flatMap(s=>s.fcu_ids)).size);
  assert.equal(summary.municipality_without_fcu_after,historical.filter(s=>s.municipality_ids.length&&!s.fcu_ids.length).length);
  const metropolitan=studies.find(s=>s.doi==='10.20336/rbs.477');
  assert.equal(metropolitan.scope,'Metropolitana');
  assert.deepEqual(metropolitan.municipality_ids,[],'região metropolitana não comprova o município capital');
  assert.deepEqual(metropolitan.fcu_ids,[]);
  assert.equal(metropolitan.territories[0].level,'metropolitan');
  assert.equal(metropolitan.territorial_review.outcome,'correction');
});

test('busca e triagem distinguem candidatos únicos, decisões sobrepostas e acervo publicado',()=>{
  const d=read('data/discovery-status.json');
  assert.equal(d.operational_candidates,23222);
  assert.equal(d.individually_screened_unique,d.prior_screening_unique+d.expansion_decisions-d.overlapping_decisions);
  assert.equal(d.not_individually_screened+d.individually_screened_unique,d.operational_candidates);
  assert.equal(Object.values(d.latest_outcomes).reduce((a,b)=>a+b,0),d.individually_screened_unique);
  assert.equal(d.latest_outcomes.included,studies.length);
  assert.equal(d.published_studies,studies.length);
  assert.equal(d.formal_review_complete,false);
});

test('rodada de dezembro conserva ano editorial, autoria e homônimos territoriais conferidos',()=>{
  const get=doi=>{const s=studies.find(s=>s.doi===doi);assert.ok(s,doi);return s;};
  assert.equal(get('10.11606/d.3.2017.tde-29032017-081243').year,2010);
  const compost=get('10.5281/zenodo.18235116');
  assert.equal(compost.year,2025);
  assert.deepEqual(compost.authors_full,['Sicilia Maria Pereira de Sousa','Ozângela de Arruda Silva']);
  const natal=get('10.21680/978-65-5569-712-4');
  assert.deepEqual(natal.municipality_ids,['2408102']);
  assert.deepEqual(new Set(natal.fcu_ids),new Set(['24081020044','24081020045']));
  assert.deepEqual(get('10.11606/d.8.2024.tde-14052024-140955').fcu_ids,[]);
  assert.equal(get('10.11606/003327599').publication_type,'Trabalho de conclusão de curso');
  assert.ok(!studies.some(s=>s.doi==='10.19179/2319-0868.800'));
});
