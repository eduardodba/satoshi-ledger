# Atualizar o Satoshi Ledger — de qualquer versão para a mais recente

Este guia vale para **qualquer versão de origem**: com selo, sem selo, de ontem
ou de meses atrás. Atualizar é **trocar o código**; seus dados (Aportes,
Histórico, IRPF, Caixa, Moedas e Propriedades do script) **não são tocados**.

---

## Caminho principal: atualização automática (SLCore)

Desde a linha 4.6, o caminho recomendado é o automático, dentro do próprio
dashboard — sem colar código:

1. Abra o dashboard e vá em **Configurações → Atualizações**.
2. A aba mostra a versão instalada e, no modelo SLCore, o número da biblioteca
   (pin) lido do projeto.
3. Havendo versão nova, clique em **Atualizar agora** e autorize uma única vez.
   A janela acompanha as etapas em linguagem simples, faz backup de segurança
   antes da troca, confere o resultado e só então mostra **"Atualizado com
   sucesso"** — com **Desfazer** disponível para voltar à versão anterior.
4. Quem ainda está no **modelo clássico** (código colado no projeto) vê na
   mesma aba a **migração assistida** para o SLCore: o endereço do dashboard
   continua o mesmo, o acesso da publicação é preservado e conferido, e o
   Desfazer volta ao modelo anterior.

Se a aba disser que você já está atualizado, nada a fazer. O caminho manual
abaixo continua válido como alternativa e como reserva. Detalhes de
implantação, migração e recuperação:
[docs/IMPLANTACAO-E-ATUALIZACAO.md](docs/IMPLANTACAO-E-ATUALIZACAO.md).

---

## Caminho alternativo: atualização manual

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
- **Se você veio de uma versão sem o botão de atualizar:** depois de
  conferir a versão nova, abra **Configurações → Atualizações** e clique em
  **Migrar para o SLCore**. É essa segunda etapa que liga a atualização
  automática; sem ela, você continua no modelo clássico e cada atualização
  futura volta a ser manual.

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
> Na **migração para o SLCore**, se o atualizador pedir, ative a Apps Script
> API na tela indicada (é um interruptor único, na sua conta).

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
