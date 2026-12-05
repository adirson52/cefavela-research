import test from 'node:test';
import assert from 'node:assert/strict';
import { normalize, queryTokens, filterStudies, territorialMatches, studyTerritories, studyMapTargets, inReviewWindow, REVIEW_START_YEAR, REVIEW_END_YEAR, deduplicateStudies, toCSV } from '../assets/core.js';
import { createSearchIndex, searchSuggestions, remainingQuery } from '../assets/search.js';

test('Pará permanece pesquisável com e sem acento, sem eliminar a preposição em outras consultas',()=>{
  for(const value of ['Pará','Para'])assert.deepEqual(queryTokens(value),['para']);
  assert.deepEqual(queryTokens('saúde no Pará'),['saude','para']);
  assert.deepEqual(queryTokens('saúde no Para'),['saude','para']);
  assert.deepEqual(queryTokens('mapas para Rocinha'),['mapas','rocinha']);
  const index=createSearchIndex([], {states:[{id:'15',uf:'PA',name:'Pará'}],municipalities:[],fcus:[]});
  assert.equal(searchSuggestions(index,'Pará')[0].key,'PA');
});

const catalog = {
  states: [{id:'35',uf:'SP',name:'São Paulo'},{id:'33',uf:'RJ',name:'Rio de Janeiro'}],
  municipalities: [{id:'3550308',uf:'SP',name:'São Paulo'},{id:'3304557',uf:'RJ',name:'Rio de Janeiro'}],
  fcus: [{id:'35001',name:'Esperança',municipality_id:'3550308',uf:'SP'},{id:'33001',name:'Esperança',municipality_id:'3304557',uf:'RJ'}]
};
const studies = [
 {id:'a',title:'Saúde e território',authors:'João Silva; Maria Santos',year:2021,theme:'Saúde',subtheme:'Epidemiologia',keywords:['equidade'],publication_type:'Artigo',scope:'Municipal',municipality_ids:['3550308','3304557'],fcu_ids:[],communities:[],territories:[]},
 {id:'b',title:'Habitação e direitos',authors_full:['Lúcia Costa'],year:2023,theme:'Habitação',publication_type:'Tese',scope:'FCU específica',municipality_ids:['3550308'],fcu_ids:['35001'],communities:['Esperança'],territories:[{level:'fcu',name:'Esperança',uf:'SP',municipality_id:'3550308',fcu_id:'35001',evidence_excerpt:'Pesquisa na comunidade.'}]},
 {id:'c',title:'Uma leitura nacional',authors:'Ana Melo',year:2023,theme:'Habitação',publication_type:'Artigo',scope:'Nacional',municipality_ids:[],fcu_ids:[],territories:[{level:'national',name:'Brasil',uf:null}]}
];

test('busca ignora diacríticos e mantém números',()=>assert.equal(normalize('  SÃO José 2022 '),'sao jose 2022'));
test('busca combina título, autoria e palavras-chave sem exigir acentos',()=>{
 assert.deepEqual(filterStudies(studies,{q:'joao equidade'}).map(x=>x.id),['a']);
 assert.deepEqual(filterStudies(studies,{q:'lucia'}).map(x=>x.id),['b']);
});
test('filtros científicos são conjuntivos e não alteram o catálogo',()=>{
 assert.deepEqual(filterStudies(studies,{theme:'Habitação',year:'2023',type:'Artigo',scope:'Nacional'}).map(x=>x.id),['c']);
 assert.equal(studies.length,3);
});
test('municípios múltiplos não duplicam estudos e não incluem escopo nacional por inferência',()=>{
 assert.deepEqual(filterStudies(studies,{municipality:'3550308'},catalog).map(x=>x.id),['a','b']);
 assert.deepEqual(filterStudies(studies,{uf:'RJ'},catalog).map(x=>x.id),['a']);
});
test('FCUs homônimas não se vinculam por nome e município não vira FCU',()=>{
 assert.equal(territorialMatches(studies[1],{fcu:'33001'},catalog),false);
 assert.equal(territorialMatches(studies[0],{fcu:'35001'},catalog),false);
 assert.equal(territorialMatches(studies[1],{fcu:'35001'},catalog),true);
});
test('vínculo documentado em territories funciona sem arrays legados',()=>{
 assert.equal(territorialMatches({territories:[{level:'municipality',municipality_id:'3304557',uf:'RJ'}]},{municipality:'3304557'},catalog),true);
 assert.equal(territorialMatches({territories:[{level:'state',uf:'SP'}]},{uf:'SP'},catalog),true);
});
test('CSV inclui campos posteriores e preserva arrays, objetos, aspas e acentos',()=>{
 const csv=toCSV([{id:'1',title:'Saúde; "urbana"',authors_full:['João','Ana'],validation:{method:'fonte'}},{id:'2',extra:'único'}]);
 assert.ok(csv.startsWith('\uFEFF'));
 assert.ok(csv.includes('"extra"'));
 assert.ok(csv.includes('"Saúde; ""urbana"""'));
 assert.ok(csv.includes('"[""João"",""Ana""]"'));
 assert.ok(csv.includes('"{""method"":""fonte""}"'));
});
test('CSV neutraliza fórmulas após espaço, tabulação ou nova linha',()=>{
 const csv=toCSV([{a:' =HYPERLINK("bad")',b:'\t+cmd',c:'\n@SUM(A1)',d:'-1+1'}]);
 assert.ok(csv.includes('"\' =HYPERLINK('));
 assert.ok(csv.includes('"\'\t+cmd"'));
 assert.ok(csv.includes('"\'\n@SUM(A1)"'));
 assert.ok(csv.includes('"\'-1+1"'));
});

