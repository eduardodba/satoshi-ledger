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

### A tela de autorização do Google

Na primeira atualização automática (ou na migração), o Google pede a sua
autorização para o **SL Atualizador** — o aplicativo que troca a versão
do Satoshi Ledger no **seu** projeto, rodando como você. Ele só faz isso:
lê o seu projeto, troca a versão da biblioteca, confere o resultado e
volta atrás se algo falhar. Ele não acessa a sua planilha nem os seus
dados financeiros.

Duas telas podem aparecer:

- **"O Google ainda não verificou este app"** (ou "app não verificado"):
  clique em **Avançado → Acessar Satoshi Ledger**, escolha a sua conta e
  clique em **Permitir**. É o aviso padrão do Google para aplicativos que
  ainda estão passando pelo processo de verificação dele.
- **"Acesso bloqueado: o app Satoshi Ledger não concluiu o processo de
  verificação do Google — Erro 403: access_denied"**: o aplicativo do
  atualizador já está publicado e a autorização é aberta a qualquer
  conta do Google — não é preciso pedir liberação do seu e-mail ao
  mantenedor. Se essa tela aparecer, o mais comum é a autorização ter
  sido cancelada ou aberta em outra conta: feche a janela, confirme
  que o dashboard está aberto na conta dona da cópia e tente atualizar
  de novo — a tela passa a ser a de "app não verificado" acima. Seus
  dados não são afetados: a atualização simplesmente não começa.

Com a chavinha **Atualização automática** ligada (na mesma aba), cada versão
nova é aplicada sozinha — em segundo plano ou, no mais tardar, ao abrir o
dashboard. Em projetos novos, o Google não permite a troca em segundo plano;
nesses casos você verá "Aplicando a versão nova…" por alguns segundos ao abrir
o dashboard, e ele recarrega já atualizado, sem nenhum toque.

> **Você está na 4.6.44 ou numa versão SLCore anterior?** A aplicação ao
> abrir o dashboard chegou na 4.6.45, então a sua versão atual ainda não
> consegue subir sozinha em projetos novos. Faça um último toque em
> **Atualizar agora** (passo 3 acima) para chegar à 4.6.45. Daí em diante,
> com a chavinha ligada, as versões novas sobem sozinhas ao abrir o
> dashboard. Confira a sua versão no rodapé ou em **Sobre**.

Se a aba disser que você já está atualizado, nada a fazer. O caminho manual
abaixo continua válido como alternativa e como reserva. Detalhes de
implantação, migração e recuperação:
[docs/IMPLANTACAO-E-ATUALIZACAO.md](docs/IMPLANTACAO-E-ATUALIZACAO.md).

---

## Caminho alternativo: atualização manual

## Receita rápida

1. **Backup:** `Arquivo → Fazer uma cópia` na planilha.
2. **Baixe o código mais recente** do diretório **`main`** (não de uma release antiga):
   - arquivos: https://github.com/eduardodba/satoshi-ledger/tree/main/src
   - zip: https://github.com/eduardodba/satoshi-ledger/archive/refs/heads/main.zip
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
| "Acesso bloqueado… Erro 403: access_denied" ao atualizar | autorização cancelada ou aberta em outra conta (o app já está publicado; não há liberação por e-mail) | feche a janela, abra o dashboard na conta dona da cópia e tente de novo |
| "Falha ao gravar o projeto (código 403)" na migração | API do Google Apps Script desligada na sua conta | ligue em <https://script.google.com/home/usersettings>, aguarde um minuto e tente de novo |

> **Não** é necessário ativar a Apps Script API para a atualização manual.
> Na **migração para o SLCore**, ative a API antes de migrar: abra
> <https://script.google.com/home/usersettings> e ligue **API do Google
> Apps Script** (é um interruptor único, na sua conta; aguarde um minuto).
> Sem isso, a migração para com "Falha ao gravar o projeto (código 403)" —
> nada é alterado; ligue a API e clique em **Migrar para o SLCore** de novo.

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
