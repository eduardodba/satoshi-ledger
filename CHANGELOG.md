## 4.6.52 — Comparativo mais limpo e modo anônimo em porcentagens

- No gráfico "Crescimento com contexto", os aportes não são mais marcados com bolinhas verdes. As linhas do IPCA e do S&P 500 ganharam cores novas e traço sólido, sem pontilhado, para não confundir com as outras curvas.
- No modo anônimo, o gráfico de comparação e os cartões dele continuam visíveis, mostrando só porcentagens em vez dos valores.
- O modo de compras para reportar na Receita passou a se chamar "modo fiscal", com o mesmo ícone.
- Perto da informação do próximo halving, agora aparece quantos por cento do ciclo já foram completados (100% é a data do halving).

## 4.6.51 — Segurança reforçada e atualização mais confiável

- Revisão completa de segurança: o dashboard e o atualizador ganharam travas extras contra links maliciosos, arquivos de backup adulterados e acessos de quem não é o dono. Nada muda no seu uso e nenhum número seu é alterado.
- Correção: atualizar duas vezes seguidas na mesma tela agora funciona até o fim — o botão para voltar à versão anterior não fica mais travado, e a conferência só declara sucesso quando a versão nova está realmente no ar.
- O resumo que aparece ao reabrir o dashboard agora fica só na aba aberta e por pouco tempo, em vez de guardado no navegador. O relatório mensal por e-mail vai sempre para o dono, e a tela de Segurança também confere a pasta de backups.
- Restaurar um backup ficou mais seguro: textos que parecem fórmula não viram fórmula na planilha, e arquivos grandes demais ou estranhos são recusados antes de qualquer alteração.
- Os indicadores on-chain da régua de bases de custo agora mostram, de forma discreta, a fonte dos dados: Kote Charts.

## 4.6.50 — Bases de custo agora com dado de ontem, não de uma semana atrás

- Os indicadores on-chain da régua de bases de custo (realized price, LTH, STH e MVRV) agora vêm de fontes atualizadas até ontem: antes, a fonte antiga entregava o dado com uma semana de atraso no plano gratuito.
- Nada muda no seu uso e nenhum número seu é alterado: é só a referência de mercado que ficou atual. Se uma fonte nova falhar, o dashboard usa a outra e, em último caso, a fonte antiga ou a última leitura boa — a régua nunca fica vazia por causa disso.
- Correção: restaurar um backup agora devolve as datas e os horários exatamente como estavam. Antes, cada restauração podia deslocar os horários registrados em algumas horas, e restaurar de novo deslocava mais um pouco. Restaurar também não muda mais os valores do histórico diário que já estavam certos, e fazer backup não falha mais em painéis onde o Google não deixa ler o código do programa.
- Correção: depois de atualizar tocando em "Atualizar agora", o botão para voltar à versão anterior volta a aparecer e a atualização entra no registro da aba Atualizações. Antes, em alguns painéis, o botão não aparecia e o registro ficava vazio.

## 4.6.49 — Menu da planilha e permissões corrigidos

- Correção: os itens "Padronizar abas" e "Enviar relatório mensal por email" do menu da planilha voltam a funcionar — eles chamavam funções que não estavam no carregador do painel e o Google respondia "Função de script não encontrada". A revisão conferiu todas as funções do programa (menu, automações e botões do dashboard): nenhuma outra estava faltando.
- Correção: se a permissão de acesso à planilha se perder, o dashboard agora explica como reautorizar em vez de mostrar o erro cru do Google, e a atualização passa a restaurar todas as permissões necessárias no projeto.

## 4.6.48 — Comparativo de índices rápido já na primeira vez

- Correção: na primeira vez em que o gráfico de comparação com CDI, Ibovespa, IPCA, IFIX e S&P 500 é preparado — por exemplo, logo depois de instalar ou de atualizar —, ele agora fica pronto em poucos minutos. Em alguns painéis, essa primeira preparação podia levar quase uma hora.
- Nada muda nos valores: o comparativo continua mostrando os mesmos números, e depois da primeira vez ele já abre pronto, preparado em segundo plano como antes.

## 4.6.47 — Atualização manual, com um toque

