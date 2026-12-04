# CEFAVELA Research Implementation Plan

> Execução autorizada autonomamente pelo usuário. Skill writing-plans para planejamento; dispatching-parallel-agents para domínios independentes; revisão integrada ao final.

**Goal:** publicar e validar o acervo científico territorial em GitHub Pages.
**Architecture:** aplicação estática, catálogo científico validado, catálogo territorial nacional e geometrias carregadas sob demanda. Fontes originais preservadas; dados públicos derivados e rastreáveis.
**Tech Stack:** HTML, CSS, módulos JavaScript, Leaflet, Python para curadoria/geometrias, Node e Playwright/Chromium para testes.
**Spec:** ESPECIFICACAO.md.

## Global Constraints
- Único repositório público de destino: adirson52/cefavela-research; publicação main / raiz.
- Somente componentes/dados autorizados; nenhum original modificado.
- Mínimo 100 estudos validados; evidência territorial separada de validação bibliográfica.
- Sem Vercel, Supabase ou serviços pagos para hospedar.

## Review Focus
- Troca rápida de município não pode deixar geometria da seleção anterior.
- Nomes homônimos de FCUs não geram associação por nome sem município/evidência.
- Estudos com vários municípios contam uma vez no total e uma por território.
- CSV protege fórmulas e preserva acentos/arrays/evidências.
- Falha de tiles ou geometrias mantém consulta científica e permite tentar novamente.

## Tarefas
- [x] Ler governança, conferir conta/repos/main/Pages e preservar snapshot dos 138 registros.
- [x] Curadoria: auditar todos os candidatos, resolver metadados em fontes públicas, excluir irrelevantes/duplicados com motivo, complementar até pelo menos 100 e produzir evidências e rotinas reproduzíveis.
- [x] Cartografia: localizar dados originais autorizados, preservar códigos, gerar catálogo e geometrias web nacionais, documentar licença/proveniência e validar integridade.
- [x] Interface: MVP sem logotipos por orientação posterior do usuário; implementar navegação territorial, consultas/filtros, contagens, detalhes, metodologia, exports e acessibilidade/responsividade.
- [x] Integração e testes: afirmar invariantes dos dados antes da carga final; testar filtros, territórios, exports, erros, mapa e resoluções desktop/mobile; corrigir falhas observadas.
- [x] Publicação: revisar arquivos públicos, commit e push main autorizados, configurar Pages via gh autenticado adirson52, acompanhar implantação e logs.
- [x] Validação pública: repetir testes de recursos e fluxos em https://adirson52.github.io/cefavela-research/ e registrar HTTP 200/hash/métricas.
- [x] Encerramento: documentação, memória, GTD e entrega com contagens e limitações reais.

## Registro de decisões
04/12/2026: execução autônoma explicitamente solicitada dispensa rodadas adicionais de aprovação de design/publicação. Clone isolado do repositório existente em pasta própria, branch de implementação; integração final em main. Não modificar os originais nem publicar o acervo preliminar como validado.

04/12/2026: usuário pediu retirar o logo do CEFAVELA e identificar a entrega como MVP funcional. Marcas removidas da aplicação e excluídas do conjunto público. Curadoria final: 110 estudos, 14 municípios, 12 FCUs; testes locais e revisão independente concluídos.

04/12/2026: aplicação publicada em main/raiz, commit1c6c52e; workflow oficial47375233740 concluído com sucesso. HTTP200,12 cenários públicos aprovados e764 arquivos públicos comparados por SHA256, todos idênticos ao Git.

04/12/2026: relatório de entrega, ficha, memória e retomada registrados no 00_Sistema. Atividade posdoc/cefavela-research#282 concluída e conferida pelo GTD após as provas locais e públicas.
