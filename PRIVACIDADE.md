# Política de Privacidade do Satoshi Ledger

**Última atualização:** 17 de dezembro de 2026
**Responsável pelo aplicativo:** Eduardo, mantenedor do projeto Satoshi Ledger (GitHub: eduardodba)
**Contato:** eduardo.rb.barbieri@gmail.com

## O que é o Satoshi Ledger

O Satoshi Ledger é um painel de controle de portfólio de Bitcoin que roda
**inteiramente na conta Google do próprio usuário**: uma planilha do Google
Sheets e um projeto do Google Apps Script instalados no Drive do usuário,
sem compartilhamento com terceiros. O código é público e auditável no
repositório do projeto.

Não existe servidor do mantenedor recebendo, armazenando ou processando os
dados financeiros dos usuários. Os dados que o usuário registra (compras,
vendas, aportes, empréstimos e demais movimentações) ficam na planilha
dele, sob o controle dele, e só ele acessa.

## Quais dados do Google o aplicativo acessa

### Dashboard (projeto do usuário)

O dashboard roda no projeto Apps Script do próprio usuário, com as
permissões que ele concede ao instalar. Ele acessa a planilha do usuário
para ler e gravar as movimentações que o próprio usuário registra, e usa
serviços do Google (Drive, e-mail, gatilhos de tempo) apenas para as
funções que o usuário ativa no painel (backups no Drive dele, relatórios
por e-mail para ele, automações agendadas por ele).

### SL Atualizador (aplicativo de atualização)

Para manter o dashboard atualizado sem que o usuário precise colar código,
o Satoshi Ledger oferece um aplicativo de atualização ("SL Atualizador").
Quando o usuário clica em atualizar ou migrar — e somente então — o
atualizador, autorizado pelo usuário e executando como ele, acessa:

- **Projetos do Apps Script do usuário** (`script.projects`): lê o
  conteúdo do projeto do dashboard para conferir a versão instalada e
  grava a nova versão do código durante a atualização ou migração
  iniciada pelo usuário.
- **Implantações do Apps Script do usuário** (`script.deployments`): lê
  as implantações para preservar o endereço e o nível de acesso do
  dashboard e reaponta a implantação existente para a nova versão, com
  retorno automático à versão anterior se a conferência falhar.
- **Requisições externas** (`script.external_request`): chamadas HTTPS à
  API do Google Apps Script e ao manifesto público de versões do projeto
  (arquivo público que lista a versão mais recente e seus hashes).

O atualizador **não** acessa a planilha nem os dados financeiros do
usuário. Ele atua apenas sobre o código e as implantações do projeto do
dashboard.

## Como os dados são usados

Os dados acessados são usados exclusivamente para fornecer as
funcionalidades que o usuário vê e comanda: exibir o painel, registrar as
movimentações que ele cadastra, executar as automações que ele liga e
aplicar as atualizações que ele solicita ou autoriza. Nenhum dado é usado
para publicidade, venda a terceiros, decisões de crédito ou treinamento
de modelos de inteligência artificial.

## Armazenamento e compartilhamento

- Os dados financeiros do usuário são armazenados **somente** na conta
  Google do usuário (planilha, propriedades do script e backups no Drive
  dele). O mantenedor não recebe, não armazena e não tem acesso a esses
  dados.
- O conteúdo do projeto Apps Script lido pelo atualizador é processado
  apenas durante a atualização, para conferir e trocar a versão; ele não
  é enviado a servidores do mantenedor nem retido após a operação.
- Não compartilhamos dados de usuários com terceiros. As únicas
  comunicações externas do aplicativo são: as APIs do Google necessárias
  ao funcionamento, as fontes públicas de cotação (preço do Bitcoin e
  câmbio) consultadas pelo dashboard do usuário, e — apenas se o usuário
  ativar — o envio de notificações para o bot de Telegram e o e-mail que
  o próprio usuário configurou.

## Controle do usuário

- O usuário pode revogar a autorização do SL Atualizador e do dashboard a
  qualquer momento em
  <https://myaccount.google.com/permissions>.
- O usuário pode excluir a planilha, o projeto e os backups a qualquer
  momento; como tudo fica na conta dele, a exclusão é imediata e completa.
- O código que roda no projeto do usuário pode ser conferido a qualquer
  momento no editor do Apps Script (biblioteca e versão vinculadas) e
  comparado com o manifesto público do projeto.

## Segurança

O dashboard é publicado com acesso restrito ao próprio usuário
("Somente eu") e o aplicativo confere esse acesso por leitura real,
avisando se algo abrir. Atualizações fazem backup de segurança antes da
troca e retornam automaticamente à versão anterior se a conferência
falhar. As versões da biblioteca são imutáveis e numeradas: nenhuma
atualização é forçada sem a ação ou a autorização prévia do usuário.

## Alterações nesta política

Se esta política mudar, a nova versão será publicada nesta página com a
data de atualização. Mudanças que ampliem o acesso a dados só passam a
valer com nova autorização do usuário na tela de consentimento do Google.

## Contato

Dúvidas sobre privacidade: eduardo.rb.barbieri@gmail.com.
