# Novidades do Satoshi Ledger



Histórico das atualizações do dashboard e da planilha, da mais recente para a
mais antiga. Cada item diz **o que mudou** e **onde você vê isso** na prática.

Formato: `versão · data`

**Como o número da versão é montado** — `2.REC.PATCH`:

| Casa | Muda quando | Exemplo |
|---|---|---|
| **2** | nova geração do projeto | 1.x → 2.x |
| **REC** (meio) | **recurso novo**: seção, funcionalidade, regra de cálculo | 2.59 → 2.**60**.0 |
| **PATCH** (fim) | **acabamento**: cor, botão, espaçamento, texto, privacidade | 2.66.0 → 2.66.**1** |

Recurso novo sobe o do meio e **zera** o último. Acabamento sobe só o último.
As versões 2.60 a 2.66 foram numeradas no formato antigo (tudo no do meio);
a regra vale de 2.67 em diante.

---

## 4.5.99 · 16/12/2026 — Ativação da atualização automática para todos

- A ativação da atualização automática foi corrigida para quem está na versão HEAD.
- Bolinhas do gráfico de preço ficaram maiores.
- A atualização automática funciona sem consumir versões numeradas.

## 4.5.98 · 16/12/2026 — Prévia de fim de semana e versão no rodapé

- A prévia de compra ou venda em sábado, domingo ou feriado mostra o câmbio como PTAX do último dia útil (por exemplo, “câmbio PTAX de 11/12”), sem tratar esse câmbio confirmado como provisório.
- O rodapé, a tela Sobre e a aba Atualizações mostram sempre a mesma versão: a versão que está rodando no seu dashboard.
- O botão “Ativar atualização automática” agora sempre responde ao clique: abre o atualizador ou mostra na tela o que aconteceu, com um link direto para concluir a ativação.

---

## 4.5.97 · 16/12/2026 — Segurança reconhece a publicação atual

- A aba Segurança agora localiza a implantação atual mesmo em projetos com muitas implantações e na publicação HEAD, confirmando “Somente eu” sem passos manuais.
- Quando a leitura da planilha falha por API do Drive desativada, a tela mostra o passo exato para ativar.

---

## 4.5.96 · 16/12/2026 — Ativação visível e câmbios nomeados pela fonte

- O botão “Ativar atualização automática” agora aparece na aba Configurações → Atualizações para quem ainda usa a instalação clássica.
- Quando a leitura automática da publicação não confirma, a aba Segurança mostra o motivo exato da leitura.
- A prévia de movimentações em fim de semana ou feriado mostra a data de referência da PTAX usada (último dia útil).
- No Detalhe fiscal, câmbio de linha antiga sem fonte PTAX aparece como “registrado”, sem chamar de PTAX o que não veio da PTAX.

## 4.5.95 · 16/12/2026 — Câmbio sempre da PTAX e percentuais coerentes

- O câmbio de compras e vendas agora vem só da PTAX oficial da data: se ela não estiver disponível, o salvamento espera a confirmação em vez de gravar uma taxa reserva como final.
- O percentual até o preço médio em reais usa o mesmo preço exibido na tela, sem divergência entre cards.

## 4.5.94 · 16/12/2026

**Câmbio provisório agora é avisado e não salva como final**

- Quando a PTAX de fechamento ainda não saiu, a prévia mostra o câmbio como "provisório" e o salvamento espera a PTAX confirmada (busca de novo automaticamente) — ou você digita o câmbio manualmente.
- O gráfico BTC × Preço médio volta a mostrar as bolinhas roxas e a legenda Colateral dos empréstimos Aave já encerrados, no período Tudo.
- O nome "Liquidação Aave" aparece com acento nos detalhes das operações.

---

## 4.5.93 · 16/12/2026

**Editar compra trocando a data mantém a quantidade de BTC**

- Ao editar uma compra ou venda e trocar a data, a quantidade de BTC gravada continua a mesma — o preço se ajusta ao valor, como a prévia mostra.
- Editar a mesma movimentação logo depois de salvar funciona sem precisar recarregar a página.

---

## 4.5.92 · 16/12/2026

**Editar movimentação sem surpresas: a prévia é o que será gravado**

- Ao editar uma movimentação, a quantidade de BTC gravada é sempre mantida e o preço exibido é o derivado do valor — a prévia "Interpretado" mostra exatamente o que será salvo, mesmo trocando a data ou a cotação.
- Editar a mesma movimentação duas vezes seguidas funciona nas duas: cada salvamento é uma operação nova e, se algo falhar, o motivo aparece na tela.

---

## 4.5.91 · 16/12/2026

**Prévia da edição sempre com a cotação e o câmbio da data**

- Ao editar uma movimentação e trocar a data, a prévia "Interpretado" agora acompanha a cotação e o câmbio recarregados da nova data — o que você vê é o que será gravado.

---

## 4.5.90 · 16/12/2026

**Atualização automática, segurança e dezenas de correções**

- Atualize o dashboard com um clique, sem copiar código: faixa no topo avisa quando há versão nova e a atualização acontece numa janelinha, com progresso passo a passo.
- Se o dashboard ou a planilha forem compartilhados com outras pessoas, uma faixa de aviso aparece no topo. Em Configurações → Segurança você confere os dois acessos e corrige com passos guiados.
- Gráfico de Bitcoin × preço médio mais limpo: operações agrupadas por mês, legenda clicável e colateral Aave em roxo.
- Correções em Aave (parcial, quitação e exclusão de ciclo), ajuste de moedas, fiscal, gráficos e abertura mais rápida.

---

## 4.5.62 · 16/12/2026 — Lote 196–198

- 196: ajuste legado com observação na coluna Investidor não bloqueia mais compras; bolhas BTC×PM proporcionais; sparkline pelo sinal do resultado.
- 197: editar ajuste de moedas permite trocar o investidor com validação de origem/destino.
- 198: saves/edições/exclusões/ajustes atômicos e idempotentes por opId.

## 4.5.61 · 15/12/2026 — Fechamento dos baixos e resíduos 188–195

- 26 patches aplicados na ordem do README.
- Fecha baixos mapeados, DCA/gráficos, formulários, Aave, fiscal, automações, backup e layout.
- Inclui resíduos 188–195 das baterias.

## 4.5.60 · 15/12/2026 — Lote 184–187

- 184: pré-aquecimento com botão/status e “Executar agora” funcionais.
- 185: splash sempre visível e revelação só com patrimônio/meta/halving prontos.
- 186: nomes de backup únicos e lista/confirmação desambiguadas.
- 187: spot ao vivo de verdade na abertura e confirmação.

## 4.5.59 · 15/12/2026 — Desempenho 180–183

- 180: abertura e salvamentos mais rápidos; splash progressivo, render em fases, diário enxuto com cache versionado.
- 181: PM fiscal mascarado no DOM com privacidade ligada.
- 182: salvamentos devolvem os dados frescos na resposta.
- 183: ack rápido, pré-computo e pré-aquecimento leve de 1h, desligável em Automações.

## 4.5.58 · 15/12/2026 — Lote 176–179

- 176: boot frio sem valores transitórios de DCA/Novidades.
- 177: período personalizado valida data estrita.
- 178: parcial Aave confirma na tela (custo BRL e câmbios preservados).
- 179: restauração confirma pelo status do servidor, sem erro falso de rede.

## 4.5.57 · 15/12/2026 — Lote 171–173 e 175

- 171: meta com 8 casas, Automática × Salvar meta e ajuste de 1 sat.
- 172: Editar PM fiscal com campo legível e botões no cartão.
- 173: Novidades nunca atrás da versão instalada.
- 175: meta manual reabre com 8 casas; rejeita abaixo de 1 sat ou fração.

## 4.5.56 · 14/12/2026 — Lote 167–170

- 167: Novidades lidas do CHANGELOG público, com fallback estático.
- 168: Ajuste de quantidade BTC no formulário de movimentação; hero sem quantidade/lápis.
- 169: Meta com Total em 8 casas; cache/scroll das Novidades e fallback até 4.5.46.
- 170: edição pós-ajuste restaura o corpo por tipo e valida operação × corpo.

## 4.5.55 · 14/12/2026 — Lote 161–166

- 161/162: sparkline do patrimônio confinada; régua de bases oculta no celular.
- 163: altura da régua no desktop ajustada aos rótulos.
- 164: selo Empréstimo Aave sem valor da dívida.
- 165: Movimentações abre em comuns, sem pares Aave e sem edição de linhas Aave.
- 166: tags do filtro só para categorias com registros na visão.

## 4.5.54 · 14/12/2026 — Lote 145–160 + baixos 21 + ajustes 150–159

- 18 patches aplicados na ordem do README.
- 145–149, 160, melhoria 146 e os 21 baixos (blocos A–E).
- Ajustes de privacidade/layout 150–159.
- Testes unitários do pacote verdes; boots validados localmente.

## 4.5.53 · 14/12/2026 — Lote 109–144 + melhoria 139

- D1–D5 e problemas 109–144 aplicados na ordem do README.
- 10 patches aplicados limpos sobre a v4.5.52.
- Melhoria 139: mensal mostra 12 meses por padrão, com “Ver histórico completo” para expandir/recolher.
- Nenhum baixo B01–B109 incluído.

## 4.5.52 · 14/12/2026 — Aquecimento do halving no dashboard (107)

- Reaplica a checagem de cache do halving no carregamento, equivalente ao problema 107.

## 4.5.51 · 14/12/2026 — Correção de versão do lote seguro

- Código do lote seguro (01–108) publicado com a etiqueta correta.
- Sem alteração de cálculo nesta versão.

## 4.5.50 · 14/12/2026 — Lote seguro Nível 2 (57–108)

- Aplicados os 52 problemas restantes (57–108), com adaptação de contexto.
- Correções de histórico Aave, DCA, câmbio, fiscal, refresh e gráficos.
- Nenhum item 109–130 ou baixo B01–B109 incluído.

## 4.5.49 · 14/12/2026 — Lote seguro (Nível 1, problemas 01–56)

- Aplicados os 56 patches limpos do lote seguro v4.5.48.
- Base: v4.5.48 limpa; sem itens “aguardar confirmação”.
- Nível 2 (57–108) ainda não aplicado: exige adaptação contextual.

## 4.5.48 · 13/12/2026 — Capital alocado sem saldo existente duplicado

- Saída para supply gera crédito pelo custo PM removido.
- Compra de liquidação abate o crédito antes de somar o gross.
- `normOrigin` reconhece supply/colateral; `isSupplyOut/In` usam `originRaw`.
- Saldo novo continua contando normalmente.
- Nenhum outro cálculo/histórico alterado.

## 4.5.47 · 13/12/2026 — P&L realizado com parcial Aave

- `calculateRealizedEntry` processa o par compra/venda Aave parcial isolado.
- Realizado US$/BRL entra no card, sem tocar quantidade/PM/custo/capital/caixa.
- Nenhum outro cálculo/histórico alterado.

## 4.5.46 · 13/12/2026 — Aave histórico antigo: câmbio/equity/lucro

- Preço do evento: liquidação > pago/BTC vendido > dívida/BTC vendido > PM.
- Equity US$ derivado e gravado quando ausente.
- Câmbio: PTAX > ledger > movimentação mais próxima > Diário mais próximo.
- Lucro/ROI/lucro BTC recalculados no backfill sobre aporte total.
- Nenhum outro cálculo/histórico alterado.

## 4.5.45 · 13/12/2026 — Fiscal: prévia/salvar/e-mail só Reportar

- Prévia e aviso de limite ignoram venda sem Reportar.
- `saveTrade` inclui no limite só se `payload.irpf`.
- E-mail/confirmação e `vendidoMes` usam a mesma regra.
- Origem no detalhe: Comum · reportar / Comum · não reportar.
- Nenhum outro cálculo/histórico alterado.

## 4.5.44 · 13/12/2026 — Gráficos “Tudo” completos

- Período Tudo não corta meses (antes 18/12).
- Patrimônio sintetiza pontos anteriores ao diário nas datas das movimentações.
- Heatmap mensal mostra todos os meses.
- Nenhum outro cálculo/histórico alterado.

## 4.5.43 · 13/12/2026 — Rótulos dos cards

- Selo do hero: “Sobre o custo”.
- ROI: P&L ÷ fluxo líquido; múltiplo = posição ÷ fluxo líquido (sem caixa/Aave).
- Card “Retorno no mês” passa a “BTC no mês”.
- Nenhum outro cálculo/histórico alterado.

## 4.5.42 · 13/12/2026 — Fiscal: limite só Reportar/origem

- `calcSalesTax` inclui no limite/subtotal apenas vendas com **Reportar**.
- Detalhe fiscal mostra origem “Comum · reportar” ou “Aave · reportar”.
- Nenhum outro cálculo/histórico alterado.

## 4.5.41 · 13/12/2026 — Ajuda do caixa especial real

- Ajuda DCA injeta o especial e o % reais de hoje.
- Texto deixa claro que o especial é manual, sem reajuste automático de 20%.
- Ajuda do especial mostra total, especial e normal atuais.
- Nenhum outro cálculo/histórico alterado.

## 4.5.40 · 13/12/2026 — Análise: custo, topo e barras

- Coluna/linha/nota “Custo da posição”.
- Topo/fundo BRL pelo câmbio atual, igual à tabela.
- Gráfico de barras: eixo começa em zero e `suggestedMax` 15% acima do maior valor.
- Nenhum outro cálculo/histórico alterado.

## 4.5.39 · 13/12/2026 — Caixa BRL no mesmo câmbio

- `cashBrlFields_` usa `market.usdBrl` atual para total/especial/normal.
- Hero, Editar caixa e patrimônio BRL usam o mesmo câmbio.
- `normal + especial = total` em BRL.
- Nenhum outro cálculo/histórico alterado.

## 4.5.38 · 13/12/2026 — Aave acumulado por ciclo/lucro/BTC

- Pago acumulado reinicia após cada Total (`accAntesPorLinha`).
- Lucro exibido = equity + pagoAcumCiclo − custoTotal (USD/BRL).
- ROI BRL sobre custoTotalBrl; Lucro BTC = lucro US$ / PM retorno.
- `brlCell`: zero real mostra R$0; pendente só se há US$ sem BRL.
- Nenhum outro cálculo/histórico alterado.

## 4.5.37 · 13/12/2026 — Integração final dos patches novos

- Mensal em BRL usa `retBrl` no mapa e no gráfico.
- DCA sem ciclo ganha os campos BRL (`investedBrl` e origens).
- Fecha os resíduos de `patch-novos-codigo`, `patch-novos-dashboard` e `patch-novos-completo`.
- Nenhum outro cálculo/histórico alterado.

## 4.5.36 · 13/12/2026 — DCA 2024 venda

- SellPlan usa spot/câmbio atuais e zera cota após encerramento.
- Venda no último dia cai na última semana do gráfico.
- Canvas de venda não abre o gráfico de compra.
- Nenhum outro cálculo/histórico alterado.

## 4.5.35 · 13/12/2026 — Caixa especial com arredondamento

- `setSpecialCashUsd_` grava `round2_`.
- Validações especial/normal usam tolerância de meio centavo (0,005).
- Nenhum outro cálculo/histórico alterado.

## 4.5.34 · 13/12/2026 — Análise BRL: preço, cenários e topo/fundo

- Preço atual e cenários BRL usam o câmbio atual.
- Topo/fundo do ciclo usam o câmbio da data histórica.
- Nenhum outro cálculo/histórico alterado.

## 4.5.33 · 13/12/2026 — Bases BRL em cards, DCA e mensal

- `fxLinha_` por movimentação.
- Posição ganhou `grossBrl`, `netBrl`, `realizedBrl`, `capitalAlocadoBrl`, `totalPnlBrl`.
- KPIs, mensal e DCA usam os valores BRL históricos.
- DCA venda usa `directMoney`, sem reconverter.
- Nenhum outro cálculo/histórico alterado.

## 4.5.32 · 13/12/2026 — DCA zero sem stale

- Ramos zero trocam `state.view.dca` e `state.dcaChartData` juntos.
- Plano zero mantém semanas, janela e caixa reais.
- Stack sem ciclo sintetiza o buyPlan zero.
- Nenhum outro cálculo/histórico alterado.

## 4.5.31 · 13/12/2026 — Aave: lucro BRL e origem por investidor

- Lucro/ROI BRL usam o aporte total (próprio + novo).
- Aporte próprio/novo do ciclo usa `prev` por investidor, sem rateio global por share.
- Texto do histórico corrigido para “aporte total”.
- Nenhum outro cálculo/histórico alterado.

## 4.5.30 · 13/12/2026 — Aave: pago da parcela x acumulado

- Pago acumulado inclui a parcela final; lucro do ciclo continua sem duplicá-la.
- Pago nesta parcela BRL usa o valor do ramo (parcial ou final).
- Servidor grava custoSold/custoSoldBrl e valorPagoBrl nas colunas BRL certas.
- Nenhum outro cálculo/histórico alterado.

## 4.5.29 · 13/12/2026 — Resíduos: pago acumulado e BRL no hero

- Aave Total: `lucroBrl = equity + parciais − custo`, sem duplicar a parcela final.
- Tabela separa **Pago nesta parcela** e **Pago acumulado**.
- Hero Aportado/Resultado em BRL usa `aportadoNovoBrl`/`unrealBrl`.
- Nenhum outro cálculo/histórico alterado.

## 4.5.28 · 13/12/2026 — Modo privado na análise detalhada

- CSS de privacidade cobre topo, notas, aposentadoria, inputs e gráfico da análise.
- Nenhum cálculo alterado.

## 4.5.27 · 13/12/2026 — Aave histórico: pago acumulado

- `aavePriorPartialByInv_` soma `valorPagoBrl` das parciais.
- Lucro BRL parcial = equity + pago acumulado − custo.
- Total não duplica a parcela final (já abatida na equity).
- Dashboard ganhou a coluna **Pago acumulado**.
- Nenhum outro cálculo/histórico alterado.

## 4.5.26 · 13/12/2026 — DCA após a janela não entra no ciclo encerrado

- `buildDca` filtra `cycleBuys` até o `buyEnd` do halving.
- Se só houver compra depois da janela, retorna `after-window`.
- Zero-state do DCA substitui `state.view.dca` no fluxo atual.
- Nenhum outro cálculo/histórico alterado.

## 4.5.25 · 13/12/2026 — Caixa BRL e patrimônio na mesma base

- `cashBrlFields_`: `specialBrl` pelo câmbio do caixa e `normalBrl = balanceBrl − specialBrl`.
- `getDashboardData`, `reconcileCash_` e `getCashBalance` devolvem normal/especial BRL.
- Hero BRL usa `balanceBrl` e o patrimônio soma posição BRL + equity + caixa BRL.
- Nenhum outro cálculo/histórico alterado.

## 4.5.24 · 13/12/2026 — Análise BRL: lucro = patrimônio − custo

- Análise detalhada usa `costBrl` e patrimônio BRL na mesma moeda.
- Lucro BRL não é mais a conversão do lucro US$ pelo câmbio atual.
- Cenários e % BRL usam `unrealPctBrl`.
- Nenhum outro cálculo/histórico alterado.

## 4.5.23 · 13/12/2026 — Gráficos: Aave, degrau e eixo zoom

- Compra de liquidação Aave entra na data da venda **só no histórico gráfico**.
- Custo, PM, aportado e bandas usam `stepped: before`.
- Zoom DCA acima de 92 dias mostra MM/AAAA; curto mostra dd/mm.
- Nenhum cálculo/histórico contábil alterado.

## 4.5.22 · 13/12/2026 — Automações desligadas / Testar por canal

- Jobs sem canal efetivo ficam **Desligado** (cinza), fora do denominador; nextRun vazio.
- Resumo mostra quantos estão desligados.
- Testar fica desabilitado/esmaecido sem canal efetivo ou com configuração pendente.
- Nenhum cálculo de posição/histórico alterado.

## 4.5.21 · 13/12/2026 — Ajuste de caixa: motivo na coluna certa

- `adjustCash` grava investidor vazio e motivo em **Observação**; criado/moeda preenchidos.
- `readContributions_` de ajustes legados lê o motivo da coluna Investidor e devolve investidor vazio.
- Nenhum cálculo/histórico alterado.

## 4.5.20 · 13/12/2026 — Caixa total com normal/especial

- Hero mostra **Caixa total** e o sub “Normal X · Especial Y”.
- O patrimônio continua usando o caixa total.
- Nenhum cálculo alterado.

## 4.5.19 · 13/12/2026 — Rótulo Resultado não realizado

- O hero passa a rotular **Resultado não realizado**.
- Ajuda explica que exclui caixa, equity Aave, lucro realizado e aportado.
- Nenhum cálculo alterado.

## 4.5.18 · 13/12/2026 — Fiscal x Mensal: escopos e ordem

- Fiscal inclui parcial Aave isolada; Mensal vende Aave IRPF.
- Ocultas unem lista global + mapa por investidor.
- Ordenação fiscal usa data + row, estável no mesmo dia.
- Aba IRPF inclui a parcial marcada.
- Nenhum outro cálculo/histórico alterado.

## 4.5.17 · 13/12/2026 — DCA fora da janela / % especial

- `dcaCycleDefs_` conta compras só até `buyEnd`; compra depois do fim não entra no ciclo encerrado.
- Caixa especial mostra a % sobre o total de hoje, mesma fonte do valor.
- Nenhum outro cálculo/histórico alterado.

## 4.5.16 · 13/12/2026 — Salvar/excluir espera refresh; câmbio preso à data

- Salvar e excluir aguardam o refresh antes de toast/fechar.
- Botão Salvar é resetado ao abrir/editar.
- `tradeFxEdited` grava `fxDate`; o save bloqueia câmbio de outra data.
- Edição de movimentação reconstrói históricos e IRPF.
- Nenhum cálculo/histórico alterado além do rebuild da edição.

## 4.5.15 · 13/12/2026 — Multi-investidor sem fantasma

- Lista de investidores ignora ajustes e ajustes de moeda; sem Principal fantasma.
- Servidor exige investidor na movimentação.
- Hero mostra “Posição de X (sem caixa global)” no investidor filtrado.
- DCA filtrado mostra só o ciclo, sem cota/aporte/caixa especial.
- Mensal separa fluxo interno de Caixa/Especial.
- Nenhum cálculo de posição/histórico alterado.

## 4.5.14 · 13/12/2026 — Parcial Aave IRPF nas vendas/fiscal

- `calcSalesTax` trata a parcial isolada: receita da venda e custo da compra fictícia, sem pool de PM.
- Mensal soma Aave IRPF em `sells`, sem fluxo/Dietz.
- Painel/aba IRPF incluem a parcial marcada; aviso `vendidoMes` também.
- Nenhum outro cálculo/histórico alterado.

## 4.5.13 · 13/12/2026 — Patrimônio inclui equity Aave

- `aaveGoalEquity_` retorna `equityUsd = max(0, colateral − dívida/preço) × preço`.
- Hero soma a equity Aave no patrimônio e no BTC, coerente com a meta.
- Caixa global só entra na visão **Todos**.
- Nenhum outro cálculo/histórico alterado.

## 4.5.12 · 13/12/2026 — Aportado só dinheiro novo

- Novo campo `newMoneyInvestedUsd`/`aportadoNovo`: compras positivas com origem **Novo**.
- Hero usa esse campo no **Aportado**.
- Caixa, caixa especial, Aave e ajustes não entram.
- `gross`, PM e DCA continuam usando o total comprado.
- Nenhum outro cálculo alterado.

## 4.5.11 · 13/12/2026 — Dashboard mais rápido

