# Curadoria de textos — marco de 1.000 candidatos

Data da revisão: 05/12/2026. Foram examinados **20 candidatos** com DOI e texto disponível, priorizando nomes de favelas e pesquisas com vários territórios. As vinte referências tiveram existência, metadados, elegibilidade, síntese e recorte conferidos em seções selecionadas. Foram incorporadas à base de 1.063 registros, que passa a **1.083 trabalhos**. Nenhuma ficha anterior foi modificada nesta rodada.

## Territórios

A rodada acrescenta **32 relações estudo–FCU**, incluindo **dez FCUs que ainda não tinham estudos no acervo**. O conjunto passa a **75 municípios, 330 FCUs e 930 relações estudo–FCU**. Há **488 trabalhos com ao menos uma FCU** e **133 com mais de uma FCU**. Esses indicadores descrevem a cobertura desta base, não o universo da produção científica.

- **Uberlândia:** o texto e a Figura 9 permitiram relacionar Glória, Fidel Castro, Maná, Santa Clara e Bom Jesus. Outros nove nomes da figura foram preservados para reconciliação cartográfica. As 24 ocorrências de ocupação relatadas para 2011–2016 não foram transformadas em 24 FCUs atuais.
- **Belo Horizonte:** um estudo de homicídios declara dez favelas/aglomerados; cinco receberam códigos seguros nesta rodada. Outro artigo do projeto BH-Viva analisa somente 37 entrevistas de Morro das Pedras, embora o projeto maior inclua quatro favelas. A amostra do projeto não foi atribuída ao artigo.
- **Rio de Janeiro:** uma pesquisa de métodos mistos envolve cinco nomes de comunidades ao longo de duas etapas. A ficha distingue campo qualitativo, inquérito e pré-teste; quatro comunidades têm correspondência FCU. Cidade de Deus permanece nominal.
- **Salvador:** quatro áreas são declaradas no inquérito sobre leptospirose. Nova Sussuarana e Arenoso foram vinculadas; a figura inspecionada não resolve a composição dos polígonos de Jardim Santo Inácio/Mata Escura e Calabetão.

Recortes históricos, bairros, complexos e áreas regularizadas não foram equiparados a polígonos por proximidade ou semelhança parcial. Pseudônimos usados pelos autores para proteger participantes permanecem sem localização específica. Campos exploratórios explicitamente nomeados são diferenciados dos campos principais anonimizados.

## Fontes e leitura

As vinte consultas Crossref e as vinte fontes de texto retornaram HTTP 200. Dezenove links DOI abriram a página editorial; uma editora retornou 403 à consulta automatizada, e a versão editorial foi conferida no repositório público da Universidade de Utrecht. Bloqueio de uma editora não foi tratado como inexistência do artigo.

Uma rota do repositório devolveu HTML intermediário com HTTP 200. Essa resposta não foi aceita como PDF: o arquivo foi recuperado pelo portal oficial de pesquisa da mesma universidade e seu SHA-256 coincidiu com o texto originalmente extraído. Status HTTP e conteúdo recuperado são verificações distintas.

Foram lidos resumos, métodos e seções pertinentes ao território e à síntese. Figuras foram inspecionadas quando necessárias. Cada ficha registra páginas/seções, trechos curtos, fontes, hashes e o alcance da leitura. Os textos completos, imagens de inspeção e recibos locais não fazem parte do site nem do repositório público.

Foram corrigidos, com histórico, o título completo e o ano editorial do artigo de Uberlândia, a ordem dos nomes dos autores do artigo sobre educação em Salvador e o ano editorial do artigo de Márcia Pereira Leite. Iniciais não foram expandidas por suposição.

## Versões e deduplicação

O artigo *Autoconstrução e produção da cidade* tem tradução editorial com outro DOI. A relação `has-translation` foi conferida na Crossref; há uma única ficha, com o DOI original, o título alternativo e o vínculo com a tradução.

A rotina de deduplicação agora considera também relações já documentadas em `related_versions`, em ambos os sentidos. Isso sinaliza uma tradução mesmo com título em outro idioma ou autoria abreviada, tanto na fila quanto na ingestão. A sinalização exige decisão curatorial e não junta trabalhos automaticamente. Relações ainda desconhecidas continuam dependendo de conferência nas fontes.

## Ritmo da publicação e validação

Por decisão do usuário, esta execução integral adota marcos de **500 candidatos processados**. Esta entrega corresponde ao marco de 1.000, atingido antes da publicação; o seguinte é 1.500. O contador se refere ao processamento do Python. Ele não representa quantidade de artigos validados, de textos completos ou de leituras concluídas. Cada publicação inclui somente as fichas cuja curadoria terminou. Essa decisão não reativa agendamentos mensais nem estabelece aprovação científica automática.

A base foi validada com `scripts/ingestion.py` antes da aplicação. Os 37 testes Node e 26 testes Python passaram. No navegador local, as vinte novas fichas abriram seus recortes e fontes; os quinze cenários gerais verificaram filtros, exportações, mapa, recuperação de falhas e resoluções de 360 a 1920 pixels. O teste do lote passou a considerar também artigos com FCUs em uma cidade e vínculo apenas municipal em outra.

As decisões individuais e as contagens estão no [registro da rodada](../data/curation-rounds/2026-12-05-marco1000.json). A publicação utiliza o workflow oficial do GitHub Pages; a checagem pública deve confirmar o conteúdo implantado, não apenas o sucesso do workflow.

## Limites

Curadoria assistida por IA, com leitura de seções selecionadas e sem segundo revisor humano independente. Não constitui revisão sistemática formal ou avaliação da qualidade metodológica. Os vinte candidatos desta rodada foram incluídos, mas há reconciliações territoriais pendentes dentro de fichas válidas. A análise do universo de 15.739 candidatos permanece em curso, assim como as pendências das rodadas anteriores.
