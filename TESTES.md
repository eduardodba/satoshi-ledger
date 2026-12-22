# Roteiro de testes completo — Satoshi Ledger

**Atualizado em:** 16/12/2026
**Versão alvo:** 4.6.48
**Fonte:** `TESTES.md` e `docs/roteiro-testes-*.md` do repositório https://github.com/eduardodba/satoshi-ledger.
**Uso:** roteiro de execução em ambiente de teste, somente com dados fictícios. Este arquivo é o roteiro; ele não afirma que os testes foram executados.
**Foco:** problemas de lógica — valor errado ou duplicado, validação faltando, resultado seriamente errado, filtro quebrado — e layout quebrado/invasão de campo no PC e no celular. Miudeza e performance só entram quando travarem o uso ou distorcerem resultado.

**Roteiros rápidos (PC e celular):**
- [Design/Layout](docs/roteiro-testes-design.md) — header, cards, DCA, gráficos, grids, histórico, modais, temas e celular.
- [Funcionalidades](docs/roteiro-testes-funcionalidades.md) — movimentações, filtros, personalizado, DCA, fiscal, Aave, backup e acesso.

> **Exclusões expressas deste roteiro**
> - **Não validar o conteúdo do backup** (não abrir/conferir o interior do zip). Backup entra só como existência de pasta/arquivo, data, retenção e falha não mascarada como sucesso.
> - **Não reabrir as imagens conhecidas do GitHub.** A checagem de dados pessoais vale para código, documentos e imagens novas/atuais do repositório, sem repetir o achado já conhecido.

---

## 0. Regras da rodada

### 0.1 Segurança e ambiente

1. Testar **somente no ambiente/projeto de teste**, com dados fictícios gerados para a rodada. Nunca cadastrar, editar, mover ou testar nada no dashboard oficial.
2. Antes de começar, registrar: versão instalada na tela, commit/origem do código, data/hora, navegador/aparelho, largura de tela e estado inicial (fixture). Se a versão instalada não for a esperada, parar e registrar — não abrir defeito contra versão errada.
3. Confirmar que o link de teste está com acesso restrito ao dono. Se for aberto temporariamente para teste no celular, fechar de novo ao final, recarregar e confirmar fechado.
4. Não usar nome, e-mail, endereço de carteira, token, chat ID nem valor real em nenhum cadastro, print ou relatório da rodada.
5. Ao final, restaurar os dados fictícios de teste ao estado combinado e anotar o que ficou cadastrado.

### 0.2 Prioridades

| Código | Significado |
|---|---|
| **P0** | Crítico: valor/resultado errado, duplicação, perda de dado, filtro errado, validação que deixa gravar o impossível, privacidade/dado pessoal exposto |
| **P1** | Importante: fluxo quebrado, layout com invasão/corte, relatório incoerente |
| **P2** | Cosmético ou raro; registrar sem bloquear |

### 0.3 Fixtures fictícias (usar uma por rodada, sem misturar sem registrar)

**Fixture A — vazio:** sem movimentações, sem caixa, sem Aave, sem fiscal.

**Fixture B — compra/venda (um investidor)**
- Compra 1: 0,02000000 BTC · US$ 1.000,00 · preço US$ 50.000,00 · origem Novo · Investidor Teste A
- Compra 2: 0,01000000 BTC · US$ 600,00 · preço US$ 60.000,00 · origem Novo · Investidor Teste A
- Venda 1: 0,00500000 BTC · US$ 400,00 · preço US$ 80.000,00 · Investidor Teste A
- Esperado após as compras: posição 0,03000000 BTC · custo US$ 1.600,00 · PM US$ 53.333,33
- Esperado após a venda: custo removido US$ 266,67 · realizado US$ 133,33 · posição 0,02500000 BTC · custo US$ 1.333,33 · PM US$ 53.333,33 · caixa US$ 400,00

**Fixture C — dois investidores (custo sem rateio)**
- Teste A: compra 0,02000000 BTC · US$ 1.000,00 · preço US$ 50.000,00
- Teste B: compra 0,01000000 BTC · US$ 600,00 · preço US$ 60.000,00
- Teste B: venda 0,00500000 BTC · US$ 400,00 · preço US$ 80.000,00
- Esperado Teste B: realizado US$ 100,00 · posição 0,00500000 BTC · custo US$ 300,00 · PM US$ 60.000,00
- Esperado Teste A: intacto (0,02000000 BTC · custo US$ 1.000,00 · PM US$ 50.000,00)
- Esperado Todos: posição 0,02500000 BTC · custo US$ 1.300,00 · PM US$ 52.000,00 · caixa US$ 400,00

**Fixture D — caixa e caixa especial**
- Caixa normal US$ 1.000,00; caixa especial US$ 200,00 reservado dele ou conforme a regra da tela (registrar a regra observada)
- Compra com caixa: 0,01000000 BTC · US$ 500,00 · origem Caixa
- Compra com especial: 0,00200000 BTC · US$ 100,00 · origem Especial

**Fixture E — Aave**
- Lote saldo novo: 0,01000000 BTC · US$ 500,00 · cotação US$ 50.000,00
- Principal/dívida fictícios: US$ 100,00 (e, no teste de soma do histórico, dois valores distintos: US$ 100,00 e US$ 101,00 — total esperado US$ 201,00)
- Taxa fictícia conhecida, registrada na rodada, para conferir o acúmulo por tempo decorrido

**Fixture F — fiscal**
- Compra marcada para reportar à Receita Federal: 0,01000000 BTC · US$ 500,00
- Compra não marcada: 0,00500000 BTC · US$ 300,00
- Compra só do caderno fiscal: 0,00200000 BTC · US$ 120,00

**Fixture G — volume:** histórico longo e muitas movimentações fictícias (compras, vendas, ajustes, caixa, Aave) para tabela, gráficos, filtros e carga. Registrar quantidades usadas.

### 0.4 Registro de cada teste

```
ID:
Versão instalada / origem do código:
Ambiente (PC/celular, largura, tema):
Fixture e estado inicial:
Passos executados:
Esperado:
Obtido:
Resultado: PASSOU / FALHOU (crítico ou layout) / BLOQUEADO / NÃO EXECUTADO
Evidência (print/vídeo da tela de teste):
```

### 0.5 Entregáveis da rodada

1. **Arquivo só de problemas** para ajuste: somente o que foi testado, como foi testado e o problema encontrado (críticos e de layout). Nada do que passou.
2. **Roteiro/documento de testes atualizado** com todos os testes, novos e antigos, e o resultado de cada um.
3. Se restar problema crítico, dizer isso de forma clara e direta, um item por vez, sem enterrar o crítico no meio de miudezas.

### 0.6 Regressões específicas da v3.6.0

Executar também a matriz rápida de `docs/roteiro-testes-design.md` e `docs/roteiro-testes-funcionalidades.md`.