- Gatilhos conferidos no máximo a cada 6h (`TRIGGERS_CHECKED_AT`).
- Histórico Aave lido uma vez por carga do dashboard.
- Grid de movimentações começa com 40 registros; Mostrar mais continua.
- Nenhum cálculo de posição/PM/histórico alterado.

## 4.5.10 · 13/12/2026 — Automações com snapshot fresco

- Abrir a aba Automações chama `loadAutomations(true)`.
- `getAutomationStatus` é chamado com `force=true`, sem cache.
- Snapshot/last run atualiza logo após executar, sem clicar em Atualizar.
- Nenhum cálculo de posição/histórico alterado.

## 4.5.9 · 13/12/2026 — Salvar canais persiste na primeira vez

- Se o `updatedAt` local estiver velho, o salvamento busca o atual e repete o mesmo payload.
- Desligar um canal e salvar uma vez persiste após recarregar.
- `renderNotif` usa `st`; nenhuma referência a `s.lastDelivery`.
- Nenhum cálculo de posição/histórico alterado.

## 4.5.8 · 13/12/2026 — Última entrega das notificações

- Servidor grava `NOTIFY_LAST_<tipo>` ao testar (data, ok/falha e mensagem).
- Painel mostra a última entrega em cada tipo, inclusive mensal e confirmação de aporte.
- Resposta antiga não interfere nos cálculos; nenhum histórico alterado.

## 4.5.7 · 13/12/2026 — Investidor Principal no novo movimento

- Se o investidor estiver vazio, `openTradeModal` usa **Principal**.
- Fiscal continua abrindo no primeiro clique.
- Nenhum cálculo de posição/histórico alterado.

## 4.5.6 · 13/12/2026 — Caixa especial mostra o reservado real

- Card e modal usam `cash.specialUsd` com fallback para `plan.specialUsd`.
- Compra com origem **Caixa especial** mostra o disponível correto.
- Nenhum cálculo de posição/histórico alterado.

## 4.5.5 · 13/12/2026 — Prévia de venda com custo PM

- A prévia de venda mostra o custo PM do investidor: quantidade × PM.
- O valor da venda continua separado; compra mantém o custo do aporte.
- Nenhum cálculo de posição/histórico alterado.

## 4.5.4 · 13/12/2026 — Compra/venda/exclusão sincronizam sem reload

- `refreshData` agora serializa chamadas com Promise chain.
- Resposta antiga não sobrescreve mais o estado novo de cards/grid.
- Nenhum cálculo de compra/venda/histórico alterado.

## 4.5.3 · 13/12/2026 — Restore não recria Aave; seed pessoal removida

- `AAVE_LOAN_SEED = null`: o empréstimo vive só na Script Property/dashboard.
- Restaurar backup sem `AAVE_LOAN` não recria empréstimo nem mistura meta.
- Seed pessoal removida do código atual e do histórico dos repositórios.
- Compras/vendas e cálculos do ledger inalterados.

## 4.5.2 · 13/12/2026 — Documentação, imagens novas e ajustes de layout

- Novas capturas do dashboard (PC e celular) com dados fictícios.
- Guia de atualização manual para qualquer versão, apontando sempre `main/src`.
- Layout: notas de seção quebram linha; DCA e abas de Configurações no celular.
- Nenhum cálculo alterado.

## 4.5.1 · 13/12/2026 — Restore usando o modal próprio

- O confirm() nativo podia ser bloqueado no iframe do Apps Script.
- Restaurar agora abre o confirmModal do dashboard e executa ao confirmar.
- Nenhum cálculo alterado.

## 4.5.0 · 13/12/2026 — Upgrade removido e aba Backup corrigida

- Aba Upgrade saiu do dashboard por enquanto.
- Corrigido o SyntaxError do onclick da aba Backup (barras invertidas).
- Backup/restore volta a abrir normalmente.
- Nenhum cálculo alterado.

## 4.4.9 · 13/12/2026 — Upgrade explica Apps Script API desativada

- Detecta o 403 “API has not been used/disabled” e mostra o projeto e o link do Google Cloud.
- Botão “Ativar API” e “Já ativei, tentar de novo”.
- Publicado só no GitHub; não aplicado automaticamente na implantação.
- Nenhum cálculo alterado.

## 4.4.8 · 13/12/2026 — Corrige clique da aba Backup (token inválido)

- O onclick estático tinha barras invertidas; a aba lançava `SyntaxError: Invalid or unexpected token`.
- “Ir para Backup” usa função própria, sem entidade no onclick.
- Publicado só no GitHub; não aplicado automaticamente na implantação.
- Nenhum cálculo alterado.

## 4.4.7 · 13/12/2026 — Upgrade sem backup automático + aviso

- O Upgrade não cria mais backup automático; mostra aviso para fazer o backup antes.
- Confirmação deixa claro que não haverá backup automático; segue se o usuário aceitar.
- Mais espaço entre o select de restore e os botões.
- Nenhum cálculo alterado.

## 4.4.6 · 13/12/2026 — Upgrade compacto: versão dentro do card de status

- Versão atual/par instalada→pública entrou no card de status.
- Removido o card gigante de versão separado; ações e nota mais próximas.
- Nenhum cálculo alterado.

## 4.4.5 · 13/12/2026 — Upgrade mostra a versão atual mesmo em dia

- Na última versão, aparece um bloco “Versão atual vX”, sem par de números.
- Desatualizado continua mostrando atual → destino.
- À frente do público também mostra a versão atual.
- Nenhum cálculo alterado.

## 4.4.4 · 13/12/2026 — Validação do restore sem falso erro de planilha.xlsx

- planilha.xlsx é opcional e não aparece mais como aviso âmbar.
- O relatório fica verde “íntegro” e o restore segue normalmente.
- O zip sem XLSX continua válido (restore usa dados.json).
- Nenhum cálculo alterado.

## 4.4.3 · 13/12/2026 — Grid do empréstimo em uma linha

- A prévia deixou de ocupar uma linha inteira.
- Editar/excluir ficam na mesma linha dos campos.
- Prévia/erro só aparece como overlay quando o formato é inválido.
- Nenhum cálculo alterado.

## 4.4.2 · 13/12/2026 — Upgrade: backup de segurança mais robusto

- O backup do upgrade não depende mais do backup diário; tenta pasta Backup, pasta do projeto e raiz.
- O motivo real da falha aparece na tela.
- Se o backup falhar, oferece “Atualizar sem backup” com confirmação.
- Nenhum cálculo alterado.

## 4.4.1 · 13/12/2026 — Backup/restore mais limpo

- Removidos “Destino/Origem/Trocar” e o nome do zip repetido abaixo do select.
- Removida a frase “Escolha uma versão acima…”.
- O nome completo do zip fica no próprio select.
- Nenhum cálculo alterado.

## 4.4.0 · 13/12/2026 — Marcadores da régua com hastes curtas

- Removida a linha vertical comprida do “agora”.
- Hastes de 14px, iguais ao padrão; próximo: um rótulo/haste para cima e outro para baixo.
- Título com 27px de respiro; sem cruzar rótulos.
- Nenhum cálculo alterado.

## 4.3.9 · 13/12/2026 — Upgrade mais claro: sem versão×versão quando atualizado

- Na última versão, mostra só “Você está atualizado”, sem os números.
- Atualização disponível mantém instalada → pública, notas e botão.
- Estado “à frente do público” também sem par de números.
- Nenhum cálculo alterado.

## 4.3.8 · 13/12/2026 — Backup com campos maiores e espaçamento melhor

- Modal de Configurações mais largo (900px), colunas com mais respiro.
- Select sem texto cortado: data/origem/tamanho; nome completo embaixo.
- Botão de backup com altura padrão; aviso e cards mais próximos.
- Nenhum cálculo alterado.

## 4.3.7 · 13/12/2026 — Layout de Backup e Upgrade mais limpo

- Bases de custo: valores próximos ficam um em cima e outro embaixo, sem cluster.
- Backup/restore em duas colunas; link da pasta sem roxo; avisos compactos.
- Upgrade com versões lado a lado, status e ações no cabeçalho.
- Nenhum cálculo alterado.

## 4.3.6 · 13/12/2026 — Bases de custo: valores quase iguais num marcador só

- Spot e LTH a 0,1% viram um marcador com os dois valores, sem dois pontos colados.
- Barra do empréstimo: rótulos abaixo, “hoje” com o mesmo ponto dos demais.
- Nenhum cálculo alterado.

## 4.3.5 · 13/12/2026 — Restore abre na pasta padrão e validação no tema

- Restore lista por padrão todos os backups da pasta Backup automática.
- “Trocar pasta…” só muda a origem durante a sessão; ao reabrir volta ao padrão.
- Resultado da validação em dark theme, com checks, avisos e status.
- Nenhum cálculo alterado.

## 4.3.4 · 13/12/2026 — Bases de custo com mais respiro e legenda DCA neutra

- Título e rótulos com mais espaço; pontos quase iguais afastados na horizontal.
- Legenda do DCA sem verde/fundo: texto neutro e sem seleção, como as outras.
- Nenhum cálculo alterado.

## 4.3.3 · 13/12/2026 — Backup: destino padrão/outra pasta e restore por seleção

- Aba Backup dividida em “1. Fazer backup” e “2. Restaurar uma versão”.
- Backup no diretório padrão ou em janela para escolher outra pasta (busca/link/ID).
- Restore com seletor do backup, Validar selecionado e Restaurar selecionado.
- Nenhum cálculo alterado.

## 4.3.2 · 13/12/2026 — Backup abre rápido e sem timeout

- A aba não varre mais todas as pastas da raiz do Drive; lista a pasta automática, o projeto e a última manual.
- Outras pastas entram por link/ID/nome.
- HTML com `no-store` para carregar a versão nova; a aba Upgrade aparece após recarregar.
- Nenhum cálculo alterado.

## 4.3.1 · 13/12/2026 — Bases de custo: pontos dentro da linha

- Todos os marcadores da régua ficam dentro da linha.
- Rótulos sobem/descem em faixas e não se sobrepõem.
- Valores quase iguais usam dois pontos pequenos na linha, um acima do outro.
- Nenhum cálculo alterado.

## 4.3.0 · 13/12/2026 — Aba Upgrade: verificar e atualizar pelo GitHub

- Nova aba Upgrade nas Configurações.
- Compara versão instalada com o repositório público.
- Atualiza baixando os arquivos do GitHub e aplicando via Apps Script API.
- Faz backup de segurança antes; tenta publicar a implantação /exec.
- Scopes novos para publicar implantação; se o Google pedir reautorização, recarregue e repita.
- Nenhum cálculo do ledger alterado.

## 4.2.0 · 13/12/2026 — Aba Backup e restauração nas Configurações

- Nova aba Backup e restauração no dashboard.
- Lista backups da pasta escolhida do Drive, com Validar e Restaurar.
- Backup pontual em qualquer pasta escolhida (link/ID), sem mudar a pasta dos automáticos.
- Automáticos continuam diários às 03:00 na pasta Backup do projeto.
- Restore manual valida o zip, cria backup de segurança e usa o mesmo fluxo do menu.
- Nenhum cálculo do ledger alterado.

## 4.1.3 · 12/12/2026 — Eixo Y com passos redondos e legenda DCA padrão

- Patrimônio usa ticks redondos (ex.: 0, 20k…120k), sem 108,1k quebrado.
- Legenda do DCA com o mesmo estilo das outras: traços, texto neutro, sem seleção.
- Nenhum cálculo alterado.

## 4.1.2 · 12/12/2026 — Eixo X do patrimônio termina no mês atual

- Patrimônio×custo usa eixo linear, como o BTC×PM.
- Último rótulo do eixo acompanha o último ponto (mês atual), não para em 05/2026.
- Nenhum cálculo alterado.

## 4.1.1 · 12/12/2026 — Eixo X dos gráficos em mm/aaaa

- Patrimônio×custo e BTC×PM usam o mesmo formatador mês/ano.
- Vale no gráfico inline e na tela cheia.
- Nenhum cálculo alterado.

## 4.1.0 · 12/12/2026 — Gauges alinhados e cards de Performance limpos

- Health/LTV com altura fixa; valores alinhados na mesma linha no PC.
- Removidos os subtextos “Posição + caixa…” e “Entradas e saídas…”.
- Nenhum cálculo alterado.

## 4.0.9 · 12/12/2026 — Gauges Health/LTV com números do mesmo tamanho

- Health e LTV usam a mesma fonte (20–23px); o % do LTV fica menor.
- Padding no centro evita encostar na borda do arco.
- Nenhum cálculo alterado.

## 4.0.8 · 12/12/2026 — Patrimônio sempre linear, sem piso negativo

- Y não começa em -9,8k quando todo o período é positivo; piso mínimo 0.
- Seletor Log removido; fica só a escala linear.
- Último ponto = card; 10% de folga sobre o menor/maior.
- Nenhum cálculo alterado.

## 4.0.7 · 12/12/2026 — Total antigo recalculado; zero vira legado

- Ciclos antigos com Total zerado são recalculados por parciais + parcela final.
- Sem dados para reconstruir, o Total recebe o selo “legado” em vez de 0 silencioso.
- Nenhum cálculo de posição/caixa/PM alterado.

## 4.0.6 · 12/12/2026 — Sem meta transitória ao salvar Aave/BTC

- Salvar/remover Aave, restaurar colateral e ajustar BTC usam loading até o refresh.
- Nenhum render com empréstimo novo e posição antiga; meta aparece já assentada.
- Nenhum cálculo alterado.

## 4.0.5 · 12/12/2026 — DCA filtrado respeita a janela do ciclo

- Aporte fora da janela do ciclo não entra no DCA filtrado.
- Filtrado e consolidado usam a mesma janela; semana/aporte não inflam.
- Nenhum outro cálculo alterado.

## 4.0.4 · 12/12/2026 — Patrimônio linear; log opcional

- Escala linear por padrão no período; Y mínimo perto do menor valor, com 10% de folga.
- Queda recente visível no celular; último ponto = card.
- Log só quando o usuário escolhe no seletor do card.
- Nenhum cálculo alterado.

## 4.0.3 · 12/12/2026 — Total Aave grava a liquidação final

- Parciais gravam principal/juros da parcela atual (não acumulado).
- Total grava principal/juros/pago da liquidação final.
- Reabrir não recalcula a divisão das parciais.
- Soma parciais + Total = principal/juros/pago do ciclo.
- Nenhum cálculo de posição/caixa/PM alterado.

## 4.0.2 · 12/12/2026 — Primeira parcial Aave e Total como parcela final

- 1ª parcial sem principal/juros usa a proporção do total do ciclo (principal/juros).
- O Total exibe a parcela final (total − parciais), com Restante 0.
- Soma parciais + Total = principal + juros + pago do ciclo.
- Parcela casada pelo ciclo certo; sem pegar parcial de outro empréstimo.
- Nenhum cálculo de posição/caixa/PM alterado.

## 4.0.0 · 12/12/2026 — Fiscal: investidor padrão e erro inline

- Nova compra fiscal já vem com o primeiro investidor real selecionado.
- Investidor vazio bloqueia com erro inline no campo e foco.
- Fiscal abre no primeiro clique; erro de render não impede o modal.
- Nenhum cálculo alterado.

## 3.9.9 · 12/12/2026 — Liquidação sem IRPF fora das vendas do mês

- Reportar=false: venda Aave não entra em Vendas do mês, isenção, fiscal nem avisos.
- Reportar=true: entra uma vez, com a linha marcada no modo fiscal.
- Aviso de limite da liquidação só aparece quando reportar=true.
- Nenhum cálculo de posição/caixa alterado.

## 3.9.8 · 12/12/2026 — Parciais Aave: principal/juros por parcela e restante

- Principal pago e Juros pago mostram a parcela (não o acumulado).
- Novas colunas Pago total e Restante.
- Cada parcial fecha: principal pago + juros pago + restante = dívida anterior.
- Total continua o fechamento do ciclo. Nenhum cálculo de caixa alterado.

## 3.9.7 · 12/12/2026 — Meta/cards sincronizados após Aave e BTC

- Salvar/remover lote do Aave atualiza meta e cards com `render()` imediato.
- Restaurar colateral e ajuste de BTC aguardam `refreshData` e já mostram a posição nova.
- Sem exigir reload nem reabrir modal.
- Nenhum cálculo alterado.

## 3.9.6 · 12/12/2026 — DCA2024: série só do ciclo e eixo justo

- Nenhum ponto fora do ciclo no gráfico histórico.
- Último ponto = card, com transição suave nos últimos pontos.
- Eixo Y com 12% de folga sobre o máximo real (sem 0–10k artificial).
- Nenhum cálculo alterado.

## 3.9.5 · 12/12/2026 — DCA contínuo, Tudo legível e PARCIAL no Tipo

- DCA histórico preenche o vão até hoje com preço diário (ou transição suave).
- Último ponto = card; sem queda vertical no fim.
- Patrimônio no Tudo usa log mesmo com zeros iniciais; bolhas com mais jitter.
- Selo PARCIAL fica na coluna Tipo; ROI com largura garantida.
- Nenhum cálculo alterado.

## 3.9.4 · 12/12/2026 — Seis ajustes de leitura e escala

- Bases de custo: rótulos sem invadir o título; menos vazio inferior.
- DCA filtrado: eixo Y pelo valor do ciclo + 25% de folga.
- DCA histórico: último ponto = card, sem queda no fim.
- Performance Tudo: eixo log quando a amplitude exige; bolhas com jitter.
- Histórico Aave: coluna ROI com largura garantida.
- Ajuda do empréstimo inteira, sem corte.
- Nenhum cálculo alterado.

## 3.9.3 · 12/12/2026 — Seletor à direita e bases mais justas

- Seletor de ciclo do DCA no canto direito; legenda explicativa removida.
- Traço verde do caixa especial zerado removido.
- “Fluxo de …: Sem fluxo” omitido quando não há fluxo.
- Parte inferior vazia do card de bases reduzida.
- Nenhum cálculo alterado.

## 3.9.2 · 12/12/2026 — Caixas mais baixas: bases e topo

- Card das bases de custo compactado (régua 190px, margem 24px).
- Hero do topo e card da meta um pouco mais baixos; valores sem sobrepor.
- Nenhum cálculo alterado.

## 3.9.1 · 12/12/2026 — Patrimônio suave, sem pico final

- Diferença entre caixa atual e caixa acumulado é distribuída nos últimos dias.
- Último ponto continua igual ao card; curva monotônea.
- Eixo do Tudo legível (log quando necessário).
- Nenhum cálculo de posição/caixa alterado.

## 3.9.0 · 12/12/2026 — Grid padrão Todas e bases sem sobrepor

- Movimentações abrem em “Todas as operações”.
- Removidos o contador/range do grid e o texto “Δ acima do spot”.
- Bases de custo com margem acima; rótulos não cobrem o título.
- Ícones do header voltam a ficar só com ícone/tooltip.
- Nenhum cálculo alterado.

## 3.8.9 · 12/12/2026 — Header com rótulos e ciclo DCA explicado

- Privacidade, Tema e Fiscal com rótulo visível no PC; no celular só o ícone.
- Picker do DCA mostra “Ciclo 2028 · janela 26/04/2026–07/12/2026”.
- Texto explica que o ciclo leva o nome do halving e os aportes são na janela anterior.
- Nenhum cálculo alterado.

## 3.8.8 · 12/12/2026 — Gráfico legível em Tudo e rótulos LTH/SPOT

- Patrimônio×custo usa eixo log no Tudo quando a amplitude é grande.
- Eixo Y com no máximo 6 ticks; X com 8.
- Rótulos on-chain ganham mais separação (18px + 3ª fileira).
- Nenhum cálculo alterado.

## 3.8.7 · 12/12/2026 — Venda acima do saldo: um erro e câmbio auto

- Saldo insuficiente aparece só no modal (sem toast duplicado).
- Câmbio automático é rotulado “automático”, não “manual”.
- Nenhum cálculo alterado.

## 3.8.6 · 12/12/2026 — Fiscal: investidor, aviso e lixeira coerentes

- Nova compra fiscal usa o investidor existente; placeholder Investidor.
- Aviso fixo e no toast: fiscal não altera grid/cards/saldo/PM/patrimônio.
- Lixeira: fiscal-only “Excluir”; linha do ledger “Ocultar”.
- Nenhum cálculo de carteira alterado.

## 3.8.5 · 12/12/2026 — Toast pós-salvar aponta o filtro certo

- Mensagem diz se a causa é operação, investidor ou período (e qual operação).
- Filtro de operação não vira “Tudo” quando a linha já aparecia no filtro atual.
- Nenhum cálculo alterado.

## 3.8.4 · 12/12/2026 — Grid começa em Comuns (sem Aave)

- Filtro padrão “Comuns (sem Aave)” no histórico de movimentações.
- Compras/vendas comuns não ficam mais enterradas; “Todas” continua.
- Contador avisa quando o Aave está oculto.
- Nenhum cálculo alterado.

## 3.8.3 · 12/12/2026 — Histórico Aave: recente no topo e busca imediata

- Mesma data ordena por criação (linha maior = mais nova).
- Recente ganha selo “recente” e destaque.
- Busca filtra ao digitar; aceita 1,615.26 / 1.615,26.
- Nenhum cálculo alterado.

## 3.8.2 · 12/12/2026 — Histórico Aave ordenado, atual e busca

- Linhas mais recentes primeiro.
- Ciclo atual destacado (tag “atual” + barra quando ainda sem parcial).
- Busca por data, investidor, tipo e aporte.
- Nenhum cálculo alterado.

## 3.8.1 · 12/12/2026 — Clique na movimentação abre edição

- Clicar na linha do histórico de aportes/resgates abre o modal de edição.
- Botões de editar/excluir continuam com ação própria.
- Nenhum cálculo alterado.

## 3.8.0 · 12/12/2026 — Vendas no mês: maior investidor × todos

- Card “Vendas no mês” mostra o maior investidor (limite por investidor).
- Tooltip separa o do maior (vendas/IRPF/Aave) do total de todos.
- Excedente e imposto do alerta usam o maior, não a soma.
- Nenhum cálculo de venda alterado.

## 3.7.9 · 12/12/2026 — DCA filtrado com eixo e pontos legíveis

- Eixo Y visível na escala do ciclo (0–20 no filtrado).
- Aportado em losango e Valor em círculo, distintos.
- Ponto não encosta na borda; um único aporte ganha origem em zero para curva/área.
- Nenhum outro cálculo alterado.

## 3.7.8 · 12/12/2026 — DCA filtrado com escala do ciclo

- Eixo Y do gráfico pequeno usa o valor do ciclo filtrado (US$14), não escala consolidada.
- Séries curtas mostram pontos visíveis.
- Nenhum outro cálculo alterado.

## 3.7.7 · 12/12/2026 — DCA filtrado no gráfico expandido

- Gráfico em tela cheia mantém a série do ciclo filtrado/histórico.
- Curva e pontos aparecem ao expandir, sem zerar.
- Nenhum outro cálculo alterado.

## 3.7.6 · 12/12/2026 — DCA2024 gráfico fecha no card

- Último ponto do gráfico é forçado ao valor do card (BTC × spot) em qualquer caminho.
- Legenda e card continuam iguais; a curva não cai para zero.
- Nenhum outro cálculo alterado.

## 3.7.5 · 12/12/2026 — Aave lucro/ROI sobre aporte total

- Lucro/ROI do ciclo usa equity + pago − aporte total (próprio + novo).
- Nova coluna Aporte total no histórico.
- Linhas antigas normalizadas na leitura.
- Nenhum outro cálculo alterado.

## 3.7.4 · 12/12/2026 — Aave sem duplicar e histórico sem rolagem

