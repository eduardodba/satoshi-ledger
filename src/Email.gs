/**
 * Satoshi Ledger — avisos por e-mail e texto do Telegram.
 * Tema escuro integral, sem imagens externas e sem JS.
 */
var EMAIL_MENSAL = Object.freeze({
  MESES: ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'],
  COR: { bg:'#05070b', card:'#0b0f16', card2:'#10151f', borda:'#1c2431', borda2:'#1e2735', texto:'#f2f5f9', mut:'#93a1b5', soft:'#7e8da3', verde:'#20c997', vermelho:'#fb6476', ambar:'#f59e0b' },
  PROP_ULTIMO_ENVIO: 'LAST_EMAIL_REPORT', PROP_DESTINO: 'EMAIL_DESTINO'
});

function formatNumber_(v, d) { return numero_(v, d === undefined ? 2 : d); }

function numero_(v, d) {
  var n = Number(v) || 0, dec = d === undefined ? 2 : d, neg = n < 0;
  var p = Math.abs(n).toFixed(dec).split('.');
  p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (neg ? '−' : '') + p.join(',');
}
function brl_(v, d) { return 'R$ ' + numero_(v, d === undefined ? 2 : d); }
function usd_(v, d) { return 'US$ ' + numero_(v, d === undefined ? 0 : d); }
function btc_(v, d) { return numero_(v, d === undefined ? 8 : d); }
function pct_(v, d) { var n = Number(v) || 0; return (n > 0 ? '+' : n < 0 ? '−' : '') + numero_(Math.abs(n), d === undefined ? 1 : d) + '%'; }
function pp_(v, d) { var n = Number(v) || 0; return (n > 0 ? '+' : n < 0 ? '−' : '') + numero_(Math.abs(n), d === undefined ? 1 : d) + ' p.p.'; }