| ID | Pri. | Cenário | Passos | Esperado |
|---|---|---|---|---|
| R-3.6.0-01 | P1 | Header não cobre seção | Rolar para baixo e para cima; usar o menu; abrir Meu DCA | Header recolhe ao descer e volta ao subir; título/valores não ficam sob ele; margem de 110px nas seções |
| R-3.6.0-02 | P1 | Capital alocado completo | Card com valor USD e BRL, inclusive valor grande | Rótulo/valor sem “…” e sem corte |
| R-3.6.0-03 | P1 | DCA sem texto grudado | Recarregar e abrir ciclo atual/anterior | Rótulo, valor e percentual em colunas separadas, com espaço |
| R-3.6.0-04 | P1 | Gráfico de 1 dia | Personalizado com a mesma data inicial/final | Patrimônio e custo desenham o ponto do dia |
| R-3.6.0-05 | P1 | Datas DD/MM/AAAA | Conferir cards, grids, DCA, Aave e datas nativas | Textos em DD/MM/AAAA; 1º/dez nunca vira 12/01 |
| R-3.6.0-06 | P1 | Excluir no tema claro | Confirmar exclusão de movimentação | Botão com contraste, “Excluindo…” e reabilitado ao final |
| R-3.6.0-07 | P1 | Histórico Aave no topo | Abrir, rolar até o fiscal, fechar e reabrir | Abre no topo; ROI inteiro/sticky à direita |
| R-3.6.0-08 | P1 | Personalizado no fullscreen | Gráfico em tela cheia → Personalizado | Modal acima do gráfico; Aplicar visível; refiltra sem fechar |
| R-3.6.0-09 | P0 | Patrimônio × custo = cards | Comparar último ponto do gráfico com hero e Capital alocado, com e sem Aave | Patrimônio = posição + caixa; custo = capital alocado; sem linha interna Aave duplicando |
| R-3.6.0-10 | P0 | DCA no spot da tela | Ciclo 2024 e 2028; conferir valor e percentual | Valor = BTC × spot atual; percentual = spot/PM − 1 |
| R-3.6.0-11 | P0 | Parcial não é fechamento | Liquidar 50% e abrir Histórico Aave | Linha Parcial com selo “parcial”; ciclo aberto; total só na linha Total |
| R-3.6.0-12 | P1 | Rodapé/Sobre/Novidades | Abrir Sobre e Novidades; conferir rodapé | Rodapé = Sobre = versão instalada; Novidades começa na atual |
| R-3.6.0-13 | P0 | Restaurar/excluir primeira tentativa | Restaurar colateral e excluir compra fiscal sem recarregar | Primeira tentativa conclui; se demorar, erro em 20s, botão livre e retry idempotente |
| R-3.6.1-01 | P1 | DCA histórico = card | Abrir ciclo 2024 encerrado e comparar card, legenda e último ponto do gráfico | Valor = BTC do ciclo × spot atual; legenda = card; origem caixa especial zero omitida; sem botão especial encerrado |
| R-3.6.2-01 | P0 | Realizado por investidor | Compra Teste B, editar, vender, excluir compra e venda; comparar com o estado inicial | Venda usa custo do Teste B; exclusão volta exatamente ao realizado inicial; Todos = soma dos investidores; sem resíduo |
| R-3.6.3-01 | P1 | Retroativa visível no grid | Compra BRL com data fora do filtro 30D e salvar | Grid muda para Tudo e mostra a linha sem trocar filtro manualmente; cards e grid coerentes |
| R-3.6.4-01 | P0 | Venda acima do saldo | Abrir venda sem investidor; preencher; tentar US$ 100.000 acima da posição; cancelar | Pede o investidor; bloqueia com “disponível X BTC / pedido Y BTC”; isenção não mostra R$ 0 falso; nada gravado |
| R-3.6.5-01 | P1 | DCA filtrado com aporte | Filtrar Teste B com um aporte no ciclo | DCA mostra o aporte, valor/PM e semana 1 (não zero/0) |
| R-3.6.5-02 | P1 | Bases de custo | Spot, LTH e PM próximos | Rótulos em até 3 faixas, sem sobreposição |
| R-3.6.6-01 | P1 | Meta sincronizada | Fazer compra, venda e Aave e olhar a meta | Centro, arco, faltante e percentual no valor final imediatamente; sem contagem atrasada |
| R-3.6.7-01 | P1 | Aave custo/próprio | Empréstimo existente 0,02 + novo 0,01; abrir e salvar | Saldo existente autopreenche custo BTC×PM; histórico mostra próprio 0,02/US$1.000 e novo 0,01/US$500 |
| R-3.6.8-01 | P1 | Edição na primeira tentativa | Editar compra Teste B de US$12 para US$14 e salvar | Modal fecha na primeira tentativa, valor 14 aparece, sem espera >30s; se lock ocupado, erro claro em 5s |
| R-3.6.9-01 | P1 | Layout PC | Temas claro/escuro e moedas USD/BRL nas seções | Fiscal Aave recolhido sem duplicar; caixa especial rotulado (ciclo/disponível); subtextos inteiros; PM uma vez no hero; fluxo mensal e especial em R$ no BRL |
| R-3.7.0-01 | P1 | Retroativa e investidor no grid | Compra BRL 11/11 R$3.000 câmbio 5; conferir grid30D, filtro e recarregar | Investidor padrão = único existente (não Principal); linha visível em Todos/Tudo; investidor vazio bloqueado |
| R-3.7.1-01 | P1 | Grid 30D pela operação | Compra 11/11/2026; clicar 30D em 12/12/2026; testar 10/11 | 11/11 aparece no 30D; 10/11 fica fora; contador e linha coerentes; range exibido |
| R-3.7.2-01 | P1 | DCA filtrado com venda | Teste B: compra US$14 e venda US$6 no mesmo dia; filtrar Teste B | DCA mostra o aporte de US$14 e a semana; a venda não zera; excluir a venda não muda o DCA |
| R-3.7.3-01 | P1 | Aave histórico próprio | Empréstimo existente 0,02 + novo 0,01; abrir Histórico | BTC/Aporte saldo existente = 0,02/US$1.000; BTC/novo = 0,01/US$500; próprio não inclui o novo |
| R-3.7.4-01 | P1 | Aave sem duplicar | Abrir Aave sem empréstimo e Histórico no PC | Título/?/Histórico aparecem uma vez; histórico sem rolagem lateral e ROI inteiro; header não cobre DCA ao rolar |
| R-3.7.5-01 | P0 | Aave lucro/ROI total | Ciclo existente 0,02 + novo 0,01; conferir histórico | Lucro = equity + pago − aporte total; ROI sobre total; coluna Aporte total visível; consistente com equity |
| R-3.7.6-01 | P1 | DCA2024 gráfico | Abrir ciclo 2024 encerrado; comparar card, legenda e último ponto | Último ponto = card (BTC × spot); legenda igual; curva não cai para zero |
| R-3.7.7-01 | P1 | DCA filtrado no fullscreen | Filtrar Teste B, abrir gráfico do DCA em tela cheia | Curva e pontos do ciclo filtrado aparecem; último ponto = card; não zera |
| R-3.7.8-01 | P1 | DCA filtrado escala | Teste B US$14; olhar gráfico pequeno | Eixo Y no valor do ciclo (não consolidado); pontos/curva visíveis; tooltip 14 |
| R-3.7.9-01 | P1 | DCA filtrado eixo/pontos | Teste B 1 aporte US$14; olhar gráfico pequeno | Eixo Y visível 0–20; Aportado losango e Valor círculo distintos; ponto não na borda; área legível |
| R-3.8.0-01 | P1 | Vendas no mês maior × todos | Vendas de Dez com 2 investidores; abrir tooltip do card | Card = maior investidor; tooltip mostra IRPF/Aave do maior e o total de todos; parcelas explicadas |
| R-3.8.1-01 | P1 | Clique na movimentação | Clicar na linha de uma compra/venda no histórico | Abre o modal de edição com a linha certa; botões editar/excluir mantêm ação |
| R-3.8.2-01 | P1 | Histórico Aave ordenado | Abrir histórico com vários ciclos; buscar data/investidor | Mais recente primeiro; ciclo atual com tag/destaque; busca filtra; atual sem parcial mostra barra |
| R-3.8.3-01 | P1 | Histórico Aave recente/busca | 2 linhas em 12/12: 1.639,55 antes de 1.615,26; digitar 1,615.26 | Recente 1.615,26 no topo com selo; busca filtra no primeiro caractere e aceita vírgula |
| R-3.8.4-01 | P1 | Grid sem dominar Aave | Abrir 30D com muitos supply/loan Aave | Filtro padrão Comuns mostra compra/venda comum; contador avisa Aave oculto; Todas traz Aave |
| R-3.8.5-01 | P1 | Toast pós-salvar | Compra caixa especial com filtro de operação “Saldo novo”; salvar | Toast diz filtro de operação (caixa especial), não Tudo/Todos; período 30D intacto; linha visível |
| R-3.8.6-01 | P1 | Fiscal placeholder/aviso | Nova compra fiscal US$50 com 1 investidor; salvar; lixeira | Investidor preenchido; aviso fiscal não altera grid/cards/saldo/PM; lixeira fiscal-only diz Excluir; ledger diz Ocultar |
| R-3.8.7-01 | P1 | Venda acima do saldo | Venda US$100.000 com saldo pequeno; salvar | Um erro só no modal (sem toast duplicado); câmbio automático rotulado automático; nada gravado |
| R-3.8.8-01 | P1 | Gráfico Tudo/LTH-SPOT | Patrimônio×custo Tudo com grande amplitude; olhar bases on-chain | Eixo log/legível com ≤6 ticks; LTH/SPOT separados sem rótulos apertados |
| R-3.8.9-01 | P2 | Header rótulos/ciclo | Header PC; abrir Meu DCA no ciclo 2028 | Privacidade/Tema/Fiscal com rótulo; picker mostra janela 2026–2027 e explica halving × aportes |
| R-3.9.0-01 | P2 | Ajustes do header/grid/bases | Grid em Todas; header sem nomes; bases de custo | Grid abre em Todas; contador e “Δ acima do spot” ausentes; LTH/SPOT não cobrem o título; ícones só com tooltip |
| R-3.9.1-01 | P1 | Patrimônio sem pico final | Período Tudo com caixa atual diferente do acumulado | Curva suave, último ponto = card, sem degrau vertical no fim; eixo legível |
| R-3.9.2-01 | P2 | Caixas mais baixas | Card bases de custo e hero do topo no PC | Bases compactas, rótulos sem sobrepor o título; hero/meta um pouco mais baixos sem cortar valores |
| R-3.9.3-01 | P2 | Ajustes finais do card | Caixa especial zerada; mês sem fluxo; card de bases | Sem traço verde no caixa especial; “Sem fluxo” ausente; seletor do DCA à direita; bases 202px e sem sobreposição |
| R-3.9.4-01 | P1 | Seis ajustes de leitura | Teste C US$41; DCA2024; Performance Tudo; histórico Aave; ajuda | Eixo do DCA ≥50 (card41), DCA2024 último=card; log no patrimônio e bolhas separadas; ROI inteiro; ajuda completa; bases sem sobreposição |
| R-3.9.5-01 | P1 | DCA contínuo/Tudo/PARCIAL | DCA2024; Performance Tudo com zeros; parcial no histórico | Série do DCA sem queda vertical, último=card; log no Tudo; selo PARCIAL no Tipo e ROI inteiro |
| R-3.9.6-01 | P1 | DCA2024 só ciclo/eixo | Ciclo 2024 no Meu DCA; conferir série e eixo | Último=card (US$1.810,56), sem ponto fora do ciclo, eixo ~4.040 (não 10k), sem queda vertical |
| R-3.9.7-01 | P0 | Sincronização Aave/BTC | Cadastrar, remover lote, restaurar colateral e ajuste BTC; conferir meta/cards na hora | Cards/meta refletem a resposta sem reload; equity do lote removido some; posição restaurada/ajustada aparece imediatamente |
| R-3.9.8-01 | P1 | Parciais Aave principal/juros | Dívida253,75, parciais101,50 e52,25; abrir histórico | Principal pago100 e51,48; juros1,50 e0,77; pago total101,50 e52,25; restante152,25 e100; cada linha fecha |
| R-3.9.9-01 | P0 | Liquidação sem IRPF | Ciclo total sem reportar; conferir Vendas do mês/limite | Venda Aave fica fora (não soma R$1.051,32); com reportar=true entra uma vez; aviso de limite só com true |
| R-4.0.0-01 | P1 | Fiscal investidor/clique | Nova compra fiscal com 2 investidores; apagar investidor e salvar; abrir Fiscal | Investidor real pré-selecionado; vazio mostra erro inline no campo; Fiscal abre no 1º clique; salva na 1ª tentativa |
| R-4.0.2-01 | P0 | Primeira parcial e Total | Principal210, dívida213,15; parciais73,15+60 e total80 | 1ª principal≈72,07+juros1,08=73,15; 2ª59,11+0,89=60; Total78,82+1,18=80; restantes140/80/0; soma principal210, juros3,15, pago213,15 |
| R-4.0.3-01 | P0 | Total grava liquidação final | Principal240, dívida244,80; parciais84,80+70 e total90 | Parciais gravadas83,14/1,66 e68,63/1,37; Total88,23/1,77/90; soma240/4,80/244,80; reabrir não muda |
| R-4.0.4-01 | P1 | Patrimônio linear no celular | Performance 390/1440; queda recente; seletor Linear/Log | Linear por padrão, Y mínimo próximo ao menor (10% folga), queda visível, último=card; Log só ao escolher |
| R-4.0.5-01 | P1 | DCA filtrado fora da janela | Teste E compra hoje63, venda29; filtrar | Filtrado não conta aporte fora da janela (16/04–27/11); consolidado igual; semana0/— |
| R-4.0.6-01 | P1 | Meta sem transitório | Salvar empréstimo existente0,021+novo0,011 | Loading até refresh; meta/posição aparecem já assentadas (0,8953/0,869998), sem 0,9163/0,890998 intermediário |
| R-4.0.7-01 | P1 | Total antigo zerado | Abrir ciclo antigo antes de4.0.3 com Total0 e parciais | Total recalculado por parciais+parcela final (≈240/4,80/244,80); sem dados, selo legado |
| R-4.0.8-01 | P2 | Patrimônio linear sem piso | Performance 390/1440 com período positivo | Y mínimo ≥0 (sem -9,8k), só seletor Linear, último=card |
| R-4.0.9-01 | P3 | Gauges Health/LTV | Aave no PC390/1440 | Números com o mesmo tamanho (20–23px); % do LTV menor; nenhum texto toca a borda do arco |
| R-4.1.0-01 | P2 | Gauges alinhados/Performance | Aave PC; seção Performance | Health/LTV com valores na mesma altura; subtextos “Posição + caixa…” e “Entradas e saídas…” ausentes |
| R-4.1.1-01 | P3 | Eixo X mm/aaaa | Patrimônio×custo e BTC×PM inline/full | Todos os rótulos do eixo X em MM/AAAA; sem dia nem ISO |
| R-4.1.2-01 | P2 | Eixo X termina no mês atual | Performance com histórico até12/2026 | Último rótulo do patrimônio = 12/2026, alinhado ao BTC×PM; não para em05/2026 |
| R-4.1.3-01 | P2 | Eixo Y redondo/legenda DCA | Performance e Meu DCA | Y em passos redondos (0,20k…120k), sem108,1k; legenda do DCA com traços/texto neutro e sem seleção |
| R-4.2.0-01 | P1 | Backup/restore nas Configurações | Configurações → Backup e restauração | Lista backups da pasta, valida com relatório, restaura com confirmação; backup pontual na pasta escolhida; automáticos seguem na pasta Backup |
| R-4.3.1-01 | P2 | Pontos dentro da linha | Régua de bases de custo com LTH/Spot e PM200/STH próximos | Todos os pontos dentro da linha; rótulos acima/abaixo sem sobreposição; próximos com dois pontos pequenos |
| R-4.3.2-01 | P0 | Backup sem timeout | Configurações → Backup e restauração | Aba abre em poucos segundos, mostra pasta automática/projeto e backups; sem os 45s |
| R-4.3.3-01 | P1 | Backup destino e restore por seleção | Configurações → Backup | Backup na pasta padrão ou escolhida em janela; restore seleciona o zip no dropdown, valida e restaura o selecionado |
| R-4.3.4-01 | P2 | Respiro bases de custo/legenda DCA | Régua com Spot×LTH próximos; legenda Aportado/Valor | Título com ≥25px do rótulo; pontos próximos afastados; legenda DCA cinza, sem fundo e sem seleção |
| R-4.3.5-01 | P2 | Restore padrão/validação dark | Configurações → Backup → Restaurar | Origem abre em Backup automática e lista todos os zips; validação em dark com checks/avisos |
| R-4.3.6-01 | P2 | Cluster custo/barra empréstimo | Spot×LTH a0,1%; barra Aave | Um marcador com os dois valores; barra do empréstimo com rótulos abaixo e ponto “hoje” igual aos demais |
| R-4.3.7-01 | P2 | Layout Backup e próximos | Configurações; Spot×LTH | Um rótulo acima e outro abaixo; Backup em 2 colunas |
| R-4.3.8-01 | P3 | Espaçamento/campos do backup | Configurações → Backup | Modal900, colunas com respiro, select sem corte, nome completo abaixo, botão38px |
| R-4.4.0-01 | P2 | Hastes da régua | Bases de custo com Spot×LTH próximos | Sem linha comprida do “agora”; hastes de 14px; um rótulo acima e outro abaixo; título com ≥25px |
| R-4.4.1-01 | P3 | Backup limpo | Configurações → Backup | Sem “Destino/Origem/Trocar”, sem nome repetido abaixo do select e sem a frase “Escolha uma versão acima…” |
| R-4.4.3-01 | P2 | Grid Aave em uma linha | Editar empréstimo com vários aportes | Data/BTC/Custo/Cotação/Investidor/Origem/Editar/Excluir na mesma linha; sem linha extra de prévia |
| R-4.4.4-01 | P2 | Validação sem falso erro | Validar backup sem planilha.xlsx | Relatório verde “íntegro”, sem caixa âmbar; Planilha aparece como opcional/não incluída; restore liberado |

