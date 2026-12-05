# Curadoria bibliográfica do Atlas v2: protocolo executado e resultados

Rodada de 04/12/2026, America/Sao_Paulo. Janela de recuperação principal: 01/01/2017 a 04/12/2026. Ano de 2026 parcial. Curadoria assistida por IA, com decisão individual sobre títulos e resumos. Acervo anterior preservado.

## Resultado e estatuto científico

A edição derivada contém **197 publicações com DOI conferido**, sendo 109 preservadas da edição anterior e 88 novas inclusões. Dessas novas, 84 não constavam sequer do pool anterior de candidatos. São 170 publicações de 2017–2026 e 27 anteriores, mantidas como acervo histórico. Uma ficha anterior identificada apenas por PMID foi preservada localmente e retirada da edição pública v2 por ausência de DOI. Há 21 municípios documentados e 54 combinações nominais de comunidade/município, antes da revisão cartográfica do coordenador. Nenhum código FCU novo foi atribuído por este módulo.

Este é um **atlas operacional com busca ampliada e triagem parcial**, não uma revisão de escopo formal concluída. A seleção não teve segundo revisor humano independente, leitura integral sistemática, adjudicação de conflitos ou avaliação de risco de viés/qualidade. Publicação no atlas comprova o vínculo bibliográfico e a pertinência operacional conferida no material lido; não constitui certificação dos resultados ou do periódico. A presença de 43 abordagens não identificadas é deliberada: resumos insuficientes não foram completados por inferência.

