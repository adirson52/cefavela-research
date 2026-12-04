# Atualização do acervo e publicação

## Preparar uma atualização

1. Preserve a versão vigente e registre a fonte dos novos candidatos em uma área de dados separada do site público.
2. Confira os campos de cada estudo na fonte bibliográfica e no documento necessário para a síntese e o recorte territorial. Não complete campos por suposição.
3. Compare DOI, título normalizado, autoria e ano. Registre exclusões, duplicatas e versões relacionadas.
4. Relacione territórios com evidência textual específica. Compare códigos e nomes com `data/territories.json`. Não altere os identificadores oficiais para acomodar um nome encontrado no artigo.
5. Gere `studies.json` com apenas os registros validados e preserve o relatório de decisões dos candidatos fora da aplicação pública.

O contrato dos campos está em [ESPECIFICACAO.md](ESPECIFICACAO.md). O portal aceita várias relações territoriais por estudo. Os arrays `municipality_ids` e `fcu_ids` devem coincidir com os vínculos documentados em `territories`.

## Atualizar a cartografia

Confira a data de referência e a licença da nova fonte. Preserve cópia e hash das geometrias originais. Gere derivados em coordenadas geográficas e registre simplificação, correções topológicas e contagens. Compatibilidade de códigos não implica que duas edições tenham geometria idêntica: mudanças devem ser explicitadas.

O site carrega `data/brazil-states.geojson` ao iniciar, municípios por UF e FCUs por município. `data/territories.json` informa nomes, códigos, caixas envolventes e caminhos dos arquivos. Mantenha os caminhos relativos para que a aplicação funcione no subdiretório do GitHub Pages.

## Conferir a entrega

Execute `npm test` na raiz do repositório. Os testes verificam integridade, deduplicação, metadados, códigos, geometrias e comportamento da consulta/exportação. Para navegador, use `npm run test:browser` com a biblioteca Playwright disponível no ambiente e o endereço de teste configurado. Não é necessário instalar dependências para servir a aplicação.

Inicie a prévia com `npm run serve`. Teste os filtros, as buscas, o detalhe dos estudos, os downloads e a navegação UF → município → FCU em computador e celular. Inspecione o console e o carregamento das geometrias. Registre tempos e tamanhos sem confundir uma medição local com desempenho garantido em todos os aparelhos.

Confira os links originais e as fontes de evidência. Registre separadamente sucesso HTTP, bloqueio de acesso automatizado, redirecionamento e erro. A verificação HTTP não substitui a leitura da fonte.

## Publicar

O único destino desta aplicação é `adirson52/cefavela-research`, branch `main`, raiz `/`. O site usa `.nojekyll` e arquivos estáticos. Antes de enviar alterações, revise o conjunto de arquivos: nenhum segredo, `.env`, cache de sessão, material privado ou texto com restrição de redistribuição deve ser incluído.

O GitHub Pages permite usar a raiz da branch como fonte; consulte a [configuração oficial da fonte de publicação](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) e a [API de GitHub Pages](https://docs.github.com/en/rest/pages/pages) para verificar o estado e acompanhar a construção. Mantenha a conta e o repositório de destino explicitamente identificados nos comandos.

Após a implantação, verifique `https://adirson52.github.io/cefavela-research/`, HTTP 200 e o conteúdo efetivamente publicado. Repita os testes de navegador na URL pública e compare os arquivos essenciais com a versão local. Se necessário, uma correção pode ser revertida pelo histórico Git, sem alterar os sistemas originais de pesquisa.
