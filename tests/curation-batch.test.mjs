import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const studies=JSON.parse(fs.readFileSync(new URL('../studies.json',import.meta.url),'utf8'));
const get=doi=>{const s=studies.find(s=>s.doi===doi);assert.ok(s,doi);return s;};

test('recorte ISC contém as oito favelas descritas nos métodos, sem transformar bairros em FCUs',()=>{
  const s=get('10.30749/2594-8261.v10n1p217-245');
  assert.deepEqual(new Set(s.fcu_ids),new Set(['33045570076','33045570028','33045570052','33045570027','33045570124','33045570100','33045570053','33045570101']));
  assert.equal(s.scope,'Múltiplas FCUs');
  assert.ok(s.summary.includes('parcial'));
});
test('nomes de complexos e regiões administrativas não geram correspondências presumidas',()=>{
  const acari=get('10.11606/issn.2176-8099.pcso.2021.188462');
  assert.equal(acari.fcu_ids.length,3);
  assert.ok(acari.communities.includes('Acari'));
  assert.equal(acari.territorial_review.mapping_complete,false);
  assert.deepEqual(get('10.54901/educa.v9-112').fcu_ids,[]);
  assert.deepEqual(get('10.29183/2447-3073.mix2024.v10.n4.185-200').fcu_ids,[]);
  assert.deepEqual(get('10.14393/rcg186312').fcu_ids,['33045570053']);
});
test('versões e correções editoriais ficam rastreáveis sem duplicar trabalhos',()=>{
  const care=get('10.1590/0034-7167-2017-0595');
  assert.ok(care.related_versions.includes('10.6084/m9.figshare.7451642'));
  assert.ok(!studies.some(s=>s.doi==='10.6084/m9.figshare.7451642'));
  for(const [doi,year,onlineYear] of [['10.1590/1809-43412017v14n3p091',2017,2018],['10.5327/276455760501006',2025,2026]]){
    const s=get(doi);assert.equal(s.year,year);assert.equal(s.validation.bibliographic_corrections[0].from,onlineYear);
  }
});
test('Panorama preserva papéis de autoria e não confunde comunidades declaradas com FCUs mapeadas',()=>{
  const s=get('10.11132/bib.lyic1496');
  assert.match(s.title,/Visões/);
  assert.equal(s.authors_full.length,3);
  assert.equal(s.contributors[0].role,'revisão');
  assert.ok(s.original_url.startsWith('https://repositorio-api.insper.edu.br/'));
  assert.equal(s.reported_scope.communities,119);
  assert.deepEqual(s.fcu_ids,[]);
  assert.equal(s.territorial_review.mapping_complete,false);
});

test('nomes encontrados não substituem o recorte e a tabela de Campina Grande conserva lacunas',()=>{
  assert.deepEqual(get('10.5380/tes.v11i1.57288').fcu_ids,['33045570077']);
  const cg=get('10.5752/p.2318-2962.2025v35n83p1297');
  assert.equal(cg.reported_scope.named_settlements,50);
  assert.equal(cg.reported_scope.table_rows,51);
  assert.equal(cg.fcu_ids.length,9);
  assert.equal(cg.territorial_review.mapping_complete,false);
  assert.ok(cg.communities.includes('Malvinas I')&&cg.communities.includes('Malvinas II'));
  assert.ok(!cg.fcu_ids.includes('25040090017'));
});
test('Maré e Manguinhos preservam a diferença entre universo declarado e FCUs comprovadas',()=>{
  const mare=get('10.11117/rdp.v21i112.7715');
  assert.equal(mare.year,2024);assert.deepEqual(mare.fcu_ids,[]);
  assert.ok(mare.title.includes('Mulheres do Conjunto de Favelas da Maré'));
  const m=get('10.1016/j.lana.2022.100338');
  assert.equal(m.reported_scope.communities,16);assert.equal(m.fcu_ids.length,2);
  assert.equal(m.territorial_review.mapping_complete,false);
});
test('casos relacionados e identidade bibliográfica incerta não viram inclusões duplicadas',()=>{
  for(const doi of ['10.36704/pendes.v5i1.9837','10.5821/siiu.12653','10.22533/at.ed.2163342314124']){
    assert.ok(!studies.some(s=>s.doi===doi));
  }
  assert.deepEqual(get('10.1080/13604813.2018.1549205').fcu_ids.sort(),['33045570100','33045570124']);
  assert.deepEqual(get('10.26694/caedu.v3i3.2578').authors_full,['Leonardo Souza das Neves']);
});