O relato utiliza os princípios de transparência de [PRISMA-ScR](https://www.prisma-statement.org/scoping) e de documentação de buscas de [PRISMA-S](https://doi.org/10.1186/s13643-020-01542-z). Essas diretrizes orientam o relato; não substituem a execução de uma revisão formal. Não se reivindica cumprimento integral do JBI ou revisão duplo-cega. Os links dessas duas fontes foram abertos nesta rodada; não foram usados como justificativa para inventar etapas não executadas.

## Pergunta, escopo e elegibilidade operacional

Interesse: publicações que investiguem favelas e assentamentos informais brasileiros como objeto principal, subtema relevante, população estudada ou comparação. Autoria e nacionalidade não restringem a entrada. Estudos internacionais comparativos podem entrar quando o componente brasileiro está documentado. O caso de Rio de Janeiro em comparação com Guangzhou e Mumbai foi mantido como comparação, sem atribuir territórios estrangeiros ao catálogo IBGE.

São aceitos artigos, revisões, protocolos, preprints identificados, trabalhos em anais, capítulos, dissertações e notas/relatos de pesquisa com DOI. Tipos permanecem separados: uma entrevista publicada, um protocolo, sete preprints e uma Nota CEFAVELA não são apresentados como estudos empíricos revisados por pares. A janela é definida pelo ano editorial; dissertações usam a data de defesa (`approved`) quando o depósito Crossref não possui publicação. Datas de depósito não substituem automaticamente o ano da obra.

Critérios de inclusão na nova edição: DOI confirmado no registro, título/ano/autoria correspondentes, URL HTTPS da fonte, pertinência lida em título/resumo, síntese própria apoiada no material e território descrito no grau possível. A localização da instituição do autor nunca foi usada como área pesquisada. Quando o resumo não informa o município, o recorte permanece indeterminado ou regional. Nomes de favelas não são automaticamente convertidos em polígonos oficiais, e áreas, complexos e topônimos históricos não são tratados como FCUs equivalentes.

Exclusão territorial concreta: DOI `10.33448/rsd-v12i14.44488`, sobre solos de propriedade rural em Paraisópolis/MG, não é estudo da favela de Paraisópolis em São Paulo. A evidência do título basta para essa exclusão operacional. Dois outros candidatos ficaram aguardando leitura de fonte melhor: o material recuperado de “Morro da Favela” contém notas de rodapé no campo resumo; o relato “Memórias de Paraisópolis” não comprova, no resumo disponível, o município e o recorte favela.

## Estratégia de busca efetivamente executada

Não foi adotado teto de 100/200 resultados por fonte. A página de 200 no OpenAlex e de 500 em Crossref/Europe PMC é apenas a unidade de paginação. Todas as **23 consultas abaixo foram paginadas até o esgotamento informado pela fonte**, conferindo a soma das páginas contra o total. Isso não significa exaustividade da literatura: registros fora dos termos, fontes não cobertas, falhas de indexação, idioma e ausência de resumo podem permanecer invisíveis.

Crossref: endpoint `https://api.crossref.org/works`, `query.title`, filtro `from-pub-date:2017-01-01,until-pub-date:2026-12-04`, `rows=500`, cursor. A busca é lexical por título; `assentamentos` e `slum` recuperam muitos itens que exigem exclusão posterior, inclusive assentamentos rurais e pesquisas de outros países. O [método de paginação documentado pelo Crossref](https://www.crossref.org/documentation/retrieve-metadata/rest-api/tips-for-using-the-crossref-rest-api/) foi consultado.

OpenAlex: endpoint `https://api.openalex.org/works`, filtro `title_and_abstract.search`, datas de publicação e `per-page=200`. A tentativa inicial de cursor além da primeira página retornou HTTP 401. A própria resposta orientou paginação pública `page=2`, `page=3` etc., até 10 mil resultados por consulta; essa alternativa pública funcionou. A maior consulta teve 6.360 resultados e foi integralmente recuperada em 32 páginas. Não se usou busca em texto integral, chave ou contorno de autenticação. O serviço informou orçamento compartilhado por IP de US$0,10/dia, com custo indicado de US$0,001 por chamada; não houve esgotamento dessa cota na coleta final.

Europe PMC: endpoint `https://www.ebi.ac.uk/europepmc/webservices/rest/search`, consulta em `TITLE_ABS`, `FIRST_PDATE`, `resultType=core`, cursor e página de 500. Recuperou todos os 264 resultados informados, sem limite operacional adicional.

SciELO: o portal de busca `https://search.scielo.org/` retornou HTTP 403 e desafio de navegador. A tentativa e o corpo de resposta foram preservados; não se simulou cobertura integral do SciELO. Metadados de seus periódicos recuperados por Crossref/Europe PMC e páginas editoriais são fontes complementares, não equivalem a uma busca completa do portal.

Busca complementar dirigida: quatro páginas da série Notas de Pesquisa CEFAVELA e oito páginas editoriais de dissertações da USP. Nenhum PDF ou texto integral de artigo foi baixado ou incluído no dataset público. Os brutos da rodada consistem em respostas de metadados/resumos, páginas editoriais e respostas de erro; permanecem locais.

| Fonte | Consulta literal | Recuperados | Páginas | Situação |
|---|---|---:|---:|---|
| Crossref | `favela` | 782 | 2 | esgotada |
| Crossref | `favelas` | 786 | 2 | esgotada |
| Crossref | `slum` | 3683 | 8 | esgotada |
| Crossref | `slums` | 2674 | 6 | esgotada |
| Crossref | `Rocinha` | 85 | 1 | esgotada |
| Crossref | `Paraisópolis` | 36 | 1 | esgotada |
| Crossref | `Heliópolis` | 20 | 1 | esgotada |
| Crossref | `Jacarezinho` | 65 | 1 | esgotada |
| Crossref | `Manguinhos` | 194 | 1 | esgotada |
| Crossref | `Vidigal` | 29 | 1 | esgotada |
| Crossref | `favelização` | 14 | 1 | esgotada |
| Crossref | `palafitas` | 13 | 1 | esgotada |
| Crossref | `mocambos` | 10 | 1 | esgotada |
| Crossref | `assentamentos` | 747 | 2 | esgotada |
| OpenAlex | `favela` | 6360 | 32 | esgotada |
| OpenAlex | `(slum OR slums OR "informal settlement" OR "informal settlements") AND (Brazil OR Brasil OR "Rio de Janeiro" OR "São Paulo" OR Salvador)` | 1248 | 7 | esgotada |
| OpenAlex | `Paraisópolis` | 185 | 1 | esgotada |
| OpenAlex | `Rocinha` | 369 | 2 | esgotada |
| OpenAlex | `Heliópolis` | 674 | 4 | esgotada |
| OpenAlex | `"Complexo da Maré"` | 158 | 1 | esgotada |
| OpenAlex | `"assentamentos precários"` | 309 | 2 | esgotada |
| OpenAlex | `"aglomerados subnormais"` | 136 | 1 | esgotada |
| EuropePMC | `(TITLE_ABS:favela* OR TITLE_ABS:slum* OR TITLE_ABS:"informal settlement" OR TITLE_ABS:"informal settlements" OR TITLE_ABS:shantytown* OR TITLE_ABS:Rocinha OR TITLE_ABS:Paraisopolis OR TITLE_ABS:Heliopolis) AND (TITLE_ABS:Brazil* OR TITLE_ABS:Brasil* OR TITLE_ABS:"Rio de Janeiro" OR TITLE_ABS:Salvador OR TITLE_ABS:"Sao Paulo" OR TITLE_ABS:"São Paulo") AND FIRST_PDATE:[2017-01-01 TO 2026-12-04]` | 264 | 1 | esgotada |

Os parâmetros, URLs resolvidas, timestamps UTC, tentativas, códigos HTTP e arquivos de cada página estão nos manifests `search_crossref.json`, `search_openalex.json`, `search_europepmc.json`, `search_scielo.json` e nos brutos. `search_openalex_cursor_initial.json` conserva a tentativa que exigiu a alternativa de paginação.

## Fluxo real de identificação, triagem e inclusão

| Etapa | Contagem | Interpretação |
|---|---:|---|
| Ocorrências recuperadas nas 23 consultas | 18.841 | Crossref 9.138; OpenAlex 9.439; Europe PMC 264 |
| Candidatos herdados incorporados à deduplicação | 466 | Pool anterior preservado |
| Ocorrências combinadas | 19.307 | Não são artigos únicos |
| Ocorrências duplicadas por chave | 3.571 | DOI normalizado ou identificador da fonte |
| Chaves distintas após deduplicação | 15.736 | Podem conter versões e duplicatas sem DOI ainda não reconhecidas |
| Notas dirigidas ausentes do pool | 3 | A Nota 1 já estava recuperada; demais adicionadas à auditoria |
| Universo operacional de chaves | 15.739 | Pool combinado com busca dirigida |
| Registros ainda sem triagem individual | 15.534 | Sinal automático serve apenas para priorizar leitura |
| Registros com decisões individuais nesta consolidação | 205 | 110 anteriores reexaminados; 92 novos avaliados; 3 casos adicionais |
| Publicações incluídas no atlas | 197 | 109 DOI anteriores + 88 novos |
| Tematicamente aceitos, DOI ainda não confirmado | 4 | Não publicados |
| Fonte insuficiente para decidir | 2 | Não publicados |
| Excluído por território incompatível | 1 | Paraisópolis/MG rural |
| Ficha histórica sem DOI fora da edição | 1 | PMID 20487610 preservado |

O arquivo `pending_candidates.json` contém 15.542 registros fora da publicação, incluindo os dois excluídos explicitamente. **15.540 permanecem pendentes**, sendo 15.534 sem triagem individual, quatro com identificação DOI pendente e dois com fonte insuficiente. Não se conhece a elegibilidade dos 15.534 ainda não lidos e não se estimou a quantidade final de estudos elegíveis. Eles não foram marcados como exclusões apenas por falta de tempo de curadoria.

As decisões estão separadas em `screening_decisions.json`, `pending_candidates.json` e `method_decisions.json`. O código `atlas_bibliografia_decisoes.py` contém cada síntese, classificação e trecho após leitura, permitindo revisão pontual. A priorização inicial favoreceu lacunas temáticas e lugares específicos, portanto a seleção publicada não deve ser usada como amostra representativa da distribuição da pesquisa brasileira.

## Extração, métodos e territórios

Foram relidos 108 resumos das fichas anteriores com DOI, um trecho anterior insuficiente e o resumo da ficha com PMID. Nos novos casos, a leitura individual cobriu 92 decisões de pertinência, das quais 88 passaram pela verificação bibliográfica. Sínteses foram redigidas em português e preservam limites como associação observacional, proposta sem implantação e preprint. Não foi aplicada classificação metodológica por palavras isoladas. Técnicas como entrevista estruturada e regressão não foram confundidas com abordagem qualitativa; uso de censo em história das categorias não foi rotulado automaticamente como quantitativo.

| Abordagem | Publicações |
|---|---:|
| Métodos mistos | 16 |
| Quantitativa | 54 |
| Qualitativa | 63 |
| Não identificada | 43 |
| Não se aplica | 21 |

`research_design` registra somente os desenhos/técnicas descritos. `method_evidence` traz fonte, trecho, nível de leitura, situação e anotação. Algumas combinações de medidas e campo qualitativo foram classificadas como métodos mistos com nota de que o resumo não nomeia um desenho formal. Quando a combinação de fontes não demonstra integração, a abordagem fica não identificada. Ensaios, notas teóricas e relatos sem classificação empírica usam “Não se aplica” quando adequado. A decisão pode ser refinada por leitura integral futura.

Os 21 códigos municipais foram confrontados com o catálogo IBGE do projeto. `community_evidence` contém frases do resumo/título que incluem o topônimo, não apenas uma frase sobre a cidade. Os vínculos públicos FCU são responsabilidade da etapa de integração e revisão cartográfica. Paraisópolis/SP, o Complexo Paraisópolis e o município homônimo mineiro foram tratados separadamente. Para comunidades sem município explícito, não se preencheu código por reputação do nome.

| Tema principal | Publicações |
|---|---:|
| Mobilidade e acessibilidade | 5 |
| Participação e cultura | 23 |
| Cartografia e métodos | 17 |
| Educação e juventude | 7 |
| Urbanização e habitação | 25 |
| Saúde e bem-estar | 33 |
| Ambiente e riscos | 17 |
| Saneamento e infraestrutura | 17 |
| Território e sociedade | 19 |
| Políticas públicas e direitos | 25 |
| Trabalho e economia | 9 |

A taxonomia distingue abordagem, desenho, tipo de publicação e tema. Os 88 acréscimos ampliam especialmente urbanização, política pública, cultura, cartografia, educação, trabalho e mobilidade. Os temas são categorias curatoriais, não palavras-chave certificadas pelos autores.

## DOI, autoria, versões e piloto CEFAVELA

Todas as 197 fichas públicas têm DOI normalizado e consulta de registro conferida; as 88 novas usam metadados completos do registro, com lista integral de autores conforme depositada. Iniciais não foram expandidas. O ano de oito dissertações foi confrontado com a página USP e o campo `approved`; títulos foram lidos em UTF-8 conforme o HTML. Foram corrigidos, no derivado, escapes literais de aspas e “SÃ£o Paulo” presentes no depósito. Os brutos não foram alterados.

DOIs iguais são deduplicados; DOI-base de versões e traduções ficam relacionados explicitamente quando sustentados. A versão 2 do preprint de conforto térmico Paraisópolis–Morumbi relaciona a versão 1 e mantém outra correspondência de título como possível, não confirmada. As edições em inglês/português do artigo sobre logística em Paraisópolis foram relacionadas. O acervo antigo conserva relações preprint/artigo já registradas. Não se afirma que todas as relações de versões nos 15 mil candidatos tenham sido resolvidas.

Piloto CEFAVELA: [Nota 1, Jeroen Klink](https://cefavela.ufabc.edu.br/notasdepesquisa/v1n1/), DOI `10.36942/notasdepesquisacefavela.v1.n1`, conferida e incluída como Nota de pesquisa. As [Notas 2](https://cefavela.ufabc.edu.br/notasdepesquisa/v1n2/), [3](https://cefavela.ufabc.edu.br/notasdepesquisa/v2n3/) e [4](https://cefavela.ufabc.edu.br/notasdepesquisa/v2n4/) possuem páginas acessíveis e DOI anunciado, mas retornaram 404 em Crossref, DataCite e no Handle oficial (`responseCode:100`); permanecem `pending_doi_registration`. O DOI anunciado de Pedreira Prado Lopes `10.11248/ehum.v12i2.2929` não foi confirmado e ficou fora da edição. Correspondências de nomes de pesquisadores não foram usadas para confirmar coleção institucional.

## Verificação de links e limites de acesso

A rodada verificou 197 links originais por cabeçalhos/redirecionamentos e, quando necessário, GET sem baixar conteúdo integral. As oito páginas editoriais USP finais tiveram HTTP 200. Resultado: 109 acessíveis, 55 com acesso automatizado restrito, 28 falhas de conexão/timeout e 5 erros HTTP do servidor. Os links foram mantidos visíveis e os erros preservados em `original_link_checks.json`. Falha de acesso automatizado, especialmente nos endereços legados SciELO, não foi ocultada nem convertida em DOI inexistente. A existência do DOI foi conferida em fonte de registro independente; a disponibilidade das páginas pode mudar.

## Entregáveis e reprodução

- `dados/atlas_v2/studies.validated.json`: derivado pronto para integração, sem resumos copiados ou textos integrais.
- `dados/atlas_v2/studies.without_doi.preserved.json`: ficha PMID preservada fora da publicação.
- `dados/atlas_v2/candidate_pool.json` e `retrieval_occurrences.json`: pool normalizado e proveniência da deduplicação.
- `dados/atlas_v2/raw/`: respostas preservadas; não publicar em GitHub Pages.
- `dados/atlas_v2/doi_checks.json`, `original_link_checks.json`, `usp_editorial_checks.utf8.json`: verificação de registro/editorial.
- `dados/atlas_v2/screening_decisions.json`, `method_decisions.json`, `pending_candidates.json`: decisões e trabalho remanescente.
- `resultados/atlas_v2/bibliografia/validation_certificate.json`: 3.650 verificações aprovadas, 23 consultas completas, zero erro de correspondência de trechos.
- `resultados/atlas_v2/bibliografia/source_preservation.json`: hashes dos dois arquivos originais usados, conferidos ao término.

Sequência reexecutável: `atlas_bibliografia_coletar.py` → `atlas_bibliografia_preparar.py` → revisão explícita em `atlas_bibliografia_decisoes.py` → `atlas_bibliografia_conferir.py` → `atlas_bibliografia_exportar.py` → `atlas_bibliografia_validar.py`. A busca reutiliza páginas bem-sucedidas da rodada; novas datas exigem uma nova rodada/namespace, não sobrescrever a série histórica. `atlas_bibliografia_links.py` audita disponibilidade; `atlas_bibliografia_relatorio.py` consolida este relatório. A rotina mensal do projeto é separada, mantém candidatos para aprovação e deve recuperar indexação tardia; este módulo não insere automaticamente referências na publicação.

Não houve commit, push ou deploy nesta frente. A integração e publicação pertencem ao coordenador. Prioridade científica remanescente: continuar triagem individual da fila com revisão humana independente, validar recortes no texto integral quando necessário, revisar a estratégia com especialista em informação e expandir fontes inacessíveis sem contornar bloqueios. A quantidade de candidatos recuperados não autoriza alegar totalidade da literatura.
