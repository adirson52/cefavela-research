# Atlas bibliográfico v2: especificação aprovada

04/12/2026. Usuário aprovou o plano apresentado no chat e acrescentou atualização mensal, entrada manual, filtro experimental CEFAVELA, DOI e link original obrigatórios e simplicidade. Somente indicar fontes externas: não hospedar artigos/PDFs.

## Requisitos

- Escopo principal 2017 até a data de coleta em 2026; ano corrente parcial. Acervo anterior preservado e versões históricas identificadas.
- Busca bibliográfica ampla e auditável; registrar fonte, consulta, data, paginação, contagem, deduplicação e decisões. Não prometer totalidade. Estudos brasileiros, inclusive comparações/subtemas; menção incidental/afiliação não define território.
- Toda publicação pública deve possuir DOI conferido e link original HTTPS; resumo próprio quando houver leitura suficiente. Registros sem DOI permanecem na auditoria/histórico local, fora da edição nova.
- Distinção entre inclusão no atlas operacional e inclusão numa revisão formal. PRISMA-ScR/PRISMA-S para relato; revisão formal depende de elegibilidade no texto e seleção independente humana. Não simular segundo revisor humano por IA.
- Relação muitos para muitos entre publicações e territórios, cada uma com fonte/trecho. Nomes homônimos/complexos/históricos exigem conferência, não aproximação nominal. Preservar códigos/versão do catálogo IBGE e originais.
- Tipo de publicação, abordagem (quantitativa, qualitativa, mista, não identificada), desenho e temas distintos. Classificação com evidência; não inferir por palavras isoladas.
- Busca única com sugestões de território/publicação/tema; filtros avançados recolhidos, chips claros, estado legível. Mapa nacional central, painel de resultados. Sem logotipos institucionais; manter identidade visual própria.
- Clique numa publicação destaca todos os territórios comprovados e oferece navegação entre eles, sem confundir seleção com filtro territorial. FCU/município continuam selecionáveis e pesquisáveis.
- Cadastro manual simples por DOI, conferência de metadados, indicação de território/fonte e envio persistente para curadoria, sem chaves no cliente. Só aprovados entram na base.
- Atualização mensal do mês anterior mais janela de recuperação para indexação tardia; deduplicação idempotente, fila de candidatos, validação antes de inclusão e histórico da rodada. Não inserir silenciosamente referências não conferidas.
- Coleção CEFAVELA é piloto: vínculo institucional/autoria/projeto demonstrado, fonte explícita e marcação curatorial. Correspondência de nomes apenas sugere candidatos. Cadastro completo de pesquisadores fica para evolução posterior.
- Publicação exclusiva no repositório existente adirson52/cefavela-research, GitHub Pages, sem serviços pagos de hospedagem, Vercel ou Supabase.

## Contrato adicional de dados

Conservar campos existentes para compatibilidade. Acrescentar `research_approach` (Quantitativa/Qualitativa/Métodos mistos/Não identificada/Não se aplica), `research_design` (lista), `method_evidence` (objeto com source_url/excerpt/reading_level/status), `themes` (lista, incluindo theme principal), `atlas_status`, `review_status`, `collection` (`cefavela` com status confirmed/candidate/not_assessed, evidence_url, note), `original_url`, `in_review_window`.

`doi` sempre normalizado, `url`/`original_url` apontam à fonte. `territories`, `municipality_ids` e `fcu_ids` coerentes; apenas vínculo comprovado possui código FCU. IDs estáveis, referências brutas e versões não descartadas fisicamente.

## Etapas e responsabilidades

1. Curadoria: busca expandida, piloto e decisões, métodos/evidência; derivados locais v2 separados. Sem editar a saída pública até a integração pelo coordenador.
2. Interface: busca unificada, filtros recolhidos, seleção publicação→vários territórios, metadados e acessibilidade. Mantém contratos existentes.
3. Entrada/rotina: formulário de DOI e fluxo de curadoria persistente via GitHub, scripts de validação/importação e execução mensal auditável. Sem editar app/index do coordenador/interface.
4. Integração: harmonizar dados, validar invariantes, revisão independente e testes browser desktop/mobile, fluxos de cadastro/atualização, acesso público e logs.
5. Encerramento: documentação, memória, GTD, rotina mensal ativada e resultado real reportado.

## Aceitação

DOIs únicos/validados e origem em todos os registros, vínculo territorial documentado, classificação sem invenção, falha de coleta não esvazia base, repetição não duplica, entrada sem aprovação não publica. Casos obrigatórios: Paraisópolis (FCU SP vs município MG), várias FCUs, áreas de comparação, escopo nacional, dados históricos, erro/retry, filtros, exportação, console e mobile.
