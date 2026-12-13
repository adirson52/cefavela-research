# Research UX Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publicar Research móvel simplificado, PT/EN/ES, modos visuais e acessos privados na Master CEFAVELA.

**Architecture:** Portal estático com módulos JS pequenos e arquivos de sínteses por idioma sob demanda. Coletor dedicado na Master usa tabela privada e RPCs somente service_role no Supabase existente; produto virtual Research no painel, sem alterar catálogo de login, views ou rotinas legadas. Alterações de banco estritamente aditivas e revisadas antes de aplicar.

**Tech Stack:** JS ES modules, CSS, HTML, Python de preparação, Node tests, Playwright/Edge, Vercel e Supabase existentes.

**Spec:** docs/superpowers/specs/2026-12-13-research-ux-design.md

## Global Constraints

- Preservar integralmente os 3.194 registros de studies.json e suas evidências; nenhum dado científico será traduzido por sobrescrita.
- Português, English e Español; Automático, Claro e Escuro; persistência de preferências que suporte storage indisponível.
- Não exigir login para consultar o Research; não enviar texto livre das buscas, e-mails ou credenciais à coleta.
- A Master usa produto Research próprio; não misturar seus indicadores com os produtos existentes.
- Respeitar GPC/DNT e opção local de desativar coleta. Dados administrativos continuam privados.
- Não usar novas dependências de frontend ou outro provedor de hospedagem. Manter originais e alterações posteriores.
- Publicação foi explicitamente autorizada. Não repetir pedido de autorização para push/deploy/migração aditiva necessária.

## Review Focus

- Navegação direta, troca rápida de idioma e recarga com preferência persistida não deixam a interface mista ou vazia.
- Celulares 360 e 390 px e orientação horizontal preservam busca, leitura, mapa acionável e ausência de transbordamento.
- Armazenamento bloqueado e falha de tradução/coleta não interrompem pesquisa ou abertura de fichas.
- Origem compartilhada GitHub Pages, eventos adulterados e repetidos não viram tráfego de outro produto nem expõem dados.
- Banco e aplicação publicados em versões diferentes conservam os produtos existentes durante a transição.

## Task 1: Interface, navegação móvel e preferências

**Files:** index.html, assets/app.css, assets/app.js, assets/core.js, assets/search.js, assets/mobile.js; novos assets/i18n*.js, assets/preferences.js, assets/study-locales.js; contribuir.html, assets/contribuir.js, docs/como-funciona.html; tests de UI/preferências.

**Interfaces:** Idioma atual exposto por módulo i18n e document.documentElement.lang; alteração emite CustomEvent('research:language', {detail:{language:'pt'|'en'|'es'}}). Aparência emite research:theme com detail.theme ('auto'|'light'|'dark'). Sínteses em data/locales/{en,es}/summaries.json, objeto {language,method,source_sha256,summaries:{[study_id]:translated_string}} preparado pelo controlador. Não editar esses JSON, scripts de build ou assets/telemetry.js. Incluir script module assets/telemetry.js na página inicial; o controlador implementará a coleta.

- [ ] Criar testes significativos: PT/EN/ES, temas, persistência/falha de storage, termos temáticos EN/ES e navegação móvel por abas.
- [ ] Implementar resultados primeiro no celular, botão/aba de mapa, filtros recolhidos, cartões breves com detalhe acessível e menu compacto de idioma/aparência.
- [ ] Traduzir textos visíveis da interface, dinâmicos, filtros e ajuda; autores, títulos e topônimos originais permanecem. Sínteses traduzidas são apoio automático, com opção de ver original e fallback claro; carregar apenas idioma selecionado e ignorar resposta antiga após troca rápida.
- [ ] Implementar Automático/Claro/Escuro com paletas legíveis, mapa e controles; persistência segura e preferência do aparelho.
- [ ] Rodar npm test e testes Playwright pertinentes; preservar testes existentes adaptando apenas expectativas alteradas pelo comportamento solicitado.
- [ ] Commit dos arquivos da tarefa, self-review e relatório com comandos e resultados.

## Task 2: Master CEFAVELA e armazenamento de acessos

**Repo:** D:/02_arquivos_agentes/codex/worktrees/master-research20261213/preditor-fcu-master, base 3bee05613e8c0eae76e7df40f780e042b56c82d9.

**Files:** api/collect.js delega a lib/research-collector.js; vercel.json expõe /api/collect-research por rewrite, sem acrescentar função Vercel; módulos HTML/JS/CSS da Master; migration aditiva Supabase; testes de coletor e relatório. Não editar arquivos do Research. Usar a cópia conferida do deployment vigente, que foi preservada pelo controlador na mesma branch antes da tarefa; main estava desatualizada.

**Interfaces:** endpoint público https://preditor-fcu-master.vercel.app/api/collect-research aceita eventos estruturados {event_id,visitor_id,session_id,event_name,path,occurred_at,language,screen_width,screen_height,active_seconds,properties}. Origem https://adirson52.github.io, path /cefavela-research/ ou descendente; evento definido no servidor como produto research. Eventos: session_start,page_view,search,filter,study_open,outbound_click,export,map_select,language_change,theme_change,heartbeat. properties em whitelist incluindo study_id,territory_id,territory_level,filter,format,result_count,has_query,language,theme,destination_host,destination_path,referral_host. Sem query textual ou identidade pessoal. GPC/DNT retorna 202 accepted:false, sem armazenamento. OPTIONS autorizado 204; demais origens 403. Não habilitar outra origem por fallback.

- [ ] Conferir base e fluxo atual, preservando demais produtos; capturar apenas metadados de esquema necessários, não dados pessoais.
- [ ] Criar testes que provem origem/caminho, privacidade, schema, duplicidade, testes/robôs e isolamento das métricas por produto.
- [ ] Implementar coletor e relatórios do produto research na Master, com link direto ?site=research e painel de uso útil (sessões, fichas, ações, fontes, territórios, idioma/dispositivo).
- [ ] Preparar migration aditiva com tabela privada e RPCs service_role próprias; não inserir Research em fcu_products nem alterar views/rotinas legadas, pois o catálogo existente participa de CORS/permissões. Não aplicar nem publicar (o controlador fará isso após revisão). Não ler valores de secrets.
- [ ] Rodar npm test e npm run build, registrar diferenças preexistentes da baseline sem atribuir sucesso ao que falhar.
- [ ] Commit da tarefa, self-review e relatório com interfaces e arquivo SQL exato.

## Task 3: Conteúdo de idiomas, cliente de coleta e publicação

**Files:** data/locales/{en,es}/summaries.json; assets/telemetry.js; script de preparação/manifesto e allowlist do build se necessário; documentação e testes específicos.

- [ ] Preparar sínteses EN/ES estáticas como tradução automática de apoio, vinculadas a id/hash do original, sem alterar studies.json; conferir cobertura, marcadores, vazios e amostra de sentido.
- [ ] Implementar cliente de eventos com whitelist, opção de coleta ligada/desligada, GPC/DNT, sessão e ausência de dados digitados; falhas são silenciosas para a consulta e a fila é limitada.
- [ ] Integrar componentes e testar todo o portal em desktop/mobile, idiomas, temas, troca rápida, falhas de rede e preferências. Conferir hash do acervo preservado e build público.
- [ ] Revisar diffs e segurança, aplicar migration revisada, publicar candidato Master, verificar e promover. Publicar Research e acompanhar Pages até sucesso.
- [ ] Confirmar na produção: recursos/hashes, 3.194 registros, cenários de UI, coleta QA isolada e relatório da Master; encerrar atividade e entregar links do Research e Master CEFAVELA.
