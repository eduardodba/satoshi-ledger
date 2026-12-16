# Mapa do repositório público

O que sobe para o GitHub público — e onde cada coisa mora.

| Caminho | O que é | Para onde vai |
|---|---|---|
| `src/Code.gs` | Lógica do servidor (cálculos, gravações, segurança) | Biblioteca SLCore (build do mantenedor) |
| `src/Dashboard.html` | Interface do dashboard | Biblioteca SLCore |
| `src/Cotacao.gs` | Cotações e PTAX | Biblioteca SLCore |
| `src/Email.gs` | E-mails de movimentação e relatório mensal | Biblioteca SLCore |
| `src/GravaHistoricoMensal.gs` | Fechamento mensal | Biblioteca SLCore |
| `src/appsscript.json` | Manifesto do projeto (escopos, fuso) | Biblioteca SLCore / loader |
| `upgrade-manifest.json` | Versão aprovada, pin, ID da biblioteca, hashes | Raiz do repo (lido pelos dashboards) |
| `CHANGELOG.md` | Novidades em linguagem simples | Raiz do repo |
| `docs/IMPLANTACAO-E-ATUALIZACAO.md` | Instalação do zero e migração do clássico | `docs/` |
| `docs/MAPA-DO-REPOSITORIO.md` | Este mapa | `docs/` |
| `docs/IMAGENS.md` | Lista de imagens a gerar/trocar, com especificação | `docs/` |
| `img/` (ou `assets/`) | Capturas usadas no README e nos guias | Ver `docs/IMAGENS.md` |

## O que NÃO sobe para o GitHub público

- Scripts internos do mantenedor (build da biblioteca, publicação de
  versão, template do atualizador, rollover da biblioteca): vivem no
  repositório/máquina privada do mantenedor, amarrados à conta dele.
  Publicar esses scripts não ajudaria o usuário e exporia a operação.
- Qualquer dado real: planilhas, endereços de carteira, tokens,
  e-mails pessoais, IDs de projetos de teste. O código público nasce
  com `AAVE_LOAN_SEED = null` e sem nenhum dado embutido.
- Segredos de OAuth/GCP do mantenedor.

## Como uma versão nova é publicada (mantenedor)

1. `src/` novo entra na SLCore como **versão numerada nova** da
   biblioteca (versões antigas continuam intactas para quem não
   atualizou).
2. `upgrade-manifest.json` é atualizado com a versão, o pin novo e os
   hashes **calculados sobre o conteúdo servido** da biblioteca.
3. O atualizador hospedado é republicado **no mesmo endereço**,
   aprovando a versão/pin novos.
4. `CHANGELOG.md` ganha a entrada da versão, em linguagem simples,
   sem saltos de versão.