| R-4.6.22-01 | P0 | Parcial Aave não ressuscita BTC | Empréstimo Aave: quitar parte (parcial) vendendo BTC | Carteira/patrimônio contam só o restante; o BTC vendido não volta; ledger antigo já sincronizado é reparado ao abrir |
| R-4.6.22-02 | P0 | Backup e restauração completos | Configurações → Backup: gerar e restaurar | Backup valida e restaura todos os arquivos, inclusive o histórico mensal |
| R-4.6.22-03 | P1 | Segurança sem falso "Somente eu" | Publicação acessível a qualquer pessoa com o link | Aba Segurança mostra o aviso de acesso amplo, nunca "Somente eu" |
| R-4.6.22-04 | P1 | Desfazer na aba Atualizações | Após atualizar (inclusive publicação sem versões numeradas) | Botão Desfazer visível na aba e volta à versão anterior |
| R-4.6.22-05 | P1 | Acesso conferido antes da troca | Atualizar com acesso "Somente eu" | Acesso continua "Somente eu" ao final; troca de acesso no meio reprova a atualização |
| R-4.6.22-06 | P2 | Abas de Configurações no celular | Celular ~390px, abrir Configurações | Todas as abas (Notificações, Segurança…) inteiras, sem corte lateral |
| R-4.6.22-07 | P2 | Eixo X distribuído | Patrimônio×custo e BTC×PM em histórico longo e recorte de 30 dias | Vários meses/datas distribuídos sem sobreposição; primeiro e último presentes; último rótulo inteiro na miniatura |
| R-4.6.22-08 | P2 | Cotação a cada 120s | Deixar o dashboard aberto 3+ minutos | Valores atualizam no lugar, sem redesenhar a tela nem piscar |
| R-4.6.22-09 | P2 | Bolinha manda mais que a régua | Gráfico BTC×PM expandido, régua ligada: hover/clique numa bolinha | Resumo da bolinha aparece e o clique abre o mês; a régua não rouba o clique |
| R-4.6.22-10 | P2 | Valor com letras | Nova movimentação com valor "abc" | Mensagem específica do campo ("Valor: Use apenas números…"), não a de faixa |
| R-4.6.22-11 | P1 | SLCore: pin real e migração | Configurações → Atualizações em projeto clássico e em SLCore | Modelo e pin lidos do projeto; migração assistida conclui e o recarregamento abre o dashboard direto |
| R-4.6.22-12 | P2 | Novidades do CHANGELOG | Sobre → Novidades | Lista espelha o CHANGELOG público (topo = versão mais recente), sem pular versões |
| R-4.6.24-01 | P0 | Backup no SLCore | Dashboard SLCore: Configurações → Backup, fazer backup agora e restaurar | Backup conclui sem "código incompleto"; restaura os dados; backup antigo (clássico) continua restaurável |
| R-4.6.24-02 | P1 | Aviso de falha sem spam | Job com a mesma falha por vários dias | Telegram avisa uma vez; só repete se a falha mudar ou após 3 dias; recuperação limpa o aviso |
| R-4.6.24-03 | P1 | Atualizar sem página em branco | Aba Atualizações → Atualizar agora; concluir e fechar no X | Janela do atualizador abre direto; ao fechar, o dashboard carrega sozinho na versão nova |
| R-4.6.24-04 | P2 | Caixa de versões e botão | Aba Atualizações com versão nova | Caixa "Você está em → Nova versão" elegante, botão em destaque, última verificação no canto direito |
| R-4.6.24-06 | Pré-aquecimento persiste execução (write-back 591) | teste-591 | Executar agora → verde permanece; gatilho horário registra; status = última execução real |
| R-4.6.24-07 | Cards de backup alinhados (592) | teste-592 | Espaços verticais iguais; alturas de controles iguais |
| R-4.6.24-08 | Desfazer dinâmico (593) | teste-593 | Botão "Voltar para a versão X.Y.Z" com versão anterior real |
| R-4.6.24-05 | P2 | Seletor de restauração | Configurações → Backup → Restaurar | Cada opção mostra só o nome do backup, inteiro, sem corte |
| R-4.6.24-09 | P2 | Mês sem destaque ao abrir (594) | Abrir o dashboard e ir à Rentabilidade mensal; depois clicar num mês | Nenhum mês com borda de seleção ao abrir; clicar destaca só o mês clicado |
| R-4.6.24-10 | P1 | Backup: última execução e aviso 1×/dia (595) | Backup falha, depois "Executar agora" com sucesso; repetir falha no mesmo dia | Após o sucesso o card fica Ativo (sem "Falhas intermitentes"); falha nova no mesmo dia não gera segundo aviso; no dia seguinte, um aviso |
| R-4.6.29-01 | P0 | Conclusão sem página branca (610) | Atualizar pela aba e esperar sem clicar; repetir com rede lenta | Tela "Versão atualizada" com logo e botão "Recarregar o dashboard"; recarrega sozinha só após confirmar a versão nova; nunca página branca/erro |
| R-4.6.29-02 | P1 | Conclusão com confirmação lenta (610) | Atualizar e aguardar a confirmação demorar | Tela estável com botão manual e "Continuar aguardando"; nenhum reload forçado por tempo |
| R-4.6.29-03 | P2 | Textos do carregamento (611) | Abrir o dashboard (primeira abertura) | Mensagens por etapa ("Carregando seu painel…", "Buscando cotações…", "Organizando seus números…"); sem "servidor acordando" |
| R-4.6.29-04 | P1 | Aba Atualizações rápida (612) | Abrir Configurações → Atualizações | Versão instalada aparece na hora com "Verificando se há versão nova…"; o estado final substitui ao concluir; "Verificar atualizações" força a busca fresca |
| R-4.6.32-01 | P1 | Links do GitHub no endereço atual (622) | Abrir Sobre → Código que está rodando e clicar nos links (manifesto, release, código) | Todos abrem em github.com/eduardodba/satoshi-ledger, sem o nome antigo do repositório |
| R-4.6.32-02 | P0 | Verificação de atualização pelo endereço novo (622) | Tocar em Verificar atualizações com uma versão nova publicada | A verificação encontra a versão nova pelo manifesto no endereço atual e a faixa aparece |
| R-4.6.32-03 | P1 | Backup com código da versão (622) | Criar backup e conferir o pacote gerado | O backup conclui e o código de referência vem do endereço atual do repositório |
| R-4.6.34-01 | P0 | Madrugada conclui sozinha (636) | Com a chavinha ligada e versão nova aprovada, deixar o gatilho da madrugada rodar sem nenhum clique | O dashboard acorda na versão nova (pin sobe), com backup antes e volta automática se a conferência falhar |
| R-4.6.34-02 | P0 | Madrugada sem API no projeto (637) | Projeto do usuário sem a Apps Script API ligada no Google Cloud dele | A troca acontece pelo atualizador hospedado, sem exigir ajuste de Google Cloud do usuário |
| R-4.6.34-03 | P0 | Falha da madrugada visível (638) | Forçar uma falha da atualização de madrugada e abrir o dashboard | A faixa mostra o motivo em linguagem simples com Atualizar agora; a aba Atualizações também registra a falha |
| R-4.6.34-04 | P1 | Adiar da faixa de falha (638) | Tocar em Adiar 24h na faixa de falha e reabrir | A faixa some por 24h; uma falha nova volta a aparecer na hora |
| R-4.6.34-05 | P0 | Atualiza assim que sair (640) | Com a chavinha ligada, publicar uma versão nova e esperar sem clicar | Em até 15 minutos o dashboard sobe sozinho para a versão nova; sem versão nova, nada é gravado |
| R-4.6.33-01 | P0 | Editar agenda de gatilho (627) | Em Automações, Editar o Snapshot diário para outro horário e salvar | O gatilho é recriado no novo horário; a agenda mostrada reflete o horário salvo |
| R-4.6.33-02 | P0 | Ligar/desligar gatilho (627) | Desligar um gatilho pela chavinha e religar | Desligado some o gatilho e o status mostra Desligado sem aviso de falha; religado volta a executar |
| R-4.6.33-03 | P1 | Histórico de 2 dias (632) | Tocar em Ver histórico em Automações | Aparecem as execuções dos últimos 2 dias com status e horário; tocar de novo recolhe |
| R-4.6.33-04 | P1 | Faixas renovadas (630) | Com versão nova disponível e com compartilhamento de risco | As faixas mostram selo, título, linha de apoio e botões em pílula; Restringir agora leva à correção |
| R-4.6.33-05 | P1 | Respiro e legibilidade (624/625/626/631) | Abrir Rentabilidade mensal, Atualizações e Notificações | Mês/ano em branco no tema escuro; subtítulo sem invadir o X; textos afastados das bordas |
| R-4.6.33-06 | P1 | Modal de pasta do Drive (628) | Abrir Escolher pasta do Drive na aba Backup | Busca, lista com rolagem e campo de link alinhados; estados de carregando/vazio claros |
| R-4.6.33-07 | P0 | Faixas empilhadas (633) | Com versão nova disponível e compartilhamento de risco ao mesmo tempo | As duas faixas aparecem juntas: compartilhamento no topo, nova versão logo abaixo, sem sobrepor; Adiar 24h de uma não esconde a outra |
| R-4.6.33-08 | P0 | Toggles escondem as faixas (634/635) | Desligar e religar "Alertas de nova versão" e "Alertas de compartilhamento e segurança" em Notificações | Desligar esconde a faixa na hora e ela não volta enquanto estiver desligada; religar traz de volta se a condição existir |
| R-4.6.33-09 | P1 | Faixas no celular (635) | Abrir o dashboard em 390px com as duas faixas visíveis | Texto legível sem corte, botões tocáveis empilhados 2 por linha, sem rolagem horizontal |
| R-4.6.31-01 | P1 | Texto da tela de conclusão (619) | Atualizar pela página e observar a tela final | Título "Versão atualizada", texto só "A atualização finalizada.", botão "Recarregar o dashboard" e link de apoio; sem frase de confirmação quebrando linha |
| R-4.6.31-02 | P1 | Timeout sem texto longo (619) | Simular confirmação demorada/que não responde após atualizar | A tela continua estável só com "A atualização finalizada.", botões Recarregar e Continuar aguardando e o link; sem página branca |
| R-4.6.31-03 | P0 | Recarga automática preservada (619/610) | Atualizar e esperar sem clicar; depois repetir com a confirmação demorando | Com a versão nova no ar, o dashboard recarrega sozinho; esperando sem clicar, nunca cai em página branca |
| R-4.6.30-01 | P0 | Monitor agendado em modo real (614) | Com um job com problema (ex.: Snapshot sem executar), aguardar o ciclo horário do monitor; conferir a caixa de entrada na hora seguinte | Um único aviso real, sem "[TESTE]" no assunto; na hora seguinte, nenhum aviso repetido da mesma falha |
| R-4.6.30-02 | P1 | Botão de teste continua teste (614) | Enviar o teste de falha em automação com um job com problema | O aviso de teste chega com "[TESTE]"; o aviso real da falha continua podendo chegar depois (o teste não bloqueia) |
| R-4.6.30-03 | P1 | Dedup do monitor preservado (614/582/595) | Manter a mesma falha por mais de um dia; depois mudar a falha; recuperar e recair | A mesma falha não repete (backup no máximo 1×/dia; as demais só se mudarem ou após 3 dias); falha nova ou recaída após recuperação avisa na hora |
| R-4.6.25-01 | P1 | Recaída após recuperação avisa na hora (596) | Job único falha, recupera (monitor sem problemas) e recai com a mesma falha em menos de 3 dias | A recaída gera aviso novo na hora; falha contínua sem recuperação continua silenciada por 3 dias; backup mantém o teto de 1 aviso/dia |
| R-4.6.25-02 | P1 | Segurança e status isolados por usuário no SLCore (597) | Dois dashboards SLCore no mesmo pin: um "Somente eu", outro publicado para qualquer pessoa | Cada um mostra o próprio acesso (nunca o "Somente eu" do outro); o status de automações de um não aparece no outro |
| R-4.6.25-03 | P2 | Novidades sem salto de versão (598) | Sobre → Novidades; conferir a sequência 4.6.25 → 4.6.18 | Topo é a 4.6.25; a 4.6.21 aparece como "versão nunca publicada" (consolidada na 4.6.22), sem salto sem explicação |
| R-4.6.26-01 | P1 | Botão Atualizar no SLCore abre o atualizador (599) | Dashboard SLCore pin 32 → Atualizações → Atualizar agora | O atualizador abre (sem o erro "Não consegui obter o endereço do atualizador") e conclui em "Atualizado com sucesso" |
| R-4.6.26-02 | P1 | Atualização automática de madrugada (600) | Chavinha ligada, versão nova publicada; aguardar o gatilho das 03:17 (ou executar o handler no editor) | Dashboard acorda na versão nova sem clique e sem aviso; "Voltar para a versão anterior" disponível; com a chavinha desligada, nada atualiza sozinho |
| R-4.6.26-03 | P2 | Verificar atualizações mostra a faixa (601) | Versão nova publicada; Configurações → Atualizações → Verificar atualizações | A faixa "Nova versão disponível" aparece no topo na hora, mesmo sem atualizar agora |
| R-4.6.28-01 | P1 | Chavinha visível já atualizado (603) | Dashboard na última versão → Configurações → Atualizações | A chavinha "Atualização automática" aparece (Ativada/Desativada), no mesmo formato das opções de Notificações |
| R-4.6.28-02 | P1 | Alternar a chavinha (603/600) | Desligar e religar a chavinha; recarregar o dashboard | O estado persiste; desligada remove o gatilho das 03:17, ligada recria; a verificação manual continua funcionando |
| R-4.6.28-03 | P2 | Chavinha com versão nova (603) | Versão nova publicada → Atualizações | A chavinha aparece junto do botão Atualizar agora e das novidades |

