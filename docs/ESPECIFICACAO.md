# CEFAVELA Research: especificação e contrato de integração

Pedido integral do usuário recebido em 04/12/2026, America/Sao_Paulo. Execução e publicação autônomas autorizadas exclusivamente em `adirson52/cefavela-research`, GitHub Pages, branch main. Nenhum serviço pago, Vercel ou Supabase. Originais do Preditor/Revelando somente leitura. O clone inicial é 0ea2edf; pode ser restaurado pelo histórico Git.

Atualização do usuário no mesmo chat: apresentar como MVP funcional e não usar o logotipo do CEFAVELA. A versão de entrega usa identificação textual e selo “MVP experimental”, sem logotipos institucionais. Esta orientação substitui a solicitação inicial de exibir as marcas reais; as referências cromáticas e a atribuição às fontes de dados permanecem.

## Resultado

Portal HTML/CSS/JavaScript responsivo com mapa nacional central, identidade institucional recuperada de fontes reais, navegação UF → município → FCU, polígonos oficiais selecionáveis e zoom. Acervo de pelo menos 100 estudos reais bibliograficamente validados, com autoria completa conforme a fonte, ano, tipo, tema/subtema, síntese fiel, DOI/link, origem e evidência territorial. Busca textual, filtros científicos e territoriais, contagens, detalhes, exportações CSV/JSON, metodologia, estados de carregamento/erro/vazio. Não confundir ausência de estudos no acervo com ausência de pesquisa no território.

## Arquivos e interfaces

- `index.html`, `assets/app.css`, `assets/app.js`, `assets/core.js`: interface e lógica pura exportável para testes Node. Sem build obrigatório. Leaflet local pode ser reaproveitado sob BSD-2-Clause. `core.js` exporta normalize, filterStudies, toCSV e territorialMatches. Módulos ES.
- `studies.json`: array, mantém id/title/authors (string de nomes completos separados por ;)/year/theme/summary/doi/url/source_url/scope/municipality_ids/communities/fcu_ids/evidence_url/publication_type/bibliographic_status/territory_status. Acrescenta subtheme (string), authors_full (array), bibliographic_source (string), validation (objeto com checked_at, method, source_url), territories (array abaixo), related_versions (array de ids ou DOIs, vazio se nenhum comprovado). Somente validados publicados no acervo principal.
- `territories[]` de cada estudo: `{level, name, uf, municipality_id, fcu_id, evidence_url, evidence_excerpt, evidence_kind, note}`. level é national/regional/state/metropolitan/municipality/fcu/undetermined. Usar null para ausência, códigos como strings. Metadados de afiliação nunca são evidência territorial. `communities` guarda nomes citados mesmo sem vínculo FCU; `fcu_ids` só correspondência oficial comprovada. Evidência documental curta e rastreável, sem copiar resumos integrais indiscriminadamente.
- `scope`: Nacional, Regional, Estadual, Metropolitana, Municipal, FCU específica, Múltiplas FCUs ou Abrangência indeterminada. Relações muitos para muitos preservadas; municípios não viram FCUs por inferência.
- `data/territories.json`: `{states:[{id,uf,name,bbox}], municipalities:[{id,name,uf,bbox,geometry_path,fcu_path}], fcus:[{id,name,municipality_id,uf,bbox}], sources:[]}`. bbox em [west,south,east,north]. `geometry_path` é `data/municipalities/UF.geojson`; fcu_path é `data/fcus/ID_IBGE.geojson`, null se não existem FCUs. GeoJSON properties: estados `{id,uf,name}`, municípios `{id,name,uf}`, FCUs `{id,name,municipality_id,uf}`; propriedades originais oficiais podem permanecer com nomes próprios. Paths relativos à raiz do site.
- `data/brazil-states.geojson`, `data/municipalities/*.geojson`, `data/fcus/*.geojson`: dados oficiais derivados para web com origem, licença e simplificação documentadas. Sem registros privados.
- `data/provenance.json` e `docs/FONTES_CARTOGRAFICAS.md`: procedência, hashes, IDs oficiais, métricas e limites.
- `docs/METODOLOGIA.md`, `docs/ATUALIZACAO.md`, `README.md`: arquitetura, inclusão, exclusões, validação, deduplicação, limites e atualização reproduzível.
- `tests/`: integridade, deduplicação, semântica dos filtros, vínculos, exportações e navegador em desktop/mobile; relatórios completos ficam fora do repositório em resultados.

## Decisões de implementação

Manter hospedagem estática e adaptar a navegação Leaflet existente do Preditor é a opção compatível com o pedido e evita serviços e dependências desnecessários. Catálogo Geral/ferramentas.md consultado: nenhum repositório adicional listado é necessário para este portal. Bibliografia validada por fontes documentais abertas; metadados comprovam existência/autoria, enquanto território requer título, resumo ou texto que descreva o local pesquisado. Esclarecer limites de cobertura temática e geográfica, sem anunciar revisão sistemática exaustiva.

## Critérios de entrega

Mínimo 100 estudos efetivamente validados; auditoria dos 138 candidatos rastreável. Testes automatizados locais e na produção; mapas e geometrias efetivamente carregados; links checados; console sem erros próprios; desempenho cartográfico medido; HTTP 200 no endereço público. GTD e memória atualizados. Nenhum token, segredo, dado de usuários ou arquivo restrito publicado.