- A atualização automática foi removida: nada troca de versão sozinho. Quando houver uma versão nova, o dashboard avisa na faixa do topo e em Configurações → Atualizações — é só tocar em "Atualizar agora".
- A subida continua com backup de segurança antes da troca, conferência depois e o botão para voltar à versão anterior se algo der errado. Seus dados na planilha não são apagados.
- Correção: a troca de versão pelo botão agora regrava o carregador completo do painel. Em alguns painéis, a atualização deixava o carregador incompleto e o gráfico de comparação nunca terminava de preparar na primeira vez.

## 4.6.46 — O registro de atualizações conta a história certa

- Correção: quando uma tentativa automática de atualização falhava e você concluía a subida tocando em "Atualizar agora", o registro de atualizações continuava mostrando só a falha — a subida manual não era registrada. Agora ela entra no histórico normalmente, e a última tentativa exibida passa a ser a que realmente aconteceu.

## 4.6.45 — A atualização automática agora alcança todos os projetos

- Correção importante: em projetos criados pelo modelo de instalação (e em qualquer projeto novo), a atualização automática não concluía em segundo plano — o Google não permite a troca de versão em segundo plano nesses projetos, e a versão ficava parada mesmo com a chavinha ligada e a Apps Script API ativada na conta. Agora, nesses projetos, a versão nova é aplicada automaticamente ao abrir o dashboard, sem nenhum toque: você abre, vê "Aplicando a versão nova…" por alguns segundos e o dashboard recarrega já atualizado, com backup de segurança e volta automática se algo falhar.
- Quem já subia em segundo plano continua subindo em segundo plano, sem mudança.
- O aviso de falha da atualização automática agora explica a situação com as palavras certas: ele não pede mais para ativar a API e tocar em Atualizar agora quando a ativação já está feita — ele informa que a versão nova será aplicada automaticamente ao abrir o dashboard.
- O link "mostrar log detalhado" da aba Atualizações agora aparece também nos projetos migrados para o modelo novo (antes ele só aparecia nos projetos clássicos).
- Os textos da atualização automática deixam de prometer "em até 15 minutos": a nova tentativa acontece sozinha, em segundo plano ou ao abrir o dashboard.
- A fórmula =COTACAO(...) usada nas células da planilha (por exemplo, na aba Moedas) volta a funcionar nos projetos migrados para o modelo novo — antes ela mostrava #NAME? e as colunas que dependem dela paravam de calcular.
- As linhas antigas da aba Aportes cuja "Cotação R$" dependia dessa fórmula são reparadas uma única vez: o valor passa a ser gravado fixo, calculado com a PTAX da data de cada operação (compra ou venda) — nenhuma outra coluna é alterada, e linhas já corretas não são tocadas.
- Movimentações agora abre sempre em "Todas as operações": o filtro de operação começa mostrando tudo (compras, vendas, ajustes e Aave) a cada abertura da aba, sem herdar o filtro da visita anterior. O período continua abrindo nos últimos 30 dias.
- As abas da planilha (Aportes, Histórico Diário, Histórico Mensal e as demais) agora mantêm todas as linhas no mesmo padrão visual — mesma fonte, tamanho, alinhamento, cores e formatos de número. Linhas novas gravadas pelo sistema (inclusive pelas automações diárias) já nascem no padrão, e as linhas existentes que estavam fora dele são igualadas uma única vez, só na formatação: nenhum valor é alterado.
- Correção importante: registrar uma compra não trava mais no fim de semana. Sábado e domingo não têm boletim PTAX próprio, então o último boletim publicado passa a valer como o câmbio confirmado da data — o botão de salvar conclui normalmente. Em dia útil antes da publicação do boletim, o formulário mostra o botão "Confirmar este câmbio (manual)" para você assumir o câmbio exibido, e a tela deixa claro qual câmbio será gravado, com a fonte e a data. Compras em reais salvam sem bloqueio, e o USDT ao vivo aparece como referência (inclusive no fim de semana) — o registro fiscal continua sendo a PTAX ou o câmbio manual confirmado por você.
- Botão de nova operação sempre à mão: no celular, a barra inferior ganhou o botão amarelo "Nova" no canto direito, visível sem rolar a página; no computador, o botão de cadastrar operação fica no canto direito do topo, visível já na abertura. O botão da seção Movimentações continua onde estava.
- Gráficos em tela cheia ganharam um X de fechar grande e fixo no canto superior direito — no comparativo de índices ele ficava escondido no meio do cabeçalho. Vale para todos os gráficos em tela cheia.
- No celular, os cards das bases de custo (SPOT, LTH, RP, SEU PM, STH e PM 200S) ficaram com o mesmo espaçamento dos cards de cima, e os cards do comparativo de índices não cortam mais títulos nem valores.
- No celular, Health Factor e LTV da Aave agora ficam lado a lado na mesma linha, cada um com metade da largura, sem apertar os números. No computador, nada muda.

