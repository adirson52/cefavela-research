# Atualização mensal do atlas

A rotina separa descoberta e curadoria. No dia **5, às 09:17 de Brasília (12:17 UTC)**, o workflow **Coletar candidatos mensais** consulta fontes bibliográficas, deduplica os resultados e grava a fila em `queue/YYYY-MM.json` e `.csv`. A coleta não modifica `studies.json` nem publica candidatos no mapa.

O GitHub pode atrasar execuções agendadas. O workflow também pode ser iniciado em **Actions → Coletar candidatos mensais → Run workflow**. Deixe `month` vazio para o mês anterior ou informe um mês encerrado no formato `YYYY-MM`. A rotina só começa a funcionar no serviço depois que seus arquivos estiverem na branch padrão com Actions habilitado.

A rotina foi publicada e executada com sucesso em 04/12/2026 para novembro: 21 consultas, 38.589 ocorrências recebidas e 10.570 candidatos únicos persistidos, todos ainda sujeitos à curadoria. A execução inclui a janela de recuperação e registros anteriores; esses números não representam trabalhos publicados somente em novembro. [Execução e logs](https://github.com/adirson52/cefavela-research/actions/runs/47455473922).

A curadoria assistida está agendada no Codex para o dia **6, às 09h de Brasília**, com prioridade para o mês encerrado e indexações tardias. Ela confere as fontes, aplica somente fichas aprovadas, testa e publica no mesmo repositório. Essa etapa depende da disponibilidade do computador e do aplicativo; a coleta no GitHub funciona independentemente. Pendências permanecem na fila, com decisões e limites registrados. O agendamento não significa revisão automática irrestrita de todos os candidatos.

## Fontes e janela de recuperação

O mês alvo limita a data de publicação até o seu último dia. O recorte bibliográfico consultado começa em 2017. A interface mantém sua janela móvel de dez anos; trabalhos anteriores já curados permanecem no histórico. O coletor aceita novos anos automaticamente.

| Fonte | Busca | Recuperação e paginação |
| --- | --- | --- |
| Crossref | `query.title` com favela, favelas, aglomerados subnormais, comunidades urbanas, slum, slums, informal settlements, Paraisópolis, Rocinha, Heliópolis, Maré e assentamentos precários | `from-index-date` começa 90 dias antes do início do mês alvo; `until-index-date` vai até a execução. Usa cursor até esgotar os resultados. |
| Europe PMC | Termos gerais e locais no mecanismo de busca da fonte | `FIRST_IDATE` usa a mesma janela de recuperação e `FIRST_PDATE` limita publicações. Usa `nextCursorMark` até esgotar. |
| OpenAlex | Oito consultas em `title_and_abstract.search`, incluindo variantes em inglês, Brasil/cidades e nomes de comunidades | Revisita publicações desde 2017 até o mês alvo, recuperando também indexações antigas tardias. Usa páginas públicas de 200; divide consultas acima de 10.000 por ano. Se um ano ainda exceder esse teto, registra parcial para subdivisão posterior. |

A Crossref contribui com metadados bibliográficos; a OpenAlex amplia a recuperação em título e resumo. Não se presume que todas as fontes indexem as mesmas palavras-chave ou resumos. Europe PMC privilegia literatura biomédica. Menção, busca nominal ou homônimo apenas gera candidato, nunca vínculo territorial. As consultas não demonstram exaustividade.

A escolha do campo Crossref foi conferida com contagens reais em dezembro de 2026: combinações bibliográficas com Brasil e palavras comuns recuperavam centenas de milhares de registros pouco pertinentes. Os termos desse serviço não foram tratados como um AND booleano. As consultas por título usam palavras temáticas/nomes sem essas combinações, enquanto OpenAlex mantém a busca em resumos. Nenhum corte de quantidade substitui a paginação. `select` reduz o volume transferido aos metadados necessários, sem carregar listas de referências ou textos integrais.

A OpenAlex é consultada sem chave. Se o acesso público, a quota compartilhada ou alguma rota não estiver disponível, o relatório registra a falha. A rotina não contorna limites nem transforma uma fonte indisponível em zero resultados. Os limites e recursos públicos podem mudar; os logs da execução são a evidência do acesso efetivo.

## Fila e auditoria

Cada referência da fila contém DOI, título, autoria bibliográfica, ano, link original, fontes e consultas de origem. Resumos podem ser inspecionados transitoriamente durante a recuperação, mas não são exportados. Nenhum PDF é baixado. A fila contém metadados públicos e fica versionada no Git; ela é excluída do artefato do site público.

Cada rodada registra janela, horário de início/fim, consultas, URL inicial, total informado pela fonte, páginas recebidas, contagem efetivamente lida, recibos de paginação, deduplicações e situação `complete` ou `partial`. `complete` significa que as consultas configuradas terminaram, não que toda a literatura existente foi encontrada.

A deduplicação usa DOI normalizado contra o atlas, contra a própria rodada e contra as filas de meses anteriores. Reexecutar o mesmo mês faz uma união com a fila existente. Candidatos já publicados recebem `already_in_atlas`; decisões anteriores e referências de uma rodada que falhou são preservadas. A curadoria mensal deve olhar também as filas anteriores com pendências.

O campo `possible_versions` sinaliza títulos iguais ou próximos com autoria/ano compatíveis, comparando também o acervo publicado e filas anteriores. Esses candidatos permanecem separados até a conferência; a rotina não decide automaticamente que duas obras são a mesma. Variações de autoria, traduções e títulos muito diferentes podem escapar da sinalização e continuam dependendo da curadoria.

Os artefatos JSON/CSV de cada execução ficam disponíveis por **90 dias** no GitHub Actions; as filas persistem no histórico do repositório. Falhas parciais são persistidas antes de o job ser marcado como falho, desde que o processo tenha concluído a gravação. Uma interrupção abrupta de runner ou limite total de tempo pode impedir essa última gravação; o catálogo e as filas já versionadas continuam intactos. Nesse caso, reexecute o mesmo mês.

## Curadoria e inclusão

A revisão mensal deve conferir as fontes, decidir elegibilidade e versões, escrever uma síntese própria e documentar os territórios. Use o [fluxo de cadastro e validação](CADASTRO_MANUAL.md). O validador da entrada manual também aceita fichas curadas locais em lote; coletar uma referência não a autoriza para inclusão.

Antes de aprovar, confirme correspondência entre DOI, título, autoria e ano, link original HTTPS, relação com favelas/comunidades brasileiras, evidência territorial e nível de leitura. Classificações metodológicas e coleção CEFAVELA exigem evidência própria. As contagens são do acervo operacional; não substituem seleção independente humana numa revisão formal.

Para repetir a coleta no computador sem alterar o acervo:

```console
python scripts/collect_monthly.py --month 2026-11 --site-root . --output caminho/da/fila
```

Para diagnosticar uma fonte ou recuperar uma consulta específica:

```console
python scripts/collect_monthly.py --month 2026-11 --sources openalex --query Rocinha --output caminho/da/fila
```

`--max-pages` é um limite operacional opcional para diagnóstico. Se for atingido antes do fim, a fonte fica **partial**; nunca trate uma execução limitada como coleta completa. O padrão alto não é um corte de amostra: o coletor segue a paginação até o fim ou registra explicitamente o limite/falha.

## Conferência técnica

```console
python -m unittest discover -s tests -p test_ingestion.py
npm test
```

O teste de navegador do cadastro está em `scripts/test_submission.mjs` e usa Playwright disponível no ambiente, sem adicionar dependência ao site. `CEFAVELA_BASE_URL`, `CEFAVELA_PLAYWRIGHT` e `CEFAVELA_QA_OUTPUT` permitem escolher servidor, biblioteca e diretório de provas. Ele não cria issues públicas de teste.

As Actions oficiais utilizadas foram conferidas em 04/12/2026: [checkout](https://github.com/actions/checkout), [setup-python](https://github.com/actions/setup-python) e [upload-artifact](https://github.com/actions/upload-artifact). A publicação é acionada explicitamente após a importação porque [um push com GITHUB_TOKEN não inicia outro workflow de push](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow).

Documentação das consultas: [filtros Crossref](https://www.crossref.org/documentation/retrieve-metadata/rest-api/rest-api-filters/), [paginação Crossref](https://www.crossref.org/documentation/retrieve-metadata/rest-api/tips-for-using-the-crossref-rest-api/), [Europe PMC REST](https://europepmc.org/RestfulWebService), [paginação OpenAlex](https://docs.openalex.org/how-to-use-the-api/get-lists-of-entities/paging), [limites OpenAlex](https://docs.openalex.org/how-to-use-the-api/rate-limits-and-authentication).
