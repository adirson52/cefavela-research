# CEFAVELA Research

MVP experimental para consultar estudos científicos sobre favelas brasileiras por tema e território. Interface sem logotipos institucionais, sem autenticação e sem serviços pagos.

**Site:** [adirson52.github.io/cefavela-research](https://adirson52.github.io/cefavela-research/)

## Acervo e cartografia

A edição de 04/12/2026 reúne **110 estudos bibliograficamente conferidos**, com fontes, sínteses e evidência do recorte territorial. A auditoria dos 138 candidatos preliminares e a busca complementar estão documentadas. Registros sem evidência suficiente não entram no acervo principal. As listas de autoria conservam todos os autores fornecidos pela fonte; iniciais não são expandidas por suposição.

O catálogo cartográfico contém **27 UFs, 5.570 unidades municipais de referência 2022 e 14.511 FCUs** do IBGE. A cobertura bibliográfica é menor: **14 municípios e 12 FCUs com vínculos documentados**. Ter um polígono no mapa não significa ter estudos associados. Complexos e comunidades sem correspondência oficial inequívoca permanecem no nível comprovado.

Os resultados são exploratórios: não constituem censo da produção, revisão sistemática ou avaliação da qualidade metodológica dos estudos. Preprints são identificados. Algumas fontes editoriais restringem acesso automatizado; as fichas também oferecem os metadados bibliográficos verificáveis.

## Funcionalidades

- Mapa nacional com navegação UF → município → FCU, busca territorial, clique em polígonos e zoom automático.
- Busca por título, autoria e palavras-chave; filtros por tema, ano, publicação e abrangência.
- Contagem de estudos por território, ficha completa, fontes e evidência de cada associação.
- CSV e JSON de todos os resultados filtrados, preservando relações muitos para muitos.
- Interface responsiva, acesso por teclado e recuperação de falhas de carregamento.
- Geometrias locais carregadas sob demanda; mapa de ruas opcional.

## Executar e testar

Não é necessário compilar nem instalar bibliotecas para servir o site. A cópia local do Leaflet 1.9.4 inclui sua licença BSD-2-Clause.

```sh
python -m http.server 8798 --bind 127.0.0.1
```

Abra `http://127.0.0.1:8798/`. Para os testes de integridade e lógica, use Node.js 22 ou mais recente:

```sh
npm test
```

`npm run test:browser` usa Playwright disponível no ambiente. Configure `CEFAVELA_PLAYWRIGHT` com o caminho de seu módulo, `CEFAVELA_BASE_URL` com a URL local ou pública e `CEFAVELA_QA_OUTPUT` com a pasta dos relatórios. No Windows usa Edge; `CEFAVELA_BROWSER_CHANNEL` permite escolher outro canal instalado.

## Documentação

- [Metodologia, fontes e limites científicos](docs/METODOLOGIA.md)
- [Arquitetura e contrato de dados](docs/ARQUITETURA.md)
- [Cartografia, licenças e divergências oficiais](docs/FONTES_CARTOGRAFICAS.md)
- [Atualização do acervo e publicação](docs/ATUALIZACAO.md)
- [Interface do MVP e componentes](docs/IDENTIDADE_VISUAL.md)
- [Validação e testes](docs/VALIDACAO.md)
- [Indicadores e hash do acervo](data/coverage.json)
- [Auditoria dos 138 candidatos](data/curation-audit.json)

## Publicação e direitos

Destino exclusivo: este repositório, branch `main`, raiz `/`, GitHub Pages, com `.nojekyll`. A aplicação é HTML/CSS/JavaScript estático; todos os dados necessários à consulta e os polígonos estão no próprio repositório.

As bases originais do Preditor FCU e de Revelando Favelas foram preservadas. A distribuição contém derivados de fontes públicas do IBGE, metadados bibliográficos e sínteses de curadoria. Não contém textos integrais protegidos, dados de participantes, credenciais, caches de sessão ou logotipos. Direitos dos trabalhos e das fontes permanecem com seus titulares; este repositório não concede licença adicional sobre eles.