---

## 1. Preparação e baseline

| ID | Pri. | Cenário | Passos | Esperado |
|---|---|---|---|---|
| T-1.01 | P0 | Versão conferida | Abrir o dashboard de teste e anotar a versão exibida; comparar com a versão que deveria estar instalada | Versão registrada; se divergir, rodada para aqui |
| T-1.02 | P0 | Ambiente certo | Confirmar que é o projeto/planilha de teste e que os dados são fictícios | Nenhum dado real na tela |
| T-1.03 | P0 | Baseline | Anotar posição, custo, PM, caixa (normal/especial), patrimônio, meta, DCA, Aave, fiscal e últimos dias do histórico | Baseline registrado para comparar depois de cada cadastro/edição/exclusão |
| T-1.04 | P1 | Estado vazio | Fixture A: abrir todas as seções | Sem NaN, erro, divisão por zero nem gráfico quebrado; valores zerados coerentes |
| T-1.05 | P1 | Uma movimentação só | Fixture de 1 compra | PM, mensal, gráficos e DCA coerentes, sem erro |
| T-1.06 | P1 | Recarregar | Recarregar a página após o baseline | Mesmos valores; nada some, duplica ou muda sozinho |

---

## 2. Cadastro de operação — compra e venda

| ID | Pri. | Cenário | Passos | Esperado |
|---|---|---|---|---|
| T-2.01 | P0 | Compra com dinheiro novo | Fixture A → cadastrar Compra 1 da Fixture B | Posição +0,02 BTC; custo +US$ 1.000; PM US$ 50.000; caixa inalterado; linha aparece em Movimentações; histórico do dia e do mês atualizados |
| T-2.02 | P0 | Segunda compra e PM | Cadastrar Compra 2 da Fixture B | Posição 0,03 BTC; custo US$ 1.600; PM US$ 53.333,33 em todos os lugares onde o PM aparece |
| T-2.03 | P0 | Venda com lucro | Cadastrar Venda 1 da Fixture B | Realizado US$ 133,33; caixa +US$ 400; posição 0,025 BTC; PM continua US$ 53.333,33 |
| T-2.04 | P0 | Venda com prejuízo | Vender abaixo do PM (fixture própria) | Realizado negativo correto; caixa recebe o valor da venda; PM não quebra nem vira negativo |
| T-2.05 | P0 | Compra com caixa | Fixture D: compra origem Caixa US$ 500 | Caixa normal −US$ 500; posição/custo sobem; não entra como dinheiro novo/aporte |
| T-2.06 | P0 | Compra com caixa especial | Fixture D: compra origem Especial US$ 100 | Especial −US$ 100; caixa normal intacto; total do caixa coerente |
| T-2.07 | P0 | Venda maior que a posição | Tentar vender mais BTC do que o saldo do investidor | Bloqueia com aviso claro; nada gravado; posição nunca negativa |
| T-2.08 | P0 | Compra acima do caixa | Origem Caixa/Especial com valor maior que o disponível | Bloqueia informando o disponível; nada gravado |
| T-2.09 | P0 | Compra retroativa | Cadastrar compra com data antiga (ex.: 30 dias e 1 ano atrás) | Histórico recalculado do dia da compra em diante; dias anteriores intactos; PM/patrimônio do período coerentes; sem linha duplicada |
| T-2.10 | P0 | Venda retroativa | Cadastrar venda em data passada com saldo na época | Realizado, caixa e históricos recalculados da data em diante; sem saldo negativo em nenhum dia |
| T-2.11 | P0 | Ajuste de BTC | Ajuste de quantidade (ex.: +0,00010000 BTC) | Só a quantidade muda; custo/PM preservados conforme a regra da tela; caixa inalterado; não conta como compra no DCA/fiscal |
| T-2.12 | P0 | Ajuste de caixa | Ajuste de caixa para cima e para baixo | Só o caixa muda; posição/PM/histórico de BTC intactos; ajuste negativo impossível bloqueado |
| T-2.13 | P1 | Operação só Compra/Venda | Abrir nova movimentação | Seletor mostra apenas Compra e Venda (ajustes nos seus próprios fluxos, se existirem) |
| T-2.14 | P0 | Duplo clique / retry | Clicar duas vezes em Salvar; simular demora/timeout e repetir o mesmo salvamento | Um único registro; sem duplicar compra/venda; mensagem coerente |
| T-2.15 | P0 | Retry com valor corrigido | Repetir salvamento após timeout mudando o valor | Não ignora silenciosamente nem duplica: pede recarregar/confirmação clara |
| T-2.16 | P1 | Arredondamento | Valores com 8 casas de BTC e centavos | Quantidade com 8 casas; dinheiro com 2 casas; sem diferença visível entre tela, histórico e relatório |
| T-2.17 | P1 | Datas-limite | 29/02 em ano bissexto, 31/01, 01/01, 31/12, fim do dia | Data gravada sem deslocar de dia/mês; histórico no mês certo |
| T-2.18 | P0 | PM da tela × PM do histórico diário | Após cadastros de hoje e retroativos, comparar o PM do dashboard com o PM gravado no histórico diário do mesmo dia | PM da tela = PM do histórico diário; divergência é problema crítico |
| T-2.19 | P0 | Patrimônio inclui caixa | Posição conhecida + caixa conhecido | Patrimônio = posição a mercado + caixa, em USD e em BRL; gráfico de patrimônio reflete o mesmo |
| T-2.20 | P1 | Sem sincronização eterna | Salvar compra/venda e observar a tela | Tela reflete o cadastro sem ficar presa em “sincronizando”; toast e valores coerentes sem precisar recarregar |

---

## 3. Aportes de investidores diferentes

| ID | Pri. | Cenário | Passos | Esperado |
|---|---|---|---|---|
| T-3.01 | P0 | Dois investidores | Cadastrar a Fixture C | Cada investidor com posição, custo, PM, aportado e lucro só dele |
| T-3.02 | P0 | Custo sem rateio | Vender parcialmente só do Teste B (Fixture C) | Realizado/PM do B usam só o custo do B; A intacto; nenhum rateio do custo entre investidores |
| T-3.03 | P0 | Todos = soma | Alternar Todos / Teste A / Teste B | Todos é a soma exata dos dois em posição, custo, caixa exibido, patrimônio e meta — ou a regra diferente está escrita na tela e é coerente |
| T-3.04 | P0 | Caixa na visão filtrada | Filtrar por investidor sem caixa próprio havendo caixa global | Patrimônio/meta filtrados não apresentam o caixa global como se fosse do investidor, salvo regra explícita e coerente na tela |
| T-3.05 | P0 | Ajuste filtrado | Filtrar um investidor e ajustar BTC/caixa dele; voltar a Todos | Só o investidor filtrado muda; os demais intactos após recarregar |
| T-3.06 | P0 | DCA por investidor | Alternar investidor no Meu DCA | Ciclos, aportes, semanas, alvo de venda e gráfico usam só os dados do investidor selecionado |
| T-3.07 | P0 | Fiscal por investidor | Alternar investidor com vendas marcadas dos dois | Relatório fiscal e medidor de vendas do mês seguem a regra exibida, sem misturar custo de um com venda do outro |
| T-3.08 | P0 | Aave por investidor | Investidor sem lotes Aave selecionado; depois o com lotes | Card Aave e pontos de colateral no gráfico só aparecem para quem tem empréstimo/lote |
| T-3.09 | P1 | Investidor novo | Cadastrar aporte com investidor novo fictício | Investidor passa a existir nos filtros; sem quebrar os existentes |
| T-3.10 | P1 | Nome longo/estranho | Investidor com nome longo e caracteres especiais (sem dado real) | Exibido como texto, sem quebrar layout nem executar nada |

---

## 4. Conversão dólar/real — cadastro em USD e em BRL