## 4.6.44 — Gráfico de comparação pronto ao abrir

- Correção importante: o gráfico de comparação com CDI, Ibovespa, IPCA, IFIX e S&P 500 agora abre para todos — em alguns projetos ele não carregava. Ele também já vem pronto ao abrir a Performance, preparado em segundo plano durante a madrugada, sem espera.
- O gráfico "E se os aportes tivessem ido para…" é preparado em segundo plano durante a madrugada pela automação “Comparativo de índices” (Configurações → Automações, com chavinha, Executar agora e Ver histórico, como as demais): ao abrir a seção Performance, ele já está pronto — mesmo com muitos anos de aportes.
- Registrar, editar ou excluir um movimento continua atualizando o gráfico na hora: nenhum valor fica velho. Se só as séries do dia avançaram, o gráfico mostra o último resultado pronto enquanto o novo é gerado em segundo plano.
- Na primeira vez, a preparação das séries acontece em segundo plano e a tela mostra o progresso (período atual de quantos), sem travar o restante do dashboard e sem nenhum passo seu.
- Restaurar um backup agora devolve as datas exatamente como estavam — antes, cada restauração podia deslocar os horários registrados, e restaurar de novo deslocava mais um pouco.

## 4.6.43 — Atualização automática mais confiável e novo gráfico comparativo

- Correção importante: se a troca direta de versão falhar por qualquer motivo, a atualização automática agora tenta o outro caminho sozinha, em vez de parar na primeira falha — em alguns projetos a versão ficava parada mesmo com a chavinha ligada.
- A aba Atualizações ganhou o link "mostrar log detalhado": ele abre o registro das tentativas automáticas (da mais recente para a mais antiga), com a explicação em linguagem simples — o que falhou, quando e o que fazer — e a análise técnica organizada logo abaixo (etapa em que parou, motivo interno, resultado e cada etapa).
- Novo gráfico no topo da seção Performance: "E se os aportes tivessem ido para…". Ele compara a sua carteira real com o que os mesmos aportes, nos mesmos dias, teriam virado em CDI bruto, Ibovespa, IPCA, IFIX e S&P 500 em reais. Todas as curvas começam ligadas; toque no nome da legenda ou no cartão para ocultar/mostrar cada uma, e passe o cursor (ou arraste no celular) para ver os valores de todas na mesma data.
- Dois modos de comparação: "Espelhar meu timing" (padrão) acompanha a sua exposição — quando você vende para o caixa, a sombra estaciona rendendo CDI até a recompra, então o ganho ou a perda de ficar fora do mercado aparece; "Sempre investido" ignora venda/recompra interna e só reage a aportes novos e retiradas. Os cartões abaixo do gráfico mostram o valor final de cada destino e a diferença para a sua carteira, e o botão "?" explica cada índice e cada modo.
- As séries de comparação são guardadas na sua própria planilha e atualizadas sozinhas uma vez por dia, junto do histórico diário — na primeira abertura, o dashboard prepara tudo automaticamente, sem nenhum passo seu. O gráfico carrega junto com o restante da seção, sem espera extra.
- No computador, a aba Notificações das Configurações ganhou o mesmo espaçamento da aba Automações: seções mais organizadas, mais respiro entre os itens e controles alinhados — mais fácil de ler. No celular, nada muda.

## 4.6.42 — A atualização automática agora alcança quem ficou em versões antigas

- Correção importante: em alguns projetos, a atualização automática não terminava e a versão ficava parada, mesmo com a chavinha ligada. Agora ela conclui sozinha também nesses projetos, sem precisar tocar em Atualizar agora.
- Se a atualização automática um dia não concluir, o aviso passa a dizer o que fazer, em vez de uma mensagem genérica.

## 4.6.41 — A nova tentativa das automações agora roda de verdade

- Correção importante: quando uma automação falhava, a nova tentativa automática podia não executar em projetos atualizados pelo modelo novo — e o aviso de falha ficava esperando. Agora a tentativa roda de verdade, e se ela não conseguir rodar, o aviso de falha chega mesmo assim, sem ficar preso.
- Nada muda no seu uso: as automações continuam tentando de novo sozinhas antes de avisar, como na 4.6.39.

