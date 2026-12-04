# Fontes cartográficas e derivação para a web

Versão conferida em 4 de dezembro de 2026. O mapa representa a base territorial de referência de **2022**, com a atualização oficial das FCUs não setorizadas publicada em 10 de abril de 2026. Não é uma malha municipal de 2026.

## Cobertura e significado dos números

O catálogo contém 27 Unidades da Federação, 5.570 unidades municipais da referência 2022 e 14.511 Favelas e Comunidades Urbanas (FCUs). As unidades municipais compreendem 5.568 municípios, o Distrito Federal e Fernando de Noronha. As áreas operacionais Lagoa Mirim (`4300001`) e Lagoa dos Patos (`4300002`), presentes na malha distribuída pelo IBGE, ficam fora da lista de municípios.

As FCUs estão separadas pelo campo `setorizado`:

| Categoria | Códigos FCU únicos | Municípios |
| --- | ---: | ---: |
| Setorizadas (`SIM`) | 12.348 | 656 |
| Não setorizadas (`NAO`) | 2.163 | Incluídos no total abaixo |
| União das duas fontes | 14.511 | 707 |

O total de 14.511 inclui as duas categorias. Não deve ser apresentado como o número de FCUs setorizadas divulgado pelo Censo. O arquivo não setorizado contém 2.192 partes, reunidas em 2.163 códigos oficiais; partes do mesmo código formam uma única feição, que pode ser um multipolígono.

Todas as unidades municipais possuem polígonos navegáveis, independentemente da existência de estudos no acervo. Quando `fcu_path` é `null`, o município não tem FCUs nesta combinação de fontes. Isso não comprova ausência de ocupação informal. Ausência de estudos no acervo também não comprova ausência de pesquisa no território.

## Fontes públicas, créditos e condições de uso

