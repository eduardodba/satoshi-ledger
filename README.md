<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="images/logo-satoshi-ledger-dark.png">
    <img src="images/logo-satoshi-ledger-light.png" alt="Satoshi Ledger" width="380">
  </picture>
</p>

# Satoshi Ledger — controle de carteira de Bitcoin no Google Sheets

Um **dashboard completo de carteira de Bitcoin** que roda 100% dentro do Google:
a planilha é o banco de dados, o Google Apps Script é o servidor e o dashboard é
uma página web publicada por ele (funciona no computador e no celular).

Este repositório é um **guia de instalação do zero**, para quem nunca programou.
O caminho recomendado é **pelo modelo**: você faz uma cópia da planilha modelo
(ela já vem com todas as abas e o programa dentro), publica, autoriza e usa —
sem colar código. Quem preferir montar tudo na mão continua podendo: o caminho
manual segue documentado como alternativa e referência de auditoria. Nenhuma
assinatura, nenhum servidor, nenhum cartão de crédito — só uma conta Google
(e, opcionalmente, um bot no Telegram).

> **Escopo:** o projeto é feito **exclusivamente para Bitcoin**. Não há suporte a
> outras criptomoedas, corretoras ou ativos. Tudo é contado em BTC e convertido
> para dólar e real.

---

## Índice