## 4.6.40 — Configurações do celular mais claras

- No celular, as telas de Notificações e Automações foram reformuladas: abas alinhadas, títulos inteiros, textos maiores e cards mais compactos.
- Editar virou um lápis e Executar virou um botão de play, mais fáceis de tocar.
- Quando uma automação está com problema, o card mostra só um selo simples — "Tentando de novo" ou "Com problema" — sem caixa de texto. Os detalhes continuam em Ver histórico.
- No computador, nada muda.

## 4.6.39 — Automações tentam de novo sozinhas antes de avisar

- Se uma automação falhar — como o histórico diário ou o backup — ela tenta de novo automaticamente, até 3 vezes, com alguns minutos entre as tentativas. Se der certo em alguma, nada é avisado.
- Você só recebe o aviso de falha se as 3 tentativas falharem. As tentativas aparecem em Automações → Ver histórico.
- Se o histórico diário não rodar no horário, ele se recupera sozinho antes de qualquer aviso.
- A automação "Snapshot diário" agora se chama "Histórico diário".
- No celular, as Configurações ficaram mais fáceis de ler: títulos em uma linha, mais respiro e botões maiores.
- No celular, a cotação atual do Bitcoin aparece no card de Patrimônio, na moeda que você escolheu no filtro.

## 4.6.38 — Topo do celular mais compacto: logo e botões na mesma linha

- No celular, o logo e os botões do topo agora ficam na mesma linha, e a caixa do topo ficou mais baixa, sem espaço vazio.
- A mensagem de atualização de mercado aparece abaixo da caixa do topo, antes do filtro — continua sem cobrir os botões nem atrapalhar os toques.

## 4.6.37 — Topo mais fácil de usar no celular

- No celular, a mensagem de atualização de mercado agora fica numa linha própria, abaixo dos botões do topo — ela não cobre mais os botões nem atrapalha os toques.
- Os botões do topo ficaram maiores no celular, mais fáceis de tocar.

## 4.6.36 — Detecção de versão nova mais confiável

- A conferência de versão nova ficou mais confiável: o dashboard lê a lista pública de versões do jeito certo e mantém o atualizador hospedado como caminho de reserva.
- Em Configurações → Automações, o cartão da atualização automática agora deixa claro que a verificação acontece a cada 15 minutos e que o horário da madrugada é a rede de segurança.
- Os botões das telas de Automações e Atualizações ficaram mais fáceis de tocar no celular.
- Restaurar um backup agora preserva as datas das movimentações exatamente como estavam, em qualquer fuso horário da planilha.

## 4.6.35 — Versão de validação da atualização automática

- Esta é uma versão de validação: ela não muda nenhum comportamento do dashboard.
- O objetivo é confirmar, na prática, que a atualização automática aplica a versão nova sozinha em até 15 minutos após a publicação, com backup e volta automática se algo falhar.
- Se você está lendo isto na tela Novidades sem ter clicado em atualizar, a validação passou.

## 4.6.34 — Madrugada que conclui (e avisa quando não conclui)

- A atualização automática de madrugada foi corrigida: ela localiza a publicação do dashboard do jeito certo antes de trocar a versão, espera a propagação com paciência e, quando o projeto do Google não permite a troca direta, usa o atualizador hospedado — tudo sem clique.
- Se a madrugada não concluir, o dashboard agora mostra o motivo em linguagem simples na próxima abertura, com o botão Atualizar agora — nada falha em silêncio.
- Com a chavinha ligada, a atualização não espera mais a madrugada: o dashboard verifica a cada 15 minutos e aplica a versão nova assim que ela sair. A madrugada continua como rede de segurança, no horário que você escolher em Automações.

## 4.6.33 — Automações editáveis e faixas renovadas


- Em Configurações → Automações, cada gatilho ganhou botão Editar para mudar horário e frequência, e uma chavinha para ligar e desligar — inclusive a atualização de madrugada.
- O histórico das automações dos últimos 2 dias abre pelo botão Ver histórico.
- As faixas de nova versão e de compartilhamento ganharam visual novo, com selo, textos mais claros e botões em pílula — e agora as duas podem aparecer juntas, uma abaixo da outra, cada uma com seu Adiar 24h. Desligar um alerta em Notificações esconde a faixa dele na hora; religar traz de volta se a condição ainda existir.
- Os meses da rentabilidade mês a mês ficaram em branco no tema escuro, mais legíveis.
- Notificações e a escolha de pasta do Drive ganharam mais respiro e organização.

