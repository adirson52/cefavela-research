import test from 'node:test';
import assert from 'node:assert/strict';
import { normalize, filterStudies, territorialMatches, toCSV } from '../assets/core.js';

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