const v2Catalog = {
 states: [...catalog.states,{id:'31',uf:'MG',name:'Minas Gerais'}],
 municipalities: [...catalog.municipalities.map(item=>({...item,geometry_path:`data/municipalities/${item.uf}.geojson`,fcu_path:`data/fcus/${item.id}.geojson`})),{id:'3147303',name:'Paraisópolis',uf:'MG',geometry_path:'data/municipalities/MG.geojson'}],
 fcus: [{id:'sp1',name:'Paraisópolis',municipality_id:'3550308',uf:'SP'},{id:'rj1',name:'Rocinha',municipality_id:'3304557',uf:'RJ'}]
};
const v2Studies = [
 {id:'multi',doi:'10.1000/a',title:'Equidade em duas comunidades',alternative_titles:['Health and equity'],authors_full:['Álvaro Gonçalves'],year:REVIEW_END_YEAR,theme:'Saúde',themes:['Saúde','Habitação'],publication_type:'Artigo',research_approach:'Métodos mistos',research_design:['Transversal'],fcu_ids:['sp1','rj1'],municipality_ids:['3550308','3304557'],communities:['Paraisópolis','Rocinha'],territories:[],collection:{cefavela:{status:'confirmed'}}},
 {id:'mg',title:'Saúde municipal',authors:'Ana Melo',year:REVIEW_START_YEAR-1,theme:'Saúde',research_approach:'Qualitativa',municipality_ids:['3147303'],territories:[],collection:{cefavela:{status:'candidate'}}},
 {id:'national',title:'Panorama brasileiro',year:REVIEW_END_YEAR,theme:'Saúde',scope:'Nacional',territories:[{level:'national',name:'Brasil'}]},
 {id:'named',title:'Três favelas',year:REVIEW_START_YEAR,communities:['Paraisópolis','Lugar sem vínculo','Outro lugar'],fcu_ids:['sp1'],municipality_ids:['3550308'],territories:[]}
];

test('busca composta combina tema, autoria, título alternativo e nomes do catálogo',()=>{
 assert.deepEqual(filterStudies(v2Studies,{q:'saude em Paraisopolis',period:'recent'},v2Catalog).map(item=>item.id),['multi']);
 assert.deepEqual(filterStudies(v2Studies,{q:'ALVARO health'},v2Catalog).map(item=>item.id),['multi']);
 assert.deepEqual(filterStudies(v2Studies,{q:'saude Paraisopolis',period:'all'},v2Catalog).map(item=>item.id),['multi','mg']);
 assert.deepEqual(filterStudies(v2Studies,{q:'saude Sao Paulo'},v2Catalog).map(item=>item.id),['multi']);
});

test('sugestões preservam homônimos e não resolvem município MG como FCU SP',()=>{
 const index=createSearchIndex(v2Studies,v2Catalog);
 const places=searchSuggestions(index,'saúde em Paraisópolis').filter(item=>item.kind==='place');
 assert.deepEqual(places.map(item=>[item.level,item.key,item.uf]),[['municipality','3147303','MG'],['fcu','sp1','SP']]);
 assert.match(places[1].context,/FCU · São Paulo · SP/);
 assert.equal(remainingQuery('saúde em Paraisópolis',places[1]),'saude');
 assert.ok(searchSuggestions(index,'alvaro').some(item=>item.kind==='study'&&item.key==='multi'));
 assert.ok(searchSuggestions(index,'Saúde').some(item=>item.kind==='theme'));
 assert.deepEqual(filterStudies(v2Studies,{q:'saúde',fcu:'sp1'},v2Catalog).map(item=>item.id),['multi']);
});

