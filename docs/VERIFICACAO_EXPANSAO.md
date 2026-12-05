# Verificação da expansão

Edição: 1.034 referências, 1.007 no recorte 2017–2026, 62 municípios e 52 FCUs. As 197 referências anteriores foram preservadas integralmente.

## Testes antes da publicação

- Node: 26 testes aprovados, nenhum ignorado.
- Python: 24 testes aprovados.
- Navegador: 15 cenários aprovados, com busca, todas as opções de filtros, exportações CSV/JSON, seleção bidirecional e múltiplos territórios.
- Formulário simples: 13 cenários aprovados, incluindo consulta real à Crossref, duplicata e falha de fonte; nenhuma indicação foi enviada durante os testes.
- Layouts de 320 a 1920 pixels testados entre aplicação e formulário, sem transbordamento horizontal. Sem exceções JavaScript ou falha de recursos próprios.
- Carregamento local observado: 880 ms; seleção de UF 32 ms e município 66 ms. Estes números são uma observação local, não uma garantia para todas as conexões.

## Fontes

Foram reunidas provas de acesso para 2.649 URLs: 2.195 acessíveis, 375 bloqueadas e 79 com falha. Há uma fonte bibliográfica acessível para cada uma das 1.034 fichas. Isso não significa que todas as editoras liberem acesso automatizado ou texto integral. Provas reaproveitadas conservam sua data original.

Os resultados detalhados estão em [verification.json](../data/verification.json), [link-validation.json](../data/link-validation.json) e [auditoria da expansão](EXPANSAO_1000.md). A implantação é registrada pelo [workflow público](https://github.com/adirson52/cefavela-research/actions/workflows/publicar.yml); a verificação em produção é realizada após o deploy, sobre os arquivos publicados.

SHA-256 de studies.json: `cdec05e9968b8b4faa25a4e9139ffe72e22b83269e0dd9fa8b3b559ce74c4e61`.
