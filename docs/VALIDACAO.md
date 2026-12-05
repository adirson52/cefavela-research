# Validação histórica do MVP inicial, 04/12/2026

Este documento conserva as provas da primeira edição de 110 referências. A edição ampliada tem validação própria em [VALIDACAO_V2.md](VALIDACAO_V2.md); as contagens atuais estão em [coverage.json](../data/coverage.json).

## Acervo

110 obras únicas com metadados, síntese fiel e recorte territorial conferidos: 105 publicações e 5 preprints identificados. Os 109 DOIs tiveram resposta HTTP 200 e correspondência no registro Crossref; a obra sem DOI tem PMID 20487610 e registro Europe PMC conferido. A resolução do depósito bibliográfico é distinta da disponibilidade do texto integral na editora.

Os 18 controles bibliográficos passaram, incluindo autoria completa conforme a fonte, datas, duplicação de DOI/título, revisão de coincidências de autoria e ano e ligação entre preprint e versão publicada. A maior parte da leitura foi de resumos, com conferências pontuais de texto integral. Isso não certifica qualidade metodológica nem equivale a revisão sistemática.

A [auditoria dos 138 candidatos](../data/curation-audit.json) registra 1 validado, 52 corrigidos, 4 duplicados, 11 excluídos do recorte e 70 pendentes. Registros pendentes não entram na consulta. O acervo inclui 56 acréscimos recuperados em fontes bibliográficas. Há concentração no Rio de Janeiro e em saúde; as contagens não representam a produção nacional.

## Associações e cartografia

14 municípios e 12 FCUs vinculados a estudos. São 17 relações estudo–FCU em 14 estudos; as relações são muitos para muitos. O catálogo nacional possui 27 UFs, 5.570 unidades municipais e 14.511 FCUs. Os identificadores não foram inferidos por similaridade; complexos sem correspondência inequívoca permanecem na escala comprovada.

Foram conferidos 736 arquivos cartográficos por HTTP local, tamanho, SHA-256 e leitura JSON; 20.108 geometrias válidas e não vazias. As geometrias das FCUs coincidem topologicamente com as fontes públicas e com a base do Preditor. Os seis arquivos originais usados conservaram seus hashes. Sete correções de código municipal no derivado e duas divergências espaciais da fonte estão explicitadas em [FONTES_CARTOGRAFICAS.md](FONTES_CARTOGRAFICAS.md).

## Links científicos

[Relatório HTTP dos links](../data/link-validation.json): 289 URLs únicas examinadas, 189 acessíveis, 97 bloqueadas à consulta automatizada e 3 com falha de rede/certificado. Nenhuma retornou 404. **Todos os 110 estudos têm ao menos uma fonte bibliográfica acessível com HTTP 200.**

As três falhas foram timeout no DOI `10.15406/ijh.2024.08.00369` e erro TLS no DOI `10.3395/vd.v2i3.163` e no PDF editorial correspondente. Os dois DOIs estão confirmados no Crossref; os identificadores e links originais foram preservados. Não foi desativada a verificação TLS nem contornada proteção de acesso. Bloqueios podem depender da rede e do navegador e não demonstram inexistência da obra.

## Aplicação e navegador

- 16 testes automatizados de integridade, catálogo, associação, filtros, busca e exportação passaram.
- 12 cenários Playwright passaram contra o site local com o acervo final de 110 estudos: todas as opções de filtros, busca, detalhes, CSV/JSON, paginação, ausência de resultados, navegação territorial, clique real no polígono, zoom e recuperação de erro.
- Resoluções verificadas: 1920, 1440, 1024, 768, 390 e 360 pixels; sem transbordamento horizontal. Contexto móvel com toque também testado.
- Console sem erros, zero exceções JavaScript e nenhum recurso próprio com falha HTTP nos fluxos normais.
- Tiles indisponíveis não impedem consulta/polígonos. Trocas rápidas de seleção mantêm o último território. Revisão independente testou também falha e nova tentativa de geometria e resposta municipal atrasada.
- O achado da revisão, capítulo TU Delft classificado como artigo, foi corrigido na curadoria e na saída final. O README foi atualizado. O MVP não contém logotipos institucionais.

No ambiente local, a última rodada mediu 286 ms até o mapa/acervo prontos, 35 ms para municípios do RJ e 73 ms para FCUs do Rio. São medições de uma execução, sem garantia para outros aparelhos ou redes. O catálogo inicial tem 3,23 MB sem compressão; FCUs são carregadas por município. O maior arquivo de FCUs é o de São Paulo, cerca de 1,46 MB sem compressão.

## Publicação

O site [adirson52.github.io/cefavela-research](https://adirson52.github.io/cefavela-research/) retornou **HTTP 200**. A fonte foi configurada em `main`, raiz `/`, com HTTPS. O [workflow oficial de publicação](https://github.com/adirson52/cefavela-research/actions/runs/47375233740) concluiu build e deploy com sucesso; os logs foram conferidos. A primeira execução foi substituída por nova solicitação de build, sem perda de conteúdo.

Os **12 cenários Playwright passaram também na URL pública**, com 110 estudos e geometrias reais, todas as opções dos filtros, exportações, desktop/mobile, erro/nova tentativa e troca rápida de território. Zero erros no console, exceções JavaScript ou falhas de recursos próprios nos fluxos normais. O cabeçalho publicado identifica o MVP experimental, sem logotipos.

Foram baixados os **764 arquivos públicos não ocultos do commit `1c6c52e8c4e1d9b4ee95c262b2157056e1ac18c7`**, incluindo todas as camadas cartográficas, dados e componentes: todos retornaram HTTP 200 e SHA-256 idêntico ao conteúdo versionado. A prova não se limita à abertura da página inicial. Arquivos de documentação adicionados posteriormente são conferidos separadamente.

Na rodada pública, mapa e acervo ficaram prontos em **1.373 ms**; a seleção do RJ levou **230 ms** e a carga das FCUs do Rio **271 ms**. O catálogo foi transferido comprimido, cerca de 664 KB, para 3,23 MB descomprimidos. Não houve dependência dos tiles externos para navegação territorial. Esses tempos descrevem o equipamento/rede desta rodada.

[Resumo verificável dos testes e da implantação](../data/verification.json). Relatórios completos, screenshots, hashes e logs permanecem nos arquivos locais do projeto.
