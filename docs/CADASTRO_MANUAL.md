# Indicar um trabalho

O [formulário do atlas](https://adirson52.github.io/cefavela-research/contribuir.html) recebe referências com DOI e link original. A indicação fica em uma issue pública do repositório; somente entra no atlas após conferência e aprovação da curadoria. O site não recebe nem hospeda artigos ou PDFs.

1. Informe o DOI e clique em **Consultar DOI**. Confira título, autoria e ano na fonte original. O formulário usa a Crossref, sem chave no navegador.
2. Escolha o município, a FCU ou outra abrangência efetivamente pesquisada. Confira município e UF. Acrescente a URL da evidência e um trecho curto que comprove o vínculo. Use **Adicionar vínculo territorial** para cada local.
3. Se possível, indique tema e síntese própria. A classificação metodológica exige fonte e trecho. Um possível vínculo CEFAVELA entra apenas como candidato ao piloto.
4. Clique em **Revisar indicação** e depois em **Abrir indicação no GitHub**. Entre na sua conta e confirme a criação da issue. Até essa confirmação, o formulário apenas preparou os dados; nada foi salvo na fila.

A fila é pública e o GitHub identifica seu usuário como autor da issue. Não inclua telefone, e-mail, dados de participantes, PDFs ou resumo integral. O formulário não pede dados pessoais nem credenciais. A autoria bibliográfica do trabalho permanece na referência.

Quando o DOI já consta no atlas, a indicação é marcada como **correção**. A rotina automática de inclusão recusa correções, que precisam de revisão específica do registro existente. Ela nunca cria outra cópia do mesmo DOI.

Se a consulta falhar, tente novamente ou use o [formulário direto do GitHub](https://github.com/adirson52/cefavela-research/issues/new?template=indicar.yml). DOIs sem metadados suficientes na Crossref precisam de conferência editorial específica; não há preenchimento inventado nem importação automática de um registro incompleto.

## Aprovar uma indicação

A curadoria abre a fonte, confere o recorte brasileiro e a relação com favelas/comunidades, verifica os códigos no catálogo e completa o único bloco JSON da issue. O formulário é simples para quem indica; o bloco estruturado permite validar a decisão antes de publicar.

Antes da aprovação, a ficha precisa conter:

- `schema_version: 1`, `mode: "inclusion"`, DOI, título correspondente e ano. Título, autores e ano são novamente consultados na Crossref; autoria completa vem do depósito, sem expansão de iniciais.
- `original_url` e `source_url` HTTPS, sem credenciais. `metadata_confirmed` e `brazil_favela_confirmed` iguais a `true` somente após conferência.
- `theme` preenchido e `summary` própria entre 50 e 1.800 caracteres; `reading_level` deve refletir o que foi efetivamente lido: `title`, `abstract`, `full_text`, `methods` ou `repository_record`.
- De 1 a 30 relações em `territories`. Cada uma contém nível, código quando aplicável, URL, trecho entre 15 e 500 caracteres e tipo de evidência. Afiliação de autor não é evidência territorial. Uma FCU precisa do seu código e do código municipal compatível com `data/territories.json`.
- Quando não houver evidência metodológica suficiente, mantenha `research_approach: "Não identificada"` e `research_design: []`. Para classificar, acrescente `method_evidence` com `source_url`, `excerpt` e `reading_level`.

Na coleção experimental CEFAVELA, apenas a curadoria pode trocar `candidate` por `confirmed`. A confirmação exige `collection.cefavela.evidence_url` e uma nota explicativa com pelo menos 30 caracteres, identificando o vínculo demonstrado. Nome semelhante ou presença numa lista de pesquisadores não confirma a associação.

Depois da conferência, aplique a etiqueta **`curadoria-aprovada`**. O workflow **Importar indicação aprovada** verifica se quem aprovou possui permissão `write`, `maintain` ou `admin`, consulta o histórico da etiqueta, compara o corpo atual com a ficha aprovada e revalida os metadados. Só então atualiza `studies.json`, recalcula a cobertura, executa os testes e envia o commit para `main`.

O processo solicita explicitamente o workflow `publicar.yml`, comenta o resultado e fecha a issue. A solicitação de publicação não significa que o Pages já terminou: confirme a execução **Publicar atlas**. Se os dados já foram importados e o disparo de publicação falhar, reexecutar a mesma issue aberta apenas solicita a publicação novamente, sem duplicar o DOI.

Se editar a ficha depois de aprovar, remova a etiqueta, revise e aplique-a novamente. Uma mudança de corpo, revogação da etiqueta ou reprovação na validação interrompe a inclusão. A issue permanece aberta quando a execução falha. Também é possível usar **Actions → Importar indicação aprovada → Run workflow**, informando o número de uma issue aberta e aprovada; essa execução é uma nova decisão do colaborador autorizado sobre o corpo atual.

## Importar fichas curadas pelo computador

O mesmo validador serve à curadoria mensal. Um arquivo JSON pode conter uma ficha ou uma lista de até 100 fichas. Primeiro confira sem gravar:

```console
python scripts/ingestion.py caminho/fichas-curadas.json --site-root .
```

A aplicação local exige a opção explícita:

```console
python scripts/ingestion.py caminho/fichas-curadas.json --site-root . --apply
npm test
```

`--apply` registra a decisão do curador local e altera apenas estudos/cobertura. Não faz commit, push ou deploy. A publicação continua separada e deve usar o destino autorizado. Todos os registros do lote são validados antes da primeira alteração; a escrita de `studies.json` usa substituição atômica. Uma duplicata de DOI não é incluída, e colisões de título/identificador interrompem o lote para revisão de versões.

Títulos próximos (similaridade normalizada de pelo menos 0,90), com autoria coincidente e ano igual ou adjacente, também bloqueiam a inclusão até uma decisão explícita. A similaridade é uma sinalização, não uma fusão de obras. Para um caso conferido, a ficha pode registrar `version_review` com `status: "distinct_work"` ou `"related_version"`, nota justificativa e `evidence_url`. Uma versão relacionada precisa ainda de `related_versions`, lista dos DOIs correspondentes; a relação fica preservada na ficha publicada. Colisões exatas de título continuam exigindo escolha/correção da referência canônica, evitando contagem dupla.

## Proteções e limites

Corpos de issues são tratados como dados JSON; não entram em comandos de shell. Não há `eval`, token no navegador ou download de URLs indicadas pelo usuário. O servidor consulta somente APIs de uma lista fixa, recusa redirecionamentos e limita tamanho/tempo das respostas. Links de fonte são referências para conferência; uma validação de sintaxe não comprova conteúdo nem disponibilidade da editora.

Os workflows usam exclusivamente `GITHUB_TOKEN` temporário, fornecido pela plataforma ao próprio repositório. Aprovações concorrentes recarregam `main` e revalidam a ficha antes de tentar novamente, em vez de mesclar cegamente dois arquivos derivados. Proteções de branch que impeçam o bot de gravar exigem o fluxo de revisão do repositório; o job falha, preservando a versão publicada.

Referências técnicas: [campos de formulário de issue](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-githubs-form-schema), [eventos iniciados com GITHUB_TOKEN](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow), [API pública da Crossref](https://www.crossref.org/documentation/retrieve-metadata/rest-api/).