| Fonte | Arquivo público | Referência | Condição de uso documentada |
| --- | --- | --- | --- |
| IBGE, Malha Municipal | [BR_UF_2022.zip](https://geoftp.ibge.gov.br/organizacao_do_territorio/malhas_territoriais/malhas_municipais/municipio_2022/Brasil/BR/BR_UF_2022.zip) | 2022 | Licença compatível com CC BY 4.0, conforme condições de uso da Malha Municipal Digital |
| IBGE, Malha Municipal | [BR_Municipios_2022.zip](https://geoftp.ibge.gov.br/organizacao_do_territorio/malhas_territoriais/malhas_municipais/municipio_2022/Brasil/BR/BR_Municipios_2022.zip) | 2022 | Mesmas condições da MMD |
| IBGE, Censo Demográfico | [poligonos_FCUs_shp.zip](https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Favelas_e_comunidades_urbanas_Resultados_do_universo/arquivos_vetoriais/poligonos_FCUs_shp.zip) | 2022 | Uso público com atribuição ao IBGE, conforme catálogo institucional MetaFavela |
| IBGE, Censo Demográfico | [FCUs_nao_setorizadas_shp_20260410.zip](https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Favelas_e_comunidades_urbanas_Resultados_do_universo/arquivos_vetoriais/FCUs_nao_setorizadas_shp_20260410.zip) | 2022; atualização de 10/04/2026 | Uso público com atribuição ao IBGE; distribuído na mesma página oficial do produto |

As [Informações Técnicas e Legais da MMD, p. 8 (p. 10 do PDF)](https://www.ibge.gov.br/biblioteca/visualizacao/livros/liv102152.pdf#page=10) explicitam a condição compatível com [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), com atribuição. A licença da malha não é automaticamente atribuída a outras bases. Para FCUs, o [catálogo MetaFavela, do CEFAVELA/UFABC](https://metafavela.pesquisa.ufabc.edu.br/catalogo/favelas-e-comunidades-urbanas-2022/) registra disponibilidade ao público com observância de princípios éticos e crédito ao criador. O arquivo ZIP de FCUs não contém licença SPDX própria; por isso o portal registra a condição documentada de uso público com atribuição, sem afirmar que seja CC BY.

A [página oficial do produto](https://www.ibge.gov.br/geociencias/organizacao-do-territorio/tipologias-do-territorio/15788) disponibiliza tanto os polígonos setorizados quanto os não setorizados e identifica a atualização destes últimos. A [ficha do Quadro Geográfico, pp. 2–3](https://www.ibge.gov.br/apps/quadrogeografico/pdf/qg_2022_670_fcu.pdf) explica a composição dos códigos FCU: 11 dígitos, sendo os sete iniciais referentes ao município.

Crédito usado no mapa: **Fonte: IBGE, Censo Demográfico 2022 e Malha Municipal 2022. Generalização cartográfica: CEFAVELA Research.** Os derivados não constituem uma nova delimitação oficial nem implicam endosso do IBGE ao portal.

## Reutilização do Preditor/Revelando

A base nacional de FCUs empregada pelo Preditor foi lida sem alterações. As duas fontes oficiais foram baixadas novamente, verificadas por SHA-256 e recompostas pela mesma regra de união de partes por código. A comparação confirmou **14.511 códigos, nomes, atributos e geometrias topologicamente iguais** à base do Preditor, no sistema de referência de origem. Uma geometria inválida da fonte setorizada foi reparada na recomposição, reproduzindo a correção que já existia na base original.

As geometrias FCU do Preditor foram então reutilizadas para gerar a versão de exibição. Nenhum polígono foi substituído por centroide. Não foram incorporados grades preditivas, probabilidades, contas, percepções, telemetria ou dados de usuários. A consulta aos arquivos `con-dataset.js`, `con-app.js` e `area-picker.js` documentou a compatibilidade da navegação e dos códigos; os sistemas de origem permaneceram inalterados.

## Ajustes de vínculo municipal no derivado

Sete registros não setorizados têm `cd_mun` incorreto tanto no download público quanto na base do Preditor. Para esses registros, os sete dígitos iniciais de `cd_fcu`, o nome oficial do município e a localização integral do polígono concordam. A relação `municipality_id` foi normalizada apenas no derivado do portal. O valor recebido permanece em `source_cd_mun`; o código `id`/`cd_fcu` e a geometria original não foram alterados para essa correção.

| Código FCU preservado | FCU | `cd_mun` recebido | `municipality_id` | Município confirmado | Polígono dentro do município |
| --- | --- | --- | --- | --- | ---: |
| 27043020357 | Rua Manoel Araújo | 2704032 | 2704302 | Maceió | 100% |
| 27043020358 | Travessa Mensageiro Nedson | 2704032 | 2704302 | Maceió | 100% |
| 29199260002 | Terra Prometida | 2903201 | 2919926 | Madre de Deus | 100% |
| 52087070185 | Ocupação Recanto do Bosque | 5008707 | 5208707 | Goiânia | 100% |
| 52087070186 | Ocupação São Marcos | 5008707 | 5208707 | Goiânia | 100% |
| 52087070188 | Ocupação Padre Pereira (Parte I) | 5008707 | 5208707 | Goiânia | 100% |
| 52087070190 | Ocupação Solar Ville | 5008707 | 5208707 | Goiânia | 100% |

A proporção foi medida com os polígonos originais de FCU e município, antes da simplificação. Os registros de `source_metadata_corrections` em [provenance.json](../data/provenance.json) guardam os valores e o fundamento de cada ajuste. Nenhum arquivo do IBGE ou do Preditor foi modificado.

## Duas divergências espaciais mantidas e sinalizadas

A conferência independente da localização encontrou o ponto interno de 14.509 das 14.511 FCUs dentro do município atribuído oficialmente. Duas FCUs apresentam desacordo entre a atribuição censitária e os limites da malha municipal de 2022:

| FCU | Município indicado pelo código e nome na fonte | Localização na malha municipal | Decisão |
| --- | --- | --- | --- |
| Coqueiral (`27043020215`) | Maceió | Polígono fora da malha de Maceió; ponto interno em Satuba | Preservar o código e a atribuição oficial a Maceió |
| Vila São Joaquim - Quitandinha (`33039060046`) | Petrópolis | Aproximadamente 6,77% do polígono dentro de Petrópolis; ponto interno em Duque de Caxias | Preservar o código e a atribuição oficial a Petrópolis |

Esses casos diferem dos sete erros de campo corrigidos: código e nome oficial concordam com a atribuição, enquanto a geometria diverge. O portal não desloca o polígono nem muda o município por inferência. Ambos os registros recebem `municipality_geometry_conflict: true` e uma `cartographic_note` visível ao selecionar a FCU. A evidência está em `spatial_parent_check` no manifesto público.

## Sistemas de referência e simplificação

As fontes são polígonos em **SIRGAS 2000, EPSG:4674**. A simplificação Douglas–Peucker foi calculada em **SIRGAS 2000 / Brazil Polyconic, EPSG:5880**, em metros, preservando a topologia de cada feição. Os derivados foram convertidos para **WGS 84, EPSG:4326**, em GeoJSON com longitude primeiro e latitude depois, seis casas decimais e orientação dos anéis conforme RFC 7946.

| Nível | Tolerância máxima | Vértices na origem | Vértices no derivado | Erro relativo de área, percentil 95 | Erro relativo máximo |
| --- | ---: | ---: | ---: | ---: | ---: |
| UF | 600 m | 1.138.650 | 28.411 | 0,0792% | 0,1997% |
| Município | 80 m | 16.910.220 | 1.443.125 | 0,1876% | 3,3275% |
| FCU | 1 m, adaptativa | 740.231 | 470.786 | 0,3209% | 1,1828% |

Para FCUs, a tolerância é reduzida pela metade quando o erro relativo de área excede 0,5% ou a diferença simétrica excede 2,5%, até 0,03125 m. Esses controles antecedem a quantização de coordenadas. Os erros finais da tabela incluem a quantização, que tem efeito relativo maior nas feições pequenas. As áreas usadas na verificação são métricas calculadas no mesmo sistema projetado, não os valores oficiais de área territorial do IBGE.

Os arquivos servem para localização e navegação. Não servem para cálculo de área, limites cadastrais, regularização fundiária, avaliação de risco ou medição de expansão urbana. A simplificação é individual, não uma generalização conjunta de toda a cobertura; divisas contíguas podem apresentar pequenas diferenças. A precisão numérica das coordenadas também não equivale à precisão posicional da fonte.

## Organização e volume

| Recurso | Conteúdo | Tamanho sem compressão | Gzip calculado |
| --- | --- | ---: | ---: |
| `data/territories.json` | Índice sem geometrias, códigos, nomes, caixas e caminhos | 3,23 MB | 637 KB |
| `data/brazil-states.geojson` | 27 polígonos estaduais | 670 KB | 221 KB |
| `data/municipalities/*.geojson` | 27 arquivos, um por UF | Maior: MG, 4,95 MB | Maior: MG, 1,60 MB |
| `data/fcus/*.geojson` | 707 arquivos, um por município com FCUs | Maior: São Paulo, 1,46 MB | Maior: São Paulo, 347 KB |
| Conjunto acima | 736 arquivos | 52,63 MB | 15,59 MB |

Valores decimais; o manifesto `provenance.json` acrescenta cerca de 155 KB. Gzip foi calculado localmente para estimar compressibilidade; não é promessa de cabeçalho HTTP ou de tempo de transferência da hospedagem. A arquitetura carrega somente a camada municipal da UF escolhida e a camada FCU do município escolhido. Nenhuma camada nacional completa de geometrias FCU é requerida na abertura.

## Verificações e rastreabilidade

Os 736 arquivos foram abertos por HTTP local, com status 200, parse JSON e conferência de tamanho e SHA-256. Foram verificados unicidade e formato dos códigos, correspondência de pais/UF/caminhos, cobertura completa do catálogo, caixas de enquadramento, coordenadas finitas dentro da extensão brasileira, orientação dos anéis e validade de todas as 20.108 feições. O resultado contém 19.595 polígonos e 513 multipolígonos, sem geometria vazia. Os seis arquivos de origem acompanhados permaneceram idênticos por SHA-256 antes e depois.

O tempo mediano de HTTP local mais parse JSON foi de aproximadamente 13 ms por arquivo; percentil 95 de 26 ms e máximo de 96 ms. Esses valores não medem a rede pública nem a renderização no navegador. A validação de interação, seleção e zoom é realizada pelos testes da interface do portal.

[provenance.json](../data/provenance.json) registra URLs e hashes dos downloads, data de coleta, métricas de simplificação, correções documentadas e hashes de cada derivado. O processo é reproduzível pelos scripts `cartografia_fontes.py`, `cartografia_construir.py` e `cartografia_verificar.py`, mantidos na pasta de scripts do projeto. Downloads integrais, caminhos locais e relatórios de execução ficam fora do conteúdo publicado.