function cor_(v) { return (Number(v) || 0) >= 0 ? EMAIL_MENSAL.COR.verde : EMAIL_MENSAL.COR.vermelho; }
function esc_(s) { return String(s === undefined || s === null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function dataCurta_(iso) { var p = String(iso || '').slice(0,10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : String(iso || ''); }
function dataLonga_(iso) { var p = String(iso || '').slice(0,10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : String(iso || ''); }
function nomeDoMes_(mes) { var p = String(mes).split('-'), m = Number(p[1]) - 1; return (EMAIL_MENSAL.MESES[m] || '').charAt(0).toUpperCase() + (EMAIL_MENSAL.MESES[m] || '').slice(1) + ' de ' + p[0]; }
function urlDashboard_() { try { var u = ScriptApp.getService().getUrl(); if (u) return u; } catch (e) {} return ''; }
function urlAutomacoes_() { var u = urlDashboard_(); if (!u) return ''; return u + (u.indexOf('?') >= 0 ? '&' : '?') + 'view=automacoes'; }
function barra10_(pct) { var n = Math.max(0, Math.min(100, Number(pct) || 0)); var on = Math.round(n / 10); return '▰'.repeat(on) + '▱'.repeat(10 - on); }

/** Casca escura integral. */
function emailShell_(o) {
  var C = EMAIL_MENSAL.COR, url = o.ctaUrl === undefined ? urlDashboard_() : o.ctaUrl;
  var h = [];
  h.push('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">');
  h.push('<title>' + esc_(o.assunto || 'Satoshi Ledger') + '</title>');
  h.push('<style>@media(max-width:620px){.col{display:block!important;width:100%!important;padding:0 0 14px!important}.wrap{padding:12px!important}.inner{padding:20px!important}.hero{font-size:34px!important}.trans{display:block!important;text-align:right!important}.trans .antes{display:block!important;font-size:11px!important;color:#93a1b5!important;font-weight:600!important}.trans .seta{display:none!important}.trans .depois{display:block!important;font-size:13.5px!important}.trans .lab{display:inline!important}.linha-l{width:38%!important}}</style></head>');
  h.push('<body style="margin:0;padding:0;background:' + C.bg + ';">');
  h.push('<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' + C.bg + ';padding:24px 10px;"><tr><td align="center">');
  h.push('<table role="presentation" width="640" cellpadding="0" cellspacing="0" border="0" class="wrap" style="width:100%;max-width:640px;background:' + C.card + ';border:1px solid ' + C.borda + ';border-radius:24px;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Helvetica,Arial,sans-serif;">');
  h.push('<tr><td class="inner" style="padding:28px 30px 0;">' + (o.header || '') + '</td></tr>');
  h.push('<tr><td class="inner" style="padding:0 30px;">' + (o.corpo || '') + '</td></tr>');
  if (url) {
    h.push('<tr><td class="inner" style="padding:6px 30px 26px;"><a href="' + esc_(url) + '" style="display:block;background:' + C.ambar + ';color:#1a1206;text-decoration:none;font-weight:800;font-size:14px;text-align:center;padding:15px 20px;border-radius:14px;">' + esc_(o.cta || 'Abrir o dashboard') + '</a></td></tr>');
  }
  h.push('<tr><td class="inner" style="padding:16px 30px 22px;border-top:1px solid ' + C.borda + ';text-align:center;font-size:9.5px;color:' + C.soft + ';line-height:1.6;">' + (o.rodape || ('Gerado automaticamente pelo Satoshi Ledger · versão ' + APP.VERSION)) + '</td></tr>');
  h.push('</table></td></tr></table></body></html>');
  return h.join('');
}

function emailTitulo_(txt) { return '<div style="font-size:10px;letter-spacing:1.6px;text-transform:uppercase;color:' + EMAIL_MENSAL.COR.soft + ';font-weight:800;margin:28px 0 12px;">' + esc_(txt) + '</div>'; }
function emailPill_(txt, bg, cor) { return '<span style="display:inline-block;padding:6px 12px;border-radius:999px;font-size:12px;font-weight:800;background:' + (bg || 'rgba(32,201,151,.15)') + ';color:' + (cor || EMAIL_MENSAL.COR.verde) + ';">' + txt + '</span>'; }
function emailBar_(pct, cor) { var w = Math.max(0, Math.min(100, Number(pct) || 0)); return '<div style="height:7px;background:#1d2735;border-radius:99px;margin:10px 0 8px;overflow:hidden;"><div style="height:7px;width:' + w.toFixed(1) + '%;background:' + (cor || EMAIL_MENSAL.COR.ambar) + ';border-radius:99px;"></div></div>'; }
/** Valor de e-mail sem quebra feia: moeda+valor nunca se separam e uma
 *  transição "antes -> depois" fica numa linha no desktop e empilha de
 *  forma intencional (antes pequeno/apagado, depois em destaque) no
 *  mobile, em vez de quebrar no meio do número (B64). */
function emailValorHtml_(v) {
  var s = String(v === undefined || v === null ? '' : v);
  s = s.replace(/US\$ /g, function () { return 'US$&nbsp;'; }).replace(/R\$ /g, function () { return 'R$&nbsp;'; }).replace(/ BTC/g, '&nbsp;BTC').replace(/ p\.p\./g, '&nbsp;p.p.');
  var i = s.indexOf(' \u2192 ');
  if (i > 0) {
    var antes = s.slice(0, i), depois = s.slice(i + 3);
    s = '<span class="trans" style="white-space:nowrap;"><span class="antes" style="white-space:nowrap;"><span class="lab" style="display:none;">antes </span>' + antes + '</span> <span class="seta">\u2192</span> <span class="depois" style="white-space:nowrap;"><span class="lab" style="display:none;">depois </span>' + depois + '</span></span>';
  }
  return s;
}
function emailLinhas_(linhas) {
  var h = ['<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size:12.5px;">'];
  (linhas || []).forEach(function (l, i) {
    var b = i === (linhas.length - 1) ? '0' : '1px solid #1b2431';
    h.push('<tr><td class="linha-l" width="36%" style="padding:10px 12px 10px 0;border-bottom:' + b + ';color:' + EMAIL_MENSAL.COR.mut + ';vertical-align:top;line-height:1.45;">' + l[0] + '</td>');
    h.push('<td align="right" style="padding:10px 0;border-bottom:' + b + ';color:' + (l[3] || EMAIL_MENSAL.COR.texto) + ';font-weight:700;vertical-align:top;line-height:1.45;">' + emailValorHtml_(l[1]) + '</td></tr>');
  });
  h.push('</table>');
  return h.join('');
}
function emailCard_(titulo, html, cor) {
  return '<div style="background:' + EMAIL_MENSAL.COR.card2 + ';border:1px solid ' + EMAIL_MENSAL.COR.borda2 + ';border-radius:16px;padding:18px 20px;">' +
    '<div style="font-size:9.5px;letter-spacing:1.2px;text-transform:uppercase;color:' + EMAIL_MENSAL.COR.soft + ';font-weight:800;margin-bottom:10px;">' + esc_(titulo) + '</div>' + html + '</div>';
}
function emailDoisCards_(a, b) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px;"><tr>' +
    '<td class="col" width="50%" style="padding-right:7px;vertical-align:top;">' + a + '</td>' +
    '<td class="col" width="50%" style="padding-left:7px;vertical-align:top;">' + b + '</td></tr></table>';
}
function emailAcao_(texto, cor) {
  var C = cor || 'amber', border = C === 'red' ? EMAIL_MENSAL.COR.vermelho : EMAIL_MENSAL.COR.ambar, bg = C === 'red' ? 'rgba(251,100,118,.10)' : 'rgba(245,158,11,.08)';
  return '<div style="margin-top:16px;background:' + bg + ';border-left:3px solid ' + border + ';border-radius:12px;padding:14px 16px;font-size:12px;line-height:1.55;color:' + EMAIL_MENSAL.COR.texto + ';">' + texto + '</div>';
}

function emailKpis_(itens) {
  var h = ['<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px;">'];
  for (var i = 0; i < itens.length; i += 2) {
    h.push('<tr>');
    [itens[i], itens[i + 1]].forEach(function (it) {
      if (!it) { h.push('<td class="col" width="50%" style="padding:0 7px;"></td>'); return; }
      h.push('<td class="col" width="50%" style="padding:0 7px 14px;vertical-align:top;">' + emailCard_(it.l,
        '<div style="font-size:25px;font-weight:800;color:' + (it.cor || EMAIL_MENSAL.COR.texto) + ';letter-spacing:-.7px;line-height:1.15;overflow-wrap:break-word;">' + emailValorHtml_(it.v) + '</div>' +
        '<div style="font-size:10.5px;color:' + EMAIL_MENSAL.COR.mut + ';margin-top:6px;line-height:1.5;">' + emailValorHtml_(it.d) + '</div>') + '</td>');
    });
    h.push('</tr>');
  }
  h.push('</table>');
  return h.join('');
}

function emailTabelaMov_(movs) {
  var h = ['<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size:11.5px;">'];
  h.push('<tr>' + ['Data','Operação','Valor','Quantidade'].map(function (t, i) {
    return '<td align="' + (i > 1 ? 'right' : 'left') + '" style="padding-bottom:9px;font-size:8px;letter-spacing:1px;text-transform:uppercase;color:' + EMAIL_MENSAL.COR.soft + ';font-weight:800;">' + t + '</td>';
  }).join('') + '</tr>');
  (movs || []).forEach(function (m, i) {
    var b = i === movs.length - 1 ? '0' : '1px solid #1b2431';
    h.push('<tr><td style="padding:10px 8px 10px 0;border-bottom:' + b + ';color:' + EMAIL_MENSAL.COR.mut + ';white-space:nowrap;vertical-align:top;">' + dataCurta_(m.date).slice(0,5) + '</td>');
    h.push('<td style="padding:10px 8px 10px 0;border-bottom:' + b + ';vertical-align:top;">' + m.badge + '</td>');
    h.push('<td align="right" style="padding:10px 0;border-bottom:' + b + ';color:' + EMAIL_MENSAL.COR.texto + ';font-weight:700;white-space:nowrap;vertical-align:top;">' + emailValorHtml_(m.valor) + '</td>');
    h.push('<td align="right" style="padding:10px 0 10px 8px;border-bottom:' + b + ';color:' + EMAIL_MENSAL.COR.mut + ';white-space:nowrap;vertical-align:top;">' + emailValorHtml_(m.qtd) + '</td></tr>');
  });
  h.push('</table>');
  return h.join('');
}

/** Dados do mês fechado. */
function dadosDoMes_(mes) {
  var ss = getSpreadsheet_();
  var contribuicoes = readContributions_(ss);
  var diario = readDailyHistory_(ss);
  var linhas = diario.filter(function (d) { return d.date.slice(0, 7) === mes; });
  if (!linhas.length) return { ok: false, erro: 'Sem histórico diário para ' + mes + '.' };
  var primeiro = linhas[0], ultimo = linhas[linhas.length - 1], anterior = null;
  for (var i = diario.length - 1; i >= 0; i--) { if (diario[i].date < mes + '-01') { anterior = diario[i]; break; } }
  if (!anterior) return { ok: false, erro: 'Sem fechamento do mês anterior a ' + mes + '.' };
  var fxFim = ultimo.balanceUsd > 0 ? ultimo.balanceBrl / ultimo.balanceUsd : 0;
  var fxIni = anterior.balanceUsd > 0 ? anterior.balanceBrl / anterior.balanceUsd : fxFim;
  var doMes = contribuicoes.filter(function (c) { return c.date.slice(0, 7) === mes && !c.isAdjustment && !c.isCoinAdjustment; });
  // 204: compras Aave fictícias ficam fora dos aportes, mas TODA venda
  // Aave (marcada ou não) entra no fluxo/movimentações do mês — igual ao
  // Mensal do dashboard. No limite de isenção, venda comum conta marcada
  // ou não e venda Aave (parcial/total) só conta marcada (B49).
  var compras = doMes.filter(function (c) { return c.amountUsd > 0 && normalizeOrigin_(c.origin) !== 'Liquidacao Aave' && normalizeOrigin_(c.origin) !== 'Aave parcial'; });
  var vendas = doMes.filter(function (c) { return c.amountUsd < 0; });
  var vendasTax = doMes.filter(function (c) { var orgT = normalizeOrigin_(c.origin); return c.amountUsd < 0 && (c.irpf || (orgT !== 'Liquidacao Aave' && orgT !== 'Aave parcial')); });
  var externos = compras.filter(function (c) { return normalizeOrigin_(c.origin) === 'Novo'; });
  var caixaFim = caixaAte_(contribuicoes, ultimo.date);
  var caixaIni = caixaAte_(contribuicoes, anterior.date);
  var retorno = retornoDoMes_(anterior, ultimo, externos);
  var ativosIni = anterior.balanceBrl + caixaIni * fxIni;
  var ativosFim = ultimo.balanceBrl + caixaFim * fxFim;
  var fluxoExternoBrl = externos.reduce(function (a, c) { return a + c.amountUsd * cambialDaLinha_(c, fxFim); }, 0);
  var fluxoExternoUsd = externos.reduce(function (a, c) { return a + c.amountUsd; }, 0);
  var valorizacaoUsd = ultimo.balanceUsd - anterior.balanceUsd - fluxoExternoUsd;
  var valorizacaoBrl = valorizacaoUsd * fxFim;
  var efeitoCambioBrl = (ativosFim - ativosIni - fluxoExternoBrl) - valorizacaoBrl;
  var varTotal = ativosIni > 0 ? (ativosFim / ativosIni - 1) * 100 : 0;
  var movs = compras.concat(vendas).sort(function (a, b) { return a.date.localeCompare(b.date) || (a.row || 0) - (b.row || 0); }).map(function (c) {
    var org = normalizeOrigin_(c.origin), venda = c.amountUsd < 0;
    var badge = venda ? '<span style="display:inline-block;padding:3px 8px;border-radius:6px;background:rgba(251,100,118,.15);color:' + EMAIL_MENSAL.COR.vermelho + ';font-size:9px;font-weight:800;">Venda' + (org === 'Liquidacao Aave' ? ' · Aave' : org === 'Aave parcial' ? ' · Aave parcial' : '') + '</span>'
      : '<span style="display:inline-block;padding:3px 8px;border-radius:6px;background:rgba(32,201,151,.13);color:' + EMAIL_MENSAL.COR.verde + ';font-size:9px;font-weight:800;">Compra' + (org === 'Caixa' ? ' · DCA' : org === 'Especial' ? ' · Especial' : '') + '</span>';
    return { date: c.date, badge: badge, valor: brl_(Math.abs(c.amountUsd) * cambialDaLinha_(c, fxFim), 0), qtd: btc_(Math.abs(c.quantity), 6) + ' BTC' };
  });
  var vendidoTotalBrl = vendasTax.reduce(function (a, c) { return a + Math.abs(c.amountUsd) * cambialDaLinha_(c, fxFim); }, 0);
  var resgatesTotalBrl = vendas.reduce(function (a, c) { return a + Math.abs(c.amountUsd) * cambialDaLinha_(c, fxFim); }, 0);
  var vendasAaveBrl = vendas.filter(function (c) { var orgA = normalizeOrigin_(c.origin); return orgA === 'Liquidacao Aave' || orgA === 'Aave parcial'; }).reduce(function (a, c) { return a + Math.abs(c.amountUsd) * cambialDaLinha_(c, fxFim); }, 0);
  var vendasComunsBrl = Math.max(0, resgatesTotalBrl - vendasAaveBrl);
  var vendasPorInv = {};
  vendasTax.forEach(function (c) {
    var inv = String(c.investor || 'Principal');
    vendasPorInv[inv] = (vendasPorInv[inv] || 0) + Math.abs(c.amountUsd) * cambialDaLinha_(c, fxFim);
  });
  var taxInv = '', vendidoBrl = 0;
  Object.keys(vendasPorInv).forEach(function (inv) {
    if (vendasPorInv[inv] > vendidoBrl) { vendidoBrl = vendasPorInv[inv]; taxInv = inv; }
  });
  var vendasSemAave = {};
  vendas.filter(function (c) { var orgS = normalizeOrigin_(c.origin); return orgS !== 'Liquidacao Aave' && orgS !== 'Aave parcial'; }).forEach(function (c) {
    var inv = String(c.investor || 'Principal');
    vendasSemAave[inv] = (vendasSemAave[inv] || 0) + Math.abs(c.amountUsd) * cambialDaLinha_(c, fxFim);
  });
  var vendidoSemAaveBrl = 0, taxInvSemAave = '';
  Object.keys(vendasSemAave).forEach(function (inv) {
    if (vendasSemAave[inv] > vendidoSemAaveBrl) { vendidoSemAaveBrl = vendasSemAave[inv]; taxInvSemAave = inv; }
  });
  var TAX = 35000, restante = Math.max(0, TAX - vendidoBrl), excesso = Math.max(0, vendidoBrl - TAX);
  var metaManual = getGoalBtc_(), metaEmail = metaManual > 0 ? metaManual : (Math.floor((Number(ultimo.quantityBtc) || 0) / 0.5 + 1e-9) + 1) * 0.5;
  var dcaCompras = compras.filter(function (c) { return normalizeOrigin_(c.origin) === 'Caixa'; });
  var dcaTotal = dcaCompras.reduce(function (a, c) { return a + c.amountUsd; }, 0);
  var dcaVals = dcaCompras.map(function (c) { return c.amountUsd; });
  var dcaIguais = dcaVals.length > 1 && Math.max.apply(null, dcaVals) - Math.min.apply(null, dcaVals) < 0.01;
  var plano = null;
  try {
    var cashObj = calculateCash_(contribuicoes.filter(function (c) { return c.date <= ultimo.date; }), { btcUsd: ultimo.btcPrice, usdBrl: fxFim });
    plano = buildAccumulationPlan_({ btcUsd: ultimo.btcPrice, usdBrl: fxFim }, cashObj, getCachedHalvingData_(), contribuicoes.filter(function (c) { return c.date <= ultimo.date; }));
  } catch (ePlano) { plano = null; }
  var caixaEspecial = null;
  try { if (mes === mesFechadoAnterior_()) caixaEspecial = Math.min(caixaFim, getSpecialCashUsd_()); } catch (eEsp) {}
  var aave = null, aaveEquityBtc = 0;
  try {
    var loan = getAaveLoan_();
    if (loan && String(loan.openedAt || '').slice(0, 7) <= mes && Number(loan.debtUsd) > 0 && Number(loan.collateralBtc) > 0) {
      var preco = Number(ultimo.btcPrice) || 0, Thr = Number(loan.liqThreshold) || 85;
      var col = Number(loan.collateralBtc) || 0, debt = Number(loan.debtUsd) || 0;
      var debtFech = aaveDebtNoFechamento_(ultimo.date);
      var debtUsada = debtFech > 0 ? debtFech : debt;
      var debtData = debtFech > 0 ? ultimo.date : 'atual';
      var hf = debtUsada > 0 ? (col * preco * Thr / 100) / debtUsada : 0;
      var liq = col > 0 ? (debtUsada / (Thr / 100)) / col : 0;
      aaveEquityBtc = preco > 0 ? Math.max(0, col - debtUsada / preco) : 0;
      aave = { col: col, debt: debtUsada, hf: hf, liq: liq, queda: preco > 0 ? Math.max(0, (1 - liq / preco) * 100) : 0, ltv: col * preco > 0 ? debtUsada / (col * preco) * 100 : 0, precoData: ultimo.date, debtData: debtData, equityBtc: aaveEquityBtc };
    }
  } catch (eAave) {}
  var metaQtd = Number(ultimo.quantityBtc) + aaveEquityBtc;
  var metaFinal = metaManual > 0 ? metaManual : (Math.floor(metaQtd / 0.5 + 1e-9) + 1) * 0.5;
  return {
    ok: true, mes: mes, ref: ultimo.date, inicio: anterior.date, fxFim: fxFim, fxIni: fxIni,
    qtd: ultimo.quantityBtc, metaQtd: metaQtd, pmBrl: ultimo.averagePrice * fxFim, pmUsd: ultimo.averagePrice,
    valorBrl: ultimo.balanceBrl, valorUsd: ultimo.balanceUsd, caixaBrl: Math.round(caixaFim * fxFim * 100) / 100, caixaUsd: caixaFim,
    caixaBrlIni: caixaIni * fxIni, caixaNormalBrl: caixaEspecial === null ? null : Math.round((caixaFim * fxFim - Math.round(caixaEspecial * fxFim * 100) / 100) * 100) / 100, caixaEspecialBrl: caixaEspecial === null ? null : Math.round(caixaEspecial * fxFim * 100) / 100,
    ativosIni: ativosIni, ativosFim: ativosFim, varTotal: varTotal, retornoBrl: retorno.brl, retornoUsd: retorno.usd,
    fluxoExternoBrl: fluxoExternoBrl, valorizacaoBrl: valorizacaoBrl, efeitoCambioBrl: efeitoCambioBrl,
    btcBrlIni: anterior.btcPrice * fxIni, btcBrlFim: ultimo.btcPrice * fxFim,
    btcBrlVar: anterior.btcPrice > 0 ? ((ultimo.btcPrice * fxFim) / (anterior.btcPrice * fxIni) - 1) * 100 : 0,
    aportesN: compras.length, aportesBrl: compras.reduce(function (a, c) { return a + c.amountUsd * cambialDaLinha_(c, fxFim); }, 0),
    resgatesN: vendas.length, resgatesBrl: resgatesTotalBrl, vendasComunsBrl: vendasComunsBrl, vendasAaveBrl: vendasAaveBrl, vendidoBrl: vendidoBrl, vendidoTotalBrl: vendidoTotalBrl, taxInvestidor: taxInv, vendidoSemAaveBrl: vendidoSemAaveBrl, taxInvestidorSemAave: taxInvSemAave, restanteSemAaveBrl: Math.max(0, 35000 - vendidoSemAaveBrl), excessoSemAaveBrl: Math.max(0, vendidoSemAaveBrl - 35000), restanteBrl: restante, excessoBrl: excesso,
    movs: movs, compras: compras, vendas: vendas,
    dca: {
      ativo: !!(plano && plano.active), n: dcaCompras.length, totalBrl: dcaTotal * fxFim, iguais: dcaIguais, valorBrl: dcaVals.length ? dcaVals[0] * fxFim : 0,
      semana: plano ? (Number(plano.weeksDone) || 0) + 1 : 0, totalSemanas: plano ? (Number(plano.totalWeeks) || 0) : 0,
      pct: plano && Number(plano.totalWeeks) > 0 ? Math.min(100, (Number(plano.weeksDone) / Number(plano.totalWeeks)) * 100) : 0
    },
    aave: aave, meta: metaFinal
  };
}

function cambialDaLinha_(c, fallback) { var fx = (c.priceBrl && c.priceUsd) ? c.priceBrl / c.priceUsd : 0; return fx > 0 ? fx : fallback; }
function caixaAte_(contribuicoes, iso) {
  var saldo = 0;
  contribuicoes.forEach(function (c) {
    if (c.date > iso) return;
    if (c.isCoinAdjustment) return;
    if (normalizeOrigin_(c.origin) === 'Liquidacao Aave' || normalizeOrigin_(c.origin) === 'Aave parcial') return;
    if (c.isAdjustment) saldo += c.amountUsd;
    else if (c.amountUsd < 0) saldo += Math.abs(c.amountUsd);
    else if (normalizeOrigin_(c.origin) === 'Caixa' || normalizeOrigin_(c.origin) === 'Especial') saldo -= c.amountUsd;
  });
  return saldo;
}
function aaveDebtNoFechamento_(iso) {
  try {
    var ss = getSpreadsheet_();
    var sh = ss.getSheetByName(APP.SHEETS.AAVE_DEBT);
    if (!sh || sh.getLastRow() < 2) return 0;
    var v = sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues();
    var debt = 0;
    v.forEach(function (row) {
      if (!row[0]) return;
      var d = toIsoDate_(row[0]);
      if (d && d <= iso) debt = cleanNumber_(row[2]);
    });
    return debt;
  } catch (e) { return 0; }
}
function retornoDoMes_(anterior, ultimo, externos) {
  var d0 = new Date(anterior.date + 'T12:00:00'), d1 = new Date(ultimo.date + 'T12:00:00');
  var dias = (d1 - d0) / 86400000 + 1;
  var fxFim = ultimo.balanceUsd > 0 ? ultimo.balanceBrl / ultimo.balanceUsd : 0;
  var fluxoUsd = 0, fluxoBrl = 0, pondUsd = 0, pondBrl = 0;
  (externos || []).forEach(function (c) {
    var fx = cambialDaLinha_(c, fxFim), decorridos = Math.max(0, Math.min(dias, (new Date(c.date + 'T12:00:00') - d0) / 86400000));
    var peso = (dias - decorridos) / dias;
    fluxoUsd += c.amountUsd; fluxoBrl += c.amountUsd * fx; pondUsd += c.amountUsd * peso; pondBrl += c.amountUsd * fx * peso;
  });
  var resUsd = ultimo.balanceUsd - anterior.balanceUsd - fluxoUsd, resBrl = ultimo.balanceBrl - anterior.balanceBrl - fluxoBrl;
  var denUsd = anterior.balanceUsd + pondUsd, denBrl = anterior.balanceBrl + pondBrl;
  return { usd: denUsd > 0 ? (resUsd / denUsd) * 100 : 0, brl: denBrl > 0 ? (resBrl / denBrl) * 100 : 0, resultadoUsd: resUsd, resultadoBrl: resBrl };
}

/** E-mail mensal. */
function montarEmailMensal_(d) {
  var C = EMAIL_MENSAL.COR, nome = nomeDoMes_(d.mes), positivo = d.varTotal >= 0;
  var assunto = 'Satoshi Ledger · ' + nome + ': ' + pct_(d.varTotal, 1) + ' no mês';
  var header = '<table role="presentation" width="100%"><tr><td>' +
    '<table role="presentation"><tr><td style="width:40px;height:40px;background:' + C.ambar + ';border-radius:50%;text-align:center;font-size:23px;font-weight:900;color:#1a1206;">₿</td>' +
    '<td style="padding-left:12px;"><div style="font-size:15px;font-weight:800;color:' + C.texto + ';">Satoshi Ledger</div><div style="font-size:9px;letter-spacing:1.7px;text-transform:uppercase;color:' + C.soft + ';font-weight:800;margin-top:3px;">Relatório mensal</div></td></tr></table></td>' +
    '<td align="right"><div style="font-size:12px;color:' + C.ambar + ';font-weight:700;">' + esc_(nome) + '</div><div style="font-size:9px;color:' + C.mut + ';margin-top:3px;">FECHAMENTO EM ' + dataCurta_(d.ref) + '</div></td></tr></table>' +
    '<div class="hero" style="font-size:42px;font-weight:800;color:' + C.texto + ';letter-spacing:-1.5px;line-height:1.05;margin-top:24px;">' + brl_(d.ativosFim) + '</div>' +
    '<div style="font-size:11.5px;color:' + C.mut + ';margin-top:9px;line-height:1.55;">' + emailValorHtml_(btc_(d.qtd, 6) + ' BTC · preço médio ' + brl_(d.pmBrl, 0) + ' · caixa ' + brl_(d.caixaBrl, 0)) + '</div>' +
    '<div style="margin-top:12px;">' + emailPill_((positivo ? '▲ ' : '▼ ') + pct_(d.varTotal, 1) + ' no mês', positivo ? 'rgba(32,201,151,.15)' : 'rgba(251,100,118,.15)', positivo ? C.verde : C.vermelho) + '</div>';
  var corpo = [];
  corpo.push(emailTitulo_('O mês em números'));
  corpo.push(emailKpis_([
    { l: 'Aportes', v: brl_(d.aportesBrl, 0), d: d.aportesN + (d.aportesN === 1 ? ' compra no mês' : ' compras no mês') },
    { l: 'Vendas do mês', v: d.resgatesN ? brl_(d.resgatesBrl, 0) : '—', d: d.resgatesN ? ('comuns ' + brl_(d.vendasComunsBrl || 0, 0) + ' · Aave ' + brl_(d.vendasAaveBrl || 0, 0) + ' (pagou dívida)') : 'nenhuma no período' },
    { l: 'Bitcoin no mês', v: pct_(d.btcBrlVar, 1), d: brl_(d.btcBrlIni, 0) + ' → ' + brl_(d.btcBrlFim, 0), cor: cor_(d.btcBrlVar) },
    { l: 'Preço médio', v: brl_(d.pmBrl, 0), d: 'BTC ' + pct_(((d.btcBrlFim / (d.pmBrl || 1)) - 1) * 100, 1) + ' vs seu PM', cor: cor_((d.btcBrlFim / (d.pmBrl || 1)) - 1) }
  ]));
  corpo.push(emailTitulo_('De onde veio o resultado do mês'));
  corpo.push(emailCard_('Decomposição', emailLinhas_([
    ['Patrimônio no início do mês', brl_(d.ativosIni)],
    ['Aportes do mês (dinheiro novo)', (d.fluxoExternoBrl >= 0 ? '+' : '') + brl_(d.fluxoExternoBrl), 0, cor_(d.fluxoExternoBrl)],
    ['Valorização do BTC', (d.valorizacaoBrl >= 0 ? '+' : '') + brl_(d.valorizacaoBrl), 0, cor_(d.valorizacaoBrl)],
    ['Efeito câmbio (US$/R$)', (d.efeitoCambioBrl >= 0 ? '+' : '') + brl_(d.efeitoCambioBrl), 0, cor_(d.efeitoCambioBrl)],
    ['Patrimônio no fechamento', brl_(d.ativosFim), 0, C.ambar]
  ]) + '<div style="font-size:11.5px;color:' + C.mut + ';margin-top:11px;">Sem contar o dinheiro novo dos aportes, a carteira rendeu <b style="color:' + cor_(d.retornoBrl) + ';">' + pct_(d.retornoBrl, 1) + '</b> no mês.</div>'));
  corpo.push(emailTitulo_('Movimentações do mês'));
  corpo.push(d.movs.length ? emailTabelaMov_(d.movs.slice(0, 10)) : '<div style="font-size:12px;color:' + C.mut + ';">Nenhuma movimentação no mês.</div>');
  if (d.movs.length > 10) corpo.push('<div style="font-size:10.5px;color:' + C.soft + ';margin-top:8px;">+ ' + (d.movs.length - 10) + ' movimentações no mês (' + d.movs.length + ' no total)</div>');

  var dcaCard = null;
  if (d.dca && d.dca.ativo) {
    var dcaVal = d.dca.iguais ? d.dca.n + ' × ' + brl_(d.dca.valorBrl, 0) : d.dca.n + ' aportes · ' + brl_(d.dca.totalBrl, 0);
    dcaCard = emailCard_('Aportes de ' + nomeDoMes_(d.mes).split(' de ')[0],
      '<div style="font-size:22px;font-weight:800;color:' + C.texto + ';">' + dcaVal + '</div>' +
      (d.dca.iguais ? '' : '<div style="font-size:10.5px;color:' + C.mut + ';margin-top:4px;">média de ' + brl_(d.dca.totalBrl / (d.dca.n || 1), 0) + '</div>') +
      '<div style="font-size:11px;color:' + C.mut + ';margin-top:8px;">Semana ' + d.dca.semana + ' de ' + d.dca.totalSemanas + ' do ciclo</div>' +
      emailBar_(d.dca.pct) + '<div style="font-size:10.5px;color:' + C.soft + ';">' + numero_(d.dca.pct, 0) + '% do ciclo de compra concluído</div>');
  }
  var taxCard = emailCard_('Vendido no mês',
    '<div style="font-size:22px;font-weight:800;color:' + (Math.round(d.vendidoBrl*100)/100 > 35000 ? C.vermelho : C.texto) + ';line-height:1.2;">' + emailValorHtml_(brl_(d.vendidoBrl, 0)) + ' <span style="font-size:12px;color:' + C.mut + ';font-weight:600;white-space:nowrap;">de R$&nbsp;35.000</span></div>' +
    emailBar_(Math.min(100, (d.vendidoBrl / 35000) * 100), Math.round(d.vendidoBrl*100)/100 > 35000 ? C.vermelho : C.verde) +
    '<div style="font-size:11px;color:' + (Math.round(d.vendidoBrl*100)/100 > 35000 ? C.vermelho : C.verde) + ';font-weight:700;">' + (Math.round(d.vendidoBrl*100)/100 > 35000 ? 'Acima da isenção' : 'Dentro da isenção') + '</div>' +
    '<div style="font-size:10.5px;color:' + C.mut + ';margin-top:4px;">' + (Math.round(d.vendidoBrl*100)/100 > 35000 ? 'excedeu em ' + brl_(d.excessoBrl, 0) : 'ainda pode vender ' + brl_(d.restanteBrl, 0) + ' no mês') + (d.taxInvestidor ? ' · maior: ' + esc_(d.taxInvestidor) : '') + '</div>');
  if (dcaCard) corpo.push(emailDoisCards_(dcaCard, taxCard)); else corpo.push(taxCard);

  var caixaNormalDisp = d.caixaNormalBrl === null ? null : Math.round(d.caixaBrl) - Math.round(d.caixaEspecialBrl || 0);
  var caixaHtml = emailLinhas_((d.caixaNormalBrl === null ? [] : [['Caixa normal', brl_(caixaNormalDisp, 0)], ['Caixa especial', brl_(d.caixaEspecialBrl || 0, 0)]]).concat([['Total', brl_(d.caixaBrl, 0), 0, C.ambar]]));
  var btcDiff = d.retornoBrl - d.btcBrlVar;
  var maxMod = Math.max(Math.abs(d.retornoBrl), Math.abs(d.btcBrlVar), 1);
  var btcHtml = '<div style="font-size:11px;color:' + C.mut + ';">Sua carteira* <b style="float:right;color:' + cor_(d.retornoBrl) + ';">' + pct_(d.retornoBrl, 1) + '</b></div>' + emailBar_(Math.abs(d.retornoBrl) / maxMod * 100, cor_(d.retornoBrl)) +
    '<div style="font-size:11px;color:' + C.mut + ';">Bitcoin <b style="float:right;color:' + cor_(d.btcBrlVar) + ';">' + pct_(d.btcBrlVar, 1) + '</b></div>' + emailBar_(Math.abs(d.btcBrlVar) / maxMod * 100, cor_(d.btcBrlVar)) +
    '<div style="font-size:9.5px;color:' + C.soft + ';margin-top:8px;line-height:1.5;">*sem os aportes · diferença de ' + pp_(btcDiff, 1) + ' pelo caixa parado e pelo momento das compras</div>';
  corpo.push(emailDoisCards_(emailCard_('Caixa no fechamento', caixaHtml), emailCard_('Carteira × Bitcoin', btcHtml)));

  if (d.aave) {
    var hfTxt = d.aave.hf >= 1.5 ? 'saudável' : d.aave.hf >= 1.2 ? 'atenção' : 'risco';
    var hfCor = d.aave.hf >= 1.5 ? C.verde : d.aave.hf >= 1.2 ? C.ambar : C.vermelho;
    corpo.push(emailTitulo_('Empréstimo Aave no fechamento'));
    corpo.push(emailCard_('Saúde do empréstimo',
      '<div style="font-size:12px;color:' + hfCor + ';font-weight:800;">● Health factor ' + numero_(d.aave.hf, 2) + ' · ' + hfTxt + '</div>' +
      emailLinhas_([
        ['Garantia (WBTC, atual)', btc_(d.aave.col, 6) + ' BTC'],
        ['Dívida (USDT, fech. ' + (d.aave.debtData || 'atual') + ')', usd_(d.aave.debt, 0)],
        ['Preço de liquidação (' + d.aave.precoData + ')', usd_(d.aave.liq, 0) + ' · BTC pode cair ' + numero_(d.aave.queda, 0) + '%'],
        ['Dívida usada em', (d.aave.debtData || 'hoje')]
      ])));
  }
  corpo.push(emailTitulo_('Meta atual'));
  var pctMeta = d.meta > 0 ? Math.min(100, ((d.metaQtd || d.qtd) / d.meta) * 100) : 0;
  corpo.push(emailCard_('Próxima meta',
    emailLinhas_([['Próxima meta', btc_(d.meta, 2) + ' BTC', 0, C.ambar]]) + emailBar_(pctMeta) +
    '<div style="font-size:10.5px;color:' + C.mut + ';">' + btc_((d.metaQtd || d.qtd), 6) + ' de ' + btc_(d.meta, 2) + ' BTC · ' + numero_(pctMeta, 1) + '% · faltam ' + btc_(Math.max(0, d.meta - (d.metaQtd || d.qtd)), 6) + ' BTC</div>'));

  var html = emailShell_({
    assunto: assunto, header: header, corpo: corpo.join(''), cta: 'Abrir o dashboard',
    rodape: 'Gerado automaticamente pelo Satoshi Ledger · versão ' + APP.VERSION + '<br>valores do fechamento de ' + esc_(nome) + ', em R$ pelo câmbio do fechamento.'
  });
  return { assunto: assunto, html: html, imagens: {} };
}

/** Telegram mensal. */
function textoTelegramMensal_(d) {
  var t = [];
  t.push('📊 <b>RELATÓRIO MENSAL · ' + nomeDoMes_(d.mes).toUpperCase() + '</b>');
  t.push('');
  t.push('💰 <b>' + brl_(d.ativosFim) + '</b> · <b>' + pct_(d.varTotal, 1) + '</b> no mês');
  t.push('<code>' + btc_(d.qtd, 6) + ' BTC</code> · PM <code>' + brl_(d.pmBrl, 0) + '</code>');
  t.push('Sem os aportes, a carteira rendeu ' + pct_(d.retornoBrl, 1) + '.');
  t.push('');
  t.push('📥 Aportes: <b>' + brl_(d.aportesBrl, 0) + '</b> (' + d.aportesN + ' compra' + (d.aportesN === 1 ? '' : 's') + ')');
  if (!d.resgatesN && !(d.vendidoBrl > 0)) t.push('📤 Vendas no limite de isenção: <b>nenhuma</b> · isenção de R$ 35.000 intacta');
  else if (Math.round(d.vendidoBrl*100)/100 > 35000) { t.push('📤 Vendas no limite de isenção: <b>' + brl_(d.vendidoBrl, 0) + '</b> · acima da isenção'); t.push('Excedeu em R$ ' + numero_(d.excessoBrl, 0) + '.'); }
  else { t.push('📤 Vendas no limite de isenção: <b>' + brl_(d.vendidoBrl, 0) + '</b> · dentro da isenção'); t.push('Ainda podia vender R$ ' + numero_(d.restanteBrl, 0) + ' no mês.'); }
  t.push('₿ Bitcoin: <b>' + pct_(d.btcBrlVar, 1) + '</b> · carteira ' + pp_(d.retornoBrl - d.btcBrlVar, 1) + ' vs BTC');
  if (d.dca && d.dca.ativo) {
    t.push('');
    t.push('🔁 <b>DCA do mês: ' + d.dca.n + (d.dca.iguais ? ' × ' + brl_(d.dca.valorBrl, 0) : ' aportes · ' + brl_(d.dca.totalBrl, 0)) + '</b>');
    t.push('Semana ' + d.dca.semana + ' de ' + d.dca.totalSemanas + ' do ciclo · ' + numero_(d.dca.pct, 0) + '% concluído');
  }
  if (d.aave) {
    var emoji = d.aave.hf >= 1.5 ? '🟢' : d.aave.hf >= 1.2 ? '🟡' : '🔴';
    t.push('');
    t.push('🔐 <b>AAVE</b> · Health <b>' + numero_(d.aave.hf, 2) + '</b> ' + emoji);
    t.push('Dívida <code>' + usd_(d.aave.debt, 0) + '</code> · liquidação em <code>' + usd_(d.aave.liq, 0) + '</code>');
  }
  var pctMeta2 = d.meta > 0 ? Math.min(100, (d.metaQtd || d.qtd) / d.meta * 100) : 0;
  t.push('');
  t.push('🎯 Meta: <code>' + btc_((d.metaQtd || d.qtd), 6) + '</code> de <b>' + btc_(d.meta, 2) + ' BTC</b> · ' + numero_(pctMeta2, 1) + '%');
  t.push(barra10_(pctMeta2));
  return t.join('\n');
}

/** E-mail curto dos avisos. */
function montarEmailCurto_(o) {
  var corpo = [];
  if (o.secoes) corpo.push(o.secoes);
  if (o.valor) {
    corpo.push('<div class="hero" style="font-size:40px;font-weight:800;color:' + (o.corValor || EMAIL_MENSAL.COR.texto) + ';letter-spacing:-1.2px;line-height:1.08;margin-top:18px;overflow-wrap:break-word;">' + emailValorHtml_(o.valor) + '</div>');
  }
  if (o.sub) corpo.push('<div style="font-size:12px;color:' + EMAIL_MENSAL.COR.mut + ';margin-top:8px;line-height:1.6;">' + emailValorHtml_(o.sub) + '</div>');
  if (o.pill) corpo.push('<div style="margin-top:12px;">' + emailPill_(o.pill, o.pillBg, o.pillCor) + '</div>');
  if (o.bar !== undefined) corpo.push(emailBar_(o.bar, o.barCor) + (o.barLabel ? '<div style="font-size:10.5px;color:' + EMAIL_MENSAL.COR.soft + ';">' + o.barLabel + '</div>' : ''));
  if (o.linhas && o.linhas.length) corpo.push('<div style="margin-top:14px;">' + emailLinhas_(o.linhas) + '</div>');
  if (o.acao) corpo.push(emailAcao_(o.acao, o.acaoCor));
  if (o.nota) corpo.push('<div style="font-size:11px;color:' + EMAIL_MENSAL.COR.mut + ';margin-top:12px;line-height:1.55;">' + o.nota + '</div>');
  var header = o.header || ('<div style="font-size:9.5px;letter-spacing:1.7px;text-transform:uppercase;color:' + (o.corKicker || EMAIL_MENSAL.COR.ambar) + ';font-weight:800;">' + esc_(o.kicker || 'Satoshi Ledger') + '</div>' +
    '<div style="font-size:24px;font-weight:800;color:' + EMAIL_MENSAL.COR.texto + ';letter-spacing:-.6px;margin-top:8px;">' + esc_(o.titulo || '') + '</div>');
  return {
    assunto: o.assunto,
    html: emailShell_({
      assunto: o.assunto, header: header, corpo: corpo.join(''), cta: o.cta || 'Abrir o dashboard', ctaUrl: o.ctaUrl,
      rodape: o.rodape || ('Gerado automaticamente pelo Satoshi Ledger · versão ' + APP.VERSION)
    })
  };
}

function enviarEmailAviso_(assunto, html) {
  var destino = donoDaConta_(); assertDestinoPermitido_(destino);
  MailApp.sendEmail({ to: destino, subject: assunto, htmlBody: html, name: 'Satoshi Ledger' });
  return { ok: true, para: destino };
}
/** 681: destino de relatório/aviso é SEMPRE o dono — nunca quem chamou.
 *  Antes era Session.getActiveUser(): um editor/leitor compartilhado
 *  clicando no menu recebia o relatório financeiro no próprio e-mail,
 *  e no gatilho (sem sessão ativa) o destino vinha vazio e o e-mail
 *  morria no assert. Ordem: EMAIL_DESTINO configurado, dono da
 *  planilha no Drive, executor (gatilho roda como o dono), sessão. */
function donoDaConta_() {
  var destino = '';
  try { destino = String(props_().getProperty(EMAIL_MENSAL.PROP_DESTINO) || '').trim().toLowerCase(); } catch (e) {}
  if (destino) return destino;
  var dono = '';
  try { dono = emailDonoPlanilha681_(); } catch (e2) {}
  if (dono) return dono;
  try {
    var executor = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
    if (executor) return executor;
  } catch (e3) {}
  return Session.getActiveUser().getEmail();
}
function assertDestinoPermitido_(destino) {
  if (!destino) throw new Error('E-mail do dono da conta não identificado.');
  var dono = '';
  try {
    dono = String(props_().getProperty(EMAIL_MENSAL.PROP_DESTINO) || '').trim().toLowerCase() || emailDonoPlanilha681_();
  } catch (e) {}
  if (dono && String(destino).trim().toLowerCase() !== dono) {
    throw new Error('Destino de e-mail recusado: relatório e avisos só vão para o dono da planilha.');
  }
}
function mesFechadoAnterior_() { var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return Utilities.formatDate(d, getTimeZone_(), 'yyyy-MM'); }

/** Relatório mensal: e-mail + Telegram. */
function enviarEmailRelatorioMensal(mes, forcarTeste, canaisOverride) {
  exigirDono_();
  var alvo = mes || mesFechadoAnterior_();
  var dados = dadosDoMes_(alvo);
  if (!dados.ok) throw new Error(dados.erro);
  var canais = canaisOverride || avisoCanais_('monthly');
  canais.algum = !!(canais.tg || canais.email);
  if (!canais.algum) return { ok: true, pulado: true, motivo: 'relatório mensal desligado nas notificações', mes: alvo };
  var feito = { email: false, telegram: false }, assunto = '', erros = {};
  if (canais.email) {
    try {
      var carta = montarEmailMensal_(dados); assunto = (forcarTeste ? '[TESTE] ' : '') + carta.assunto;
      var destino = donoDaConta_(); assertDestinoPermitido_(destino);
      MailApp.sendEmail({ to: destino, subject: assunto, htmlBody: carta.html, name: 'Satoshi Ledger' });
      feito.email = true;
    } catch (eEmail) { erros.email = eEmail.message; console.warn('Mensal e-mail: ' + eEmail.message); }
  }
  if (canais.tg) {
    try { telegramSendMessage_((forcarTeste ? '🧪 <b>TESTE</b> · ' : '') + textoTelegramMensal_(dados), 'Abrir o dashboard', urlDashboard_()); feito.telegram = true; }
    catch (eTg) { erros.telegram = eTg.message; console.warn('Mensal Telegram: ' + eTg.message); }
  }
  if (!forcarTeste && (feito.email || feito.telegram)) PropertiesService.getScriptProperties().setProperty(EMAIL_MENSAL.PROP_ULTIMO_ENVIO, alvo);
  return { ok: feito.email || feito.telegram, mes: alvo, assunto: assunto, canais: feito, erros: erros };
}
function enviarEmailRelatorioMensalTeste() {
  exigirDono_();
  var r = enviarEmailRelatorioMensal(); Logger.log(JSON.stringify(r)); return r;
}
function enviarEmailRelatorioMensalSePreciso() {
  exigirDono_();
  var alvo = mesFechadoAnterior_();
  var ultimo = PropertiesService.getScriptProperties().getProperty(EMAIL_MENSAL.PROP_ULTIMO_ENVIO);
  if (ultimo === alvo) return { ok: true, pulado: true, motivo: 'já enviado', mes: alvo };
  return enviarEmailRelatorioMensal(alvo);
}
