# Roteiro de testes — Funcionalidades PC e celular

**Versão alvo:** 4.6.49 · **Atualizado em:** 22/12/2026
**Uso:** ambiente de teste, dados fictícios, foco no crítico. Fixtures e registro detalhado em `TESTES.md`, seções 0 e 2 a 10.

## Preparação
- [ ] Versão instalada = versão publicada; anotar commit, navegador, largura, tema e fixture.
- [ ] Ambiente de teste confirmado; nenhum dado real.
- [ ] Baseline (posição, custo, PM, caixa, patrimônio, meta, DCA, Aave, fiscal) registrado.

## Movimentações
- [ ] **Compra USD** — registrar e conferir posição, PM, aportado, capital, caixa e grid.
- [ ] **Venda USD** — conferir caixa, realizado, posição e custo removido.
- [ ] **Compra BRL** — converter pelo câmbio gravado; conferir grid BRL.
- [ ] **Venda BRL** — receita, lucro, caixa e isenção pelo câmbio da data.
- [ ] **Venda acima do saldo** — bloquear com “disponível X BTC / pedido Y BTC” uma única vez no modal (sem toast duplicado); investidor vazio pede o investidor; câmbio automático rotulado automático; nada gravar.
- [ ] **Valores inválidos** — BTC a US$ 1, zero, negativo, texto, vírgula/ponto; bloquear ou corrigir sem gravar errado.
- [ ] **Retroativa** — data passada sem usar câmbio de hoje; histórico recalculado; 30D usa a data da operação e mostra 11/11 em 12/12 (10/11 fora); investidor padrão = único existente.
- [ ] **Câmbio manual** — valor digitado prevalece.
- [ ] **Editar/excluir** — clicar na linha abre a edição; editar salva e fecha na primeira tentativa, com valor novo; excluir restaura valores exatos; progresso e retry.
- [ ] **Duplo clique/retry** — não duplicar compra, venda, edição ou exclusão.
- [ ] **Multiusuários** — investidores separados; venda usa o custo do próprio investidor; filtro Todos = soma; excluir compra/venda restaura o realizado exato.
- [ ] **Ajustes** — BTC e caixa sem alterar o que não deve.

## Filtros e moedas
- [ ] **Filtro de investidor** — todas as seções ao mesmo tempo.
- [ ] **Filtro de operações** — grid abre em **Todas as operações** a cada abertura da aba (661; não herda o filtro anterior); Comuns (sem Aave) disponível; contador/range não aparecem. Pós-salvar: toast aponta o filtro que escondia (operação/investidor/período), sem trocar Tudo à toa.
- [ ] **Filtro de período** — 7D/30D/6M/1A/Tudo.
- [ ] **Personalizado no topo** — escolher intervalo; cards, gráficos e grids coerentes.
- [ ] **Personalizado nas movimentações** — abre o mesmo modal e filtra só o grid; datas corretas.
- [ ] **Personalizado no gráfico em tela cheia** — modal acima do gráfico; Aplicar visível; refiltra sem fechar.
- [ ] **Moeda USD/BRL** — cabeçalho e valores convertidos em todas as seções; fluxo mensal e caixa especial em R$ no BRL; linha sem câmbio mostra “—”.
- [ ] **Datas** — conferir DD/MM/AAAA nos textos, grids, modal e Histórico; datas nativas não podem induzir 12/01 para 1º/dez.

## Patrimônio, DCA e fiscal
- [ ] **Patrimônio × custo** — último ponto = patrimônio do card; em Tudo, curva suave e sem pico vertical final; eixo legível; custo = capital alocado.
- [ ] **Meu DCA atual** — janela, semanas, aporte, caixa especial; seletor de ciclo no canto direito, sem legenda extra; caixa especial zerada sem traço verde.
- [ ] **DCA histórico** — ciclo anterior sem misturar dados atuais; card, legenda e último ponto do gráfico usam BTC do ciclo × spot atual; a curva termina no valor do card; origem caixa especial zero omitida.
- [ ] **DCA filtrado** — filtrar um investidor com um aporte no ciclo: card mostra o aporte, valor/PM e semana 1; sem zero/0; venda no mesmo dia não zera o aporte. Gráfico em tela cheia mantém a série e os pontos. Gráfico pequeno usa eixo Y visível na escala do ciclo, Aportado losango e Valor círculo distintos; 1 aporte tem origem em zero e área legível. Aporte fora da janela do ciclo não conta no filtrado (igual ao consolidado).
- [ ] **DCA compra/venda/especial** — alvos, progresso e caixa.
- [ ] **Vendas no mês** — em Todos o card mostra o maior investidor; o tooltip separa IRPF/Aave do maior e o total de todos, explicando a diferença. Liquidação Aave sem reportar não entra em vendas/isenção/fiscal/avisos; com reportar entra uma vez.
- [ ] **Fiscal — compra** — compra fiscal entra só no caderno; custo = preço × quantidade, sem reconversão; investidor real pré-selecionado; vazio mostra erro inline; Fiscal abre no 1º clique; lixeira fiscal-only “Excluir” e ledger “Ocultar”.
- [ ] **Fiscal — exclusão** — primeira tentativa conclui; timeout de 20s/erro claro se necessário; retry não duplica.
- [ ] **Fiscal — prévia/limpar** — prévia atualiza e limpar não deixa valor velho.
- [ ] **Fiscal — BRL/Aave** — valores gravados; sem câmbio mostra “Câmbio pendente”, nunca zero/travessão silencioso.