## 4.6.32 — Links do GitHub no endereço atual

- Os links para o GitHub (manifesto, releases, código e guia de atualização) passaram a apontar para o endereço atual do projeto.

## 4.6.31 — Tela de atualização mais simples

- A tela que aparece ao terminar de atualizar ficou mais simples: ela só avisa que a atualização finalizou, com o botão para recarregar o dashboard.

## 4.6.30 — Aviso de automação sem repetição de hora em hora

- Correção importante: o aviso de automação com problema não repete mais de hora em hora. Ele chega uma vez e só volta a avisar se a falha mudar ou depois de alguns dias.

## 4.6.29 — Atualização sem página branca e aba Atualizações rápida

- Correção importante: ao terminar de atualizar, a tela de conclusão mostra a logo do Satoshi Ledger, "Versão atualizada" e o botão "Recarregar o dashboard" — o painel recarrega sozinho só depois de confirmar que a versão nova já está no ar. Se a confirmação demorar ou a recarga automática não sair, a tela fica estável com o botão, sem cair em página branca.
- As mensagens da tela de carregamento ficaram claras e por etapa: "Carregando seu painel…", "Buscando cotações…", "Organizando seus números…" — sem "servidor acordando".
- A aba Atualizações abre na hora mostrando a versão instalada e verifica se há versão nova em segundo plano, sem ficar presa em "Verificando…".

## 4.6.28 — Caixa da atualização automática mais confortável de ler

- A caixa da atualização automática ganhou respiro interno: o texto não fica mais encostado nas bordas e a explicação ficou mais simples.

## 4.6.27 — Chavinha da atualização automática sempre visível

- A chavinha da atualização automática agora aparece sempre em Configurações → Atualizações, mesmo quando você já está na última versão: ligue ou desligue quando quiser.

## 4.6.26 — Atualização de madrugada e botão Atualizar corrigido

- Com a atualização automática ligada, o dashboard se atualiza sozinho de madrugada para a versão nova — sem você precisar clicar. Se algo falhar, ele volta sozinho para a versão anterior.
- Correção importante: o botão Atualizar agora de quem já usa o modelo novo (SLCore) podia mostrar o erro "Não consegui obter o endereço do atualizador". Agora ele abre o atualizador normalmente.
- Ao verificar atualizações e encontrar uma versão nova, a faixa no topo do dashboard aparece na hora.

## 4.6.25 — Aviso de falha que volta após a recuperação e dados isolados por usuário

- Correção importante: se uma automação falhar, voltar a funcionar e falhar de novo, o aviso chega na hora — antes, uma falha repetida logo depois da recuperação podia ficar sem aviso.
- A conferência de segurança e o status das automações agora ficam totalmente isolados por usuário no modelo novo (SLCore): o resultado de um usuário nunca aparece para outro.

## 4.6.24 — Rentabilidade mensal sem mês destacado ao abrir

- Na Rentabilidade mensal, nenhum mês aparece selecionado ao abrir o dashboard — a borda roxa de destaque saiu do mês atual. Tocar em um mês continua funcionando como antes.
- O backup agora mostra só como foi a última execução (ok ou erro), sem o selo de falhas intermitentes depois de um backup bem-sucedido, e o aviso de falha de backup chega no máximo uma vez por dia.

## 4.6.23 — Backup de volta no modelo novo e atualização mais clara

- Correção importante: o backup diário voltou a funcionar no modelo novo (SLCore) — ele busca o código na biblioteca compartilhada, e a restauração continua compatível com os backups antigos.
- O aviso de automação com problema não repete mais sem parar: a mesma falha conhecida avisa uma vez e só volta a avisar se mudar ou depois de três dias.
- Na aba Atualizações, a caixa de versões ficou elegante (você está nesta versão, vai para esta), o botão Atualizar agora ganhou destaque e a última verificação foi para o canto direito do cabeçalho.
- Ao clicar em atualizar, a janela do atualizador abre direto, sem passar por página em branco; ao fechar depois de atualizar, o dashboard carrega sozinho.
- O que muda em cada versão agora aparece em listinha, um item por linha, fácil de ler.
- No seletor de restauração, cada backup mostra só o nome (que já traz a data), sem cortar o título.
- O card da dívida estimada não mostra mais o aviso de estimativa desatualizada — e a coleta horária dos juros se repara sozinha ao abrir o dashboard.
- Nas Novidades, os títulos aparecem inteiros, sem repetir o primeiro item da lista, e a versão que nunca foi publicada foi fundida na anterior.

