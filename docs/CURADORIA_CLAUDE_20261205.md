# Conferência dos lotes Claude 01 e 02

Em 05/12/2026, 32 candidatos que aguardavam triagem individual foram conferidos a partir do PDF da fonte. Para cada um, foram verificados a resolução do DOI, o registro na Crossref e o PDF, este último com HTTP 200, hash e número de páginas. Seis trabalhos foram lidos na íntegra e 26 por seções selecionadas. Cada ficha registra as páginas lidas e as lacunas da leitura. É uma conferência assistida por IA (Claude), com publicação autorizada pelo responsável do acervo; não houve segundo revisor humano nem revisão formal.

A rodada acrescenta 31 trabalhos à base de 1.087. O acervo passa a ter 1.118 estudos, 78 municípios, 378 FCUs e 1.034 relações estudo–FCU. São 48 FCUs novas no mapa. Os novos trabalhos são 20 artigos, 5 teses, 5 dissertações e 1 monografia.

- **Bibliografia:** título, autoria, ano e tipo seguem a capa e o cabeçalho do PDF. Divergências da Crossref ficam registradas em `bibliographic_corrections`, como títulos truncados, autoria em caixa alta e teses registradas como `dissertation`. Orientadores não foram acrescentados como autores.
- **Territórios:**
  - Cada vínculo cita a página e o trecho em que o território aparece.
  - Maré, Complexo do Alemão e Cidade de Deus ficam no nível municipal, com o nome preservado. Não são decompostos em polígonos, e Cidade de Deus não é convertida na FCU Moquiço.
  - Nomes sem correspondência segura no catálogo de 2022 continuam na ficha, sem polígono, entre eles homônimos e conjuntos habitacionais. Exemplo: Vila São Luís, que existe em dois municípios da Ilha do Maranhão.
  - O universo declarado pelo estudo fica em `reported_scope`.
- **Duplicata:** o original em português de *Favela olímpica e pós-olímpica* (10.1590/2236-9996.2022-5315) não virou ficha nova. Foi registrado como versão relacionada da ficha existente, que traz a tradução em inglês. A abordagem dessa ficha passou de Quantitativa para Métodos mistos, com entrevistas semiestruturadas, conforme a p. 3 do original. As mudanças ficam em `validation.curation_updates`.
- **Pendências:** as 24 dúvidas registradas nos lotes foram resolvidas pela proposta de cada ficha. Destacam-se três:
  - a análise regional da Grande Tijuca entra com oito FCUs;
  - Vila Cândido (Guararapes) e o Parque Criança Esperança (Final Feliz) não foram vinculados;
  - a Fazenda Catete (33045570515) foi vinculada pela evidência textual, mas sua geometria no catálogo tem extensão anômala.
- **Coleção CEFAVELA:** nenhum dos 32 trabalhos tem evidência específica de vínculo; nenhum foi proposto.

Os PDFs e textos lidos ficam apenas no ambiente local. O site não redistribui os PDFs. Decisões, evidências e histórico estão no [registro da rodada](../data/curation-rounds/2026-12-05-claude-lotes01-02.json).