- Empty da Aave sem título/?/Histórico duplicado.
- Tabela do histórico cabe na largura; ROI inteiro sem rolagem lateral.
- Header só no topo; não cobre o DCA ao rolar.
- Nenhum cálculo alterado.

## 3.7.3 · 12/12/2026 — Aave histórico próprio separado

- Linhas antigas normalizadas: próprio não inclui o novo.
- Colunas renomeadas para BTC/Aporte saldo existente.
- Novo ciclo já grava próprio (supply) e novo separados.
- Nenhum outro cálculo alterado.

## 3.7.2 · 12/12/2026 — DCA filtrado com compra e venda

- Venda no mesmo dia não zera o aporte do ciclo no DCA filtrado.
- Compra e venda do mesmo dia mantêm o aporte, valor/PM e semana.
- Nenhum outro cálculo alterado.

## 3.7.1 · 12/12/2026 — Grid 30D pela data da operação

- Janela do grid usa a data da operação e é inclusiva.
- 11/11/2026 aparece no 30D de 12/12/2026; 10/11 fica fora.
- Contagem sai das linhas filtradas; range exibido junto do contador.
- Nenhum cálculo alterado.

## 3.7.0 · 12/12/2026 — Grid: retroativa e investidor

- Modal usa o único investidor existente como padrão, não Principal.
- Investidor vazio é bloqueado com mensagem clara.
- Após salvar, se investidor/operação/data esconderiam a linha, grid abre Todos/Tudo.
- Nenhum cálculo alterado.

## 3.6.9 · 12/12/2026 — Ajustes de layout PC

- Fiscal Aave em seção recolhível, sem linhas duplicadas.
- Caixa especial do ciclo vs disponível com rótulos distintos.
- Subtextos sem corte; PM sem card duplicado no hero.
- Fluxo mensal e caixa especial na moeda da página (BRL/USD).
- Nenhum cálculo alterado.

## 3.6.8 · 12/12/2026 — Edição fecha na primeira tentativa

- Edição de movimentação não espera rebuild de históricos/IRPF no mesmo request.
- Lock curto de 5s com erro claro; nada gravado se ocupado.
- Modal fecha e valor novo aparece na primeira tentativa.
- Nenhum outro cálculo alterado.

## 3.6.7 · 12/12/2026 — Aave: custo existente e próprio

- Lote de saldo existente sem custo deriva custo = BTC × PM.
- Histórico separa BTC/custo próprio (supply) de saldo novo.
- Nenhum outro cálculo alterado.

## 3.6.6 · 12/12/2026 — Meta sincronizada

- Centro, arco, faltante e percentual da meta no valor final imediatamente.
- Fim da contagem de 2,4s que deixava o centro menor que o faltante.
- Nenhum outro cálculo alterado.

## 3.6.5 · 12/12/2026 — DCA filtrado e bases

- DCA filtrado mostra o aporte do investidor mesmo com um único aporte.
- Semana inicial com aporte aparece como 1, não 0.
- Rótulos das bases de custo em até 3 faixas, sem sobreposição.
- Nenhum outro cálculo alterado.

## 3.6.4 · 12/12/2026 — Venda valida saldo antes da isenção

- Venda acima do saldo do investidor é bloqueada com disponível e pedido.
- Investidor vazio pede o investidor; a isenção não mostra R$ 0 falso.
- Prévia e salvamento usam o mesmo cálculo por investidor.
- Nenhum outro cálculo alterado.

## 3.6.3 · 12/12/2026 — Retroativa visível no grid

- Após salvar, se a data da operação estiver fora do filtro do grid, ele passa para Tudo.
- A linha recém-salva aparece sem trocar filtro manualmente.
- Nenhum cálculo alterado.

## 3.6.2 · 12/12/2026 — Realizado por investidor

- Venda usa o custo do próprio investidor, nunca o PM consolidado de Todos.
- Exclusão recalcula o realizado do zero com as movimentações restantes.
- Nenhum outro cálculo alterado.

## 3.6.1 · 12/12/2026 — DCA histórico alinhado ao card

- Gráfico e legenda do ciclo usam BTC do ciclo × spot atual.
- Origem caixa especial zero é omitida no ciclo encerrado; botão especial não aparece no histórico.
- Nenhum outro cálculo alterado.

## 3.6.0 · 12/12/2026 — Layout PC: header, cards, DCA, gráfico e exclusão

- Header recolhe ao rolar e mantém margem de 110px nas seções.
- Capital alocado e textos do DCA sem corte; linhas com colunas fixas.
- Gráfico de 1 dia desenha o ponto.
- Datas da interface em DD/MM/YYYY; inputs com lang pt-BR.
- Botão Excluir com progresso e contraste no tema claro.
- Nenhum cálculo alterado.

## 3.5.99 · 12/12/2026 — Histórico Aave abre no topo e ROI inteiro

- O modal reseta o scroll ao abrir: começa nos ciclos, não na seção fiscal.
- Coluna ROI fica sticky à direita no PC, sempre inteira.
- Indicação “Role para o lado” permanece.
- Nenhum cálculo alterado.

## 3.5.98 · 12/12/2026 — Parcial Aave identificada como parcial

- Lucro/ROI de liquidação parcial recebem selo “parcial”.
- O ciclo continua aberto; o resultado final só aparece na linha Total.
- Tabela fiscal de parciais ganhou o mesmo aviso.
- Nenhum cálculo alterado.

## 3.5.97 · 12/12/2026 — DCA no spot do dashboard

- Valor e percentual do ciclo DCA usam o spot atual da tela em todos os ciclos.
- O preço histórico do fim da janela fica só na série/gráfico histórico.
- Nenhum outro cálculo alterado.

## 3.5.96 · 12/12/2026 — Patrimônio × custo coerente com os cards

- Série histórica usa a mesma posição/caixa dos cards e capital alocado.
- O último ponto usa caixa atual e preço atual, igual ao topo.
- Aave interno não entra como aporte/custo comum.
- Nenhum outro cálculo alterado.

## 3.5.95 · 12/12/2026 — Versão no rodapé e Novidades

- Rodapé e Sobre passam por uma única função de sincronização da versão.
- Novidades abre com 3.5.95, 3.5.94, 3.5.93 e 3.5.92 no topo.
- Nenhum cálculo alterado.

## 3.5.94 · 12/12/2026 — Personalizado acima do gráfico em tela cheia

- Modal de período com z-index 160, acima do gráfico em tela cheia (120).
- Aplicar fica visível e clicável sem fechar a tela cheia.
- Nenhum cálculo alterado.

## 3.5.93 · 12/12/2026 — Período personalizado em todos os filtros + restaurar

- Filtro de movimentações ganhou “Personalizado” com o mesmo modal do topo.
- Gráfico em tela cheia ganhou “Personalizado”.
- Restaurar colateral: botão abre sempre habilitado (reset no modal).
- Timeout de 20s, “Tentar novamente”, lock 5s e gravação mínima.
- Nenhum cálculo alterado.

## 3.5.92 · 12/12/2026 — Primeira tentativa sem travar

- Restaurar colateral não reconstrói históricos/IRPF no mesmo request.
- Grava a remoção mínima e marca `AAVE_HISTORY_DIRTY`/`IRPF_SHEET_DIRTY`.
- Lock curto de 5s com erro claro se ocupado.
- Timeout visível de 20s no botão Restaurar; vira “Tentar novamente”.
- Mesmo padrão idempotente já usado na exclusão fiscal.
- Nenhum cálculo alterado.

## 3.5.91 · 12/12/2026 — Exclusão fiscal rápida e com timeout

- Remoção fiscal não reconstrói a aba IRPF no mesmo request (causa da demora).
- Lista do caderno é removida na hora; a aba IRPF é marcada para atualização.
- Timeout visível de 20s, botão reabilitado e retry idempotente.
- Lock do servidor curto (5s) com erro claro se ocupado.
- Nenhum cálculo alterado.

## 3.5.90 · 12/12/2026 — Ajuda em Aportado e Resultado

- Remove "Todos os investidores" ao lado da quantidade de BTC.
- Remove o subtexto "investi ... · tenho ...".
- Adiciona "?" em Aportado e Resultado, com a memória de cálculo no mesmo modelo do BTC na operação.
- Nenhum cálculo alterado.

## 3.5.89 · 12/12/2026 — Bases de custo de volta ao layout anterior

- Remove a legenda em pílulas e volta aos rótulos presos aos pontos.
- Igual ao layout anterior, com valores, nome e delta junto de cada marcador.
- Mantém a correção do CSS do DCA (3.5.88) e as demais da 3.5.87.
- Nenhum cálculo alterado.

## 3.5.88 · 12/12/2026 — Corrige CSS quebrado do card DCA

- Corrige a regra duplicada `.av-hist-hint` que quebrava o CSS a partir dali.
- Formatação do card DCA (linhas, valores, especial e gráfico) restaurada.
- Mantém as correções da 3.5.87.
- Nenhum cálculo alterado.

## 3.5.87 · 11/12/2026 — Bateria: layout, grid BRL, subtexto e exclusão

- Seções com margem para o header fixo; histórico com ROI/padding.
- Bases de custo viram legenda em grade, sem sobrepor Spot/PM.
- Grid de movimentações converte pelo câmbio gravado da linha e mostra cabeçalho R$.
- Subtexto "investi" usa o mesmo capital alocado do KPI.
- Exclusão fiscal: timeout de 20s com erro claro, botão reabilitado, retry idempotente e lock no servidor.
- Nenhum cálculo de posição/PM alterado.

## 3.5.86 · 11/12/2026 — Custo fiscal por ordem de lançamento

- Custo remanescente usa a ordem em que as linhas foram lançadas.
- Compra retroativa lançada depois não reescreve o custo de venda já registrada.
- Compra fiscal nova de US$ 50 sobe o total US$ 50 exatos.
- Nenhum outro cálculo alterado.

## 3.5.85 · 11/12/2026 — Total fiscal usa preço × quantidade

- O total remanescente soma o mesmo valor da linha: preço × quantidade.
- Compra fiscal de US$ 50 sobe o total exatamente US$ 50.
- Registros antigos com 51,05 não afetam mais o total.
- Nenhum outro cálculo alterado.

## 3.5.84 · 11/12/2026 — Parcial pendente e custo fiscal por preço×quantidade

- Lucro/ROI BRL ficam pendentes quando equity/pago/custo estão pendentes.
- Fim do lucro -R$ 7.375,70/ROI -96,2% calculado com equity zero.
- Compra fiscal usa sempre preço × quantidade para o custo, mesmo com costUsd antigo.
- Custo de US$ 50 sobe US$ 50 no total remanescente.
- Nenhum outro cálculo alterado.

## 3.5.83 · 11/12/2026 — Tela BRL e custo fiscal no caminho real

- Linha Aave com qualquer dado e zero/BRL faltando mostra Câmbio pendente em Equity, Pago, Lucro e ROI.
- Lucro/ROI só com Pago gravado; nunca -96,2% falso.
- Compra fiscal antiga: custo = preço × quantidade, mesmo que o valor gravado antigo seja 51,05.
- Relatório e planilha usam o custo normalizado.
- Nenhum outro cálculo alterado.

## 3.5.82 · 11/12/2026 — Pendente coerente e custo fiscal antigo

- Linha sem FX mostra Câmbio pendente em equity, pago, lucro e ROI (nunca R$ 0 falso).
- Lucro/ROI BRL só com pago/equity e custo gravados.
- Compra fiscal antiga sem `costUsd` usa `preço × quantidade`, não o valor R$ reconvertido.
- Custo de US$ 50 sobe US$ 50 exatos mesmo em registro antigo.
- Nenhum outro cálculo alterado.

## 3.5.81 · 11/12/2026 — Custo da compra fiscal gravado

- Compra fiscal grava `costUsd` junto com o valor e o câmbio.
- Relatório usa esse custo gravado, sem preço/FX/PM de mercado.
- Compra de US$ 50 soma exatamente US$ 50 ao custo declarado.
- Nenhum outro cálculo alterado.

## 3.5.80 · 11/12/2026 — Histórico Aave BRL coerente

- Linha sem câmbio mostra Câmbio pendente em Pago, Equity, Lucro e ROI juntos.
- ROI BRL só com custo e lucro BRL gravados; nunca -100% falso.
- Equity BRL converte equity BTC/US$ pelo câmbio da liquidação.
- Pago BRL só é zero se Pago US$ for zero.
- Fórmula do lucro R$ explicada no modal; sinal pode diferir do US$.
- Nenhum outro cálculo alterado.

## 3.5.79 · 11/12/2026 — Custo fiscal exato da compra

- Compra fiscal usa o valor gravado (`amountUsd`), sem reconverter por câmbio.
- Relatório soma exatamente US$ 50 para compra de US$ 50.
- Planilha IRPF usa o mesmo valor gravado.
- Nenhum outro cálculo alterado.

## 3.5.78 · 11/12/2026 — Capital alocado sobe o valor exato da compra

- Capital alocado usa compras menos o custo das vendas já lançadas.
- Compra retroativa de US$ 600 sobe exatamente US$ 600.
- Editar valor acompanha a diferença; excluir restaura.
- PM/custo da posição e realizado continuam como estavam.
- Nenhum outro cálculo alterado.

## 3.5.77 · 11/12/2026 — Aave BRL gravado e coerente

- Backfill usa o câmbio do Diário mais próximo, ledger e PTAX; salva na planilha.
- Recalcula linhas antigas incoerentes a partir dos US$ e do câmbio gravado.
- Tela exibe apenas o gravado; faltou = Câmbio pendente.
- ROI BRL calculado dos valores R$ gravados.
- Nenhum outro cálculo alterado.

## 3.5.76 · 11/12/2026 — DCA histórico sempre desenha

- Se a série diária vier vazia/zerada, o gráfico é montado dos aportes do próprio ciclo.
- Curvas Aportado × Valor, legenda e tooltip com valores reais.
- Série inclui o último aporte e aportes após a janela.
- Nenhum outro cálculo alterado.

## 3.5.75 · 11/12/2026 — Prévia fiscal com Limpar/Atualizar

- Botões visíveis **Atualizar prévia** e **Limpar prévia** na venda e no ajuste fiscal.
- Limpar marca a prévia como desatualizada e bloqueia o salvamento até atualizar.
- Alterar qualquer campo recalcula na hora.
- Botão **Limpar** no PM fiscal volta ao PM calculado e atualiza o relatório.
- Nenhum outro cálculo alterado.

## 3.5.74 · 11/12/2026 — Gráfico do DCA histórico desenha

- Corrigida a escala opcional y1 que quebrava o gráfico quando não havia PM.
- Série histórica inclui o último aporte (borda do dia) e aportes após a janela.
- Legenda Aportado/Valor visível no card.
- Tooltip com datas e origens do ciclo.
- Nenhum outro cálculo alterado.

## 3.5.73 · 11/12/2026 — Prévia fiscal sempre atualizada

- Prévia do limite recalcula a cada valor/data/moeda/câmbio.
- Campo vazio/inválido limpa a prévia; não fica número velho.
- Data sem câmbio confirmado mostra "câmbio pendente".
- Prévia e confirmação mostram quanto passa do limite (ex.: R$ 5.000).
- Nenhum outro cálculo alterado.

## 3.5.72 · 11/12/2026 — Parser único nos lotes Aave

- BTC, custo e cotação dos lotes usam o parser único.
- Campos aceitam pt-BR e ponto decimal; valor ambíguo é bloqueado.
- Prévia por lote mostra BTC, custo e cotação interpretados.
- Salvar fica bloqueado enquanto houver formato inválido.
- Nenhum outro cálculo alterado.

## 3.5.71 · 11/12/2026 — DCA histórico: origem, eixo e tooltip

- Card histórico separa dinheiro novo, caixa e especial uma única vez.
- Gráfico do ciclo de aportes começa no buyStart e termina no buyEnd.
- Tooltip mostra aportado, dinheiro novo, caixa, especial, valor e PM.
- Eixo acompanha a janela real do ciclo.
- Nenhum outro cálculo alterado.

## 3.5.70 · 11/12/2026 — DCA atual coerente

- Ciclo atual com aportes mostra valor, BTC e origem reais, mesmo sem plano de 2 semanas.
- Ciclo sem aporte zera caixa especial, progresso e datas; mostra aviso explícito.
- Sem números residuais contraditórios.
- Nenhum outro cálculo alterado.

## 3.5.69 · 11/12/2026 — Aave BRL gravado e sem busca repetida

- Liquidação Aave grava FX da aquisição e da liquidação e os valores BRL.
- Linhas antigas são completadas uma vez no servidor e salvas na planilha.
- Tela exibe apenas o valor gravado; se faltar, mostra "Câmbio pendente".
- Não usa câmbio de hoje nem busca PTAX a cada abertura.
- ROI em BRL calculado dos valores em R$ gravados.
- Nenhum outro cálculo alterado.

## 3.5.68 · 11/12/2026 — Aave BRL sem travessão

- Fiscal Aave e Histórico principal preenchem BRL direto no cliente, sem esperar async.
- Usa câmbio do Diário (inclusive dia anterior), do ledger Aave e PTAX.
- Zero legítimo mostra R$ 0,00; não vira travessão.
- Sem câmbio histórico, mostra valor aproximado com aviso explícito.
- Nenhum outro cálculo alterado.

## 3.5.67 · 11/12/2026 — Aave BRL completo em todas as linhas

- Linhas antigas do Histórico Aave preenchem BRL com o câmbio gravado no Diário/Ledger, sem depender só de PTAX.
- Fiscal Aave parcial deixa de mostrar travessão e ROI zero quando há dado em US$.
- Histórico principal em BRL usa colunas e valores históricos em todas as linhas.
- Compra fiscal retroativa mantém US$ 50 de custo.
- Nenhum outro cálculo alterado.

## 3.5.66 · 11/12/2026 — Aave BRL preenchido e tabela principal

- Histórico Aave principal alterna para R$ em modo BRL, com colunas R$.
- Valores BRL calculados pelo câmbio histórico de cada evento.
- Fiscal Aave parcial preenche Pago/Custo/Lucro R$ (inclusive linhas antigas).
- Compra fiscal retroativa mantém US$ 50 de custo e câmbio 5,6903.
- Nenhum outro cálculo alterado.

## 3.5.65 · 11/12/2026 — Câmbio histórico fiscal/Aave

- Histórico Aave principal volta a exibir US$ com cabeçalho US$.
- Fiscal Aave parcial exibe R$ histórico (Pago R$, Custo vendido R$, Lucro R$).
- Compra fiscal retroativa grava o câmbio da data; relatório e planilha usam esse valor.
- Data sem PTAX bloqueia a compra fiscal e avisa; não usa câmbio de hoje.
- Nenhum outro cálculo alterado.

## 3.5.64 · 11/12/2026 — Fiscal Aave com câmbio histórico

- Custo Aave usa o câmbio da aquisição/colateral, não o de hoje.
- Receita usa o câmbio da liquidação.
- Colunas Custo vendido R$ e Valor pago R$ no histórico Aave.
- Custo histórico do lote é validado; sem PTAX o evento é bloqueado com aviso.
- Nenhum outro cálculo alterado.

## 3.5.63 · 11/12/2026 — Câmbio manual preservado no servidor

- `normalizeLegacyPayload_` agora preserva `fxSource` e `fxManual`.
- Servidor respeita o câmbio manual em compra retroativa.
- R$ 3.000,00 com câmbio 5,00 grava US$ 600,00 e dólar 5,00.
- Nenhum outro cálculo alterado.

## 3.5.62 · 11/12/2026 — Câmbio manual não é mais sobrescrito

- Câmbio digitado manualmente vence a busca automática da PTAX.
- Resposta automática atrasada não sobrescreve mais o valor digitado.
- Compra de R$ 3.000,00 com câmbio 5,00 grava US$ 600,00.
- Nenhum outro cálculo alterado.

## 3.5.61 · 11/12/2026 — Ajustes de topo, loading e DCA

- Versão saiu do topo e foi para o Sobre.
- Cotação do BTC alinhada ao centro do logo.
- Loading ficou só com logo e barra de progresso.
- Fundo laranja do card do DCA removido; agora usa o padrão do tema.
- Nenhum cálculo alterado.

## 3.5.60 · 11/12/2026 — Logo no carregamento e no GitHub

- Tela "Sincronizando ledger" agora usa o novo logo.
- README dos dois repositórios ganhou o logo no topo.
- Imagem de social preview preparada em `images/social-preview.png`.
- Nenhum cálculo alterado.

## 3.5.59 · 11/12/2026 — Novo logo

- Logo do topo trocado pelo wordmark da opção 2.
- Variante branca no tema escuro e preta no tema claro.
- Ícone do site (favicon) trocado pelo S da mesma identidade.
- Nenhum cálculo alterado.

## 3.5.58 · 11/12/2026 — Card do DCA ainda menor

- Botão "Ver aportes do ciclo" removido do card.
- Coluna esquerda 400px, linhas 30px, hero 30px e gráfico 92px.
- Card caiu para ~345px de altura em tela de 1440px.
- Nenhum cálculo alterado.

## 3.5.57 · 11/12/2026 — Card do DCA compacto

- Linha longa do "Aporte sugerido" não invade mais o gráfico.
- Sem valor a aportar, a linha "≈ 0 BTC · caixa R$ 0" não aparece.
- Quando aparece, fica em linha própria com corte por reticências.
- Card do DCA mais compacto: coluna 440px, linhas de 36px, hero 34px e menos padding.
- Nenhum cálculo alterado.

## 3.5.56 · 11/12/2026 — Medidor fiscal volta ao mês atual

- Alerta e medidor de vendas do topo usam o mês atual.
- Venda antiga (ex.: janeiro) não fica mais fixa como alerta no dashboard.
- A validação antes de salvar continua usando o mês da data da venda.
- Nenhum outro cálculo alterado.

## 3.5.55 · 11/12/2026 — Fiscal e privacidade: pontos menores

- Prévia fiscal recalcula com data/câmbio/valor e limpa quando inválida.
- Detalhe fiscal abre o mês do medidor, não o mês atual.
- Linha marcada para IRPF sem data gera aviso visível.
- Rodapé de fluxo mensal fica borrado no modo privacidade.
- Nenhum outro cálculo alterado.

## 3.5.54 · 11/12/2026 — DCA histórico: origem e alvo de venda

- Série histórica lê a origem corretamente (novo/caixa/especial).
- Card mostra caixa normal e caixa especial em linhas separadas, sem dupla contagem.
- Alvo de venda fica fixo no início da janela de venda.
- Vender não encolhe o alvo; restante = alvo fixo − vendido.
- Nenhum outro cálculo alterado.

## 3.5.53 · 11/12/2026 — Câmbio retroativo sem histórico

- Data retroativa sem histórico consulta a PTAX no servidor.
- Se a PTAX falhar, o campo fica vazio e o salvamento é bloqueado pedindo o câmbio manual.
- Câmbio nunca cai para o valor de hoje em silêncio nem é cacheado como se fosse da data.
- Data com histórico continua usando o câmbio do histórico.
- Nenhum outro cálculo alterado.

## 3.5.52 · 11/12/2026 — Parser único também no fiscal e Aave

- PM fiscal usa o mesmo parser único (não remove mais pontos cegamente).
- Compra fiscal, dívida/principal/taxa Aave e liquidação parcial validam com o parser.
- "60000.50" vira 60.000,50; "57.230,12" vira 57.230,12; "1.234" é bloqueado.
- Movimentação, caixa e ajuste já usavam o mesmo parser.
- Nenhum outro cálculo alterado.

## 3.5.51 · 11/12/2026 — Retroativo não reescreve realizado