| ID | Pri. | Cenário | Passos | Esperado |
|---|---|---|---|---|
| T-4.01 | P0 | Compra em BRL | Compra R$ 5.000,00 · BTC a R$ 250.000,00 · dólar do dia R$ 5,00 | 0,02000000 BTC · custo US$ 1.000,00 · PM US$ 50.000,00; câmbio usado fica registrado/visível |
| T-4.02 | P0 | Compra em USD | Mesma compra cadastrada em USD (US$ 1.000 a US$ 50.000) | Mesmo resultado em BTC, custo e PM que a compra em BRL equivalente |
| T-4.03 | P0 | Venda em BRL | Vender em BRL com câmbio conhecido | Realizado, caixa e medidor de vendas do mês em BRL conferem com o câmbio da data da venda |
| T-4.04 | P0 | Venda em USD | Vender em USD | Conversão para BRL usa o câmbio da data, não o de hoje, onde o relatório é histórico |
| T-4.05 | P0 | Retroativa em BRL | Compra/venda em BRL com data passada | Usa o dólar daquele dia, nunca o dólar de hoje; custo em USD correto |
| T-4.06 | P0 | Alternar moeda da tela | Alternar exibição USD / BRL (e BTC, se houver) | Todos os cards, gráficos, PM, patrimônio, caixa e Aave convertem pela mesma cotação; nenhum valor fica na moeda anterior com rótulo novo |
| T-4.07 | P0 | Rótulo de moeda | Conferir cards, e-mails e relatórios com valores em USD e em BRL | Valor em dólar nunca rotulado como R$; valor em real nunca rotulado como US$; vendas do mês nunca “R$ 0,00” havendo venda |
| T-4.08 | P1 | Cotação indisponível | Simular falha da fonte de cotação (ambiente de teste) | Tela avisa que está usando valor de reserva/último conhecido; não grava preço de reserva como fechamento definitivo sem marca |
| T-4.09 | P1 | Digitação com vírgula | Digitar valores no formato brasileiro (ex.: 1.234,56) nos campos de valor/preço/dívida | Salva 1234,56 — nunca 1,23 nem 123456 |
| T-4.10 | P0 | Cálculo automático do cadastro | Preencher dois dos três campos (quantidade, preço/cotação, valor) onde houver cálculo automático | O terceiro completa certo; editar um recalcula sem apagar o que foi digitado nem trocar a cotação sozinho |

---

## 5. Empréstimo Aave — cadastro, dívida, liquidação parcial/total e histórico

### 5.1 Cadastro e lotes

| ID | Pri. | Cenário | Passos | Esperado |
|---|---|---|---|---|
| T-5.01 | P0 | Cadastrar empréstimo | Fixture E: 1 lote saldo novo + principal/dívida | Card aparece com colateral, dívida, health factor, LTV e preço de liquidação coerentes com o cálculo manual |
| T-5.02 | P0 | Adicionar lote | Adicionar 2º lote (outra data/valor/investidor) | Totais de colateral e custo somam os lotes; lote aparece na lista e, quando for o caso, no histórico de movimentações com selo próprio |
| T-5.03 | P0 | Origem saldo novo | Lote “saldo novo” | Não entra no saldo das movimentações nem duplica BTC na posição/meta além da regra do equity (T-5.20) |
| T-5.04 | P0 | Origem saldo existente (tirar das movimentações) | Lote tirando BTC do saldo do investidor | Saldo das movimentações cai na mesma quantidade; par saída/entrada criado; PM, vendas, fiscal e isenção sem distorção; sem duplicar |
| T-5.05 | P0 | Supply acima do saldo | Pedir mais BTC do que o saldo do investidor | Bloqueia informando disponível e pedido; nada gravado; modal continua aberto |
| T-5.06 | P0 | Cotação do supply = PM | Escolher tirar das movimentações | Cotação travada no PM do investidor; valor = BTC × PM; trocar o investidor recalcula pelo PM dele; servidor não aceita cotação diferente |
| T-5.07 | P0 | Cálculo automático Aave | Preencher dois entre BTC, cotação e US$ (saldo novo) | Terceiro completa: US$ = BTC × cotação; cotação = US$ ÷ BTC; BTC = US$ ÷ cotação; digitar devagar não apaga nem troca o campo |
| T-5.08 | P0 | Trocar origem de lote salvo | Saldo novo → saldo existente e o caminho inverso | Par criado/desfeito corretamente; saldo sobe/desce uma vez só; campos travados só enquanto supply |
| T-5.09 | P0 | Editar empréstimo | Editar data, BTC, investidor, taxa e dívida de lote salvo e salvar sem mudar nada | Salvar sem mudar não dá erro nem altera valores; editar recria o par certo, sem duplicar nem deixar órfão |
| T-5.10 | P0 | Remover lote / empréstimo | Remover um lote e depois o empréstimo inteiro, inclusive logo após cadastrar | Par desfeito e BTC restaurado quando era supply; card some; recarregar não traz de volta; sem travar a tela |
| T-5.11 | P0 | Editar/excluir ponta do par | Tentar editar/excluir saída/entrada do supply direto em Movimentações | Bloqueado ou gerenciado só pelo Aave, com mensagem clara; nunca quebra o par |
| T-5.12 | P1 | Custo × mercado | Conferir card e modal | Custo dos lotes, valor de mercado do colateral, parte financiada/dívida e valor líquido (colateral − dívida) separados e rotulados sem trocar custo por mercado |

### 5.2 Dívida, juros, health factor e alertas

| ID | Pri. | Cenário | Passos | Esperado |
|---|---|---|---|---|
| T-5.13 | P0 | Dívida real + data de conferência | Informar dívida real fictícia e a data em que foi conferida | Health/LTV/liquidação usam a dívida informada; data respeitada (não trocada por “agora”); acúmulo parte dela |
| T-5.14 | P0 | Acúmulo por tempo decorrido | Rodar a coleta de juros após intervalo conhecido com taxa conhecida | Dívida cresce por tempo real decorrido na taxa vigente; sem aplicar taxa de hoje retroativamente ao passado já acumulado |
| T-5.15 | P0 | Coleta atrasada/falha | Pular coletas ou simular falha da taxa e coletar de novo | Próxima coleta compensa o tempo decorrido uma vez só; tela avisa estimativa desatualizada quando for o caso |
| T-5.16 | P0 | Retry após acúmulo | Repetir a coleta/liquidação após acúmulo de juros (timeout simulado) | Histórico e dívida não duplicam; ciclo não é gravado duas vezes |
| T-5.17 | P0 | Editar preserva juros | Com juros já acumulados, editar outro campo e salvar sem mexer na dívida | Juros acumulados não somem nem recomeçam do zero; só recalibra se a dívida for alterada |
| T-5.18 | P1 | Health/LTV/liquidação | Variar colateral e dívida fictícios; conferir cálculo manual | Health, LTV, uso do poder de empréstimo e preço de liquidação coerentes; aviso quando perto da liquidação |
| T-5.19 | P1 | Alerta Aave | Forçar health abaixo do limite no teste e disparar o alerta | Avisa uma vez por ciclo, no canal configurado, sem repetir a cada verificação; falha de envio não é marcada como entregue |
| T-5.20 | P0 | Equity na meta | Empréstimo ativo: conferir a meta; simular BTC subindo/descendo e dívida crescendo | Meta conta equity dinâmico = colateral total − dívida atual convertida em BTC ao preço atual; sobe/desce com o preço; dívida maior reduz o equity |
| T-5.21 | P0 | Equity negativo | Dívida maior que o colateral (fictício) | Equity sinalizado; meta não conta equity negativo como BTC; alerta/aviso visível |

### 5.3 Liquidação parcial e total

| ID | Pri. | Cenário | Passos | Esperado |
|---|---|---|---|---|
| T-5.22 | P0 | Liquidação parcial 50% com registro | Liquidar metade da dívida registrando no ledger | Venda proporcional à parte liquidada; dívida restante correta; ciclo continua aberto; equity/meta recalculados sem duplicar; caixa sem dinheiro fantasma |
| T-5.23 | P0 | Parcial sem registro (se a tela oferecer) | Liquidar parte sem registrar | Dívida reduz; nenhum lançamento criado; saldo/histórico coerentes |
| T-5.24 | P0 | Duas parciais seguidas | 25% e depois 25% (ou 50% + 50%) | Parciais somam certo; principal/pago acumulados sem duplicar nem zerar |
| T-5.25 | P0 | Parcial + total | Parcial e depois liquidar o restante (100%) | Histórico agrega o ciclo inteiro; empréstimo encerra; equity sai da meta e o saldo real liquidado entra — nunca os dois ao mesmo tempo |
| T-5.26 | P0 | Liquidação total com registro | Liquidar 100% registrando, com e sem marcar para a Receita Federal | Compra do supply + venda da dívida nos valores certos; caixa inalterado (sem caixa fantasma); posição líquida correta; fiscal só quando marcado |
| T-5.27 | P0 | Liquidação total sem registro | Liquidar sem registrar (quando houver a opção) | Par desfeito/BTC restaurado conforme a origem; históricos reconstruídos; sem linha órfã |
| T-5.28 | P0 | Preview da liquidação | Abrir o modal em 25/50/75/100% | Valores, dívida restante, health/LTV restantes e venda prevista conferem; em 100% não mostra dívida restante/health como se o empréstimo continuasse |
| T-5.29 | P0 | Idempotência da liquidação | Repetir a mesma liquidação (duplo clique/retry) | Não cria segundo par nem segundo ciclo; retorno claro de que já foi registrado |
| T-5.30 | P0 | Falha ao gravar histórico | Simular falha na gravação do ciclo e tentar de novo pelo caminho de pendência/retry | Empréstimo não é apagado sem o ciclo ficar registrado; retry grava o ciclo uma vez só |
| T-5.31 | P0 | Multi-investidor | Lotes de dois investidores; liquidar parcial e total | Compra/venda, lucro e fiscal atribuídos ao investidor certo de cada lote; custo de cada um sem rateio indevido; sem bloquear por saldo de um só |
| T-5.32 | P0 | Proteger supply que sustenta liquidação | Tentar excluir a compra do supply havendo venda de liquidação | Bloqueia com mensagem específica, mesmo havendo outros BTC cobrindo |
| T-5.33 | P0 | Desfazer na ordem certa | Excluir a venda de liquidação e depois os supplies | Permitido nessa ordem, com aviso; sem linhas órfãs; históricos recalculados |
| T-5.34 | P1 | Editar venda de liquidação | Alterar valor/data da venda Aave | Origem Aave preservada; sem caixa fantasma; par e histórico continuam consistentes |

### 5.4 Histórico de empréstimos (ciclos encerrados)

| ID | Pri. | Cenário | Passos | Esperado |
|---|---|---|---|---|
| T-5.35 | P0 | Botão Histórico sempre acessível | Abrir Histórico com empréstimo ativo, sem empréstimo e só com ciclos encerrados, no PC e no celular | Botão visível nos três estados; modal abre de imediato; vazio tratado sem erro |
| T-5.36 | P0 | Ciclo completo no histórico | Liquidar um ciclo e abrir o Histórico | Ciclo com origem do colateral, principal, juros, total pago, equity, lucro e ROI conferindo com o cálculo manual |
| T-5.37 | P0 | Soma principal/pago | Dois lotes/ciclos fictícios de US$ 100,00 e US$ 101,00 | Total principal US$ 201,00 (e pago somado uma vez só); nunca valor maior por dupla contagem, mesmo com saldo/PM/meta/caixa corretos na tela principal |
| T-5.38 | P0 | Ciclos no mesmo dia não se misturam | Abrir e liquidar dois ciclos no mesmo dia (e, se possível, parcial + novo ciclo no mesmo dia) | Cada ciclo aparece separado, com seus valores; nenhum valor de um ciclo entra no outro |
| T-5.39 | P0 | Histórico preservado em ciclo novo | Encerrar um ciclo, abrir empréstimo novo e consultar o Histórico | Ciclo antigo continua consultável, com lucro/ROI, durante o ciclo novo |
| T-5.40 | P0 | Filtro de ciclo do histórico | Alternar o seletor de ciclo/período do Histórico | Só aparecem ciclos daquele período; sem seletor vazio quando não há histórico |
| T-5.41 | P1 | Histórico no celular | Abrir o Histórico no celular | Cartões com todos os campos, sem corte nem invasão; lucro/ROI visíveis |
| T-5.42 | P0 | Migração/atualização sem corromper histórico | Atualizar a versão no ambiente de teste havendo histórico Aave e histórico diário/mensal | Históricos preservados, sem duplicar, zerar ou misturar ciclos; valores iguais aos de antes da atualização |

