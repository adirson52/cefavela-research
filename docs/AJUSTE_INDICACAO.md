# Indicação simples e agendamentos adiados

04/12/2026. O usuário pediu retirar o rótulo ATLAS BIBLIOGRÁFICO, adiar a automação para trabalho futuro via GitHub Actions e simplificar o formulário para quem apenas quer indicar um trabalho.

O fluxo foi reduzido a uma referência (DOI ou link) e uma observação opcional. A consulta do DOI preenche uma prévia, quando disponível. A indicação só é salva após confirmação no GitHub, com a conta da pessoa. A ausência de DOI na indicação não altera a exigência de DOI no acervo publicado.

Foram consideradas a manutenção dos campos científicos sob uma seção opcional e a retirada desses campos da indicação. Foi adotada a retirada: classificação, síntese, geografia e evidências pertencem à curadoria e não devem ser exigidas de quem sugere uma obra. O registro simples nunca traz aprovação de elegibilidade ou geografia implícita.

A automação Codex está pausada. O coletor GitHub mantém execução manual, com agendamento removido. As filas e os testes existentes foram preservados. Não foi criada outra automação.

Validação: 26 testes Node, 24 Python e 13 cenários locais do formulário, com DOI real, link sem DOI, erro de API, duplicata, respostas atrasadas, troca de referência, texto em observação e telas de 320 a 1280 px. Nenhuma issue pública de teste foi criada. As provas públicas do ajuste ficam nos registros de implantação e no relatório do projeto.