- Aportado passa a somar o valor efetivo das compras, não o custo remanescente.
- Compra retroativa sobe o aportado exatamente pelo valor comprado.
- Realizado de venda já lançada não muda por compra retroativa posterior; só muda com venda.
- PM/posição continuam em ordem cronológica.
- Nenhum outro cálculo alterado.

## 3.5.50 · 11/12/2026 — DCA do ciclo atual nunca fica vazio

- Ciclo atual sem aportes mostra o painel completo zerado.
- Valor, origem, alvo, semana, gráfico, régua e caixa especial permanecem visíveis.
- Após recarregar, trocar tema e alternar 2024 → 2028, o painel continua completo.
- Nenhum outro cálculo alterado.

## 3.5.49 · 11/12/2026 — Aporte retroativo em ordem

- Posição e caixa sempre ordenados pela data antes de calcular.
- Aporte retroativo entra antes das vendas e recalcula PM/aportado dali em diante.
- Histórico diário e mensal reconstruídos a partir da data retroativa.
- Lista de movimentações também ordenada por data.
- Nenhum outro cálculo alterado.

## 3.5.48 · 11/12/2026 — Histórico Aave sem cortar Lucro/ROI

- Tabela do histórico ganhou rolagem horizontal acessível em larguras intermediárias.
- Aviso "Role para o lado para ver Lucro e ROI".
- No celular/até 1000px, cada ciclo vira card com todos os campos.
- Lucro/ROI sempre alcançáveis; nenhum cálculo alterado.

## 3.5.47 · 11/12/2026 — Salvar empréstimo preserva juros

- Salvar taxa/lotes/principal sem editar a dívida não recalibra a dívida.
- Juros acumulados e data de conferência são preservados.
- Dívida só muda quando o campo da dívida é editado.
- Modal Aave também fica desfocado no modo privacidade.
- Nenhum outro cálculo alterado.

## 3.5.46 · 11/12/2026 — Privacidade sem vazamentos

- Alerta fiscal, tooltip "?" do Aave e valores de dívida ficam desfocados.
- Atributos title= são removidos enquanto a privacidade está ligada.
- Modais de edição (movimentação, caixa, BTC, fiscal, Aave) ficam desfocados.
- Nenhum outro cálculo alterado.

## 3.5.45 · 11/12/2026 — Lucro do ciclo Aave com parciais

- Lucro US$ = equity final + parciais recebidas − aporte próprio.
- Custo próprio e BTC próprio usam o colateral ORIGINAL, sem somar a parcial de novo.
- Principal e pago entram uma vez no total do ciclo.
- Total do ciclo é único por cycleUid + investidor.
- Nenhum outro cálculo alterado.

## 3.5.44 · 11/12/2026 — Origem por aporte no DCA

- Cada aporte do ciclo guarda sua origem (novo, caixa ou especial).
- Novo "Ver aportes do ciclo" mostra data, origem, valor e BTC por aporte.
- Totais novo + caixa + especial fecham com o total do ciclo, com conferência.
- Série histórica do DCA preserva novo/caixa por ponto.
- Nenhum outro cálculo alterado.

## 3.5.43 · 11/12/2026 — Validação fiscal pela data da venda

- Prévia de vendas do mês antes de salvar, usando a data da venda.
- Aviso de cruzamento dos R$ 35.000 com o total do mês correto.
- Data futura bloqueada no campo e antes de salvar.
- Medidor de vendas passa a usar o mês da venda mais recente.
- Nenhum outro cálculo alterado.

## 3.5.42 · 11/12/2026 — Caixa reconciliado após excluir/editar/liquidar

- Excluir, editar e liquidar recalculam o caixa direto do ledger vigente.
- Reserva especial é limitada ao caixa real e nunca fica fantasma.
- Modal do caixa mostra a conferência: vendas − usos + ajustes = caixa.
- Reconciliação automática também após liquidação Aave.
- Nenhum outro cálculo alterado.

## 3.5.41 · 11/12/2026 — Caixa especial fora do fluxo mensal

- Compras com caixa especial não entram mais como aporte/resgate comum do mês.
- Compras com caixa normal também ficam fora do fluxo externo.
- Rodapé do mensal identifica o caixa especial separadamente, como interno.
- Fluxo do mês fecha apenas com dinheiro novo e vendas, sem dupla contagem.
- Nenhum outro cálculo alterado.

## 3.5.40 · 11/12/2026 — DCA com janela real do ciclo

- Janela do DCA parte do primeiro aporte real do ciclo, não da estimativa fixa.
- Cota semanal recalculada pelas semanas restantes da janela real.
- Alvo de venda vivo (20% da posição) e janela de venda ancorada no ciclo real.
- Card mostra início, fim, nº de aportes, cota e aporte sugerido.
- Nenhum outro cálculo alterado.

## 3.5.39 · 11/12/2026 — Custo fiscal pelo câmbio da compra

- Custo em R$ usa o câmbio da data da compra.
- Receita em R$ usa o câmbio da data da venda.
- Lucro fiscal = receita da venda − custo da compra, cada perna no seu câmbio.
- Detalhe fiscal mostra os câmbios, custo, receita e lucro por venda.
- Nenhum outro cálculo alterado.

## 3.5.38 · 11/12/2026 — Parser único de números

- Parser único pt-BR/en em movimentação, caixa e ajuste de BTC.
- Aceita 1.234,56, 1234.56 e 0,001; mostra a prévia interpretada.
- Bloqueia entradas ambíguas como 1.234 antes de gravar.
- Servidor valida com o mesmo parser.
- Nenhum outro cálculo alterado.

## 3.5.37 · 11/12/2026 — Edição USD/BRL sem distorcer custo

- Coluna Moeda nos Aportes grava a moeda original do lançamento.
- Edição abre na moeda original e converte ao alternar USD/BRL.
- Câmbio original da movimentação é mantido e gravado junto.
- Custo, quantidade e PM não são multiplicados/divididos ao salvar.
- Nenhum outro cálculo alterado.

## 3.5.36 · 11/12/2026 — Câmbio da data no lançamento em BRL

- Campo editável de câmbio R$/US$ no modal de movimentação.
- Compra retroativa em BRL grava o câmbio usado na coluna Dólar.
- Custo em US$, quantidade e PM recalculados a partir desse câmbio.
- Nenhum outro cálculo alterado.

## 3.5.35 · 11/12/2026 — Ajuste de BTC auditável

- Ajuste de BTC grava motivo e efeito em coluna "Observação" nos Aportes.
- Histórico mostra o motivo e o efeito no PM/custo.
- Preview do modal corrigido: PM mantido e custo explícito.
- Nenhum cálculo da carteira alterado.

## 3.5.34 · 11/12/2026 — Ajustes finais do Aave

- P&L com a % ao lado do valor e sem a linha “sobre o custo”.
- LTV sem limite/liq., uso do poder e barra inferior.
- USDT e juros alinhados no mesmo ponto; taxa anual removida da linha de juros.
- Mais espaço entre PM, USDT, juros e BTC pode cair.
- Nenhum cálculo alterado.

## 3.5.33 · 11/12/2026 — Rollback do alinhamento Aave

- Cards do Aave restaurados ao estado da 3.5.31.
- P&L em BTC, privacidade, DCA e eixos mm/yyyy mantidos.
- Nenhum cálculo alterado.

## 3.5.32 · 11/12/2026 — Alinhamento dos cards Aave

- Traço dos cards alinhado na mesma altura.
- Saldo alocado/empréstimo/vale hoje, saldo próprio/novo, LTV, dívida e liquidação alinhados.
- Espaçamento de limite/liq., uso do poder, USDT/juros e BTC pode cair ajustado.
- Nenhum cálculo alterado.

## 3.5.31 · 11/12/2026 — P&L em BTC no Aave

- Linha de lucro/prejuízo em BTC abaixo do P&L em US$, no mesmo estilo do PM.
- Verde para lucro e vermelho para prejuízo.
- Respeita o modo privacidade.
- Nenhum cálculo alterado.

## 3.5.30 · 11/12/2026 — Privacidade do número-herói

- Número-herói do patrimônio com blur maior no modo privacidade.
- Nenhum cálculo alterado.

## 3.5.29 · 11/12/2026 — Privacidade no DCA e Aave

- Modo privacidade esconde os valores do novo card do DCA.
- Health factor e LTV do empréstimo borrados.
- Histórico do empréstimo com valores borrados.
- Nenhum cálculo alterado.

## 3.5.28 · 11/12/2026 — DCA compacto e venda no mesmo formato

- Card da esquerda mais baixo (hero, grade e caixa especial compactos).
- DCA de venda com o mesmo formato de resumo + gráfico à direita.
- Eixo X de Performance em mm/yyyy mantido.
- Nenhum cálculo alterado.

## 3.5.27 · 11/12/2026 — DCA com gráfico à direita

- Card da esquerda reformulado como resumo (valor no ciclo, grade, caixa especial).
- Gráfico e barra do ciclo da direita restaurados.
- Eixo X de Performance em mm/yyyy mantido.
- Nenhum cálculo alterado.

## 3.5.26 · 11/12/2026 — Card do DCA e eixo mm/yyyy

- Card do DCA reformulado como resumo: valor no ciclo, pílula, grade e caixa especial.
- Eixos de Patrimônio × custo e BTC × preço médio em mm/yyyy.
- Nenhum cálculo alterado.

## 3.5.25 · 11/12/2026 — Rollback dos layouts

- Dashboard restaurado ao estado anterior aos ajustes de layout (3.5.19).
- Meu DCA e Crescimento com contexto voltam ao visual anterior.
- Nenhum cálculo alterado.

## 3.5.24 · 11/12/2026 — Ajustes DCA (revisão)

- Mantido o aviso de caixa especial quando não há caixa; removido apenas “Valor de hoje”.
- Demais ajustes da 3.5.23 mantidos.
- Nenhum cálculo alterado.

## 3.5.23 · 11/12/2026 — Ajustes DCA e bolhas

- Valor no ciclo menor e neutro; pílula com % e valor em duas linhas.
- Caixa especial compacta, mesma altura da grade; ajuda sem traço.
- Removidos “Valor de hoje”, aviso de caixa especial e título do gráfico.
- Resultado só na pílula; eixo do DCA com datas progressivas.
- Rótulos da grade no mesmo tamanho de BTC/PM.
- Performance: mais respiro à direita das bolhas; subtítulo do expandido oculto.
- Nenhum cálculo alterado.

## 3.5.22 · 11/12/2026 — Layout do Meu DCA

- DCA no visual do dashboard: sem azul/ciano, só laranja, roxo, verde e vermelho.
- Valor no ciclo, pílula de resultado, grade alinhada e caixa especial em cartão laranja.
- Ciclo de aportes com semana, faltam, barra e datas.
- Gráfico Aportado × Valor com eixo de datas, área verde/vermelha e tooltip com resultado.
- Nenhum cálculo do DCA alterado.

## 3.5.21 · 11/12/2026 — Acabamento dos gráficos Performance

- Linhas visualmente suavizadas; tooltip com valor real do dia.
- Bolhas menores, translúcidas e com borda fina.
- Área verde/vermelha mais suave; contraste no tema claro.
- Legenda e eixos maiores; eixo X com datas e data atual na borda.
- Tooltip com marcadores coloridos por série.
- Expandido sem subtítulo antigo e com legenda.
- BRL: PM e distância sem dupla conversão; total do dia convertido.
- Nenhum cálculo do ledger alterado.

## 3.5.20 · 11/12/2026 — Layout dos gráficos Performance

- Cards com título + legenda à esquerda, sem subtítulo.
- Patrimônio × custo com área verde/vermelha nos cruzamentos e tooltip completo.
- BTC × preço médio com bolhas agrupadas, colateral em losango e tooltip.
- PC lado a lado; celular empilhado; anos no eixo X; sem rolagem.
- Nenhum cálculo alterado.

## 3.5.19 · 11/12/2026 — PM diário após total

- `preencherHistoricoDiario_` exclui somente `Aave parcial`.
- Liquidação total volta a entrar no cálculo, igual `calculatePosition_`.
- PM diário = PM da tela após total com parcial prévia.
- Nenhum outro cálculo alterado.

## 3.5.18 · 11/12/2026 — BTC novo/custo novo

- Total e Parcial somam `btcNovo`/`custoNovo` das parciais.
- Lote novo 1 BTC/US$ 50.000 com parcial de 0,1 grava 1 BTC/US$ 50.000.
- Nenhum outro cálculo alterado.

## 3.5.17 · 11/12/2026 — Histórico de 701–1000px

- Breakpoint do cartão do Histórico Aave passou de 700px para 1000px.
- Faixa 701–983px sem corte/rolagem lateral; ROI legível.
- PC 1408px continua tabela; 390px continua cartão.
- Nenhum cálculo alterado.

## 3.5.16 · 11/12/2026 — Ciclos idênticos no mesmo dia

- Empréstimo ganhou `uid` estável persistido.
- `cycleKey` inclui o `uid`, não `updatedAt`/accrual.
- Dois ciclos idênticos no mesmo dia geram 2 linhas.
- Retry do mesmo empréstimo continua idempotente.

## 3.5.15 · 11/12/2026 — Padronização das abas

- Aave Dívida, Aave Histórico, Execuções e IRPF no padrão Aportes.
- Cabeçalhos completos: Aportes J e Aave Histórico V/W/X/Z.
- Linhas novas já formatadas.
- IRPF reaplica o padrão no rebuild.
- Menu "Padronizar abas" lista todas as abas.
- Execuções mantém teto de 5.000 linhas; Aave Dívida não é podada.
- Halving "ok" gravado no máximo 1x/hora.

## 3.5.14 · 11/12/2026 — Layout do Histórico Aave

- PC: modal até 1400px/96vw e tabela compacta; ROI visível sem rolagem lateral.
- Celular: ciclo vira cartão com as 16 colunas; Fiscal Aave idem; sem rolagem lateral.
- Nenhum cálculo/dado alterado.

## 3.5.13 · 11/12/2026 — Grid Ajuste BTC

- Linha de Ajuste BTC com as 9 colunas da tabela, alinhada às demais.
- Colunas vazias viram travessão; quantidade e ações nas posições corretas.
- Card mobile do ajuste com investidor e ações.

## 3.5.12 · 11/12/2026 — Migração de histórico antigo

- Datas normalizadas com `toIsoDate_`.
- Parciais anteriores do ciclo filtradas pelos IDs, não pela data.
- Colateral/dívida derivados do Total do ciclo e das parciais deste ciclo.
- Sem base segura: aborta e reporta; nunca inventa.
- Teste com restantes reais e com linha antiga.

## 3.5.11 · 11/12/2026 — Retry total estável

- `cycleKey` sem `updatedAt`/accrual; usa investidor + abertura + principal.
- Accrual não roda com liquidação pendente.
- Retry após accrual não duplica linha Total.
- Teste: 1 linha antes, 1 depois.

## 3.5.10 · 11/12/2026 — PM diário sem Aave parcial

- `preencherHistoricoDiario_` ignora Aave parcial e liquidação total, inclusive em `porAporte`.
- PM do histórico diário alinhado ao PM da tela.
- Teste local: tela 50.000 / histórico 50.000.

## 3.5.9 · 11/12/2026 — Ciclos no mesmo dia

- Parciais anteriores filtradas pelos IDs do empréstimo, não por data/investidor.
- Total e Parcial sem contaminar ciclos abertos no mesmo dia.
- Teste: principal US$ 100, pago US$ 101, aporte US$ 1.682,91.

## 3.5.8 · 11/12/2026 — Total do histórico

- Total do ciclo por investidor: principal/juros/pago/vendido = total do ciclo × share.
- Corrige a soma dupla com as parciais anteriores.
- Teste: principal US$ 100 / pago US$ 101.

## 3.5.7 · 11/12/2026 — Migração segura

- Correção de histórico usa colateral/dívida do total do ciclo ou do empréstimo.
- Aborta linha sem base segura e valida sanidade.
- Preview só com as 5 colunas zeradas.

## 3.5.6 · 11/12/2026 — Críticos finais

- Correção de histórico com colateral/dívida restantes reais e asserts de sanidade.
- Custo por investidor no Total e nas parciais (sem share).
- Mensal cliente e servidor alinhados; retry antigo usa preço da data.
- Migração com critério AND e preview em modal.

## 3.5.5 · 11/12/2026 — Vazamentos da parcial

- Caixa mensal/semanal, mensal do servidor, gráfico, DCA e isenção ignoram Aave parcial.
- Correção de histórico com lucro BTC em unidade correta.
- Custo vendido real por investidor no histórico/fiscal.
- IRPF comum e retry total ajustados.
- Migração com preview em modal e correção do histórico.

## 3.5.4 · 11/12/2026 — Opção A completa

- Cliente ignora `Aave parcial` em posição, PM, realizado, meta, mensal, XIRR, isenção, DCA e plano de venda.
- Migração corrige histórico zerado e preview alinhado à tela.
- Histórico parcial cumulativo; fiscal Aave com filtro de ciclo.
- Retry parcial acima da dívida restante, retry total no dia seguinte e bloqueio server da parcial.
- Testes locais ampliados.

## 3.5.3 · 11/12/2026 — Opção A

- Migração assistida de parciais antigas (preview + confirmação).
- Relatório Fiscal Aave separado no Histórico.
- Testes do retry total, cancelamento e histórico parcial.
- Parcial permanece fora do PM/realizado comum.

## 3.5.2 · 11/12/2026 — Parcial fora do PM comum

- Parcial marcada como `Aave parcial`.
- Não entra em posição, PM, realizado, caixa, DCA, isenção comum ou grade de compra/venda.
- Resultado no histórico Aave (pago/vendido).
- Total posterior compra apenas os lotes restantes; restauração considera as compras da parcial.
- Testes locais.

## 3.5.1 · 11/12/2026 — Bateria 3.5.0

- Retry total corrigido (hash 7 campos); cancelamento com `deleted` retomável.
- Pendente bloqueia adjustCoin/adjustCash; parcial com custo original.
- Semanal separa equity da valorização; DCA sem efeito colateral; hidden all limpa mapas.
- Supply/restauração, Caixa e testes locais.

## 3.5.0 · 11/12/2026 — Bateria 3.4.9

- Parcial não reduz par supply; sem duplicação; cancelamento/retry com hash e rebuild.
- Pendente bloqueia ledger; erros de rebuild não são engolidos.
- Supply PM da data; restauração intercalada e fiscal; Caixa editável.
- Histórico com próprio total, pago/vendido e refresh; email/Telegram/semanal alinhados.
- Testes locais completos.

## 3.4.9 · 11/12/2026 — Atomicidade e bordas

- Pendente antes de mutar; retry por requestId; cancelar restaura par supply e rebuilda.
- Pendente parcial bloqueia total/editar/remover; hash impede bloco errado.
- Histórico filtrado por investidor; cycleId com chave única.
- Supply PM da data; fiscal oculto bloqueado; email mês antigo; DCA de venda sem supply.
- Testes locais: parciais, cancelamento, restauração, supply, DCA, email, IRPF.

## 3.4.8 · 11/12/2026 — Bateria Aave fechada

- Pendente parcial cancelável e retry sem duplicar.
- Histórico por investidor; sem NaN; total pós-parcial sem duplicar.
- Parcial reduz lotes e par supply; restauração preserva liquidado.
- DCA, caixa, fiscal, grid, e-mail e Telegram alinhados.
- Testes locais: histórico, parcial, cancelamento, supply, DCA, restauração, IRPF e e-mail.

## 3.4.7 · 11/12/2026 — Fechamento da bateria Aave

- Pendente parcial com cancelamento e histórico não engolido.
- Histórico por investidor; cycleId por investidor.
- Parcial reduz par supply; restauração sem duplicar.
- Fiscal/IRPF, DCA, caixa, grid, email e Telegram com equity.

## 3.4.6 · 10/12/2026 — Parcial/filtro

- Histórico parcial calcula equity/lucro/ROI.
- Liquidação bloqueada com filtro investidor.
- Empréstimo com parcial não é editável/removível; data só hoje.

## 3.4.5 · 10/12/2026 — Supply/DCA/caixa

- **Supply**: valida saldo na data e preserva PM original.
- **DCA servidor**: ignora liquidação.
- **Caixa**: validação cronológica.
- **Histórico**: sem NaN, colateral original e parciais.
- **Email/Telegram**: meta com equity.

## 3.4.4 · 10/12/2026 — Cálculos finais

- **Histórico**: corrige NaN; original + parciais.
- **Parcial**: reduz lotes; preview com colateral restante.
- **DCA servidor**: ignora liquidação.
- **Caixa**: validação cronológica.
- **Custo**: compra da parcela por investidor.

## 3.4.3 · 10/12/2026 — Histórico/colateral/PM

- **Histórico total**: corrige NaN; equity/lucro/ROI consideram colateral e dívida restantes e parciais.
- **Parcial**: reduz lotes/colateral vendidos; total posterior não duplica.
- **Compra da parcela**: custo por investidor; preview HF/LTV com colateral restante.
- **Supply**: ordem de `source` corrigida; PM zero recusado.
- **Rateio**: BTC; ações do Aave visíveis no filtro investidor com empréstimo.
- **Filtros**: liquidação fora de compra/venda.

## 3.4.2 · 10/12/2026 — Correções da bateria 3.4.1

- **Parcial**: retry idempotente, histórico obrigatório, compra da parcela vendida, limite de colateral e data.
- **Pendente**: bloqueia editar/remover empréstimo e iniciar parcial.
- **Servidor**: registro no ledger obrigatório; edição/exclusão de linhas Aave bloqueada.
- **Histórico**: equity/lucro consideram parciais; rateio por BTC; botão Histórico no filtro investidor.
- **Fiscal**: remoção de par supply ajusta marcações; PM supply validado.
- **Filtros**: compra/venda não incluem liquidação; Telegram não soma venda Aave na isenção.
- **Email**: meta inclui equity Aave.

## 3.4.1 · 10/12/2026 — Novo visual da liquidação

- **Layout**: dois painéis alinhados no PC; coluna única no celular.
- **100%**: sem dívida restante/health/LTV; resumo de compras, venda e saldo final.
- **Registro**: obrigatório; opção “Registrar no ledger” removida.
- **IRPF**: switch no lugar do checkbox.
- **Atalhos**: 25/50/75/100 com estado ativo; tipografia e espaçamentos padronizados.

## 3.4.0 · 10/12/2026 — Liquidação parcial Aave

- **Modal**: valor parcial, atalhos 25/50/75/100%, dívida restante, HF/LTV e BTC vendido.
- **Registro**: venda proporcional; colateral e empréstimo permanecem; principal/juros recalculados.
- **Histórico**: linha Parcial sem fechar ciclo; Total agrega principal/juros/valor pago.
- **Meta**: equity recalculado com a dívida restante; sem duplicar a venda registrada.
- **100%**: continua usando a liquidação total existente.

## 3.3.3 · 10/12/2026 — Meta mais limpa

- **Composição**: removido “colateral … − dívida …” e a linha “Total na meta”.
- **Preço**: removido “Bitcoin agora” do card da meta.
- **Halving**: mantido “Halving em ~dias”.
- **Total**: continua no arco da meta.

## 3.3.2 · 10/12/2026 — Histórico mais direto

- **Ciclos**: seletor mostra apenas ciclos Bitcoin com empréstimo Aave; sem histórico, sem seletor.
- **Abertura**: modal abre na hora e a lista carrega em segundo plano; sem clique repetido.
- **Card**: removida a barra azul “Equity na meta” do card Aave.

## 3.3.1 · 10/12/2026 — Histórico acessível e retry

- **Botão Histórico**: sempre visível no card Aave, inclusive no estado vazio e no celular.
- **Fallback**: ao abrir, busca `getAaveHistory` se a lista ainda não estiver na tela.
- **Retry**: liquidação pendente também grava o ciclo antes de apagar o empréstimo.
- **Sem duplicar**: chave determinística mantida.

