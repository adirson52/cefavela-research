# Identidade visual e componentes da interface

Conferência em 04/12/2026. Por orientação expressa do responsável, esta versão é um **MVP experimental sem logotipos institucionais**. O nome textual identifica o projeto, sem apresentar a interface como produto institucional aprovado.

## Identificação do MVP

O cabeçalho contém somente “CEFAVELA Research” e “MVP experimental · Pesquisa e território”. As marcas consultadas durante a auditoria não integram o repositório nem a publicação. A [MetaFavela](https://metafavela.pesquisa.ufabc.edu.br/) permanece citada como fonte, sem uso de sua marca gráfica.

## Cores e desenho

Orientação confirmada em 04/12/2026: conservar a aparência e as referências de identidade, com composição própria, sem reproduzir telas idênticas. A paleta mantém os azuis e a terracota conferidos nas fontes; a interface Research usa cabeçalho compacto, nome textual com pesos distintos, fundo claro levemente quente, indicadores agrupados e destaque discreto para o mapa. Proporções, espaçamento e componentes são adaptados ao acervo científico. Não há logotipo institucional ou cópia de uma tela do Preditor/MetaFavela.

- Azul institucional `#264263`, azul claro `#477DB2` e terracota `#A32C00`, conferidos nos CSS públicos [main.38af4723b9ef.css](https://metafavela.pesquisa.ufabc.edu.br/static/css/main.38af4723b9ef.css) e [home.8f39a9a18f64.css](https://metafavela.pesquisa.ufabc.edu.br/static/css/home.8f39a9a18f64.css).
- Azul profundo `#0b3d5c`, ciano `#13839c` e referência lilás `#705588`, presentes no `con-app.css` do Preditor FCU. Somente os valores cromáticos orientam a nova interface, sem importar telas de autenticação ou dados do sistema original.
- Fundo claro, margens amplas, contornos discretos, tipografia do sistema operacional. Nenhuma requisição externa de fontes.
- Layout desktop com filtros à esquerda, mapa central e estudos à direita. No celular, a ordem é filtros, mapa e resultados. Todos os filtros têm rótulo; os polígonos e controles podem ser acionados pelo teclado.
- Os números representam vínculos documentados no acervo. A cor não comunica ausência de produção científica fora dele. FCUs homônimas são distinguidas pelo identificador oficial e município.

## Biblioteca cartográfica

Leaflet 1.9.4, cópia local dos arquivos JS/CSS/imagens já usados no Preditor FCU, sem dependência de CDN. Distribuição sob BSD-2-Clause; aviso original incluído em `assets/vendor/leaflet/LICENSE`, obtido da [licença oficial da versão 1.9.4](https://github.com/Leaflet/Leaflet/blob/v1.9.4/LICENSE). SHA-256 da licença: `53e8dc25862014e4324741ca18fbe3611e11d42ef69f59f86ea8c5389647d4cb`.

O mapa de ruas OpenStreetMap é opcional e inicia desligado. Quando habilitado, carrega tiles de `tile.openstreetmap.org` com atribuição visível. O mapa territorial funciona com os polígonos locais, inclusive sem os tiles. A interface não inclui autenticação, analytics, armazenamento de dados de visitantes ou chaves de serviços.

## Contrato de interação

Controles estáveis: `uf`, `municipality`, `fcu`, `territory-search`, `q`, `theme`, `year`, `type`, `scope`, `clear-all`, `reset-map`, `fit-map`, `results`, `result-count`, `export-csv`, `export-json`, `study-dialog`, `methodology-dialog`.

O estado observável em `window.CefavelaResearch.getState()` reflete a seleção, contagem, IDs de resultados, página e geometria da aplicação. `window.CefavelaResearch.map` expõe a instância cartográfica para integrações. Atributos `body[data-state]` e `#map[data-state]` distinguem carregamento, pronto e erro. Os caminhos SVG indicam o ID e nível do território nos atributos `data-territory-id` e `data-territory-level`.

CSV e JSON incluem todos os resultados dos filtros, independentemente da página visível. Arrays e objetos são preservados integralmente; CSV usa UTF-8 com BOM, separador `;` e neutralização de fórmulas. O detalhamento mostra autoria completa, validação e evidência territorial; sínteses extensas ficam truncadas apenas nos cartões, com conteúdo completo na ficha.
