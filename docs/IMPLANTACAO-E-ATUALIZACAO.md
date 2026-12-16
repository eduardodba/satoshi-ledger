# Implantação e atualização — Satoshi Ledger

O Satoshi Ledger roda **na conta Google de cada usuário**: a planilha
(onde ficam os dados), o projeto Apps Script (o "loader", uma portinha
de poucas linhas) e o dashboard publicado. O código principal vive na
biblioteca **SLCore**, publicada pelo mantenedor em versão numerada
(pin). Cada dashboard aponta para um pin; atualizar é trocar o número
do pin — nenhum dado sai da conta do usuário.

## Usuário novo (do zero)

1. Faça uma cópia da planilha modelo para o seu Google Drive
   (Arquivo → Fazer uma cópia). A cópia já nasce com o loader
   vinculado à biblioteca oficial.
2. Abra **Extensões → Apps Script** e publique o dashboard:
   **Implantar → Nova implantação → App da Web**, executar como
   **Eu**, acesso **Somente eu**.
3. Abra a URL da implantação e autorize o acesso pedido (só a sua
   planilha e os serviços que o próprio dashboard usa).
4. Pronto: o dashboard abre com os seus dados. Para conferir que está
   restrito, abra **Configurações → Segurança**: Dashboard e Planilha
   devem mostrar **Somente eu / Restrito**.

## Usuário de versão antiga (modelo clássico → SLCore)

Quem instalou antes do modelo SLCore tem o código inteiro dentro do
próprio projeto ("modelo clássico"). A migração é feita pelo próprio
dashboard, sem reinstalar nada:

1. Abra o dashboard e vá em **Configurações → Atualizações**.
2. Ligue o interruptor **Atualização automática** e clique em
   **Migrar para o SLCore** (na mesma versão, o texto deixa claro que
   é migração, não uma atualização nova).
3. Na janela do atualizador, autorize o **SL Atualizador** uma única
   vez. Se ele pedir, ative a **Apps Script API** na tela indicada
   (é um interruptor único, na sua conta).
4. Aguarde **"Atualizado com sucesso."** O endereço do dashboard não
   muda, o acesso continua **Somente eu** e os dados não são tocados.
5. Confira em **Configurações → Segurança** (Somente eu) e em
   **Sobre → Código que está rodando** (selo "confere").

Se algo falhar no meio, o atualizador volta sozinho à versão
anterior e explica a causa. Depois de uma atualização, o botão
**Desfazer** (na mesma sessão) volta ao modelo anterior.

## Atualizações futuras

Com o interruptor ligado, o dashboard avisa quando há versão nova
aprovada no manifesto público (`upgrade-manifest.json`). Um clique em
**Atualizar agora** abre o atualizador, que confere a impressão
digital (SHA-256) do código aprovado e troca só o pin da biblioteca.
Nada é atualizado em silêncio: sempre há a sua confirmação.

## Conferir o código que está rodando

O selo em **Sobre → Código que está rodando** é uma conveniência
calculada pelo próprio dashboard. A fonte da verdade é o editor do
seu projeto: em **Bibliotecas**, o Google mostra o ID e a versão da
biblioteca vinculada — é exatamente essa versão que executa. Compare
ID, pin e impressão digital com o `upgrade-manifest.json` público
deste repositório. Divergiu? Não atualize e avise o mantenedor.

## Segurança

- Dashboard e planilha devem ficar **Somente eu**. A aba Segurança lê
  o acesso real (Apps Script API + Drive) e avisa se algo abrir.
- O atualizador roda **como você** (USER_ACCESSING), com três
  permissões mínimas (`script.projects`, `script.deployments`,
  `script.external_request`). O mantenedor não recebe seu token, sua
  planilha nem seus dados.
- A biblioteca é somente leitura para os usuários e não guarda dados
  de ninguém: ela só contém código.
