# Triagem Claude por título e resumo: busca por termos gerais

Em 08/12/2026 entraram no acervo os trabalhos achados pela nova busca por termos gerais, feita no OpenAlex, no Crossref e no Europe PMC. Depois da [rodada final](CURADORIA_CLAUDE_TRIAGEM_FINAL_20261206.md) e da [revisão dos pendentes](CURADORIA_CLAUDE_PENDENTES_20261206.md), a busca deixou de usar nomes de favelas. Ela passou a usar só palavras gerais, como favela, assentamento precário, aglomerado subnormal, palafita e *slum* com Brasil. Os candidatos com DOI que ainda não estavam no acervo receberam decisão individual.

A triagem foi assistida por IA (Claude), e a integração foi autorizada pelo responsável do acervo. Não houve leitura do texto integral, segundo revisor humano nem revisão formal.

- **Resultado:** 2.377 candidatos com DOI decididos. São 390 incluídos, 1.920 excluídos e 67 pendentes.
- **Ocupações organizadas:** 6 exclusões antigas foram revistas (ver abaixo). Delas, 4 passaram a incluídas e 2 ficaram pendentes.
- **Acervo:** passa de 2.705 para 3.099 estudos, com 156 municípios, 543 FCUs e 1.543 relações estudo–FCU. São 202 trabalhos associados a mais de uma FCU. Na janela 2017–2026 ficam 3.003 estudos; os outros 96 estão no histórico.
- **Novos trabalhos (394):**
  - 284 artigos;
  - 53 trabalhos em anais;
  - 31 teses ou dissertações;
  - 20 capítulos de livro;
  - 2 preprints;
  - 2 verbetes;
  - 2 outras publicações científicas.

## Como a busca funcionou

1. **Termos gerais.** Os termos fortes em português são, entre outros, favela, favelização, assentamento precário, aglomerado subnormal, ocupação irregular, núcleo urbano informal, palafita, mocambo e cortiço. Os termos fortes em inglês (*slum*, *informal settlement*, *squatter settlement* e outros) sempre vão junto com Brasil. Termos fracos, como comunidade, morro, vila e ocupação, só valem quando o texto também traz um termo forte ou o nome de uma favela do IBGE com o município.
2. **Marca de território.** Título e resumo foram comparados com o cadastro de favelas e comunidades urbanas do IBGE (Censo 2022). A marca serviu para dar prioridade na leitura e não excluiu ninguém.
3. **Leitura.** A leitura por título e resumo seguiu os critérios das rodadas anteriores. Decisões já tomadas foram reaproveitadas pelo DOI.

A coleta dos termos fracos no OpenAlex ainda não terminou, porque o limite diário gratuito da API restringe o ritmo. Esta rodada usa o retrato de 07/12/2026.

## Mudança de regra: ocupações urbanas organizadas

Em 08/12/2026, o responsável do acervo decidiu incluir as ocupações urbanas organizadas por movimentos de moradia, como as da Izidora e a Dandara, em Belo Horizonte, a Vila Soma, em Sumaré, e a Cidade Locomotiva, em Ribeirão Preto. A convenção das rodadas de 06/12, que as excluía, foi revogada.

- **Nesta rodada:** 56 ocupações organizadas entraram. Outras 2 ficaram pendentes por não terem registro na Crossref.
- **Rodadas anteriores:** 13 exclusões antigas que citavam ocupações foram relidas.
  - Entraram 4: duas sobre a Ocupação Vitória, na Izidora, uma sobre Dandara e Camilo Torres e uma sobre saúde em ocupações.
  - Ficaram pendentes 2: uma não tem resumo e a outra não tem registro na Crossref.
  - As demais seguem fora. São ocupações de prédios no centro de São Paulo, de Belo Horizonte e do Rio de Janeiro, ou casos em que o resumo não indica o tipo de ocupação nem o lugar.

Ocupações em prédios, cortiços, conjuntos habitacionais, loteamentos e quilombos continuam fora do recorte.

## Critérios

- **Metadados:** título, autoria e ano conferidos na Crossref. 12 trabalhos com DOI registrado fora da Crossref, como Zenodo e DataCite, ficaram pendentes, como nas rodadas anteriores.
- **Elegibilidade:** a favela ou comunidade urbana brasileira precisa ser objeto do estudo.
- **Síntese:** própria, escrita a partir do resumo.
- **Método:** nenhuma ficha desta rodada registrou abordagem, porque a regra exige frase literal de método no resumo e esse campo não foi preenchido nesta leitura.

Motivos de exclusão mais comuns:

- nome igual ao de uma favela só por coincidência (517);
- não trata de favela (259);
- favela só como contexto (173);
- discussão jurídica ou de política geral (121);
- recurso ambiental como objeto (118);
- paratexto (99);
- comunidade quilombola ou tradicional (83);
- dados, figura ou suplemento (78);
- fora do Brasil (63).

## Território

Cada vínculo cita um trecho literal do título ou do resumo. FCUs só são vinculadas quando a favela e o município aparecem no texto e o nome corresponde ao catálogo de 2022.

| Situação | Fichas | Critério |
|---|---|---|
| Com associação documentada | 363 | Município ou FCU nomeados no título ou resumo |
| Só abrangência ampla | 30 | Nacional, estadual ou metropolitana |
| Sem território indicado | 1 | O resumo não indica o lugar com segurança |

São 245 vínculos estudo–FCU novos, 113 deles com FCUs que ainda não estavam no mapa. Em 104 fichas há nomes preservados sem polígono.

Em 214 trechos, o texto guardado juntava o fim do título com o começo do resumo. Antes da integração, cada um foi cortado para um texto só, o título ou a frase do resumo que nomeia o lugar.

## Quanto da busca foi examinado

O universo passa a incluir os 3.643 candidatos novos da busca geral e chega a 19.382 candidatos únicos. Desses, 15.875 (81,91%) têm decisão individual. Os 3.507 restantes são os 2.241 sem triagem das rodadas anteriores mais os 1.266 sem DOI da busca geral, que ainda aguardam decisão. Dos candidatos com decisão:

- 3.099 foram incluídos;
- 11.959 foram excluídos;
- 631 aguardam fonte ou identificador;
- 186 estão retidos por validação.

## Limitações

- A leitura restrita ao resumo subestima o recorte territorial e o método.
- O resumo pode não refletir a amostra real.
- Os 1.266 candidatos sem DOI e os termos fracos ainda em coleta não foram triados.
- A reconferência de uma amostra de 30 inclusões, sorteadas com a semente 20261208, confirmou 29. A outra foi corrigida para exclusão antes da integração.

Registro completo das decisões: [data/curation-rounds/2026-12-08-claude-busca-geral.json](../data/curation-rounds/2026-12-08-claude-busca-geral.json).