## Aave
- [ ] **Cadastro** — saldo novo e saldo existente; pares de supply; dívida/health/LTV coerentes; saldo existente autopreenche custo BTC×PM.
- [ ] **Parcial** — ciclo continua aberto; linha Parcial tem selo “parcial”; não apresentar como ROI final.
- [ ] **Total** — ciclo encerra; linha Total com lucro/ROI do ciclo inteiro; sem duplicar parciais.
- [ ] **Restaurar colateral** — primeira tentativa conclui ou erro em até 20s com botão “Tentar novamente”; nada duplica/apaga a mais.
- [ ] **Histórico Aave** — abre no topo; recente primeiro (mesmo dia por criação) com selo; busca ao digitar aceita 1,615.26; ROI inteiro; Parcial identificada; filtro de ciclo.
- [ ] **Histórico BRL** — linhas com câmbio mostram valores R$; sem câmbio mostram pendente; ROI coerente.
- [ ] **Histórico próprio/novo** — colunas “BTC/Aporte saldo existente” mostram só o supply e “Aporte total” a soma; lucro/ROI usam o total; linhas antigas normalizadas. Parciais: Principal pago/Juros pago por parcela, Pago total e Restante; 1ª parcial antiga usa proporção; Total exibe a parcela final; soma parciais+Total = ciclo.

## Outros
- [ ] **Caixa** — editar saldo e voltar exato.
- [ ] **Caixa especial** — reservar/liberar sem perder valor.
- [ ] **Muitos aportes/vendas** — cards, gráficos, fiscal e mensal batem.
- [ ] **Gráficos** — patrimônio, preço, DCA e mensal coerentes com posição/custo; em Tudo, eixo do patrimônio legível; LTH/Spot sem rótulos sobrepostos.
- [ ] **Privacidade** — valores sensíveis borrados; tooltips também.
- [ ] **Temas** — claro/escuro legíveis em cards, grids, gráficos e modais.
- [ ] **Notificações** — testar e-mail/Telegram; desligar ao final.
- [ ] **Sobre/Novidades** — rodapé = Sobre = versão instalada; Novidades começa na atual.
- [ ] **Backup/restore** — gerar, restaurar em cópia descartável e conferir valores.
- [ ] **Backup: última execução (595)** — backup que falha e depois conclui com sucesso fica Ativo, sem selo de falhas intermitentes; falha nova no mesmo dia não gera segundo aviso (teto de 1/dia).
- [ ] **Monitor: recaída após recuperação (596)** — job que falha, recupera e recai com a mesma falha avisa na hora; falha contínua sem recuperação só repete se mudar ou após 3 dias.
- [ ] **Monitor agendado sem [TESTE] (614)** — com job com problema, o ciclo horário envia um único aviso real (sem "[TESTE]") e não repete na hora seguinte; o botão de teste continua enviando com "[TESTE]".
- [ ] **Segurança isolada por usuário (597) (599) (600) (601)** — em dois dashboards SLCore do mesmo pin, o "Somente eu" de um nunca aparece no outro; status de automações também é de cada um.
- [ ] **Meta** — editar e conferir acumulado/faltante; após compra/venda/Aave, centro/arco/faltante/percentual batem no mesmo instante.
- [ ] **Ajuste de BTC** — posição, PM e custo coerentes.
- [ ] **Acesso** — somente dono; link fechado fora da sessão.
- [ ] **Planilha teste** — abas, menus e cabeçalhos.

## Critério de fechamento
- [ ] Nenhum P0/P1 aberto sem descrição clara.
- [ ] Cálculos críticos conferidos por cálculo manual.
- [ ] Retry/timeout sem duplicar nem apagar a mais.
- [ ] Dados fictícios restaurados, link fechado e notificações de teste desligadas.
- [ ] Nenhuma imagem/print com dado real no GitHub.

## Backup e restauração (4.2.0)
- Configurações → Backup e restauração lista os zips da pasta selecionada.
- **Validar** mostra relatório (dados, propriedades, código) sem alterar nada.
- **Restaurar** pede confirmação, cria backup de segurança na pasta automática e aplica.
- **Backup pontual** salva na pasta escolhida (seletor ou link/ID); os automáticos continuam na mesma pasta `Backup`.

## Atualizações e SLCore (4.6.22)
- A antiga aba **Upgrade** não existe; a atualização mora em **Configurações → Atualizações**.
- No modelo SLCore, a aba mostra o pin real lido do projeto e o botão **Atualizar agora** conclui com "Atualizado com sucesso" e **Desfazer** disponível (também em publicação sem versões numeradas).
- No modelo clássico, a mesma aba oferece a **migração assistida** para o SLCore mantendo o endereço e o acesso "Somente eu"; após atualizar, o dashboard reabre direto.
- Segurança: publicação acessível a qualquer pessoa com o link nunca aparece como "Somente eu".
- Aave: quitar parte do empréstimo não ressuscita o BTC vendido na carteira/patrimônio.
- Backup: gerar e restaurar completa todos os arquivos, inclusive o histórico mensal.
- Nova movimentação com valor em letras ("abc") recebe a mensagem específica do campo.
- A atualização passou a ser **manual**, de qualquer versão, por `main/src` + publicar nova versão do web app.
- Guia: **[ATUALIZAR.md](../ATUALIZAR.md)**.

## Backup destino/restore por seleção (4.3.3)
- **1. Fazer backup**: botão “Pasta padrão” ou “Escolher outra pasta…” abre a janela com busca por nome e link/ID; “Fazer backup agora” usa o destino mostrado.
- **2. Restaurar uma versão**: “Trocar pasta…” muda a origem; o dropdown lista os zips; “Validar selecionado” mostra o relatório; “Restaurar selecionado” aplica com confirmação e backup de segurança.