## 3.3.0 · 10/12/2026 — Equity Aave na meta

- **Meta**: saldo das movimentações + equity Aave (colateral − dívida ÷ preço).
- **Composição**: movimentações, equity Aave, total; Aave identificado em azul.
- **Negativo**: equity negativo fica vermelho, entra como zero e mostra alerta.
- **Liquidação**: equity dinâmico sai quando o empréstimo é encerrado; o saldo real entra nas movimentações, sem duplicar.
- **Atualização**: BTC, dívida e juros recalculam o equity a cada refresh.

## 3.2.1 · 10/12/2026 — Liquidação e histórico

- **IRPF**: cabeçalho volta a 9 colunas; corrige “colunas 11 vs 9” e permite a liquidação concluir.
- **Histórico**: gravado antes de apagar o empréstimo, com chave idempotente; falha não perde o ciclo.
- **Modal**: 1100px no desktop, cartões no celular e filtro por ciclo Bitcoin.
- **Email**: compras/vendas da liquidação não inflam aportes/resgates; dívida no fechamento.

## 3.2.0 · 10/12/2026 — Bateria de correções + histórico Aave

- **C1/C2**: validação inclui ajuste BTC/saída supply; toda edição exige caixa >= 0.
- **C3/C4**: origem comum com whitelist; ajuste de caixa não aceita saldo negativo.
- **C5/C6**: caixa do email ignora liquidação; limite fiscal por investidor; DCA ignora liquidação.
- **C7/C8/C9**: milhar brasileiro; datas Aave/liquidação válidas; lote inválido/duplicado não some.
- **C10/C12/C13**: taxa manual preservada; createdAt preservado/gravado; alerta usa oráculo.
- **Histórico Aave**: nova aba “Aave Histórico”, modal com ciclos, colateral por origem, principal, juros, PM, equity, lucro BTC/US$ e ROI.
- **Card**: “saldo próprio (origem)” x “saldo novo (origem)” no BTC.

## 3.1.21 · 10/12/2026 — Espaçamento dos rodapés do Aave

- **LTV**: limite/uso do poder mais próximos.
- **Dívida**: USDT/juros mais próximos.
- **Liquidação**: BTC pode cair com o mesmo espaçamento.
- **P&L/BTC**: mesma linha e mesmo ritmo vertical.

## 3.1.20 · 10/12/2026 — Gauge com valor dentro e LTV

- **Health**: valor atual dentro do arco, no estilo da meta.
- **LTV**: gauge semicircular próprio, valor dentro e labels 0%/85%.
- **Cores**: health verde/âmbar/vermelho; LTV âmbar.
- **Sem duplicar**: removido o valor grande acima dos gauges.

## 3.1.19 · 10/12/2026 — Health gauge e alinhamento

- **Health factor**: barra horizontal substituída por velocímetro; 1 vermelho, 3 verde.
- **Dados inferiores**: linha única no topo do rodapé e valores alinhados entre os cards.
- **Saldo existente**: “Tirar das movimentações” renomeado na interface.
- **Fontes**: valores dos cinco cards superiores maiores.

## 3.1.18 · 10/12/2026 — Filtro de operações

- **Ajuste de caixa/BTC**: não inclui mais Saída para supply/Empréstimo Aave.
- **Saída para supply**: apenas a saída.
- **Empréstimo Aave**: entrada do par + lotes Aave de saldo novo.
- **Liquidação Aave**: compras e vendas da liquidação.
- **Mobile/PC**: mesmo filtro e opções, com intervalo de datas aplicado também aos lotes Aave.

## 3.1.17 · 10/12/2026 — Ordem por cadastro e acabamento

- **Ordem**: cada lote ganha `createdAt`; modal e grid ordenam por cadastro, mais recente primeiro.
- **Novo aporte**: entra no topo do modal.
- **Cards**: cinco cards alinhados; taxa sem linha pontilhada.
- **Cores**: valores do grid em branco; textos/valores do card em branco; números tabulares.
- **Mobile**: cards em 2 colunas, lotes com lápis/excluir.

## 3.1.16 · 10/12/2026 — Ajustes do card, grid e modal Aave

- **Card**: “saldo alocado”, “empréstimo”, “vale hoje”; P&L grande; removidos net worth, custo total/mercado e nota da dívida.
- **BTC card**: removidos “do saldo novo/saída para supply” e “valor de mercado do colateral”.
- **Grid**: par com valor, preço, dólar, quantidade e % apenas; sem linha colorida; ações normais.
- **Modal**: 5 cards na mesma linha (BTC, mercado, principal, dívida, taxa), adicionar aporte no topo, sem texto de ajuda.
- **Lotes**: salvos travados; lápis ao lado do X libera edição; mais recentes primeiro.
- **Mobile**: cards em 2 colunas, lotes reorganizados, botões de editar/excluir.

## 3.1.15 · 10/12/2026 — Custo total x valor de mercado

- **Conta visível**: custo total dos lotes − valor de mercado = variação.
- **Custo do colateral próprio**: é custo, não valor atual.
- **Parte financiada**: é dívida/principal, não uma parcela do valor de mercado.
- **Valor líquido**: colateral de mercado − dívida; equivale ao net worth da Aave.

## 3.1.14 · 10/12/2026 — Preço da Aave no card

- **Oráculo Aave**: o card usa o preço do WBTC do oráculo Aave V3, o mesmo do app da Aave.
- **Valor de mercado**: colateral, P&L, net worth e liquidação batem com a Aave.
- **Dashboard**: as demais áreas continuam com a cotação de mercado.
- **Rótulos**: “colateral próprio” e “parte financiada” no lugar de “supply (seu)” e “emprestado”; “uso do poder” ao lado do LTV.

## 3.1.13 · 10/12/2026 — Custo pelo PM x valor de mercado

- **Custo US$**: o valor do lote supply continua pelo PM e é o custo fiscal/contábil.
- **Valor de mercado**: a coluna de variação mostra o valor atual; o card mostra “valor de mercado do colateral”.
- **Aave**: LTV, health e limite de empréstimo usam a cotação atual; o custo do supply não muda.
- **Supply de carteira**: transferência não é venda; não cria ganho/perda nem altera o PM.

## 3.1.12 · 10/12/2026 — Grid do supply e valor de mercado

- **Grid do par**: Saída para supply e Empréstimo Aave mostram valor pago, preço/BTC, dólar, quantidade e variação.
- **Ações**: botões normais de editar/excluir pelo empréstimo; sem “par Aave”.
- **Valor de mercado**: o modal troca “Custo total dos lotes” por “Valor de mercado dos lotes”, usando o preço atual.
- **Carteira**: removidos o campo e a busca on-chain; a dívida continua manual.
- **Layout**: a nota da dívida quebra dentro do card e não invade Liquidação.

## 3.1.11 · 10/12/2026 — P&L x valor líquido

- **P&L**: o card agora chama “Resultado se quitar hoje (P&L)”.
- **Valor líquido**: nova linha “colateral − dívida”, equivalente ao Net worth da Aave.
- **Confusão**: o P&L negativo não é o patrimônio líquido.

## 3.1.10 · 10/12/2026 — Dívida Aave sem digitação errada

- **Campos de texto**: Principal e Dívida aceitam formato brasileiro (`2.308,65`), sem virar `2,31`.
- **Buscar dívida na Aave**: consulta `getUserAccountData` na Aave V3 Ethereum e preenche a dívida atual e o principal.
- **Carteira**: campo `0x...` salvo no empréstimo; consulta pública, sem chave.
- **Retorno**: colateral, dívida, disponível, LTV, limiar e health factor da Aave.

## 3.1.9 · 10/12/2026 — Custo do Aave x valor de mercado

- **Rótulos**: “Custo total dos lotes” no modal e “custo do supply” no card.
- **Dívida**: “Principal emprestado” e “Dívida atual na Aave”.
- **Aviso**: o custo dos lotes não é o valor de mercado da Aave.
- **Dados**: a diferença de dívida continua sendo informada manualmente; novos empréstimos não são somados sozinhos.

## 3.1.8 · 10/12/2026 — Empréstimo Aave na movimentação

- **Tag**: a entrada do par passa de `Colateral Aave` para `Empréstimo Aave`; linhas antigas são reconhecidas e exibidas com o novo nome.
- **Saldo novo**: o lote aparece no histórico como `Empréstimo Aave`, sem entrar no saldo/PM até a liquidação.
- **Dívida**: aviso visível no card e no modal de que a dívida real é a informada pelo usuário; novo empréstimo não é somado automaticamente.
- **Aave**: total de BTC e diferença de dívida continuam sendo dados de conferência manual.

## 3.1.7 · 10/12/2026 — Editar empréstimo existente

- **Supply editável**: data, BTC, valor e investidor de lotes salvos podem ser alterados; a cotação continua travada.
- **Par recriado**: ao mudar um lote de supply, o par antigo é removido e o novo criado com os participantes/quantidades atuais.
- **Erro de preço**: a cotação gravada é preservada no envio; não é mais recalculada como US$/BTC.
- **Salvar sem mudar**: lote existente é mantido, sem recriar par nem acusar alteração falsa.
- **Conversão**: supply → saldo novo funciona sem “salvar primeiro”.

## 3.1.6 · 10/12/2026 — Correções do formulário e do grid Aave

- **Cálculo**: rastreia os dois campos editados; cotação + US$ não recalcula o BTC a cada dígito. Resolvido o fator 100.
- **Grid**: `saveAave` recarrega os dados; o par de supply aparece sem esperar liquidação.
- **Saldo**: pré-checagem no cliente mostra disponível/pedido antes do servidor.
- **Origem**: `row.dataset.source` e fallback no formulário preservam a escolha na conversão.

## 3.1.5 · 10/12/2026 — Cálculo automático e PM do colateral

- **Três campos**: BTC + cotação → US$; BTC + US$ → cotação; cotação + US$ → BTC.
- **Supply**: cotação travada no preço médio atual do investidor; US$ = BTC × PM.
- **Saldo novo**: cotação livre, com o cálculo automático.
- **Servidor**: força o PM para lotes supply novos/convertidos, mesmo que o cliente envie outra cotação.
- **Investidor**: trocar o investidor de um supply recalcula o PM e o US$.
- **Conversão**: supply → saldo novo libera a cotação para edição.

## 3.1.4 · 10/12/2026 — Correção do save do colateral

- **ReferenceError `ss`**: `saveAaveLoan_` voltou a obter a planilha antes de criar o par de supply.
- **Saldo insuficiente**: a validação roda antes de qualquer gravação e retorna disponível/pedido.
- **Câmbio**: o par usa o último câmbio conhecido, sem busca de mercado durante o save.
- **Teste**: 0,02 BTC cria o par; 0,05 BTC acima do saldo é bloqueado; conversões dos dois sentidos testadas.

## 3.1.3 · 10/12/2026 — Editar origem do colateral

- **Origem editável**: lotes salvos podem alternar `Saldo novo` ↔ `Tirar das movimentações`.
- **Saldo novo → movimentações**: cria o par, valida o saldo e bloqueia se insuficiente.
- **Movimentações → saldo novo**: desfaz o par, devolve o BTC e libera os campos do lote.
- **Quantidade**: para mudar a quantidade de um lote de supply, troque para saldo novo, salve, edite e volte.
- **Campos**: ao trocar para saldo novo, data/BTC/valor/preço/investidor ficam editáveis antes de salvar.

## 3.1.2 · 10/12/2026 — Restaurar supply órfão

- **Card vazio do Aave**: botão “Restaurar colateral de supply” quando existe par sem empréstimo.
- **Segurança**: pares de uma liquidação registrada são preservados, pois há compra AAVE_SETTLEMENT correspondente.
- **Efeito**: remove as duas linhas do par, devolve o BTC e reconstrói os históricos.

## 3.1.1 · 10/12/2026 — Correções do colateral Aave

- **Origem/Investidor**: lote novo volta a permitir selecionar “Tirar das movimentações” e o investidor; a trava é só para lotes já salvos.
- **Liquidar sem registrar**: desfaz o par Saída para supply/Colateral Aave, devolve o BTC às movimentações e reconstrói os históricos.
- **Mensagem**: confirma quando o colateral foi devolvido.

## 3.1.0 · 10/12/2026 — Colateral Aave com origem nas movimentações

- **Cadastro**: cada lote do Aave escolhe `Saldo novo` ou `Tirar das movimentações`.
- **Par**: criação atômica de `Saída para supply` (BTC negativo, sem venda) + `Colateral Aave` (entrada de status), ligados por ID no texto da origem.
- **Sem duplicar**: a saída reduz o saldo; a entrada não soma patrimônio/PM; fiscal, vendas, isenção e DCA ignoram as duas.
- **Validação**: quantidade disponível por investidor; bloqueio com saldo insuficiente.
- **Remoção**: excluir o lote ou o empréstimo sem liquidar desfaz o par e devolve o BTC.
- **Liquidação**: fluxo atual de compra; o par não é venda e não duplica.
- **Edição**: as duas pontas são bloqueadas no ledger; lote de supply é somente leitura no Aave.
- **Visual**: badge SUPPLY/Colateral Aave, card com saldo novo × saída para supply.
- **Correção**: ajuste de BTC no cliente agora preserva custo/PM (também para Ajuste BTC existente).

## 3.0.6 · 10/12/2026 — Teste de automação sem alarme falso

- **Testar automação** não fabrica mais uma amostra vermelha quando nenhum job está com problema.
- Sem job vermelho, o botão retorna “Nenhum job com problema no momento; teste de falha não enviado.” e não manda Telegram/e-mail.
- O alerta “Snapshot diário atrasado” com `🧪 TESTE` era o teste forçado, não o monitor real.

## 3.0.5 · 10/12/2026 — Mensal parcial por canal

- **Retry do mensal**: guarda `MONTHLY_REPORT_SENT_CHANNELS` e reenvia só ao canal pendente.
- **Sem duplicação**: o canal que já entregou não recebe o relatório de novo enquanto o outro falha.
- **Pendência**: parcial mantém o job vermelho e o retry diário; ao completar, limpa pendência e marca o mês.
- **Badge**: `parcial` no painel e no histórico.

## 3.0.4 · 10/12/2026 — Monitor: primeira execução e canais

- **Heartbeat**: o monitor registra o início antes de montar o status; não alarma sobre a própria rodada.
- **Primeira execução**: monitor usa `warn` como carência; jobs antigos sem histórico usam o log original.
- **Erro intermitente**: taxa de erros nos últimos 5 registros escala para vermelho.
- **Halving**: registra execuções em Execuções e preserva `HALVING_DEGRADED_SINCE` antigo.
- **Mensal**: só-Telegram não perde pendência; canais desligados pausam sem apagar; parcial mantém retry.
- **Canais**: envio separado por canal, sem duplicar o que já entregou; `parcial` no painel.
- **Resumo**: “demais” exclui jobs reportados e informa os já avisados em 24h.
- **Monitor desligado**: amarelo enquanto executa, vermelho se parar além do red.
- **Dedupe**: limpeza usa o maior timestamp entre canais/attempt.

## 3.0.3 · 10/12/2026 — Monitor: primeira execução, persistência e resumo

- **Primeira execução**: cada job ganha `AUTOMATION_JOB_FIRST_SEEN_*`; job novo fica “aguardando”, não “nunca executou”.
- **Erro persistente**: `falhasSeguidas` escala para vermelho; halving degradado escala após 6h.
- **Job**: expõe `expected`, `warn` e `red`; o texto de atraso usa o excesso real.
- **Mensal**: pendência é descartada ao desligar o relatório/canais; sem vermelho eterno.
- **Canais**: deduplicação por canal, retry do canal falho e backoff de 6h em falha total.
- **Resumo**: “demais” exclui os jobs reportados; “em atenção” no lugar de “atrasados”.
- **Teste**: aviso forçado marcado `[TESTE]`; job sem gatilho não entra no alarme.
- **Frequência**: monitor de hora em hora; leitura de 5.000 execuções; `hours` no próximo horário.

## 3.0.2 · 10/12/2026 — Monitor de automações

- **Semáforo**: usa `warn` para amarelo; verde até a margem, vermelho só após `red`.
- **Erro recente**: fica amarelo por uma janela; falha persistente vira vermelha.
- **Halving**: fonte externa indisponível registra `degradado`, sem alarme falso.
- **Mensal**: falha fica em `MONTHLY_REPORT_PENDING`, é retentada diariamente e mantém o job vermelho.
- **Monitor**: entra na própria lista de jobs e registra a própria execução.
- **Alarme**: deduplicação por 24h por job; texto de atraso usa o excesso além do prazo vermelho.

## 3.0.1 · 09/12/2026 — Correções de envio das notificações

- **E-mails curtos**: `montarEmailCurto_` volta a devolver `{assunto, html}` e o envio/registro de entrega passa a refletir o resultado real.
- **Testar**: cada tipo dispara o conteúdo real do aviso, não uma mensagem genérica.
- **Resumo semanal**: linha do DCA presente quando há plano; confirmação mostra a caixa em semanas mesmo com ~0.
- **Mensal**: falha em um canal não interrompe o outro; erros ficam registrados por canal.

## 3.0.0 · 09/12/2026 — Notificações aprovadas

- **Relatório mensal (e-mail e Telegram)**: KPIs 2×2, decomposição que fecha, movimentações com badge, DCA, isenção, caixa, carteira × Bitcoin, Aave e meta; só dados do mês fechado.
- **DCA semanal**: R$ como valor principal, semana do ciclo, barra, caixa após o aporte em semanas, BTC vs PM.
- **Resumo semanal**: patrimônio posição + caixa, Dietz de 7 dias, valorização, BTC × você, vendas e frase de leitura.
- **Confirmação**: PM antes → depois, posição, patrimônio, caixa em semanas, meta com barra e isenção na venda.
- **Aave**: piora em p.p. e ação calculada para voltar a HF 1,50.
- **Automação**: impacto por job, tempo de atraso, demais ok e botão `?view=automacoes`.
- **Visual**: e-mails escuros de 640px, sem imagens, cards empilháveis; Telegram com botão inline e barras ▰▱.

## 2.88.1 · 09/12/2026 — Fechamento do reteste 2.88.0

- **Ocultas por investidor**: contador e “restaurar” usam `IRPF_HIDDEN_MAP` na visão filtrada.
- **Extra fiscal**: `irpfItems` preserva `investor`; editar em “Todos” não troca o dono.
- **Retry Especial**: marcador guarda `specialBefore` e detecta débito já feito, sem debitar duas vezes.
- **Backup**: `Cotacao.js` tem menos de 20 chaves; o mínimo de chaves do código foi ajustado e o backup deixa de acusar “código incompleto”.

## 2.88.0 · 09/12/2026 — Fechamento do reteste 2.87.0

- **Limite/fiscal por investidor**: a base pré-salvar usa o investidor da venda; edição desconta a venda antiga só no mesmo mês/investidor. Aviso da liquidação Aave é rateado por investidor.
- **PM/ocultas/meta por investidor**: mapas `IRPF_PM_MAP`/`IRPF_HIDDEN_MAP`/`GOALS_BTC_JSON`; extras fiscais ganham campo Investidor.
- **Sanidade**: avisos acumulados, limiares relativos ao spot e valor, data real (não aceita 31/02) e retry na linha pendente.
- **Retry**: caixa normal/especial, hash, notificação e mensagem de criação.
- **Backup/restore**: sem XLSX, lock, temporários ordenados, restauração com fileId exato, validação de conteúdo e segurança pré-restore.
- **Aave**: linhas exatas, marcador validado, lock 30s, `btcBought` rateado, colateral somente leitura e salvamento não apaga pendente antes de validar.
- **DCA**: card de venda com FX/preço/data do encerramento, fallback avisado e “valor de hoje”.
- **E-mails/automações**: semana e tabela em US$; status `ignorado` mantido.
- **Mobile**: topbar 360px com ícones 34×36 e subtítulo fiscal sem overflow.

## 2.87.0 · 09/12/2026 — Fiscal/meta por investidor e consolidado

- **Fiscal e meta por investidor**: a visão filtrada usa as compras fiscais, o limite de R$ 35.000 e a meta daquele investidor. A meta ganhou mapa por investidor (`GOALS_BTC_JSON`) e a meta global continua em “Todos”.
- **Sanidade antes de salvar**: data futura, cotação absurda e volume incomum são avisados antes da gravação. O aviso de limite e a sanidade podem aparecer no mesmo diálogo.
- **Edição de venda**: o cálculo do limite desconta a venda antiga, sem contar duas vezes.
- **Retry de criação**: grava na linha pendente, não em linha nova. Hash divergente bloqueia.
- **Backup**: sem XLSX conclui; temporários visíveis; lista/restauração por dia cobrem temporários; aviso de lixeira aparece; conteúdo de código/XLSX mais exigente.
- **Restore**: allowlist inclui `IRPF_ITEMS`, `NOTIFY_CHANNELS` e metas por investidor; mínimo de chaves e conteúdo numérico/data/JSON validados.
- **Aave**: retry confere compras e vendas do bloco; marcador malformado/vazio bloqueia; divergência mostra valores esperados; salvar sobre empréstimo limpa pendente; `btcBought` rateado; colateral somente leitura na visão individual.
- **DCA**: FX do encerramento para BRL, data do valor e aviso quando não há cotação histórica; “valor de hoje” na janela aberta; “depois da janela” com data-limite.
- **E-mails**: tabela de movimentações usa US$, não R$.
- **Mobile**: botão de 44px, ícones de topbar 42px e subtítulo fiscal sem overflow; status “ignorado” não é mais rotulado “ok”.

## 2.86.3 · 09/12/2026 — Performance fiscal, backup e escopo

- **IRPF**: rebuild não chama mais `getExchangeRate_` pela rede; usa o último FX salvo, reduzindo o travamento ao ocultar/marcar.
- **Backup**: XLSX deixou de ser obrigatório para o sucesso; o restore usa `dados.json`. Quando o XLSX existe, continua validado.
- **Ajuste BTC em Todos**: ignora linhas de ajuste na contagem e não bloqueia quando o alvo é o atual.
- **Escopo explícito**: meta marcada “(meta global)” e fiscal “Visão consolidada (todos os investidores)” na visão filtrada.
- **Aave**: cache de status invalidado ao salvar/remover/liquidar.

## 2.86.2 · 09/12/2026 — Fechamento do reteste 2.86.1

- **Aave**: empréstimo/marcador só saem após rebuild/IRPF; retry confere linhas exatas, soma da dívida, data e IRPF; divergência bloqueia; marcador é limpo em remoção/salvamento novo.
- **Restore**: valida linhas de todas as abas e chaves/conteúdo de propriedades; rollback completo também na falha durante aplicação.
- **Backup**: temporários dentro do prefixo (visíveis), duplicados tratados, aviso de lixeira e XLSX corrompido tenta o fallback do Drive.
- **Retry de movimentação**: hash divergente bloqueia (não duplica) e retry completa caixa/IRPF/rebuild.
- **DCA encerrado**: card usa preço do encerramento e mostra a data; série com fallback de preço; ajuste BTC no alvo.
- **Mobile**: bolhas com `clip:false`, botão do ledger ≥40px e subtítulo fiscal sem overflow.

## 2.86.1 · 09/12/2026 — Fechamento do reteste 2.85.0

- **Ajuste BTC em Todos**: com mais de um investidor, bloqueia e pede a seleção do investidor.
- **Ocultar fiscal**: `setIrpfHidden`, limpar e PM declarado ganharam trava de script.
- **Backup XLSX**: fallback de conversão pelo Drive quando o export por URL falha.
- **Modais longos no celular**: ações fixas também no Aave/fiscal, não só em Movimentação.

