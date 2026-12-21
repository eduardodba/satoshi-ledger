# Implantação e atualização — Satoshi Ledger

## Como o sistema é montado (arquitetura)

O Satoshi Ledger não é um site de terceiros guardando os seus dados. Ele roda
**na sua conta Google**, em três peças que ficam no seu Drive:

1. **A planilha** — é onde os seus dados vivem (aportes, movimentações,
   caixa, histórico fiscal). É a fonte da verdade: nenhum outro lugar guarda
   cópia dos seus números.
2. **O projeto Apps Script (o "loader")** — uma portinha de poucas linhas,
   no seu Drive, que publica o dashboard e chama o código principal.
3. **O dashboard publicado** — a página que você abre no navegador, servida
   pelo seu próprio projeto, com acesso **Somente eu**.

O código principal não fica copiado no seu projeto: ele vive na biblioteca
**SLCore**, publicada pelo mantenedor em versões numeradas chamadas **pins**
(ex.: pin 37 = versão 4.6.30). O seu loader aponta para um pin, e é o Google
que executa exatamente aquela versão da biblioteca — não existe outro caminho
que o código possa escolher escondido.

```mermaid
flowchart LR
    subgraph SUA["Sua conta Google (seu Drive)"]
        P["Planilha<br/>seus dados"]
        L["Loader Apps Script<br/>dashboard publicado"]
    end
    subgraph MANT["Conta do mantenedor"]
        B["Biblioteca SLCore<br/>versões numeradas (pins)"]
        A["SL Atualizador<br/>troca o pin, com backup"]
    end
    subgraph PUB["Público (GitHub)"]
        M["upgrade-manifest.json<br/>versão aprovada + impressão digital"]
        C["Código-fonte src/"]
    end
    L -->|lê e grava| P
    L -->|executa o pin| B
    L -->|confere se há versão nova| M
    A -->|backup, troca o pin, confere| L
    M -->|aponta para| B
```

O que cada lado enxerga:

- **Você** vê tudo: planilha, projeto, dashboard, backups.
- **O mantenedor** publica a biblioteca e o manifesto. Ele não recebe a sua
  planilha, os seus dados nem o seu token, e não sabe quantas pessoas usam o
  dashboard — não há contagem de usuários.
- **O público** vê o código-fonte e o manifesto no GitHub. Nenhum dado de
  usuário vai para lá.

## Como a atualização funciona

Atualizar é **trocar o número do pin** no seu loader. Seus dados não são
tocados, o endereço do dashboard não muda e o acesso continua **Somente eu**.

O fluxo, passo a passo:

1. O dashboard confere o `upgrade-manifest.json` público no GitHub, que diz
   qual é a versão aprovada, qual pin ela usa e a impressão digital
   (SHA-256) do código aprovado.
2. Havendo versão nova, o **SL Atualizador** entra em cena. Ele roda **como
   você** (na sua conta, com três permissões mínimas), faz um **backup**
   antes da troca e só troca o pin se a impressão digital conferir.
3. Depois da troca, ele confere se o dashboard responde na versão nova. Se
   algo falhar, ele **volta sozinho** à versão anterior e explica a causa.
4. O botão **Desfazer** continua disponível para voltar à versão anterior
   quando você quiser.

Há dois jeitos de disparar esse fluxo, controlados pelo interruptor
**Atualização automática** em **Configurações → Atualizações**:

- **Ligado:** quando há versão nova aprovada, o dashboard se atualiza
  sozinho — em segundo plano ou, no mais tardar, ao abrir o dashboard —
  com backup, troca de pin, conferência e volta automática se algo
  falhar, sem você precisar clicar em nada. (Em projetos novos, o
  Google não permite a troca em segundo plano; nesses casos a versão
  nova é aplicada ao abrir o dashboard, com o aviso "Aplicando a
  versão nova…" por alguns segundos. A aplicação ao abrir chegou na
  4.6.45: quem ainda está numa versão anterior precisa de um último
  toque em **Atualizar agora** — veja "um último toque" abaixo.)
- **Desligado:** nada atualiza sozinho. Quando houver versão nova, abra
  **Configurações → Atualizações** e clique em **Atualizar agora**.

## Usuário novo (do zero)

O caminho recomendado é **pelo modelo** — o passo a passo completo está em
[`00-instalacao-modelo.md`](00-instalacao-modelo.md). Em resumo:

1. Confira a conta do Google (com mais de uma conta aberta, a cópia precisa
   nascer na conta que vai usar o painel; na dúvida, use janela anônima).
2. Faça uma cópia da planilha modelo:
   https://docs.google.com/spreadsheets/d/1vKpnNynyrkgCr_f_xRyI-0hrnBYRrde3QroBg-0228k/copy
   — a cópia nasce no seu Drive com as abas e o programa dentro.
3. Abra **Extensões → Apps Script** e publique o dashboard:
   **Implantar → Nova implantação → App da Web**, executar como **Eu**,
   acesso **Somente eu** (a implantação já vem pré-configurada assim).
   Autorize o acesso marcando todas as caixas de permissão.
4. Ative a **Google Apps Script API** em
   **script.google.com/home/usersettings** — sem ela, o atualizador não
   consegue acessar o seu projeto e a atualização automática não funciona.
5. Abra a URL da implantação (a primeira abertura leva até uns 30 segundos)
   e, em **Configurações → Atualizações**, toque em **Atualizar agora** para
   migrar ao modelo automático (SLCore), mantendo o mesmo link e os dados.
6. Pronto: para conferir que está restrito, abra **Configurações →
   Segurança**: Dashboard e Planilha devem mostrar **Somente eu / Restrito**.

