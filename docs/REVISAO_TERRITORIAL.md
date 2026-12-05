# Revisão territorial — 5 de dezembro de 2026

> Registro da primeira rodada territorial, preservado como histórico. A continuação e as contagens mais recentes estão em [Aprofundamento dos 462 registros municipais](APROFUNDAMENTO_MUNICIPAL.md).

Esta rodada revisou individualmente os **1.034 trabalhos existentes**. Não acrescentou referências bibliográficas nem alterou títulos, autores, DOI, sínteses ou classificações científicas. As novas associações têm fontes, trechos curtos e códigos do mesmo catálogo oficial. As [decisões por trabalho](../data/territorial-review.json) e as [contagens atuais](../data/coverage.json) são públicas.

## Por que havia 52 FCUs para 1.034 trabalhos?

FCUs são territórios distintos, não o número de artigos. Vários trabalhos estudam a mesma favela; outros têm recorte municipal, regional ou nacional. Na edição anterior, 181 trabalhos tinham algum vínculo FCU e 15 tinham mais de um. Havia ainda 605 trabalhos associados a municípios sem uma FCU identificada. Muitos nomes específicos só foram recuperados agora em métodos, tabelas, figuras e fontes documentais complementares.

| Medida no acervo completo | Antes | Após a revisão |
| --- | ---: | ---: |
| Trabalhos | 1034 | 1034 |
| Municípios associados | 62 | 73 |
| FCUs distintas | 52 | 235 |
| Trabalhos com FCU | 181 | 396 |
| Trabalhos com mais de uma FCU | 15 | 96 |
| Relações estudo–FCU | 203 | 697 |

Os trabalhos com município e sem FCU passaram de 605 para **462**. No recorte inicial 2017–2026, são **1007 trabalhos, 72 municípios e 228 FCUs**; a opção **Todo o acervo** inclui os 27 históricos. Cada trabalho aparece uma vez na lista, mesmo que participe da contagem de várias FCUs. Não somar contagens territoriais como se fossem artigos distintos.

## Procedimento e cobertura real da leitura

O ponto de partida foi uma cópia preservada da edição `8188464`. Os 1.034 títulos e resumos foram revistos para localizar os territórios efetivamente estudados; a busca nominal automática serviu apenas como pista. Fontes primárias acessíveis foram abertas para conferir as seções necessárias. A leitura determinante da decisão foi registrada como título/resumo em 712 trabalhos, seção do texto em 320 e seção primária indexada em 2. Isso não equivale à leitura integral de todos os artigos.

As novas relações foram conferidas em duas etapas assistidas por IA: objeto pesquisado e evidência documental; depois código oficial, município, homônimos e contexto da associação. Validações automáticas conferiram literalidade, hashes, referências ao catálogo, duplicação e preservação da bibliografia. Não houve revisão humana independente.

| Decisão territorial | Trabalhos |
| --- | ---: |
| Sem recorte local específico | 158 |
| Associações acrescentadas | 241 |
| Evidência anterior confirmada | 166 |
| Nome sem correspondência segura | 110 |
| Fonte adicional indisponível | 199 |
| Evidência insuficiente | 160 |

As categorias resumem a decisão principal. Um nome de favela sem correspondência segura pode coexistir com um novo vínculo municipal comprovado; por isso, essa tabela não é uma contagem de relações acrescentadas.

“Fonte adicional indisponível” significa que a consulta necessária para aprofundar o território não pôde ser concluída; não invalida a referência bibliográfica já conferida nem significa ausência de estudo. Nos casos indexados, as seções determinantes foram conferidas no índice da fonte primária, com origem e hash separados; o acesso direto ao corpo integral esteve limitado na consulta que fundamentou a decisão. Essa modalidade não foi contada como leitura direta do texto.

## Critérios para associar uma favela

- A favela pode ser tema central, subtema, caso comparativo, área amostral ou objeto de análise documental, histórica ou cultural. Menção incidental e afiliação de autor não comprovam território.
- Nomes foram comparados ao catálogo IBGE 2022, com município e contexto. Homônimos e variantes não demonstradas permanecem pendentes. Quando uma fonte complementar desambigua o lugar, seu link, finalidade e hash ficam na ficha.
- Complexos não foram convertidos automaticamente em todas as suas FCUs. Apenas componentes identificadas como objeto do trabalho receberam vínculo.
- Áreas amostrais, bairros e limites históricos não foram equiparados integralmente ao polígono atual. A geometria é uma referência para o território identificado, não a delimitação da amostra.
- Trabalhos com várias localidades conservam todas as associações comprovadas. Os casos incompletos recebem aviso de cobertura cartográfica parcial; a ficha mantém a justificativa e as pendências.

Um exemplo é o estudo de insegurança alimentar em Manguinhos (DOI `10.1371/journal.pgph.0005406`): a Figura 2 identifica 16 unidades, mas apenas oito obtiveram correspondência segura nesta rodada. O mapa abre essas oito, sem presumir que as demais foram resolvidas. Uma associação proposta ao Vidigal foi rejeitada porque o trecho indicava residência de um jornalista, e não local de realização do trabalho.

## Ajustes na consulta

As tags de tema dos cartões e das fichas são clicáveis. Um clique aplica o tema e mostra um chip removível no topo; removê-lo conserva município, busca e período. A seleção municipal enquadra o conjunto das FCUs carregadas, inclusive as sem estudos, com contornos mais visíveis. Municípios sem FCUs conservam o limite municipal. Não foram alterados polígonos ou identificadores oficiais.

## Limites e continuidade

A rodada encerra a conferência territorial deste conjunto de 1.034 registros, mantendo as decisões inconclusivas explícitas. Não encerra uma revisão sistemática formal nem esgota as possibilidades de localizar outras favelas. Há limitações de acesso, nomes históricos, comunidades removidas, limites divergentes e complexos sem desagregação. O acervo não mede toda a produção científica nem a qualidade dos trabalhos.

O site indica as fontes originais; não hospeda os textos ou figuras examinados. Os arquivos integrais de auditoria ficam no projeto local, fora do artefato público. Os scripts `territorios20261205_integrate.py` e `territorios20261205_document.py` reproduzem esta edição congelada: não os reaplique sobre curadorias posteriores. Novas rodadas devem preservar evidências e decisões anteriores, usar a [rotina de atualização](ATUALIZACAO.md) e recalcular a cobertura. Agendamentos continuam adiados.