## 4.6.22 — Correções importantes e gráficos mais fiéis

- Correção importante: ao quitar parte de um empréstimo Aave, o BTC já vendido não volta mais para a carteira — patrimônio e gráfico mostram o valor certo, e registros antigos são reparados automaticamente ao abrir o dashboard.
- A cópia de segurança (backup) e a restauração voltaram a funcionar por completo.
- No celular, as abas das Configurações aparecem inteiras, sem corte nas laterais.
- A conferência de segurança não diz mais "Somente eu" quando o endereço responde para qualquer pessoa: nesse caso o aviso aparece de verdade.
- O botão Desfazer da última atualização aparece também na aba Atualizações (inclusive no modelo sem versões numeradas), e a atualização confere o acesso do endereço antes de trocá-lo.
- Nos gráficos: o último mês não nasce cortado na miniatura de patrimônio, o recorte de 30 dias mostra mais datas no eixo, os meses do eixo de baixo nunca encostam um no outro (espaçamento mínimo garantido também no gráfico pequeno), e passar o mouse ou clicar numa bolinha manda mais que a régua.
- As Novidades da tela Sobre leem o formato real deste arquivo, e valores digitados com letras recebem a mensagem específica do campo.
- Se o GitHub estiver fora do ar, a verificação de atualizações não quebra mais: a aba Atualizações mostra a versão instalada e avisa para tentar de novo.
- A conferência de segurança da abertura não mostra mais o aviso de "não foi possível confirmar" por engano na primeira carga: ela espera a leitura completa (inclusive a leitura de reserva) antes de concluir, e uma falha passageira de leitura não fica guardada por 10 minutos.

- Gráficos de patrimônio e BTC × preço médio com meses distribuídos no eixo X, sem sobreposição.
- Cotação ao vivo a cada 120 segundos, atualizando só os valores no lugar — sem redesenhar a tela nem piscar.
- Recarregamento após a atualização abre o dashboard direto.
- Aba Atualizações reconhece o modelo SLCore pela leitura real do pin instalado.
- A mensagem de câmbio do formulário não desloca mais o campo Valor ao aparecer.

## 4.6.21 — Versão nunca publicada

- Versão nunca publicada: o número 4.6.21 (biblioteca pin 28) foi usado apenas como referência interna de testes; as correções dele foram consolidadas na 4.6.22, por isso a sequência pública salta da 4.6.20 para a 4.6.22.

## 4.6.20

- Nas Movimentações, o ajuste de BTC agora mostra só a etiqueta "Ajuste BTC", sem a sublegenda embaixo — a observação continua guardada e editável ao abrir o ajuste.
- No card da dívida estimada do empréstimo Aave, saiu o pontinho solto depois de "USDT".
- Correção importante: um erro de digitação no código da tela de rentabilidade mensal impedia o dashboard de carregar direito em alguns casos; foi corrigido e agora a suíte de testes compila todo o código para esse tipo de erro não passar de novo.
- O formulário de nova movimentação e a tela de Movimentações agora usam a mesma letra e os mesmos tamanhos do restante do dashboard.

- Correção crítica na migração para o modelo novo: a conferência final comparava a impressão digital do código com um valor calculado de outra forma e reprovava a migração mesmo com tudo certo. Agora a impressão digital é calculada exatamente do mesmo jeito dos dois lados, e a migração conclui.
- A janela de atualização agora usa a mesma letra do dashboard, nos mesmos tamanhos e pesos das Configurações.
- O botão "Ver histórico completo" da rentabilidade mensal agora só alterna o histórico — ele não abre mais o gráfico em tela cheia junto.

## 4.6.19 — Versão nunca publicada

- Versão nunca publicada: o número 4.6.19 foi usado apenas como referência interna de testes; a sequência pública salta da 4.6.18 para a 4.6.20.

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

## 4.6.10

- Passar o mouse numa bolinha do mês mostra o resumo do mês, sem a linha do BTC atrapalhar.
- Expandir um gráfico agora é um clique só.
- O rótulo do gráfico do patrimônio não repete o período.

## 4.6.09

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
e na aba Atualizações. A versão mais recente é a do topo desta lista
(as versões 4.6.00–4.6.07 foram incrementos de teste, consolidados
na 4.6.08).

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