## 2.86.0 · 09/12/2026 — Correções do reteste 2.85.0

- **Ajuste BTC**: em “Todos”, com mais de um investidor, bloqueia e pede para escolher o investidor.
- **Aave**: salvar/remover com trava; a coleta consulta a taxa fora do lock; retry da liquidação tem marcador próprio e conclui IRPF/rebuild.
- **Restore**: rejeita propriedades não textuais e abas opcionais malformadas; rollback remove abas criadas pelo restore.
- **Backup**: troca segura do zip do dia; validação de assinatura real de código/XLSX.
- **Retry**: marca pendente com hash e linha; fiscal com id pendente.
- **Monitor**: não alarma juros Aave sem dívida; card “Sem dívida”.
- **DCA anterior**: preço final histórico, série ordenada, ajuste BTC no alvo e compra “encerrada”.
- **Mobile**: bolhas com folga, Sobre sem overflow e FAB substituído pelo botão da Movimentações.

## 2.85.0 · 09/12/2026 — Correções da bateria 2.84.0

- **Ajuste de BTC** por investidor; o caixa global não entra no patrimônio individual e aparece como “Caixa global”.
- **Aave**: editar preserva os juros acumulados; a coleta acumula com 6 casas; a liquidação rateia a venda entre os investidores.
- **Segurança**: `getAutomationStatus` não aceita mais bypass interno; o construtor exige token do servidor.
- **Restore**: valida propriedades e abas antes de aplicar; rollback em falha de formato/rebuild/verificação.
- **Backup**: poda só depois de um backup válido; valida tamanho real de código e planilha.
- **Retry**: movimentação e fiscal com marca pendente, hash de payload e trava no fiscal.
- **Monitor**: não alarma sem dívida Aave; inclui job com scheduler sem gatilho; respeita canal só-e-mail.
- **DCA histórico**: série com `btcPrice`, fim no encerramento do ciclo, alvo com BTC anterior e venda “encerrada”.
- **Mobile**: menu “Mais” com fiscal/análise, filtros de movimentação em linha, ações fixas no modal, bolhas menores/FAB discreto.

## 2.84.0 · 09/12/2026 — Ajustes mobile e limpeza do mensal

- Removidos os chips “melhor”, “pior” e “12 meses” do card de rentabilidade mensal.
- **Mobile**: página sem rolagem horizontal; topbar com ações que cabem na tela; botão do modo bandido oculto no celular.
- **Aave no celular**: indicadores em uma coluna, sem valores cortados.
- **Gráficos no celular**: menos marcações no eixo de datas, sem rótulos sobrepostos.
- Ajustes de espaçamento e leitura em Aave, DCA, performance e movimentações.

## 2.83.1 · 09/12/2026 — Dados por investidor no Aave e no DCA

- **Aave**: empréstimo, dívida, health/liquidação e pontos de colateral respeitam o investidor selecionado.
- Se o investidor não tem lotes na Aave, o card e os pontos no gráfico BTC × preço médio não aparecem.
- A dívida é rateada pelo valor dos lotes quando o empréstimo é compartilhado.
- **DCA**: ciclos, aportes, gráficos, “depois da janela” e alvo de venda filtrados pelo investidor.
- Visão de investidor específico na Aave é somente leitura; editar/liquidar fica em “Todos”.

## 2.83.0 · 09/12/2026 — Aviso de falha em automação e ajustes do Aave

- **Notificações**: novo tipo “Falha em automação”, com canais Telegram/e-mail e teste.
- **Monitor de automações**: roda a cada 6 h; avisa quando um job **com scheduler** falha ou não roda. Job sem gatilho é desativado e fica fora do aviso.
- Evita repetir o mesmo aviso no mesmo dia por job.
- **Aave**: removido o campo “Conferida em”; a dívida real não tem mais tracejado.
- **Aave**: coleta e conferência saíram do card e ficaram dentro do tooltip “?” da dívida estimada.

## 2.82.2 · 09/12/2026 — Ajustes de Aave e gráfico do DCA

- **Aave**: “coleta” e “conferida” em linhas separadas; o texto não invade mais o card de liquidação.
- **Aave**: removido o botão “Recalibrar dívida”; a dívida real continua editável em “Editar empréstimo”.
- **DCA**: gráfico dos ciclos passados corrigido — a série usa a data real dos aportes e cobre o ciclo inteiro.
- Cache do gráfico e leitura da série histórica ajustados.

## 2.82.1 · 09/12/2026 — Ajustes de DCA, automações e Sobre

- **DCA**: quando o ciclo tem compra e venda, as duas aparecem juntas; a venda entra abaixo da compra ao abrir a janela de venda. Sem toggle.
- **Gráfico de ciclos passados** usa a série completa do ciclo, não o período do dashboard.
- **Automações**: status sem tags coloridas (texto + ponto), colunas alinhadas e botão **Reinstalar gatilhos** sempre visível.
- **Sobre**: somente as últimas 10 releases; link para o histórico completo no GitHub.
- **Movimentação**: operação exibida apenas como **Compra** ou **Venda**.
- Seletor de ciclo do DCA mais discreto, sem o texto duplicado “Ciclo XXXX · compra”.
- Ciclos passados seguem somente leitura e mostram as fases conforme o que foi executado.

## 2.82.0 · 09/12/2026 — DCA por ciclo do halving

- **Seletor de ciclo** no card Meu DCA, discreto no canto superior, com os ciclos identificados pelo ano do halving.
- Padrão ao abrir: **ciclo atual**; ciclos anteriores ficam acessíveis para consulta.
- Cada ciclo mostra o mesmo layout: total aportado, preço médio, semanas, progresso, gráfico e dados do ciclo.
- **Compra/venda condicionais**: se o ciclo não tem venda, a parte de venda não aparece; se não tem compra, aparece só a venda. Quando as duas existem, um toggle discreto alterna.
- **Ciclos passados são somente leitura**: selecionar não grava nada.
- **Virada automática**: quando um novo ciclo de compra começa, o card assume o novo; o anterior continua no seletor.
- Ajustes no cálculo da posição no início da fase de venda e no resumo de ciclos encerrados.

## 2.81.3 · 09/12/2026 — Configurações mais limpas

- **Automações em lista**: cada gatilho/alerta vira uma linha compacta, sem cards.
- **Último status por gatilho/alerta**: nome, agenda, status, dia/hora e descrição; sem histórico de 20 linhas.
- **Token e Chat ID lado a lado**, sem a linha “Configurado ✓”.
- **Scrollbar com folga** do texto da direita nas Configurações.

## 2.81.2 · 09/12/2026 — Vendas do mês no resumo

- O card separado de vendas do mês saiu; o total agora fica na trilha do resumo, ao lado do Caixa.
- A métrica mostra total em BRL, falta/limite e barra; fica **oculta** em mês sem venda.
- Ao passar de R$ 35.000, o aviso e o imposto estimado aparecem no **topo do resumo**, antes do patrimônio.
- Corrigido o câmbio duplicado na exibição dos valores em reais.

## 2.81.1 · 09/12/2026 — Aviso de limite na liquidação Aave

- A liquidação Aave que ultrapassa R$ 35.000 no mês também mostra o aviso antes de gravar; o total inclui a venda da dívida.

## 2.81.0 · 09/12/2026 — Dívida Aave por coleta e limite mensal de vendas

- **Aave sem carteira**: o empréstimo ganha “Dívida real atual” + “Conferida em”; a dívida estimada é a calibrada mais os juros acumulados.
- **Coleta horária**: trigger consulta a taxa pública USDT/USDT da Aave (sem endereço), acumula juros pelo tempo real desde a última coleta e grava a aba **Aave Dívida** (data/hora, taxa, dívida, origem).
- **Atraso/falha**: a próxima coleta compensa o tempo decorrido; a tela avisa quando a estimativa está desatualizada (> 6h) ou a conferência manual tem > 30 dias.
- **Health factor e liquidação** usam a dívida estimada.
- **Limite mensal**: card com vendas do mês em BRL pelo câmbio de cada venda, isenção de R$ 35.000, IRPF/Aave no total, barra e aviso de estimativa.
- **Aviso antes de salvar** venda que ultrapassa o limite; estimativa de imposto de 15% apenas como referência.

## 2.80.0 · 09/12/2026 — Restore/backup e performance

- **Restore robusto**: valida `backup-meta`, abas obrigatórias, Aportes, XLSX de verdade e código; rollback reporta falha parcial; falha de formato/rebuild não retorna “ok” com estado misto; confere a contagem final de Aportes.
- **Backup com conteúdo**: o zip do dia só substitui o anterior depois de validar XLSX (workbook) e código obrigatórios; backup antigo sem meta é aceito se o resto for válido.
- **Tabela com teto**: 120 linhas + “Mostrar mais”, reduzindo o DOM em ledgers grandes.
- **Refresh em segundo plano**: salvar/excluir/caixa/meta fecham o modal e mostram o toast sem esperar o refresh completo; caixa e meta aplicam o valor local na hora.
- Rollback e restore continuam **best-effort** (Google Sheets não tem transação atômica); o zip de segurança permanece.

## 2.79.0 · 09/12/2026 — Retry, guarda de históricos e trigger automática

- **Idempotência real**: `normalizeLegacyPayload_` preserva `requestId`; retry após timeout devolve o mesmo resultado em vez de duplicar compra, venda ou edição. Fiscal também coberto.
- **Guarda compartilhada**: setup, snapshot diário, reconstrução pelo menu e backup+rebuild abortam se “Aportes” sumiu/está vazia, sem zerar Diário/Mensal.
- **Trigger do halving auto-instalado**: ao abrir dashboard/Automações ou rodar snapshot, se faltar o trigger de 15 min, ele é criado e o cache é aquecido; o card “Cotação do halving” passa a aparecer.
- **Sanidade de entrada**: data futura é rejeitada; cotação/volume fora do comum gera aviso claro na tela (não silencioso).
- **Meta**: o teste da 2.78.0 não reproduziu o medidor velho; mantido como regressão.

## 2.78.0 · 09/12/2026 — Críticos de dados, alertas e gatilhos

- **Gatilho do halving no painel**: “Cotação do halving” aparece em Automações (a cada 15 min), com último status vindo da propriedade `HALVING_WARM`; não infla a aba Execuções.
- **Chave-mestra não apaga tipos**: o painel lê os canais crus; o envio aplica a mestre. Salvar com cache de outra aba é recusado por `updatedAt`.
- **Cache local**: só resumo leve, sem histórico financeiro, expira em 1h; `light`/`id` sanitizados; alterações em andamento não são sobrescritas por refresh.
- **Setup**: aborta se existe histórico e “Aportes” sumiu/está vazia.
- **Backup**: gera e valida o zip novo antes de remover o anterior; lista de código corrigida; falha se faltar XLSX/código.
- **Retry**: compras e compras fiscais têm `requestId`; o servidor devolve o mesmo resultado em vez de duplicar.
- **Restore**: valida que o arquivo é backup da pasta, faz rollback das abas/propriedades em caso de falha, substitui propriedades do app e reconstrói sem pegar a trava de novo.
- **E-mails**: resgates do mensal com BRL; aporte/DCA sem caixa com US$ correto.

## 2.77.0 · 09/12/2026 — Janela do DCA ao vivo e selo de estimativa

- **Trigger de 15 min (`aquecerHalving`)** mantém o cache da estimativa ao vivo do halving fresco; a carga do dashboard continua usando cache/fallback, sem esperar rede.
- **Selo “estimada”** no card do DCA e **“· estimativa”** no rótulo do halving quando a data fixa é usada (cache frio ou falha das fontes). Com o cache aquecido, a janela usa a estimativa ao vivo.
- **“Reinstalar gatilhos”** cria o novo trigger e já aquece o cache na hora.
- **Cache de Automações corrigido**: a chave `AUTO_STATUS` foi declarada e a leitura protegida; a atualização forçada após “Executar agora” não reaproveita mais um prefetch em voo.

## 2.76.9 · 09/12/2026 — Configurações instantâneas e e-mail do dono

- **Configurações com cache no navegador**: o último resultado fica no `localStorage`; reabrir a engrenagem — inclusive depois de recarregar — não espera o servidor.
- **Prefetch**: a aba Notificações começa a carregar sozinha após a abertura; no hover da engrenagem, Notificações e Automações são pré-carregadas.
- **Automações com cache de 30s no servidor**, com atualização forçada depois de Executar agora/Reinstalar gatilhos.
- **E-mail somente para o dono**: o campo “Enviar para” saiu do painel e o servidor não aceita mais `emailTo`; `getNotificationSettings` não devolve o endereço. O envio continua bloqueado para qualquer destino que não seja o dono da conta.
- O painel mostra apenas “Enviado somente para o e-mail do dono da conta”.

## 2.76.8 · 09/12/2026 — Primeira remoção Aave e carga

- **Cadastrar o Aave não faz mais refresh completo**: o empréstimo é atualizado na tela com a resposta do save; a primeira remoção logo depois não fica na fila de um dashboard inteiro.
- **Halving em cache/fallback na carga**: o dashboard não espera a consulta externa de halving para abrir; a mesma estimativa alimenta o plano e a tela.
- **Cotações sem `fetchAll`**: BTC/USD e USD/BRL voltam a ser duas chamadas com timeout de 8s; uma resposta travada não prende a carga por 60s.
- A remoção Aave continua otimista: tela imediata e gravação em segundo plano.

## 2.76.7 · 09/12/2026 — Rebuild incremental e remoção Aave

- **Rebuild incremental**: salvar/editar/excluir recalcula o Histórico Diário só a partir da data afetada, não do início. Uma compra de hoje reescreve ~1 dia; uma retroativa, do dia dela em diante.
- **Remoção Aave otimista**: o aporte/empréstimo sai da tela imediatamente; a gravação segue em segundo plano e, se falhar, a tela é restaurada com aviso.
- **Série de caixa linear**: o gráfico de patrimônio usa um ponteiro único (O(D+N)), em vez de varrer todas as movimentações por dia.
- **Timeout de 8s** nas consultas externas (halving/on-chain), para a primeira remoção/refresh não ficar presa esperando rede.
- O modal de edição do Aave fecha ao remover um aporte, evitando resíduo visual.

## 2.76.6 · 09/12/2026 — Configurações, IRPF e cotações

- **Configurações com cache/prefetch**: a segunda abertura usa o último resultado e não espera o servidor; o prefetch começa no hover da engrenagem.
- **Troca de abas preserva o que você digitou**; a aba não é re-renderizada a cada clique.
- **Automações força atualização** depois de Executar agora/Reinstalar gatilhos.
- **IRPF sob demanda**: a aba só é reconstruída quando há dado fiscal ou a marcação mudou, em vez de a cada compra.
- **Cotações em paralelo**: BTC/USD e USD/BRL são buscados com `UrlFetchApp.fetchAll`, em uma chamada só.
- O cache de Configurações expira em 60s e é atualizado em segundo plano quando necessário.

## 2.76.5 · 09/12/2026 — Performance de carga, DCA e menus

- **DCA sem piscar**: o plano e a tela usam a mesma estimativa de halving; não há mais o refresh em cascata na primeira carga.
- **Halving e on-chain só na carga inicial**; salvar, excluir ou ajustar não refaz essas consultas externas.
- **Payload menor**: `monthlyHistory` e `position` saíram do `getDashboardData` (não eram usados pelo cliente).
- **Ajuste de caixa sem rebuild**: não reconstrói mais o histórico diário/mensal, que não muda com caixa.
- **Chart.js com `defer`** e **privacidade sem `render()` completo**.
- **Property da planilha** só é gravada quando o ID muda, e uma vez por execução.

## 2.76.4 · 09/12/2026 — Par da liquidação Aave protegido

- As compras do supply criadas por `settleAaveLoan` passam a usar a origem **Liquidacao Aave** (antes eram “Novo”).
- Excluir uma compra do par Aave agora é bloqueado **mesmo que outros BTC cubram a venda**, porque o custo/lucro realizado do par seria distorcido.
- O modal de exclusão mostra o motivo específico e orienta: exclua a venda de liquidação primeiro para desfazer, ou edite o valor para corrigir.
- As movimentações da liquidação exibem o selo **Aave**.

## 2.76.3 · 09/12/2026 — Exclusão de compra e confirmação das automações

- **Excluir uma compra que sustenta uma venda** agora é bloqueado pela validação de saldo por investidor; o motivo aparece no próprio modal de exclusão.
- **Executar agora** não usa mais o botão “Confirmar?” que travava: o primeiro clique mostra uma barra com **Confirmar** e **Cancelar**, e o Confirmar executa de verdade.
- **Reinstalar gatilhos** usa a mesma barra de confirmação.
- O resultado da execução continua aparecendo na aba, incluindo falha de backup e falha de gravação no histórico.

## 2.76.2 · 09/12/2026 — Liquidação Aave, automações e atualização

- **Editar a venda da liquidação Aave** não transforma mais a origem em “Novo”: a venda continua fora do caixa. Editar 100 → 101 não cria mais US$ 101 de caixa fantasma.
- **Executar agora** usa confirmação em duas etapas (sem `window.confirm`, que pode ser bloqueado no Apps Script) e mostra o resultado/erro na própria aba, inclusive falha de backup.
- **Backup diário** devolve `success/message`; falha não aparece mais como “Executado”.
- **Planilha estável nos gatilhos**: a planilha é resolvida pelo ID guardado quando o gatilho roda sem planilha ativa; o ID é salvo no primeiro acesso da web app/menu.
- **Depois de liquidar ou excluir**, a tela mostra o carregamento, atualiza os dados e avisa para recarregar se a atualização falhar.
- **Engrenagem visível no celular**.

## 2.76.1 · 09/12/2026 — Teste por tipo e automações por categoria

- **Teste por notificação**: cada tipo (DCA, resumo, mensal, aporte e Aave) tem seu botão **Testar**, usando os canais configurados para aquele tipo.
- **Automações por categoria**: Dados e segurança, Alertas e Relatórios.
- **Scheduler visível**: agenda configurada (ex.: Diário · 21:00, Quarta · 13:00) e próxima execução em cada job.
- **Layout mais rápido**: modal mais largo, rolagem interna e troca de abas com cache; no desktop, jobs em duas colunas.
- **Primeira execução**: jobs sem registro aparecem como **“Aguardando 1ª execução”**, com o aviso de quando o histórico foi ativado; só viram “Nunca executou” depois do prazo esperado.
- O teste do DCA no painel de ajuda passou a usar os canais configurados do DCA, não apenas Telegram.

## 2.76.0 · 09/12/2026 — Configurações e histórico de automações

- **Sino → engrenagem**: o modal virou **Configurações**, com as abas **Notificações** e **Automações**.
- **Notificações** mantém canais, tipos de aviso e o alerta de teste.
- **Automações** lista os jobs (snapshot, backup, DCA, resumo semanal, relatório mensal e risco Aave) com:
  - semáforo (ativo, atrasado, falhou, nunca executou ou sem gatilho);
  - última execução, resultado, próxima prevista e último alerta por canal;
  - histórico das últimas execuções, incluindo entregas/falhas de Telegram e e-mail.
- **Aba Execuções** na planilha registra cada job e cada entrega de alerta; o histórico é podado em 5.000 linhas.
- **Executar agora** para snapshot, backup e resumo semanal, com confirmação.
- **Reinstalar gatilhos** quando algum job estiver sem gatilho.
- O alerta de teste e os envios de DCA, resumo, Aave, aporte e relatório mensal agora registram o resultado por canal.

## 2.75.4 · 09/12/2026 — Ajuste visual

- Campo **“Total emprestado (US$)”** sem o tracejado; ao focar, aparece uma linha sólida discreta.

## 2.75.3 · 09/12/2026 — Liquidação Aave, restore e integridade

- **Liquidar a Aave** virou uma operação única no servidor: grava tudo em lote, não transforma a dívida em caixa e não duplica as compras se a resposta se perder.
- **Restore** com confirmação, trava, validação de `Aportes` não vazio e backup de segurança restaurável pela própria tela.
- **Excluir movimentação** confere data/valor/quantidade/investidor antes de apagar; duplo clique não apaga a linha seguinte.
- **Excluir/editar venda** bloqueia quando o caixa ficaria negativo.
- **Alerta Aave** só marca “já avisei” quando Telegram ou e-mail realmente enviam; falha tenta de novo no próximo ciclo.
- **Cotação BTC** prioriza a fonte live e trata a aba Moedas como fallback marcado, com faixa de sanidade.
- **E-mail do DCA** mostra o valor em **US$** (com referência em R$), sem trocar dólar por real.
- **Compra retroativa em BRL** usa o câmbio do dia; o fiscal calcula custo médio remanescente em vez de somar vendas como negativo.

## 2.75.2 · 08/12/2026 — Privacidade, reserva especial e DCA

- **Privacidade**: borra também o nome do investidor na lista de movimentações, a coluna “Variação vs hoje” e o rodapé “Com X BTC: cada 1%…” da análise detalhada.
- **Caixa especial**: excluir ou editar um aporte de origem Especial agora devolve/ajusta a reserva corretamente (antes a reserva ficava baixa).
- **DCA**: a primeira abertura após a implantação força a leitura live do halving e atualiza a janela; não fica mais presa na cache antiga.
- **Robustez**: se a leitura live do halving falhar, mantém a última estimativa em cache em vez de cair direto na estimativa determinística.

## 2.75.1 · 08/12/2026 — Correções de caixa, privacidade e segurança

- **Caixa normal × especial**: compra com Caixa não pode mais consumir o valor reservado; o “Disponível” mostra o caixa normal.
- **Caixa especial editável** mesmo fora da janela do DCA.
- **Selo Especial** corrigido na lista de movimentações.
- **Meta automática** com texto de **0,5 BTC** (era 0,01).
- **DCA estável**: a janela não muda mais entre a primeira carga e o recarregamento.
- **Privacidade** borra percentuais, totais e valores da análise; o preço do BTC continua visível (dado público).
- **Gráfico “Patrimônio × custo”** inclui o caixa.
- **Rentabilidade mensal**: rótulos “Modified Dietz” trocados por variação do BTC; o fluxo do mês separa aportes e vendas.
- **Segurança**: página e leituras exigem sessão do dono; Chart.js com SRI; data do aporte escapada; texto livre neutraliza fórmula; backup sem e-mail/chat ID.

## 2.75.0 · 08/12/2026 — Aave: tudo Supply e Total emprestado digitável

- **O cadastro do Aave não pede mais Supply/Borrow**: todos os aportes são colateral.
- **Total emprestado agora é digitado** em US$, no próprio resumo do cadastro.
- O **BTC comprado com o empréstimo** é calculado pelo custo médio dos aportes; a **dívida** continua automática pela taxa APY da Aave e pela data do empréstimo.
- No extrato, as operações do Aave voltam a aparecer como **Empréstimo + Aave**.
- O cadastro ficou mais limpo: sem origem por aporte, sem botão Remover e sem descrição embaixo da taxa.
- **Sem valores de exemplo no repositório público**: os dados são preenchidos por quem implementa.

## 2.74.1 · 08/12/2026 — Cadastro do Aave em lista e taxa automática

- **Cadastro em lista compacta**, com cabeçalho de colunas e **“Adicionar aporte”** como linha da própria lista.
- **Resumo em três cartões**: BTC na operação, valor total e total emprestado.
- **Origem só com Supply e Borrow**, com cor (azul/roxo); o **investidor** de cada aporte vem da lista do dashboard.
- **US$ com 2 casas** e **BTC com 7 casas** na tela; a precisão de satoshi dos aportes antigos é preservada por baixo.
- **Taxa automática**: busca na Aave v3 e mostra em **APY** (ex.: 4,17%), o mesmo número do app da Aave. Se a consulta falhar, o campo fica vazio para digitar.
- **Saíram do cadastro**: texto de introdução, botão Remover, campo Dívida hoje e box BTC comprado. **Dívida** e **BTC comprado** ficam só nos cards do dashboard.
- **Rodapé fixo no celular**: a lista rola e Cancelar/Salvar ficam sempre visíveis.

