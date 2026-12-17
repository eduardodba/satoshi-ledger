# Roteiro de testes — Design/Layout PC e celular

**Versão alvo:** 4.6.35 · **Atualizado em:** 16/12/2026
**Uso:** ambiente de teste, somente dados fictícios. Este arquivo é um roteiro; marcar um item não substitui a evidência da execução.
**Detalhamento dos mesmos cenários:** `TESTES.md`, seção 11.

## PC

### Header e estrutura
- [ ] **Header não corta título/card**: rolar o dashboard para baixo e para cima; clicar em cada seção do menu; conferir Meu DCA, Performance, Aave e Movimentações.
  - Esperado: o header fica no topo e recolhe ao rolar; não cobre o DCA. Seções têm margem de 110px para âncoras.
- [ ] **Cards alinhados e sem corte**: percorrer Resumo, Performance, DCA, Aave, Mensal e Análise com valores grandes (Fixture G).
  - Esperado: nenhum valor invade outro campo; card não estoura.
- [ ] **Capital alocado**: conferir o card com valores em USD e BRL.
  - Esperado: rótulo quebra em linha se precisar; valor completo; sem “…” cortando número.
- [ ] **Meu DCA**: recarregar e abrir ciclo atual e anterior.
  - Esperado: cada linha mostra rótulo, valor e percentual em colunas separadas, com espaço; “Caixa especial usado no ciclo” e “Caixa especial disponível” não se confundem.
- [ ] **Bases de custo**: conferir Spot, LTH, RP, Seu PM, PM 200s e STH, inclusive valores próximos.
  - Esperado: rótulos presos aos pontos em até 3 faixas, sem sobreposição; legenda/valores legíveis.

### Gráficos
- [ ] **Gráficos com legenda, eixo e tooltip**: Performance, Preço e Patrimônio; passar o mouse/tocar.
  - Esperado: legenda correta, eixo legível, tooltip com valor do ponto sem esconder a série.
- [ ] **Gráfico de 1 dia**: filtro Personalizado com a mesma data inicial e final.
  - Esperado: o ponto do dia aparece (não fica vazio) nas séries Patrimônio e Custo.
- [ ] **Patrimônio × custo**: conferir o último ponto contra os cards do topo, com e sem Aave ativo.
  - Esperado: patrimônio do gráfico = card (posição a mercado + caixa); custo = capital alocado. Linhas internas de Aave não entram como aporte comum nem duplicam.
- [ ] **Rentabilidade mensal sem mês destacado (594)**: abrir o dashboard e ir à Rentabilidade mensal; depois clicar num mês.
  - Esperado: nenhum mês nasce com borda de seleção ao abrir; clicar destaca só o mês clicado.
- [ ] **Gráfico em tela cheia**: abrir, aplicar período normal e Personalizado.
  - Esperado: modal de datas abre acima do gráfico; Aplicar visível; gráfico refiltra sem fechar a tela cheia.

### Grids, Histórico e tabelas
- [ ] **Grid USD**: cabeçalho e valores em US$.
- [ ] **Grid BRL**: alternar BRL; conferir cabeçalho R$, valor e preço convertidos pelo câmbio gravado de cada linha; linha sem câmbio mostra “—”.
- [ ] **Histórico Aave**: abrir e reabrir o modal; rolar; abrir o Fiscal.
  - Esperado: abre no topo (ciclos); tabela cabe na largura, ROI inteiro sem rolagem lateral; Fiscal recolhido, sem duplicar linhas.
- [ ] **Tabelas**: rolagem horizontal/vertical sem esconder informação útil; primeira e última colunas legíveis.
- [ ] **Parcial no Histórico**: linha Parcial deve ter selo “parcial” no lucro/ROI; o ciclo continua aberto; fechamento só na linha Total.

### Modais, botões e estados
- [ ] **Modais/formulários**: nova movimentação, Aave (editar/liquidar/histórico), meta, caixa, fiscal, configurações.
  - Esperado: cabem na tela; botões visíveis; ação principal habilitada quando os campos são válidos.
- [ ] **Excluir no tema claro**: abrir uma exclusão e confirmar.
  - Esperado: botão com contraste; durante a operação mostra “Excluindo…”/“Removendo…”; ao concluir/errar é reabilitado (ou vira “Tentar novamente”).
- [ ] **Botões “?”**: Aportado, Resultado, DCA, Aave e BTC na operação.
  - Esperado: texto legível, coerente com o cálculo, sem corte.
- [ ] **Sobre/Novidades**: conferir rodapé, Sobre e lista de Novidades.
  - Esperado: rodapé = Sobre = versão instalada; Novidades abre na versão atual e mostra as anteriores.

### Privacidade e temas
- [ ] **Privacidade**: ligar/desligar.
  - Esperado: borra cards, grids, gráficos e tooltips; desligar restaura tudo sem quebrar layout.
- [ ] **Tema claro**: repetir cards, gráficos, grid, modais e exclusão.
  - Esperado: contraste legível; nenhum texto branco sobre branco ou botão apagado.
- [ ] **Tema escuro**: repetir os mesmos pontos.
  - Esperado: contraste e cores de significado preservados.

## Celular

> Testar em aparelho real ou viewport de 360–390px, com dados fictícios. O link de teste deve estar privado, salvo abertura temporária combinada e fechada ao final.

- [ ] **Sem rolagem lateral**: topbar, toolbar, cards e engrenagem acessíveis.
- [ ] **Seções**: Resumo, Performance, DCA, Aave, Mensal, Movimentações, Análise e Fiscal sem sobreposição/corte.
- [ ] **Meu DCA**: rótulo/valor/percentual separados; sem texto grudado.
- [ ] **Gráficos**: toque mostra tooltip; legenda/eixo legíveis; gráfico de 1 dia com ponto.
- [ ] **Grids**: rolagem horizontal clara; USD/BRL não misturam.
- [ ] **Histórico Aave**: cartões com todos os campos, lucro/ROI visíveis.
- [ ] **Modais/formulários**: cabem na largura; botões no rodapé acessíveis.
- [ ] **Menu “mais”/navegação**: todas as seções alcançáveis.
- [ ] **Temas claro/escuro**: contraste legível nos mesmos pontos.
- [ ] **Privacidade**: borra sem quebrar o layout.

## Critério de fechamento
- [ ] PC e celular executados com dados fictícios e versão registrada.
- [ ] Nenhum item P0/P1 aberto sem descrição no arquivo de problemas.
- [ ] Prints/evidências da rodada (sem dado real).
- [ ] Link de teste fechado e notificações de teste desligadas.

## Gráficos e celular (4.6.22)
- Eixo X com meses/datas distribuídos sem sobreposição em histórico longo e no recorte de 30 dias; primeiro e último rótulos presentes e inteiros na miniatura de patrimônio.
- Cotação ao vivo a cada 120s atualiza os valores no lugar, sem redesenhar a tela.
- No gráfico BTC × preço médio expandido com a régua ligada, hover/clique numa bolinha mostra o resumo e abre o mês (a bolinha manda mais que a régua).
- No celular (~390px), todas as abas de Configurações aparecem inteiras, sem corte lateral.
