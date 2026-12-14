# Atualizar o Satoshi Ledger — de qualquer versão para a mais recente

Este guia vale para **qualquer versão de origem**: com selo, sem selo, de ontem
ou de meses atrás. Atualizar é **trocar o código**; seus dados (Aportes,
Histórico, IRPF, Caixa, Moedas e Propriedades do script) **não são tocados**.

> A partir da **4.5.0** o botão **Upgrade** dentro do dashboard foi removido.
> A atualização é manual e independente da versão instalada.

---

## Receita rápida

1. **Backup:** `Arquivo → Fazer uma cópia` na planilha.
2. **Baixe o código mais recente** do diretório **`main`** (não de uma release antiga):
   - arquivos: https://github.com/eduardodba/satoshi-ledger-guia/tree/main/src
   - zip: https://github.com/eduardodba/satoshi-ledger-guia/archive/refs/heads/main.zip
3. No Apps Script, **substitua os 5 arquivos e o manifesto** da tabela abaixo.
4. Rode **₿ Satoshi Ledger → Configurar / atualizar projeto**.
5. **Publique uma nova versão** do web app (`Implantar → Gerenciar implantações`).
6. Recarregue com cache limpo e confira o selo da versão no rodapé/Sobre.

> **Por que `main` e não Releases?** A fonte oficial é `main/src`; as releases
> são histórico. Para instalar, use sempre o diretório `main`.

---

## 1. Descubra sua versão (opcional)

No dashboard, o rodapé e o botão **Sobre** mostram a versão instalada.
Se não houver número, você está numa versão muito antiga — o processo abaixo
continua valendo.

## 2. Baixe e substitua os arquivos

Substitua **todos** os arquivos abaixo. É o caminho mais seguro para qualquer
versão de origem.

| Arquivo | Obrigatório | Para que serve |
|---|---|---|
| `src/Code.gs` | ✅ | servidor: cálculos, planilha, gatilhos |
| `src/Dashboard.html` | ✅ | interface do dashboard |
| `src/Email.gs` | ✅ | relatório mensal por e-mail |
| `src/Cotacao.gs` | ✅ | cotação do BTC e do dólar |
| `src/GravaHistoricoMensal.gs` | ✅ | histórico mensal manual |
| `src/appsscript.json` | ✅ quando o manifesto/escopos mudam | runtime, fuso, web app e permissões |

### Como colar no editor

1. Abra o arquivo no GitHub e clique em **Raw**.
2. No Apps Script, abra o arquivo de mesmo nome.
3. `Ctrl/Cmd + A` → `Ctrl/Cmd + V` → `Ctrl/Cmd + S`.
4. Repita para os 5 arquivos e o manifesto.
5. Se algum arquivo não existir no seu projeto, crie com **+ → Script** (`.gs`) ou **+ → HTML** (`Dashboard.html`).

## 3. Rode o setup

Na planilha, recarregue e use **₿ Satoshi Ledger**:

| Comando | Quando |
|---|---|
| **Configurar / atualizar projeto** | sempre, depois de atualizar |
| **Padronizar abas (formato)** | se a versão mexeu no formato |
| **Reconstruir históricos** | só se os gráficos parecerem errados |

## 4. Publique o web app

`Implantar → Gerenciar implantações → editar (lápis) → Versão: Nova versão → Implantar`.

A URL `/exec` continua a mesma. **Sem esse passo**, o navegador pode continuar
servindo o código antigo — é o erro mais comum de “atualizei e não mudou nada”.

## 5. Confira

- Recarregue com **Ctrl+Shift+R** (ou Cmd+Shift+R).
- Confira a versão no rodapé/Sobre.
- Abra **Configurações → Backup e restauração** e faça um backup manual.
- Abra **Configurações → Automações** e confira os 6 gatilhos ativos.
- Abra o dashboard no celular uma vez e confira a navegação/anchor.
- Abra **Configurações → Backup e restauração → Ver backups / restaurar**, selecione um backup e use **Validar** (sem restaurar).
- Se o Google pedir autorização por escopo novo, aceite; é o seu próprio projeto.

---

## Problemas comuns

| Sintoma | Causa | Solução |
|---|---|---|
| Continuo vendo a versão antiga | faltou publicar nova versão do web app | `Gerenciar implantações → editar → Nova versão` + cache limpo |
| “Aba X não encontrada” | versão nova criou aba | rodar **Configurar / atualizar projeto** |
| Gráficos estranhos | histórico não reconstruído | rodar **Reconstruir históricos** |
| Pediu autorização de novo | escopo novo (Drive/Apps Script) | aceitar e recarregar |
| Backup não abre | aba do 4.5.0 corrigida na 4.5.1+ | atualizar e recarregar |
| Quero voltar atrás | — | restaure a cópia da planilha ou um backup do zip |

> **Não** é necessário ativar a Apps Script API para a atualização manual.
> Essa API só era usada pelo antigo botão Upgrade, removido na 4.5.0.

---

## Checklist

- [ ] Fiz uma cópia da planilha
- [ ] Baixei o `main/src` atual
- [ ] Substituí os 5 arquivos e o manifesto
- [ ] Rodei **Configurar / atualizar projeto**
- [ ] Publiquei **Nova versão** do web app
- [ ] Recarreguei com cache limpo
- [ ] Conferi a versão no rodapé/Sobre
- [ ] Abri **Ver backups / restaurar** e **validei** um backup (sem restaurar)