## 2.74.0 · 08/12/2026 — Empréstimo Aave por aporte

- **Cadastro simplificado**: cada aporte pede **data**, **BTC**, **valor em US$** e **origem** (`supply` ou `empréstimo`). A **cotação do BTC** é calculada (US$ ÷ BTC) e pode ser editada.
- **Investidor por aporte**, no lugar de um único investidor no fim do formulário.
- **Sem o antigo marcador de colateral**: tudo o que está na lista é colateral.
- **Total emprestado (US$)**, **BTC comprado com o empréstimo** e **Dívida hoje (USDT)** calculados automaticamente a partir dos aportes.
- **Juros automáticos**: dívida por juros compostos, aporte a aporte, pela taxa e pela data de cada aporte de empréstimo. O campo **Dívida hoje** também aceita valor informado à mão (com botão **Auto** para voltar ao cálculo).
- **Taxa da Aave v3**: o botão **Buscar Aave** lê on-chain a taxa variável de empréstimo de USDT (Ethereum, `getReserveData`); se a consulta falhar, a taxa é digitada.
- **Migração**: empréstimos no formato antigo são convertidos na primeira leitura, preservando total emprestado, BTC comprado e dívida.
- O extrato e o gráfico mostram cada aporte com o selo **Supply** ou **Empréstimo**; o "?" do empréstimo foi reescrito para o novo modelo.

## 2.73.2 · 07/12/2026 — Restore não depende mais do código

- **Correção crítica**: a validação do backup **reprovava** o zip quando não havia
  arquivos de código — e o restore, por consequência, era recusado mesmo com os
  dados íntegros. Agora código ausente (ou `planilha.xlsx` ausente) é **aviso**,
  não reprovação: o restore só exige `dados.json` e `propriedades.json`.
- `setIrpfFlag` era a única função de escrita sem `exigirDono_()` — agora tem.
- **Código morto removido**: `graficoBlob_`, que montava uma URL do QuickChart e
  não era chamada desde a 2.59 (o e-mail novo não usa gráficos).
- **Novidades** no painel ganharam as entradas da 2.72 e da 2.73.
- **Guia**: "cinco arquivos" no lugar de "dois", mapa sem os arquivos excluídos na
  2.72.1, aviso de que o manifesto é obrigatório quando a versão muda escopos,
  dica de não digitar a extensão ao criar arquivo, e ATUALIZAR §2 corrigido.

## 2.73.1 · 07/12/2026 — Endereço Lightning do projeto

- A tela **Sobre** passa a mostrar **`satoshi-ledger@walletofsatoshi.com`** no
  lugar do endereço anterior.
- As quatro formas de contribuir (Lightning, Onchain, Liquid e Pix) **também
  ficam no repositório público** — é intencional: são dados do projeto, não
  pessoais.

## 2.73.0 · 07/12/2026 — Tela "Sobre"

- O botão do topo (antes "Novidades") virou **Sobre**, com ícone de **"i"**.
- A tela traz:
  - **o que o projeto é e por quê** (controle do patrimônio em Bitcoin, privacidade,
    dados só na sua conta Google);
  - quatro selos — Bitcoin only · Código aberto · Sem terceiros · Acesso restrito;
  - **formas de contribuir** com Lightning, Onchain, Liquid e Pix, cada uma com
    ícone e botão **Copiar**;
  - **Novidades** logo abaixo, na mesma lista de antes.
- Logos embutidos no HTML (3,7 a 9 KB cada), sem arquivo externo.
- Barra de rolagem fina e arredondada, encostada na borda do card.

## 2.72.3 · 07/12/2026 — Tabela da versão volta às Novidades

- Ao mover a tabela da numeração para dentro da área que rola, ela **sumiu**: o
  `openReleaseNotes()` reescreve o conteúdo dessa área com `innerHTML`, apagando
  o que estava no HTML.
- Agora a tabela é montada no próprio JavaScript, antes dos itens.

## 2.72.2 · 07/12/2026 — Novidades com uma barra de rolagem só

- A janela tinha **duas barras**: a do modal (`overflow:auto`) e a da lista
  (`max-height:58vh`). Duas rolagens para o mesmo conteúdo.
- Agora o modal é flex: **cabeçalho e botão Fechar fixos**, e só a área do meio
  rola. A tabela da numeração entrou para dentro dessa área, então em tela
  pequena ela rola junto em vez de roubar espaço fixo.

## 2.72.1 · 07/12/2026 — Arquivos legados removidos

- **`GravaHistoricoDario.gs` e `ResumoMensal.gs` foram excluídos do projeto.**
  Eles liam uma aba `Dashboard` que não existe mais e usavam campos que o
  `getDashboardData` não devolve mais. Nenhuma das funções era chamada por outro
  arquivo — o resumo mensal do Telegram hoje vive em `Email.gs`.
- **Atenção ao atualizar**: esses dois arquivos saem do projeto. Se você cola
  arquivos manualmente, apague-os do editor também; se usa `clasp`, o `push`
  remove sozinho.

## 2.72.0 · 07/12/2026 — Segurança, restauração e backfill

- **Trava de dono completa**: `adjustCash`, `setIrpfHidden`, `limparIrpfHidden` e
  `setIrpfPm` eram as quatro funções de escrita que ainda não conferiam quem
  chamava. Agora conferem, como as outras.
- **Ajuste fiscal de valor**: corrigir só o valor (US$) no ajuste fiscal era
  ignorado — o espelho IRPF recalculava preço × quantidade e descartava a
  correção. Agora o valor declarado manda.
- **Restauração à prova de erro**:
  - roda a **validação antes** e aborta se o zip não passar;
  - **converte as datas** ISO de volta para data (eram gravadas como texto);
  - **reaplica o formato** e **reconstrói os históricos** ao final;
  - só restaura as abas do app — `BKP Diário *` e `Renda Fixa` são preservadas;
  - aba vazia no backup agora **limpa** a aba (antes mantinha os dados atuais);
  - o zip de segurança pré-restore ganhou nome válido (havia um `replace` que
    não trocava nada).
- **Backfill automático**: se o gatilho das 21h falhar por dias, o snapshot
  completa os buracos sozinho (até 30 dias por execução), usando o fechamento
  diário de mercado — sem inventar preço quando não há dado.

## 2.71.11 · 07/12/2026 — Ícones da barra com o mesmo brilho

