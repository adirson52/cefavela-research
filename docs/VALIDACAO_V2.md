# Validação da edição v2

Rodada de 04/12/2026. A versão contém 197 referências com DOI e fontes conferidos: 170 no recorte de 2017–2026 e 27 históricas. A coleta recuperou 18.841 ocorrências em 23 consultas; depois da união com candidatos anteriores e deduplicação, a maior parte do universo ainda aguarda triagem individual. Contagens em [atlas-audit.json](../data/atlas-audit.json), protocolo executado em [COLETA_V2.md](COLETA_V2.md).

São 21 municípios e 19 FCUs com associações documentadas. A referência cartográfica permanece IBGE 2022, compatível com os identificadores do Preditor. A nova revisão acrescentou vínculos de Paraisópolis e outras comunidades; homônimos, complexos e localidades sem município comprovado ficaram no nível sustentado pela fonte.

## Provas locais

- 26 testes Node aprovados, incluindo integridade dos dados/geometrias, filtros, exportações, janela temporal e suíte de navegador com cenários controlados.
- 23 testes Python aprovados: validação, autorização, escrita atômica, importação idempotente, deduplicação/versões, paginação e preservação da fila.
- 15 cenários Playwright aprovados contra o acervo real local: todos os filtros, coleção CEFAVELA, ficha e mapa com múltiplos territórios, Paraisópolis/SP versus município/MG, seleção real de polígono, exportações, paginação e falhas/recuperação.
- 10 cenários do cadastro aprovados: Crossref real no Edge, múltiplos territórios, indicação estruturada sem envio de issue de teste, duplicata/correção, respostas atrasadas e limpeza dos campos ao trocar DOI.
- Resoluções 1920, 1440, 1024, 768, 390 e 360 px; revisão independente também examinou 320, 720, 721 e 820 px. Zero erros JavaScript ou falhas HTTP de recursos próprios nos fluxos normais.

Na rodada local, mapa e acervo ficaram prontos em 592 ms; RJ em 29 ms e FCUs do Rio em 56 ms. São medições do equipamento/rede de teste, não garantias. A geometria carrega sob demanda; limites de referência no modo de estudo não são contados como territórios pesquisados.

## Revisões e limites

A auditoria HTTP examinou 701 URLs distintas: 499 acessíveis, 175 bloqueadas para automação e 27 com falha (23 de rede e quatro respostas 502). Não houve 404. Todas as 197 referências têm ao menos uma fonte bibliográfica acessível. Foram reaproveitadas 287 verificações anteriores, com suas datas preservadas. Isso comprova acesso e rastreabilidade, não a validade dos resultados científicos. Relatório: [link-validation.json](../data/link-validation.json).

A revisão independente reproduziu e corrigiu: combinação impossível de ano histórico com período recente; nome Pará descartado como preposição; página final repetida contabilizada como coleta completa; duplicata não detectada quando o acervo respondia depois do DOI; e campos metodológicos de uma referência herdados ao trocar DOI. A deduplicação mensal sinaliza títulos próximos com autoria/ano compatíveis e exige decisão curatorial para importar possíveis versões.

O piloto CEFAVELA inclui uma Nota de Pesquisa institucional com DOI confirmado. Outras três notas anunciadas no portal ficam pendentes de registro DOI. Métodos não identificados permanecem explícitos. A triagem é assistida por IA e parcial; não corresponde a revisão formal JBI com seleção humana independente. Autores são preservados conforme o registro bibliográfico, sem expansão inventada de iniciais.

## Implantação pública

A edição foi publicada no repositório existente, branch `main`, por [workflow oficial do Pages](https://github.com/adirson52/cefavela-research/actions/runs/47455474938), com testes de CI aprovados. O site retorna HTTP 200. Na URL pública passaram os mesmos 15 cenários do atlas e 10 do cadastro, sem exceções JavaScript e sem falhas de recursos próprios nos fluxos normais. Também foram conferidas as capturas desktop e mobile.

Na rodada pública, mapa e acervo ficaram prontos em 1.478 ms; o carregamento de municípios do RJ levou 200 ms e o das FCUs do Rio 58 ms. São medições pontuais, sujeitas a rede, cache e equipamento. As geometrias e os dados recebidos foram comparados aos bytes versionados. O marcador legado `.nojekyll` não é uma URL servida pelo Pages e foi retirado da lista de arquivos do artefato; continua preservado no repositório. Scripts, testes e fila mensal retornaram 404, conforme a fronteira de publicação definida.

A [primeira coleta mensal real](https://github.com/adirson52/cefavela-research/actions/runs/47455473922) terminou todas as 21 consultas, recebeu 38.589 ocorrências e gravou 10.570 candidatos com DOIs únicos em JSON/CSV. O acervo público permaneceu em 197 estudos. A fila inclui recuperação retrospectiva e possíveis falsos positivos; sua contagem não é produção científica elegível nem crescimento validado do atlas.

Estado verificável em [verification.json](../data/verification.json). As provas históricas da primeira edição estão em [VALIDACAO.md](VALIDACAO.md). A revisão humana independente, a triagem dos candidatos restantes e a ampliação das correspondências territoriais permanecem trabalhos científicos futuros.
