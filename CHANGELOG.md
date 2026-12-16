## 4.6.20

- Nas Movimentações, o ajuste de BTC agora mostra só a etiqueta "Ajuste BTC", sem a sublegenda embaixo — a observação continua guardada e editável ao abrir o ajuste.
- No card da dívida estimada do empréstimo Aave, saiu o pontinho solto depois de "USDT".
- Correção importante: um erro de digitação no código da tela de rentabilidade mensal impedia o dashboard de carregar direito em alguns casos; foi corrigido e agora a suíte de testes compila todo o código para esse tipo de erro não passar de novo.
- O formulário de nova movimentação e a tela de Movimentações agora usam a mesma letra e os mesmos tamanhos do restante do dashboard.

- Correção crítica na migração para o modelo novo: a conferência final comparava a impressão digital do código com um valor calculado de outra forma e reprovava a migração mesmo com tudo certo. Agora a impressão digital é calculada exatamente do mesmo jeito dos dois lados, e a migração conclui.
- A janela de atualização agora usa a mesma letra do dashboard, nos mesmos tamanhos e pesos das Configurações.
- O botão "Ver histórico completo" da rentabilidade mensal agora só alterna o histórico — ele não abre mais o gráfico em tela cheia junto.

## 4.6.18

- Os botões da tela Sobre ("Código que está rodando") mostram o texto completo em uma linha só, sem reticências: a fonte é dimensionada pela largura da grade (menor no celular, maior no computador) para o rótulo mais longo caber inteiro, dois botões por linha; em telas muito estreitas eles empilham um por linha para continuar legíveis.

## 4.6.17

- A janela de atualização não desiste mais no meio da conferência em projetos grandes: ela acompanha o andamento da conferência (com os segundos na tela) até concluir, em vez de pedir para tentar de novo por tempo esgotado.
- A janela de atualização agora abre no mesmo tema do seu dashboard, claro ou escuro, e acompanha se você trocar o tema com ela aberta.
- Todas as abas de Configurações usam a mesma letra, nos mesmos tamanhos — a aba Atualizações não destoa mais das outras.
- Os botões da tela Sobre ficam em uma linha só, dois por linha, sem quebrar o texto nem derrubar a setinha para a linha de baixo.

## 4.6.16

- A régua de bases de custo ficou compacta de forma permanente: a medição que remove o espaço vazio acima da linha agora é refeita após o layout, quando as fontes carregam e ao redimensionar — o vão não volta mais ao atualizar a tela.
- Na tabela de ciclos Aave, o botão "Excluir ciclo" não cobre mais a data da coluna ao lado: ele desce para dentro da própria coluna quando não cabe ao lado do tipo do ciclo.

## 4.6.15

- A migração para o modelo novo agora confirma a troca esperando a gravação aparecer em projetos grandes (200 versões): a conferência lê o conteúdo gravado com esperas crescentes antes de concluir, sem voltar atrás por leitura atrasada.
- A régua de bases de custo ficou compacta: sem espaço vazio acima quando os rótulos estão só embaixo, e com altura justa quando há rótulos em cima e embaixo.
- Os botões do Sobre estão alinhados em grade de duas colunas com larguras iguais, no computador e no celular.

## 4.6.14

- No resumo do mês do gráfico BTC × preço médio, a maior operação (e o maior lote do colateral) agora mostra o valor que foi registrado na operação — não um valor recalculado pelo fechamento do dia.

## 4.6.13

- O resumo do mês agora pertence à própria bolinha: passar o mouse nela mostra aportes, total e preço médio do mês mesmo com as linhas do BTC e do preço médio desligadas.
- A linha do gráfico não rouba mais o destaque da bolinha, no card e no gráfico expandido.

## 4.6.12

- Passar o mouse numa bolinha do mês mostra o resumo do mês também no gráfico expandido (tela cheia), sem a linha do BTC roubar o destaque.
- A área de captura das bolinhas ficou maior e usa a posição do cursor nas coordenadas do gráfico, então o resumo aparece sem precisar acertar o centro exato da bolinha.

## 4.6.11

- Passar o mouse numa bolinha do mês mostra o resumo do mês — a linha do BTC nunca mais rouba o destaque.
- Um clique simples expande qualquer gráfico, e clicar numa bolinha continua abrindo o mês.
- As bolinhas mensais cobrem todo o histórico, desde 2022, sem mês faltando.

## 4.6.09

## v4.6.10

- Passar o mouse numa bolinha do mês mostra o resumo do mês, sem a linha do BTC atrapalhar.
- Expandir um gráfico agora é um clique só.
- O rótulo do gráfico do patrimônio não repete o período.

