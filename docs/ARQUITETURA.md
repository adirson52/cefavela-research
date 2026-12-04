# Arquitetura

## Aplicação estática

`index.html` define a interface e os diálogos. `assets/app.css` controla o layout responsivo; `assets/app.js` coordena carregamento, filtros, resultados e mapa; `assets/core.js` reúne funções de busca, associação territorial e exportação. Leaflet 1.9.4 fica em `assets/vendor/leaflet`, com licença e imagens locais. Não há API própria, banco de dados remoto, cadastro ou chave de serviço.

Ao iniciar, a aplicação busca `studies.json`, `data/territories.json` e `data/brazil-states.geojson`. A seleção de UF carrega somente `data/municipalities/<UF>.geojson`; a seleção municipal carrega `data/fcus/<codigo>.geojson` quando o catálogo informa FCUs. Os limites municipais enquadram a área e os polígonos das FCUs permitem seleção individual. IDs oficiais e caminhos relativos preservam compatibilidade com o subdiretório do GitHub Pages.

Pedidos obsoletos são cancelados e uma sequência de carregamento impede que respostas atrasadas substituam a seleção atual. Falhas removem a camada obsoleta e oferecem nova tentativa; o acervo continua consultável quando apenas a geometria falha. O mapa de ruas OpenStreetMap é opcional, inicia desligado e não é necessário para os polígonos.

## Modelo científico

Cada objeto de `studies.json` tem ID estável, título original, lista integral de autores conforme a fonte, ano, tema, subtema, tipo, síntese, DOI quando existente, fonte, URLs e validação datada. `alternative_titles` conserva traduções relevantes; `related_versions` relaciona versões quando a correspondência foi comprovada.

`territories` contém as relações documentadas, com nível, nome, UF/código municipal/ID FCU quando aplicáveis, URL, tipo e trecho curto de evidência. `municipality_ids` e `fcu_ids` são índices derivados dessas relações. A associação a FCU acrescenta método de correspondência, edição cartográfica e ressalva sobre a diferença entre território identificado e amostra efetiva do estudo.

`scope` assume uma das oito abrangências da metodologia. Um vínculo parcial a FCU não transforma todos os locais de um estudo em FCUs identificadas. Nacional, regional ou estadual não implica associação a todos os municípios desse recorte.

`validation` separa a conferência bibliográfica da leitura do resumo/texto necessário à síntese. O DOI possui verificação de correspondência do depósito; `metadata_api_url` fornece uma alternativa verificável quando a página da editora bloqueia automação. Caminhos dos caches locais de auditoria são retirados da publicação.

## Consulta, contagens e exportações

Os filtros combinam busca textual normalizada, campos científicos e códigos territoriais exatos. Cada estudo aparece uma vez no resultado, mesmo com várias relações; uma mesma obra pode compor as contagens de vários territórios. A paginação limita apenas a renderização dos cartões, não as contagens ou os downloads.

CSV usa UTF-8 com BOM, delimitador ponto e vírgula, escape de aspas/quebras de linha e proteção contra fórmulas. Arrays e objetos são serializados como JSON para conservar autoria e evidências. JSON preserva os registros completos filtrados. Conteúdo das fontes é apresentado como texto; links aceitam somente HTTP(S).

## Derivação e rastreabilidade

Os 138 registros de entrada são preservados fora do site, assim como metadados brutos, registros de revisão e fontes vetoriais. A cadeia de trabalho é coleta → conferência do conteúdo → deduplicação/versões → decisão editorial → correspondência territorial explícita → exportação pública → testes → publicação.

`data/curation-audit.json` registra a decisão de cada candidato preliminar. `data/coverage.json` contém as contagens finais e SHA-256 de `studies.json`. `data/provenance.json` documenta origem, hash, edição e parâmetros da cartografia. A coleção pública não depende do acesso aos caches locais para funcionar.

Os scripts de coleta, curadoria e geração, os caches e os relatórios extensos ficam nas pastas `scripts`, `dados` e `resultados` do projeto local, conforme a organização do 00_Sistema. Atualizações devem seguir [ATUALIZACAO.md](ATUALIZACAO.md) e conservar suas evidências fora do conjunto público. Os testes de regressão ficam versionados em `tests`.
