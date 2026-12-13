# CEFAVELA Research

Acervo de pesquisas para consultar estudos sobre favelas brasileiras por tema e território. Busca simples, mapa interativo e links às publicações originais. Interface própria, sem logotipos institucionais e sem serviços pagos de hospedagem.

**Site:** [adirson52.github.io/cefavela-research](https://adirson52.github.io/cefavela-research/)

## Acervo e cartografia

A edição atual reúne **3.194 trabalhos**, com associações documentadas a **157 municípios e 550 FCUs**. A [rodada de 13/12/2026](docs/CURADORIA_CODEX_2462_20261213.md) acrescentou 95 referências e 59 vínculos estudo–FCU, após triar 2.462 candidatos com DOI. Em 08/12/2026, a [busca por termos gerais](docs/CURADORIA_CLAUDE_BUSCA_GERAL_20261208.md) acrescentou 394 trabalhos e 245 vínculos estudo–FCU, incluindo ocupações urbanas organizadas. Antes, a triagem Claude por título e resumo acrescentou, sem leitura do texto integral, 384 trabalhos e 101 vínculos estudo–FCU no [marco de 1.500](docs/CURADORIA_CLAUDE_TRIAGEM_20261206.md) mais 502 trabalhos e 84 vínculos no [marco de 2.000](docs/CURADORIA_CLAUDE_TRIAGEM_MARCO2000_20261206.md) mais 498 trabalhos e 48 vínculos no [marco de 2.500](docs/CURADORIA_CLAUDE_TRIAGEM_MARCO2500_20261206.md) e mais 148 trabalhos e 21 vínculos na [rodada final](docs/CURADORIA_CLAUDE_TRIAGEM_FINAL_20261206.md), que esgotou a fila de conferência com DOI, e mais 55 trabalhos e 10 vínculos na [revisão dos pendentes](docs/CURADORIA_CLAUDE_PENDENTES_20261206.md) com resumo recuperado em fonte aberta; a [rodada dos lotes Claude 01 e 02](docs/CURADORIA_CLAUDE_20261205.md) acrescentou 31 trabalhos lidos a partir do PDF. **209 trabalhos estão associados a mais de uma FCU**. Toda ficha pública possui DOI conferido, link original, autoria, síntese própria e evidência do recorte territorial. A consulta abre com **todo o acervo**, incluindo o histórico; o filtro de período restringe aos dez anos civis mais recentes. As [contagens e a data de atualização](data/coverage.json) são recalculadas a cada inclusão. Iniciais de autores não são expandidas por suposição. As auditorias da [rodada móvel](docs/MOBILE_CURADORIA_20261205.md), da [curadoria anterior](docs/CURADORIA_20261205.md), da [expansão](docs/EXPANSAO_1000.md) e do [aprofundamento municipal](docs/APROFUNDAMENTO_MUNICIPAL.md) preservam as decisões anteriores.

O catálogo cartográfico contém **27 UFs, 5.570 unidades municipais de referência 2022 e 14.511 FCUs** do IBGE. Ter um polígono no mapa não significa ter estudos associados. Complexos e comunidades sem correspondência oficial inequívoca permanecem no nível comprovado. A quantidade de municípios/FCUs com estudos e de relações documentadas está nos indicadores.

Os resultados são exploratórios: não constituem censo da produção, revisão sistemática ou avaliação da qualidade metodológica dos estudos. Preprints são identificados. Algumas fontes editoriais restringem acesso automatizado; as fichas também oferecem os metadados bibliográficos verificáveis.

## Funcionalidades

- Mapa nacional com navegação UF → município → FCU, busca territorial, clique em polígonos e zoom automático.
- Busca única por título, autoria, tema e lugar, com homônimos identificados; filtros avançados recolhidos por tema, ano, tipo, abordagem e abrangência.
- Seleção de uma publicação destaca todos os seus territórios comprovados, com ficha junto do mapa.
- Contagem de estudos por território, ficha completa, fontes e evidência de cada associação.
- CSV e JSON de todos os resultados filtrados, preservando relações muitos para muitos.
- Interface responsiva, acesso por teclado e recuperação de falhas de carregamento.
- No celular, rolagem livre sobre o mapa, ativação explícita da navegação e atalhos entre mapa e estudos.
- Geometrias locais carregadas sob demanda; mapa de ruas opcional.
- [Indicação por DOI ou link](contribuir.html), fila de curadoria e coletor com execução manual; agendamentos adiados.
- Coleção CEFAVELA experimental: somente trabalhos com vínculo específico confirmado na fonte.

## Executar e testar

Não é necessário compilar nem instalar bibliotecas para servir o site. A cópia local do Leaflet 1.9.4 inclui sua licença BSD-2-Clause.

```sh
python -m http.server 8798 --bind 127.0.0.1
```

Abra `http://127.0.0.1:8798/`. Para os testes de integridade e lógica, use Node.js 22 ou mais recente:

```sh
npm test
python -m unittest discover -s tests -p 'test_*.py'
```

`npm run test:browser` usa Playwright disponível no ambiente. Configure `CEFAVELA_PLAYWRIGHT` com o caminho de seu módulo, `CEFAVELA_BASE_URL` com a URL local ou pública e `CEFAVELA_QA_OUTPUT` com a pasta dos relatórios. No Windows usa Edge; `CEFAVELA_BROWSER_CHANNEL` permite escolher outro canal instalado.

`node tests/mobile-ux.mjs` verifica gestos reais de toque via CDP, foco, leitura e alternância entre ficha e mapa. `node tests/curation-batch.mjs` verifica cada nova ficha; `CEFAVELA_CURATION_ROUND` seleciona o nome do JSON em `data/curation-rounds`.

## Documentação

- [Como funciona, em linguagem simples](docs/como-funciona.html)
- [Metodologia, fontes e limites científicos](docs/METODOLOGIA.md)
- [Curadoria no marco de 1.000 candidatos processados](docs/CURADORIA_MARCO1000_20261205.md)
- [Leitura dos textos e melhorias para celular](docs/MOBILE_CURADORIA_20261205.md)
- [Expansão para mais de mil trabalhos e decisões de curadoria](docs/EXPANSAO_1000.md)
- [Arquitetura e contrato de dados](docs/ARQUITETURA.md)
- [Cartografia, licenças e divergências oficiais](docs/FONTES_CARTOGRAFICAS.md)
- [Atualização do acervo e publicação](docs/ATUALIZACAO.md)
- [Cadastro manual e aprovação](docs/CADASTRO_MANUAL.md)
- [Coleta e curadoria mensal](docs/ATUALIZACAO_MENSAL.md)
- [Interface do MVP e componentes](docs/IDENTIDADE_VISUAL.md)
- [Validação e testes da edição v2](docs/VALIDACAO_V2.md)
- [Indicadores e hash do acervo](data/coverage.json)
- [Auditoria dos 138 candidatos](data/curation-audit.json)

## Publicação e direitos

Destino exclusivo: este repositório, branch `main`, GitHub Pages, com `.nojekyll`. O workflow oficial `publicar.yml` testa e publica um artefato limitado aos arquivos do site; filas, scripts e testes ficam fora da hospedagem. A aplicação é HTML/CSS/JavaScript estático; os dados necessários à consulta e os polígonos estão no repositório. O cadastro abre uma issue no GitHub para confirmação do usuário; a indicação não é incorporada sem curadoria.

As bases originais do Preditor FCU e de Revelando Favelas foram preservadas. A distribuição contém derivados de fontes públicas do IBGE, metadados bibliográficos e sínteses de curadoria. Não contém textos integrais protegidos, dados de participantes, credenciais, caches de sessão ou logotipos. Direitos dos trabalhos e das fontes permanecem com seus titulares; este repositório não concede licença adicional sobre eles.