- A janela de atualização não trava mais em "Verificando seu projeto": a migração para o modelo SLCore conclui com "Atualizado com sucesso" e o Desfazer volta ao modelo anterior.
- Gráfico BTC × preço médio: até 2 anos, uma bolinha por dia; acima de 2 anos, uma por mês; ampliar um mês volta ao diário.
- Bolinhas do mês separadas por tipo (compra no começo, venda no meio, colateral no fim) e resumo do mês com aportes, total e preço médio.
- Sem o botão "Mostrar operações": as legendas clicáveis controlam cada série.
- Aba Atualizações com a mesma tipografia da aba Segurança; Sobre com respiro e botões no tema; card do empréstimo Aave sem espaço vazio; gráfico do DCA sem texto duplicado.

## 4.6.08
- Gráfico BTC × preço médio desenha de novo em todos os períodos e moedas.
- Na mesma versão, a janela de atualização explica que a etapa é migrar do modelo clássico para o modelo SLCore.
- A migração preserva o acesso da publicação e só reverte com mudança real confirmada.
- A janela do atualizador não tem mais link de volta: fecha só pelo X.

## 4.6.07
- No zoom de um mês, cada bolinha fica na sua data de verdade, sem pilha no canto direito.
- Card de rentabilidade mensal sem informações de fluxo do mês.
- Se a atualização falhar, a mensagem explica a causa e o que fazer.

## 4.6.06
- Zoom do mês mostra só as operações do mês.
- Conferência do código em Sobre fecha com o manifesto.
- Rodapé de fluxo removido da rentabilidade mensal.

# Novidades — Satoshi Ledger

Textos em linguagem simples, os mesmos exibidos em Sobre → Novidades
e na aba Atualizações. A release publicada deste pacote é a **4.6.08**
(as versões 4.6.00–4.6.07 foram incrementos de teste, consolidados
nela).

## 4.6.05 — Preço de cada operação fiel ao gravado

- No detalhe do dia, o preço de cada compra ou venda é o valor
  gravado dividido pela quantidade da operação.
- O preço médio do dia é a média ponderada dos valores mostrados,
  fechando com o total.
- Compra e venda no mesmo dia aparecem lado a lado no gráfico, e o
  detalhe mostra os dois lados.
- Os valores do detalhe do dia são os gravados nas operações,
  fechando ao centavo com o total.
- Em Sobre, o link da versão só aparece quando ela existe no
  GitHub, e as novidades não pulam versões.
- O gráfico em tela cheia acompanha o preço ao vivo: a ponta de hoje
  e o detalhe ao passar o mouse atualizam sem fechar e reabrir.
- No gráfico BTC × preço médio, toda compra ou venda do período
  detalhado ganha sua bolinha do dia, mesmo em dia sem ponto no
  histórico.
- Em Sobre, você vê qual código está rodando — versão, pin e
  impressão digital — e pode abrir o código para ler.
- O gráfico de patrimônio mostra o mesmo valor para o mesmo dia em
  7 dias, 30 dias ou no histórico completo.
- O histórico do empréstimo Aave volta a contar no patrimônio até o
  dia da liquidação.
- Passar o mouse mostra só valores reais de cada dia, sem
  estimativas entre dias.
- No zoom do gráfico BTC × preço médio, as operações do mesmo dia
  viram uma bolinha só, no preço médio do dia.
- Passar o mouse mostra as compras e vendas daquele dia, com o
  detalhe alinhado.
- A atualização automática virou uma chavinha em Configurações →
  Atualizações, junto das novidades da versão.
- As Configurações fecham só pelo X, sem botão repetido no rodapé.
- Ativar a atualização automática não abre mais aba em branco órfã.
- A aba Mensal não mostra mais a bolinha de colateral nos meses.

## 4.5.99 — Ativação no formato principal e bolinhas maiores

- A ativação da atualização automática aparece também no formato
  principal do dashboard.
- Bolinhas do gráfico BTC × preço médio maiores e legíveis.
- Sem faixa de alerta de versões: atualizar não exige limpar
  versões antigas.

## 4.5.98 — Câmbio do fim de semana nomeado e botão que responde

- Compras e vendas de fim de semana mostram a data do câmbio PTAX
  usado.
- O botão de ativar a atualização automática sempre responde, com
  caminho de reserva.

## 4.5.97 — Segurança confirma no formato principal

- A conferência de segurança reconhece a publicação principal e
  confirma "Somente eu".

## 4.5.96 — Cartão de ativação e diagnóstico de segurança

- O cartão de ativar a atualização automática aparece na aba
  Atualizações.
- Quando a leitura de segurança falha, o card mostra o motivo exato.

## 4.5.95 — Atualização automática disponível

- Nova forma de atualizar com um clique, mantendo o mesmo link e os
  mesmos dados.

## 4.5.94 — Segurança, gráfico e atualização revisados

- Aviso quando o dashboard ou a planilha estão compartilhados, com
  caminho para restringir.
- Gráfico BTC × preço médio por mês, com colateral roxo e detalhe
  ao tocar.
- Câmbio provisório rotulado e bloqueado até confirmar a PTAX.