---

## 6. DCA de compra, DCA de venda e caixa especial

| ID | Pri. | Cenário | Passos | Esperado |
|---|---|---|---|---|
| T-6.01 | P0 | Janela do ciclo | Abrir Meu DCA e conferir janela, semanas feitas/faltantes e aporte da semana | Coerente com a estratégia (comprar nos 500 dias antes do halving, vender nos 500 dias depois) e com a data; sem erro de uma semana |
| T-6.02 | P0 | Estimativa sinalizada | Abrir com estimativa de halving desatualizada/fallback | Selo de “estimada” visível; janela não muda no meio da mesma carga nem pisca entre valores |
| T-6.03 | P0 | Aporte da semana | Cadastrar compra dentro da semana atual | “Aporte da semana” reflete e marca concluída ao atingir o alvo; compra fora da semana não conta |
| T-6.04 | P0 | Depois da janela | Conferir período após o fim da janela de compra | Mostra aportes/valores depois da janela sem sugerir aporte novo indevido |
| T-6.05 | P0 | Seletor de ciclo | Trocar entre ciclo atual e ciclos anteriores | Padrão é o ciclo atual; total, PM, semanas, progresso e gráfico mudam para o ciclo escolhido; consultar ciclo antigo não grava nada |
| T-6.06 | P0 | Fases só quando existem | Ciclo só com compra, só com venda e com as duas fases | Mostra só a(s) fase(s) existente(s); com as duas, compra e venda aparecem empilhadas; nenhuma seção vazia |
| T-6.07 | P0 | Ciclo anterior sem misturar dados atuais | Abrir ciclo anterior havendo aportes/vendas só no atual | Ciclo anterior mostra só dados do período dele; “depois da janela” e venda realizada não reaproveitam movimentações atuais |
| T-6.08 | P0 | Plano de venda | Na janela de venda, conferir alvo, semanas e vendas feitas | Alvo conforme a regra da tela (ex.: % da posição no início da janela); alvo não muda retroativamente ao alterar a posição no meio da janela |
| T-6.09 | P0 | Venda no início da janela | Vender na primeira semana da janela de venda | Venda conta no plano; não sugere vender de novo o já vendido |
| T-6.10 | P0 | Caixa especial no DCA | Reservar especial (% e valor fixo), comprar com especial e liberar a reserva | Especial e normal somam o caixa total; compra especial debita só o especial; DCA não usa o especial sem ação explícita; liberar devolve ao normal sem perda |
| T-6.11 | P0 | Sem caixa normal | Caixa normal zerado e especial maior que zero; abrir DCA | Aviso de sem caixa normal; não calcula aporte impossível nem usa o especial automaticamente |
| T-6.12 | P1 | Venda alimenta o caixa | Registrar venda e conferir caixa/DCA | Caixa normal recebe o valor da venda; especial não muda sozinho |
| T-6.13 | P1 | Alerta de DCA | Disparar o alerta dentro e fora da janela | Dentro: envia uma vez, valor em USD com referência em BRL; fora: não envia e registra o motivo; janela do alerta = janela do card |
| T-6.14 | P1 | Virada de semana/ciclo | Conferir em virada de semana e simular início de novo ciclo | Semana e ciclo coerentes com o fuso America/Sao_Paulo; ciclo anterior continua acessível no seletor |
| T-6.15 | P1 | Gráfico do ciclo | Abrir gráfico aportado × valor no ciclo atual e em ciclo anterior | Série completa nos dois; valores batem com aportes do ciclo; sem misturar investidores |

---

## 7. Relatórios — fiscal (Receita Federal) e mensal

### 7.1 Fiscal

| ID | Pri. | Cenário | Passos | Esperado |
|---|---|---|---|---|
| T-7.01 | P0 | Marcar/desmarcar | Marcar compra e venda para reportar; depois desmarcar | Caderno fiscal inclui/remove na hora; dashboard normal não muda |
| T-7.02 | P0 | Compra só fiscal | Adicionar compra só no caderno fiscal (Fixture F) | Aparece no fiscal; não entra em posição, PM, patrimônio, DCA nem meta |
| T-7.03 | P0 | Ajustes só fiscais | Editar valor/PM de linha fiscal, ocultar e restaurar linha | Só a visão fiscal muda; ledger intacto; ocultar/restaurar persiste após recarregar e conclui sem travar |
| T-7.04 | P0 | Editar/excluir linha marcada | Editar valor/data de movimentação marcada; excluir movimentação acima de uma marcada | Fiscal recalcula na linha certa, sem duplicar nem apontar para a linha errada |
| T-7.05 | P0 | Totais fiscais | Conferir compras, vendas, PM fiscal e resultado do relatório com cálculo manual | Totais conferem; sem NaN; custo por investidor sem rateio indevido |
| T-7.06 | P0 | Medidor de vendas do mês (R$ 35.000) | Vender valores em BRL/USD em meses diferentes, incluindo liquidação Aave marcada | Total do mês em BRL pelo câmbio da data de cada venda; barra/alerta mudam ao aproximar e ao passar do limite; mês sem venda não mostra alerta indevido |
| T-7.07 | P0 | Aviso antes de vender | Cadastrar venda que cruza R$ 35.000 no mês | Aviso **antes** de salvar; se continuar, total/limite e imposto estimado aparecem; cancelar não grava nada |
| T-7.08 | P0 | Fiscal em visão filtrada | Conferir medidor/relatório em Todos e filtrado por investidor | Segue a regra exibida na tela; liquidar em visão filtrada não subestima o aviso do limite — se a regra exigir “Todos”, isso está avisado |
| T-7.09 | P1 | Impressão/exportação fiscal | Imprimir/salvar o relatório | Layout legível, sem dado cortado, valores e moeda corretos |
| T-7.10 | P1 | Sem dados fiscais | Salvar compra comum sem marcar | Nenhum dado fiscal criado à toa; relatório vazio coerente |

### 7.2 Mensal e demais relatórios/e-mails

| ID | Pri. | Cenário | Passos | Esperado |
|---|---|---|---|---|
| T-7.11 | P0 | Relatório mensal só do mês | Gerar/abrir o mensal de um mês com compras e vendas | Contém **somente** informações daquele mês: sem histórico do ano e sem nada do mês seguinte |
| T-7.12 | P0 | Valores do mensal | Conferir aportes, vendas, patrimônio e PM do mês com cálculo manual | Valores e moedas corretos; vendas em BRL preenchidas (nunca R$ 0,00 havendo venda); USD nunca rotulado como R$ |
| T-7.13 | P0 | Mensal × diário × tela | Comparar último dia do histórico diário, linha do mensal e dashboard | Os três coincidem; sem buraco de dias nem linha duplicada |
| T-7.14 | P1 | Mapa de calor mensal | Conferir rentabilidade mensal após operações | Meses e percentuais coerentes com o histórico mensal |
| T-7.15 | P0 | Liquidação Aave no mensal/e-mail | Mês com liquidação Aave | Aportes/resgates do mês sem inflação pelo par da liquidação; resultado do ciclo sem duplicar |
| T-7.16 | P1 | E-mail de aporte/semanal/DCA | Disparar cada aviso no teste | Valor principal em US$ com referência em BRL quando exibida; destinatário só o dono; sem cópia para terceiro |
| T-7.17 | P1 | Falha de envio | Simular falha de e-mail/Telegram | Registra falha; não marca como entregue; não repete sem necessidade |
| T-7.18 | P2 | Layout do e-mail no celular | Abrir os e-mails no celular | Legível, sem tabela estourada nem valor cortado |

---

## 8. Filtros

| ID | Pri. | Cenário | Passos | Esperado |
|---|---|---|---|---|
| T-8.01 | P0 | Filtro por investidor | Alternar Todos / cada investidor em Movimentações, Resumo, DCA, Aave e fiscal | Todas as seções respeitam o filtro ao mesmo tempo; Todos = soma |
| T-8.02 | P0 | Filtro por tipo de operação | Filtrar Compra, Venda, Ajuste de caixa, Ajuste de BTC | Só o tipo escolhido aparece; ajuste não traz supply nem compra comum |
| T-8.03 | P0 | Filtros Aave | Filtrar Saída para supply, Empréstimo Aave e Liquidação Aave | Cada filtro mostra só as suas linhas: saída só a saída; empréstimo as entradas/lotes; liquidação as compras/vendas da liquidação |
| T-8.04 | P0 | Filtro combinado | Investidor + tipo + período juntos | Resultado é a interseção dos três; totais exibidos correspondem às linhas mostradas |
| T-8.05 | P0 | Filtro de período | Trocar 30/90/365/tudo/personalizado | Totais e gráficos respeitam o período sem alterar o ledger nem os históricos |
| T-8.06 | P1 | Limpar filtro | Limpar todos os filtros | Volta a mostrar tudo, sem precisar recarregar |
| T-8.07 | P1 | Filtro sem resultado | Filtrar combinação vazia | Mensagem de vazio clara; sem erro, NaN nem total do filtro anterior |
| T-8.08 | P1 | Filtro no celular | Repetir T-8.01 a T-8.04 no celular | Mesmo resultado do PC; controles acessíveis sem rolagem horizontal |
| T-8.09 | P0 | Cadastrar com filtro ativo | Com filtro de investidor/tipo ativo, cadastrar operação de outro investidor/tipo | Cadastro grava certo; a tela não mostra a linha fora do filtro como se fosse do filtro, nem some com o que já estava |
| T-8.10 | P1 | Muitas linhas | Fixture G em Movimentações | Ordem por data, sem duplicar, com limite/“mostrar mais” funcionando e sem travar |

---

## 9. Edição e exclusão

| ID | Pri. | Cenário | Passos | Esperado |
|---|---|---|---|---|
| T-9.01 | P0 | Editar compra | Alterar valor, preço, data, investidor e origem de uma compra | Posição, custo, PM, caixa, históricos, DCA e fiscal recalculam; sem linha duplicada |
| T-9.02 | P0 | Editar venda | Alterar preço/valor/data de uma venda | Realizado e caixa recalculados; se o caixa ficaria negativo, bloqueia com aviso e não grava |
| T-9.03 | P0 | Editar para outro investidor | Mover uma operação de um investidor para outro | Custo/PM/lucro dos dois recalculam sem rateio; Todos continua igual |
| T-9.04 | P0 | Editar posição já registrada | Abrir uma movimentação antiga e editar (inclusive retroativa) | Edição permitida e refletida em tudo; histórico recalculado da data em diante |
| T-9.05 | P0 | Excluir compra/venda comum | Excluir operação que não sustenta outra | Confirmação antes; linha some; totais voltam exatamente ao estado anterior |
| T-9.06 | P0 | Excluir compra que sustenta venda | Comprar, vender parte e tentar excluir a compra | Bloqueia explicando que sustenta venda posterior; nada muda |
| T-9.07 | P0 | Excluir com duplo clique | Clicar duas vezes rápido em Excluir/Confirmar | Uma única exclusão; nunca apaga a linha seguinte |
| T-9.08 | P0 | Cancelar edição/exclusão | Abrir edição/exclusão e cancelar | Nada muda; valores iguais aos de antes |
| T-9.09 | P1 | Editar sem mudar | Abrir e salvar sem alterar | Sem erro, sem duplicar, sem mudar totais |
| T-9.10 | P0 | Retry de edição/exclusão | Repetir salvamento/exclusão após demora simulada | Não duplica edição nem exclui outra linha; resultado único e claro |
| T-9.11 | P1 | Meta editável | Salvar meta manual, voltar para automática | Medidor reflete na hora (com equity Aave quando houver empréstimo); sem precisar recarregar para ver a mudança |