- [O que você vai ter](#o-que-você-vai-ter-no-final)
- [Instalação pelo modelo (recomendado)](#instalação-pelo-modelo--recomendado) · [Guia completo](docs/00-instalacao-modelo.md) · [Instalação manual](#instalação-manual-alternativa-e-auditoria)
- [Atualizar](#já-tem-instalado-atualizar) · [Telas](#telas-do-dashboard) · [Backup](#backup-e-recuperação) · [Problemas](#problemas-comuns)
- [Privacidade e seus dados](#privacidade-e-seus-dados)

---

## O que você vai ter no final

**No computador:**

![Dashboard no computador](images/pc-resumo.jpg)

**No celular:**

<p>
<img src="images/celular-resumo.jpg" width="200" alt="Resumo">
<img src="images/celular-dca.jpg" width="200" alt="DCA">
<img src="images/celular-movimentacoes.jpg" width="200" alt="Movimentações">
</p>

> Todas as imagens deste repositório foram geradas com **dados fictícios** e
> nenhuma contém informação real de qualquer pessoa. Veja a galeria completa em
> [Telas do dashboard](#telas-do-dashboard).

### O que o dashboard mostra

| Seção | O que entrega |
|---|---|
| **Resumo** | patrimônio, quantidade de BTC, preço médio, lucro, aportado, caixa, ROI |
| **Bases de custo** | onde o preço está em relação a LTH, realized price, STH, seu PM, PM de 200 semanas e spot |
| **Performance** | patrimônio × custo e preço do BTC × seu preço médio |
| **DCA** | aporte da semana, cota, ciclo de 32 semanas e gráfico do ciclo |
| **Empréstimo Aave** | cada aporte com data, BTC, valor em US$ e investidor; Total emprestado digitado em US$; BTC comprado e dívida calculados; health factor, LTV e liquidação |
| **Rentabilidade mensal** | mapa de calor dos últimos 12 meses |
| **Movimentações** | histórico completo com edição e exclusão |
| **Análise detalhada** | insights da carteira, do DCA e projeção de cenários |
| **Modo fiscal** | controle separado do que você declara à Receita |
| **Notificações** | cada aviso escolhe o canal e tem seu próprio botão de teste |
| **Automações** | status dos jobs, última execução, histórico e “Executar agora” |
| **Backup automático** | todo dia às 3h, zip único na pasta `Backup`, retenção de 7 dias |
| **Restauração** | valida e restaura qualquer dia, com backup do estado atual antes |
| **Privacidade** | borra valores, gráficos, DCA, régua e empréstimo com um clique |
| **Novidades** | o que entrou em cada versão, direto no painel |

---

## Antes de começar

Você precisa de:

- [ ] uma conta Google (Gmail) — é onde a planilha e o dashboard vivem
- [ ] um computador com navegador (a montagem é mais fácil no computador)
- [ ] **poucos minutos** pelo modelo (cerca de 40 minutos no caminho manual)
- [ ] opcional: Telegram instalado no celular (para receber alertas)

Você **não** precisa de: servidor, hospedagem, domínio, cartão de crédito,
chave de API paga ou conhecimento em programação.

---

## Resumo do que fazer (leia antes de começar)

**Pelo modelo (recomendado):**

| O que | Onde | Ação |
|---|---|---|
| Cópia da planilha modelo | link do modelo | **FAZER UMA CÓPIA** (abas e programa vêm junto) |
| Implantação do web app | Apps Script → Implantar | **CRIAR** (já vem pré-configurada) |
| Autorização | telas do Google | **PERMITIR** (marcar todas as caixas) |
| Chave do Apps Script | script.google.com/home/usersettings | **ATIVAR** (para a atualização automática) |
| Migração para o automático | dashboard → Configurações → Atualizações | **ATUALIZAR AGORA** (uma vez) |
| Gatilhos | criados na instalação | automático |

**No caminho manual** (alternativa), você cria as 4 abas com cabeçalhos, cola os
5 arquivos de código + manifesto de `src/`, roda `setupProject` e publica —
detalhes na [instalação manual](#instalação-manual-alternativa-e-auditoria).

### Mapa: qual arquivo colar em qual lugar (caminho manual)

| Arquivo do repositório | Crie no editor como | Tipo | Obrigatório |
|---|---|---|---|
| [`src/Code.gs`](src/Code.gs) | `Code` (o `Código.gs` que já existe) | Script | **sim** |
| [`src/Dashboard.html`](src/Dashboard.html) | `Dashboard` | **HTML** | **sim** |
| [`src/Email.gs`](src/Email.gs) | `Email` | Script | **sim** |
| [`src/GravaHistoricoMensal.gs`](src/GravaHistoricoMensal.gs) | `GravaHistoricoMensal` | Script | opcional |
| [`src/Cotacao.gs`](src/Cotacao.gs) | `Cotacao` | Script | opcional |

> O `src/appsscript.json` **não** é colado na lista de arquivos do editor: ele é o **manifesto** do projeto.
> **Desde a 2.69 ele importa**: é lá que ficam os escopos (`script.projects`, `script.container.ui`) que o backup e as janelas do menu usam.
> Sem ele, o backup sai **sem os arquivos de código** (o restore continua funcionando, mas o zip fica incompleto).

Cada documento abaixo repete esses apontamentos no ponto exato, com o bloco
**“Onde está no código”**.

---

## Instalação (pelo modelo — recomendado)

O Satoshi Ledger roda na **sua** conta do Google: a planilha e o programa ficam
no seu Drive, sem compartilhar nada com ninguém. A instalação é feita uma única
vez e leva poucos minutos. Depois dela, as versões novas sobem sozinhas.

> Se você tem mais de uma conta do Google aberta no navegador, confira o avatar
> no canto superior direito: a cópia precisa nascer na conta que vai usar o
> painel. Na dúvida, abra o link do modelo em uma **janela anônima** e entre só
> com a conta certa.

### Passo 1 — Fazer a sua cópia

1. Abra o link do modelo: https://docs.google.com/spreadsheets/d/1vKpnNynyrkgCr_f_xRyI-0hrnBYRrde3QroBg-0228k/copy
2. Clique em **Fazer uma cópia**. O Google avisa que o programa (Apps Script) também é copiado — é assim mesmo.
3. A cópia nasce no seu Google Drive, já com todas as abas e o programa dentro. Você pode renomear para o nome que quiser.

### Passo 2 — Publicar e autorizar

1. Abra a sua cópia e clique em **Extensões → Apps Script**. (Se o menu mostrar "Processando…" por alguns segundos, aguarde.)
2. Clique em **Implantar → Nova implantação**. Você não precisa mexer em nenhum arquivo.
3. A implantação já vem pronta: **App da Web**, **Executar como: Eu**, **Quem pode acessar: Somente eu**.
4. Clique em **Implantar** e depois em **Autorizar acesso**. Escolha a sua conta; o Google pode pedir confirmação no celular — aprove.
5. Se aparecer o aviso de aplicativo não verificado, continue: em inglês, **"Go to Satoshi Ledger (unsafe)"**; em português, **Avançado → Acessar Satoshi Ledger (não seguro)**. O aviso aparece porque o aplicativo é seu, criado na sua conta.
6. Marque **todas** as caixas de permissão (**"Select all"** / **"Selecionar tudo"**) e clique em **Permitir** / **Continuar**.
7. Copie o endereço que termina em **/exec**: é o link do seu painel. Guarde nos favoritos.

### Passo 3 — Ligar a chave do Apps Script

1. Abra **script.google.com/home/usersettings** (na mesma conta). Se um aviso cobrir a tela, feche-o.
2. Ative a opção **Google Apps Script API**.

Sem essa chave, o painel abre, mas não se atualiza sozinho.

### Pronto: abrir e migrar

1. Abra o link do seu painel. **A primeira abertura leva até uns 30 segundos** — é normal, aguarde.
2. Vá em **Configurações → Atualizações** e toque em **Atualizar agora**. O atualizador pode pedir uma autorização própria (mesmo caminho: continuar e marcar todas as caixas). Essa etapa troca o modelo clássico pelo modelo automático (SLCore), mantendo o mesmo link e os mesmos dados.
3. Quando terminar, recarregue o painel.

A partir daí, com a atualização automática ligada, cada versão nova é aplicada
sozinha — em segundo plano ou, no mais tardar, ao abrir o dashboard — com
backup e volta automática se algo der errado. Em projetos novos, o Google não
permite a troca em segundo plano; nesses casos você verá "Aplicando a versão
nova…" por alguns segundos ao abrir o dashboard, e ele recarrega já
atualizado, sem nenhum toque. O
código que roda no seu painel é o deste repositório — a seção de auditoria
mostra como conferir.

Depois de instalar, siga para o [Passo 4.5 — Carregar o histórico de preços](#passo-45--carregar-o-histórico-de-preços-uma-vez)
e o [Passo 5 — Registrar as primeiras compras](#passo-5--registrar-as-primeiras-compras).

### Problemas comuns (instalação pelo modelo)

- **A cópia nasceu na conta errada** — apague a cópia e refaça o passo 1 na conta certa (janela anônima ajuda).
- **Aplicativo não verificado** — esperado na primeira autorização; continue pelo link "(unsafe)" / "(não seguro)" e marque todas as caixas.
- **Erro 403 pedindo a mesma conta do dashboard** — o atualizador abriu em outra conta; reabra o painel na conta dona da cópia e toque em **Atualizar agora** de novo.
- **Erro 403 sem falar de conta** — a chave do passo 3 está desligada; ative e tente de novo.
- **Tela branca** — aguarde ~30 s e recarregue; confira "Somente eu" e a conta.
- **"Não foi possível confirmar se seu dashboard está restrito"** — confira em **Configurações → Segurança**; com a implantação em "Somente eu" e a planilha restrita, está tudo certo (a confirmação pode levar um pouco na primeira vez).

📖 Guia completo, com os mesmos passos e mais detalhes: [`docs/00-instalacao-modelo.md`](docs/00-instalacao-modelo.md)

---

## Instalação manual (alternativa e auditoria)

Quem preferir montar tudo na mão — ou quiser auditar arquivo por arquivo —
pode seguir o caminho manual abaixo: criar a planilha, colar os arquivos de
`src/` e o manifesto no editor, configurar e publicar. O resultado é o mesmo
painel; o modelo só elimina a etapa de colagem. Os guias detalhados continuam
em [`docs/01-planilha.md`](docs/01-planilha.md) e
[`docs/03-apps-script.md`](docs/03-apps-script.md).

## Passo 1 — Criar a planilha

1. Abra <https://sheets.new> (cria uma planilha em branco).
2. Renomeie para algo como **`Minha carteira BTC`**.
3. Crie as abas e cole os cabeçalhos exatamente como estão aqui:

| Aba | Cabeçalhos (linha 1) |
|---|---|
| `Aportes` | `Aporte` · `Token` · `Aporte $` · `Cotação $` · `Cotação R$` · `Qtd` · `Investidor` · `Origem` |
| `Histórico Diário` | `Data` · `Saldo USD` · `Saldo R$` · `QTD BTC` · `PM BTC` · `COTAÇÃO BTC` |
| `Histórico Mensal` | `Mês` · `Saldo USD Primeiro Dia (Mês)` · `Saldo USD Último Dia (Mês)` · `Saldo R$ Primeiro Dia (Mês)` · `Saldo R$ Último Dia (Mês)` · `Aporte / Resgate` |
| `Moedas` | `Ativo` · `Cotação` · `Símbolo` |

> A aba `IRPF` é criada sozinha na primeira execução — não precisa criar.

**Detalhe importante:** a aba `Aportes` é a única que você vai preencher à mão
(ou pelo dashboard). As outras são geradas automaticamente.

📖 Guia detalhado: [`docs/01-planilha.md`](docs/01-planilha.md)

---

## Passo 2 — Criar o projeto no Google Apps Script

1. Na planilha, menu **Extensões → Apps Script**.
2. Apague todo o conteúdo do arquivo `Código.gs`.
3. Copie o conteúdo de [`src/Code.gs`](src/Code.gs) deste repositório e cole.
4. À esquerda, em **Arquivos → + → HTML**, crie um arquivo chamado **`Dashboard`**
   (sem `.html` no nome).
5. Copie o conteúdo de [`src/Dashboard.html`](src/Dashboard.html) e cole nele.
6. Crie os demais scripts — **Arquivos → + → Script** — com estes nomes:
   `Email`, `GravaHistoricoMensal`,
   `Cotacao`. Cole o arquivo de mesmo nome de `src/`.

> Só `Code`, `Dashboard` e `Email` são obrigatórios. `GravaHistoricoMensal` e
> `Cotacao` são opcionais (os outros dois habilitam gravação manual de histórico e
> teste de cotação). No upgrade, substitua todos os arquivos que existirem no
> projeto; o recomendado é substituir os 5 para não misturar versões.

7. Salve (Ctrl/Cmd + S).

> O nome do arquivo HTML **precisa** ser exatamente `Dashboard`, porque o código
> procura por esse nome ao abrir a página.

Se preferir usar o `clasp` (linha de comando) ou quiser entender o que cada
arquivo faz: [`docs/03-apps-script.md`](docs/03-apps-script.md)

## Passo 2.5 — Aplicar o manifesto (`appsscript.json`)

1. No editor: **Configurações do projeto**.
2. Marque **Mostrar o arquivo de manifesto `appsscript.json` no editor**.
3. Abra `appsscript.json`, apague o conteúdo e cole o de [`src/appsscript.json`](src/appsscript.json).
4. Salve (Ctrl/Cmd + S).

O manifesto define nome, fuso, permissões e o webapp. Sem ele, o backup pode sair
sem os arquivos de código.

---

## Passo 3 — Configurar o projeto

1. No editor do Apps Script, selecione a função **`setupProject`** na barra
   superior e clique em **Executar** (ela está em `src/Code.gs`).
2. O Google vai pedir autorização:
   - **Revisar permissões** → escolha sua conta
   - **Avançado** → **Acessar (não seguro)** — é normal, o script é seu
   - **Permitir**
3. Volte na planilha: as abas foram formatadas, os cabeçalhos conferidos e os
   **gatilhos automáticos** criados.

Se der erro de fuso horário, ajuste em **Arquivo → Configurações do projeto →
Fuso horário** para o seu (ex.: `America/Sao_Paulo`).

📖 [`docs/03-apps-script.md`](docs/03-apps-script.md)

Depois de instalar, ligue a atualização automática em
**Configurações → Atualizações** (ou migre para o SLCore, se você veio do
modelo clássico). Na primeira vez, o Google pede duas coisas: a
autorização do atualizador e, na migração, a **API do Google Apps Script**
ligada na sua conta. O passo a passo, incluindo as telas de aviso do
Google, está em
[`docs/IMPLANTACAO-E-ATUALIZACAO.md`](docs/IMPLANTACAO-E-ATUALIZACAO.md).

---

## Passo 4 — Publicar o dashboard (web app)

1. No editor do Apps Script, clique em **Implantar → Nova implantação**.
2. Tipo: **App da Web**.
3. Preencha:
   - **Descrição:** `dashboard`
   - **Executar como:** `Eu` (seu e-mail)
   - **Quem tem acesso:** `Somente eu`
4. Clique em **Implantar** e copie a **URL do app da Web**.
5. Abra a URL no navegador — o dashboard carrega vazio (ainda não há dados).

> Guarde essa URL. Ela é o seu dashboard. No celular, abra a mesma URL e use
> “Adicionar à tela de início” para virar um ícone de app.

⚠️ **Nunca** publique com acesso “Qualquer pessoa”, a menos que queira que
qualquer um com o link veja seus dados.

Além do acesso **Somente eu**, a partir da **2.68.0** o projeto tem uma **trava de dono**: só a conta dona da planilha consegue abrir o dashboard e alterar dados. Se abrir a URL com outra conta Google, aparece **“Acesso restrito.”** — troque para a conta dona.

📖 [`docs/04-publicar.md`](docs/04-publicar.md)

---

## Passo 4.5 — Carregar o histórico de preços (uma vez)

A planilha nova tem `Histórico Diário` e `Histórico Mensal` vazios, então os
gráficos de **patrimônio** e de **BTC × preço médio** começam em branco.

Depois de cadastrar seus aportes:

1. Menu **₿ Satoshi Ledger → Carregar histórico de preços (1º uso)**.
2. Aguarde o aviso “*N dia(s) adicionado(s)*”.
3. Recarregue o dashboard: os gráficos aparecem completos.

A rotina preenche **do primeiro aporte até hoje** com o fechamento diário do BTC
(Coinbase, com Kraken de reserva), **sem sobrescrever** nada. Pode rodar de novo:
só completa o que faltar.

> O guia usa como referência a série que começa em **18/02/2022**. Se o seu
> primeiro aporte for anterior, o gráfico começa na primeira data com preço
> disponível — os dias antes disso não aparecem, e isso é esperado.

📖 [`docs/11-historico-inicial.md`](docs/11-historico-inicial.md)

---

## Passo 5 — Registrar as primeiras compras

Há dois jeitos:

**a) Pelo dashboard (recomendado)** — botão **+ Movimentação**:
- data, tipo (compra/venda), moeda informada (USD ou BRL), preço, valor,
  quantidade, investidor e **origem**.

**b) Direto na aba `Aportes`** — uma linha por operação:

| Aporte | Token | Aporte $ | Cotação $ | Cotação R$ | Qtd | Investidor | Origem |
|---|---|---|---|---|---|---|---|
| 15/01/2025 | BTC | 500 | 95000 | 515000 | 0,00526316 | Investidor | Novo |

Depois de cadastrar, clique em **Atualizar** no dashboard (ou recarregue a página).

### O que é “Origem”

| Origem | Quando usar |
|---|---|
| `Novo` | dinheiro novo entrando na carteira (padrão) |
| `Caixa` | compra usando o caixa que já está na carteira (veio de uma venda) |
| `Especial` | compra de oportunidade, usando o caixa especial (não conta na cota do DCA) |
| `Ajuste` | **não é compra**: corrige o saldo do caixa (quantidade zero) |
| `Ajuste BTC` | **não é compra**: corrige só a quantidade de BTC (sats perdidos em taxa, poeira) |

📖 [`docs/07-como-usar.md`](docs/07-como-usar.md)

---

## Passo 6 — (Opcional) Bot do Telegram

O dashboard pode te avisar toda quarta-feira qual é o aporte da semana e enviar
um resumo mensal.

1. No Telegram, fale com **@BotFather** → `/newbot` → escolha um nome → ele te dá
   um **token** (`1234567:AAA...`).
2. Mande uma mensagem qualquer para o seu bot.
3. Descubra seu **chat id** abrindo:
   `https://api.telegram.org/bot<SEU_TOKEN>/getUpdates` e procure `"chat":{"id":...}`.
4. No dashboard, clique na **engrenagem** (Configurações) → aba **Notificações** e cole o token e o
   chat id. Salve — é o mesmo painel onde você liga/desliga cada tipo de aviso.
5. Teste pela aba **Notificações** (botão **Enviar alerta de teste**) ou pelo menu da planilha: **₿ Satoshi Ledger → Enviar alerta de teste**.

📖 [`docs/06-telegram.md`](docs/06-telegram.md) — inclui como criar o bot do zero.

---

## Passo 7 — Deixar rodando sozinho

O `setupProject` já cria os gatilhos — cinco em `installTriggers_()` e o do
backup em `garantirTriggerBackup_()`:

| Quando | O que faz |
|---|---|
| todo dia ~21h | grava o snapshot do dia no `Histórico Diário` (e completa dias que faltaram) |
| todo dia ~22h | envia o relatório mensal (só no dia 1º) |
| toda quarta ~13h | envia o aporte da semana no Telegram |
| de hora em hora | avisa quando a margem de liquidação do Aave aperta |
| todo domingo ~20h | resumo da semana no Telegram |
| todo dia ~3h | backup em zip (planilha, propriedades e código) — **a partir da 2.69.0** |

Para conferir: **Relógio (⏰) → Gatilhos** no editor do Apps Script.
Para recriar: rode `setupProject` de novo (ele não duplica).

📖 [`docs/05-triggers.md`](docs/05-triggers.md)

---

## Como o DCA funciona (resumo)

O projeto trata o **DCA por ciclo de halving**:

```
halving − 725 dias  ───────────────  halving − 500 dias
        início da janela      fim da janela (32 semanas)
```

- A **cota da semana** = caixa normal ÷ semanas restantes (valor fixo por semana).
- **Semana concluída** quando você aporta o valor da cota; ela volta ao valor
  cheio no domingo.
- O **caixa especial** (padrão 20%) é reserva manual para oportunidade e não
  entra na cota.
- A janela é calculada a partir da data estimada do próximo halving, que vem de
  uma fonte pública gratuita (altura do bloco).

📖 [`docs/08-dca.md`](docs/08-dca.md) — explicação completa, com exemplos.

---

## Modo fiscal (opcional)

Existe um “caderno separado” para o que você pretende declarar:

- marque uma compra do ledger com **“Reportar para a Receita”**, ou
- cadastre uma compra só dele, que **nunca** entra no saldo, no preço médio nem
  no patrimônio.

Ele gera uma aba `IRPF` no formato da planilha de aportes e calcula o preço
médio do que foi declarado.

📖 [`docs/09-modo-fiscal.md`](docs/09-modo-fiscal.md)

---

## Privacidade e seus dados

Tudo fica na **sua conta Google**: a planilha, as propriedades do script e os
backups no seu Drive. O projeto não envia dados para servidores próprios nem
compartilha sua carteira. Mantenha a implantação como **“Somente eu”** e nunca
publique com “Qualquer pessoa”. A planilha tem trava de dono; não compartilhe o
arquivo com edição para terceiros.

## Como a versão é numerada

O selo no topo mostra `4.REC.PATCH`:

- **REC** sobe quando entra **recurso novo** (seção, funcionalidade, regra de cálculo) — e o PATCH volta a 0;
- **PATCH** sobe quando é **acabamento** (cor, botão, espaçamento, texto, privacidade).

Exemplo: `4.5.0` → `4.5.1` (correção) → `4.5.2` (acabamento).

## Já tem instalado? Atualizar

Vale para **qualquer versão**, da mais antiga à penúltima: atualizar é trocar o
código — seus dados não são tocados.

**Caminho principal — atualização automática (modelo SLCore):** abra
**Configurações → Atualizações** no dashboard. Se houver versão nova, o botão
**Atualizar agora** faz a troca com backup de segurança, conferência e
**Desfazer** disponível ao final — você só autoriza uma vez, dentro do próprio
dashboard. Quem ainda está no modelo clássico (código colado no projeto) vê na
mesma aba a **migração assistida** para o modelo SLCore, que mantém o mesmo
endereço do dashboard. O modelo SLCore usa uma biblioteca central numerada
(o "pin") mantida pelo projeto; o seu projeto guarda só um carregador pequeno,
e a atualização troca o número da biblioteca.

**Está na 4.6.44 ou numa versão SLCore anterior?** A aplicação automática
ao abrir o dashboard chegou na 4.6.45: faça um último toque em
**Atualizar agora** para chegar a ela. Da 4.6.45 em diante, com a
chavinha de atualização automática ligada, cada versão nova é aplicada
sozinha — em segundo plano ou, no mais tardar, ao abrir o dashboard —
sem nenhum toque.

**Caminho alternativo — manual:** continua valendo para qualquer versão e é o
reserva se algo impedir o automático. Use o guia **[ATUALIZAR.md](ATUALIZAR.md)**
e, para os detalhes de implantação, migração e recuperação,
**[docs/IMPLANTACAO-E-ATUALIZACAO.md](docs/IMPLANTACAO-E-ATUALIZACAO.md)**.

> **Fonte oficial e sempre atual:** [`main/src`](https://github.com/eduardodba/satoshi-ledger/tree/main/src)
> — não use uma release antiga.
>
> Baixe o zip atual: [main.zip](https://github.com/eduardodba/satoshi-ledger/archive/refs/heads/main.zip).

## Novidades

No dashboard, o botão **Sobre** (ícone "i" no topo) mostra a lista curada do que entrou em cada versão — só recursos, sem acabamentos — a partir da 2.59.

O histórico completo, incluindo acabamentos, está em **[CHANGELOG.md](CHANGELOG.md)**.


## Telas do dashboard

Todas as capturas abaixo usam o **tema escuro** e **dados fictícios** — nenhum valor real. Foram geradas na versão **4.5.60**.

### Computador

| Resumo | Performance |
|---|---|
| ![Resumo](images/pc-resumo.jpg) | ![Performance](images/pc-performance.jpg) |

| DCA | Rentabilidade mensal |
|---|---|
| ![DCA](images/pc-dca.jpg) | ![Mensal](images/pc-mensal.jpg) |

**Empréstimo Aave** (quando cadastrado) — P&L, health factor, LTV, dívida e liquidação

![Empréstimo Aave](images/pc-aave.jpg)

**Movimentações**

![Movimentações](images/pc-movimentacoes.jpg)

**Análise detalhada** (botão de gráfico no topo)

![Análise](images/pc-analise.jpg)

**Configurações** (engrenagem no topo) — aba **Notificações**: cada aviso escolhe o canal

![Notificações](images/pc-notificacoes.jpg)

Aba **Automações**: jobs por categoria, agenda configurada, semáforo, última execução e histórico

![Automações](images/pc-automacoes.jpg)

**Empréstimo Aave** (só aparece se você cadastrar um)

Cada aporte é colateral (**Supply**) e pede só **data**, **BTC**, **valor em US$** e **investidor**. A cotação do BTC é calculada sozinha. O **Total emprestado** é digitado por você em US$; o **BTC comprado com o empréstimo** é calculado pelo custo médio e a **dívida de hoje** fica no card do dashboard, com juros automáticos pela taxa APY da Aave. No extrato, as operações aparecem como **Empréstimo Aave**. Os valores são preenchidos por você — o projeto não vem com dados financeiros.

**Régua de medição** (duplo clique no gráfico → botão Régua)

![Régua](images/pc-regua.jpg)

### Celular

<p>
<img src="images/celular-resumo.jpg" width="240" alt="Resumo no celular">
<img src="images/celular-performance.jpg" width="240" alt="Performance no celular">
<img src="images/celular-dca.jpg" width="240" alt="DCA no celular">
</p>

<p>
<img src="images/celular-mensal.jpg" width="240" alt="Mensal no celular">
<img src="images/celular-movimentacoes.jpg" width="240" alt="Movimentações no celular">
</p>

<p>
<img src="images/celular-aave.jpg" width="240" alt="Empréstimo Aave no celular">
<img src="images/celular-notificacoes.jpg" width="240" alt="Configurações no celular">
</p>

## Rotina de uso

| Frequência | O que fazer |
|---|---|
| a cada compra | registrar no dashboard (+ Movimentação) |
| semanal | conferir o aporte da semana no card do DCA |
| mensal | abrir a seção **Mensal** e conferir o mapa de calor |
| quando quiser | **Análise detalhada** para ver projeções e insights |

---

## Backup e recuperação

O backup é **automático**: todo dia às **3h** (horário de Brasília), o projeto salva
um zip na pasta **`Backup`**, criada **dentro da pasta onde a planilha está
hospedada**.

| Item | Como funciona |
|---|---|
| Frequência | diária, às 3h — roda no servidor do Google, sem depender do computador |
| Formato | **um zip por dia**: `Backup · AAAA-MM-DD.zip` |
| Conteúdo | `dados.json`, `propriedades.json`, código e, quando possível, `planilha.xlsx` (opcional) |
| Retenção | **7 dias** — o que passa disso é apagado sozinho |

### Menu ₿ Satoshi Ledger

| Categoria | Itens |
|---|---|
| **Backup e restauração** | Fazer backup agora · Ver backups / restaurar… · Abrir pasta de Backup |
| **Histórico e preços** | Registrar snapshot · Carregar histórico · Cotação do dólar · Reconstruir históricos |
| **Planilha** | Padronizar abas (formato) |
| **Relatórios** | Enviar relatório mensal por e-mail |

### Validar e restaurar

Na janela **Ver backups / restaurar…** cada dia tem dois botões:

- **Validar** — abre o zip e confere o conteúdo (planilha, dados, propriedades,
  código) sem tocar em nada. Diz se está íntegro ou o que está faltando.
- **Restaurar** — aplica o dia escolhido. **Antes**, salva um zip do estado atual
  (`… (antes de restaurar).zip`), então dá para voltar atrás.

![Backup e restauração](images/pc-backup.jpg)

## Problemas comuns

| Sintoma | Causa provável | Solução |
|---|---|---|
| dashboard em branco | nome do HTML diferente de `Dashboard` | renomeie o arquivo |
| “Aba Aportes não encontrada” | planilha nova sem abas | rode `setupProject` |
| preço não atualiza | limite da API gratuita | aguarde 5 min (cache) ou clique em Atualizar |
| Telegram não envia | token/chat id errados | refaça o passo 6 |
| gráficos vazios | nenhuma compra cadastrada | cadastre uma movimentação |

📖 [`docs/10-problemas.md`](docs/10-problemas.md)

---

## Estrutura do repositório

```
README.md                  → este guia
src/Code.gs                → servidor (obrigatório)
src/Dashboard.html         → interface (obrigatório)
src/Email.gs               → relatório mensal por email (obrigatório)
src/GravaHistoricoMensal.gs→ grava o histórico do mês à mão (opcional)
src/Cotacao.gs             → teste da cotação (opcional)
src/appsscript.json        → configuração do projeto
docs/00-instalacao-modelo.md → instalar pelo modelo (recomendado)
docs/01-planilha.md        → abas e colunas em detalhe
docs/02-apis.md            → as APIs gratuitas usadas (e como funcionam)
docs/03-apps-script.md     → editor, arquivos e autorização
docs/04-publicar.md        → publicar o web app
docs/05-triggers.md        → automação diária/semanal
docs/06-telegram.md        → criar o bot do zero
docs/07-como-usar.md       → rotina e significado de cada campo
docs/08-dca.md             → como o DCA é calculado
docs/09-modo-fiscal.md     → controle para a Receita
docs/10-problemas.md       → erros e soluções
docs/11-historico-inicial.md → preencher o histórico do primeiro aporte até hoje
ATUALIZAR.md                → subir uma versão nova sem reinstalar
CHANGELOG.md                → o que entrou em cada versão
images/                    → capturas com dados fictícios
```

---

## Verificação final (faça nesta ordem)

Se tudo estiver certo, estes itens passam:

- [ ] as 4 abas existem com os cabeçalhos exatos
- [ ] os 5 arquivos estão no projeto (`Code`, `Dashboard`, `Email`,
      `GravaHistoricoMensal`, `Cotacao`) e o manifesto `appsscript.json` foi aplicado
- [ ] `setupProject` roda sem erro e o menu **₿ Satoshi Ledger** aparece
- [ ] a URL `/exec` abre o dashboard e mostra seus números
- [ ] em **Gatilhos** aparecem **6 automações** (snapshot 21h, relatório 22h, DCA quarta, Aave de hora em hora, resumo domingo, backup 3h)
- [ ] uma movimentação cadastrada aparece em **Movimentações**
- [ ] o valor de **Patrimônio** muda quando você cadastra uma compra

Se algum item falhar, veja [`docs/10-problemas.md`](docs/10-problemas.md).

## Quanto tempo leva

**Pelo modelo (recomendado):** cópia + publicar + autorizar + chave + migração
levam **poucos minutos** no total.

**No caminho manual:**

| Etapa | Tempo |
|---|---|
| planilha + abas | 5 min |
| colar os 5 arquivos + manifesto | 10 min |
| autorizar + `setupProject` | 5 min |
| publicar o web app | 3 min |
| Telegram (opcional) | 10 min |
| **total** | **~35 min** |

---

## Aviso

Este projeto é uma **ferramenta de registro pessoal**, não é recomendação de
investimento, consultoria financeira ou orientação fiscal. Os preços vêm de APIs
públicas gratuitas e podem atrasar ou falhar. Confira tudo antes de tomar
qualquer decisão. Use por sua conta e risco.

Licença: [MIT](LICENSE).
