# Mapa do repositório público

O que sobe para o GitHub público — e onde cada coisa mora.

| Caminho | O que é | Para onde vai |
|---|---|---|
| `src/Code.gs` | Lógica do servidor (cálculos, gravações, segurança) | Biblioteca SLCore |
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

## O que você não encontra neste repositório

- Qualquer dado real: planilhas, endereços de carteira, tokens,
  e-mails pessoais, IDs de projetos de teste. O código público nasce
  com `AAVE_LOAN_SEED = null` e sem nenhum dado embutido.
- O código que roda no seu dashboard é exatamente o desta biblioteca
  pública: confira pelo editor do seu projeto, em **Bibliotecas**
  (ID e versão), comparando com o `upgrade-manifest.json` — o passo a
  passo está em `docs/IMPLANTACAO-E-ATUALIZACAO.md`, na seção
  "Conferir o código que está rodando".
