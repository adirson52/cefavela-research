# Aprofundamento dos registros municipais

Rodada de 05/12/2026 sobre os **462 trabalhos que tinham município e nenhuma FCU identificada**, a partir da edição `15d472a`. Os 1.034 trabalhos e seus campos bibliográficos foram preservados. Esta rodada acrescentou **153 relações estudo–FCU**, recuperando uma ou mais favelas para **52 trabalhos**. Permanecem **409 trabalhos apenas municipais**.

Houve também **1 correção de abrangência**: o método de um estudo identifica somente uma cidade não nomeada da Região Metropolitana do Rio. A associação anterior à capital foi retirada; a evidência e a decisão anterior permanecem no histórico. Não foi removido nenhum trabalho.

| Medida no acervo completo | Antes | Depois |
| --- | ---: | ---: |
| Trabalhos | 1034 | 1034 |
| Municípios associados | 73 | 74 |
| FCUs distintas | 235 | 306 |
| Trabalhos com FCU | 396 | 448 |
| Trabalhos com várias FCUs | 96 | 117 |
| Relações estudo–FCU | 697 | 850 |

Os resultados do mapa são calculados a partir desses vínculos; o catálogo e os polígonos oficiais não mudaram. FCUs distintas e relações estudo–FCU são medidas diferentes: vários trabalhos podem estudar a mesma favela, e um trabalho pode estudar várias.

## O que foi aprofundado

Foram priorizados nomes não resolvidos, estudos com várias localidades, métodos, quadros, figuras e documentação institucional de equivalências nominais. Os 462 registros receberam decisões de seguimento individual. Em **264 decisões** houve fonte efetivamente consultada nesta rodada; as demais preservam a evidência anterior, sem afirmar nova leitura integral. Tentativas bloqueadas não contam como fonte lida.

| Leitura determinante registrada | Decisões |
| --- | ---: |
| `previous_evidence_only` | 198 |
| `title_abstract` | 55 |
| `full_text_section` | 209 |

`previous_evidence_only` significa conservação da evidência anterior, com pendências explícitas. `full_text_section` refere-se à seção necessária da fonte consultada; quando a nova fonte é uma ficha institucional de apoio, `reading_scope` e `primary_study_reading_level` distinguem essa consulta da leitura do trabalho original. Texto extraído pela ferramenta web conserva essa modalidade e não recebe um HTTP 200 fictício. Nenhuma dessas categorias implica leitura integral do artigo ou revisão humana independente.

| Decisão principal | Trabalhos |
| --- | ---: |
| `no_specific_territory` | 49 |
| `unmatched_name` | 70 |
| `source_unavailable` | 165 |
| `insufficient` | 115 |
| `add` | 52 |
| `confirmed_existing` | 10 |
| `correction` | 1 |

## Exemplos de relações comprovadas

- Terreirão foi relacionado ao Canal das Tachas por identificação explícita da Prefeitura do Rio e pelos locais pesquisados nas fontes originais. Um trabalho analisa o entorno imobiliário; outro pesquisa domicílios. Essa diferença está nas notas.
- O estudo da Travessa Laurinda foi relacionado ao Morro do Alemão com apoio do diagnóstico UFRJ do mesmo projeto, sem expandir para todo o Complexo do Alemão.
- A dissertação sobre Osasco discrimina Vicentina-AA, Rochdale-BJ, Rochdale-M, Aliança-J, Radar e Pinheirinho. A análise documental inclui mudanças e exclusões do projeto; não se afirma que todas as obras foram implantadas. Outros núcleos continuam sem código seguro.
- A pesquisa em Santa Lúcia declara caminhadas por cinco vilas. Barragem Santa Lúcia, Estrela e Santa Rita de Cássia foram associadas; as demais continuam pendentes. Nomear o aglomerado não autorizou atribuir automaticamente todas as FCUs.

## Conferência e rastreabilidade

Cada novo vínculo exige código oficial, município compatível, evidência curta literal e fonte identificada por URL e hash. Uma segunda conferência assistida por IA examinou os contextos e as correspondências. Imagens de mapas e quadros foram vistas quando necessárias, com cadeia de origem da imagem para o PDF; esses arquivos não são hospedados no site.

As [decisões desta rodada](../data/municipal-followup.json) preservam o resultado e as limitações. Cada ficha revista conserva a decisão anterior em `territorial_review_history`; a [auditoria anterior dos 1.034 trabalhos](../data/territorial-review.json) permanece intacta. Os scripts locais desta edição são reprodutores de um snapshot, não a rotina para sobrescrever futuras inclusões.

## Foram lidos todos os 15 mil candidatos?

**Não.** Foram encontrados **15.739 candidatos**, dos quais **1.489 tiveram decisão individual de triagem** (9,46%). Permanecem **14.250 sem triagem individual**. Há três registros sobrepostos entre as 205 decisões iniciais e as 1.287 da expansão; a contagem reconciliada remove essa repetição. Os 1.034 publicados são um subconjunto elegível, não o total da produção científica brasileira.

Rever o território dos trabalhos já publicados não equivale a triar novos candidatos. Fontes indisponíveis, nomes históricos, complexos, comunidades removidas e divergências de limites continuam exigindo curadoria. A [auditoria da busca](../data/discovery-status.json) e a [metodologia](METODOLOGIA.md) explicitam essas diferenças. Esta edição não encerra uma revisão sistemática formal.