- O botão do modo bandido era o único com cor própria: `var(--muted)` (#8c96a8),
  um cinza. Os outros herdam um branco bem mais claro — por isso ele parecia
  apagado ao lado dos vizinhos.
- Agora usa `color-mix(in srgb, var(--text) 78%, transparent)`, que é o brilho
  equivalente ao de um traço de 1,8 px na mesma cor.
- O botão também passou de 38 px para **36 px**, igual aos outros.

## 2.71.10 · 07/12/2026 — Ícone do bandido volta ao original

- Desfeitas as tentativas de troca (PNG da balaclava e o vetor desenhado).
- O botão e o selo das linhas voltam ao **ícone original** — o mascarado em SVG,
  com máscara de recorte.

## 2.71.9 · 07/12/2026 — Ícone do bandido redesenhado em vetor

- O PNG da balaclava, reduzido de 96 px para 16 px, **perdia os vazados** dos
  olhos e da boca e virava uma mancha. Não era a imagem: era a escala.
- Refiz em **vetor**: cabeça arredondada, duas fendas de olho e a boca vazada —
  nítido em qualquer tamanho.
- O ícone pequeno das linhas marcadas (reportar à Receita) passou a usar o mesmo
  desenho, em 9 px.

## 2.71.8 · 07/12/2026 — Ícone do bandido: balaclava

- Trocado o mascarado de corpo inteiro pela **balaclava** (máscara que cobre a
  cabeça, com os olhos e a boca vazados).
- A 16 px — o tamanho real do botão — a anterior virava um pontinho; a balaclava
  preenche o quadrado e continua legível.

## 2.71.7 · 07/12/2026 — Ícone do modo bandido

- O ícone do botão **modo bandido** virou o **mascarado** — silhueta com gorro,
  máscara e ombros —, sem fundo e recortado em circulo.
- Aplicado como **máscara CSS** (`mask-image` com `background: currentColor`), então
  ele acompanha a cor do botão: claro no tema escuro, escuro no tema claro.
- São 2,7 KB de PNG embutido, sem nenhum arquivo externo.

## 2.71.6 · 07/12/2026 — Movimentações sem ícone e logo do carregamento redondo

- **Movimentações** voltou ao formato anterior: só os selos de texto, sem ícone
  ao lado. A única diferença que fica é o selo do colateral, que passa a dizer
  **Empréstimo**.
- **Logo do carregamento** perdeu o quadrado em volta: agora é **círculo** (62 px)
  com a moeda ocupando o espaço todo, igual à marca do topo.

## 2.71.5 · 07/12/2026 — Marca redonda e ícones fora do selo

- A marca do topo perdeu o casco quadrado: virou **círculo**, com a moeda
  ocupando o espaço todo e uma sombra dourada suave.
- Em **Movimentações**, o ícone saiu de dentro do selo e ficou **ao lado** dele,
  em 20 px — como na Binance. O selo volta a ser só texto.
- **Venda** usa a mesma moeda de BTC da compra (antes era uma seta vermelha, que
  não se lia bem).
- O selo do colateral passou a dizer **Empréstimo**.

## 2.71.4 · 07/12/2026 — Ícones: moeda de BTC e Aave nas movimentações

- A marca do topo e o logo do carregamento viraram uma **moeda dourada** (vetor,
  com brilho e aro), no lugar do quadrado laranja com o ₿.
- Em **Movimentações**, cada linha ganhou ícone:
  - **Compra** — moeda de BTC;
  - **Venda** — seta vermelha;
  - **Colateral** — ícone roxo do Aave.

## 2.71.3 · 07/12/2026 — Aura do carregamento mais calma

- O que dava a sensação de "piscar" era a **aura do logo** (`auraLucro`): 2,6 s,
  escala até 1,07 e brilho indo a 78% de opacidade.
- Agora respira em **3,4 s**, com escala de 3,5% e brilho mais contido — o logo
  continua vivo, mas discreto ao lado da barra de progresso.

## 2.71.2 · 07/12/2026 — Barra de progresso na tela de carregamento

- A tela de carregamento ganhou uma **barra de progresso** embaixo de
  "Sincronizando ledger": enche até 90% enquanto o ledger carrega, vai a 100% e
  só então a tela sai.
- No erro, a barra fica vermelha junto com o aviso.

## 2.71.1 · 07/12/2026 — Barra superior com efeito de vidro

- A barra já tinha `backdrop-filter`, mas com **84% de opacidade** o vidro não
  aparecia: parecia uma caixa sólida.
- Agora são **68%**, com `blur(26px) saturate(135%)` e um fio de luz no topo —
  o conteúdo passa por baixo e desfoca, como vidro fosco.
- Contraste preservado: os textos continuam legíveis sobre o que passa atrás.

## 2.71.0 · 06/12/2026 — Validar um backup antes de restaurar

- Cada linha da lista ganhou **dois botões**: **Validar** e **Restaurar**.
- **Validar** abre o zip e confere o conteúdo: planilha (`.xlsx`), dados (abas e
  linhas), propriedades (chaves) e código (arquivos).
- O resultado diz **"Backup íntegro — pode restaurar com segurança"** ou lista o
  que está faltando (zip corrompido, `dados.json` ilegível, sem `planilha.xlsx`…).

## 2.70.0 · 06/12/2026 — Backup em zip único, restauração e menu organizado

- **Pasta nova**: o backup passa a ficar em **`Backup`**, dentro da pasta onde a
  planilha está hospedada (antes era uma pasta solta no Meu Drive).
- **Um arquivo por dia**: `Backup · AAAA-MM-DD.zip` contendo planilha (`.xlsx`),
  `dados.json`, `propriedades.json` e o código do projeto.
- **Restauração pelo menu**: lista os dias da pasta, você escolhe e o sistema
  aplica — salvando antes um zip do estado atual.
- **Menu reorganizado em categorias**: *Backup e restauração*, *Histórico e
  preços*, *Planilha* e *Relatórios*.
- **Novidades** do painel passam a listar só recursos e geração do projeto.

## 2.69.5 · 06/12/2026 — Mensagem do verificador de backup

- Com as três colunas ✅, a mensagem ainda dizia "planilha e propriedades".
  Agora lista **o que foi salvo de fato** e de onde veio o código
  (*"planilha, propriedades, código (via GitHub)"*).

## 2.69.4 · 06/12/2026 — Backup do código com plano B e motivo do erro

- O backup do código **não falha mais em silêncio**: quando a API do Apps Script
  recusa, o motivo real aparece na janela *Verificar backup*.
- **Plano B**: se a API não responder, o código é baixado do **repositório
  público** (`raw.githubusercontent.com`) e salvo igual, em zip.
- O `Verificar backup` mostra também **de onde veio** o código (API ou GitHub).

## 2.69.3 · 06/12/2026 — Escopo da janela do menu

- **Erro corrigido**: *"As permissões especificadas não são suficientes para
  chamar Ui.showModalDialog"*. Faltava o escopo
  **`script.container.ui`**, usado pelas janelas do menu da planilha
  (backup, verificar backup, cotação).
- Como o manifesto passou a listar os escopos explicitamente, cada escopo usado
  precisa estar lá — este tinha ficado de fora.

## 2.69.2 · 06/12/2026 — Backup do código autorizado

- Declarado o escopo **`script.projects`** no `appsscript.json`, que permite ler o
  código do próprio projeto e salvá-lo no Drive.
- O código agora sai em **`Código · AAAA-MM-DD.zip`** — um arquivo por fonte
  (`.js`, `.html`, `appsscript.json`) — em vez de um JSON único, bem mais fácil de
  restaurar.
- **Ao atualizar, o Google pede uma autorização nova** (uma vez só), porque mudou
  a lista de permissões do projeto.

## 2.69.1 · 06/12/2026 — Conferir o backup pelo menu

- Menu novo: **Verificar backup** — abre um quadro com uma linha por dia,
  mostrando o que foi salvo (planilha, propriedades, código) e o corte dos 7 dias.
- **Fazer backup agora** passa a criar o gatilho diário na primeira execução
  (antes só o *Configurar / atualizar projeto* criava).
- A limpeza de 7 dias não mexe mais no `LEIA-ME.txt` da pasta.

## 2.69.0 · 06/12/2026 — Backup automático diário (7 dias)

- **Todo dia às 3h**, o projeto copia para a pasta **"Satoshi Ledger · Backup"**
  no seu Drive:
  - a **planilha inteira** (`Planilha · AAAA-MM-DD`);
  - as **propriedades do script** (`Propriedades · AAAA-MM-DD.json`) — empréstimo,
    metas, notificações, integrações (o token do Telegram fica de fora);
  - o **código do projeto** (`Código · AAAA-MM-DD.json`), quando o escopo do
    Apps Script está autorizado.
- **Retenção de 7 dias**: tudo que passa disso é apagado sozinho.
- Menu novo: **Fazer backup agora** e **Abrir pasta de backup**.
- O gatilho é criado ao rodar *Configurar / atualizar projeto* (ou o próprio menu
  de backup, na primeira vez).

## 2.68.1 · 06/12/2026 — Auditoria de segurança: semente do empréstimo no repo público

- **Falha encontrada na vistoria**: o repositório público ainda tinha a
  `AAVE_LOAN_SEED` com os **lotes reais** do empréstimo (BTC, preço pago, dívida,
  total emprestado). Removida — no público, `AAVE_SEED_REV` fica vazio e a
  semente nula.
- **Causa**: o espelho copiava o `Code.js` inteiro por cima do `Code.gs`, e a
  limpeza era feita à mão.
- **Correção definitiva**: `scripts/espelhar.sh` — copia, limpa a semente,
  **verifica PII** (nome, e-mail, valores reais) e falha se encontrar algo.

## 2.68.0 · 06/12/2026 — Guarda de acesso nas funções que escrevem

- Nova verificação `exigirDono_()`: **15 funções** que alteram dados passaram a
  conferir quem está chamando — aportes, ajustes, empréstimo, caixa especial,
  notificações, integrações e IRPF.
- A checagem **não bloqueia gatilhos** (quando não há usuário na sessão) e aceita
  tanto o e-mail de destino quanto a conta que executa o script.
- `doGet` também confere antes de montar a página.
- Defesa em profundidade: a web app já está como **"Somente eu"**; agora, mesmo
  que isso mude por engano, as funções de escrita continuam fechadas.

## 2.67.3 · 06/12/2026 — "Análise detalhada": resultado em faixa

- O bloco "Sua carteira" tinha **5 cartões em uma grade de 4**, então o
  **Resultado** ficava sozinho na segunda linha, com um vazio ao lado.
- Agora são **4 cartões em uma linha** (Bitcoin, preço médio, custo, valor atual)
  e o **Resultado** virou uma **faixa de largura total** embaixo, com borda na cor
  do resultado e o percentual ao lado do valor.
- No celular, a grade vira 2 × 2 e a faixa continua inteira.

## 2.67.2 · 06/12/2026 — Recurso de instalação removido

- O aviso "Usar como app", as instruções de instalação, o ícone de tela de
  início e as meta tags de app foram **removidos** a pedido.
- A página volta a abrir como antes, sem nada extra no rodapé do celular.

## 2.67.1 · 06/12/2026 — Erro no "×" do aviso de instalação

- O botão **×** do aviso de instalação chamava `fecharInstalar()`, mas a função
  havia sido criada com o nome `fecharInstalar_`. Resultado: `Uncaught
  ReferenceError: fecharInstalar is not defined` ao tocar no ×.
- Renomeada — o aviso volta a fechar e a dispensa fica salva.

## 2.67.0 · 06/12/2026 — Instalar como app no celular

- **Aviso discreto** no celular, na primeira visita: "Usar como app — adicione à
  tela de início". Tem botão **Instalar** e um **×** para dispensar (não volta).
- **Como fazer**, detectado pelo aparelho:
  - **iPhone**: Safari → **Compartilhar** → **Adicionar à Tela de Início**;
  - **Android**: Chrome → menu **⋮** → **Instalar app**;
  - **computador**: ícone de instalação na barra de endereço.
- **Ícone próprio** (₿ no fundo escuro) e nome **Satoshi Ledger** na tela de início.
- Ao abrir pelo ícone, o painel ocupa a **tela inteira**, sem a barra do navegador.

## 2.66.4 · 06/12/2026 — Primeiro número explicado na tabela

- A tabela da numeração ganhou a linha que faltava:

  | O que muda | Onde | Exemplo |
  |---|---|---|
  | Geração do projeto | **2**.66.0 | — |
  | Recurso novo | 2.**REC**.0 | 2.59.0 → 2.60.0 |
  | Acabamento | 2.66.**PATCH** | 2.66.0 → 2.66.1 |

## 2.66.3 · 06/12/2026 — Regra da versão em tabela

- O bloco colorido da numeração saiu. Entrou uma **tabela discreta**:

  | O que muda | Onde | Exemplo |
  |---|---|---|
  | Recurso novo | 2.**REC**.0 | 2.59.0 → 2.60.0 |
  | Acabamento | 2.66.**PATCH** | 2.66.0 → 2.66.1 |

## 2.66.2 · 06/12/2026 — Regra da versão com desenho próprio

- O bloco que explica a numeração deixou de ser um parágrafo e virou uma peça
  visual: o número **2.66.1** com cada parte na sua cor e uma legenda embaixo
  (geração · recurso novo · acabamento).
- No celular a legenda empilha bem — nada de texto corrido apertado.

## 2.66.1 · 06/12/2026 — Novidades no celular e a regra da versão

- **Novidades** ganhou uma tarja explicando a numeração: `2.REC.PATCH` — REC sobe
  com **recurso novo** (e zera o fim), PATCH sobe com **acabamento**.
- **No celular**, cada item da lista empilha: versão e data na primeira linha,
  título na segunda, itens abaixo — em vez de espremer a coluna de versão.
- Conferido no celular: interruptores de canal, privacidade do DCA/régua/Aave,
  campo do token e o rodapé.

## 2.66 · 06/12/2026 — Campo do token sem o texto "(já salvo)"

- O campo **Token do bot** mostrava `•••••• (já salvo)`. Ficou só `••••••`.
- O **Chat ID** continua com a máscara mostrando os **4 últimos dígitos**
  (`••••3230`) — é identificador, não segredo, então dá para conferir qual chat
  está configurado. O token, por ser credencial, fica só com os pontos.

## 2.65 · 06/12/2026 — Privacidade na régua de custo e nas barras do empréstimo

- **Onde o preço está nas bases de custo**: os valores e os nomes dos marcadores
  (Realized price, seu PM, STH, spot) entram no borrão, no desktop e na lista do
  celular.
- **Empréstimo Aave**: as barras de health factor e LTV e o trilho de preço
  (pago / hoje / liquidação) também ficam borrados.

## 2.64 · 06/12/2026 — Canais de aviso como interruptores

- Em **Tipos de aviso**, as caixinhas de marcar viraram **interruptores** iguais
  aos do topo do painel: verdes quando ligados, com animação do botão.
- Cada aviso tem dois: **Telegram** e **E-mail**.
- No celular eles viram botõezinhos maiores, empilhados abaixo da descrição,
  para acertar com o dedo.

## 2.63 · 06/12/2026 — Privacidade cobrindo o DCA

- O **modo privacidade** não escondia os valores do **DCA**: aporte da semana,
  caixa, "no ciclo", dinheiro novo, BTC e preço médio do ciclo, caixa especial,
  além do gráfico de "Aportado × valor" e do tooltip das semanas.
- Corrigido: todos esses números (compra **e** venda) entram no borrão, junto com
  o gráfico e a fita de semanas.
- Também passaram a borrar os valores das **movimentações no celular**
  (preço, quantidade e variação).

## 2.62 · 06/12/2026 — Espaço sobrando no fim da página

- O rodapé ("Satoshi Ledger vX · dados informativos…") deixava **88 px de espaço
  vazio** embaixo no desktop — sobra do espaço reservado para a barra de
  navegação do celular. Reduzido para 26 px.
- No celular nada mudou: o espaço continua reservado para a barra inferior.

## 2.61 · 06/12/2026 — Novidades: ícone novo e conteúdo curado

- **Ícone** do botão de novidades trocado: saiu o "sol com raios" (parecido com o
  de tema) e entrou o **documento com linhas**.
- **Conteúdo curado**: a lista passa a mostrar **só o que muda o uso** — recurso
  novo, funcionalidade e regra de cálculo. Ajuste de cor, botão ou espaçamento
  não entra mais; fica no `CHANGELOG.md`.

## 2.60 · 06/12/2026 — Ajustes de celular e guia de atualização

- **Notificações no celular**: cada aviso agora empilha — título e descrição em
  cima, e os dois canais (Telegram / E-mail) embaixo, como botõezinhos maiores
  para o dedo. Antes as caixinhas ficavam espremidas à direita.
- **Novidades** com rolagem própria e versões recentes primeiro.
- **ATUALIZAR.md** reescrito para valer de **qualquer versão** para a mais
  recente, com a receita de 5 passos, a tabela de arquivos por versão e o que
  fazer quando algo dá errado.

## 2.59 · 06/12/2026 — Notificações por canal e novidades no topo

- **Cada aviso escolhe o canal**: Telegram, e-mail ou os dois. No painel de
  notificações, cada tipo (DCA, resumo semanal, relatório mensal, confirmação de
  aporte e risco de liquidação) ganhou duas caixinhas.
- **E-mail mensal repensado**: sem gráficos, com análise do mês — patrimônio,
  aportes, vendas, BTC, contra o Bitcoin, empréstimo e meta.
- **Telegram mensal novo**: o mesmo conteúdo em uma mensagem só.
- **E-mails curtos** para DCA, resumo semanal, aporte e risco de liquidação,
  no mesmo desenho do mensal.
- **Alerta de liquidação** com destaque maior e **sem o botão** de abrir o
  empréstimo.
- **Topo**: saiu o botão "Atualizar"; entrou **Novidades** (release notes), depois
  do modo bandido, com versão, data e o que mudou.

## 2.58 · 06/12/2026 — "?" redondo, igual ao do "Meu DCA"

- O **"?"** do *Empréstimo Aave* estava com cantos arredondados de 7 px (quadrado).
  Agora é **redondo**, com as mesmas medidas do "?" do título **Meu DCA**:
  círculo de 20 px, borda forte, fundo `surface-2`, `?` em 11 px negrito, e
  dourado no hover.

## 2.57 · 06/12/2026 — "?" do empréstimo no formato do DCA

- O **"?"** ao lado do título *Empréstimo Aave* agora usa o **mesmo botão do DCA**
  (o do "Caixa especial"): quadradinho de 22 px, borda fina, fundo suave e
  cantos arredondados — em vez de um círculo solto.
- O título virou uma linha flex, então o botão fica alinhado ao texto e não
  quebra para a linha de baixo.

## 2.56 · 06/12/2026 — "?" do empréstimo no mesmo estilo dos outros

- O **"?"** ao lado do título *Empréstimo Aave* aparecia com fundo cinza (herança
  de botão do navegador). Agora é só o círculo com a borda, igual aos `?` dos
  cards, e fica dourado no hover.

## 2.55 · 06/12/2026 — Explicação do empréstimo no "?" do título

- Um **"?" discreto** ao lado do título **Empréstimo Aave** (e também na versão
  compacta, para quem ainda não cadastrou) abre um guia completo:
  - **como funciona** o empréstimo com colateral (LTV, garantia, dívida);
  - **quando faz sentido**: com o preço perto do **Realized Price (RP)**, com
    LTV de **10% (iniciante)**, **20% (moderado)** e **30% no máximo (arrojado)**
    — com a queda que o BTC suporta em cada faixa;
  - **passo a passo** do depósito de WBTC como colateral na Aave, com link para
    **app.aave.com**;
  - **como o pagamento funciona** (juros compostos na dívida, Repay/Withdraw);
  - **tabela de queda até a liquidação** por LTV (10% a 50%);
  - **riscos** (liquidação, taxa variável, contrato e rede).

## 2.54 · 06/12/2026 — Ciclo de compra acompanha quem segue aportando

- **Aportes depois da janela continuam contando** no ciclo (PM do ciclo, valor
  aportado, gráfico). O card passa a mostrar: *"Depois da janela: N aportes ·
  US$ X · último em dd/mm"*.
- **O ciclo de compra só termina na primeira venda** depois do seu início. Até
  ali, tudo o que você compra entra no ciclo — mesmo passados os 500 dias.
- A **janela de aportes não mudou**: o caixa tem prazo até 500 dias antes do
  próximo halving. O que mudou é que o acompanhamento não congela nessa data.
- O **lápis da meta** saiu de perto do "Faltam" e foi para o topo da caixa, ao
  lado de "Próxima meta".

## 2.53 · 06/12/2026 — Meta de BTC editável

- Um **lápis discreto** ao lado de "Faltam X ₿" abre o ajuste da meta.
- No modal: digite a meta em BTC (com prévia de quanto você já tem, o % e o que
  falta) ou volte para a **automática** (a cada 0,01 BTC).
- A meta é salva nas Propriedades do script — vale para todos os dispositivos.

## 2.52 · 06/12/2026 — Ajuste de BTC não mexe mais no preço médio

- **"Ajuste BTC"** (correção de quantidade por taxas, poeira, sats perdidos) não é
  compra nem venda. Agora ele **preserva o preço médio**: o custo acompanha a
  quantidade na mesma proporção.
- Antes o ajuste tirava BTC **mantendo o custo**, o que **inflava o PM** — no seu
  caso, os dois ajustes de 0,0458 BTC jogavam o PM de US$ 61.872 para US$ 64.542.
- A **linha do preço médio do gráfico** passou a usar a mesma regra.
- Efeito colateral esperado: o resultado da carteira melhora na mesma medida (o
  custo da posição cai junto com a quantidade).

## 2.51 · 05/12/2026 — Seção do empréstimo discreta para quem não usa Aave

- Quem **não tem empréstimo cadastrado** via um bloco grande ("Nenhum empréstimo
  cadastrado" + botão laranja), ocupando quase 200 px da página.
- Agora é **uma linha só**: título discreto, uma frase explicando para que serve
  e um botão suave **Cadastrar**. O cabeçalho grande da seção fica escondido
  nesse estado.
- Quem **já tem empréstimo** não vê diferença nenhuma.

## 2.50 · 05/12/2026 — Ajuste no efeito da tela de carregamento

- **Prejuízo**: saiu a gota/risco vermelho embaixo do logo. Ficou só o **B
  vermelho** com o **halo vermelho** em volta e o fundo em tom de sangue.
- **Lucro**: refeito. O logo ganhou **aro dourado claro**, **aura forte que
  respira** (cresce e encolhe com o brilho) e um **reflexo que passa** de canto a
  canto, como metal polido.

## 2.49 · 05/12/2026 — Tela de carregamento com o sinal da carteira

- **No lucro**: o "B" ganha um **brilho dourado forte** (halo pulsando) e o fundo
  da tela de carregamento fica levemente âmbar.
- **No prejuízo**: o logo fica **vermelho**, com halo vermelho e **gotas de
  sangue escorrendo**, e o fundo ganha um tom de sangue.
- O sinal é **guardado no navegador** e aplicado **antes** de o dashboard
  carregar — então o efeito já aparece na hora, sem esperar a sincronização.
- Respeita "reduzir movimento" do sistema: quem desliga animações vê só a cor.

## 2.48 · 05/12/2026 — Filtros recolhidos no celular

- No celular, a barra de **filtros** (período, moeda e investidor) virou **uma
  linha só**, com ícone de funil, resumo do que está ativo (ex.: *Tudo · BRL ·
  Todos*) e uma seta. Só abre se você tocar nela.
- Com isso o **Patrimônio total** e o resto da página sobem — a barra ocupava
  até três linhas antes.
- Ao escolher período ou moeda, a barra **fecha sozinha** (o seletor de período
  "Personalizado" continua aberto porque abre o modal de datas).
- No desktop nada mudou: os filtros seguem visíveis.

## 2.47 · 05/12/2026 — Planilha padronizada (IRPF e Histórico Mensal)

- **Aba IRPF** agora tem o **mesmo cabeçalho e as mesmas 9 colunas** da aba
  Aportes — entrou a coluna **Dólar R$** (antes a aba parava em "Origem", com
  uma coluna a menos que a Aportes).
- **Histórico Mensal**: a linha do mês corrente ficava **crua** (números sem
  formato de moeda e texto alinhado à esquerda) porque a reconstrução gravava
  os valores sem reaplicar o padrão. Agora a aba é reformatada junto.
- **Menu novo**: "₿ Satoshi Ledger → **Padronizar abas (formato)**" reaplica o
  padrão em Aportes, IRPF, Histórico Diário e Histórico Mensal de uma vez —
  útil depois de colar dados ou editar células na mão.

## 2.46 · 05/12/2026 — Investidor no empréstimo e colateral editável no extrato

- **Investidor no empréstimo**: o cadastro do Aave ganhou o campo **Investidor**.
  É ele que entra nos aportes quando você liquida (antes era o filtro atual ou o
  primeiro investidor do ledger).
- **Colateral no extrato ficou completo**: a linha agora mostra a **cotação do
  dólar do dia** (antes era "—"), a **variação vs hoje** e os botões de
  **editar** (abre o empréstimo) e **excluir** (remove o lote do colateral, sem
  mexer no ledger).

## 2.45 · 05/12/2026 — Tooltip nas bolinhas do gráfico

- Passar o mouse na bolinha do **BTC × preço médio** agora abre o detalhe do dia:
  **total**, **quantidade em BTC**, **PM pago** e, quando o dia juntou vários
  registros, quantos foram.
- O mesmo vale para a bolinha **violeta** do colateral (com o aviso de que vira
  compra na liquidação).
- O gráfico passou a usar o **ponto mais próximo** do mouse — antes o modo era
  por índice, o que fazia a bolinha "fugir" do tooltip em gráficos de dispersão.

## 2.44 · 05/12/2026 — Bolinhas perdidas no gráfico

- **Ajustes** (de caixa e de BTC) apareciam no **BTC × preço médio** como se
  fossem compra/venda, e como não têm preço, caíam no **chão do gráfico** —
  aquelas bolinhas soltas embaixo. Agora ajuste não é plotado: ele não é
  compra nem venda.
- Registro com **valor mas sem quantidade** (linha antiga sem Qtd) também caía
  no chão; agora usa o preço gravado na própria linha.
- O agrupamento por dia continua valendo para **compra, venda e colateral** —
  cada tipo tem a sua bolinha. Compra e venda no mesmo dia aparecem como duas
  bolinhas (cores diferentes), porque são operações distintas.

## 2.43 · 05/12/2026 — Linha do preço médio recalculada do ledger

- A linha **Preço médio** do gráfico vinha da aba **Histórico diário** (um retrato
  gravado 1x por dia). Se você cadastrava compras com data passada, o retrato
  daquele dia não era refeito — e a linha dava **degraus** onde o PM não mudou.
- Agora a linha é **recalculada a partir do ledger**, dia a dia, com a mesma
  regra do card: compras somam custo e quantidade, vendas abatem pelo preço
  médio, ajustes de moeda só mexem na quantidade.
- Resultado: a linha sobe e desce junto com as compras reais e termina
  exatamente no **preço médio do card**.

## 2.42 · 05/12/2026 — Uma bolinha por dia no gráfico

- No gráfico **BTC × preço médio**, compras (ou vendas) do **mesmo dia** agora
  viram **uma única bolha**: os valores são somados e a bolha fica no
  **preço médio do dia** (valor total ÷ BTC total).
- O colateral segue a mesma regra: vários lotes no mesmo dia = uma bolha, no
  preço médio ponderado.
- O tooltip avisa quando o dia tem mais de um registro ("3 registros no dia") e
  passa a dizer "preço médio do dia".

## 2.41 · 05/12/2026 — Colateral no gráfico de preço

- O gráfico **BTC × preço médio** passou a mostrar o **colateral do empréstimo**
  em bolhas **violetas**, com o mesmo tamanho por volume das compras e vendas.
- A legenda ganhou o item **Colateral**, que aparece só quando existe colateral
  cadastrado com data.
- Passando o mouse, a bolha mostra quanto está em colateral, o preço pago e a
  quantidade de BTC, com o aviso de que vira compra na liquidação.

## 2.40 · 05/12/2026 — Colateral aparece no extrato e líquida como compra + venda

- **O colateral agora aparece em Movimentações**, marcado com a etiqueta
  **Colateral** e a origem **Aave**. Essas linhas são só leitura: não entram no
  preço médio, na quantidade nem no caixa até você liquidar.
- **Ao liquidar**, cada lote cadastrado **vira uma compra** no ledger, com a data
  e o preço que você cadastrou — e a **dívida vira uma venda** de BTC (dívida ÷
  cotação do dia) para pagar a Aave. O saldo que fica é o BTC líquido.
- O modal de liquidação mostra a conta antes de confirmar: compras a registrar,
  venda da dívida e o que fica no ledger.
- O campo de preço pago saiu do modal: cada lote já carrega o seu preço.

## 2.39 · 05/12/2026 — Empréstimo Aave: movimentações e aviso de risco

- **Cadastro por movimentações**: cada compra de BTC tem **data**, **quantidade**,
  **preço pago** e um checkbox **colateral**. O app calcula sozinho a garantia, o
  que ficou fora do colateral, o custo total e o preço médio.
- **Quanto você colocou × quanto foi emprestado**: o card do resultado separa o
  dinheiro que saiu do seu bolso do que veio do empréstimo e mostra os juros
  corridos (dívida de hoje − total emprestado).
- **Health factor e LTV calculados** a partir da garantia e da dívida. O LTV
  máximo (81%) e o limiar de liquidação (85%) são parâmetros do mercado e
  saíram do formulário.
- **Liquidar dívida registra o BTC líquido**: total de BTC − (dívida ÷ cotação
  atual). O modal mostra a conta antes de confirmar e o aporte entra com a
  opção de reportar à Receita.
- **Aviso de risco no Telegram**: de hora em hora, avisa quando falta menos de
  **40% de queda** para a liquidação — no máximo 1 por dia, mas repete na hora
  se a margem piorar 5 p.p.
- **Barra de preço** no padrão da régua de bases de custo, com os marcadores de
  **hoje**, **pago** e **liquidação**; no celular vira lista.
- **Layout**: as ações (editar/liquidar) foram para o cabeçalho da seção e, no
  celular, os seis indicadores ficam em 2×3.

## 2.38 · 04/12/2026 — Empréstimo Aave e ajustes de leitura

- **Nova seção “Empréstimo Aave”**, logo abaixo do DCA: garantia (em lotes),
  dívida, taxa, health factor com régua, LTV com o limiar de liquidação,
  preço do BTC que liquida a posição e o **resultado se você quitar hoje**
  (variação do BTC menos os juros corridos).
- **Liquidar dívida** quita a Aave, libera o BTC da garantia e, se você marcar,
  registra a compra no ledger de uma vez, com a opção de reportar à Receita.
- **Gráfico “BTC × preço médio”**: a bolha de cada compra/venda agora tem o
  tamanho proporcional ao volume (área ≈ volume), com teto para não poluir.
- **Relatório mensal por e-mail**: o resultado do mês passou a ficar vermelho
  quando negativo (antes saía verde em qualquer caso), inclusive em
  “Contra o Bitcoin” e na linha do BTC.
- **DCA**: o card e o gráfico do ciclo não desaparecem mais quando a janela de
  compra fecha ou quando o caixa normal está zerado.
- A seção do empréstimo respeita o **botão de privacidade** (esconde os números)
  e o **seletor de moeda** (USD, BRL ou BTC).

## 2.32 · 20/11/2026 — Projeção com aporte e ganho

- Na **Análise detalhada → Projeção**, a tabela passou a ter: **cenário**,
  **preço do BTC**, **aportado**, **você teria**, **lucro** e **a mais vs hoje**.
- Nova linha **“hoje”** como referência, e o cenário do **topo anterior** destacado.
- No celular a tabela fica compacta (aporte e lucro saem, ficam cenário, preço,
  você teria e a mais vs hoje).

## 2.31 · 20/11/2026 — DCA de venda no layout de compra

- Sell e buy usam **o mesmo card**: muda o conteúdo e os textos, não o layout.
- **Só um aparece por vez**: dentro da janela de venda o card de compra sai de
  cena; fora dela, o de venda.
- Venda **sem caixa especial** e com o **mesmo âmbar** da compra.
- Gráfico **vendido × plano** (acumulado) e **caixa gerado** no card.

## 2.37 · 21/11/2026 — Estudo de aposentadoria próprio

- Substituí o modelo importado por um **estudo próprio**, calibrado em **4.143
  fechamentos diários** do BTC (Coinbase, 2015-2026):
  `preço = A · dias^5,7269`, com A = 2,0547e-17 e resíduo log de 0,5534.
- **Três cenários** de preço: conservador (piso do corredor, −2σ), base (−1σ) e
  otimista (tendência).
- Entradas ajustáveis: **idade**, **idade de aposentadoria**, **renda mensal**,
  **taxa de retirada** (3-5%) e **inflação**.
- **Gráfico** do BTC necessário por ano de aposentadoria, com as três curvas e a
  linha da sua carteira.
- **Sensibilidade por crescimento**: quanto de BTC você precisa se o BTC crescer
  8%, 12%, 16%, 20% ou 25% ao ano — o teste mais honesto contra o otimismo do modelo.

## 2.36 · 21/11/2026 — Aposentadoria na análise

- Nova seção **Aposentadoria** na Análise detalhada, baseada no estudo de Smitty
  (BTC necessário para viver de renda, retirada de 4%).
- **Três campos ajustáveis**: idade, meta mensal (R$) e ano alvo — tudo recalcula na hora.
- Mostra o **BTC necessário** para a sua meta e a **sua renda mensal** com a carteira
  atual, além do percentual da meta já conquistado.
- Gráfico com uma **curva por idade** (25 a 65, escala log), a **curva da sua idade
  destacada**, a linha da sua carteira e o marcador do ano escolhido.
- O modal de análise ficou **enxuto**: saíram os cartões de Acumulação e do DCA
  corrente (já aparecem no dashboard) — sobrou carteira, projeção e aposentadoria.

## 2.35 · 21/11/2026 — Projeção e ciclo

- Gráfico da **projeção de patrimônio** abaixo da tabela, com a linha do aporte.
- Bloco **No ciclo** do DCA com cabeçalho centralizado.

## 2.29 · 20/11/2026 — DCA de venda

- Novo card **DCA de venda**: **20% da posição** diluída em **10 semanas**, entre
  **480 e 550 dias depois do halving**.
- Mostra o alvo semanal (BTC e R$/US$), o total, o que já foi vendido na janela e
  uma fita com o andamento das 10 semanas.
- Validado com preços reais: nos ciclos de 2016, 2020 e 2024 o **topo caiu dentro
  da janela** (média de 62%, 80% e 91% do pico).

## 2.28 · 20/11/2026 — Resultado = investido × hoje

- O hero passou a mostrar **Resultado** como a diferença entre **o que você
  investiu** e **o que tem hoje** (posição), com a linha
  `investi $X · tenho $Y`.
- O selo virou **Sobre o investido** e passou a refletir a posição (antes somava
  o lucro das vendas, o que confundia).

## 2.26 · 18/11/2026 — Meta em dinheiro

- **Quanto falta para a meta também em R$ ou US$**, conforme a moeda escolhida no
  dashboard. Ao lado de `Faltam 0,4162 ₿ para 1,5 ₿` aparece `≈ R$ 41.354,00`.
  Na moeda BTC, só a linha em ₿.
  *Onde:* card **Próxima meta**, no topo.
- O valor em dinheiro usa a mesma cor e o mesmo tamanho do texto da meta.

## 2.25 · 18/11/2026 — Modo bandido repensado

- Resumo em **uma faixa com quatro números**: **BTC declarado** (em destaque),
  **total pago**, **total atual** (valor de mercado hoje) e **PM do BTC**.
  Cada um em US$ com o equivalente em R$ logo abaixo.
- Linha de **valorização do período** (`▲ +6,8% · +$2.829,53`) com destaque em
  verde quando o total atual supera o pago e em vermelho quando fica abaixo.
- **Modo privacidade agora cobre o modo bandido**: todos os valores ficam
  desfocados, rótulos e botões continuam visíveis.
- Colunas do resumo **alinhadas na mesma linha** (rótulo, valor e apoio).
- Saiu o cartão “dólar médio”.

## 2.24 · 18/11/2026 — Planilha padronizada e cotação do dólar na mesa

**Planilha**

- Todas as abas seguem o mesmo padrão visual: **Arial 9**, cabeçalho com fundo
  `#111827` e texto branco, linha congelada, altura 32, **zebra** branco/`#F8FAFC`,
  bordas finas `#E2E8F0` e larguras definidas.
- Abas cobertas: `Aportes`, `Histórico Diário`, `Histórico Mensal`, `Moedas`,
  `IRPF` e `Renda Fixa`.
- **Cada aporte novo ou editado já nasce nesse padrão** (inclusive ajustes de
  caixa e de moedas).

**Dashboard**

- **Movimentações** ganhou a coluna **Dólar** com a cotação USD→BRL do dia da
  operação. No celular ela aparece ao lado do preço: `$99.367,42 /BTC · R$ 5,42`.
- **Modo bandido**: nova coluna **Dólar** em cada linha.
- **Nova movimentação**: ao trocar a moeda entre **USD** e **BRL**, a
  *Cotação do BTC* e o *Valor* são **convertidos na hora**, e os rótulos passam a
  mostrar `(R$)`.

## 2.23 · 18/11/2026 — Coluna `Dólar R$` na aba Aportes

- Nova coluna **I — `Dólar R$`** em `Aportes`, com a cotação do dólar **na data de
  cada aporte** (fonte oficial: PTAX do Banco Central, com reserva no Frankfurter).
- **Preenchimento automático**: todo aporte novo grava a cotação do dia sozinho.
- **Backfill** dos aportes antigos: menu **₿ Satoshi Ledger → Preencher cotação do
  dólar (Aportes)** — só preenche células vazias, nunca sobrescreve.
- Fins de semana e feriados herdam a cotação do último dia útil anterior.

## 2.22 · 18/11/2026 — Painel de notificações

- Ícone de **sino** no topo do dashboard (só no computador) abre o painel.
- **Canais:** Telegram (token e chat id configurados ali) e E-mail.
- **Tipos:** alerta de DCA, resumo semanal, relatório mensal e confirmação de
  aporte — cada um com interruptor próprio.
- **Alerta de DCA só chega se ainda faltar aportar na semana.** Semana concluída,
  sem mensagem.
- Novo **resumo semanal** no Telegram (domingo à noite).

## 2.21 · 16/11/2026 — Régua de medição

- Botão **Régua** na tela cheia dos gráficos **Patrimônio × custo** e
  **BTC × preço médio**: clique no início e no fim para ver **%** e **valor** do
  trecho, como a ferramenta de medir de plataformas de gráfico.
- Funciona no celular com dois toques.
- Gráfico do **ciclo de aportes** sem a linha do PM (que usava outra escala e
  cruzava as linhas de valor).

## 2.20 · 15/11/2026 — Histórico inicial de preços

- Menu **₿ Satoshi Ledger → Carregar histórico de preços (1º uso)**: preenche o
  `Histórico Diário` e o `Histórico Mensal` do **primeiro aporte até hoje**, para
  os gráficos não nascerem vazios.
- Preços de fonte pública (Coinbase, com Kraken de reserva); o que não existir cai
  para o preço dos seus próprios aportes.
- Rotina idempotente: só completa o que falta.

## 2.18 · 15/11/2026 — Bases de custo mais legíveis

- **No PC:** cores refeitas — valor com contraste real, cor concentrada no ponto e
  no traço, “seu preço médio” com selo azul discreto.
- **No celular:** régua com os pontos em escala real e **grade 2×3** com nome,
  valor e variação.
- Quando dois pontos ficam muito próximos, eles **alternam acima/abaixo** da régua
  para não se sobrepor.

## 2.17 · 15/11/2026 — Navegação no celular

- Barra superior com **Atualizar · Privacidade · Tema · Modo bandido**.
- Barra inferior com **Resumo · Performance · DCA · Mensal · Ledger**.

---

## Como atualizar

1. Baixe o `src/` deste repositório.
2. `clasp push` (ou cole os arquivos no editor do Apps Script).
3. Recarregue o dashboard com **Ctrl/Cmd + Shift + R**.

> A planilha não precisa ser recriada: rode `setupProject` uma vez para aplicar o
> padrão visual e criar a coluna `Dólar R$`, depois o menu
> **Preencher cotação do dólar** para completar os aportes antigos.
