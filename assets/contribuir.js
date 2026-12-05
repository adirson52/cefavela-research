const $=id=>document.getElementById(id);
const repository='https://github.com/adirson52/cefavela-research';
const state={catalog:null,studies:[],metadata:null,doi:'',territories:[],request:0,duplicate:false,options:new Map()};
const normalized=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function message(id,text,error=false){$(id).textContent=text;$(id).dataset.error=String(error);}
function normalizeDoi(value){
  const doi=value.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i,'').replace(/^doi:\s*/i,'').toLowerCase();
  if(!/^10\.\d{4,9}\/[^\s<>"\\?#]+$/.test(doi)||doi.length>255)throw Error('Informe um DOI válido, como 10.xxxx/sufixo.');
  return doi;
}
function safeUrl(value){
  const url=new URL(value.trim());
  if(url.protocol!=='https:'||url.username||url.password||url.port||/[\s\\<>]/.test(value)||!url.hostname.includes('.')||/^(localhost|127\.|10\.|192\.168\.|169\.254\.)/i.test(url.hostname)||/\.(local|internal|localhost)$/i.test(url.hostname))throw Error('Use um link HTTPS público, sem usuário ou senha.');
  return url.href;
}
function plain(value){return String(value??'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();}
async function fetchJson(url){const response=await fetch(url,{signal:AbortSignal.timeout(30000),credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok)throw Error(`A fonte respondeu HTTP ${response.status}.`);return response.json();}
function invalidate(){ $('preview').hidden=true; }
function updateDuplicate(){
  state.duplicate=Boolean(state.doi)&&state.studies.some(s=>{try{return normalizeDoi(s.doi||'')===state.doi;}catch{return false;}});
  $('duplicate-notice').hidden=!state.duplicate;
  $('duplicate-notice').textContent='Este DOI já consta no atlas. Você pode enviar uma correção ou evidência adicional; ele não será incluído novamente.';
}
function resetReferenceFields(){
  state.territories=[];renderTerritories();
  for(const id of ['summary','theme','design','method-url','method-excerpt','cefavela-note','evidence-url','evidence-excerpt','original-url'])$(id).value='';
  for(const id of ['eligibility-confirmed','metadata-confirmed','cefavela-candidate'])$(id).checked=false;
  $('approach').value='Não identificada';$('reading-level').value='abstract';$('evidence-kind').value='abstract';
  changeLevel();
}
function optionRows(level){
  const cat=state.catalog;if(!cat)return [];
  if(level==='municipality')return cat.municipalities.map(r=>({row:r,label:`${r.name} · ${r.uf} · ${r.id}`}));
  if(level==='fcu'){const cities=new Map(cat.municipalities.map(r=>[r.id,r.name]));return cat.fcus.map(r=>({row:r,label:`${r.name} · ${cities.get(r.municipality_id)} / ${r.uf} · ${r.id}`}));}
  if(level==='state')return cat.states.map(r=>({row:r,label:`${r.name} · ${r.uf}`}));
  return [];
}
let territoryRows=[];
function updateTerritoryOptions(){
  const value=normalized($('territory-name').value);
  const choices=territoryRows.filter(item=>!value||normalized(item.label).includes(value)).slice(0,25);
  $('territory-options').replaceChildren(...choices.map(item=>{const option=document.createElement('option');option.value=item.label;return option;}));
}
function changeLevel(){
  const level=$('territory-level').value;
  territoryRows=optionRows(level);state.options=new Map(territoryRows.map(item=>[item.label,item.row]));
  $('territory-name').value=level==='national'?'Brasil':'';
  $('territory-name').disabled=level==='national';
  $('territory-name').placeholder=['regional','metropolitan','undetermined'].includes(level)?'Nome exato conforme a fonte':'Digite o nome e escolha na lista';
  updateTerritoryOptions();
}
function renderTerritories(){
  $('territory-list').replaceChildren(...state.territories.map((row,index)=>{const li=document.createElement('li'),label=document.createElement('span'),button=document.createElement('button');label.textContent=`${row.name}${row.uf?' · '+row.uf:''} · ${row.level==='fcu'?'FCU '+row.fcu_id:row.municipality_id||row.level}`;button.type='button';button.textContent='Remover';button.setAttribute('aria-label','Remover '+row.name);button.addEventListener('click',()=>{state.territories.splice(index,1);renderTerritories();invalidate();});li.append(label,button);return li;}));
}
$('territory-level').addEventListener('change',changeLevel);
$('territory-name').addEventListener('input',updateTerritoryOptions);
$('add-territory').addEventListener('click',()=>{
  try{
    if(!state.catalog)throw Error('O catálogo ainda não está disponível. Aguarde ou recarregue a página.');
    if(state.territories.length>=30)throw Error('O limite é de 30 vínculos por indicação.');
    const level=$('territory-level').value,raw=$('territory-name').value.trim(),selected=state.options.get(raw);
    if(['municipality','fcu','state'].includes(level)&&!selected)throw Error('Escolha uma opção completa da lista, conferindo município e UF.');
    if(!raw)throw Error('Informe o nome do território.');
    const excerpt=$('evidence-excerpt').value.trim();if(excerpt.length<15)throw Error('Acrescente um trecho de pelo menos 15 caracteres que comprove o vínculo.');
    const row={level,name:selected?.name||raw,evidence_url:safeUrl($('evidence-url').value),evidence_excerpt:excerpt,evidence_kind:$('evidence-kind').value};
    if(selected?.uf)row.uf=selected.uf;
    if(level==='municipality')row.municipality_id=selected.id;
    if(level==='fcu'){row.municipality_id=selected.municipality_id;row.fcu_id=selected.id;}
    if(state.territories.some(t=>t.level===row.level&&t.name===row.name&&t.municipality_id===row.municipality_id&&t.fcu_id===row.fcu_id))throw Error('Esse vínculo já foi adicionado.');
    state.territories.push(row);renderTerritories();invalidate();message('territory-status','Vínculo adicionado. Você pode acrescentar outros locais.');
  }catch(error){message('territory-status',error.message,true);}
});
$('doi').addEventListener('input',()=>{
  resetReferenceFields();
  state.request++;state.metadata=null;state.doi='';$('metadata').hidden=true;invalidate();
});
$('lookup').addEventListener('click',async()=>{
  const request=++state.request;state.metadata=null;invalidate();$('metadata').hidden=true;$('lookup').disabled=true;
  try{
    const doi=normalizeDoi($('doi').value);message('lookup-status','Consultando a Crossref…');
    const data=await fetchJson('https://api.crossref.org/works/'+encodeURIComponent(doi));
    if(request!==state.request)return;
    const meta=data.message;if(data.status!=='ok'||!meta||normalizeDoi(meta.DOI)!==doi)throw Error('O registro retornado não corresponde ao DOI.');
    const title=plain(meta.title?.[0]);const authors=(meta.author||[]).map(a=>plain(a.name||[a.given,a.family].filter(Boolean).join(' '))).filter(Boolean);
    let year;for(const key of ['published-print','published','issued','published-online','posted']){year=meta[key]?.['date-parts']?.[0]?.[0];if(year)break;}
    if(!title||!authors.length||!Number.isInteger(year))throw Error('Metadados incompletos na Crossref. Use o formulário direto no GitHub para conferência.');
    state.metadata={title,authors,year};state.doi=doi;updateDuplicate();
    $('doi').value=doi;$('metadata-title').textContent=title;$('metadata-authors').textContent=authors.join('; ');$('metadata-year').textContent=`${year} · DOI ${doi}`;
    $('original-url').value='https://doi.org/'+doi;$('evidence-url').value='https://doi.org/'+doi;$('metadata-confirmed').checked=false;$('metadata').hidden=false;
    $('duplicate-notice').hidden=!state.duplicate;$('duplicate-notice').textContent='Este DOI já consta no atlas. Você pode enviar uma correção ou evidência adicional; ele não será incluído novamente.';
    message('lookup-status','Referência encontrada. Abra a fonte e confira os metadados.');
  }catch(error){if(request===state.request)message('lookup-status',`Não foi possível completar a consulta. ${error.message} Tente novamente ou use o formulário direto no GitHub.`,true);}
  finally{$('lookup').disabled=false;}
});
function payload(){
  if(!state.catalog)throw Error('Aguarde o carregamento do catálogo antes de preparar a indicação.');
  updateDuplicate();
  if(!state.metadata||state.doi!==normalizeDoi($('doi').value))throw Error('Consulte e confira o DOI antes de continuar.');
  if(!state.territories.length)throw Error('Adicione ao menos um vínculo territorial com a fonte e um trecho.');
  if(!$('metadata-confirmed').checked||!$('eligibility-confirmed').checked)throw Error('Confirme os metadados e a elegibilidade do estudo.');
  const original=safeUrl($('original-url').value);
  if(new URL(original).hostname==='doi.org'&&normalizeDoi(original)!==state.doi)throw Error('O DOI do link original diverge do DOI consultado.');
  const result={schema_version:1,mode:state.duplicate?'correction':'inclusion',doi:state.doi,title:state.metadata.title,year:state.metadata.year,original_url:original,
    metadata_confirmed:true,brazil_favela_confirmed:true,source_url:original,reading_level:$('reading-level').value,theme:$('theme').value.trim(),summary:$('summary').value.trim(),
    territories:state.territories.map(row=>({...row})),research_approach:$('approach').value,research_design:$('design').value.trim()?[$('design').value.trim()]:[]};
  if(result.research_approach!=='Não identificada'||result.research_design.length){
    const excerpt=$('method-excerpt').value.trim();if(excerpt.length<20)throw Error('Para classificar método ou desenho, indique a fonte e um trecho de pelo menos 20 caracteres.');
    result.method_evidence={source_url:safeUrl($('method-url').value),excerpt,reading_level:$('reading-level').value};
  }
  if($('cefavela-candidate').checked){const note=$('cefavela-note').value.trim();if(note.length<10)throw Error('Descreva o possível vínculo CEFAVELA para conferência.');result.collection={cefavela:{status:'candidate',note}};}
  return result;
}
$('submission-form').addEventListener('input',invalidate);
$('submission-form').addEventListener('change',invalidate);
$('submission-form').addEventListener('submit',event=>{
  event.preventDefault();
  try{
    const record=payload();const serialized=JSON.stringify(record,null,2);
    const body=`<!-- cefavela-submission:v1 -->\nIndicação para curadoria. Nenhum arquivo anexado; somente referência e evidências curtas.\n\n\`\`\`json\n${serialized}\n\`\`\`\n\nA curadoria deve conferir a fonte, completar tema e síntese quando necessário, e aplicar a etiqueta curadoria-aprovada somente após a validação.\n`;
    const url=new URL(repository+'/issues/new');url.searchParams.set('template','blank.md');url.searchParams.set('title',`[${state.duplicate?'Correção':'Indicação'}] ${record.doi}`);url.searchParams.set('body',body);
    // Large URL payloads may be rejected upstream. Keep the complete data visible
    // and provide a copy/paste path without claiming the indication was saved.
    $('preview-json').textContent=serialized;$('preview-description').textContent=record.summary.length<50||!record.theme?'A curadoria precisará completar tema e síntese antes de aprovar.':'A ficha está preparada para conferência pela curadoria.';
    $('preview').hidden=false;$('send-link').hidden=false;
    if(url.href.length>12000){$('send-link').hidden=true;throw Error('A ficha ficou extensa para abrir por link. Reduza os trechos ou copie a ficha exibida e cole no formulário direto do GitHub.');}
    $('send-link').href=url.href;message('submit-status','Confira a ficha abaixo. O próximo botão abre o GitHub para confirmar o envio.');$('preview').scrollIntoView({behavior:'smooth',block:'nearest'});
  }catch(error){message('submit-status',error.message,true);}
});
try{
  const [catalog,studies]=await Promise.all([fetchJson('data/territories.json'),fetchJson('studies.json')]);
  state.catalog=catalog;state.studies=studies;changeLevel();updateDuplicate();
  const themes=[...new Set(studies.map(s=>s.theme).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  $('theme-options').replaceChildren(...themes.map(theme=>{const option=document.createElement('option');option.value=theme;return option;}));
  message('page-status','');
}catch(error){message('page-status','Não foi possível carregar o catálogo para conferir territórios e duplicatas. Recarregue a página ou use o formulário direto no GitHub.',true);}
