# Instalar o Satoshi Ledger pelo modelo (3 passos)

O Satoshi Ledger roda na **sua** conta do Google: a planilha e o programa ficam no seu Drive, sem compartilhar nada com ninguém. A instalação é feita uma única vez e leva poucos minutos. Depois dela, as versões novas chegam com um toque em **Atualizar agora**, quando o dashboard avisar.

## Antes de começar — confira a conta

Se você tem mais de uma conta do Google aberta no navegador, confira o avatar no canto superior direito: a cópia precisa nascer na conta que vai usar o painel. Na dúvida, abra o link do modelo em uma **janela anônima** e entre só com a conta certa.

## Passo 1 — Fazer a sua cópia

1. Abra o link do modelo: https://docs.google.com/spreadsheets/d/1vKpnNynyrkgCr_f_xRyI-0hrnBYRrde3QroBg-0228k/copy
2. Clique em **Fazer uma cópia**. O Google avisa que o programa (Apps Script) também é copiado — é assim mesmo.
3. A cópia nasce no seu Google Drive, já com todas as abas e o programa dentro. Você pode renomear para o nome que quiser (por exemplo, "Minha carteira BTC").

## Passo 2 — Publicar e autorizar

1. Abra a sua cópia e clique em **Extensões → Apps Script**. (Se o menu mostrar "Processando…" por alguns segundos, aguarde ele habilitar.)
2. No editor que abrir, clique em **Implantar → Nova implantação**. Você não precisa mexer em nenhum arquivo.
3. A implantação já vem pronta: **App da Web**, **Executar como: Eu**, **Quem pode acessar: Somente eu**. Se algo estiver diferente, ajuste para isso.
4. Clique em **Implantar** e depois em **Autorizar acesso**.
5. Escolha a sua conta do Google. O Google pode pedir uma confirmação no seu celular — aprove.
6. Se aparecer o aviso de que o Google não verificou o aplicativo, continue: em inglês, **"Go to Satoshi Ledger (unsafe)"**; em português, **Avançado → Acessar Satoshi Ledger (não seguro)**. Esse aviso aparece porque o aplicativo é seu, criado na sua conta — não é vírus.
7. Marque **todas** as caixas de permissão (**"Select all"** / **"Selecionar tudo"**) e clique em **Permitir** / **Continuar**.
8. Copie o endereço que termina em **/exec**: esse é o link do seu painel. Guarde nos favoritos.

## Passo 3 — Ligar a chave do Apps Script

1. Abra **script.google.com/home/usersettings** (na mesma conta). Se um aviso cobrir a tela, feche-o (botão de fechar ou tecla Esc).
2. Ative a opção **Google Apps Script API**.

Essa chave permite que o atualizador acesse o seu projeto para aplicar as versões novas quando você tocar em **Atualizar agora**. Sem ela, o painel abre, mas a atualização não conclui.

## Pronto: abrir e migrar

1. Abra o link do seu painel (o endereço /exec do passo 2). **A primeira abertura leva até uns 30 segundos**, com telas de carregamento — é normal, aguarde.
2. Vá em **Configurações → Atualizações** e toque em **Atualizar agora**. O atualizador pode pedir uma autorização própria (mesmo caminho: continuar e marcar todas as caixas). Essa etapa troca o modelo clássico pelo modelo SLCore e já deixa o painel na versão mais recente, mantendo o mesmo link e os mesmos dados.
3. Quando terminar, recarregue o painel e confira a versão no rodapé: ela deve ser a mais recente.

A partir daí, a atualização é manual, com um toque: quando houver uma versão nova, o dashboard avisa na faixa do topo e em **Configurações → Atualizações** — toque em **Atualizar agora** e a subida acontece com backup de segurança, conferência e volta à versão anterior se algo der errado. Nada troca de versão sozinho.

## Problemas comuns

- **A cópia nasceu na conta errada** — apague a cópia e refaça o passo 1 na conta certa (janela anônima ajuda).
- **"O Google não verificou este aplicativo" / "Google hasn't verified this app"** — esperado na primeira autorização. Continue pelo link "(unsafe)" / "(não seguro)" e marque todas as caixas.
- **Erro 403 ao atualizar, pedindo a mesma conta do dashboard** — o atualizador abriu em outra conta do Google. Reabra o painel na conta dona da cópia e toque em **Atualizar agora** de novo.
- **Erro 403 ao atualizar, sem falar de conta** — a chave do passo 3 está desligada. Ative em **script.google.com/home/usersettings** e toque em **Atualizar agora** de novo.
- **Tela branca ao abrir** — aguarde ~30 s e recarregue. Se continuar, confira se a implantação ficou com acesso **Somente eu** e se você está na mesma conta do Google que fez a cópia.
- **"Não foi possível confirmar se seu dashboard está restrito"** — confira em **Configurações → Segurança**. Se a implantação ficou "Somente eu" e a planilha está restrita, está tudo certo; a confirmação pode levar um pouco na primeira vez.
- **Esqueci de marcar uma caixa de permissão** — abra o link do painel de novo: o Google pede a autorização outra vez. Marque todas.
- **Atualizei, mas a versão no rodapé continua antiga** — recarregue o painel. Se continuar antiga, toque em **Atualizar agora** em **Configurações → Atualizações** e confira o resultado na aba; o link "mostrar log detalhado" explica qualquer tentativa que não concluiu.

---

Voltar ao [README](../README.md) · Caminho manual: [`01-planilha.md`](01-planilha.md) e [`03-apps-script.md`](03-apps-script.md) · Como as atualizações funcionam: [`IMPLANTACAO-E-ATUALIZACAO.md`](IMPLANTACAO-E-ATUALIZACAO.md)
