# Atualização do acervo e publicação

## Preparar uma atualização

1. Preserve a versão vigente e registre a fonte dos novos candidatos em uma área de dados separada do site público.
2. Confira os campos de cada estudo na fonte bibliográfica e no documento necessário para a síntese e o recorte territorial. Não complete campos por suposição.
3. Compare DOI, título normalizado, autoria e ano. Registre exclusões, duplicatas e versões relacionadas.
4. Relacione territórios com evidência textual específica. Compare códigos e nomes com `data/territories.json`. Não altere os identificadores oficiais para acomodar um nome encontrado no artigo.
5. Gere `studies.json` com apenas os registros validados e preserve o relatório de decisões dos candidatos fora da aplicação pública.

O contrato atual complementa a [especificação inicial](ESPECIFICACAO.md) com os campos da [edição v2](ATLAS_V2.md). DOI e link original HTTPS são obrigatórios. O portal aceita várias relações territoriais por estudo. Os arrays `municipality_ids` e `fcu_ids` devem coincidir com os vínculos documentados em `territories`. Para submissões e lotes curados, siga [CADASTRO_MANUAL.md](CADASTRO_MANUAL.md); para descoberta recorrente, [ATUALIZACAO_MENSAL.md](ATUALIZACAO_MENSAL.md).

## Marcos da execução integral

Na execução integral iniciada em 05/12/2026, o usuário definiu publicação em marcos de 500 candidatos processados pelo Python. O primeiro marco desta decisão é 1.000; o seguinte é 1.500. Consulte o checkpoint e o registro local de marcos antes de preparar cada entrega. O contador não aprova referências: publique somente fichas cuja curadoria e testes estejam concluídos, preservando pendências e o histórico. Não confunda este ritmo com o coletor mensal ou com curadoria automática por IA.

## Atualizar a cartografia

Confira a data de referência e a licença da nova fonte. Preserve cópia e hash das geometrias originais. Gere derivados em coordenadas geográficas e registre simplificação, correções topológicas e contagens. Compatibilidade de códigos não implica que duas edições tenham geometria idêntica: mudanças devem ser explicitadas.

O site carrega `data/brazil-states.geojson` ao iniciar, municípios por UF e FCUs por município. `data/territories.json` informa nomes, códigos, caixas envolventes e caminhos dos arquivos. Mantenha os caminhos relativos para que a aplicação funcione no subdiretório do GitHub Pages.

## Conferir a entrega

Execute `npm test` na raiz do repositório. Os testes verificam integridade, deduplicação, metadados, códigos, geometrias e comportamento da consulta/exportação. Para navegador, use `npm run test:browser` com a biblioteca Playwright disponível no ambiente e o endereço de teste configurado. Não é necessário instalar dependências para servir a aplicação.

Inicie a prévia com `npm run serve`. Teste os filtros, as buscas, o detalhe dos estudos, os downloads e a navegação UF → município → FCU em computador e celular. Inspecione o console e o carregamento das geometrias. Registre tempos e tamanhos sem confundir uma medição local com desempenho garantido em todos os aparelhos.

Confira os links originais e as fontes de evidência. Registre separadamente sucesso HTTP, bloqueio de acesso automatizado, redirecionamento e erro. A verificação HTTP não substitui a leitura da fonte.

## Publicar

O único destino desta aplicação é `adirson52/cefavela-research`, branch `main`, raiz `/`. O site usa `.nojekyll` e arquivos estáticos. Antes de enviar alterações, revise o conjunto de arquivos: nenhum segredo, `.env`, cache de sessão, material privado ou texto com restrição de redistribuição deve ser incluído.

A v2 usa `build_type: workflow` e o workflow oficial `publicar.yml`, executado em pushes para `main` ou por disparo explícito. Isso permite publicar alterações incorporadas pelo bot de curadoria e controlar quais arquivos entram no artefato. A configuração inicial `main`/raiz foi substituída, preservando o mesmo endereço público. Consulte [workflows de Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) e a [API de GitHub Pages](https://docs.github.com/en/rest/pages/pages). Mantenha a conta e o repositório explicitamente identificados nos comandos.

Após a implantação, verifique `https://adirson52.github.io/cefavela-research/`, HTTP 200 e o conteúdo efetivamente publicado. Repita os testes de navegador na URL pública e compare os arquivos essenciais com a versão local. Se necessário, uma correção pode ser revertida pelo histórico Git, sem alterar os sistemas originais de pesquisa.

## Revisões territoriais posteriores

Preserve a bibliografia ao rever somente a localização. Registre a nova fonte e a decisão individual; não sobrescreva uma prova por um nome inferido. Atualize `territorial_review.mapping_complete` quando houver nova conferência, preservando o histórico da rodada. O CSV e o JSON exportam as evidências completas. Recalcule `data/coverage.json` com `scripts/rebuild_coverage.py`.

Os scripts locais `atlas_integrar.py`, `expansao1000_integrate.py` e `territorios20261205_integrate.py` reproduzem edições congeladas e não servem para atualização cumulativa. Não os reaplique sobre uma base com inclusões ou revisões posteriores. Consulte a [revisão de dezembro de 2026](REVISAO_TERRITORIAL.md) para critérios e limites.