## Usuário de versão antiga (modelo clássico → SLCore)

Quem instalou antes do modelo SLCore tem o código inteiro dentro do próprio
projeto ("modelo clássico"). A migração é feita pelo próprio dashboard, sem
reinstalar nada:

> Se a sua versão não tem a aba **Configurações → Atualizações** (versões
> muito antigas), faça primeiro a atualização manual do `ATUALIZAR.md`
> (backup → substituir os arquivos → publicar nova versão). Com a versão
> nova aberta, volte aqui e siga os passos abaixo para migrar.

1. Abra o dashboard e vá em **Configurações → Atualizações**.
2. Ligue o interruptor **Atualização automática** e clique em
   **Migrar para o SLCore** (na mesma versão, o texto deixa claro que é
   migração, não uma atualização nova).
3. **Ative a API do Google Apps Script na sua conta** (uma única vez). O
   Google deixa essa API desligada por padrão, e a migração precisa dela
   para gravar a nova versão no seu projeto:
   1. Abra <https://script.google.com/home/usersettings> (é a página de
      configurações da **sua conta** no Apps Script — não é a
      "Configurações do projeto" de dentro do editor).
   2. Ligue a chavinha **API do Google Apps Script**.
   3. Aguarde cerca de um minuto para o Google aplicar.

   Sem esse passo, a migração para no meio com o erro
   "Falha ao gravar o projeto (código 403)" — nada é alterado no seu
   projeto, é só ligar a API e tentar de novo. No caminho manual
   (`ATUALIZAR.md`), essa API nunca é necessária.
4. Na janela do atualizador, autorize o **SL Atualizador** uma única vez
   (veja "A tela de autorização do Google" abaixo).
5. Aguarde **"Atualizado com sucesso."** O endereço do dashboard não muda, o
   acesso continua **Somente eu** e os dados não são tocados.
6. Confira em **Configurações → Segurança** (Somente eu) e em
   **Sobre → Código que está rodando** (selo "confere").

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

Se algo falhar no meio, o atualizador volta sozinho à versão anterior e
explica a causa. Depois de uma atualização, o botão **Desfazer** volta ao
modelo anterior.

## Você já está no SLCore, mas numa versão anterior à 4.6.45 — um último toque

A aplicação automática **ao abrir o dashboard** chegou na versão 4.6.45.
Quem está numa versão SLCore anterior (4.6.44 ou mais antiga) ainda não
tem esse caminho: em projetos novos, a troca em segundo plano não
conclui, e a versão pode ficar parada mesmo com a chavinha ligada.

É um toque só, uma única vez:

1. Confira a sua versão no rodapé do dashboard ou em **Sobre**. Se for
   4.6.44 ou anterior, siga os passos abaixo.
2. Abra **Configurações → Atualizações** e toque em **Atualizar agora**.
   O atualizador faz backup, troca a versão e confere o resultado, sem
   tocar nos seus dados nem mudar o endereço do dashboard.
3. Recarregue o dashboard e confira no rodapé que a versão nova entrou.

Da 4.6.45 em diante, com a chavinha **Atualização automática** ligada,
cada versão nova é aplicada sozinha — em segundo plano ou, no mais
tardar, ao abrir o dashboard — sem nenhum toque. Se a chavinha estiver
desligada, nada sobe sozinho: toque em **Atualizar agora** quando
quiser atualizar.

## Conferir o código que está rodando

O selo em **Sobre → Código que está rodando** é uma conveniência calculada
pelo próprio dashboard. A fonte da verdade é o editor do seu projeto — o
Google executa exatamente a biblioteca que ele mostra ali, sem nenhum outro
caminho. Para conferir por conta própria, sem depender do selo:

1. No seu Drive, abra o projeto do dashboard em **Extensões → Apps Script**.
2. No painel **Bibliotecas**, anote o **ID** e a **versão (pin)** da
   biblioteca vinculada.
3. Abra o `upgrade-manifest.json` público deste repositório e compare:
   `libraryId`, `libraryVersion` (o pin) e `libraryHash` (a impressão
   digital SHA-256 do código aprovado).
4. Bateu tudo: é esse código público que está rodando na sua planilha.
   Divergiu? Não atualize e avise o mantenedor.

## A rotação da biblioteca (limite de versões)

Cada pin é uma versão numerada da biblioteca SLCore, e o Google permite no
máximo 200 versões por biblioteca. Versões já publicadas nunca param de
funcionar — o limite só impede criar a versão 201. Perto do limite, uma
**biblioteca nova** passa a ser a aprovada e o manifesto público aponta
para ela, registrando a biblioteca anterior no campo `libraryIdAnterior`.

Para você, nada muda: o endereço do dashboard e o do atualizador continuam
os mesmos, e na próxima atualização o seu loader passa a apontar para a
biblioteca nova automaticamente. Quem estiver em versão antiga continua
funcionando na biblioteca anterior até atualizar.

## Segurança

- Dashboard e planilha devem ficar **Somente eu**. A aba Segurança lê o
  acesso real (Apps Script API + Drive) e avisa se algo abrir.
- O atualizador roda **como você** (USER_ACCESSING), com três permissões
  mínimas (`script.projects`, `script.deployments`,
  `script.external_request`). O mantenedor não recebe seu token, sua
  planilha nem seus dados.
- A biblioteca é somente leitura para os usuários e não guarda dados de
  ninguém: ela só contém código.
- Atualizar nunca abre o seu acesso: o acesso é conferido antes e depois de
  cada troca de pin, e o backup feito antes da troca permite voltar atrás.
