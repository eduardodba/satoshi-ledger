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