test('abordagem, desenho e tipo não se confundem; tema aceita a lista múltipla',()=>{
 assert.deepEqual(filterStudies(v2Studies,{approach:'Métodos mistos',theme:'Habitação',type:'Artigo'},v2Catalog).map(item=>item.id),['multi']);
 assert.deepEqual(filterStudies(v2Studies,{approach:'Transversal'},v2Catalog),[]);
 assert.deepEqual(filterStudies(v2Studies,{approach:'Não identificada'},v2Catalog).map(item=>item.id),['national','named']);
});

test('janela móvel usa o ano de referência e não herda sinalização antiga',()=>{
 assert.equal(inReviewWindow({year:2016},2026),false);assert.equal(inReviewWindow({year:2017},2026),true);assert.equal(inReviewWindow({year:2026},2026),true);assert.equal(inReviewWindow({year:2027},2026),false);
 assert.equal(inReviewWindow({year:2017,in_review_window:true},2027),false);
 assert.equal(inReviewWindow({year:2027,in_review_window:false},2027),true);
 assert.equal(inReviewWindow({year:2025,in_review_window:false},2026),true);
 assert.deepEqual(filterStudies(v2Studies,{period:'recent'},v2Catalog).map(item=>item.id),['multi','national','named']);
 assert.equal(filterStudies(v2Studies,{period:'all'},v2Catalog).length,4);
});

test('piloto CEFAVELA inclui somente vínculos confirmed',()=>{
 assert.deepEqual(filterStudies(v2Studies,{cefavelaOnly:true},v2Catalog).map(item=>item.id),['multi']);
 assert.equal(filterStudies(v2Studies,{cefavelaOnly:false},v2Catalog).length,4);
});

test('deduplicação mantém um resultado por DOI ou id sem callback índice como filtro',()=>{
 const duplicated=[...v2Studies,{...v2Studies[0],id:'other',doi:'https://doi.org/10.1000/A'}];
 assert.equal(deduplicateStudies(duplicated).length,4);
 assert.equal(filterStudies(duplicated,{q:'saude'},v2Catalog).length,3);
 assert.deepEqual([...studyTerritories(v2Studies[0],v2Catalog).fcuIds],['sp1','rj1']);
});

test('mapa do trabalho preserva todos os códigos e escala sem inventar geometrias nominais',()=>{
 const multi=studyMapTargets(v2Studies[0],v2Catalog);
 assert.deepEqual(multi.targets.map(item=>[item.level,item.id,item.path]),[['fcu','sp1','data/fcus/3550308.geojson'],['fcu','rj1','data/fcus/3304557.geojson']]);
 assert.deepEqual(studyMapTargets(v2Studies[1],v2Catalog).targets.map(item=>item.level),['municipality']);
 assert.equal(studyMapTargets(v2Studies[2],v2Catalog).national,true);
 assert.equal(studyMapTargets(v2Studies[2],v2Catalog).targets.length,0);
 const named=studyMapTargets(v2Studies[3],v2Catalog);
 assert.equal(named.targets.length,1);assert.deepEqual(named.nominalNames,['Lugar sem vínculo','Outro lugar']);
});

test('mapa explicita correspondência parcial sem inventar nomes e respeita revisão mais recente',()=>{
 const partial={...v2Studies[0],territorial_review:{mapping_complete:false}};
 const plan=studyMapTargets(partial,v2Catalog);
 assert.equal(plan.mappingIncomplete,true);
 assert.equal(plan.targets.length,2);
 assert.deepEqual(plan.nominalNames,[]);
 assert.equal(studyMapTargets({...partial,territorial_review:{mapping_complete:true},territory_mapping:{fcu_complete:false}},v2Catalog).mappingIncomplete,false);
 assert.equal(studyMapTargets({...v2Studies[0],territory_mapping:{fcu_complete:false}},v2Catalog).mappingIncomplete,true);
 assert.equal(studyMapTargets({...v2Studies[1],territorial_review:{mapping_complete:false}},v2Catalog).mappingIncomplete,true);
 assert.equal(studyMapTargets({...v2Studies[2],territorial_review:{mapping_complete:false}},v2Catalog).mappingIncomplete,false);
});
