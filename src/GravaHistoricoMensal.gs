/**
 * Compatibilidade: o Histórico Mensal tem uma única fonte de cálculo
 * (rebuildMonthlyHistory_ → buildMonthlyAnalytics_). A implementação
 * legada recalculava o fluxo por conta própria e divergia do dashboard:
 * excluía vendas Aave do fluxo e contava compras do caixa especial como
 * aporte (204). Esta função só delega para a fonte única.
 */
function gravarHistoricoMensal() {
  exigirDono_(); // 681: escrita so do dono (menu compartilhado)
  rebuildMonthlyHistory_(getSpreadsheet_());
  Logger.log("Histórico Mensal atualizado com sucesso.");
}
