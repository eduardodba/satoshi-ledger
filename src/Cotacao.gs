/**
 * Fórmula custom COTACAO(symbol) para usar em células da planilha.
 *
 * Devolve o preço do símbolo em USD: COTACAO("BTC") ≈ 46819,
 * COTACAO("BRL") ≈ 0,19 (logo =1/COTACAO("BRL") é o USD/BRL),
 * COTACAO("USDT") ≈ 1. Para tickers de bolsa sem par na Coinbase
 * (ex.: MSTR), cai para a cotação pública da Stooq (preço em USD).
 *
 * IMPORTANTE (performance / cota de UrlFetch):
 * Fórmulas custom são recalculadas com frequência pelo Sheets. Se cada célula
 * com =COTACAO(...) fizer uma chamada de rede, estoura a cota de UrlFetch e deixa
 * a planilha lenta. Por isso esta função usa CACHE (CacheService), compartilhado
 * entre recálculos, com TTL curto. Em caso de falha, devolve o último valor em
 * cache; se não houver, devolve um ERRO de célula (#N/A) em vez da string "Erro"
 * — assim fórmulas que dependem do número não quebram silenciosamente com texto.
 *
 * Recomendação de uso: mantenha UMA célula com =COTACAO("BTC") e referencie essa
 * célula nas demais, em vez de espalhar a fórmula por muitas células.
 *
 * 660: no modelo SLCore a função mora na biblioteca, mas fórmula
 * custom só enxerga funções do projeto vinculado — o loader traz
 * o stub COTACAO delegando para cá (com reserva local idêntica,
 * porque o contexto de fórmula custom pode bloquear o envelope
 * do loader). Sem o stub, a planilha mostra #NAME?.
 */
function COTACAO(symbol) {
  var sym = String(symbol || 'BTC').toUpperCase().trim();
  var cache = CacheService.getScriptCache();
  var cacheKey = 'cotacao_' + sym;

  var cached = cache.get(cacheKey);
  if (cached !== null) return Number(cached);

  try {
    var amount = cotacaoCoinbase660_(sym);
    if (!(amount > 0)) amount = cotacaoStooq660_(sym);
    if (!isFinite(amount) || amount <= 0) throw new Error('Cotação inválida');

    // Cache de 60s para recálculos imediatos + 6h como "último conhecido" (fallback).
    cache.put(cacheKey, String(amount), 60);
    cache.put(cacheKey + '_last', String(amount), 21600);
    return amount;
  } catch (e) {
    // Fallback: último valor conhecido (TTL maior), para não devolver erro numa
    // oscilação momentânea da API.
    var lastKnown = cache.get(cacheKey + '_last');
    if (lastKnown !== null) return Number(lastKnown);
    // Sem valor algum: devolve erro de célula (#N/A), não a string "Erro".
    throw new Error('Cotação indisponível para ' + sym);
  }
}

/** 660: spot SYM-USD na Coinbase (cripto e moedas). 0 se indisponível. */
function cotacaoCoinbase660_(sym) {
  try {
    var response = UrlFetchApp.fetch(
      'https://api.coinbase.com/v2/prices/' + encodeURIComponent(sym) + '-USD/spot',
      { muteHttpExceptions: true }
    );
    if (response.getResponseCode() !== 200) return 0;
    var data = JSON.parse(response.getContentText());
    var amount = Number(data && data.data && data.data.amount);
    return isFinite(amount) && amount > 0 ? amount : 0;
  } catch (e) {
    return 0;
  }
}

/** 660: ticker de bolsa via Stooq (CSV público, preço em USD). 0 se indisponível. */
function cotacaoStooq660_(sym) {
  try {
    if (!/^[A-Z][A-Z0-9.\-]{0,9}$/.test(sym)) return 0;
    var response = UrlFetchApp.fetch(
      'https://stooq.com/q/l/?s=' + encodeURIComponent(sym.toLowerCase()) + '.us&f=sd2t2ohlcv&h&e=csv',
      { muteHttpExceptions: true }
    );
    if (response.getResponseCode() !== 200) return 0;
    var linhas = String(response.getContentText() || '').trim().split(/\r?\n/);
    if (linhas.length < 2) return 0;
    var cols = linhas[1].split(',');
    // Symbol,Date,Time,Open,High,Low,Close,Volume — Close é o índice 6.
    var amount = Number(cols[6]);
    return isFinite(amount) && amount > 0 ? amount : 0;
  } catch (e) {
    return 0;
  }
}

/** Teste manual no editor (não é fórmula de planilha). */
function testeCoinbase() {
  var response = UrlFetchApp.fetch('https://api.coinbase.com/v2/prices/BTC-USD/spot', { muteHttpExceptions: true });
  var data = JSON.parse(response.getContentText());
  console.log(data);
  return Number(data.data.amount);
}
