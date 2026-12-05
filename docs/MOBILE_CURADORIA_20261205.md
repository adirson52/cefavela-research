# Leitura de textos e navegação no celular

Rodada de 5 de dezembro de 2026. O acervo passa de 1.054 para 1.063 referências: nove artigos incluídos após exame de 12 candidatos; três fichas continuam pendentes. Nenhuma ficha anterior foi modificada. São 74 municípios, 320 FCUs e 898 relações estudo–FCU; 124 trabalhos têm mais de uma FCU comprovada. O lote acrescenta 18 relações e 11 FCUs distintas.

As decisões, os limites e a cobertura estão no [registro desta rodada](../data/curation-rounds/2026-12-05-mobile-lote12.json). A fila operacional contém 15.739 candidatos: 1.522 têm decisão individual, inclusive pendências; 14.217 ainda não. Isso não equivale a uma revisão sistemática concluída.

## Como os textos são examinados

1. A coleta Python consulta fontes abertas, preserva arquivos, recibos e progresso por candidato. TXT com metadados ou resumo é distinguido de texto extraído. Bloqueio, ausência e extração parcial são estados distintos.
2. A curadoria seleciona candidatos com nomes de favelas, múltiplos territórios ou lacunas de cobertura. Compara DOI, título, autores, ano e possíveis versões com a edição atual do acervo.
3. São lidas a identificação, a pergunta/objetivo, os métodos e os resultados territoriais pertinentes. Quando há contagens de comunidades, procuram-se listas, tabelas, figuras e suplementos. Não se transforma a extração de um arquivo em alegação de leitura integral.
4. Cada nome é classificado pelo papel que tem no texto: local efetivamente estudado, contextualização, afiliação, referência a outro trabalho ou caso ainda duvidoso. Sobrenomes e nomes comuns não geram vínculos territoriais.
5. O cruzamento usa nome, município, contexto geográfico e código oficial. Nomes ambíguos ficam documentados sem polígono. O universo declarado pelo estudo permanece separado do número de FCUs vinculadas.
6. A ficha contém síntese própria e evidências curtas, com URL e nível de leitura. A ingestão é validada antes da aplicação; a edição anterior e as decisões são preservadas. Somente metadados, sínteses e evidências necessárias são publicados, sem PDFs/TXTs integrais.

A interpretação desta rodada foi assistida por IA, sem segundo revisor humano independente. O Python não chama modelos de IA, não aprova automaticamente as referências e não mantém o ChatGPT revisando depois que uma sessão termina. Acompanhamento automático da coleta e revisão científica são etapas diferentes.

## Decisões que evitam erros

- **Vidigal:** nove nomes candidatos na extração não representavam nove favelas estudadas. O campo comprovado foi o Vidigal.
- **Babilônia e Chapéu Mangueira:** o artigo usa uma designação abreviada para ambas; os métodos sustentam dois vínculos.
- **Campina Grande:** o Quadro 1 foi conferido em texto e imagem. São 51 linhas e 50 nomes distintos, com repetição de José Pinheiro. Nove equivalências FCU foram confirmadas; subdivisões e nomes semelhantes permaneceram sem correspondência automática. A tabela é uma comparação documental, não evidência de trabalho de campo em todos os assentamentos.
- **Manguinhos:** o universo declarado é de 16 favelas; dois vínculos foram comprovados nesta rodada. A recuperação da figura e dos suplementos ficou pendente. Não se afirma cobertura cartográfica completa.
- **Maré:** a ficha conserva o nome do conjunto no nível municipal. O conjunto não foi convertido automaticamente em 16 polígonos.
- **Horto e São Sebastião:** o contexto Jardim Botânico/Caju permite distinguir homônimos. Trapicheiros permanece nominal, sem código seguro.
- **Versões e divergências:** três candidatos ficaram pendentes por conflito territorial interno, comparação com obra relacionada já publicada ou divergência entre DOI e edição do PDF. O histórico anterior foi preservado.

Foram conferidos subtítulos, ano editorial e grafia de autoria. A edição de Direito Público é de 2024, com disponibilização online em 2025; o autor do artigo de Caminhos da Educação é Leonardo Souza das Neves, corrigindo a grafia depositada na Crossref. As correções têm fonte e valor anterior na ficha.

## Uso no celular

Em telas de até 900 pixels, um dedo sobre o mapa rola a página. **Navegar no mapa** ativa o arrasto e a ampliação cartográfica; **Voltar à rolagem** libera novamente a página. Entrar numa ficha ou usar os atalhos também volta ao modo de leitura. Escape desativa a navegação; os controles permanecem utilizáveis por teclado.

**Ver mapa** e **Ver estudos** permitem alternar sem percorrer a página inteira. A ficha abre no título, sem mapa fixo cobrindo a leitura. Fontes e alvos de toque foram ampliados, e listas longas de nomes sem polígono ficam recolhidas, com acesso por toque. Acima do limite móvel, a interação cartográfica existente é preservada.

## Verificação

Os testes locais abrangem integridade e deduplicação, vínculo territorial, exportações, filtros, buscas, mapa, carregamento e falhas. As nove fichas foram abertas individualmente por busca e tiveram fontes e geometrias verificadas. Testes de toque reproduziram a captura indevida de rolagem antes do ajuste e verificaram a correção depois.

O teste móvel cobre 360, 390, 430 e 720 pixels, orientação horizontal em 844×390, retorno ao desktop, ampliação de texto a 200%, abertura de listas e estudo com nove FCUs. São testes em Edge/Chromium com emulação de toque; não substituem avaliação em aparelhos físicos, Safari/iOS ou por pessoas usuárias.

Todas as 12 consultas bibliográficas e os 12 textos utilizados no exame responderam HTTP 200 nesta rodada. Uma página editorial bloqueou a consulta automatizada com 403; o manuscrito aceito em repositório universitário oficial respondeu 200 e teve identidade confirmada. A disponibilidade de links pode mudar.
