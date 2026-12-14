# 5. Gatilhos (automação)

> **Onde está no código**
> - 📄 [`src/Code.gs`](../src/Code.gs) → função **`installTriggers_()`** (cria os gatilhos)
> - 📄 [`src/Code.gs`](../src/Code.gs) → funções executadas: **`recordDailySnapshot`**, **`sendMonthlyReportIfNeeded`**, **`sendWeeklyDcaAlert`**

Gatilhos são “despertadores” do Google: rodam uma função do seu script num
horário definido, mesmo com o navegador fechado.

## O que é criado automaticamente

Quando você roda **`setupProject`** (passo F do [`03-apps-script.md`](03-apps-script.md)),
são criados **seis** gatilhos: cinco em `installTriggers_()` e o do backup em
`garantirTriggerBackup_()`.

| Função executada | Quando roda | O que faz | Desde |
|---|---|---|---|
| `recordDailySnapshot` | todo dia ~21h | grava a linha do dia no `Histórico Diário` | 2.39 |
| `sendMonthlyReportIfNeeded` | todo dia ~22h | no dia 1º, envia o resumo do mês por e-mail e/ou Telegram | 2.39 |
| `sendWeeklyDcaAlert` | toda quarta ~13h | manda o aporte da semana no Telegram (**só se faltar aportar**) | 2.39 |
| `sendAaveLoanAlert` | de hora em hora | avisa quando a margem de liquidação do Aave aperta | 2.42 |
| `sendWeeklySummary` | todo domingo ~20h | resumo da semana no Telegram (se ativado no painel) | 2.45 |
| `backupDiario` | todo dia ~3h | zip da planilha, propriedades e código na pasta `Backup` | 2.69 |

> O backup diário **só existe a partir da 2.69.0**. Se você instalou uma versão
> anterior e não atualizou, ele não aparece — e não há backup automático.

> O horário é aproximado: o Google escolhe o minuto dentro daquela hora. O fuso
> é o das **Configurações do projeto** (veja [`03`](03-apps-script.md)).

Você **não precisa criar nada à mão** se usou o `setupProject`. Os seis já estão
ativos (o resumo semanal e o alerta do Aave só enviam se estiverem ligados no
Configurações → Notificações).

## Como conferir

No editor do Apps Script: ícone de **relógio (⏰) → Gatilhos**.
Devem aparecer **seis** linhas, uma por função da tabela acima.

Se faltar algum, rode `setupProject` de novo — a função é **idempotente** (não
duplica o que já existe; veja `ensureTrigger_` em `Code.gs`).

## Como rodar na mão (para testar)

No editor, escolha a função no seletor superior e clique em **Executar**:

| Função | O que acontece |
|---|---|
| `recordDailySnapshot` | grava o snapshot de hoje agora |
| `sendWeeklyDcaAlert` | envia o alerta do DCA agora (se estiver na janela) |
| `sendMonthlyReportIfNeeded` | força o envio do relatório do mês |
| `rebuildHistories` | recalcula `Histórico Diário` e `Mensal` a partir de `Aportes` |

Pela planilha, o menu **₿ Satoshi Ledger** dá acesso aos mesmos comandos.

## Quer mudar o horário? (SUBSTITUIR)

Os horários estão em `Code.gs`, dentro de `installTriggers_()`:

```js
// ⏰ 21h — snapshot diário
ensureTrigger_('recordDailySnapshot', function () {
  ScriptApp.newTrigger('recordDailySnapshot').timeBased().everyDays(1).atHour(21).create();
});

// ⏰ 22h — relatório mensal
ensureTrigger_('sendMonthlyReportIfNeeded', function () {
  ScriptApp.newTrigger('sendMonthlyReportIfNeeded').timeBased().everyDays(1).atHour(22).create();
});

// ⏰ quarta 13h — alerta do DCA
ensureTrigger_('sendWeeklyDcaAlert', function () {
  ScriptApp.newTrigger('sendWeeklyDcaAlert').timeBased().onWeekDay(ScriptApp.WeekDay.WEDNESDAY).atHour(13).create();
});
```

Para mudar:

1. **SUBSTITUA** o número em `.atHour(21)` pelo horário desejado (formato 24h).
   Para trocar o dia: `ScriptApp.WeekDay.WEDNESDAY` → `TUESDAY`, `MONDAY`, etc.
2. **Apague o gatilho antigo** em ⏰ → Gatilhos (senão ficam dois).
3. Rode `setupProject` (ou `installTriggers_`) para criar o novo.

> `installTriggers_` só cria o que não existe. Se você mudou o horário e não
> apagou o antigo, os dois continuam ativos — por isso o passo 2.

## Limites que você deve conhecer

| Limite | Valor | Impacto aqui |
|---|---|---|
| Tempo de execução por chamada | 6 min (conta gratuita) | recálculo muito longo pode precisar rodar em partes |
| Gatilhos por projeto | ~20 | não é problema |
| Emails por dia | 100 | o relatório mensal usa 1 |
| Chamadas de URL externa | 20.000/dia | o app usa poucas (cache de 5 min a 6 h) |

## Quando o snapshot não grava

Sintomas: o gráfico fica “parado” no último dia.

1. Confira em **⏰ → Gatilhos** se `recordDailySnapshot` existe.
2. Rode `recordDailySnapshot` na mão e veja se aparece linha nova.
3. Se a aba `Histórico Diário` estiver **protegida**, o script não escreve —
   remova a proteção.
4. Autorização revogada (troca de senha, por exemplo) derruba os gatilhos: rode
   `setupProject` e autorize de novo.

## Backup automático

Existe, e vem ligado. `setupProject` cria o gatilho `backupDiario`, que roda
**todo dia às 3h** e salva um zip na pasta **`Backup`**, dentro da pasta da
planilha.

- **Conteúdo do zip**: `planilha.xlsx`, `dados.json`, `propriedades.json` e o
  código do projeto.
- **Retenção**: 7 dias; o que passa disso é apagado automaticamente.
- **Sem o gatilho?** Menu **Backup e restauração → Fazer backup agora** cria o
  gatilho na primeira execução.

Para conferir e restaurar: menu **Backup e restauração → Ver backups / restaurar…**.