---

## 10. Validações

| ID | Pri. | Cenário | Passos | Esperado |
|---|---|---|---|---|
| T-10.01 | P0 | Campos obrigatórios | Salvar compra/venda/Aave com campo vazio | Erro claro nomeando o campo; nada gravado; modal continua aberto com o que foi digitado |
| T-10.02 | P0 | Zero e negativo | Preço 0, valor 0, quantidade 0 ou negativa, dívida 0 onde não pode | Bloqueia; nada gravado |
| T-10.03 | P0 | Data inválida/futura | Data futura, 31/02 e data vazia em movimentação, Aave e liquidação | Bloqueia com aviso; nada gravado; histórico não quebra |
| T-10.04 | P0 | Cotação/volume absurdos | Preço US$ 1/BTC com valor alto; quantidade absurda/acima do limite | Aviso de sanidade antes de gravar; confirmar/cancelar explícito; nunca grava silencioso |
| T-10.05 | P0 | Tipo/moeda/origem inválidos | Forçar valor inválido de tipo, moeda ou origem (ambiente de teste) | Servidor recusa; nada gravado |
| T-10.06 | P0 | Saldo insuficiente | Venda, compra com caixa/especial e supply acima do disponível | Bloqueia informando disponível e pedido (ver T-2.07, T-2.08, T-5.05) |
| T-10.07 | P0 | Lote Aave inválido | Lote sem BTC/US$, lote duplicado, principal/dívida com formato estranho | Erro nomeando o lote/campo; nada gravado pela metade |
| T-10.08 | P1 | Texto livre seguro | Nota/investidor começando com `=`, `+`, `-`, `@` ou contendo HTML/script | Tratado como texto literal na tela, na planilha e no relatório; nada executa nem vira fórmula |
| T-10.09 | P1 | Limites de texto | Nome/nota no limite e acima dele | Trunca ou bloqueia com aviso; não quebra layout |
| T-10.10 | P0 | Duas abas | Abrir duas abas; salvar em uma e depois salvar na outra com tela velha | Segunda não sobrescreve silenciosamente: avisa que os dados/configurações mudaram |
| T-10.11 | P1 | Sessão expirada | Deixar a aba aberta até expirar e tentar salvar | Erro claro pedindo recarregar/entrar; sem gravação parcial |
| T-10.12 | P0 | Guarda de histórico | Renomear/remover aba essencial no ambiente de teste e rodar setup/snapshot/rebuild | Tudo aborta com aviso; histórico diário/mensal **não** é zerado |

---

## 11. Layout — PC e celular

> Conferir com dados fictícios preenchidos (não só tela vazia), porque invasão de campo aparece com valor grande. Registrar largura testada em cada print.

### 11.1 PC

| ID | Pri. | Cenário | Passos | Esperado |
|---|---|---|---|---|
| T-11.01 | P1 | Dashboard completo | Percorrer Resumo, Performance, Meu DCA, Aave, Mensal, Movimentações, Análise, Fiscal e Configurações | Nada flutuando ou desalinhado; cards alinhados; nenhum valor invadindo outro campo |
| T-11.02 | P1 | Gráficos de Performance | Conferir os dois gráficos existentes na seção atual | Largos/retangulares; uma bolha por dia de compra/venda, tamanho conforme a força do aporte; título e legenda só “Compra”/“Venda”, sem subtítulo cinza nem anotação extra |
| T-11.03 | P1 | Hover nos gráficos | Passar o mouse nas bolhas e nas séries | Mostra valores daquele momento sem esconder o valor atrás do tooltip |
| T-11.04 | P1 | Eixo “Crescimento com contexto” | Conferir as legendas do eixo X | Legendas curtas (sem dia/mês/ano completos); gráfico em si inalterado |
| T-11.05 | P1 | Meu DCA — proporções | Conferir lado esquerdo do card (ciclo, percentual, caixa especial) | Valores proporcionais e alinhados; nenhum número gigante ao lado de caixa pequena; cue de cor positivo/abaixo do investido presente conforme a versão aprovada |
| T-11.06 | P1 | Modais no PC | Abrir nova movimentação, Aave (editar/liquidar/histórico), meta, caixa especial, fiscal e configurações | Modais cabem, painéis alinhados, botões acessíveis, nenhum campo cortado |
| T-11.07 | P2 | Zoom | 100%, 125% e 150% | Sem sobreposição; tabela e cards legíveis |
| T-11.08 | P1 | Valores grandes | Fixture G / valores fictícios grandes | Números completos ou abreviados de forma consistente; sem estourar o card |

### 11.2 Celular

| ID | Pri. | Cenário | Passos | Esperado |
|---|---|---|---|---|
| T-11.09 | P0 | Sem rolagem horizontal | Abrir o dashboard em 390px e 360px (e no aparelho, quando for o caso) | Sem rolagem lateral; topbar, toolbar e engrenagem visíveis e clicáveis |
| T-11.10 | P1 | Seções no celular | Percorrer Resumo, Performance, DCA, Aave, Mensal, Movimentações, Análise e Fiscal | Sem valor invadindo outro campo, sem sobreposição nem corte; gráficos sem rótulo sobreposto |
| T-11.11 | P1 | Aave no celular | Card, editar empréstimo, liquidar (parcial/total) e Histórico | Indicadores legíveis (1 ou 2 colunas conforme a versão), valores completos, botões no rodapé acessíveis |
| T-11.12 | P1 | Modais no celular | Nova movimentação, meta, caixa especial, fiscal e configurações | Modais cabem na largura; campos e botões acessíveis; nada cortado |
| T-11.13 | P1 | Toque nos gráficos | Tocar nas bolhas/séries | Tooltip com valores daquele momento; sem prender a rolagem |
| T-11.14 | P2 | Rotação | Retrato e paisagem | Layout se ajusta sem overflow |
| T-11.15 | P1 | Menu “mais” / navegação | Abrir todas as entradas do menu no celular | Todas as seções alcançáveis; nenhuma entrada some ou fica atrás de outro elemento |

---

## 12. Tema claro e escuro

| ID | Pri. | Cenário | Passos | Esperado |
|---|---|---|---|---|
| T-12.01 | P1 | Alternar tema | Alternar claro ↔ escuro no PC e no celular, com dados preenchidos | Troca imediata, sem recarregar e sem tela quebrada; preferência persiste ao recarregar |
| T-12.02 | P1 | Contraste | Conferir textos, valores, legendas e eixos dos gráficos nos dois temas | Tudo legível; nenhum elemento invisível ou com contraste insuficiente |
| T-12.03 | P1 | Cores de significado | Positivo/negativo, compra/venda, health factor e alertas nos dois temas | Cores de significado preservadas e distinguíveis nos dois temas |
| T-12.04 | P1 | Modais e tooltips | Abrir modais, tooltips e menus nos dois temas | Fundo/texto coerentes com o tema; nada branco sobre branco ou preto sobre preto |
| T-12.05 | P1 | Tema de vidro azul/laranja (quando a versão trouxer) | Percorrer a página inteira, não só DCA/gráficos | Tema aplicado de forma consistente, alinhado, sem elemento flutuando; valores continuam legíveis nos dois modos |
| T-12.06 | P2 | Gráficos ao trocar tema | Trocar o tema com gráficos abertos | Gráficos redesenham nas cores do tema sem perder dados nem bolhas de compra/venda |

---

## 13. Privacidade e acesso

| ID | Pri. | Cenário | Passos | Esperado |
|---|---|---|---|---|
| T-13.01 | P0 | Link fechado | Abrir o link do dashboard em janela anônima/sem login | Google exige login; nenhum dado aparece |
| T-13.02 | P0 | Conta não dona | Abrir com outra conta Google | “Acesso restrito”; nenhuma função lê ou grava |
| T-13.03 | P0 | Chamada direta | Fora da sessão do dono, tentar chamar funções de leitura/escrita/restauração | Erro de acesso; nada lido nem gravado; parâmetro interno não burla a trava de dono |
| T-13.04 | P0 | Modo privacidade | Ligar/desligar a privacidade no PC e no celular | Valores, gráficos, DCA, régua/meta e empréstimo borrados na hora, sem recarregar; desligar restaura |
| T-13.05 | P0 | Privacidade não vaza no tooltip | Com privacidade ligada, passar mouse/tocar em gráficos e cards | Tooltip também não revela valor |
| T-13.06 | P0 | Segredos fora da tela | Abrir Configurações/Notificações e inspecionar tela e armazenamento local do navegador | Token nunca exibido; chat mascarado; sem histórico financeiro nem valores no cache local; cache com expiração |
| T-13.07 | P0 | E-mail só do dono | Conferir painel de notificações e destino dos envios | Sem campo de endereço editável; envio somente ao dono; destino diferente é bloqueado |
| T-13.08 | P0 | Sem endereço de carteira | Percorrer cadastro Aave, configurações e relatórios | Nenhum campo pede ou guarda endereço de carteira para o cálculo da dívida; dívida é a informada/calibrada pelo usuário |
| T-13.09 | P1 | Cache adulterado | Adulterar o cache local com HTML/script e reabrir | Nada executa; campos tratados como texto |
| T-13.10 | P1 | Notificações do teste desligadas | Conferir canais no ambiente de teste ao fim da rodada | Telegram/e-mail de teste desligados, salvo ligação momentânea combinada para o teste e desligada de novo em seguida |

---

## 14. Dados pessoais no GitHub

> Escopo: código, documentos e imagens **novas/atuais** do repositório público. As imagens já conhecidas estão fora deste roteiro (ver exclusões no topo) e não devem ser re-reportadas como achado novo.

| ID | Pri. | Cenário | Passos | Esperado |
|---|---|---|---|---|
| T-14.01 | P0 | Código sem dado pessoal | Revisar os arquivos de código da versão publicada | Sem nome, e-mail, endereço de carteira, token, chat ID, ID de planilha/arquivo pessoal ou valor real |
| T-14.02 | P0 | Documentos sem dado pessoal | Revisar README, guia, changelog e demais documentos atuais | Só dados fictícios de exemplo; nenhum valor, data ou posição real |
| T-14.03 | P0 | Imagens novas com dados fictícios | Conferir imagens adicionadas/alteradas na versão | Geradas com dados fictícios; nenhum saldo, dívida, health factor, aporte ou data real |
| T-14.04 | P0 | Segredos em configuração/exemplo | Revisar exemplos de configuração e arquivos de exemplo | Só marcadores de exemplo; nenhum segredo utilizável |
| T-14.05 | P1 | Versão do repo = versão testada | Comparar a versão publicada no repositório com a instalada no ambiente de teste | Iguais, ou divergência registrada antes de abrir qualquer defeito |
| T-14.06 | P1 | Arquivos da rodada fora do repo | Conferir o que será publicado após a rodada | Nenhum print, relatório ou fixture com dado real entra no repositório |

