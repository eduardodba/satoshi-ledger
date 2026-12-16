# Imagens a gerar/trocar — especificação

Todas as capturas devem usar **dados fictícios** (nunca dados reais):
investidor "Principal", aportes redondos (R$ 1.000, R$ 2.500),
quantidades fictícias de BTC, sem endereços de carteira, sem e-mails.
Tema escuro, janela 1440×900 (desktop) e 390×844 (mobile), zoom do
navegador 100%, sem barra de favoritos na captura.

| # | Arquivo sugerido | Tela | O que mostrar | Dados fictícios |
|---|---|---|---|---|
| 1 | `img/dashboard-inicio.png` | Dashboard (início) | Patrimônio, meta, gráfico BTC × preço médio com bolinhas | BTC 0,25000000; PM R$ 310.000 |
| 2 | `img/grafico-btc-pm.png` | Gráfico BTC × PM (Tudo) | Bolinhas mensais separadas por tipo + tooltip do mês aberto | Mês com 3 aportes e 1 venda |
| 3 | `img/grafico-zoom-mes.png` | Gráfico BTC × PM (zoom de mês) | Bolinhas diárias nas datas exatas | Mês com aportes em 4 dias |
| 4 | `img/atualizacoes.png` | Configurações → Atualizações | Interruptor ligado, "Você já está na última versão", novidades | Versão atual do release |
| 5 | `img/migracao-slcore.png` | Janela do atualizador | "Atualizado com sucesso." após migrar | Projeto fictício clássico |
| 6 | `img/seguranca.png` | Configurações → Segurança | Dashboard "Somente eu", Planilha "Restrito" | — |
| 7 | `img/sobre-codigo.png` | Sobre → Código que está rodando | Selo "Confere com o manifesto público" + botões | Pin atual |
| 8 | `img/aave.png` | Empréstimo Aave | Régua de liquidação sem espaço vazio, HF visível | Dívida US$ 5.000; colateral 0,20 BTC |
| 9 | `img/dca.png` | Meu DCA | Gráfico Aportado × Valor com legendas (sem texto duplicado) | Ciclo atual fictício |
| 10 | `img/mobile-inicio.png` | Dashboard mobile 390px | Topo com ícones expostos, cards legíveis | Mesmos dados da imagem 1 |
| 11 | `img/mobile-sobre.png` | Sobre mobile 390px | Conteúdo com respiro, sem corte à direita | — |
| 12 | `img/mensal.png` | Rentabilidade mensal | 12 meses + botão "Ver histórico completo" | Meses fictícios |

Regras: nenhuma captura com dado real, endereço, e-mail, token ou ID
de projeto; conferir cada imagem antes de subir (zoom 200% nos
cantos). Substituir as imagens antigas que mostrem o botão
"Mostrar operações", o rodapé de fluxo no card mensal ou o
colateral roxo na aba Mensal — esses elementos não existem mais.
