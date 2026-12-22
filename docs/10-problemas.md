# 10. Problemas comuns

## Antes de tudo: onde olhar

| Sintoma | Primeiro lugar | Função/arquivo |
|---|---|---|
| menu não aparece | planilha recarregada? | `onOpen()` em `src/Code.gs` |
| erro ao abrir o dashboard | implantação/arquivo HTML | `doGet()` em `src/Code.gs` |
| **“Acesso restrito.”** ao abrir | outra conta Google — trava de dono (2.68.0) | entre com a conta dona da planilha |
| erro de fuso **mesmo** com São Paulo | configuração travada no Google | troque para Buenos Aires, salve, e volte para São Paulo |
| Ctrl+V não cola no editor | área de transferência bloqueada (navegador remoto) | menu Editar → Colar, colar em partes, ou `clasp push` |
| número estranho no PM | dados da aba `Aportes` | `calculatePosition_()` |
| DCA não aparece | janela/estado do ciclo | `buildAccumulationPlan_()` |
| Telegram não envia | propriedades | `getIntegrationStatus()` |
| histórico parado | gatilho | `installTriggers_()` / `recordDailySnapshot` |
| **datas como texto** ou moeda sem formato | restauração antiga (antes da 2.72.0) | rode **Padronizar abas**; da 2.72.0 em diante o restore reaplica o formato sozinho |
| **DCA não aparece** | a seção só existe com ciclo ativo (aportes dentro da janela) | é normal em instalação nova; o alerta de DCA continua no Configurações → Notificações |

## Dashboard

| Sintoma | Causa | Solução |
|---|---|---|
| Página em branco | arquivo HTML com nome errado | precisa se chamar `Dashboard` |
| “Script function not found: doGet” | `Code.gs` vazio | cole o código novamente |
| Abre, mas sem dados | nenhuma compra na aba `Aportes` | cadastre uma movimentação |
| Valores em R$ errados | cotação do dólar desatualizada | clique em Atualizar (cache de 5 min) |
| Gráficos vazios | período filtrado sem dados | troque para “Tudo” |
| “Aba Aportes não encontrada” | abas não criadas | rode `setupProject` |
| Filtro de Movimentações sem algumas tags | tags só aparecem com registros na visão | troque período/investidor ou use “Todas as operações” |
| Card de vendas do mês sumiu | não houve venda no mês | comportamento esperado; ele volta na primeira venda |
| Linha Aave sem Editar/Excluir | linhas geradas pela liquidação são gerenciadas pelo empréstimo | use **Editar empréstimo / Liquidar dívida** |
| “Limite de 200 versões” | histórico cheio | Histórico do projeto → excluir versões antigas em massa (preserve a em uso) |

## Planilha

| Sintoma | Causa | Solução |
|---|---|---|
| Histórico diário parado | gatilho não roda | rode `recordDailySnapshot` na mão; confira Gatilhos |
| Números “estranhos” no PM | linha com `Qtd ≠ valor ÷ preço` | edite a linha e corrija |
| Aba `IRPF` não aparece | nenhuma compra marcada | marque uma compra no painel fiscal |
| Dados duplicados | linha cadastrada duas vezes | exclua a duplicada em Movimentações |

## Autorização e implantação

| Erro | Causa | Solução |
|---|---|---|
| “Precisa de autorização” a cada execução | permissões revogadas | rode `setupProject` e autorize de novo |
| URL `/exec` mostra versão antiga | nova versão não publicada | Implantar → Gerenciar → Nova versão |
| “Limite de 200 versões” | muitas implantações | use a URL `/dev` e mantenha uma só implantação |
| “Você não tem permissão” ao abrir a URL | acesso não é “Somente eu” | edite a implantação |

## Atualização automática e migração

| Sintoma | Causa | Solução |
|---|---|---|
| **"Acesso bloqueado: o app Satoshi Ledger não concluiu o processo de verificação do Google — Erro 403: access_denied"** ao clicar em atualizar/migrar | enquanto a verificação oficial do Google não sai, o atualizador só aceita e-mails liberados pelo mantenedor | peça ao mantenedor a liberação do e-mail da sua conta Google; depois clique em atualizar de novo |
| **"O Google ainda não verificou este app"** na autorização | aviso padrão para aplicativos em verificação | **Avançado → Acessar Satoshi Ledger** → escolha sua conta → **Permitir** |
| **"Falha ao gravar o projeto (código 403). Nada foi reapontado."** na migração para o SLCore | a **API do Google Apps Script** está desligada na sua conta (o Google deixa desligada por padrão) | abra <https://script.google.com/home/usersettings>, ligue **API do Google Apps Script**, aguarde um minuto e clique em **Migrar para o SLCore** de novo |
| Ativei a API, mas continua 403 | a tela certa é a de **configurações da conta** (`script.google.com/home/usersettings`), não a "Configurações do projeto" do editor; ou a ativação ainda não propagou | confira o link, aguarde alguns minutos e tente de novo; persistindo, anote a mensagem completa e peça ajuda |
| Toquei em Atualizar agora e não concluiu | o dashboard mostra o motivo em linguagem simples em **Configurações → Atualizações** (link "mostrar log detalhado") | leia o motivo e tente de novo; se falar de autorização, refaça a autorização do atualizador; a atualização é manual, nada sobe sozinho |

## APIs

| Sintoma | Causa | Solução |
|---|---|---|
| Preço congelado | API fora do ar / limite | aguarde; o app usa o último valor do cache |
| Régua on-chain vazia | API de dados on-chain indisponível | normal; o resto continua funcionando |
| Data do halving mudando | estimativa por altura de bloco | é esperado (varia alguns dias) |

## Telegram

| Erro | Solução |
|---|---|
| `chat not found` | mande uma mensagem para o bot e confira o chat id |
| `Unauthorized` | gere novo token no @BotFather |
| Mensagem não chega | confira token/chat id no dashboard e rode o teste |

## Como recomeçar do zero (sem perder dados)

1. **Backup e restauração → Fazer backup agora** (menu da planilha).
2. Se algo continuar errado, edite a linha problemática na aba `Aportes`.
3. Rode **Reconstruir históricos**.
4. Recarregue o dashboard.

## Como pedir ajuda

Ao abrir uma issue neste repositório, informe:

- o que você fez;
- o que esperava;
- o que aconteceu (mensagem de erro completa);
- a versão mostrada no rodapé do dashboard.

**Nunca** cole token do Telegram, URL da sua implantação ou dados pessoais.