---

## 15. Automações, backup (sem conteúdo) e recuperação

| ID | Pri. | Cenário | Passos | Esperado |
|---|---|---|---|---|
| T-15.01 | P1 | Lista de automações | Abrir Configurações → Automações | Jobs com agenda, último status com dia/hora e descrição; job sem gatilho sinalizado; reinstalar recria sem duplicar |
| T-15.02 | P1 | Executar agora | Executar snapshot e conferir o histórico | Executa, registra e o histórico atualiza sem precisar clicar em Atualizar; sem linha duplicada |
| T-15.03 | P0 | Falha não mascarada | Provocar falha segura de job (ambiente de teste) | Status mostra a falha real; nunca “Executado” em falha; aviso de falha uma vez ao dia quando o tipo estiver ligado |
| T-15.04 | P1 | Backup existe (sem abrir) | Conferir a pasta de backup no Drive de teste | Arquivo/pasta do dia presente, com data e tamanho plausíveis; retenção respeitada sem apagar o do dia. **Não abrir nem validar o conteúdo** |
| T-15.05 | P1 | Falha de backup | Simular destino inacessível no teste | Erro claro na tela e no histórico; backups anteriores preservados; sucesso nunca mascarado |
| T-15.06 | P1 | Restauração em cópia descartável | Restaurar um backup na cópia de teste e conferir o estado final na tela | Estado final igual ao do backup (movimentações, Aave, fiscal, meta), sem misturar com o estado anterior; confirmação antes de restaurar |
| T-15.07 | P0 | Arquivo alheio não restaura | Tentar restaurar arquivo fora da pasta de backup | Recusa com mensagem clara; nada alterado |
| T-15.08 | P1 | Chave-mestra de notificações | Desligar o canal mestre, salvar, religar | Tipos configurados são preservados; só o envio pausa e volta |
| T-15.09 | P1 | Testar notificação | Usar o botão de teste de cada tipo com canal de teste | Envia só para o dono/canal de teste; feedback claro; sem expor token |

---

## 16. Ordem sugerida de execução

1. Preparação e baseline (seção 1) — confirmar versão e ambiente antes de qualquer cadastro.
2. Privacidade e acesso (seção 13), sem alterar dados.
3. Cadastro compra/venda (seção 2) com a Fixture B; conferir PM da tela × histórico diário.
4. Investidores diferentes (seção 3) com a Fixture C — custo sem rateio.
5. USD/BRL (seção 4), incluindo retroativa com câmbio do dia.
6. Filtros (seção 8) e edição/exclusão (seção 9) sobre os dados já cadastrados.
7. Validações (seção 10).
8. DCA compra/venda e caixa especial (seção 6).
9. Aave completo (seção 5): cadastro → dívida/juros → parcial → total → histórico, incluindo soma principal/pago e ciclos no mesmo dia.
10. Relatórios fiscal e mensal (seção 7), incluindo o aviso antes de cruzar R$ 35.000.
11. Layout PC/celular (seção 11) e tema claro/escuro (seção 12), com dados preenchidos.
12. Dados pessoais no GitHub (seção 14).
13. Automações/backup sem conteúdo/recuperação (seção 15), só na cópia descartável.
14. Fechamento: restaurar dados fictícios, fechar qualquer acesso temporário, desligar notificações de teste e gerar os dois entregáveis da seção 0.5.

## 17. Critério de fechamento da rodada

- [ ] Versão instalada conferida e registrada em todos os resultados.
- [ ] Nenhum P0 aberto sem estar dito de forma clara e direta no arquivo só de problemas.
- [ ] Nenhuma duplicação silenciosa (cadastro, edição, liquidação, histórico, coleta de juros).
- [ ] PM, custo por investidor, caixa, equity/meta e histórico Aave conferidos por cálculo manual nas fixtures.
- [ ] Layout PC e celular conferidos com dados preenchidos, nos temas claro e escuro.
- [ ] Privacidade, acesso restrito e GitHub sem dado pessoal novo.
- [ ] Backup conferido só quanto a existência/data/retenção — conteúdo não validado, conforme a regra.
- [ ] Dados de teste restaurados, acesso temporário fechado e notificações de teste desligadas.
| R-4.6.42-01 | P0 | Salto automático de versões antigas | Com a chavinha ligada, deixar um projeto em versão antiga (vários pins atrás) aguardar a verificação de 15 minutos | O dashboard sobe sozinho para a versão atual, sem tocar em Atualizar agora, com os dados intactos |
| R-4.6.42-02 | P0 | Loader atualizado junto | Depois do salto automático, conferir em Sobre → Código que está rodando | O selo confere (código e versão batem com o manifesto público) |
| R-4.6.42-03 | P1 | Motivo de falha acionável | Forçar uma falha da atualização automática e abrir o dashboard | A faixa diz o que fazer (ex.: tocar em Atualizar agora), nunca uma mensagem genérica repetida |
| R-4.6.43-01 | P0 | Falha direta cai para o atualizador (655) | Projeto migrado em que a troca direta falha (ex.: permissão/API do Google) e versão nova aprovada; deixar a verificação de 15 minutos rodar sem clique | O dashboard sobe sozinho pelo atualizador, sem tocar em Atualizar agora, mantendo “Somente eu” |
| R-4.6.43-02 | P0 | Registro da tentativa automática (655) | Forçar uma falha da atualização automática e abrir Atualizações | Junto ao aviso de falha, o link sublinhado "mostrar log detalhado" abre as tentativas em ordem cronológica reversa: explicação simples (o que falhou, quando, o que fazer) e, abaixo, a análise técnica (etapa em que parou, motivo interno, resultado e cada etapa); no celular, leitura mínima sem texto espremido e sem JSON cru |
| R-4.6.43-03 | P0 | Salto de loader antigo pelo caminho automático (655) | Projeto vários pins atrás, com loader de geração anterior, chavinha ligada | Sobe sozinho para a versão atual e o loader é regravado; Sobre confere com o manifesto |
| R-4.6.44-01 | P0 | Gráfico pronto ao abrir (658) | Dashboard atualizado com histórico longo (anos de aportes), cache do dia gerado na rotina diária | Abrir a Performance mostra o gráfico de comparação em milissegundos, sem espera de geração |
| R-4.6.44-02 | P0 | Movimento novo recalcula na hora (658) | Registrar/editar/excluir um aporte e abrir a Performance | O gráfico reflete o movimento imediatamente (nunca valor velho) |
| R-4.6.44-03 | P0 | Primeira vez em segundo plano (658) | Projeto sem a aba Benchmarks (primeiro uso) | A tela mostra o progresso da preparação em segundo plano, o restante do dashboard funciona, e o gráfico aparece sozinho ao concluir |
| R-4.6.47-01 | P0 | Atualização manual, sem chavinha | Abrir Configurações → Atualizações e Automações num painel migrado com versão nova disponível | Não há chavinha de atualização automática nem card de madrugada; a faixa do topo avisa a versão nova e o botão Atualizar agora sobe com backup, conferência e Desfazer |
| R-4.6.47-02 | P0 | Nada sobe sozinho | Deixar um painel em versão anterior aberto e fechado por mais de 15 minutos e durante a madrugada | A versão não muda sozinha; gatilhos legados de verificação/madrugada são removidos ao disparar ou ao abrir |
| R-4.6.47-03 | P0 | Loader completo após o toque (671) | Painel de projeto padrão do Google com loader de geração anterior; tocar em Atualizar agora e depois abrir a Performance pela primeira vez | O loader regravado tem todos os stubs (benchmark incluso), Sobre confere com o manifesto e o gráfico de comparação gera na primeira vez |
| R-4.6.48-01 | P0 | Comparativo rápido na primeira vez (673) | Painel com histórico longo sem a aba Benchmarks/BenchCache (primeiro uso do comparativo); abrir a Performance | A preparação completa em poucos minutos (não dezenas), com progresso na tela, e os valores finais conferem com os do cache já gerado |
| R-4.6.40-01 | P1 | Configurações reformuladas no celular | Abrir Configurações → Automações e Notificações no celular (360/390/412px) | Abas alinhadas, títulos inteiros sem corte, cards compactos e sem rolagem horizontal |
| R-4.6.40-02 | P1 | Lápis e play nas automações | No celular, tocar no lápis e no play de uma automação | O lápis abre o editor de agenda e o play executa agora; alvos de pelo menos 44px |
| R-4.6.40-03 | P1 | Selo simples de falha | No celular, abrir Automações com uma automação em nova tentativa e outra com falha esgotada | O card mostra só o selo "Tentando de novo" ou "Com problema", sem caixa de texto nem contagem; os detalhes estão em Ver histórico |
| R-4.6.40-04 | P2 | Desktop inalterado | Abrir Configurações → Automações no computador | Botões Editar/Executar com texto e status completo da automação, como antes |
| R-4.6.38-01 | P1 | Logo e botões na mesma linha no celular | Abrir o dashboard no celular (largura até 820px) e conferir o topo | Logo e os 6 botões estão na mesma linha, com alvos de pelo menos 40×40px e sem rolagem horizontal |
| R-4.6.38-02 | P1 | Selo abaixo da caixa do topo | No celular, aguardar a mensagem de atualização de mercado | O selo aparece abaixo da caixa do topo, antes do filtro, sem cobrir nenhum botão; a caixa do topo não cresce |
| R-4.6.38-03 | P2 | Desktop inalterado | Abrir no computador e conferir o topo com o selo visível | O selo continua na mesma linha dos botões, como antes |
| R-4.6.37-01 | P1 | Selo em linha própria no celular | Abrir o dashboard no celular (largura até 820px) e aguardar a mensagem de atualização de mercado | O selo aparece abaixo dos botões do topo, em linha própria, sem cobrir nenhum botão |
| R-4.6.37-02 | P1 | Botões do topo tocáveis com o selo visível | No celular, tocar nos botões do topo (configurações, análise, privacidade, tema, modo bandido e sobre) com o selo visível | Todos os botões respondem ao toque e medem pelo menos 40×40px |
| R-4.6.37-03 | P2 | Desktop inalterado | Abrir no computador e conferir o topo com o selo visível | O selo continua na mesma linha dos botões, como antes |
| R-4.6.36-01 | P0 | Detecção pela fonte pública | Com uma versão nova publicada, abrir o dashboard e verificar atualizações | A versão nova é detectada pela fonte pública (manifesto), sem depender do atualizador |
| R-4.6.36-02 | P0 | Detecção pela reserva | Repetir a verificação com a fonte pública indisponível | A versão nova é detectada pela reserva do atualizador |
| R-4.6.36-03 | P1 | Textos de Automações | Abrir Configurações → Automações e o editor de horário da atualização automática | O cartão e a dica mencionam a verificação a cada 15 minutos e a madrugada como rede de segurança |
| R-4.6.36-04 | P0 | Restore preserva as datas | Restaurar um backup e conferir as datas das movimentações (inclusive em planilha com fuso diferente do Brasil) | Todas as datas voltam exatamente como estavam no backup, sem mudar o dia |
| R-4.6.35-01 | P0 | Validação da atualização automática | Com a chavinha ligada, aguardar até 15 minutos após a publicação, sem clicar em atualizar | O dashboard passa a mostrar a versão 4.6.35 sozinho, com os dados intactos |
| R-4.6.35-02 | P0 | Nenhuma mudança de comportamento | Usar o dashboard normalmente (registrar compra, abrir gráficos, conferir saldos) | Tudo funciona como na 4.6.34; só o número da versão e esta nota mudaram |
| R-4.6.35-03 | P1 | Voltar para a versão anterior | Em Atualizações, usar "Voltar para a versão 4.6.34" e depois atualizar de novo | A volta e a nova atualização concluem sem perda de dados |
