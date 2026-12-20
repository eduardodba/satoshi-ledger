/*
 * Bitcoin Portfolio OS — Google Apps Script backend
 * Versão 2.0.0
 *
 * Planilhas preservadas:
 * Aportes: A Data | B Token | C Aporte USD | D Cotação USD | E Cotação BRL | F Qtd | G Investidor
 * Histórico Diário: A Data | B Saldo USD | C Saldo BRL | D QTD BTC | E PM BTC | F Cotação BTC
 * Histórico Mensal: A Mês | B USD início | C USD fim | D BRL início | E BRL fim | F Aporte/Resgate
 * Moedas: A Ativo | B Cotação | C Símbolo
 */

/** Grava o câmbio histórico (PTAX da data) nas linhas sem câmbio, para o
 *  custo BRL nunca depender de câmbio recalculado depois (o capital BRL
 *  oscilava entre cargas quando a linha não tinha câmbio gravado). */
function preencherFxFaltantes_(ss) {
  var sheet = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
  if (!sheet || sheet.getLastRow() < 2) return 0;
  var n = sheet.getLastRow() - 1;
  var rows = sheet.getRange(2, 1, n, FX_PROVISIONAL_COLUMN).getValues();
  var faltam = [];
  var primeira = null, ultima = null;
  var provisoriosFx = [];
  rows.forEach(function (r, i) {
    if (!r[0]) return;
    var d = toIsoDate_(r[0]);
    if (d && (!primeira || d < primeira)) primeira = d;
    if (d && (!ultima || d > ultima)) ultima = d;
    if (!cleanNumber_(r[8])) faltam.push(i);
    // Câmbio provisório (spot/boletim anterior): quando a PTAX da data
    // sai, o provisório é trocado pela PTAX e o selo some.
    else if (cleanNumber_(r[12]) >= 1) provisoriosFx.push(i);
  });
  if ((!faltam.length && !provisoriosFx.length) || !primeira) return 0;
  var serie = {};
  try { serie = completarSerieDolar_(buscarCotacoesDolar_(primeira, ultima), primeira, ultima) || {}; } catch (eS) { serie = {}; }
  var gravados = 0;
  faltam.forEach(function (i) {
    var r = rows[i];
    var iso = toIsoDate_(r[0]);
    var v = cleanNumber_(serie[iso]);
    if (!(v > 0) && cleanNumber_(r[3]) > 0 && cleanNumber_(r[4]) > 0) v = cleanNumber_(r[4]) / cleanNumber_(r[3]);
    if (!(v > 0)) v = cotacaoDolarDoDiaExata_(iso);
    if (v > 0) { sheet.getRange(i + 2, FX_COLUMN).setValue(v); gravados++; }
  });
  provisoriosFx.forEach(function (i) {
    var isoP = toIsoDate_(rows[i][0]);
    var ptaxP = cotacaoDolarDoDiaExata_(isoP, cleanNumber_(rows[i][2]) < 0 ? 'venda' : 'compra');
    if (!(ptaxP > 0)) return; // PTAX da data ainda não saiu: mantém o provisório
    // Troca coerente: preserva os fatos digitados (R$: valor/preço R$;
    // US$: valor/preço US$) e a quantidade; só trocar a coluna do
    // câmbio divergia o custo BRL do valor digitado (~0,5%).
    var rP = rows[i];
    var trocadoP = trocarFxProvisorio_(rP[2], rP[3], rP[4], rP[8], ptaxP, String(rP[CURRENCY_COLUMN - 1] || 'USD'));
    sheet.getRange(i + 2, 3).setValue(trocadoP.amountUsd);
    sheet.getRange(i + 2, 4).setValue(trocadoP.priceUsd);
    sheet.getRange(i + 2, 5).setValue(trocadoP.priceBrl);
    sheet.getRange(i + 2, FX_COLUMN).setValue(trocadoP.fx);
    sheet.getRange(i + 2, FX_PROVISIONAL_COLUMN).setValue('');
    gravados++;
  });
  return gravados;
}

var APP = Object.freeze({
  VERSION: '4.6.44',
  SHEETS: {
    IRPF: 'IRPF',
    CONTRIBUTIONS: 'Aportes',
    DAILY: 'Histórico Diário',
    MONTHLY: 'Histórico Mensal',
    CURRENCIES: 'Moedas',
    RUNS: 'Execuções',
    AAVE_DEBT: 'Aave Dívida',
    AAVE_HISTORY: 'Aave Histórico'
  },
  HEADERS: {
    CONTRIBUTIONS: ['Aporte', 'Token', 'Aporte $', 'Cotação $', 'Cotação R$', 'Qtd', 'Investidor', 'Origem', 'Dólar', 'Criado em', 'Observação', 'Moeda', 'Câmbio provisório'],
    DAILY: ['Data', 'Saldo USD', 'Saldo R$', 'QTD BTC', 'PM BTC', 'COTAÇÃO BTC'],
    MONTHLY: ['Mês', 'Saldo USD Primeiro Dia (Mês)', 'Saldo USD Último Dia (Mês)', 'Saldo R$ Primeiro Dia (Mês)', 'Saldo R$ Último Dia (Mês)', 'Aporte / Resgate'],
    CURRENCIES: ['Ativo', 'Cotação', 'Símbolo'],
    RUNS: ['Data/Hora', 'Tipo', 'Job', 'Status', 'Detalhe', 'Canal', 'Duração (ms)'],
    AAVE_DEBT: ['Data/Hora', 'Taxa APY (%)', 'Dívida US$', 'Origem'],
    AAVE_HISTORY: ['ID','Liquidado em','Aberto em','Investidor','BTC total','BTC próprio','BTC novo','Custo total US$','Custo próprio US$','Custo novo US$','Principal US$','Dívida US$','Juros US$','Preço médio US$','Preço liquidação US$','Equity BTC','Equity US$','Lucro BTC','Lucro US$','ROI %','Taxa %','Tipo','Valor pago US$','BTC vendido','Custo vendido US$','Colateral restante BTC','Dívida restante US$','Custo vendido R$','Valor pago R$','Custo total R$','Custo próprio R$','Custo novo R$','Principal R$','Juros R$','Equity R$','Lucro R$','PM R$','FX aquisição','FX liquidação','Principal total US$','Ciclo UID','Pago acumulado US$','Pago acumulado R$','Principal pago acum US$','Juros pago acum US$','Principal total R$','BTC restante','Preço venda US$','Retrato']
  },
  CACHE: {
    MARKET: 'btc_market_v2',
    ONCHAIN: 'btc_onchain_v2',
    HALVING: 'btc_halving_v1',
    AUTO_STATUS: 'automation_status_v1',
    MARKET_SECONDS: 300,
    ONCHAIN_SECONDS: 21600,
    HALVING_SECONDS: 900,
    AUTO_STATUS_SECONDS: 30,
  },
  PROPERTIES: {
    TELEGRAM_TOKEN: 'TELEGRAM_TOKEN',
    TELEGRAM_CHAT_ID: 'TELEGRAM_CHAT_ID',
    LAST_MONTHLY_REPORT: 'LAST_MONTHLY_REPORT',
    SPREADSHEET_ID: 'SPREADSHEET_ID',
    AUTOMATION_LOG_STARTED_AT: 'AUTOMATION_LOG_STARTED_AT',
    HALVING_WARM: 'HALVING_WARM',
    CASH_SPECIAL: 'CASH_SPECIAL',
    DCA_WEEKLY_FIXED: 'DCA_WEEKLY_FIXED',
    WEEKLY_MIDCYCLE_FIX: 'WEEKLY_MIDCYCLE_FIX_V1',
    SPECIAL_INITIALIZED: 'SPECIAL_INITIALIZED',
    LAST_SPECIAL_REBALANCE: 'LAST_SPECIAL_REBALANCE',
    GOAL_BTC: 'GOAL_BTC',
    NOTIFY_TELEGRAM: 'NOTIFY_TELEGRAM',
    NOTIFY_EMAIL: 'NOTIFY_EMAIL',
    NOTIFY_DCA: 'NOTIFY_DCA',
    NOTIFY_WEEKLY: 'NOTIFY_WEEKLY',
    NOTIFY_MONTHLY: 'NOTIFY_MONTHLY',
    NOTIFY_APORTES: 'NOTIFY_APORTES',
    NOTIFY_AAVE: 'NOTIFY_AAVE',
    NOTIFY_AUTOMACAO: 'NOTIFY_AUTOMACAO',
    AAVE_LOAN: 'AAVE_LOAN',
    AAVE_LOAN_SEED_REV: 'AAVE_LOAN_SEED_REV',
    SELL_TARGET_BTC: 'SELL_TARGET_BTC',
    SELL_TARGET_ISO: 'SELL_TARGET_ISO',
    LAST_FX: 'LAST_FX'
  }
});

// -----------------------------------------------------------------------------
// PLANO DE DCA FIXO + CAIXA ESPECIAL
// -----------------------------------------------------------------------------
// Janela: começa 725 dias antes do halving; o caixa NORMAL deve zerar 500 dias
// antes (fundos de ciclo historicamente ~510–540 dias antes do halving).
// DCA FIXO: cota semanal = caixa normal ÷ semanas restantes (independe do preço).
// CAIXA ESPECIAL: 20% do caixa total, reservado para uma oportunidade escolhida
// por você. Rebalanceado automaticamente no dia 725 (início do ciclo) para ficar
// exatamente em 20% — completa pra cima ou devolve o excedente ao caixa normal.
// Coluna I da aba "Aportes": cotação do dólar (USD→BRL) na data do aporte.
// A coluna H (Origem) já era usada; a I estava livre desde que a flag do IRPF
// passou a viver nas Propriedades do script.
var FX_COLUMN = 9;
var CREATED_COLUMN = 10;
var NOTE_COLUMN = 11;
var CURRENCY_COLUMN = 12;
var FX_PROVISIONAL_COLUMN = 13;
var FX_HEADER = 'Dólar R$';

// DCA de venda: 20% da posição, diluída semanalmente entre 480 e 550 dias
// depois do halving (70 dias = 10 semanas).
var SELL_PLAN = Object.freeze({
  START_DAYS_AFTER_HALVING: 480,
  END_DAYS_AFTER_HALVING: 550,
  PCT_OF_POSITION: 0.20
});

var DCA_PLAN = Object.freeze({
  START_DAYS_BEFORE_HALVING: 725,
  END_DAYS_BEFORE_HALVING: 500,
  SPECIAL_PCT: 0.20
});

// Origem do aporte (coluna H da aba Aportes):
//  - 'Novo'     : dinheiro novo entrando na carteira (default; conta no DCA).
//  - 'Caixa'    : compra usando o caixa NORMAL (DCA). Conta na cota semanal.
//  - 'Especial' : compra usando o caixa ESPECIAL (oportunidade). Consome o caixa
//                 como 'Caixa', mas NÃO conta na cota semanal do DCA.
//  - 'Ajuste'   : linha que apenas corrige o saldo do CAIXA; NÃO é compra nem venda
//                 de BTC (qty = 0) e é ignorada em posição, históricos e relatórios.
//  - 'Ajuste BTC': linha que apenas corrige a QUANTIDADE de BTC (sats perdidos em
//                 taxas, poeira, erro de digitação). Valor = 0, não mexe no caixa
//                 nem no custo investido; só a quantidade (e portanto o PM).
var CONTRIBUTION_ORIGIN = Object.freeze({
  NEW: 'Novo',
  CASH: 'Caixa',
  CASH_SPECIAL: 'Especial',
  ADJUSTMENT: 'Ajuste',
  COIN_ADJUSTMENT: 'Ajuste BTC',
  AAVE_SETTLEMENT: 'Liquidacao Aave',
  AAVE_PARTIAL: 'Aave parcial',
  SUPPLY_OUT: 'Saida para supply',
  SUPPLY_IN: 'Empréstimo Aave'
});

/** Normaliza o texto da coluna Origem para um dos valores canônicos. Vazio => 'Novo'. */
/** Predicado único: somente a liquidação PARCIAL da Aave. */
function isAaveParcial_(origin) {
  return normalizeOrigin_(origin) === CONTRIBUTION_ORIGIN.AAVE_PARTIAL;
}

function normalizeOrigin_(value) {
  var str = String(value || '').trim().toLowerCase();
  if (str.indexOf('saida para supply') === 0 || str.indexOf('saída para supply') === 0) return CONTRIBUTION_ORIGIN.SUPPLY_OUT;
  if (str.indexOf('colateral aave') === 0 || str.indexOf('emprestimo aave') === 0 || str.indexOf('empréstimo aave') === 0 || str.indexOf('entrada para supply') === 0) return CONTRIBUTION_ORIGIN.SUPPLY_IN;
  if (str.indexOf('especial') >= 0 || str.indexOf('special') >= 0) return CONTRIBUTION_ORIGIN.CASH_SPECIAL; // origem legada: '★ Caixa especial', 'Caixa Especial (DCA)', 'reserva especial'…
  if (str === 'caixa' || str === 'cash') return CONTRIBUTION_ORIGIN.CASH;
  // Ajuste de moeda precisa ser testado antes do ajuste de caixa.
  if (str === 'ajuste btc' || str === 'ajuste moeda' || str === 'ajuste de moedas' ||
      str === 'ajuste sats' || str === 'coin' || str === 'sats') return CONTRIBUTION_ORIGIN.COIN_ADJUSTMENT;
  if (str === 'ajuste' || str === 'adjustment') return CONTRIBUTION_ORIGIN.ADJUSTMENT;
  if (str.indexOf('aave parcial') === 0 || str === 'parcial aave' || str === 'liquidacao aave parcial' || str === 'liquidação aave parcial') return CONTRIBUTION_ORIGIN.AAVE_PARTIAL;
  if (str.indexOf('liquidacao aave') === 0 || str.indexOf('liquidação aave') === 0 || str.indexOf('aave settlement') === 0 || str === 'aave') return CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT;
  return CONTRIBUTION_ORIGIN.NEW;
}

// Parâmetros do ciclo de halving. A âncora mantém um fallback determinístico
// mesmo quando a API de altura do bloco estiver temporariamente indisponível.
var HALVING_INTERVAL = 210000;
var HALVING_ANCHOR_BLOCK = 840000;
var HALVING_ANCHOR_DATE = new Date('2024-04-20T00:09:27.000Z');
var HALVING_BLOCK_MINUTES = 10;

// ----------------------------------------------------------------------------
// PROPRIEDADES COM CACHE DE EXECUÇÃO (perf 180)
// ----------------------------------------------------------------------------
// Durante getDashboardData, dezenas de getProperty individuais somam
// centenas de ms. props_() lê todas as propriedades numa chamada só
// (getProperties) e serve do mapa em memória, com write-through nas
// escritas. O cache só fica ativo dentro de getDashboardData (carga de
// leitura); fora dele props_() é passthrough direto, para fluxos de
// salvamento/lock continuarem lendo sempre o valor fresco.
var _propsCache = null;
var _propsCacheAtivo = false;
function props_() {
  var real = PropertiesService.getScriptProperties();
  if (!_propsCacheAtivo) return real;
  function mapa_() {
    if (!_propsCache) _propsCache = real.getProperties();
    return _propsCache;
  }
  return {
    getProperty: function (k) { var m = mapa_(); return (k in m) ? m[k] : null; },
    setProperty: function (k, v) { real.setProperty(k, v); if (_propsCache) _propsCache[k] = String(v); },
    deleteProperty: function (k) { real.deleteProperty(k); if (_propsCache) delete _propsCache[k]; },
    getProperties: function () { var m = mapa_(); var copia = {}; for (var k in m) copia[k] = m[k]; return copia; },
    setProperties: function (o, apagarOutras) { real.setProperties(o, apagarOutras); _propsCache = null; },
    deleteAllProperties: function () { real.deleteAllProperties(); _propsCache = {}; }
  };
}

// 597 (D-N2): escopo por usuário das chaves de cache com dados do
// usuário. No modo biblioteca (SLCore), o cache de script executado
// pela biblioteca é o da biblioteca — compartilhado entre todos os
// usuários do pin (mesma premissa do write-back de propriedades do
// 591). Chave fixa de dado por usuário (Segurança, status de
// automações, payload do dashboard, diário, dedup de requisições,
// checagem de atualização) podia servir o dado de um usuário a
// outro — inclusive um falso "Somente eu" na Segurança. Toda chave
// de dado por usuário leva o sufixo deste escopo: hash do
// spreadsheetId + scriptId do host (SL_CTX no SLCore; propriedades
// e ScriptApp no clássico, onde o cache já é do próprio projeto —
// o sufixo é inofensivo e mantém um caminho só). Caches de dados
// públicos idênticos para todos (mercado, on-chain, halving, Aave,
// câmbio PTAX, fechamentos BTC, novidades do CHANGELOG público,
// hash da biblioteca por libraryId+pin) seguem compartilhados de
// propósito: não carregam dado de usuário.
var ESCOPO_CACHE_597_ = '';
function escopoCache597_() {
  if (ESCOPO_CACHE_597_) return ESCOPO_CACHE_597_;
  var idPlanilha = '';
  try { if (typeof SL_CTX !== 'undefined' && SL_CTX && SL_CTX.spreadsheetId) idPlanilha = String(SL_CTX.spreadsheetId); } catch (e597a) {}
  if (!idPlanilha) { try { idPlanilha = String(props_().getProperty(APP.PROPERTIES.SPREADSHEET_ID) || ''); } catch (e597b) {} }
  var idScript = '';
  try { if (typeof SL_CTX !== 'undefined' && SL_CTX && SL_CTX.scriptId) idScript = String(SL_CTX.scriptId); } catch (e597c) {}
  if (!idScript) { try { idScript = String(ScriptApp.getScriptId() || ''); } catch (e597d) {} }
  var base597 = idPlanilha + '|' + idScript;
  // Sem identidade nesta execução (não memoiza): sufixo neutro —
  // no pior caso um cache miss, nunca dado de outro usuário.
  if (base597 === '|') return 'sem-escopo';
  var h597 = 5381;
  for (var i597 = 0; i597 < base597.length; i597++) h597 = ((h597 << 5) + h597 + base597.charCodeAt(i597)) >>> 0;
  ESCOPO_CACHE_597_ = h597.toString(16);
  return ESCOPO_CACHE_597_;
}
function chaveCache597_(base) { return String(base) + '_' + escopoCache597_(); }

// -----------------------------------------------------------------------------
// WEB APP E MENU
// -----------------------------------------------------------------------------

/** E-mail da sessão atual (vazio quando não há usuário, ex.: gatilho). */
function emailDaSessao_() {
  try { return String(Session.getActiveUser().getEmail() || '').trim().toLowerCase(); } catch (e) { return ''; }
}

/**
 * Guarda de acesso: bloqueia quem não é o dono da conta.
 * Não bloqueia quando não há usuário na sessão (gatilhos do Apps Script).
 */
function exigirDono_() {
  var props = props_();
  var dono = String(props.getProperty('EMAIL_DESTINO') || '').trim().toLowerCase();
  var executor = '';
  try { executor = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase(); } catch (e) {}
  var quem = emailDaSessao_();
  if (!quem) return true;                       // gatilho/sem sessão: não bloqueia
  if (!dono && !executor) return true;          // nada configurado: não bloqueia
  if (quem === dono || quem === executor) return true;
  throw new Error('Acesso restrito.');
}

/**
 * Guarda para funções chamadas pela página do web app: exige uma sessão Google
 * ativa e confere se é o dono. Diferente de exigirDono_(), que precisa ser
 * permissivo para os gatilhos automáticos (que rodam sem usuário ativo).
 */
function exigirDonoWeb_() {
  var quem = emailDaSessao_();
  if (!quem) throw new Error('Acesso restrito.');
  var props = props_();
  var dono = String(props.getProperty('EMAIL_DESTINO') || '').trim().toLowerCase();
  var executor = '';
  try { executor = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase(); } catch (e) {}
  if (!dono && !executor) throw new Error('Acesso restrito: configure o e-mail do dono.');
  if (quem === dono || quem === executor) return true;
  throw new Error('Acesso restrito.');
}

/**
 * Resolve a planilha do projeto de forma estável.
 * Na web app/menu, getActiveSpreadsheet funciona e guarda o ID. Em gatilhos
 * time-driven o "ativo" pode vir nulo; aí abrimos pelo ID já guardado.
 */
var SPREADSHEET_ID_CACHE_ = null;
var SPREADSHEET_OBJ_CACHE_ = null;

function getSpreadsheet_() {
  // Perf (180): uma resolução por execução; getActiveSpreadsheet/openById
  // são chamadas de serviço repetidas em vários pontos da carga.
  if (SPREADSHEET_OBJ_CACHE_) return SPREADSHEET_OBJ_CACHE_;
  var props = props_();
  // Web app/menu tem planilha ativa: usa ela e guarda o ID para os gatilhos.
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss) {
    var idAtiva = ss.getId();
    if (SPREADSHEET_ID_CACHE_ !== idAtiva) {
      try {
        if (props.getProperty(APP.PROPERTIES.SPREADSHEET_ID) !== idAtiva) {
          props.setProperty(APP.PROPERTIES.SPREADSHEET_ID, idAtiva);
        }
      } catch (e2) {}
      SPREADSHEET_ID_CACHE_ = idAtiva;
    }
    SPREADSHEET_OBJ_CACHE_ = ss;
    return ss;
  }
  // Gatilho time-driven pode vir sem planilha ativa: abre pelo ID guardado.
  var id = String(props.getProperty(APP.PROPERTIES.SPREADSHEET_ID) || '').trim();
  if (id) {
    try { SPREADSHEET_OBJ_CACHE_ = SpreadsheetApp.openById(id); return SPREADSHEET_OBJ_CACHE_; }
    catch (e) { console.warn('Planilha salva não abriu: ' + e.message); }
  }
  throw new Error('Planilha não encontrada. Abra o dashboard uma vez para registrar a planilha.');
}

function doGet(e) {
  // 199: probe anônimo do alerta de compartilhamento. Devolve só um
  // marcador público (nenhum dado): se o deployment estiver em
  // ANYONE_ANONYMOUS, o marcador responde sem login; em MYSELF/ANYONE
  // o Google exige login e o marcador nunca aparece.
  if (e && e.parameter && String(e.parameter.satoshiProbe || '') === '199') {
    return ContentService.createTextOutput('SATOSHI_LEDGER_PROBE_OK')
      .setMimeType(ContentService.MimeType.TEXT);
  }
  exigirDonoWeb_();
  return HtmlService.createHtmlOutputFromFile('Dashboard')
    .setTitle('Satoshi Ledger')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
}

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('₿ Satoshi Ledger')
    .addItem('Configurar / atualizar projeto', 'setupProject')
    .addSeparator()
    .addSubMenu(SpreadsheetApp.getUi().createMenu('Backup e restauração')
      .addItem('Fazer backup agora', 'backupDiario')
      .addItem('Ver backups / restaurar…', 'abrirBackup')
      .addItem('Abrir pasta de Backup', 'abrirPastaBackup'))
    .addSubMenu(SpreadsheetApp.getUi().createMenu('Histórico e preços')
      .addItem('Registrar snapshot agora', 'recordDailySnapshot')
      .addItem('Carregar histórico de preços (1º uso)', 'preencherHistoricoDiario')
      .addItem('Preencher cotação do dólar (Aportes)', 'preencherDolarAportes')
      .addItem('Reconstruir históricos', 'rebuildHistories')
      .addItem('Backup + reconstruir históricos', 'backupAndRebuildHistories'))
    .addSubMenu(SpreadsheetApp.getUi().createMenu('Planilha')
      .addItem('Padronizar abas (Aportes, IRPF, Diário, Mensal, Execuções, Aave Dívida e Aave Histórico)', 'padronizarPlanilha'))
    .addSubMenu(SpreadsheetApp.getUi().createMenu('Relatórios')
      .addItem('Enviar relatório mensal por email', 'enviarEmailRelatorioMensalTeste'))
    .addToUi();
}

/** Cria/ajusta abas, formatos e gatilhos sem apagar os dados existentes. */
function setupProject() {
  exigirDonoWeb_();
  var ss = getSpreadsheet_();
  try {
    garantirAportesParaHistorico_(ss);
  } catch (eAportes) {
    try { ss.toast('Setup abortado: existe histórico, mas a aba "Aportes" está ausente ou vazia. Verifique se ela foi renomeada.', 'Satoshi Ledger', 10); } catch (eToast) {}
    throw new Error('Setup abortado: ' + eAportes.message + ' Nada foi alterado.');
  }
  ensureSheet_(ss, APP.SHEETS.CONTRIBUTIONS, APP.HEADERS.CONTRIBUTIONS);
  ensureSheet_(ss, APP.SHEETS.DAILY, APP.HEADERS.DAILY);
  ensureSheet_(ss, APP.SHEETS.MONTHLY, APP.HEADERS.MONTHLY);
  ensureSheet_(ss, APP.SHEETS.CURRENCIES, APP.HEADERS.CURRENCIES);
  ensureSheet_(ss, APP.SHEETS.RUNS, APP.HEADERS.RUNS);
  ensureSheet_(ss, APP.SHEETS.AAVE_DEBT, APP.HEADERS.AAVE_DEBT);
  ensureSheet_(ss, APP.SHEETS.AAVE_HISTORY, APP.HEADERS.AAVE_HISTORY);
  ensureOriginColumn_(ss);
  ensureDolarColumn_(ss);
  formatSheets_(ss);
  installTriggers_();
  garantirTriggerBackup_();
  rebuildHistories();
  ss.toast('Projeto configurado. Publique novamente o web app para aplicar alterações.', 'Satoshi Ledger', 8);
  return { success: true, message: 'Projeto configurado com sucesso.' };
}

/**
 * Trava de integridade: se existe histórico e a aba Aportes sumiu/foi renomeada,
 * nenhum rebuild/snapshot pode zerar Diário/Mensal.
 */
function garantirAportesParaHistorico_(ss) {
  var aportes = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
  var diario = ss.getSheetByName(APP.SHEETS.DAILY);
  var mensal = ss.getSheetByName(APP.SHEETS.MONTHLY);
  var temHistorico = (diario && diario.getLastRow() > 1) || (mensal && mensal.getLastRow() > 1);
  var aportesVazio = !aportes || aportes.getLastRow() < 2;
  if (temHistorico && aportesVazio) {
    throw new Error('Histórico Diário/Mensal existe, mas "Aportes" está ausente ou vazia. Rebuild/snapshot abortado para não zerar os históricos. Renomeie a aba de volta para "Aportes" e tente de novo.');
  }
}

/** Envia um aviso nos canais escolhidos (Telegram e/ou e-mail). */
function enviarAviso_(canais, textoTelegram, emailOpts, contexto) {
  var enviados = [];
  var ctx = contexto || {};
  var job = ctx.job || 'geral';
  var nome = ctx.nome || 'Aviso';
  var detalhe = ctx.detalhe || ((emailOpts && emailOpts.assunto) || nome);
  if (canais && canais.tg && textoTelegram) {
    try {
      telegramSendMessage_(textoTelegram, (emailOpts && emailOpts.botao) || 'Abrir o dashboard', (emailOpts && emailOpts.ctaUrl) || urlDashboard_());
      enviados.push('telegram');
      registrarExecucao_('alerta', job, ctx.teste ? 'teste-entregue' : 'entregue', (ctx.teste ? 'TESTE · ' : '') + detalhe, 'Telegram');
    } catch (e) {
      console.warn('Falha no Telegram: ' + e.message);
      registrarExecucao_('alerta', job, ctx.teste ? 'teste-falhou' : 'falhou', (ctx.teste ? 'TESTE · ' : '') + e.message, 'Telegram');
    }
  }
  if (canais && canais.email && emailOpts) {
    try {
      var carta = montarEmailCurto_(emailOpts);
      enviarEmailAviso_(carta.assunto, carta.html);
      enviados.push('email');
      registrarExecucao_('alerta', job, ctx.teste ? 'teste-entregue' : 'entregue', (ctx.teste ? 'TESTE · ' : '') + detalhe, 'E-mail');
    } catch (e) {
      console.warn('Falha no e-mail: ' + e.message);
      registrarExecucao_('alerta', job, ctx.teste ? 'teste-falhou' : 'falhou', (ctx.teste ? 'TESTE · ' : '') + e.message, 'E-mail');
    }
  }
  return enviados;
}

// -----------------------------------------------------------------------------
// AVISO DO EMPRÉSTIMO (AAVE)
// -----------------------------------------------------------------------------
// Roda 1x por dia. Só avisa quando o health factor cai abaixo de AAVE_ALERT_HF,
// no máximo uma vez por dia e quando piora em relação ao último aviso (ou se o
// último foi há mais de 7 dias).
function sendAaveLoanAlert() {
  return executarJob_('aave', 'Alerta de risco Aave', sendAaveLoanAlert_);
}

function sendAaveLoanAlert_(forcarTeste) {
  var canais = avisoCanais_('aave');
  if (!canais.algum) return { ok: true, skipped: true, message: 'Aviso do empréstimo desligado.' };
  var config = getTelegramConfig_();
  if (canais.tg && (!config.token || !config.chatId)) canais.tg = false;
  if (!canais.tg && !canais.email) return { ok: true, skipped: true, message: 'Nenhum canal disponível.' };

  var loan = getAaveLoan_();
  if (!loan) return { ok: true, skipped: true, message: 'Sem empréstimo cadastrado.' };

  var market = getMarketSnapshot_();
  var price = getAaveWbtcPrice_(market.btcUsd);
  var fx = cleanNumber_(market.usdBrl) || 1;
  var col = cleanNumber_(loan.collateralBtc);
  var debt = cleanNumber_(loan.debtUsd);
  var thr = cleanNumber_(loan.liqThreshold) || 85;
  if (!(price > 0) || !(col > 0) || !(debt > 0)) return { ok: true, skipped: true, message: 'Dados do empréstimo incompletos.' };

  var colUsd = col * price;
  var hf = (colUsd * thr / 100) / debt;
  var liqPrice = (debt / (thr / 100)) / col;
  var queda = liqPrice > 0 ? Math.max(0, (1 - liqPrice / price) * 100) : 0;   // % de queda até liquidar

  if (!forcarTeste && queda > AAVE_ALERT_MARGIN) {
    return { ok: true, skipped: true, message: 'Margem de ' + queda.toFixed(1) + '% (aviso abaixo de ' + AAVE_ALERT_MARGIN + '%).' };
  }

  // Anti-spam: no máximo 1 por dia; repete antes se a margem piorar 5 p.p.
  var props = props_();
  var hoje = toIsoDate_(new Date());
  var ultimoDia = props.getProperty('AAVE_ALERT_LAST') || '';
  var ultimaQueda = cleanNumber_(props.getProperty('AAVE_ALERT_QUEDA'));
  var piorou = ultimaQueda > 0 && (ultimaQueda - queda) >= 5;
  if (!forcarTeste && !piorou) {
    if (ultimoDia === hoje) return { ok: true, skipped: true, message: 'Já avisado hoje.' };
    if (ultimoDia) {
      var dias = (new Date(hoje) - new Date(ultimoDia)) / 86400000;
      if (dias < 7) return { ok: true, skipped: true, message: 'Margem não piorou desde o último aviso.' };
    }
  }

  var pt = function (v, d) { return numero_(v, d); };
  var piorouPp = ultimaQueda > 0 && ultimoDia ? Math.max(0, ultimaQueda - queda) : 0;
  var thr = cleanNumber_(loan.liqThreshold) || 85;
  var ltvMax = cleanNumber_(loan.ltvMax) || 81;
  var ltv = colUsd > 0 ? (debt / colUsd) * 100 : 0;
  var quitar = Math.max(0, debt - (colUsd * thr / 100) / 1.5);
  var reforcar = price > 0 ? Math.max(0, ((1.5 * debt / (thr / 100)) - colUsd) / price) : 0;
  var texto = '⚠️ <b>RISCO DE LIQUIDAÇÃO · AAVE</b>\n\n' +
    'Faltam <b>' + pt(queda, 1) + '%</b> de queda até liquidar\n' +
    'aviso abaixo de ' + AAVE_ALERT_MARGIN + '%' + (piorouPp > 0 ? ' · piorou ' + pt(piorouPp, 1) + ' p.p. desde ontem' : '') + '\n\n' +
    'BTC agora → liquida em: <b>US$ ' + pt(price, 0) + ' → US$ ' + pt(liqPrice, 0) + '</b>\n' +
    'Health factor: <b>' + pt(hf, 2) + '</b>\n' +
    'Dívida: <b>US$ ' + pt(debt, 0) + ' · R$ ' + pt(debt * fx, 0) + '</b>\n' +
    'LTV: <b>' + pt(ltv, 1) + '% · limite ' + pt(ltvMax, 0) + '%</b>\n\n' +
    '👉 Para voltar a HF 1,50: quite ≈ <b>US$ ' + pt(quitar, 0) + '</b> da dívida <b>ou</b> reforce ≈ <b>' + pt(reforcar, 4) + ' BTC</b> de garantia.';
  var opts = {
    assunto: '⚠️ Margem de liquidação Aave em ' + pt(queda, 1) + '%',
    kicker: 'EMPRÉSTIMO AAVE · MARGEM DE SEGURANÇA',
    corKicker: '#fb6476',
    titulo: 'Risco de liquidação',
    valor: pt(queda, 1) + '%',
    corValor: '#fb6476',
    sub: 'de queda até a garantia ser liquidada · aviso abaixo de ' + AAVE_ALERT_MARGIN + '%' + (piorouPp > 0 ? ' · piorou ' + pt(piorouPp, 1) + ' p.p. desde ontem' : ''),
    pill: 'Health factor ' + pt(hf, 2),
    pillBg: 'rgba(251,100,118,.15)', pillCor: '#fb6476',
    linhas: [
      ['BTC agora → liquida em', 'US$ ' + pt(price, 0) + ' → US$ ' + pt(liqPrice, 0)],
      ['Dívida', 'US$ ' + pt(debt, 0) + ' · R$ ' + pt(debt * fx, 0)],
      ['LTV', pt(ltv, 1) + '% · limite ' + pt(ltvMax, 0) + '%']
    ],
    acao: 'Para voltar a HF 1,50: quite ≈ <b>US$ ' + pt(quitar, 0) + '</b> da dívida ou reforce ≈ <b>' + pt(reforcar, 4) + ' BTC</b> de garantia. O aviso se repete se a margem piorar.',
    acaoCor: 'red',
    cta: 'Abrir o dashboard'
  };
  if (forcarTeste) { texto = '🧪 <b>TESTE</b> · ' + texto; opts.assunto = '[TESTE] ' + opts.assunto; opts.kicker = 'TESTE · ' + opts.kicker; }
  var enviados = enviarAviso_(canais, texto, opts, { job: 'aave', nome: 'Alerta de risco Aave', detalhe: 'Margem de liquidação em ' + pt(queda, 1) + '%', teste: !!forcarTeste });
  // Só marca "já avisei" se pelo menos um canal realmente enviou. Se Telegram
  // e e-mail falharem, o próximo ciclo tenta de novo em vez de sumir 7 dias.
  if (!enviados.length) {
    console.warn('Alerta Aave não enviado: nenhum canal disponível/funcionando.');
    return { ok: false, sent: false, message: 'Falha ao enviar o alerta Aave; vou tentar de novo no próximo ciclo.', queda: queda, health: hf };
  }
  if (!forcarTeste) { props.setProperty('AAVE_ALERT_LAST', hoje); props.setProperty('AAVE_ALERT_QUEDA', String(queda)); }
  return { ok: true, sent: true, canais: enviados, queda: queda, health: hf };
}

/** Garante o gatilho de hora em hora (uma verificação, migrando o diário antigo). */
function ensureAaveTrigger_() {
  try {
    var props = props_();
    if (props.getProperty('AAVE_TRIGGER_HOURLY') === '1') return;
    ScriptApp.getProjectTriggers().forEach(function (t) {
      if (t.getHandlerFunction() === 'sendAaveLoanAlert') {
        try { ScriptApp.deleteTrigger(t); } catch (e) {}
      }
    });
    ScriptApp.newTrigger('sendAaveLoanAlert').timeBased().everyHours(1).create();
    props.setProperty('AAVE_TRIGGER_HOURLY', '1');
  } catch (e) {
    console.warn('Gatilho do aviso Aave: ' + e.message);
  }
}

function installTriggers_() {
  // Handlers OBSOLETOS a remover sempre (não devem ter trigger).
  var obsolete = ['checkDcaIntensityHourly', 'rebalanceSpecialCashIfDue'];
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (obsolete.indexOf(trigger.getHandlerFunction()) !== -1) {
      try { ScriptApp.deleteTrigger(trigger); } catch (e) {}
    }
  });
  // 627: instala conforme a agenda efetiva (config do usuario ou
  // padrao). Job desligado nao ganha gatilho; cada criacao e
  // isolada para uma falha nao impedir as demais.
  var created = [];
  var failed = [];
  jobsEfetivos627_().forEach(function (job) {
    try {
      var antes = false;
      ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === job.fn) antes = true; });
      if (garantirGatilhoJob627_(job.id) && !antes) created.push(job.fn);
    } catch (e) { failed.push(job.fn + ': ' + e.message); }
  });
  if (failed.length) {
    console.warn('installTriggers_: falha ao criar ' + failed.join(' | '));
  }
  return { created: created, failed: failed };
}

function ensureSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  return sheet;
}

/**
 * Garante a coluna H "Origem" na aba Aportes sem tocar nas colunas A–G (que as
 * rotinas de histórico e as triggers usam). Preenche o cabeçalho e classifica as
 * linhas já existentes: retroativos viram 'Novo' e vendas ficam sem origem de
 * caixa (também 'Novo', pois a origem só se aplica a compras). Idempotente.
 */
function ensureOriginColumn_(ss) {
  var sheet = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
  if (!sheet) return;
  var originCol = 8;
  var header = String(sheet.getRange(1, originCol).getValue() || '').trim();
  if (!header) sheet.getRange(1, originCol).setValue('Origem');

  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  var range = sheet.getRange(2, originCol, lastRow - 1, 1);
  var values = range.getValues();
  var changed = false;
  for (var i = 0; i < values.length; i++) {
    var current = String(values[i][0] || '').trim();
    if (!current) { values[i][0] = CONTRIBUTION_ORIGIN.NEW; changed = true; }
  }
  if (changed) range.setValues(values);
}

// -----------------------------------------------------------------------------
// PADRÃO VISUAL DAS ABAS
// -----------------------------------------------------------------------------
//
// Uma única definição para todas as abas: mesma fonte, mesmo tamanho, mesmo
// cabeçalho, mesmo espaçamento e zebra. Tanto o setup quanto o cadastro de um
// aporte novo passam por aqui — assim a planilha não sai do padrão com o tempo.

var SHEET_STD = Object.freeze({
  font: 'Arial',
  bodySize: 9,
  headerSize: 9,
  headerBg: '#111827',
  headerColor: '#FFFFFF',
  bandA: '#FFFFFF',
  bandB: '#F8FAFC',
  border: '#E2E8F0',
  headerHeight: 32
});

/** Aplica o padrão visual a uma aba inteira. */
function applySheetStandard_(sheet, opts) {
  if (!sheet) return;
  opts = opts || {};
  var cols = Math.max(1, opts.columns || sheet.getLastColumn() || 1);
  var lastRow = Math.max(1, sheet.getLastRow());

  // Perf (182): somenteCorpo pula cabeçalho/larguras/congelamento já
  // aplicados (rebuilds frequentes de IRPF/Mensal a cada salvamento).
  if (!opts.somenteCorpo) {
    sheet.setFrozenRows(1);

    var head = sheet.getRange(1, 1, 1, cols);
    head.setBackground(SHEET_STD.headerBg)
      .setFontColor(SHEET_STD.headerColor)
      .setFontWeight('bold')
      .setFontFamily(SHEET_STD.font)
      .setFontSize(SHEET_STD.headerSize)
      .setVerticalAlignment('middle')
      .setHorizontalAlignment('left')
      .setWrap(false);
    sheet.setRowHeight(1, SHEET_STD.headerHeight);
  }

  if (lastRow > 1) {
    var body = sheet.getRange(2, 1, lastRow - 1, cols);
    body.setFontFamily(SHEET_STD.font)
      .setFontSize(SHEET_STD.bodySize)
      .setVerticalAlignment('middle')
      .setHorizontalAlignment('left')
      .setBorder(true, true, true, true, true, true, SHEET_STD.border, SpreadsheetApp.BorderStyle.SOLID);

    var zebra = [];
    for (var r = 2; r <= lastRow; r++) {
      var linha = [];
      for (var c = 1; c <= cols; c++) linha.push(r % 2 === 0 ? SHEET_STD.bandA : SHEET_STD.bandB);
      zebra.push(linha);
    }
    body.setBackgrounds(zebra);
  }

  (opts.formats || []).forEach(function (f) {
    if (f.col > cols || lastRow < 2) return;
    sheet.getRange(2, f.col, lastRow - 1, 1).setNumberFormat(f.fmt);
  });
  if (!opts.somenteCorpo) (opts.widths || []).forEach(function (w, i) { sheet.setColumnWidth(i + 1, w); });
}

/** Formata uma linha nova no padrão (fonte, borda, zebra e números). */
function formatStandardRow_(sheet, row, cols, formats) {
  if (!sheet || !row || row < 2) return;
  var rng = sheet.getRange(row, 1, 1, cols);
  try {
    rng.setFontFamily(SHEET_STD.font)
      .setFontSize(SHEET_STD.bodySize)
      .setVerticalAlignment('middle')
      .setHorizontalAlignment('left')
      .setBorder(true, true, true, true, true, true, SHEET_STD.border, SpreadsheetApp.BorderStyle.SOLID)
      .setBackground(row % 2 === 0 ? SHEET_STD.bandA : SHEET_STD.bandB);
  } catch (eFmtRow) { /* teste/mock sem API visual */ }
  (formats || []).forEach(function (f) {
    if (f.col <= cols) { try { sheet.getRange(row, f.col).setNumberFormat(f.fmt); } catch (eFmtNum) {} }
  });
}

/** Reescreve a linha de cabeçalho inteira, sem tocar nos dados. */
function writeSheetHeaders_(ss) {
  function put(name, headers) {
    var sh = ss.getSheetByName(name);
    if (!sh) return;
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  put(APP.SHEETS.CONTRIBUTIONS, APP.HEADERS.CONTRIBUTIONS);
  put(APP.SHEETS.DAILY, APP.HEADERS.DAILY);
  put(APP.SHEETS.MONTHLY, APP.HEADERS.MONTHLY);
  put(APP.SHEETS.CURRENCIES, APP.HEADERS.CURRENCIES);
  put(APP.SHEETS.RUNS, APP.HEADERS.RUNS);
  put(APP.SHEETS.AAVE_DEBT, APP.HEADERS.AAVE_DEBT);
  put(APP.SHEETS.AAVE_HISTORY, APP.HEADERS.AAVE_HISTORY);
  put(APP.SHEETS.IRPF, APP.HEADERS.CONTRIBUTIONS.slice(0, FX_COLUMN - 1).concat([FX_HEADER]));
}

/** Formatos do Histórico Aave (27 colunas). */
var AAVE_HISTORY_FORMATS = [
  { col: 2, fmt: 'dd/MM/yyyy' }, { col: 3, fmt: 'dd/MM/yyyy' },
  { col: 5, fmt: '0.0000000' }, { col: 6, fmt: '0.0000000' }, { col: 7, fmt: '0.0000000' },
  { col: 8, fmt: '$#,##0.00' }, { col: 9, fmt: '$#,##0.00' }, { col: 10, fmt: '$#,##0.00' },
  { col: 11, fmt: '$#,##0.00' }, { col: 12, fmt: '$#,##0.00' }, { col: 13, fmt: '$#,##0.00' },
  { col: 14, fmt: '$#,##0.00' }, { col: 15, fmt: '$#,##0.00' },
  { col: 16, fmt: '0.0000000' }, { col: 17, fmt: '$#,##0.00' },
  { col: 18, fmt: '0.0000000' }, { col: 19, fmt: '$#,##0.00' },
  { col: 20, fmt: '0.00' }, { col: 21, fmt: '0.00' },
  { col: 23, fmt: '$#,##0.00' }, { col: 24, fmt: '0.0000000' },
  { col: 25, fmt: '$#,##0.00' }, { col: 26, fmt: '0.0000000' }, { col: 27, fmt: '$#,##0.00' },
  { col: 28, fmt: '"R$" #,##0.00' }, { col: 29, fmt: '"R$" #,##0.00' },
  { col: 30, fmt: '"R$" #,##0.00' }, { col: 31, fmt: '"R$" #,##0.00' }, { col: 32, fmt: '"R$" #,##0.00' },
  { col: 33, fmt: '"R$" #,##0.00' }, { col: 34, fmt: '"R$" #,##0.00' }, { col: 35, fmt: '"R$" #,##0.00' },
  { col: 36, fmt: '"R$" #,##0.00' }, { col: 37, fmt: '"R$" #,##0.00' },
  { col: 38, fmt: '0.0000' }, { col: 39, fmt: '0.0000' }
];

/** Formata uma única linha de aporte (usada ao salvar/editar). */
function formatContributionRow_(sheet, row) {
  if (!sheet || !row || row < 2) return;
  var rng = sheet.getRange(row, 1, 1, CURRENCY_COLUMN);
  rng.setFontFamily(SHEET_STD.font)
    .setFontSize(SHEET_STD.bodySize)
    .setVerticalAlignment('middle')
    .setHorizontalAlignment('left')
    .setBorder(true, true, true, true, true, true, SHEET_STD.border, SpreadsheetApp.BorderStyle.SOLID)
    .setBackground(row % 2 === 0 ? SHEET_STD.bandA : SHEET_STD.bandB);
  // Perf (182): formatos numéricos em uma chamada só.
  sheet.getRange(row, 1, 1, FX_PROVISIONAL_COLUMN).setNumberFormats([[
    'dd/MM/yyyy', 'General', '$#,##0.00;-$#,##0.00', '$#,##0.00', '"R$" #,##0.00',
    '0.00000000', 'General', 'General', '"R$" #,##0.0000', 'dd/MM/yyyy HH:mm',
    'General', 'General', 'General'
  ]]);
}

function formatSheets_(ss) {
  writeSheetHeaders_(ss);
  var aportes = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
  applySheetStandard_(aportes, {
    columns: CURRENCY_COLUMN,
    formats: [
      { col: 1, fmt: 'dd/MM/yyyy' },
      { col: 3, fmt: '$#,##0.00;-$#,##0.00' },
      { col: 4, fmt: '$#,##0.00' },
      { col: 5, fmt: '"R$" #,##0.00' },
      { col: 6, fmt: '0.00000000' },
      { col: FX_COLUMN, fmt: '"R$" #,##0.0000' },
      { col: CREATED_COLUMN, fmt: 'dd/MM/yyyy HH:mm' }
    ],
    widths: [96, 62, 118, 112, 122, 122, 112, 96, 104, 120, 220, 64]
  });

  var daily = ss.getSheetByName(APP.SHEETS.DAILY);
  applySheetStandard_(daily, {
    columns: 7,
    formats: [
      { col: 1, fmt: 'dd/MM/yyyy' },
      { col: 2, fmt: '$#,##0.00' },
      { col: 3, fmt: '"R$" #,##0.00' },
      { col: 4, fmt: '0.00000000' },
      { col: 5, fmt: '$#,##0.00' },
      { col: 6, fmt: '$#,##0.00' },
      // Coluna 7 (Dólar R$) é gravada pelos rebuilds/snapshot: sem
      // formato ela aparecia em formato Geral, truncada (B71).
      { col: 7, fmt: '"R$" #,##0.0000' }
    ],
    widths: [96, 122, 128, 122, 112, 112, 104]
  });

  var monthly = ss.getSheetByName(APP.SHEETS.MONTHLY);
  applySheetStandard_(monthly, MONTHLY_FORMAT);

  var currencies = ss.getSheetByName(APP.SHEETS.CURRENCIES);
  applySheetStandard_(currencies, { columns: Math.max(3, currencies ? currencies.getLastColumn() : 3) });

  var runs = ss.getSheetByName(APP.SHEETS.RUNS);
  if (runs) {
    applySheetStandard_(runs, {
      columns: 7,
      formats: [
        { col: 1, fmt: 'dd/MM/yyyy HH:mm:ss' },
        { col: 7, fmt: '0' }
      ],
      widths: [140, 70, 180, 90, 380, 90, 90]
    });
  }

  // Aba pessoal de renda fixa (fora do app): mesma linguagem visual, colunas
  // preservadas. Datas em texto não são convertidas para não mexer nos dados.
  var rendaFixa = ss.getSheetByName('Renda Fixa');
  applySheetStandard_(rendaFixa, {
    columns: Math.max(6, rendaFixa ? rendaFixa.getLastColumn() : 6),
    formats: [
      { col: 3, fmt: '"R$" #,##0.00' },
      { col: 4, fmt: '"R$" #,##0.00' },
      { col: 5, fmt: '0.00000000' }
    ],
    widths: [96, 130, 130, 130, 110, 118]
  });

  var aaveDebt = ss.getSheetByName(APP.SHEETS.AAVE_DEBT);
  applySheetStandard_(aaveDebt, {
    columns: 4,
    formats: [
      { col: 1, fmt: 'dd/MM/yyyy HH:mm' },
      { col: 2, fmt: '0.00' },
      { col: 3, fmt: '$#,##0.00' }
    ],
    widths: [140, 90, 110, 110]
  });

  var aaveHistory = ss.getSheetByName(APP.SHEETS.AAVE_HISTORY);
  applySheetStandard_(aaveHistory, {
    columns: APP.HEADERS.AAVE_HISTORY.length,
    formats: AAVE_HISTORY_FORMATS,
    widths: [175, 96, 96, 100, 100, 90, 90, 110, 110, 110, 100, 100, 90, 100, 100, 100, 110, 100, 110, 80, 70, 85, 110, 100, 110, 110, 110, 110, 110, 110, 110, 110, 110, 110, 110, 110, 110, 90, 90]
  });

  var irpf = ss.getSheetByName('IRPF');
  applySheetStandard_(irpf, {
    columns: FX_COLUMN,
    formats: [
      { col: 1, fmt: 'dd/MM/yyyy' },
      { col: 3, fmt: '$#,##0.00;-$#,##0.00' },
      { col: 4, fmt: '$#,##0.00' },
      { col: 5, fmt: '"R$" #,##0.00' },
      { col: 6, fmt: '0.00000000' },
      { col: FX_COLUMN, fmt: '"R$" #,##0.0000' }
    ],
    widths: [96, 62, 118, 112, 122, 122, 112, 96, 104]
  });
}

// -----------------------------------------------------------------------------
// CONFIGURAÇÕES SEGURAS// -----------------------------------------------------------------------------
// CONFIGURAÇÕES SEGURAS
// -----------------------------------------------------------------------------

// -----------------------------------------------------------------------------
// PREFERÊNCIAS DE NOTIFICAÇÃO
// -----------------------------------------------------------------------------
//
// Cada tipo de aviso pode ser ligado/desligado, e cada canal (Telegram/email)
// também. Padrão: Telegram e email ligados; DCA e mensal ligados; resumo semanal
// e confirmação de aporte desligados (para não encher a caixa de entrada).

var NOTIF_DEFAULTS = { telegram: true, email: true, dca: true, weekly: false, monthly: true, aportes: false, aave: false, automacao: true };

// Aviso do empréstimo: dispara quando a queda até a liquidação fica abaixo
// desta margem (em %). 40% = avisa quando o BTC está a 40% de distância do
// preço que liquida a garantia.
var AAVE_ALERT_MARGIN = 40;

function notifBool_(prop, padrao) {
  var raw = props_().getProperty(prop);
  if (raw === null || raw === undefined || raw === '') return padrao;
  return String(raw) === 'on';
}
// Canais por tipo de aviso: { dca:{tg,email}, weekly:{...}, monthly:{...}, aportes:{...}, aave:{...} }
// Fica numa única propriedade JSON (NOTIFY_CHANNELS). Sem ela, vale o padrão histórico.
var AVISO_PADRAO = {
  dca:     { tg: true,  email: false },
  weekly:  { tg: true,  email: false },
  monthly: { tg: false, email: true  },
  aportes: { tg: true,  email: false },
  aave:    { tg: true,  email: false },
  automacao:{ tg: true,  email: false }
};

function lerCanaisAviso_() {
  var raw = props_().getProperty('NOTIFY_CHANNELS');
  var map = {};
  if (raw) { try { map = JSON.parse(raw) || {}; } catch (e) { map = {}; } }
  return map;
}

function canaisAvisoBrutos_(tipo) {
  var map = lerCanaisAviso_();
  var d = AVISO_PADRAO[tipo] || { tg: true, email: false };
  var item = map[tipo] || {};
  return {
    tg: item.tg === undefined ? d.tg : !!item.tg,
    email: item.email === undefined ? d.email : !!item.email
  };
}

function avisoCanais_(tipo) {
  // B74: o interruptor do TIPO manda. Tipo desligado nao envia por canal
  // nenhum, mesmo que o mapa de canais (legado/restaurado) diga "ligado".
  if (!tipoLigado_(tipo)) return { tg: false, email: false, algum: false };
  var c = canaisAvisoBrutos_(tipo);
  // Chaves mestras de canal pausam o envio, sem apagar a escolha por tipo.
  var props = props_();
  var tg = c.tg, email = c.email;
  if (!notifBool_(APP.PROPERTIES.NOTIFY_TELEGRAM, NOTIF_DEFAULTS.telegram)) tg = false;
  if (!notifBool_(APP.PROPERTIES.NOTIFY_EMAIL, NOTIF_DEFAULTS.email)) email = false;
  return { tg: tg, email: email, algum: tg || email };
}

function tipoLigado_(tipo) {
  var P = APP.PROPERTIES;
  var mapa = { dca: P.NOTIFY_DCA, weekly: P.NOTIFY_WEEKLY, monthly: P.NOTIFY_MONTHLY, aportes: P.NOTIFY_APORTES, aave: P.NOTIFY_AAVE, automacao: P.NOTIFY_AUTOMACAO };
  var t = String(tipo || '').toLowerCase();
  var prop = mapa[t];
  // 204: sem prop salva vale o padrão do tipo (weekly/aportes/aave
  // nascem desligados) — o default true ligava o que o painel dizia off.
  return prop ? notifBool_(prop, NOTIF_DEFAULTS[t] !== undefined ? NOTIF_DEFAULTS[t] : true) : true;
}

function notifLigada_(tipo) {
  var P = APP.PROPERTIES, d = NOTIF_DEFAULTS;
  if (tipo === 'dca' && !notifBool_(P.NOTIFY_DCA, d.dca)) return false;
  if (tipo === 'weekly' && !notifBool_(P.NOTIFY_WEEKLY, d.weekly)) return false;
  if (tipo === 'monthly' && !notifBool_(P.NOTIFY_MONTHLY, d.monthly)) return false;
  if (tipo === 'aportes' && !notifBool_(P.NOTIFY_APORTES, d.aportes)) return false;
  if (tipo === 'aave' && !notifBool_(P.NOTIFY_AAVE, d.aave)) return false;
  if (tipo === 'automacao' && !notifBool_(P.NOTIFY_AUTOMACAO, d.automacao)) return false;
  if (tipo === 'monthly') return true;
  return notifBool_(P.NOTIFY_TELEGRAM, d.telegram);
}

/** Job cujo único objetivo é notificar fica desligado quando não há canal efetivo. */
function jobNotificacaoDesligado_(jobId) {
  var tipo = { dca: 'dca', weekly: 'weekly', monthly: 'monthly', aave: 'aave', monitor: 'automacao' }[jobId];
  if (!tipo) return false;
  if (!avisoCanais_(tipo).algum) return true;
  if (tipo === 'monthly') return !notifBool_(APP.PROPERTIES.NOTIFY_MONTHLY, NOTIF_DEFAULTS.monthly);
  if (tipo === 'automacao') return !notifBool_(APP.PROPERTIES.NOTIFY_AUTOMACAO, NOTIF_DEFAULTS.automacao);
  return false;
}

/** Estado completo das notificações (usado pelo painel). */
/** Registra a ultima ENTREGA REAL de um tipo (painel). Teste nunca grava aqui. */
function registrarEntregaReal_(tipo, ok, message) {
  var t = String(tipo || '').toLowerCase();
  if (!t) return;
  try {
    var props = props_();
    props.setProperty('NOTIFY_LAST_' + t.toUpperCase(), JSON.stringify({
      at: new Date().toISOString(),
      ok: !!ok,
      message: String(message || '').slice(0, 240)
    }));
  } catch (e) { /* status não pode derrubar o teste */ }
}

/** Status do ultimo TESTE de um tipo (registro separado da entrega real). */
function registrarStatusTesteNotif_(tipo, st) {
  var t = String(tipo || '').toLowerCase();
  if (!t) return;
  try {
    props_().setProperty('NOTIFY_TEST_LAST_' + t.toUpperCase(), JSON.stringify({
      at: new Date().toISOString(),
      ok: !!(st && st.ok),
      sent: !!(st && st.sent),
      attempted: !!(st && st.attempted),
      message: String((st && st.message) || '').slice(0, 240)
    }));
  } catch (e) { /* status nao pode derrubar o teste */ }
}

function ultimoTesteNotif_(tipo) {
  try {
    var raw = props_().getProperty('NOTIFY_TEST_LAST_' + String(tipo || '').toUpperCase());
    if (!raw) return null;
    var o = JSON.parse(raw);
    return { at: o.at || '', ok: !!o.ok, sent: !!o.sent, attempted: !!o.attempted, message: o.message || '' };
  } catch (e) { return null; }
}

function ultimaEntregaNotif_(tipo) {
  try {
    var raw = props_().getProperty('NOTIFY_LAST_' + String(tipo || '').toUpperCase());
    if (!raw) return null;
    var o = JSON.parse(raw);
    return { at: o.at || '', ok: !!o.ok, message: o.message || '' };
  } catch (e) { return null; }
}

function getNotificationSettings() {
  exigirDonoWeb_();
  var P = APP.PROPERTIES, d = NOTIF_DEFAULTS;
  var props = props_();
  var chatId = props.getProperty(P.TELEGRAM_CHAT_ID) || '';
  var token = props.getProperty(P.TELEGRAM_TOKEN) || '';
  return {
    telegram: {
      enabled: notifBool_(P.NOTIFY_TELEGRAM, d.telegram),
      configured: Boolean(token && chatId),
      chatMasked: chatId ? maskValue_(chatId) : '',
      hasToken: Boolean(token)
    },
    email: { enabled: notifBool_(P.NOTIFY_EMAIL, d.email) },
    // 221: estado persistido do toggle "Alertas de nova versão"
    // (Notificações → Alertas no dashboard).
    upgradeAlerts: upgradeAlertasAtivos_(),
    channels: {
      dca: canaisAvisoBrutos_('dca'),
      weekly: canaisAvisoBrutos_('weekly'),
      monthly: canaisAvisoBrutos_('monthly'),
      aportes: canaisAvisoBrutos_('aportes'),
      aave: canaisAvisoBrutos_('aave'),
      automacao: canaisAvisoBrutos_('automacao')
    },
    updatedAt: props.getProperty('NOTIFY_UPDATED_AT') || '',
    last: {
      dca: ultimaEntregaNotif_('dca'),
      weekly: ultimaEntregaNotif_('weekly'),
      monthly: ultimaEntregaNotif_('monthly'),
      aportes: ultimaEntregaNotif_('aportes'),
      aave: ultimaEntregaNotif_('aave'),
      automacao: ultimaEntregaNotif_('automacao')
    },
    testLast: {
      dca: ultimoTesteNotif_('dca'),
      weekly: ultimoTesteNotif_('weekly'),
      monthly: ultimoTesteNotif_('monthly'),
      aportes: ultimoTesteNotif_('aportes'),
      aave: ultimoTesteNotif_('aave'),
      automacao: ultimoTesteNotif_('automacao')
    },
    effective: {
      dca: avisoCanais_('dca'),
      weekly: avisoCanais_('weekly'),
      monthly: avisoCanais_('monthly'),
      aportes: avisoCanais_('aportes'),
      aave: avisoCanais_('aave'),
      automacao: avisoCanais_('automacao')
    },
    types: {
      dca: notifBool_(P.NOTIFY_DCA, d.dca),
      weekly: notifBool_(P.NOTIFY_WEEKLY, d.weekly),
      monthly: notifBool_(P.NOTIFY_MONTHLY, d.monthly),
      aportes: notifBool_(P.NOTIFY_APORTES, d.aportes),
      aave: notifBool_(P.NOTIFY_AAVE, d.aave),
      automacao: notifBool_(P.NOTIFY_AUTOMACAO, d.automacao)
    }
  };
}

/** Salva as preferências vindas do painel. */
function saveNotificationSettings(payload) {
  exigirDonoWeb_();
  payload = payload || {};
  var P = APP.PROPERTIES;
  var props = props_();
  if (payload.updatedAt !== undefined && String(payload.updatedAt || '') !== String(props.getProperty('NOTIFY_UPDATED_AT') || '')) {
    throw new Error('As configurações mudaram em outra aba. Reabra o painel e tente de novo.');
  }
  var liga = function (prop, valor) { props.setProperty(prop, valor ? 'on' : 'off'); };

  if (payload.telegramEnabled !== undefined) liga(P.NOTIFY_TELEGRAM, !!payload.telegramEnabled);
  if (payload.emailEnabled !== undefined) liga(P.NOTIFY_EMAIL, !!payload.emailEnabled);
  if (payload.dca !== undefined) liga(P.NOTIFY_DCA, !!payload.dca);
  if (payload.weekly !== undefined) liga(P.NOTIFY_WEEKLY, !!payload.weekly);
  if (payload.monthly !== undefined) liga(P.NOTIFY_MONTHLY, !!payload.monthly);
  if (payload.aportes !== undefined) liga(P.NOTIFY_APORTES, !!payload.aportes);
  if (payload.aave !== undefined) liga(P.NOTIFY_AAVE, !!payload.aave);
  if (payload.automacao !== undefined) liga(P.NOTIFY_AUTOMACAO, !!payload.automacao);

  // Canais por aviso (Telegram / e-mail / ambos). Guarda a escolha crua —
  // as chaves mestras de canal são aplicadas na hora do envio.
  var atual = lerCanaisAviso_();
  var alvo = {};
  Object.keys(AVISO_PADRAO).forEach(function (k) {
    var base = atual[k] || AVISO_PADRAO[k];
    var c = payload.channels && payload.channels[k];
    alvo[k] = { tg: c ? !!c.tg : !!base.tg, email: c ? !!c.email : !!base.email };
  });
  props.setProperty('NOTIFY_CHANNELS', JSON.stringify(alvo));
  props.setProperty('NOTIFY_UPDATED_AT', String(Date.now()));

  if (payload.telegramToken) {
    var token = String(payload.telegramToken).trim();
    if (!/^\d+:[A-Za-z0-9_-]{20,}$/.test(token)) throw new Error('Token do Telegram inválido.');
    props.setProperty(P.TELEGRAM_TOKEN, token);
  }
  if (payload.telegramChatId) {
    var chatId = String(payload.telegramChatId).trim();
    if (!/^-?\d+$/.test(chatId)) throw new Error('Chat ID do Telegram inválido.');
    props.setProperty(P.TELEGRAM_CHAT_ID, chatId);
  }
  return { success: true, message: 'Notificações atualizadas.', settings: getNotificationSettings() };
}

function getGoalsBtc_() {
  var raw = props_().getProperty('GOALS_BTC_JSON');
  if (!raw) return {};
  try { var obj = JSON.parse(raw); return (obj && typeof obj === 'object' && !Array.isArray(obj)) ? obj : {}; } catch (e) { return {}; }
}

function getIntegrationStatus() {
  exigirDonoWeb_();
  var props = props_();
  var chatId = props.getProperty(APP.PROPERTIES.TELEGRAM_CHAT_ID) || '';
  return {
    telegramConfigured: Boolean(props.getProperty(APP.PROPERTIES.TELEGRAM_TOKEN) && chatId),
    telegramChatMasked: chatId ? maskValue_(chatId) : '',
    goalBtc: getGoalBtc_(),
    goalsBtc: getGoalsBtc_(),
    version: APP.VERSION
  };
}

/** Meta de acúmulo em BTC configurável. 0 = automática (próximo inteiro acima da posição). */
function getGoalBtc_() {
  var raw = props_().getProperty(APP.PROPERTIES.GOAL_BTC);
  var value = cleanNumber_(raw);
  return value > 0 ? value : 0;
}

// ---------------------------------------------------------------------------
// EMPRÉSTIMO COLATERALIZADO (AAVE) — acompanhamento
// ---------------------------------------------------------------------------
// Guardado em Script Properties como JSON. É INFORMATIVO: não mexe em posição,
// preço médio, caixa nem patrimônio. Só a liquidação cria aportes (opcional).
//
// Modelo (schema 3): a garantia é uma lista de aportes de BTC (data, BTC,
// valor em US$, cotação e investidor). Tudo é colateral/supply.
// O "Total emprestado" é um campo manual em US$; o BTC comprado com o
// empréstimo é derivado desse total pelo custo médio dos aportes.
// A dívida de hoje é juros compostos sobre o total emprestado, desde a data
// do empréstimo (ou do aporte mais antigo). A taxa pode ser buscada na Aave v3
// (USDT, Ethereum); se a consulta falhar, o usuário digita a taxa.
var AAVE_LIMITS = Object.freeze({ MAX_BTC: 20999999, MAX_USD: 1e12, MAX_RATE: 100, MAX_LOTS: 50 });

var AAVE_MARKET = Object.freeze({
  POOL: '0x87870Bca3F3fD6335C3F4ce8392D69350B4fA4E2',
  USDT: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
  WBTC: '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599',
  ORACLE: '0x54586bE62E3c3580375aE3723C145253060Ca0C2',
  RPCS: [
    'https://ethereum-rpc.publicnode.com',
    'https://eth.llamarpc.com',
    'https://cloudflare-eth.com',
    'https://rpc.ankr.com/eth'
  ],
  CACHE_KEY: 'AAVE_USDT_BORROW_APY_V2',
  CACHE_SECONDS: 900
});

// Sem seed pessoal no código: o empréstimo vive só na Script Property e no
// dashboard. Restaurar um backup sem AAVE_LOAN não recria empréstimo nenhum.
var AAVE_SEED_REV = '2026-12-05b';
var AAVE_LOAN_SEED = null;

/**
 * Câmbio de custo de um lote Aave — UM método só, usado no cadastro, no
 * carimbo de leitura, no card e no histórico:
 *  - câmbio gravado no lote vence (custo do ciclo não muda com edição
 *    posterior do ledger);
 *  - saldo existente (supply): PM BRL/USD do investidor na data do lote
 *    EXCLUINDO o próprio par de supply (incluir o par ao preço congelado
 *    deslocava o PM e o card divergia do histórico);
 *  - saldo novo: PTAX exata da data do lote, nunca o câmbio de hoje nem
 *    câmbio de data futura.
 * Retorna 0 quando o câmbio histórico está pendente.
 */
function fxCustoLoteAave_(lot, contribs) {
  var gravado = cleanNumber_(lot && lot.fx);
  if (gravado > 0) return Math.round(gravado * 10000) / 10000;
  if (!lot) return 0;
  if (lot.source === 'supply') {
    var pairId = String(lot.supplyPairId || '');
    var inv = String(lot.investor || 'Principal');
    var pos = calculatePosition_((contribs || []).filter(function (c) {
      if (pairId && c.originRaw && c.originRaw.indexOf('#' + pairId) >= 0) return false;
      return String(c.investor || 'Principal') === inv && String(c.date) <= String(lot.date || '');
    }), 0);
    if (pos.averagePrice > 0 && pos.averagePriceBrl > 0) return Math.round((pos.averagePriceBrl / pos.averagePrice) * 10000) / 10000;
    return 0;
  }
  return fxSalvamento_(0, cotacaoDolarDoDiaExata_(String(lot.date || '').slice(0, 10)));
}

/** Empréstimo salvo, já normalizado (schema 2, totais calculados), ou null. */
function carimbarFxLotesAave_(loan) {
  try {
    var contribs = null;
    var mudou = false;
    (loan && loan.lots || []).forEach(function (l) {
      if (cleanNumber_(l.fx) > 0) return;
      if (l.source === 'supply' && !contribs) {
        try { contribs = readContributions_(getSpreadsheet_()); } catch (eFxL) { contribs = []; }
      }
      var fx = fxCustoLoteAave_(l, contribs || []);
      if (fx > 0) { l.fx = fx; mudou = true; }
    });
    if (mudou) loan.__fxCarimbado = true;
  } catch (eCarimbo) {}
  return loan;
}

function getAaveLoan_(skipLock) {
  if (skipLock) return getAaveLoanUnlocked_();
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return getAaveLoanUnlocked_(); } finally { lock.releaseLock(); }
}
function getAaveLoanUnlocked_() {
  var props = props_();
  if (AAVE_LOAN_SEED && props.getProperty(APP.PROPERTIES.AAVE_LOAN_SEED_REV) !== AAVE_SEED_REV) {
    try {
      var seed = JSON.parse(JSON.stringify(AAVE_LOAN_SEED));
      var seedNormalizado = normalizeAaveLoan_(seed);
      if (seedNormalizado) {
        props.setProperty(APP.PROPERTIES.AAVE_LOAN, JSON.stringify(aaveLoanBase_(seedNormalizado)));
        props.setProperty(APP.PROPERTIES.AAVE_LOAN_SEED_REV, AAVE_SEED_REV);
        return seedNormalizado;
      }
    } catch (e) { /* segue para a leitura normal */ }
  }
  var raw = props.getProperty(APP.PROPERTIES.AAVE_LOAN);
  if (!raw) return null;
  try {
    var loan = JSON.parse(raw);
    var normalized = normalizeAaveLoan_(loan);
    if (!normalized) return null;
    // Converte uma única vez o formato antigo (lotes + agregados) no schema 2.
    var temSourceAntigo = !!(loan && loan.lots && loan.lots.some(function (l) { return l && l.source !== undefined; }));
    if (!loan || !loan.uid || loan.schema !== 4 || loan.debtCalibratedUsd === undefined || temSourceAntigo) {
      try {
        inferirSourceLotesLegados_(normalized);
        props.setProperty(APP.PROPERTIES.AAVE_LOAN, JSON.stringify(aaveLoanBase_(normalized)));
      } catch (eMig) {}
    }
    var carimbado = carimbarFxLotesAave_(normalized);
    // Persiste o carimbo: sem gravar, card e histórico recalculavam o
    // câmbio do lote por caminhos diferentes a cada carga.
    if (carimbado && carimbado.__fxCarimbado) {
      try { props.setProperty(APP.PROPERTIES.AAVE_LOAN, JSON.stringify(aaveLoanBase_(carimbado))); } catch (eCarimboSave) {}
      delete carimbado.__fxCarimbado;
    }
    return carimbado;
  } catch (e2) {
    return null;
  }
}

/** Converte o formato antigo (lotes + agregados) para o schema 2. */
function migrateAaveLoan_(old) {
  old = old || {};
  var investor = String(old.investor || 'Principal').slice(0, 50).trim() || 'Principal';
  var lots = [];
  var borrowedDosLotes = 0;
  (old.lots || []).forEach(function (item) {
    var btc = cleanNumber_(item && item.btc);
    var price = cleanNumber_(item && item.price);
    if (!(btc > 0) || !(price > 0)) return;
    var usd = cleanNumber_(item && item.usd);
    if (!(usd > 0)) usd = btc * price;
    var date = String((item && item.date) || '').slice(0, 10);
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) date = '';
    var inv = String((item && item.investor) || investor).slice(0, 50).trim() || investor;
    var srcAntiga = String((item && item.source) || '').toLowerCase();
    var sourceMig = (srcAntiga === 'supply' || srcAntiga === 'own' || srcAntiga === 'proprio' || srcAntiga === 'existing' || srcAntiga === 'saldo') ? 'supply' : 'novo';
    lots.push({ date: date, btc: btc, usd: usd, price: price, investor: inv, source: sourceMig });
    if (item && item.source === 'loan') borrowedDosLotes += usd;
  });
  // Empréstimo antigo sem lotes: reconstrói a garantia pelo total e pelo PM.
  if (!lots.length && cleanNumber_(old.collateralBtc) > 0 && cleanNumber_(old.pricePaidUsd) > 0) {
    var btcAntigo = cleanNumber_(old.collateralBtc);
    var precoAntigo = cleanNumber_(old.pricePaidUsd);
    lots.push({ date: '', btc: btcAntigo, usd: btcAntigo * precoAntigo, price: precoAntigo, investor: investor });
  }
  var borrowed = cleanNumber_(old.borrowedUsd);
  if (!(borrowed > 0)) borrowed = borrowedDosLotes;
  if (!(borrowed > 0) && cleanNumber_(old.debtUsd) > 0) borrowed = cleanNumber_(old.debtUsd);
  return {
    schema: 3,
    lots: lots,
    borrowedUsd: borrowed,
    rate: cleanNumber_(old.rate),
    rateSource: old.rateSource || 'manual',
    rateUpdatedAt: old.rateUpdatedAt || '',
    ltvMax: cleanNumber_(old.ltvMax) || 81,
    liqThreshold: cleanNumber_(old.liqThreshold) || 85,
    investor: investor,
    openedAt: String(old.openedAt || '').slice(0, 10),
    updatedAt: old.updatedAt || new Date().toISOString()
  };
}

/** Lote legado sem origem: se existe o par de supply nas movimentações
 *  (mesmo investidor/quantidade/data), a origem é saldo existente — não
 *  'novo' por padrão, que duplicava o custo na liquidação. */
function inferirSourceLotesLegados_(loan) {
  if (!loan || !(loan.lots || []).length) return;
  var ss = getSpreadsheet_();
  var saidas = readContributions_(ss).filter(function (c) { return c.isSupplyOut; });
  if (!saidas.length) return;
  var usadas = {};
  (loan.lots || []).forEach(function (l) {
    if (l.source === 'supply' && l.supplyPairId) return;
    var inv = String(l.investor || loan.investor || 'Principal');
    for (var i = 0; i < saidas.length; i++) {
      var c = saidas[i];
      if (usadas[c.row]) continue;
      if (String(c.investor || 'Principal') !== inv) continue;
      if (Math.abs(Math.abs(cleanNumber_(c.quantity)) - cleanNumber_(l.btc)) > 1e-8) continue;
      var lotDate = String(l.date || '').slice(0, 10);
      if (lotDate && String(c.date || '') !== lotDate) continue;
      var mPar = String(c.originRaw || '').match(/#([A-Za-z0-9_-]+)/);
      l.source = 'supply';
      if (mPar) l.supplyPairId = mPar[1];
      usadas[c.row] = true;
      break;
    }
  });
}

/** Data de início do empréstimo: openedAt ou o aporte mais antigo com data. */
function aaveLoanStart_(openedAt, lots) {
  var d = String(openedAt || '').slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  var menor = '';
  (lots || []).forEach(function (l) {
    var x = String((l && l.date) || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(x)) return;
    if (!menor || x < menor) menor = x;
  });
  return menor;
}

/** Normaliza os aportes e calcula os totais do empréstimo. */
function normalizeAaveLoan_(raw) {
  if (!raw) return null;
  var base = (raw.schema === 4 || raw.schema === 3) ? raw : migrateAaveLoan_(raw);
  var investorPadrao = String(base.investor || 'Principal').slice(0, 50).trim() || 'Principal';
  var lots = [];
  (base.lots || []).slice(0, AAVE_LIMITS.MAX_LOTS).forEach(function (item) {
    var btc = cleanNumber_(item && item.btc);
    var usd = cleanNumber_(item && item.usd);
    var price = cleanNumber_(item && item.price);
    if (!(usd > 0) && btc > 0 && price > 0) usd = btc * price;
    if (!(price > 0) && btc > 0 && usd > 0) price = usd / btc;
    if (btc > 0 && usd > 0) { var trioNorm209 = trioAave209_(btc, usd, price); usd = trioNorm209.usd; price = trioNorm209.price; }
    if (!(btc > 0) || !(usd > 0)) return;
    var date = String((item && item.date) || '').slice(0, 10);
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) date = '';
    var investor = String((item && item.investor) || investorPadrao).slice(0, 50).trim() || investorPadrao;
    var source = item && item.source === 'supply' ? 'supply' : 'novo';
    var id = String((item && item.id) || '').slice(0, 60);
    if (!id) id = 'lot-' + (lots.length + 1) + '-' + String(date || '') + '-' + btc.toFixed(8);
    var supplyPairId = source === 'supply' ? pairIdSupply_({ id: id, supplyPairId: item && item.supplyPairId }) : '';
    var createdAt = String((item && item.createdAt) || '');
    if (!createdAt) {
      var base = date ? Date.parse(date + 'T12:00:00') : Date.now();
      createdAt = new Date(base + lots.length * 1000).toISOString();
    }
    lots.push({ id: id, date: date, btc: btc, usd: usd, price: price, investor: investor, source: source, supplyPairId: supplyPairId, createdAt: createdAt, fx: cleanNumber_(item && item.fx) > 0 ? cleanNumber_(item.fx) : 0 });
  });
  if (!lots.length) return null;

  var totalBtc = 0, costUsd = 0;
  lots.forEach(function (l) { totalBtc += l.btc; costUsd += l.usd; });
  var pricePaidUsd = totalBtc > 0 ? costUsd / totalBtc : 0;
  var borrowedUsd = cleanNumber_(base.borrowedUsd);
  if (borrowedUsd < 0) borrowedUsd = 0;
  if (borrowedUsd > AAVE_LIMITS.MAX_USD) borrowedUsd = AAVE_LIMITS.MAX_USD;
  var btcBought = pricePaidUsd > 0 ? borrowedUsd / pricePaidUsd : 0;
  if (btcBought > totalBtc) btcBought = totalBtc;
  var supplyBtc = Math.max(0, totalBtc - btcBought);

  var rate = cleanNumber_(base.rate);
  if (rate < 0) rate = 0;
  if (rate > AAVE_LIMITS.MAX_RATE) rate = AAVE_LIMITS.MAX_RATE;
  var start = aaveLoanStart_(base.openedAt, lots);
  var debtAuto = Math.round(computeAaveDebt_(borrowedUsd, rate, start) * 100) / 100;
  var debtCalibratedUsd = cleanNumber_(base.debtCalibratedUsd);
  var debtCalibratedAt = String(base.debtCalibratedAt || '').slice(0, 30);
  var lastAccrualAt = String(base.lastAccrualAt || '').slice(0, 30);
  var debtUsd = cleanNumber_(base.debtUsd);
  var debtSource = String(base.debtSource || '');
  var temDebtCalibrado = (base.schema === 4 || base.schema === 3) && base.debtUsd !== undefined && base.debtUsd !== null && base.debtUsd !== '';
  if (temDebtCalibrado) {
    if (debtUsd < 0) debtUsd = 0;
    if (!(debtCalibratedUsd > 0)) debtCalibratedUsd = debtUsd;
    if (!debtCalibratedAt) debtCalibratedAt = new Date().toISOString();
    if (!lastAccrualAt) lastAccrualAt = debtCalibratedAt;
    if (!debtSource) debtSource = 'calibrated';
  } else {
    debtUsd = debtAuto;
    debtCalibratedUsd = debtAuto;
    debtCalibratedAt = start ? (start + 'T12:00:00.000Z') : new Date().toISOString();
    lastAccrualAt = new Date().toISOString();
    debtSource = 'legacy';
  }

  return {
    schema: 4,
    uid: String(base.uid || '').slice(0, 80) || Utilities.getUuid(),
    lots: lots,
    rate: rate,
    rateSource: base.rateSource || 'manual',
    rateUpdatedAt: base.rateUpdatedAt || '',
    borrowedUsd: borrowedUsd,
    btcBought: btcBought,
    supplyBtc: supplyBtc,
    collateralBtc: totalBtc,
    costUsd: costUsd,
    pricePaidUsd: pricePaidUsd,
    debtUsd: debtUsd,
    debtAuto: debtAuto,
    debtCalibratedUsd: debtCalibratedUsd,
    debtCalibratedAt: debtCalibratedAt,
    lastAccrualAt: lastAccrualAt,
    debtSource: debtSource,
    interestUsd: Math.max(0, debtUsd - borrowedUsd),
    ltvMax: cleanNumber_(base.ltvMax) || 81,
    liqThreshold: cleanNumber_(base.liqThreshold) || 85,
    openedAt: start,
    investor: investorPadrao,
    partials: (base.partials || []).slice(0, 500).map(function (p) {
      return {
        id: String(p && p.id || ''), date: String(p && p.date || '').slice(0, 10),
        amountUsd: cleanNumber_(p && p.amountUsd), principalUsd: cleanNumber_(p && p.principalUsd), principalExtUsd: cleanNumber_(p && p.principalExtUsd) > 0 ? cleanNumber_(p.principalExtUsd) : cleanNumber_(p && p.principalUsd), interestUsd: cleanNumber_(p && p.interestUsd),
        btcSold: cleanNumber_(p && p.btcSold), price: cleanNumber_(p && p.price), fx: cleanNumber_(p && p.fx),
        custoSold: cleanNumber_(p && p.custoSold), custoSoldBrl: cleanNumber_(p && p.custoSoldBrl), btcProprio: cleanNumber_(p && p.btcProprio), btcNovo: cleanNumber_(p && p.btcNovo),
        custoProprio: cleanNumber_(p && p.custoProprio), custoNovo: cleanNumber_(p && p.custoNovo),
        register: !!(p && p.register), irpf: !!(p && p.irpf), retro: !!(p && p.retro), debtAtDate: cleanNumber_(p && p.debtAtDate), priceDate: String(p && p.priceDate || ''), createdAt: p && p.createdAt || '',
        rows: (p && Array.isArray(p.rows) ? p.rows.map(function (r) { return Number(r); }).filter(function (r) { return r >= 2; }).slice(0, 50) : [])
      };
    }).filter(function (p) { return p.id && p.amountUsd > 0; }),
    updatedAt: base.updatedAt || new Date().toISOString()
  };
}

/** Objeto enxuto que fica salvo (sem totais derivados, que são recalculados). */
function aaveLoanBase_(loan) {
  return {
    schema: 4,
    uid: loan.uid || '',
    lots: (loan.lots || []).map(function (l) {
      return { id: l.id, date: l.date, btc: l.btc, usd: l.usd, price: l.price, investor: l.investor, source: l.source || 'novo', supplyPairId: l.supplyPairId || '', createdAt: l.createdAt || '', fx: cleanNumber_(l.fx) > 0 ? cleanNumber_(l.fx) : 0 };
    }),
    borrowedUsd: loan.borrowedUsd,
    debtUsd: loan.debtUsd,
    debtCalibratedUsd: loan.debtCalibratedUsd,
    debtCalibratedAt: loan.debtCalibratedAt,
    lastAccrualAt: loan.lastAccrualAt,
    debtSource: loan.debtSource,
    rate: loan.rate,
    rateSource: loan.rateSource,
    rateUpdatedAt: loan.rateUpdatedAt,
    ltvMax: loan.ltvMax,
    liqThreshold: loan.liqThreshold,
    investor: loan.investor,
    openedAt: loan.openedAt,
    partials: (loan.partials || []).map(function (p) {
      return { id: p.id, date: p.date, amountUsd: p.amountUsd, principalUsd: p.principalUsd, principalExtUsd: p.principalExtUsd, interestUsd: p.interestUsd, btcSold: p.btcSold, price: p.price, fx: p.fx, custoSold: p.custoSold, custoSoldBrl: p.custoSoldBrl, btcProprio: p.btcProprio, btcNovo: p.btcNovo, custoProprio: p.custoProprio, custoNovo: p.custoNovo, register: !!p.register, irpf: !!p.irpf, retro: !!p.retro, debtAtDate: cleanNumber_(p.debtAtDate), priceDate: String(p.priceDate || ''), createdAt: p.createdAt || '', rows: (Array.isArray(p.rows) ? p.rows.slice(0, 50) : []) };
    }),
    updatedAt: loan.updatedAt
  };
}

/** Dias inteiros entre a data do aporte e hoje (0 se a data for futura/vazia). */
function aaveDaysSince_(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return 0;
  var p = iso.split('-');
  var entao = Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  var agora = new Date();
  var hoje = Date.UTC(agora.getFullYear(), agora.getMonth(), agora.getDate());
  return Math.max(0, Math.floor((hoje - entao) / 86400000));
}

/** Dívida de hoje: juros compostos sobre o total emprestado, desde o início. */
function computeAaveDebt_(borrowedUsd, rate, startIso) {
  var b = cleanNumber_(borrowedUsd);
  if (!(b > 0)) return 0;
  var taxa = Math.max(0, cleanNumber_(rate)) / 100;
  var dias = aaveDaysSince_(startIso);
  return b * Math.pow(1 + taxa, dias / 365);
}

/** Converte datetime-local/date em ISO; vazio/inválido vira ''. */
function aaveCheckedIso_(value) {
  var raw = String(value || '').trim();
  if (!raw) return '';
  var d = new Date(raw);
  return isNaN(d.getTime()) ? '' : d.toISOString();
}

/** Data yyyy-mm-dd existente e não futura. */
function aaveDataPassada_(iso) {
  var raw = String(iso || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
  var d = new Date(raw + 'T12:00:00');
  if (isNaN(d.getTime())) return false;
  try {
    if (Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd') !== raw) return false;
  } catch (e) { return false; }
  return raw <= toIsoDate_(new Date());
}

/** Registra uma coleta/calibração na aba Aave Dívida (auditoria). */
function registrarAaveDebt_(rate, debt, origem) {
  try {
    var ss = getSpreadsheet_();
    var sheet = ss.getSheetByName(APP.SHEETS.AAVE_DEBT) || ensureSheet_(ss, APP.SHEETS.AAVE_DEBT, APP.HEADERS.AAVE_DEBT);
    var row = sheet.getLastRow() + 1;
    sheet.getRange(row, 1, 1, 4).setValues([[
      new Date(), Math.round((Number(rate) || 0) * 100) / 100, Math.round((Number(debt) || 0) * 100) / 100, String(origem || 'trigger')
    ]]);
    formatStandardRow_(sheet, row, 4, [{ col: 1, fmt: 'dd/MM/yyyy HH:mm' }, { col: 2, fmt: '0.00' }, { col: 3, fmt: '$#,##0.00' }]);
  } catch (e) { console.warn('Aave Dívida: ' + e.message); }
}

/** Cria/atualiza o empréstimo acompanhado. */
function saveAaveLoan(payload) {
  exigirDonoWeb_();
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return saveAaveLoan_(payload); } finally { lock.releaseLock(); }
}
/** Par de movimentações de um colateral que veio das movimentações. */
function pairIdSupply_(lot) {
  var raw = String((lot && (lot.supplyPairId || lot.pairId || lot.id)) || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
  return raw || ('sup-' + Utilities.getUuid().replace(/-/g, '').slice(0, 20));
}

function criarParSupplyAave_(ss, lot) {
  var pairId = pairIdSupply_(lot);
  var todas = readContributions_(ss);
  var btcNovo = Math.abs(cleanNumber_(lot && lot.btc));
  var dataNovo = String(lot && lot.date || '').slice(0, 10);
  var invNovo = String(lot && lot.investor || 'Principal');
  // PM na data do lote SEM o próprio par de supply: incluir o par antigo
  // (saída/entrada ao preço velho) mudava o PM e o servidor gravava um
  // preço diferente do PM que o formulário mostrou para a mesma data.
  var posData = calculatePosition_(todas.filter(function (c) {
    if (c.originRaw && c.originRaw.indexOf('#' + pairId) >= 0) return false;
    return String(c.investor || 'Principal') === invNovo && (!dataNovo || String(c.date) <= dataNovo);
  }), 0);
  if (posData.quantityBtc + 1e-8 < btcNovo) {
    throw new Error('Saldo insuficiente em ' + invNovo + ' na data ' + dataBr_(dataNovo) + ': disponível ' + posData.quantityBtc.toFixed(8) + ' BTC, pedido ' + btcNovo.toFixed(8) + ' BTC. O saldo existente não pode usar BTC comprado depois.');
  }
  var existentes = todas.filter(function (c) { return c.originRaw && c.originRaw.indexOf('#' + pairId) >= 0; });
  if (existentes.length >= 2) return pairId;
  if (existentes.length === 1) {
    // Tentativa anterior incompleta: remove a ponta órfã antes de recriar.
    var sheetL = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
    existentes.sort(function (a, b) { return b.row - a.row; }).forEach(function (c) { try { sheetL.deleteRow(c.row); } catch (e) {} });
    todas = readContributions_(ss);
  }
  var investor = String(lot.investor || 'Principal').trim() || 'Principal';
  var btc = Math.abs(cleanNumber_(lot.btc));
  if (!(btc > 0)) throw new Error('Quantidade de colateral inválida.');
  var price = cleanNumber_(lot.price);
  var pmData = cleanNumber_(posData.averagePrice);
  if (!lot.keepPrice && !(pmData > 0)) throw new Error('Sem PM na data do saldo existente.');
  if (!lot.keepPrice && pmData > 0) { var trioPar209 = trioAave209_(btc, btc * pmData, pmData); price = trioPar209.price; lot.price = trioPar209.price; lot.usd = trioPar209.usd; }
  if (!(price > 0)) price = cleanNumber_(lot.usd) > 0 ? cleanNumber_(lot.usd) / btc : 0;
  if (!(price > 0)) throw new Error('Sem PM na data do saldo existente.');
  // Só a quantidade importa para validar o saldo; não busca mercado aqui.
  var pos = calculatePosition_(todas.filter(function (c) { return c.investor === investor; }), price);
  if (btc > pos.quantityBtc + 1e-8) {
    throw new Error('Saldo insuficiente em ' + investor + ': disponível ' + pos.quantityBtc.toFixed(8) + ' BTC, pedido ' + btc.toFixed(8) + ' BTC.');
  }
  var date = String(lot.date || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) date = toIsoDate_(new Date());
  // Câmbio do par = câmbio histórico do PM na data do lote (PM R$/PM US$),
  // nunca o câmbio de hoje: o crédito de supply em R$ precisa fechar com o
  // custo original das compras, mesmo em lote retroativo.
  var dolar = cleanNumber_(lot.fx) > 0 ? cleanNumber_(lot.fx) : 0;
  if (!(dolar > 0) && pmData > 0 && cleanNumber_(posData.averagePriceBrl) > 0) dolar = cleanNumber_(posData.averagePriceBrl) / pmData;
  if (!(dolar > 0)) dolar = cleanNumber_(cotacaoDolarDoDiaExata_(date)) || cleanNumber_(getLastKnownFx_()) || 1;
  var sheet = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
  if (!sheet) throw new Error('Aba "Aportes" não encontrada.');
  var targetRow = sheet.getLastRow() + 1;
  var outOrigin = CONTRIBUTION_ORIGIN.SUPPLY_OUT + '#' + pairId;
  var inOrigin = CONTRIBUTION_ORIGIN.SUPPLY_IN + '#' + pairId;
  sheet.getRange(targetRow, 1, 2, FX_COLUMN).setValues([
    [fromIsoDate_(date), 'BTC', 0, price, price * dolar, -btc, investor, outOrigin, dolar],
    [fromIsoDate_(date), 'BTC', 0, price, price * dolar, btc, investor, inOrigin, dolar]
  ]);
  formatContributionRow_(sheet, targetRow);
  formatContributionRow_(sheet, targetRow + 1);
  try { validateLedgerBalances_(readContributions_(ss)); }
  catch (eValPair) {
    try { sheet.deleteRow(targetRow + 1); sheet.deleteRow(targetRow); } catch (eDelPair) {}
    throw new Error('Saldo cronológico inválido no supply: ' + eValPair.message);
  }
  return pairId;
}

/** Preço médio atual do investidor na carteira (para colateral que veio de lá). */
function precoMedioAave_(ss, investor) {
  var todas = readContributions_(ss);
  var pos = calculatePosition_(todas.filter(function (c) { return c.investor === investor; }), 0);
  return pos.quantityBtc > 0 ? cleanNumber_(pos.averagePrice) : 0;
}

/** Ajusta marcações fiscais quando uma ou mais linhas do ledger são removidas. */
function ajustarFiscalAposRemoverLinhas_(rowsRemovidas) {
  var removidas = (rowsRemovidas || []).map(Number).filter(function (n) { return n >= 2; });
  if (!removidas.length) return;
  function shift(n) {
    var removed = removidas.indexOf(n) >= 0;
    if (removed) return null;
    var count = removidas.filter(function (r) { return r < n; }).length;
    return n - count;
  }
  var mapa = lerIrpfOverrides_(), novoMapa = {};
  Object.keys(mapa).forEach(function (k) {
    var n = Number(k), s = shift(n);
    if (s !== null) novoMapa[String(s)] = mapa[k];
  });
  salvarIrpfOverrides_(novoMapa);
  salvarIrpfHidden_((lerIrpfHidden_() || []).map(function (n) { return shift(Number(n)); }).filter(function (n) { return n !== null; }));
  salvarIrpfFlag_((lerIrpfFlag_() || []).map(function (n) { return shift(Number(n)); }).filter(function (n) { return n !== null; }));
  var hmap = lerIrpfHiddenMap_();
  Object.keys(hmap).forEach(function (inv) {
    hmap[inv] = (hmap[inv] || []).map(function (n) { return shift(Number(n)); }).filter(function (n) { return n !== null; });
  });
  salvarIrpfHiddenMap_(hmap);
}

/** Reduz o par saída/entrada de supply quando parte do lote é vendida na parcial. */
/** Devolve ao par de supply a quantidade reduzida pela parcial cancelada. */
function restaurarParSupplyParcial_(ss, pairId, btc) {
  btc = cleanNumber_(btc);
  if (!pairId || !(btc > 0)) return;
  var sheet = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
  if (!sheet) return;
  var rows = readContributions_(ss).filter(function (c) { return c.originRaw && c.originRaw.indexOf('#' + pairId) >= 0; });
  var out = rows.filter(function (c) { return c.isSupplyOut; })[0];
  var inn = rows.filter(function (c) { return c.isSupplyIn; })[0];
  if (out) { try { sheet.getRange(out.row, 6).setValue(cleanNumber_(out.quantity) - btc); } catch (e1) {} }
  if (inn) { try { sheet.getRange(inn.row, 6).setValue(cleanNumber_(inn.quantity) + btc); } catch (e2) {} }
}

function reduzirParSupplyAave_(ss, pairId, btcVendido) {
  btcVendido = cleanNumber_(btcVendido);
  if (!pairId || !(btcVendido > 0)) return;
  var sheet = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
  if (!sheet) return;
  var rows = readContributions_(ss).filter(function (c) { return c.originRaw && c.originRaw.indexOf('#' + pairId) >= 0; });
  var out = rows.filter(function (c) { return c.isSupplyOut; })[0];
  var inn = rows.filter(function (c) { return c.isSupplyIn; })[0];
  if (!out || !inn) return;
  var novaOut = cleanNumber_(out.quantity) + btcVendido; // menos negativa
  var novaIn = cleanNumber_(inn.quantity) - btcVendido;
  var removidas = [];
  [out, inn].sort(function (a, b) { return b.row - a.row; }).forEach(function (c) {
    try {
      if (Math.abs(c.isSupplyOut ? novaOut : novaIn) < 1e-10) { sheet.deleteRow(c.row); removidas.push(c.row); }
      else sheet.getRange(c.row, 6).setValue(c.isSupplyOut ? novaOut : novaIn);
    } catch (eRed) { console.warn('Reduzir par supply: ' + eRed.message); }
  });
  if (removidas.length) ajustarFiscalAposRemoverLinhas_(removidas);
}

// Ajusta as duas pontas do par de supply para a quantidade alvo
// (saída -alvo, entrada +alvo); alvo zero remove o par. Usado pelo
// reparo 566 (voltar ao original) e pelo residual vendido.
function sincronizarParSupplyAave_(ss, pairId, btcAlvo) {
  if (!pairId) return;
  btcAlvo = Math.round(cleanNumber_(btcAlvo) * 1e8) / 1e8;
  var sheet = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
  if (!sheet) return;
  var rows = readContributions_(ss).filter(function (c) { return c.originRaw && c.originRaw.indexOf('#' + pairId) >= 0; });
  if (!rows.length) return;
  if (btcAlvo < 1e-10) { removerParSupplyAave_(ss, pairId); return; }
  rows.forEach(function (c) {
    var alvo = c.isSupplyOut ? -btcAlvo : btcAlvo;
    if (Math.abs(cleanNumber_(c.quantity) - alvo) > 1e-10) sheet.getRange(c.row, 6).setValue(alvo);
  });
}

// 566: o par de supply representa o BTC FORA da carteira na
// quantidade SUPRIDA ORIGINAL enquanto o empréstimo vive. A parcial
// vende parte do colateral, mas o vendido também está fora da
// carteira para sempre — encolher o par para o lote restante (211)
// ressuscitava o BTC vendido na quantidade/custo/patrimônio da
// carteira (as linhas da parcial são isoladas e não movem a
// quantidade comum). O par só encolhe quando o lote sai do
// empréstimo (remover/converter/excluir): aí ele fica com o
// RESIDUAL vendido, e a carteira recebe só o restante.
function qtdParSupply566_(contributions, pairId) {
  var out = (contributions || []).filter(function (c) { return c.isSupplyOut && c.originRaw && c.originRaw.indexOf('#' + pairId) >= 0; })[0];
  return out ? Math.abs(cleanNumber_(out.quantity)) : null;
}

// Quantidade ORIGINAL suprida de cada lote do empréstimo ativo: as
// parciais vendem pro-rata dos lotes existentes na data; a
// reconstrução reversa (da última parcial para a primeira) devolve o
// original de cada lote a partir do restante gravado.
function originaisSupply566_(loan) {
  var lots = ((loan && loan.lots) || []).map(function (l) {
    return { id: String(l.id || ''), date: String(l.date || '').slice(0, 10), btc: cleanNumber_(l.btc), source: l.source || 'novo', supplyPairId: l.supplyPairId || '', investor: String(l.investor || 'Principal') };
  });
  var parts = ((loan && loan.partials) || []).slice().sort(function (a, b) {
    return String(a.date || '').localeCompare(String(b.date || '')) || String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
  });
  for (var i = parts.length - 1; i >= 0; i--) {
    var sold = cleanNumber_(parts[i].btcSold);
    if (!(sold > 0)) continue;
    var pdate = String(parts[i].date || '').slice(0, 10);
    var existentes = lots.filter(function (l) { return !pdate || !l.date || l.date <= pdate; });
    var soma = existentes.reduce(function (a, l) { return a + l.btc; }, 0);
    if (!(soma > 0)) continue;
    var f = sold / (soma + sold);
    if (!(f > 0 && f < 1)) continue;
    existentes.forEach(function (l) { l.btc = Math.round((l.btc / (1 - f)) * 1e8) / 1e8; });
  }
  return lots;
}

// Reparo de ledgers já sincronizados pelo 211: devolve cada par à
// quantidade suprida original. Empréstimo ativo: reconstrução pelas
// parciais do empréstimo. Ciclos encerrados: o total suprido
// original por investidor vem das linhas Parcial do histórico
// (btcProprio) e é rateado pelos pares do ciclo. Idempotente: par já
// original não é tocado. Devolve {reparados, desde}.
function repararParesSupply566_(ss) {
  var resultado = { reparados: 0, desde: '' };
  var todas = readContributions_(ss);
  var pares = {};
  todas.forEach(function (c) {
    if (!(c.isSupplyOut || c.isSupplyIn)) return;
    var m = String(c.originRaw || '').match(/#([A-Za-z0-9_-]+)/);
    if (!m) return;
    if (!pares[m[1]]) pares[m[1]] = { pairId: m[1], investor: String(c.investor || 'Principal'), date: String(c.date || '').slice(0, 10), qtd: 0 };
    if (c.isSupplyOut) { pares[m[1]].qtd = Math.abs(cleanNumber_(c.quantity)); pares[m[1]].date = String(c.date || '').slice(0, 10); pares[m[1]].investor = String(c.investor || 'Principal'); }
  });
  function aplicar566_(pairId, alvo) {
    var par = pares[pairId];
    if (!par || !(alvo > 0)) return;
    if (Math.abs(par.qtd - alvo) <= 1e-8) return;
    sincronizarParSupplyAave_(ss, pairId, alvo);
    resultado.reparados++;
    if (!resultado.desde || par.date < resultado.desde) resultado.desde = par.date;
    par.qtd = alvo;
  }
  var loan = null;
  try { loan = getAaveLoan_(true); } catch (eLoan566) {}
  var paresAtivos = {};
  if (loan) {
    originaisSupply566_(loan).forEach(function (l) {
      if (l.source !== 'supply' || !l.supplyPairId) return;
      paresAtivos[l.supplyPairId] = true;
      aplicar566_(l.supplyPairId, l.btc);
    });
  }
  // Ciclos encerrados com parcial: pares fora do empréstimo ativo.
  var hist = [];
  try { hist = lerHistoricoAave_(); } catch (eHist566) {}
  var ciclos = {};
  hist.forEach(function (h) {
    if (String(h.tipo || '') !== 'Parcial') return;
    var chave = String(h.investor || 'Principal') + '|' + String(h.cicloUid || h.abertoEm || '');
    if (!ciclos[chave]) ciclos[chave] = { investor: String(h.investor || 'Principal'), abertura: String(h.abertoEm || ''), proprio: 0, fim: '' };
    if (cleanNumber_(h.btcProprio) > ciclos[chave].proprio) ciclos[chave].proprio = cleanNumber_(h.btcProprio);
  });
  hist.forEach(function (h) {
    if (String(h.tipo || '') === 'Parcial') return;
    var chave = String(h.investor || 'Principal') + '|' + String(h.cicloUid || h.abertoEm || '');
    if (ciclos[chave] && String(h.liquidadoEm || '') > ciclos[chave].fim) ciclos[chave].fim = String(h.liquidadoEm || '');
  });
  Object.keys(ciclos).forEach(function (chave) {
    var ciclo = ciclos[chave];
    if (!(ciclo.proprio > 0)) return;
    var doCiclo = Object.keys(pares).map(function (pid) { return pares[pid]; }).filter(function (par) {
      if (paresAtivos[par.pairId]) return false;
      if (par.investor !== ciclo.investor) return false;
      if (ciclo.abertura && par.date < ciclo.abertura) return false;
      if (ciclo.fim && par.date > ciclo.fim) return false;
      return true;
    });
    var totalAtual = doCiclo.reduce(function (a, par) { return a + par.qtd; }, 0);
    if (!(totalAtual > 0) || Math.abs(totalAtual - ciclo.proprio) <= 1e-8) return;
    doCiclo.forEach(function (par) { aplicar566_(par.pairId, Math.round((par.qtd * ciclo.proprio / totalAtual) * 1e8) / 1e8); });
  });
  return resultado;
}

// Residual vendido de um lote supply: original do par menos o
// restante do lote. É a parcela já vendida em parciais, que nunca
// volta à carteira quando o lote sai do empréstimo.
function residualVendidoSupply566_(ss, lotEx) {
  if (!lotEx || !lotEx.supplyPairId) return 0;
  var pairQ = qtdParSupply566_(readContributions_(ss), lotEx.supplyPairId);
  if (pairQ === null) return 0;
  return Math.max(0, Math.round((pairQ - cleanNumber_(lotEx.btc)) * 1e8) / 1e8);
}

// Desfaz o par devolvendo só o restante: com residual vendido, o par
// encolhe para o residual (o vendido fica fora da carteira); sem
// residual, o par some e o lote inteiro volta.
function desfazerParSupply566_(ss, lotEx) {
  var residual = residualVendidoSupply566_(ss, lotEx);
  if (residual > 1e-10) { sincronizarParSupplyAave_(ss, lotEx.supplyPairId, residual); return residual; }
  removerParSupplyAave_(ss, lotEx.supplyPairId);
  return 0;
}

function removerParSupplyAave_(ss, pairId) {
  if (!pairId) return 0;
  var sheet = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
  if (!sheet) return 0;
  var rows = readContributions_(ss).filter(function (c) { return c.originRaw && c.originRaw.indexOf('#' + pairId) >= 0; });
  rows.sort(function (a, b) { return b.row - a.row; });
  var falhou = null;
  rows.forEach(function (c) { try { sheet.deleteRow(c.row); } catch (e) { falhou = e; } });
  if (falhou) throw new Error('Não consegui remover o par de supply: ' + falhou.message);
  ajustarFiscalAposRemoverLinhas_(rows.map(function (c) { return c.row; }));
  return rows.length;
}

function removerParesDoEmprestimoAave_(ss, loan) {
  (loan && loan.lots ? loan.lots : []).forEach(function (lot) {
    if (lot && lot.source === 'supply' && lot.supplyPairId) removerParSupplyAave_(ss, lot.supplyPairId);
  });
}

// 207: custo de lote mínimo (1 sat × cotação ≈ US$0,0009) arredondava
// para US$0,00 e o lote era recusado/descartado. Centavos continuam a
// regra; só o sub-centavo positivo guarda a precisão completa.
function usdSubCentavo207_(usd, btc, price) {
  var r = Math.round(cleanNumber_(usd) * 100) / 100;
  if (r > 0) return r;
  var full = cleanNumber_(btc) * cleanNumber_(price);
  return full > 0 ? full : r;
}

// 209: trio do lote consistente (usd = btc × price exato). Custo em
// centavos manda: a cotação é rederivada do custo arredondado. No
// sub-centavo (< US$0,005) a cotação manda e o custo guarda a
// precisão completa — nunca um trio em que btc×price ≠ usd.
function trioAave209_(btc, usd, price) {
  btc = cleanNumber_(btc); usd = cleanNumber_(usd); price = cleanNumber_(price);
  if (!(btc > 0)) return { usd: usd, price: price };
  if (!(usd > 0) && price > 0) usd = btc * price;
  if (!(price > 0) && usd > 0) price = usd / btc;
  if (usd >= 0.005) { usd = Math.round(usd * 100) / 100; price = usd / btc; }
  else if (price > 0) { usd = btc * price; }
  return { usd: usd, price: price };
}

function saveAaveLoan_(payload) {
  payload = payload || {};
  var existentePre = getAaveLoan_(true);
  if (existentePre && (existentePre.partials || []).length) throw new Error('Empréstimo com liquidação parcial não pode ser editado ou removido por aqui. Use o histórico/liquidação.');
  var exLotesPre = {};
  ((existentePre && existentePre.lots) || []).forEach(function (l) { if (l && l.id) exLotesPre[l.id] = l; });
  if (props_().getProperty('AAVE_SETTLEMENT_PENDING') || props_().getProperty('AAVE_PARTIAL_PENDING')) throw new Error('Há uma liquidação Aave pendente. Cancele ou conclua antes de editar o empréstimo.');
  var ss = getSpreadsheet_();

  var lots = [];
  if (Object.prototype.toString.call(payload.lots) === '[object Array]') {
    payload.lots.slice(0, AAVE_LIMITS.MAX_LOTS).forEach(function (item, index) {
      var btcBruto = payloadNumber_(item && item.btc, 'Lote ' + (index + 1) + ': BTC', true);
      var usdBruto = payloadNumber_(item && item.usd, 'Lote ' + (index + 1) + ': custo US$', true);
      var price = payloadNumber_(item && item.price, 'Lote ' + (index + 1) + ': cotação US$', true);
      if (!(usdBruto > 0) && btcBruto > 0 && price > 0) usdBruto = btcBruto * price;
      // Preserva a cotação enviada (o supply manda o PM travado). Só deriva
      // USD/BTC quando o cliente não mandou uma cotação válida.
      if (!(price > 0) && btcBruto > 0 && usdBruto > 0) price = usdBruto / btcBruto;
      var btc = Math.round(btcBruto * 1e8) / 1e8;
      var trioSave209 = trioAave209_(btc, usdBruto, price);
      var usd = trioSave209.usd; price = trioSave209.price;
      if (!(btc > 0) || !(usd > 0) || btc > AAVE_LIMITS.MAX_BTC || usd > AAVE_LIMITS.MAX_USD) {
        throw new Error('Lote ' + (index + 1) + ': informe BTC e valor em US$ válidos.');
      }
      var date = String((item && item.date) || '').slice(0, 10);
      if (!aaveDataPassada_(date)) {
        throw new Error('Lote ' + (index + 1) + ': data inválida, inexistente ou futura. Use hoje ou uma data passada.');
      }
      var source = item && item.source === 'supply' ? 'supply' : 'novo';
      var lotId = String((item && item.id) || '').slice(0, 60);
      var exPre = exLotesPre[lotId];
      // Preço antigo só é preservado se o lote NÃO mudou (data/BTC/
      // investidor). Lote alterado usa o PM da nova data — o mesmo que o
      // formulário calcula — resolvido em criarParSupplyAave_.
      var supplyInalterado = !!(exPre && exPre.source === 'supply' && String(exPre.date || '') === date && String(exPre.investor || '') === String((item && item.investor) || payload.investor || exPre.investor || '') && Math.abs(cleanNumber_(exPre.btc) - btc) <= 1e-8);
      if (source === 'supply' && supplyInalterado && cleanNumber_(exPre.price) > 0) {
        price = cleanNumber_(exPre.price);
        if (btc > 0) { var trioSup209 = trioAave209_(btc, btc * price, price); usd = trioSup209.usd; price = trioSup209.price; }
      }
      if (source === 'supply' && !(price > 0)) throw new Error('Lote ' + (index + 1) + ': PM do investidor não encontrado para o saldo existente.');
      var investor = canonicalInvestor_(String((item && item.investor) || payload.investor || ''), readContributions_(ss).map(function (c) { return c.investor; }).concat(lots.map(function (x) { return x.investor; })));
      var pairId = source === 'supply' ? pairIdSupply_({ id: lotId, supplyPairId: item && item.supplyPairId }) : '';
      var createdAt = String((item && item.createdAt) || '');
      if (!createdAt) {
        var baseC = date ? Date.parse(date + 'T12:00:00') : Date.now();
        createdAt = new Date(baseC + lots.length * 1000).toISOString();
      }
      lots.push({ id: lotId || ('lot-' + (lots.length + 1)), date: date, btc: btc, usd: usd, price: price, investor: investor || 'Principal', source: source, supplyPairId: pairId, createdAt: createdAt, keepPrice: supplyInalterado && cleanNumber_(exPre && exPre.price) > 0 });
    });
  }
  if (!lots.length) throw new Error('Informe pelo menos um aporte de BTC.');
  // Câmbio HISTÓRICO de cada lote, gravado no cadastro: supply usa o PM
  // BRL/USD do investidor na data do lote (custo real do saldo existente);
  // saldo novo usa a PTAX da data do lote. Sem isso o custo BRL do ciclo
  // era recalculado depois com câmbio de outra data e o P&L mudava sozinho.
  var contribsFxLote = null;
  lots.forEach(function (l) {
    var exFx = exLotesPre[l.id];
    if (exFx && cleanNumber_(exFx.fx) > 0 && String(exFx.date || '') === String(l.date || '') && String(exFx.investor || '') === String(l.investor || '') && (exFx.source || 'novo') === (l.source || 'novo')) { l.fx = Math.round(cleanNumber_(exFx.fx) * 10000) / 10000; return; }
    // Mesmo método do card/histórico: supply = PM BRL/USD na data sem o
    // par; novo = PTAX exata da data (sem cair para o câmbio de hoje).
    if (l.source === 'supply' && !contribsFxLote) contribsFxLote = readContributions_(ss);
    l.fx = fxCustoLoteAave_(l, contribsFxLote || []);
  });
  var idsLotes = {};
  lots.forEach(function (l) {
    if (idsLotes[l.id]) throw new Error('Lote duplicado: ' + l.id + '. Recarregue o empréstimo e tente de novo.');
    idsLotes[l.id] = true;
  });

  var rate = payloadNumber_(payload.rate, 'Taxa da dívida', true);
  if (!(rate >= 0) || rate > AAVE_LIMITS.MAX_RATE) throw new Error('Taxa da dívida inválida.');
  var borrowedUsd = payloadNumber_(payload.borrowedUsd, 'Principal emprestado', true);
  if (borrowedUsd < 0 || borrowedUsd > AAVE_LIMITS.MAX_USD) throw new Error('Total emprestado inválido.');

  var investor = canonicalInvestor_(String(payload.investor || (lots[0] && lots[0].investor) || ''), lots.map(function (x) { return x.investor; })) || 'Principal';
  var openedAt = String(payload.openedAt || '').slice(0, 10);
  if (openedAt && !aaveDataPassada_(openedAt)) throw new Error('Data de abertura inválida ou futura.');
  var rateSource = payload.rateSource === 'aave' ? 'aave' : (rate > 0 ? 'manual' : '');
  var rateUpdatedAt = String(payload.rateUpdatedAt || '').slice(0, 40);
  // Taxa vazia/zero numa edição preserva a taxa salva (com fonte e data):
  // editar lotes não pode zerar a taxa nem trocar sua origem (B27).
  if (!(rate > 0) && existentePre && cleanNumber_(existentePre.rate) > 0) {
    rate = cleanNumber_(existentePre.rate);
    rateSource = existentePre.rateSource || 'manual';
    rateUpdatedAt = existentePre.rateUpdatedAt || rateUpdatedAt;
  }

  var existente = getAaveLoan_(true);
  var temDebtPayload = payload.debtUsd !== undefined && payload.debtUsd !== null && String(payload.debtUsd).trim() !== '';
  var debtReal = temDebtPayload ? payloadNumber_(payload.debtUsd, 'Dívida atual') : cleanNumber_(existente && existente.debtUsd);
  if (debtReal < 0 || debtReal > AAVE_LIMITS.MAX_USD) throw new Error('Dívida real inválida.');
  var debtCheckedAt = aaveCheckedIso_(payload.debtCheckedAt) ||
    (existente && existente.debtCalibratedAt) || new Date().toISOString();
  // Editar outros campos não pode apagar juros já acumulados. Só recalibra
  // quando a dívida informada realmente difere da estimativa atual.
  var debtMudou = !existente || Math.abs(debtReal - cleanNumber_(existente.debtUsd)) > 0.005;
  var debtFinal = debtMudou ? debtReal : cleanNumber_(existente.debtUsd);
  if (borrowedUsd > 0 && !(debtFinal > 0)) throw new Error('Informe a dívida real atual conferida na Aave (maior que zero).');
  var debtCalibratedUsd = debtMudou ? debtReal : cleanNumber_(existente.debtCalibratedUsd);
  var debtCalibratedAt = debtMudou ? debtCheckedAt : (existente.debtCalibratedAt || debtCheckedAt);
  var lastAccrualAt = debtMudou ? debtCheckedAt : (existente.lastAccrualAt || existente.debtCalibratedAt || debtCheckedAt);
  var debtSource = debtMudou ? 'calibrated' : (existente.debtSource || 'estimated');

  // Juros retroativos (B51): empréstimo cadastrado com abertura no passado
  // e dívida igual ao principal (sem juros) ganha os juros decorridos desde
  // a abertura. Sem isso, o principal "novo" ficava sem juros até a coleta
  // horária — e a coleta contava só a partir do cadastro.
  var aberturaSave = openedAt || lots.map(function (l) { return l.date; }).filter(Boolean).sort()[0] || '';
  var hojeSave = toIsoDate_(new Date());
  if (debtMudou && borrowedUsd > 0 && debtFinal <= borrowedUsd + 0.005 && aberturaSave && aberturaSave < hojeSave) {
    var diasJuros = Math.max(0, (fromIsoDate_(hojeSave).getTime() - fromIsoDate_(aberturaSave).getTime()) / 86400000);
    var taxaJuros = rate > 0 ? rate : cleanNumber_((getAaveUsdtRate_() || {}).apr);
    if (diasJuros > 0 && taxaJuros > 0) {
      debtFinal = Math.round(borrowedUsd * Math.pow(1 + taxaJuros / 36500, diasJuros) * 100) / 100;
      debtCalibratedUsd = borrowedUsd;
      debtCalibratedAt = aberturaSave + 'T12:00:00.000Z';
      lastAccrualAt = new Date().toISOString();
      debtSource = 'estimated';
    } else if (diasJuros > 0) {
      lastAccrualAt = aberturaSave + 'T12:00:00.000Z';
    }
  }

  // Validação de LTV: dívida acima do limiar de liquidação significa
  // posição já liquidável na Aave (HF < 1) — não é um empréstimo válido.
  var colBtcSave = lots.reduce(function (a, l) { return a + cleanNumber_(l.btc); }, 0);
  var precoSave = getAaveWbtcPrice_(getMarketSnapshot_().btcUsd);
  var riscoSave = getAaveWbtcRisk_();
  var ltvSave = colBtcSave > 0 && precoSave > 0 ? debtFinal / (colBtcSave * precoSave) * 100 : 0;
  if (debtFinal > 0 && ltvSave > riscoSave.liqThreshold) {
    throw new Error('LTV de ' + ltvSave.toFixed(1).replace('.', ',') + '% acima do limiar de liquidação (' + riscoSave.liqThreshold + '%): a Aave liquidaria esta posição (HF abaixo de 1). Colateral US$ ' + (colBtcSave * precoSave).toFixed(2) + ', dívida US$ ' + debtFinal.toFixed(2) + ', máximo emprestável US$ ' + (colBtcSave * precoSave * riscoSave.ltvMax / 100).toFixed(2) + '. Reduza a dívida ou aumente o colateral. Nada foi salvo.');
  }
  var avisoLtvSave = (debtFinal > 0 && ltvSave > riscoSave.ltvMax)
    ? ' Atenção: LTV de ' + ltvSave.toFixed(1).replace('.', ',') + '% acima do limite de empréstimo (' + riscoSave.ltvMax + '%), perto da liquidação (' + riscoSave.liqThreshold + '%).'
    : '';

  // ---------------------------------------------------------------------
  // Colateral vindo das movimentações: par saída/entrada.
  // Remove pares dos lotes excluídos, cria pares dos novos e salva o empréstimo
  // só depois. Qualquer falha desfaz as criações e recria as remoções.
  // ---------------------------------------------------------------------
  var rebuildDe = null;
  var existentesPorId = {};
  (existente && existente.lots || []).forEach(function (l) { if (l && l.id) existentesPorId[l.id] = l; });
  var idsNovos = {};
  var removidosSupply = [], novosSupply = [];
  lots.forEach(function (l) {
    var ex = existentesPorId[l.id];
    if (ex) {
      idsNovos[l.id] = true;
      if (ex.source === 'supply' && l.source === 'supply') {
        var mudouSupply = Math.abs(cleanNumber_(ex.btc) - cleanNumber_(l.btc)) > 1e-8 ||
          String(ex.date || '') !== String(l.date || '') ||
          String(ex.investor || '') !== String(l.investor || '') ||
          Math.abs(cleanNumber_(ex.price) - cleanNumber_(l.price)) > 0.01;
        if (mudouSupply) {
          // Editar um lote de supply recria o par com os novos dados, em vez
          // de obrigar a remover/readicionar o empréstimo.
          removidosSupply.push(ex);
          novosSupply.push(l);
          if (!rebuildDe || (l.date && l.date < rebuildDe)) rebuildDe = l.date;
          l.source = 'supply';
          l.supplyPairId = '';
        } else {
          l.source = 'supply';
          l.supplyPairId = ex.supplyPairId;
        }
      } else if (ex.source === 'supply' && l.source !== 'supply') {
        // Converte supply -> saldo novo: desfaz o par e devolve o BTC às movimentações.
        removidosSupply.push(ex);
        if (!rebuildDe || (ex.date && ex.date < rebuildDe)) rebuildDe = ex.date;
        l.source = 'novo';
        l.supplyPairId = '';
      } else if (ex.source !== 'supply' && l.source === 'supply') {
        // Converte saldo novo -> supply: cria o par com a quantidade já cadastrada.
        novosSupply.push(l);
        if (!rebuildDe || (l.date && l.date < rebuildDe)) rebuildDe = l.date;
      } else {
        l.source = 'novo';
        l.supplyPairId = '';
      }
    } else {
      idsNovos[l.id] = true;
      if (l.source === 'supply') { novosSupply.push(l); if (!rebuildDe || (l.date && l.date < rebuildDe)) rebuildDe = l.date; }
    }
  });
  (existente && existente.lots || []).forEach(function (l) {
    if (l && l.source === 'supply' && l.supplyPairId && !idsNovos[l.id]) { removidosSupply.push(l); if (!rebuildDe || (l.date && l.date < rebuildDe)) rebuildDe = l.date; }
  });

  // O PM é resolvido dentro de criarParSupplyAave_: PM da data para lote novo,
  // PM original quando o lote existing mantém keepPrice. Nunca usa o PM atual.

  // Pré-validação cronológica de TODOS os lotes supply novos/alterados antes
  // de remover ou criar qualquer par: o saldo que vale é o da DATA do lote
  // (BTC comprado depois não conta), já reservando os lotes anteriores na
  // ordem das datas. Sem isso o salvar só falhava no meio da gravação — ou
  // passava usando o saldo atual — sem aviso claro do lote/data.
  if (novosSupply.length) {
    var idsRemovidos = {};
    removidosSupply.forEach(function (l) { if (l.supplyPairId) idsRemovidos[l.supplyPairId] = true; });
    var baseSupply = readContributions_(ss).filter(function (c) {
      var mPair = String(c.originRaw || '').match(/#([A-Za-z0-9_-]+)/);
      return !(mPair && idsRemovidos[mPair[1]]);
    });
    var reservadoSupply = {};
    novosSupply.slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }).forEach(function (l) {
      var invL = String(l.investor || 'Principal');
      var posL = calculatePosition_(baseSupply.filter(function (c) {
        return String(c.investor || 'Principal') === invL && String(c.date) <= String(l.date);
      }), 0);
      var jaReservado = reservadoSupply[invL] || 0;
      var disponivelL = posL.quantityBtc - jaReservado;
      if (cleanNumber_(l.btc) > disponivelL + 1e-8) {
        throw new Error('Saldo insuficiente em ' + invL + ' na data ' + dataBr_(l.date) + ': disponível ' + Math.max(0, disponivelL).toFixed(8) + ' BTC' + (jaReservado > 0 ? ' (já reservado ' + jaReservado.toFixed(8) + ' BTC por lotes anteriores)' : '') + ', pedido ' + cleanNumber_(l.btc).toFixed(8) + ' BTC. Nada foi salvo: o saldo existente não pode usar BTC comprado depois dessa data.');
      }
      reservadoSupply[invL] = jaReservado + cleanNumber_(l.btc);
    });
  }

  // 566: o par guarda a quantidade suprida ORIGINAL. Lote editado
  // recria o par e volta ao original (novo restante + residual
  // vendido); lote excluído/convertido encolhe o par para o residual
  // vendido — o BTC vendido em parcial nunca volta à carteira.
  try { repararParesSupply566_(ss); } catch (eRepSave566) {}
  var residuais566 = {};
  removidosSupply.forEach(function (l) { if (l.supplyPairId) residuais566[l.supplyPairId] = residualVendidoSupply566_(ss, l); });
  var idsEditados566 = {};
  novosSupply.forEach(function (l) { if (l.id) idsEditados566[l.id] = true; });
  var criados = [];
  try {
    removidosSupply.forEach(function (l) {
      if (idsEditados566[l.id]) removerParSupplyAave_(ss, l.supplyPairId);
      else desfazerParSupply566_(ss, l);
    });
    novosSupply.forEach(function (l) {
      var pid = criarParSupplyAave_(ss, l);
      l.supplyPairId = pid;
      criados.push(pid);
      var resNovo566 = residuais566[pid] || 0;
      if (resNovo566 > 1e-10) sincronizarParSupplyAave_(ss, pid, Math.round((cleanNumber_(l.btc) + resNovo566) * 1e8) / 1e8);
    });
  } catch (ePair) {
    criados.forEach(function (pid) { removerParSupplyAave_(ss, pid); });
    var falhasRecriacao = [];
    removidosSupply.forEach(function (l) { try { l.keepPrice = true; criarParSupplyAave_(ss, l); var resRb566 = residuais566[l.supplyPairId] || 0; if (resRb566 > 1e-10) sincronizarParSupplyAave_(ss, l.supplyPairId, Math.round((cleanNumber_(l.btc) + resRb566) * 1e8) / 1e8); } catch (eRe) { falhasRecriacao.push(eRe.message); } });
    if (falhasRecriacao.length) throw new Error(ePair.message + ' Atenção: a reversão não conseguiu recriar ' + plural_(falhasRecriacao.length, 'par de supply removido', 'pares de supply removidos') + ': ' + falhasRecriacao.join(' | ') + ' Confira as Movimentações antes de salvar de novo.');
    throw ePair;
  }

  var loan = {
    schema: 4,
    uid: (existentePre && existentePre.uid) || '',
    lots: lots,
    borrowedUsd: borrowedUsd,
    debtUsd: debtFinal,
    debtCalibratedUsd: debtCalibratedUsd,
    debtCalibratedAt: debtCalibratedAt,
    lastAccrualAt: lastAccrualAt,
    debtSource: debtSource,
    rate: rate,
    rateSource: rateSource,
    rateUpdatedAt: rateUpdatedAt || new Date().toISOString(),
    ltvMax: 81,
    liqThreshold: 85,
    investor: investor,
    openedAt: openedAt,
    partials: (existente && existente.partials) || [],
    updatedAt: new Date().toISOString()
  };

  var normalized = null;
  try {
    normalized = normalizeAaveLoan_(loan);
    if (!normalized) throw new Error('Aportes inválidos.');
    props_().setProperty(APP.PROPERTIES.AAVE_LOAN, JSON.stringify(aaveLoanBase_(normalized)));
  } catch (eSaveLoan) {
    criados.forEach(function (pid) { removerParSupplyAave_(ss, pid); });
    var falhasRecriacao2 = [];
    removidosSupply.forEach(function (l) { try { l.keepPrice = true; criarParSupplyAave_(ss, l); var resRb2566 = residuais566[l.supplyPairId] || 0; if (resRb2566 > 1e-10) sincronizarParSupplyAave_(ss, l.supplyPairId, Math.round((cleanNumber_(l.btc) + resRb2566) * 1e8) / 1e8); } catch (eRe2) { falhasRecriacao2.push(eRe2.message); } });
    if (falhasRecriacao2.length) throw new Error(eSaveLoan.message + ' Atenção: a reversão não conseguiu recriar ' + plural_(falhasRecriacao2.length, 'par de supply removido', 'pares de supply removidos') + ': ' + falhasRecriacao2.join(' | ') + ' Confira as Movimentações antes de salvar de novo.');
    throw eSaveLoan;
  }
  try { props_().deleteProperty('AAVE_SETTLEMENT_PENDING'); } catch (ePendClear) {}
  try { CacheService.getScriptCache().remove(chaveCache597_(APP.CACHE.AUTO_STATUS)); } catch (eCacheA) {}
  registrarAaveDebt_(normalized.rate, normalized.debtUsd, 'conferência manual');
  if (rebuildDe) { try { rebuildHistoriesFrom_(ss, rebuildDe); } catch (eRbSupply) { console.warn('Rebuild supply: ' + eRbSupply.message); } }
  return comLedgerAtual_(ss, { success: true, message: 'Empréstimo salvo.' + avisoLtvSave, aaveLoan: normalized, aaveHistory: lerHistoricoAave_(), aavePending: false });
}

/** Remove o acompanhamento (não mexe em aportes já registrados). */
// 207: remove UM aporte de forma atômica — desfaz o par de supply (o
// BTC volta às movimentações) e tira o lote do empréstimo na mesma
// operação, inclusive com liquidação parcial registrada (a parcial é
// histórica e não é tocada). Se a gravação do empréstimo falhar depois
// de remover o par, o par é recriado: nada fica órfão para o usuário
// restaurar manualmente.
function removerAporteAave(lotId) {
  exigirDonoWeb_();
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (props_().getProperty('AAVE_SETTLEMENT_PENDING') || props_().getProperty('AAVE_PARTIAL_PENDING')) throw new Error('Há uma liquidação Aave pendente. Cancele ou conclua antes de remover o aporte.');
    var loanRem = getAaveLoan_(true);
    if (!loanRem || !(loanRem.lots || []).length) throw new Error('Empréstimo não encontrado.');
    var idRem = String(lotId || '');
    var lotRem = null;
    (loanRem.lots || []).forEach(function (l) { if (l && String(l.id || '') === idRem) lotRem = l; });
    if (!lotRem) throw new Error('Aporte não encontrado. Recarregue a página.');
    var ssRem = getSpreadsheet_();
    var restantesRem = (loanRem.lots || []).filter(function (l) { return l && String(l.id || '') !== idRem; });
    var parRemovido = false;
    // 566: com parcial registrada, parte do lote já foi vendida
    // pro-rata. O par (na quantidade suprida original) encolhe para o
    // RESIDUAL vendido — a carteira recebe só o restante do lote,
    // nunca a parcela vendida de volta. Sem parcial, o par some.
    var btcDevolvido211 = lotRem.source === 'supply' ? cleanNumber_(lotRem.btc) : 0;
    var residualRem566 = 0;
    try {
      if (lotRem.source === 'supply' && lotRem.supplyPairId) {
        repararParesSupply566_(ssRem);
        residualRem566 = desfazerParSupply566_(ssRem, lotRem); parRemovido = true;
      }
      if (!restantesRem.length) {
        props_().deleteProperty(APP.PROPERTIES.AAVE_LOAN);
      } else {
        var novoLoanRem = normalizeAaveLoan_(Object.assign({}, loanRem, { lots: restantesRem, updatedAt: new Date().toISOString() }));
        if (!novoLoanRem) throw new Error('Aportes restantes inválidos.');
        props_().setProperty(APP.PROPERTIES.AAVE_LOAN, JSON.stringify(aaveLoanBase_(novoLoanRem)));
      }
    } catch (eRem) {
      if (parRemovido) { try { lotRem.keepPrice = true; criarParSupplyAave_(ssRem, lotRem); if (residualRem566 > 1e-10) sincronizarParSupplyAave_(ssRem, lotRem.supplyPairId, Math.round((btcDevolvido211 + residualRem566) * 1e8) / 1e8); } catch (eReRem) { throw new Error(eRem.message + ' Atenção: não consegui recriar o par de supply: ' + eReRem.message); } }
      throw eRem;
    }
    if (parRemovido && lotRem.date) { try { rebuildHistoriesFrom_(ssRem, lotRem.date); } catch (eRbRem) { console.warn('Rebuild remover aporte: ' + eRbRem.message); } }
    try { CacheService.getScriptCache().remove(chaveCache597_(APP.CACHE.AUTO_STATUS)); } catch (eCacheRem) {}
    return comLedgerAtual_(ssRem, { success: true, message: 'Aporte removido do empréstimo.' + (btcDevolvido211 > 0 ? ' ' + btcDevolvido211.toFixed(8) + ' BTC (restante do lote) voltou às movimentações.' : ''), btcDevolvido: btcDevolvido211, aaveLoan: getAaveLoan_(true), aaveHistory: lerHistoricoAave_(), aavePending: false });
  } finally { lock.releaseLock(); }
}

function clearAaveLoan() {
  exigirDonoWeb_();
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (props_().getProperty('AAVE_SETTLEMENT_PENDING') || props_().getProperty('AAVE_PARTIAL_PENDING')) throw new Error('Há uma liquidação Aave pendente. Cancele ou conclua antes de remover o empréstimo.');
    var loanAtual = getAaveLoan_(true);
    if (loanAtual && (loanAtual.partials || []).length) throw new Error('Empréstimo com liquidação parcial não pode ser removido; liquide o restante ou use o histórico.');
    var ssClear = getSpreadsheet_();
    var rebuildClear = null;
    if (loanAtual) {
      (loanAtual.lots || []).forEach(function (l) { if (l.source === 'supply' && l.date && (!rebuildClear || l.date < rebuildClear)) rebuildClear = l.date; });
      removerParesDoEmprestimoAave_(ssClear, loanAtual);
    }
    props_().deleteProperty(APP.PROPERTIES.AAVE_LOAN);
    props_().deleteProperty('AAVE_SETTLEMENT_PENDING');
    if (rebuildClear) { try { rebuildHistoriesFrom_(ssClear, rebuildClear); } catch (eRbClear) { console.warn('Rebuild clear supply: ' + eRbClear.message); } }
    try { CacheService.getScriptCache().remove(chaveCache597_(APP.CACHE.AUTO_STATUS)); } catch (eCacheC) {}
    return comLedgerAtual_(ssClear, { success: true, message: 'Empréstimo removido.', aaveLoan: null, aaveHistory: lerHistoricoAave_(), aavePending: false });
  } finally { lock.releaseLock(); }
}

/**
 * Restaura pares de supply que ficaram sem empréstimo (ex.: liquidação antiga
 * sem registrar). Não toca em pares de uma liquidação registrada: nesse caso
 * existe uma compra AAVE_SETTLEMENT com a mesma quantidade.
 */
function restaurarParesSupplyOrfaos() {
  exigirDonoWeb_();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) throw new Error('Restauração ocupada no momento. Tente novamente; nada foi alterado.');
  try {
    var ss = getSpreadsheet_();
    if (getAaveLoan_(true)) throw new Error('Há um empréstimo cadastrado. Remova-o pelo Aave para desfazer os pares.');
    var todas = readContributions_(ss);
    var grupos = {};
    todas.forEach(function (c) {
      if (!(c.isSupplyOut || c.isSupplyIn)) return;
      var m = String(c.originRaw || '').match(/#([A-Za-z0-9_-]+)/);
      if (!m) return;
      (grupos[m[1]] = grupos[m[1]] || []).push(c);
    });
    var removidos = 0, preservados = 0, rebuild = null, rowsRemovidas = [], aRemover = [];
    // Pool de BTC já liquidado por investidor: compras da liquidação total
    // (colateral devolvido) + compras fictícias das parciais (parcela vendida).
    // Cada BTC do pool é consumido UMA vez, alocando aos pares em ordem
    // cronológica. Sem isso, a mesma compra era contada para todos os pares
    // (e o filtro por preço excluía a parcial de lotes com preços distintos),
    // fazendo a restauração remover um par já liquidado e devolver o BTC
    // liquidado de novo à carteira (duplicação).
    var poolLiquidado = {};
    todas.forEach(function (c) {
      var o = normalizeOrigin_(c.origin);
      if ((o === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT || o === CONTRIBUTION_ORIGIN.AAVE_PARTIAL) && cleanNumber_(c.quantity) > 0) {
        var invP = String(c.investor || 'Principal');
        (poolLiquidado[invP] = poolLiquidado[invP] || []).push({ date: c.date, row: c.row, restante: cleanNumber_(c.quantity) });
      }
    });
    Object.keys(poolLiquidado).forEach(function (invP) {
      poolLiquidado[invP].sort(function (a, b) { return String(a.date).localeCompare(String(b.date)) || a.row - b.row; });
    });
    var paresOrdenados = Object.keys(grupos).map(function (pid) {
      var rowsP = grupos[pid];
      var outP = rowsP.filter(function (c) { return c.isSupplyOut; })[0];
      return { pid: pid, rows: rowsP, out: outP };
    }).sort(function (a, b) {
      var da = a.out ? String(a.out.date) : '', db = b.out ? String(b.out.date) : '';
      return da.localeCompare(db) || ((a.out ? a.out.row : 0) - (b.out ? b.out.row : 0));
    });
    paresOrdenados.forEach(function (par) {
      var rows = par.rows;
      var out = par.out;
      if (!out) { rows.forEach(function (c) { aRemover.push(c); }); return; }
      var btc = Math.abs(cleanNumber_(out.quantity));
      var invOut = String(out.investor || 'Principal');
      var alocado = 0;
      (poolLiquidado[invOut] || []).forEach(function (compra) {
        if (alocado >= btc - 1e-10) return;
        if (String(compra.date) < String(out.date)) return;
        var usa = Math.min(compra.restante, btc - alocado);
        if (usa > 0) { compra.restante -= usa; alocado += usa; }
      });
      // Qualquer BTC liquidado alocado a este par impede a remoção: remover
      // devolveria à carteira também a parcela já vendida/devolvida pela
      // liquidação. Par parcialmente liquidado é preservado (sem duplicar).
      if (alocado > 1e-8) { preservados++; return; }
      if (!rebuild || out.date < rebuild) rebuild = out.date;
      rows.forEach(function (c) { aRemover.push(c); });
    });
    aRemover.sort(function (a, b) { return b.row - a.row; });
    var sheetDel = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
    aRemover.forEach(function (c) { try { sheetDel.deleteRow(c.row); removidos++; rowsRemovidas.push(c.row); } catch (e) { throw e; } });
    if (rowsRemovidas.length) ajustarFiscalAposRemoverLinhas_(rowsRemovidas);
    // Rebuild pesado (históricos/IRPF) NÃO roda neste request: ele segurava o
    // botão por mais de 60s. Fica marcado como sujo para a próxima edição.
    if (rowsRemovidas.length) {
      try {
        var props = props_();
        props.setProperty('AAVE_HISTORY_DIRTY', '1');
        props.setProperty('IRPF_SHEET_DIRTY', '1');
      } catch (eDirtyOrf) {}
    }
    try { CacheService.getScriptCache().remove(chaveCache597_(APP.CACHE.AUTO_STATUS)); } catch (eCacheOrf) {}
    return comLedgerAtual_(ss, {
      success: true,
      removidos: removidos,
      preservados: preservados,
      message: removidos ? (plural_(removidos, 'linha de supply restaurada', 'linhas de supply restauradas') + '.') : (preservados ? 'Os pares encontrados pertencem a uma liquidação registrada; nada foi alterado.' : 'Nenhum par de supply órfão encontrado.'),
      aaveLoan: getAaveLoan_(),
      aaveHistory: lerHistoricoAave_(),
      aavePending: false
    });
  } finally { lock.releaseLock(); }
}

/**
 * Liquida o empréstimo Aave em UMA operação de servidor.
 *
 * Antes o dashboard chamava addContribution() lote por lote e depois uma venda
 * da dívida. Isso tinha dois problemas graves:
 *  1) a venda da dívida entrava no caixa (caixa fantasma);
 *  2) se falhasse no meio, tentar de novo duplicava as compras.
 *
 * Aqui: valida, grava todas as linhas de uma vez (setValues), usa a origem
 * 'Liquidacao Aave' (que o caixa ignora) e só então remove o empréstimo.
 * A venda da dívida também serve de marca de idempotência: se ela já existe,
 * a operação anterior foi gravada e o retry apenas remove o empréstimo.
 *
 * payload: { date?: 'yyyy-mm-dd', register?: boolean, irpf?: boolean }
 */
function settleAaveLoan(payload) {
  exigirDonoWeb_();
  payload = payload || {};
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var ss = getSpreadsheet_();
    var sheet = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
    if (!sheet) throw new Error('Aba "Aportes" não encontrada. Execute setupProject().');

    var props = props_();
    var loan = getAaveLoan_(true);
    if (!loan) return { success: true, skipped: true, message: 'Sem empréstimo cadastrado.' };
    // 566: par na quantidade suprida original antes de liquidar (o
    // rebuild da liquidação cobre a data do lote/par).
    try { repararParesSupply566_(ss); } catch (eRepSettle566) {}
    if (props_().getProperty('AAVE_PARTIAL_PENDING')) throw new Error('Há uma parcial Aave pendente. Cancele ou conclua antes da liquidação total.');

    var register = payload.register !== false && String(payload.register) !== 'false';
    if (!register) throw new Error('O registro no ledger é obrigatório para liquidar a Aave.');

    var market = getMarketSnapshot_();
    var price = cleanNumber_(market.btcUsd);
    var fxNow = cleanNumber_(market.usdBrl);
    var debt = cleanNumber_(loan.debtUsd);
    if (!(price > 0) || !(fxNow > 0)) throw new Error('Sem cotação do BTC/dólar para liquidar.');
    if (!(debt > 0)) throw new Error('Dívida inválida.');

    // Idempotência: lê o pendente ANTES da data para o retry poder concluir
    // no dia seguinte usando a data original da tentativa.
    var pendenteRaw = props.getProperty('AAVE_SETTLEMENT_PENDING');
    var pendente = null;
    try { pendente = pendenteRaw ? JSON.parse(pendenteRaw) : null; } catch (ePend) { pendente = null; }

    var dateIso = payload.date ? String(payload.date).slice(0, 10) : toIsoDate_(new Date());
    if (pendente && pendente.date) dateIso = String(pendente.date).slice(0, 10);
    if (!aaveDataPassada_(dateIso)) throw new Error('Data de liquidação inválida, inexistente ou futura.');
    // Retroativa é permitida com preço/PTAX/dívida da data (aaveContextoData_).
    if (pendenteRaw && !pendente) return { success: false, message: 'Marcador de liquidação Aave inválido. Verifique as Movimentações.' };
    if (pendente && (!Number(pendente.rows) || Number(pendente.rows) < 1)) return { success: false, message: 'Marcador de liquidação Aave sem linhas. Verifique as Movimentações.' };
    if (pendente && (!Number(pendente.targetRow) || Number(pendente.targetRow) < 2)) return { success: false, message: 'Marcador de liquidação Aave sem linha-alvo. Verifique as Movimentações.' };
    if (pendente) {
      var linhasPend = readContributions_(ss).filter(function (c) {
        return Number(c.row) >= Number(pendente.targetRow) && Number(c.row) < Number(pendente.targetRow) + Number(pendente.rows);
      });
      if (!linhasPend.length) {
        return { success: false, message: 'Liquidação Aave pendente sem linhas no intervalo esperado. Verifique as Movimentações antes de tentar de novo.' };
      } else if (linhasPend.length !== Number(pendente.rows)) {
        return { success: false, message: 'Liquidação Aave pendente incompleta (' + linhasPend.length + '/' + pendente.rows + ' linhas). Verifique as Movimentações antes de tentar de novo.' };
      } else {
        var debtPendente = cleanNumber_(pendente.debt);
        if (String(pendente.date) !== dateIso || (!!pendente.irpf !== (payload.irpf === true || String(payload.irpf) === 'true'))) {
          return { success: false, message: 'Há uma liquidação Aave pendente com outros valores. Esperado: data ' + pendente.date + ', dívida ' + formatMoney_(cleanNumber_(pendente.debt), 'USD') + ', IRPF ' + (pendente.irpf ? 'sim' : 'não') + '.' };
        }
        var somaVendasPend = linhasPend.filter(function (c) { return c.origin === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT && cleanNumber_(c.amountUsd) < 0; })
          .reduce(function (s2, c) { return s2 + Math.abs(cleanNumber_(c.amountUsd)); }, 0);
        var esperadoPend = cleanNumber_(pendente.proceeds) > 0 ? cleanNumber_(pendente.proceeds) : debtPendente;
        if (Math.abs(somaVendasPend - esperadoPend) >= 0.05) {
          return { success: false, message: 'As vendas pendentes não fecham com a dívida (esperado ' + formatMoney_(esperadoPend, 'USD') + '; encontrado ' + formatMoney_(somaVendasPend, 'USD') + '). Verifique as Movimentações.' };
        }
        var positivasPend = linhasPend.filter(function (c) { return c.origin === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT && cleanNumber_(c.amountUsd) > 0; });
        var btcPosPend = positivasPend.reduce(function (s2, c) { return s2 + cleanNumber_(c.quantity); }, 0);
        var usdPosPend = positivasPend.reduce(function (s2, c) { return s2 + cleanNumber_(c.amountUsd); }, 0);
        if (Math.abs(btcPosPend - cleanNumber_(pendente.lotsBtc)) > 1e-8 || Math.abs(usdPosPend - cleanNumber_(pendente.lotsUsd)) >= 0.05) {
          return { success: false, message: 'As compras do bloco pendente não conferem com a tentativa original (esperado ' + formatMoney_(cleanNumber_(pendente.lotsUsd), 'USD') + ' / ' + cleanNumber_(pendente.lotsBtc).toFixed(8) + ' BTC; encontrado ' + formatMoney_(usdPosPend, 'USD') + ' / ' + btcPosPend.toFixed(8) + ' BTC). Verifique as Movimentações.' };
        }
        var rowsHashAtual = JSON.stringify(linhasPend.map(function (c) { return [c.date, cleanNumber_(c.amountUsd), cleanNumber_(c.priceUsd), cleanNumber_(c.quantity), c.investor, c.origin, cleanNumber_(c.usdBrl)]; }));
        if (!pendente.rowsHash || rowsHashAtual !== pendente.rowsHash) {
          return { success: false, message: 'As linhas pendentes mudaram (data/investidor/valor). A tentativa original não pode ser concluída com segurança.' };
        }
        if (pendente.irpf) {
          var marcadasEx = lerIrpfFlag_();
          for (var ei = 0; ei < Number(pendente.rows); ei++) {
            var linhaEx = Number(pendente.targetRow) + ei;
            if (linhaEx >= 2 && marcadasEx.indexOf(linhaEx) < 0) marcadasEx.push(linhaEx);
          }
          salvarIrpfFlag_(marcadasEx);
        }
        try { rebuildHistoriesFrom_(ss, pendente.earliest || dateIso); } catch (eRb) {
          return { success: false, message: 'Liquidação gravada, mas o rebuild falhou. Tente novamente: ' + eRb.message };
        }
        try { if (pendente.irpf || irpfTemDados_()) rebuildIrpfSheet_(ss); } catch (eIrpfEx) {
          return { success: false, message: 'Liquidação gravada, mas o IRPF falhou. Tente novamente: ' + eIrpfEx.message };
        }
        // Retry de uma liquidação pendente TAMBÉM precisa gravar o ciclo.
        // Sem isso, o empréstimo seria apagado e o histórico se perderia.
        try {
          var pricePend = cleanNumber_(pendente.price);
          if (!(pricePend > 0)) {
            try {
              var diarioPend = readDailyHistory_(ss) || [];
              for (var di = diarioPend.length - 1; di >= 0; di--) {
                if (String(diarioPend[di].date) <= String(pendente.date) && cleanNumber_(diarioPend[di].btcPrice) > 0) { pricePend = cleanNumber_(diarioPend[di].btcPrice); break; }
              }
            } catch (eDiarioPend) {}
          }
          if (!(pricePend > 0)) pricePend = price;
          registrarCicloAave_(loan, { dateIso: dateIso, price: pricePend, debt: debtPendente, fx: cleanNumber_(pendente.fx) || fxNow, saleQty: cleanNumber_(pendente.saleQty), proceeds: cleanNumber_(pendente.proceeds), shortfall: cleanNumber_(pendente.shortfall) });
        } catch (eHistPend) {
          return { success: false, message: 'Liquidação já gravada, mas o histórico Aave falhou. O empréstimo foi mantido; tente novamente: ' + eHistPend.message };
        }
        props.deleteProperty(APP.PROPERTIES.AAVE_LOAN);
        props.deleteProperty('AAVE_SETTLEMENT_PENDING');
        try { CacheService.getScriptCache().remove(chaveCache597_(APP.CACHE.AUTO_STATUS)); } catch (eCacheP) {}
        return comLedgerAtual_(ss, { success: true, already: true, message: 'Liquidação já registrada; pós-processamento concluído.', aaveLoan: null, aaveHistory: lerHistoricoAave_(), aavePending: false });
      }
    }

    if (!pendente) {
      var ctxTotal = aaveContextoData_(loan, dateIso);
      price = ctxTotal.priceMarket;
      fxNow = ctxTotal.fx;
      debt = ctxTotal.debt;
      if (!(price > 0) || !(fxNow > 0)) throw new Error('Sem cotação do BTC/dólar para liquidar.');
      if (!(debt > 0)) throw new Error('Dívida inválida na data da liquidação.');
    }

    var investorPadrao = String(loan.investor || 'Principal').trim().slice(0, 50) || 'Principal';
    var lots = (loan.lots || []).filter(function (l) {
      return cleanNumber_(l.btc) > 0 && (cleanNumber_(l.usd) > 0 || cleanNumber_(l.price) > 0);
    });
    if (!lots.length) throw new Error('O empréstimo não tem lotes de colateral para registrar.');

    var rows = [], meta = [], totalBtc = 0, earliest = dateIso;
    lots.forEach(function (l) {
      var btc = cleanNumber_(l.btc);
      var usd = cleanNumber_(l.usd) > 0 ? cleanNumber_(l.usd) : btc * cleanNumber_(l.price);
      if (!(btc > 0) || !(usd > 0)) return;
      var lotDate = l.date ? String(l.date).slice(0, 10) : dateIso;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(lotDate)) lotDate = dateIso;
      if (lotDate < earliest) earliest = lotDate;
      // Mesmo método da parcial: supply pelo PM BRL/USD do lote (sem o par),
      // novo pela PTAX do lote — nunca PTAX crua para supply sem carimbo.
      var fxDia = fxCustoLoteAave_(l, (l.source || 'novo') === 'supply' ? readContributions_(ss) : []);
      if (!(fxDia > 0)) throw new Error('Câmbio histórico do lote de ' + lotDate + ' indisponível. Corrija/complete a PTAX antes de liquidar; não usamos o câmbio de hoje no custo.');
      var priceUsd = usd / btc;
      var investor = String(l.investor || investorPadrao).trim().slice(0, 50) || investorPadrao;
      // Marca a origem do lote (#supply/#novo) como na parcial: sem a marca,
      // o cálculo de fluxo/compras tinha de inferir o crédito de supply e
      // duplicava o colateral de saldo existente no bruto/conversão.
      // A compra de retorno é datada na LIQUIDAÇÃO (o BTC volta à posição
      // comum nesse dia), não na data do lote: datar no lote fazia o
      // histórico diário e o fiscal enxergarem o BTC de volta meses
      // antes de ele sair da Aave. Custo/câmbio continuam os do lote.
      rows.push([fromIsoDate_(dateIso), 'BTC', usd, priceUsd, priceUsd * fxDia, btc, investor, CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT + ((l.source || 'novo') === 'supply' ? '#supply' : '#novo'), fxDia]);
      meta.push({ date: dateIso, amountUsd: usd, quantity: btc, investor: investor, origin: CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT, source: l.source || 'novo' });
      totalBtc += btc;
    });
    if (!rows.length) throw new Error('Nenhum lote válido para registrar.');

    // Empréstimo submerso (dívida > colateral): vende todo o colateral e
    // registra a falta paga fora dele, em vez de bloquear a liquidação.
    var saleQtyBruta = debt / price;
    var saleQty = Math.min(totalBtc, saleQtyBruta);
    var proceeds = Math.round(saleQty * price * 100) / 100;
    var shortfallUsd = Math.max(0, Math.round((debt - proceeds) * 100) / 100);
    // A venda da dívida é rateada entre os investidores dos lotes de colateral,
    // proporcional ao BTC de cada um. Sem isso, um investidor só recebia toda a
    // venda e a liquidação podia bloquear por saldo.
    var grupos = {};
    meta.forEach(function (m) {
      if (m.quantity <= 0) return;
      var inv = m.investor;
      if (!grupos[inv]) grupos[inv] = { btc: 0 };
      grupos[inv].btc += m.quantity;
    });
    var chavesInv = Object.keys(grupos);
    var usadoQ = 0, usadoUsd = 0;
    chavesInv.forEach(function (inv, idx) {
      var ultimo = idx === chavesInv.length - 1;
      var share = totalBtc > 0 ? grupos[inv].btc / totalBtc : 0;
      var q = ultimo ? saleQty - usadoQ : Math.round(saleQty * share * 1e8) / 1e8;
      var u = ultimo ? proceeds - usadoUsd : Math.round(proceeds * share * 100) / 100;
      usadoQ += q; usadoUsd += u;
      rows.push([fromIsoDate_(dateIso), 'BTC', -u, price, price * fxNow, -q, inv, CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT, fxNow]);
      meta.push({ date: dateIso, amountUsd: -u, quantity: -q, investor: inv, origin: CONTRIBUTION_ORIGIN.AAVE_PARTIAL });
    });

    // Valida a posição resultante antes de escrever qualquer coisa.
    var targetRow = sheet.getLastRow() + 1;
    var candidate = readContributions_(ss).slice();
    meta.forEach(function (m, i) {
      candidate.push({
        row: targetRow + i, date: m.date, amountUsd: m.amountUsd, quantity: m.quantity,
        investor: m.investor, origin: m.origin, isAdjustment: false, isCoinAdjustment: false
      });
    });
    validateLedgerBalances_(candidate);

    // 209: quitação atômica. Snapshot do que a mutação toca (linhas do
    // ledger, marcações fiscais, histórico Aave e o empréstimo) ANTES de
    // gravar; qualquer falha depois da gravação desfaz tudo na mesma
    // operação (rollback), em vez de deixar empréstimo ativo + linhas de
    // liquidação convivendo (equity contada duas vezes). O marcador
    // pendente só sobrevive se o próprio rollback falhar — aí o retry
    // conclui pelo caminho pendente e a tela não soma a equity.
    var histSheet209 = ss.getSheetByName(APP.SHEETS.AAVE_HISTORY);
    var snap209 = {
      loanRaw: props.getProperty(APP.PROPERTIES.AAVE_LOAN),
      irpfFlag: lerIrpfFlag_(),
      histLastRow: histSheet209 ? histSheet209.getLastRow() : 0,
      irpfAntes: irpfTemDados_()
    };
    var rollback209_ = function () {
      var errosRb = [];
      try {
        var valsRb = sheet.getRange(targetRow, 1, rows.length, FX_COLUMN).getValues();
        var todasSettle = valsRb.every(function (r) { return !r[0] || normalizeOrigin_(r[7]) === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT; });
        if (!todasSettle) throw new Error('linhas da liquidação não conferem para rollback');
        for (var rb = rows.length - 1; rb >= 0; rb--) { if (valsRb[rb][0]) sheet.deleteRow(targetRow + rb); }
      } catch (eRbLinhas) { errosRb.push('linhas: ' + eRbLinhas.message); }
      try { salvarIrpfFlag_(snap209.irpfFlag); } catch (eRbFlag) { errosRb.push('fiscal: ' + eRbFlag.message); }
      try {
        if (histSheet209) { var lrRb = histSheet209.getLastRow(); for (var rh = lrRb; rh > snap209.histLastRow; rh--) histSheet209.deleteRow(rh); }
      } catch (eRbHist) { errosRb.push('histórico: ' + eRbHist.message); }
      try { rebuildHistoriesFrom_(ss, earliest); } catch (eRbRebuild) { errosRb.push('rebuild: ' + eRbRebuild.message); }
      try { if (snap209.irpfAntes || irpfTemDados_()) rebuildIrpfSheet_(ss); } catch (eRbIrpf) { errosRb.push('IRPF: ' + eRbIrpf.message); }
      try { if (snap209.loanRaw) props.setProperty(APP.PROPERTIES.AAVE_LOAN, snap209.loanRaw); } catch (eRbLoan) { errosRb.push('empréstimo: ' + eRbLoan.message); }
      if (!errosRb.length) { try { props.deleteProperty('AAVE_SETTLEMENT_PENDING'); } catch (eRbPend) {} }
      return errosRb;
    };

    // Marca a tentativa antes de gravar. Se falhar no meio, o retry sabe que
    // estas vendas são desta liquidação e completa IRPF/rebuild/remoção.
    var lotsBtcPend = meta.filter(function (m) { return m.quantity > 0; }).reduce(function (s2, m) { return s2 + m.quantity; }, 0);
    var lotsUsdPend = meta.filter(function (m) { return m.quantity > 0; }).reduce(function (s2, m) { return s2 + Math.abs(m.amountUsd); }, 0);
    var rowsHashPend = JSON.stringify(rows.map(function (r) { return [toIsoDate_(r[0]), Number(r[2]), Number(r[3]), Number(r[5]), String(r[6]), normalizeOrigin_(r[7]), Number(r[8])]; }));
    props.setProperty('AAVE_SETTLEMENT_PENDING', JSON.stringify({
      date: dateIso, debt: debt, proceeds: proceeds, shortfall: shortfallUsd, saleQty: saleQty, price: price, fx: fxNow, targetRow: targetRow, rows: rows.length, earliest: earliest,
      irpf: !!(payload.irpf === true || String(payload.irpf) === 'true'), lotsBtc: lotsBtcPend, lotsUsd: lotsUsdPend, rowsHash: rowsHashPend
    }));

    try {
    // Gravação atômica: todas as linhas de uma vez.
    sheet.getRange(targetRow, 1, rows.length, FX_COLUMN).setValues(rows);
    try { var seqBase = Date.now(); for (var rSeq = 0; rSeq < rows.length; rSeq++) sheet.getRange(targetRow + rSeq, CREATED_COLUMN).setValue(new Date(seqBase + rSeq)); } catch (eSeq) {}
    for (var i = 0; i < rows.length; i++) formatContributionRow_(sheet, targetRow + i);

    var irpfAntes = irpfTemDados_();
    if (payload.irpf === true || String(payload.irpf) === 'true') {
      var marcadas = lerIrpfFlag_();
      for (var j = 0; j < rows.length; j++) {
        // Compra de retorno de colateral de SALDO EXISTENTE não é compra
        // fiscal nova (o BTC já foi declarado na compra original); marcar
        // duplicava o BTC declarado no caderno. Marca a venda e as compras
        // de saldo novo.
        var ehRetornoSupply = cleanNumber_(rows[j][2]) > 0 && meta[j] && meta[j].source === 'supply';
        if (ehRetornoSupply) continue;
        var linha = targetRow + j;
        if (marcadas.indexOf(linha) < 0) marcadas.push(linha);
      }
      salvarIrpfFlag_(marcadas);
    }

    // 209: rebuild, IRPF e histórico fazem parte da mesma operação —
    // falha em qualquer um cai no rollback abaixo (nada fica gravado).
    rebuildHistoriesFrom_(ss, earliest);
    if (irpfAntes || irpfTemDados_()) rebuildIrpfSheet_(ss);
    try { reconcileCash_(ss, market); } catch (eCashRec) { console.warn('Reconciliação de caixa: ' + eCashRec.message); }
    // Grava o ciclo ANTES de apagar o empréstimo (a chave é
    // determinística para o retry não duplicar).
    registrarCicloAave_(loan, { dateIso: dateIso, price: price, debt: debt, fx: fxNow, saleQty: saleQty, proceeds: proceeds, shortfall: shortfallUsd });
    props.deleteProperty(APP.PROPERTIES.AAVE_LOAN);
    props.deleteProperty('AAVE_SETTLEMENT_PENDING');
    } catch (eMut209) {
      var errosRollback209 = rollback209_();
      if (errosRollback209.length) {
        return { success: false, aavePending: true, message: 'A liquidação falhou (' + eMut209.message + ') e o rollback não concluiu (' + errosRollback209.join(' | ') + '). O marcador pendente foi mantido: tente novamente para concluir sem duplicar.' };
      }
      throw new Error('Liquidação não concluída: ' + eMut209.message + ' Nada foi alterado (rollback concluído); tente novamente.');
    }
    try { CacheService.getScriptCache().remove(chaveCache597_(APP.CACHE.AUTO_STATUS)); } catch (eCacheS) {}
    return comLedgerAtual_(ss, {
      success: true,
      message: 'Dívida quitada: ' + plural_(rows.length, 'movimentação registrada', 'movimentações registradas') + '.' + (shortfallUsd > 0.005 ? ' O colateral não cobriu toda a dívida: faltaram US$ ' + shortfallUsd.toFixed(2) + ' pagos fora do colateral (equity negativa no histórico).' : ''),
      rows: rows.length,
      aaveLoan: null,
      aaveHistory: lerHistoricoAave_(),
      aavePending: false
    });
  } finally {
    lock.releaseLock();
  }
}

/** Cancela uma liquidação Aave pendente (total ou parcial) com segurança. */
function cancelarAavePendente() {
  exigirDonoWeb_();
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var props = props_();
    var ss = getSpreadsheet_();
    var sheet = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
    var loan = getAaveLoan_(true);
    var parcialRaw = props.getProperty('AAVE_PARTIAL_PENDING');
    if (parcialRaw) {
      var pp;
      try { pp = JSON.parse(parcialRaw); } catch (ePpJson) { throw new Error('Marcador de parcial pendente corrompido. Não removi o bloqueio para evitar duplicar a venda; confira as Movimentações e o suporte.'); }
      var temParcial = ((loan && loan.partials) || []).some(function (p) { return p.id === pp.id; });
      var parcialAplicada = temParcial;
      if (temParcial) {
        try {
          registrarParcialAave_(loan, ((loan.partials || []).filter(function (p) { return p.id === pp.id; })[0]));
          rebuildHistoriesFrom_(ss, pp.date);
          if (pp.irpf || irpfTemDados_()) rebuildIrpfSheet_(ss);
        } catch (eFimP) { throw new Error('Parcial já aplicada, mas o pós-processamento falhou: ' + eFimP.message); }
      } else if (!pp.deleted && sheet && pp.targetRow && pp.rows) {
        var rowsP = sheet.getRange(Number(pp.targetRow), 1, Number(pp.rows), FX_COLUMN).getValues();
        var temLinhasP = rowsP.some(function (r) { return !!r[0]; });
        var todosAave = !temLinhasP || rowsP.every(function (r) { return !r[0] || normalizeOrigin_(r[7]) === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT || normalizeOrigin_(r[7]) === CONTRIBUTION_ORIGIN.AAVE_PARTIAL; });
        if (!todosAave) throw new Error('As linhas do pendente não são todas Aave; não cancelei para não apagar dados errados.');
        var hashP = JSON.stringify(rowsP.map(function (r) { return [String(toIsoDate_(r[0])), Number(r[2]), Number(r[3]), Number(r[5]), String(r[6]), normalizeOrigin_(r[7]), Number(r[8])]; }));
        if (temLinhasP && !pp.rowsHash) throw new Error('Pendente sem assinatura das linhas; não cancelei. Recarregue e tente novamente.');
        if (temLinhasP && hashP !== pp.rowsHash) throw new Error('As linhas mudaram desde o pendente; não cancelei para não apagar o bloco errado.');
        if (temLinhasP) {
          for (var i = rowsP.length - 1; i >= 0; i--) sheet.deleteRow(Number(pp.targetRow) + i);
          ajustarFiscalAposRemoverLinhas_(rowsP.map(function (_, i) { return Number(pp.targetRow) + i; }));
        }
        pp.deleted = true; props.setProperty('AAVE_PARTIAL_PENDING', JSON.stringify(pp));
      }
      try { rebuildHistoriesFrom_(ss, pp.date); } catch (eRbPend) { throw new Error('Linhas removidas, mas o rebuild dos históricos falhou. O pendente foi mantido: ' + eRbPend.message); }
      try { if (pp.irpf || irpfTemDados_()) rebuildIrpfSheet_(ss); } catch (eIrpfPend) { throw new Error('Históricos refeitos, mas a aba IRPF falhou. O pendente foi mantido: ' + eIrpfPend.message); }
      props.deleteProperty('AAVE_PARTIAL_PENDING');
      try { CacheService.getScriptCache().remove(chaveCache597_(APP.CACHE.AUTO_STATUS)); } catch (eC) {}
      return comLedgerAtual_(ss, { success: true, message: parcialAplicada ? 'Parcial já aplicada; pós-processamento e histórico concluídos.' : 'Parcial pendente cancelada e históricos reconstruídos.', aaveLoan: getAaveLoan_(), aaveHistory: lerHistoricoAave_(), aavePending: false });
    }
    var totalRaw = props.getProperty('AAVE_SETTLEMENT_PENDING');
    if (totalRaw) {
      var tp;
      try { tp = JSON.parse(totalRaw); } catch (eTpJson) { throw new Error('Marcador de liquidação pendente corrompido. Não removi o bloqueio para evitar duplicar a venda; confira as Movimentações e o suporte.'); }
      if (!tp.deleted && sheet && tp.targetRow && tp.rows) {
        var rowsT = sheet.getRange(Number(tp.targetRow), 1, Number(tp.rows), FX_COLUMN).getValues();
        var temLinhasT = rowsT.some(function (r) { return !!r[0]; });
        var todosAaveT = !temLinhasT || rowsT.every(function (r) { return !r[0] || normalizeOrigin_(r[7]) === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT; });
        if (!todosAaveT) throw new Error('As linhas do pendente não são todas Aave; não cancelei para não apagar dados errados.');
        var hashT = JSON.stringify(rowsT.map(function (r) { return [String(toIsoDate_(r[0])), Number(r[2]), Number(r[3]), Number(r[5]), String(r[6]), normalizeOrigin_(r[7]), Number(r[8])]; }));
        if (temLinhasT && !tp.rowsHash) throw new Error('Pendente sem assinatura das linhas; não cancelei. Recarregue e tente novamente.');
        if (temLinhasT && hashT !== tp.rowsHash) throw new Error('As linhas mudaram desde o pendente; não cancelei para não apagar o bloco errado.');
        if (temLinhasT) {
          for (var j = rowsT.length - 1; j >= 0; j--) sheet.deleteRow(Number(tp.targetRow) + j);
          ajustarFiscalAposRemoverLinhas_(rowsT.map(function (_, j) { return Number(tp.targetRow) + j; }));
        }
        tp.deleted = true; props.setProperty('AAVE_SETTLEMENT_PENDING', JSON.stringify(tp));
      }
      try { rebuildHistoriesFrom_(ss, tp.earliest || toIsoDate_(new Date())); } catch (eRbT) { throw new Error('Linhas removidas, mas o rebuild dos históricos falhou. O pendente foi mantido: ' + eRbT.message); }
      try { if (tp.irpf || irpfTemDados_()) rebuildIrpfSheet_(ss); } catch (eIrpfT) { throw new Error('Históricos refeitos, mas a aba IRPF falhou. O pendente foi mantido: ' + eIrpfT.message); }
      props.deleteProperty('AAVE_SETTLEMENT_PENDING');
      try { CacheService.getScriptCache().remove(chaveCache597_(APP.CACHE.AUTO_STATUS)); } catch (eCT) {}
      return comLedgerAtual_(ss, { success: true, message: 'Liquidação pendente cancelada e históricos reconstruídos.', aaveLoan: loan, aaveHistory: lerHistoricoAave_(), aavePending: false });
    }
    return { success: true, skipped: true, message: 'Nenhuma liquidação pendente.' };
  } finally { lock.releaseLock(); }
}

/**
 * Contexto de uma liquidação Aave numa data: preço do BTC, PTAX e dívida
 * DAQUELA data. Hoje: cotações atuais. Retroativa: fechamento histórico do
 * BTC, PTAX da data e dívida reconstruída desfazendo os juros compostos
 * entre a data e hoje pela taxa do empréstimo — nunca preço/câmbio de hoje
 * numa data passada. Bloqueia quando há lote ou parcial posterior à data
 * (a reconstrução não seria fiel) com erro claro.
 */

/**
 * 192: exclui um ciclo Aave ENCERRADO inteiro (desfazer cadastro/liquidação
 * equivocados sem restaurar backup completo). Segurança:
 *  - só o ciclo encerrado MAIS RECENTE (Total mais novo) pode ser excluído;
 *  - sem liquidação pendente;
 *  - as linhas do ledger do ciclo são casadas por investidor/data/origem e
 *    as somas precisam fechar com o retrato do histórico (parciais e parcela
 *    final) e com o colateral de saldo existente (pares de supply);
 *  - o ledger candidato (sem as linhas do ciclo) precisa passar na
 *    validação cronológica de saldo antes de qualquer exclusão;
 *  - linhas individuais continuam não editáveis: só o ciclo inteiro sai.
 * Remove: linhas de histórico do segmento, linhas Aave parcial/Liquidação
 * do ciclo e os pares de supply do colateral; depois rebuild completo.
 * A tela cria um backup pontual validado antes de chamar esta função.
 */
function excluirCicloAaveEncerrado(payload) {
  exigirDonoWeb_();
  payload = payload || {};
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (props_().getProperty('AAVE_SETTLEMENT_PENDING') || props_().getProperty('AAVE_PARTIAL_PENDING')) throw new Error('Há uma liquidação Aave pendente. Cancele ou conclua antes de excluir um ciclo.');
    var ss = getSpreadsheet_();
    var sheet = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
    var histSheet = ss.getSheetByName(APP.SHEETS.AAVE_HISTORY);
    if (!sheet || !histSheet) throw new Error('Abas do Satoshi Ledger não encontradas.');
    var hist = lerHistoricoAave_();
    var alvoRow = Number(payload.row) || 0;
    var alvo = hist.filter(function (h) { return Number(h.row) === alvoRow; })[0];
    // 193: a linha pode ter mudado entre a tela e o servidor (outra
    // exclusão/rebuild). Identifica pelo Ciclo UID ou por
    // liquidação+investidor+colateral antes de desistir.
    if (!alvo && payload.cicloUid) alvo = hist.filter(function (h) { return String(h.cicloUid || '') === String(payload.cicloUid); })[0];
    if (!alvo && payload.liquidadoEm) alvo = hist.filter(function (h) { return String(h.tipo || '') !== 'Parcial' && String(h.liquidadoEm || '') === String(payload.liquidadoEm) && String(h.investor || 'Principal') === String(payload.investor || 'Principal') && Math.abs(cleanNumber_(h.btcTotal) - cleanNumber_(payload.btcTotal)) < 1e-8; })[0];
    if (!alvo) throw new Error('Ciclo não encontrado no histórico. Recarregue o histórico e tente de novo.');
    alvoRow = Number(alvo.row);
    if (String(alvo.tipo || '') === 'Parcial') throw new Error('Só um ciclo encerrado (linha Total) pode ser excluído.');
    var totalMaisRecente = hist.filter(function (h) { return String(h.tipo || '') !== 'Parcial'; }).sort(function (a, b) { return String(b.liquidadoEm || '').localeCompare(String(a.liquidadoEm || '')) || (Number(b.row) || 0) - (Number(a.row) || 0); })[0];
    if (!totalMaisRecente || Number(totalMaisRecente.row) !== alvoRow) throw new Error('Só o ciclo encerrado mais recente pode ser excluído, para não quebrar os ciclos seguintes. Exclua do mais novo para o mais antigo.');
    var seg = String(alvo._seg || '');
    var segmento = hist.filter(function (h) { return String(h._seg || '') === seg; });
    if (!segmento.length) throw new Error('Segmento do ciclo não identificado.');
    var contribs = readContributions_(ss);
    var remover = {}; // row -> true
    var paresRemover = [];
    var earliest = String(alvo.abertoEm || alvo.liquidadoEm || '');
    var tolUsd = function (v) { return Math.max(0.05, Math.abs(v) * 0.001); };
    var totaisSeg = segmento.filter(function (h) { return String(h.tipo || '') !== 'Parcial'; });
    // 211: escopo por CICLO (blocos contíguos de linhas), nunca por
    // investidor+data soltos. Dois ciclos do mesmo investidor
    // liquidados no mesmo dia — ou um empréstimo ativo com par de
    // supply na mesma data — misturavam as linhas e o validador
    // divergia, bloqueando a exclusão do ciclo certo. Parcial e
    // liquidação gravam blocos contíguos (compras…venda); cada bloco
    // é consumido uma única vez, na ordem dos ciclos.
    function blocos211_(origin211) {
      var linhas211 = contribs.filter(function (c) { return c.origin === origin211; }).sort(function (a, b) { return Number(a.row) - Number(b.row); });
      var blocos = [], atual211 = null, prev211 = null;
      linhas211.forEach(function (c) {
        var novaCompra211 = prev211 && cleanNumber_(prev211.amountUsd) < 0 && cleanNumber_(c.amountUsd) > 0;
        if (!atual211 || Number(c.row) !== atual211.fim + 1 || String(c.date || '') !== atual211.date || novaCompra211) {
          atual211 = { ini: Number(c.row), fim: Number(c.row), date: String(c.date || ''), rows: [], usado: false };
          blocos.push(atual211);
        }
        atual211.fim = Number(c.row); atual211.rows.push(c); prev211 = c;
      });
      return blocos;
    }
    function somasBloco211_(bloco211, inv211) {
      var vendaUsd211 = 0, vendaQ211 = 0, compraQ211 = 0;
      bloco211.rows.forEach(function (c) {
        if (String(c.investor || 'Principal') !== inv211) return;
        if (cleanNumber_(c.amountUsd) < 0) vendaUsd211 += Math.abs(cleanNumber_(c.amountUsd));
        if (cleanNumber_(c.quantity) < 0) vendaQ211 += Math.abs(cleanNumber_(c.quantity));
        if (cleanNumber_(c.quantity) > 0) compraQ211 += cleanNumber_(c.quantity);
      });
      return { vendaUsd: vendaUsd211, vendaQ: vendaQ211, compraQ: compraQ211 };
    }
    var blocosParc211 = blocos211_(CONTRIBUTION_ORIGIN.AAVE_PARTIAL);
    var blocosTotal211 = blocos211_(CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT);
    var segs211 = {};
    hist.forEach(function (h) { var k211 = String(h._seg || ''); (segs211[k211] = segs211[k211] || []).push(h); });
    var ordemSegs211 = Object.keys(segs211).map(function (k211) {
      var tot211 = segs211[k211].filter(function (h) { return String(h.tipo || '') !== 'Parcial'; })[0];
      return { seg: k211, tot: tot211, rows: segs211[k211] };
    }).filter(function (x) { return x.tot; }).sort(function (a, b) { return String(a.tot.liquidadoEm || '').localeCompare(String(b.tot.liquidadoEm || '')) || (Number(a.tot.row) || 0) - (Number(b.tot.row) || 0); });
    var assign211 = {}, prevFim211 = 0;
    ordemSegs211.forEach(function (sg211) {
      var totais211 = sg211.rows.filter(function (h) { return String(h.tipo || '') !== 'Parcial'; });
      var parcSeg211 = [];
      totais211.forEach(function (t211) {
        var inv211 = String(t211.investor || 'Principal');
        sg211.rows.filter(function (h) { return String(h.tipo || '') === 'Parcial' && String(h.investor || 'Principal') === inv211; })
          .sort(function (a, b) { return String(a.liquidadoEm || '').localeCompare(String(b.liquidadoEm || '')) || (Number(a.row) || 0) - (Number(b.row) || 0); })
          .forEach(function (h211) {
            var b211 = blocosParc211.filter(function (b) {
              if (b.usado || b.date !== String(h211.liquidadoEm || '')) return false;
              var s211 = somasBloco211_(b, inv211);
              return Math.abs(s211.vendaUsd - cleanNumber_(h211.valorPago)) <= tolUsd(cleanNumber_(h211.valorPago)) && Math.abs(s211.compraQ - cleanNumber_(h211.btcVendido)) <= 1e-6;
            })[0];
            if (b211) { b211.usado = true; parcSeg211.push({ inv: inv211, bloco: b211, h: h211 }); }
          });
      });
      var blocoTot211 = null, t0_211 = totais211[0];
      blocosTotal211.forEach(function (b) {
        if (blocoTot211 || b.usado || !t0_211 || b.date !== String(t0_211.liquidadoEm || '')) return;
        var ok211 = totais211.every(function (t211) {
          var inv211 = String(t211.investor || 'Principal');
          var espCompra211 = Math.max(0, cleanNumber_(t211.btcTotal) - sg211.rows.filter(function (h) { return String(h.tipo || '') === 'Parcial' && String(h.investor || 'Principal') === inv211; }).reduce(function (a, h) { return a + cleanNumber_(h.btcVendido); }, 0));
          var s211 = somasBloco211_(b, inv211);
          return Math.abs(s211.vendaQ - cleanNumber_(t211.btcVendido)) <= 1e-6 && Math.abs(s211.compraQ - espCompra211) <= 1e-6;
        });
        if (ok211) blocoTot211 = b;
      });
      if (blocoTot211) blocoTot211.usado = true;
      assign211[sg211.seg] = { parc: parcSeg211, total: blocoTot211, prevFim: prevFim211 };
      if (blocoTot211) prevFim211 = blocoTot211.fim;
    });
    var assignAlvo211 = assign211[seg] || { parc: [], total: null, prevFim: 0 };
    totaisSeg.forEach(function (t) {
      var inv = String(t.investor || 'Principal');
      var parciais = segmento.filter(function (h) { return String(h.tipo || '') === 'Parcial' && String(h.investor || 'Principal') === inv; });
      parciais.forEach(function (h) { if (String(h.liquidadoEm || '') < earliest) earliest = String(h.liquidadoEm || ''); });
      var parcCasadas211 = assignAlvo211.parc.filter(function (p) { return p.inv === inv; });
      var linhasParc = [];
      parcCasadas211.forEach(function (p) { p.bloco.rows.forEach(function (c) { if (String(c.investor || 'Principal') === inv) linhasParc.push(c); }); });
      var somaVendaParc = linhasParc.filter(function (c) { return cleanNumber_(c.amountUsd) < 0; }).reduce(function (a, c) { return a + Math.abs(cleanNumber_(c.amountUsd)); }, 0);
      var somaCompraParcQ = linhasParc.filter(function (c) { return cleanNumber_(c.quantity) > 0; }).reduce(function (a, c) { return a + cleanNumber_(c.quantity); }, 0);
      var esperadoVendaParc = parciais.reduce(function (a, h) { return a + cleanNumber_(h.valorPago); }, 0);
      var esperadoCompraParcQ = parciais.reduce(function (a, h) { return a + cleanNumber_(h.btcVendido); }, 0);
      if (parciais.length && (parcCasadas211.length !== parciais.length || Math.abs(somaVendaParc - esperadoVendaParc) > tolUsd(esperadoVendaParc) || Math.abs(somaCompraParcQ - esperadoCompraParcQ) > 1e-6)) {
        throw new Error('As linhas das parciais de ' + inv + ' não fecham com o histórico (vendas ' + somaVendaParc.toFixed(2) + ' × ' + esperadoVendaParc.toFixed(2) + '; compras ' + somaCompraParcQ.toFixed(8) + ' × ' + esperadoCompraParcQ.toFixed(8) + ' BTC). Nada foi excluído; confira as Movimentações ou restaure um backup.');
      }
      linhasParc.forEach(function (c) { remover[c.row] = true; });
      // Linhas da liquidação total: o bloco casado com ESTE ciclo.
      var linhasTotal = assignAlvo211.total ? assignAlvo211.total.rows.filter(function (c) { return String(c.investor || 'Principal') === inv; }) : [];
      var vendaTotalQ = linhasTotal.filter(function (c) { return cleanNumber_(c.quantity) < 0; }).reduce(function (a, c) { return a + Math.abs(cleanNumber_(c.quantity)); }, 0);
      var compraTotalQ = linhasTotal.filter(function (c) { return cleanNumber_(c.quantity) > 0; }).reduce(function (a, c) { return a + cleanNumber_(c.quantity); }, 0);
      var esperadoCompraTotalQ = Math.max(0, cleanNumber_(t.btcTotal) - esperadoCompraParcQ);
      if (!linhasTotal.length || Math.abs(vendaTotalQ - cleanNumber_(t.btcVendido)) > 1e-6 || Math.abs(compraTotalQ - esperadoCompraTotalQ) > 1e-6) {
        throw new Error('As linhas da liquidação total de ' + inv + ' não fecham com o histórico (venda ' + vendaTotalQ.toFixed(8) + ' × ' + cleanNumber_(t.btcVendido).toFixed(8) + '; retorno ' + compraTotalQ.toFixed(8) + ' × ' + esperadoCompraTotalQ.toFixed(8) + ' BTC). Nada foi excluído; confira as Movimentações ou restaure um backup.');
      }
      linhasTotal.forEach(function (c) { remover[c.row] = true; });
      // Pares de supply deste ciclo: janela de linhas entre o bloco de
      // liquidação do ciclo anterior e o bloco deste ciclo — pares de
      // outro ciclo ou de empréstimo ativo ficam fora, mesmo com a
      // mesma data.
      var proprio = cleanNumber_(t.btcProprio);
      if (proprio > 1e-10) {
        var gruposPar = {};
        contribs.forEach(function (c) {
          if (!(c.isSupplyOut || c.isSupplyIn)) return;
          var m = String(c.originRaw || '').match(/#([A-Za-z0-9_-]+)/);
          if (!m) return;
          (gruposPar[m[1]] = gruposPar[m[1]] || []).push(c);
        });
        var pares = Object.keys(gruposPar).map(function (pid) {
          var rowsP = gruposPar[pid];
          var outP = rowsP.filter(function (c) { return c.isSupplyOut; })[0];
          return { pid: pid, rows: rowsP, out: outP };
        }).filter(function (par) {
          return par.out && String(par.out.investor || 'Principal') === inv && Number(par.out.row) > assignAlvo211.prevFim && assignAlvo211.total && Number(par.out.row) < assignAlvo211.total.ini;
        }).sort(function (a, b) { return Number(a.out.row) - Number(b.out.row); });
        // 209: as vendas (parciais + final) reduzem/apagam o par de
        // supply na proporção do saldo existente vendido. O par
        // esperado é o RESTANTE — ciclo com o supply todo vendido tem
        // 0 pares e isso é válido, não divergência.
        var vendidoTotal209 = esperadoCompraParcQ + cleanNumber_(t.btcVendido);
        var shareSupply209 = cleanNumber_(t.btcTotal) > 0 ? proprio / cleanNumber_(t.btcTotal) : 0;
        var restantePar209 = Math.max(0, proprio - vendidoTotal209 * shareSupply209);
        // 224 (D1): o par só é sincronizado nas PARCIAIS (a venda final
        // não sincroniza o par — ele sai junto na exclusão do ciclo).
        // O par esperado é proprio − supply vendido nas parciais; a
        // fórmula antiga subtraía também a venda final e divergia do
        // par real em todo ciclo com parcial + saldo existente.
        var parcPropVendido224 = parciais.reduce(function (a, h) { return a + cleanNumber_(h.btcProprio); }, 0);
        var esperadoPar224 = Math.max(0, proprio - parcPropVendido224);
        // 211: ciclo liquidado ANTES da sincronização do par nas
        // parciais mantém o par na quantidade ORIGINAL do supply;
        // ciclo novo tem o par no restante. Os dois são coerentes
        // (todas as linhas do ciclo saem juntas) — aceitar qualquer
        // um dos dois, nunca um terceiro valor.
        var somaPar = 0, escolhidos = [];
        pares.forEach(function (par) {
          somaPar += Math.abs(cleanNumber_(par.out.quantity));
          escolhidos.push(par);
        });
        if (Math.abs(somaPar - esperadoPar224) > 1e-6 && Math.abs(somaPar - restantePar209) > 1e-6 && Math.abs(somaPar - proprio) > 1e-6) {
          throw new Error('Os pares de supply restantes de ' + inv + ' somam ' + somaPar.toFixed(8) + ' BTC e o saldo existente ainda não vendido do ciclo é ' + esperadoPar224.toFixed(8) + ' BTC (colateral de saldo existente ' + proprio.toFixed(8) + ' BTC). Nada foi excluído; confira as Movimentações ou restaure um backup.');
        }
        escolhidos.forEach(function (par) { paresRemover.push(par.pid); par.rows.forEach(function (c) { remover[c.row] = true; }); });
      }
    });
    var rowsRemover = Object.keys(remover).map(Number).sort(function (a, b) { return b - a; });
    if (!rowsRemover.length) throw new Error('Nenhuma linha do ciclo foi identificada nas Movimentações. Nada foi excluído.');
    // Ledger candidato sem o ciclo precisa fechar cronologicamente.
    var candidato = contribs.filter(function (c) { return !remover[c.row]; });
    validateLedgerBalances_(candidato);
    // Exclusão: movimentações (de baixo para cima), marcações fiscais, histórico.
    rowsRemover.forEach(function (r) { sheet.deleteRow(r); });
    ajustarFiscalAposRemoverLinhas_(rowsRemover);
    var histRows = segmento.map(function (h) { return Number(h.row); }).sort(function (a, b) { return b - a; });
    histRows.forEach(function (r) { histSheet.deleteRow(r); });
    rebuildHistoriesFrom_(ss, earliest || String(alvo.liquidadoEm || ''));
    if (irpfTemDados_()) rebuildIrpfSheet_(ss);
    try { reconcileCash_(ss, getMarketSnapshot_()); } catch (eCash192) { console.warn('Reconciliação de caixa 192: ' + eCash192.message); }
    try { CacheService.getScriptCache().remove(chaveCache597_(APP.CACHE.AUTO_STATUS)); } catch (eCache192) {}
    return comLedgerAtual_(ss, {
      success: true,
      message: 'Ciclo Aave encerrado excluído: ' + plural_(histRows.length, 'linha de histórico', 'linhas de histórico') + ' e ' + plural_(rowsRemover.length, 'movimentação do ciclo removida', 'movimentações do ciclo removidas') + '. Posição, caixa, fiscal e históricos recalculados.',
      aaveLoan: getAaveLoan_(),
      aaveHistory: lerHistoricoAave_(),
      aavePending: false
    });
  } finally {
    lock.releaseLock();
  }
}

function aaveContextoData_(loan, dateIso) {
  var hoje = toIsoDate_(new Date());
  var debtNow = cleanNumber_(loan.debtUsd);
  if (dateIso === hoje) {
    var marketHoje = getMarketSnapshot_();
    return { retro: false, price: cleanNumber_(marketHoje.btcUsd), priceMarket: cleanNumber_(marketHoje.btcUsd), priceDate: hoje, fx: cleanNumber_(marketHoje.usdBrl), debt: debtNow, debtNow: debtNow, fator: 1, dias: 0 };
  }
  var abertura = String(loan.openedAt || '').slice(0, 10);
  (loan.lots || []).forEach(function (l) {
    var d = String(l.date || '').slice(0, 10);
    if (d && (!abertura || d < abertura)) abertura = d;
    if (d && d > dateIso) throw new Error('A liquidação em ' + dateIso + ' é anterior ao aporte de ' + d + ': uma liquidação retroativa só pode usar o colateral que já existia na data. Liquide em ' + d + ' ou depois, liquide hoje, ou corrija a data do aporte se ela estiver errada.');
  });
  (loan.partials || []).forEach(function (p) {
    var d = String(p.date || '').slice(0, 10);
    if (d && d > dateIso) throw new Error('Já existe uma parcial posterior a esta data (' + d + '). A liquidação retroativa precisa ser registrada em ordem cronológica.');
  });
  if (abertura && dateIso < abertura) throw new Error('A data da liquidação não pode ser anterior à abertura do empréstimo (' + abertura + ').');
  var dias = Math.max(0, Math.round((fromIsoDate_(hoje).getTime() - fromIsoDate_(dateIso).getTime()) / 86400000));
  var taxa = Math.max(0, cleanNumber_(loan.rate)) / 100;
  var fator = Math.pow(1 + taxa, dias / 365);
  var debtAt = fator > 0 ? debtNow / fator : debtNow;
  var precoInfo = getBtcPriceForDate(dateIso);
  if (!precoInfo || !precoInfo.ok || !(cleanNumber_(precoInfo.price) > 0)) {
    throw new Error('Preço histórico do BTC indisponível para ' + dateIso + '. A liquidação retroativa não usa o preço de hoje; tente novamente mais tarde.');
  }
  var fxData = cotacaoDolarDoDiaExata_(dateIso);
  if (!(fxData > 0)) throw new Error('PTAX de ' + dateIso + ' indisponível. A liquidação retroativa não usa o câmbio de hoje; tente novamente após a PTAX ser gravada.');
  return { retro: true, price: cleanNumber_(precoInfo.price), priceMarket: cleanNumber_(precoInfo.price), priceDate: String(precoInfo.date || dateIso), fx: fxData, debt: debtAt, debtNow: debtNow, fator: fator, dias: dias };
}

/** Endpoint da tela: contexto retroativo (preço/PTAX/dívida da data) para a prévia. */
function getAaveRetroContext(dateIso) {
  exigirDonoWeb_();
  var iso = String(dateIso || '').slice(0, 10);
  if (!aaveDataPassada_(iso)) return { ok: false, message: 'Data de liquidação inválida, inexistente ou futura.' };
  var loan = getAaveLoan_(true);
  if (!loan) return { ok: false, message: 'Sem empréstimo cadastrado.' };
  try {
    var ctx = aaveContextoData_(loan, iso);
    return { ok: true, retro: ctx.retro, price: ctx.price, priceDate: ctx.priceDate, fx: ctx.fx, debtAtDate: ctx.debt, debtNow: ctx.debtNow, fator: ctx.fator, dias: ctx.dias };
  } catch (eCtx) {
    return { ok: false, message: eCtx.message };
  }
}

/**
 * Liquidação PARCIAL: paga parte da dívida, mantém o colateral e o empréstimo.
 * Se registrar, lança só a venda proporcional ao valor pago (sem compras de
 * colateral). O ciclo continua aberto; o histórico recebe uma linha Parcial.
 */
function settleAaveLoanPartial(payload) {
  exigirDonoWeb_();
  payload = payload || {};
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var ss = getSpreadsheet_();
    var sheet = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
    if (!sheet) throw new Error('Aba "Aportes" não encontrada.');
    var loan = getAaveLoan_(true);
    if (!loan) throw new Error('Sem empréstimo cadastrado.');
    var requestId = String(payload.requestId || '').slice(0, 80) || ('par-' + Utilities.getUuid());
    var existentesParciais = loan.partials || [];
    var jaExiste = existentesParciais.filter(function (p) { return p.id === requestId; })[0];
    if (jaExiste) {
      var dataRetry = payload.date ? String(payload.date).slice(0, 10) : jaExiste.date;
      var valorRetry = (payload.amountUsd === undefined || payload.amountUsd === null || payload.amountUsd === '') ? cleanNumber_(jaExiste.amountUsd) : payloadNumber_(payload.amountUsd, 'Valor a quitar');
      var irpfRetry = payload.irpf === true || String(payload.irpf) === 'true';
      if (dataRetry !== jaExiste.date || Math.abs(valorRetry - cleanNumber_(jaExiste.amountUsd)) > 0.005 || irpfRetry !== !!jaExiste.irpf) {
        throw new Error('Esta parcial já foi registrada com outros valores (data ' + jaExiste.date + ', ' + formatMoney_(cleanNumber_(jaExiste.amountUsd), 'USD') + '). Para registrar outra parcial, reabra o pagamento.');
      }
      try {
        registrarParcialAave_(loan, jaExiste);
        // 566: o par de supply fica na quantidade suprida original; o
        // retry só repara pares encolhidos pelo 211 (idempotente).
        var repRetry566 = repararParesSupply566_(ss);
        if (jaExiste.register) {
          rebuildHistoriesFrom_(ss, repRetry566.desde && repRetry566.desde < jaExiste.date ? repRetry566.desde : jaExiste.date);
          if (jaExiste.irpf || irpfTemDados_()) rebuildIrpfSheet_(ss);
        }
      } catch (eRetryPar) {
        throw new Error('Parcial já gravada, mas o pós-processamento/histórico ainda falha. Tente novamente: ' + eRetryPar.message);
      }
      try {
        var pendAtualRetry = props_().getProperty('AAVE_PARTIAL_PENDING');
        if (!pendAtualRetry) props_().deleteProperty('AAVE_PARTIAL_PENDING');
        else { var pRetry = JSON.parse(pendAtualRetry); if (pRetry && pRetry.id === requestId) props_().deleteProperty('AAVE_PARTIAL_PENDING'); }
      } catch (ePP) {}
      return { success: true, already: true, message: 'Liquidação parcial já registrada.', aaveLoan: loan };
    }
    var debt = cleanNumber_(loan.debtUsd);
    var amount = payloadNumber_(payload.amountUsd, 'Valor a quitar');
    if (!(amount > 0)) throw new Error('Informe o valor parcial a quitar.');
    var registerPayload = payload.register !== false && String(payload.register) !== 'false';
    if (!registerPayload) throw new Error('O registro no ledger é obrigatório para liquidar a Aave.');

    var dateIso = payload.date ? String(payload.date).slice(0, 10) : toIsoDate_(new Date());
    if (!aaveDataPassada_(dateIso)) throw new Error('Data de liquidação inválida, inexistente ou futura.');
    // Retroativa usa preço/PTAX/dívida DA DATA; hoje usa as cotações atuais.
    var ctxParcial = aaveContextoData_(loan, dateIso);
    var debtNaData = ctxParcial.debt;
    if (amount > debtNaData + 1e-6) throw new Error('O valor parcial não pode ser maior que a dívida ' + (ctxParcial.retro ? 'na data (' + formatMoney_(debtNaData, 'USD') + ')' : 'atual') + '.');
    if (amount >= debtNaData - 0.005) throw new Error('Para 100% da dívida, use a liquidação total.');
    var price = ctxParcial.retro ? ctxParcial.price : getAaveWbtcPrice_(ctxParcial.priceMarket);
    var fx = ctxParcial.fx;
    if (!(price > 0) || !(fx > 0)) throw new Error('Sem cotação do BTC/dólar para liquidar.');
    if (props_().getProperty('AAVE_SETTLEMENT_PENDING') || props_().getProperty('AAVE_PARTIAL_PENDING')) throw new Error('Há uma liquidação Aave pendente. Cancele ou conclua o retry antes de fazer uma parcial.');

    var register = payload.register !== false && String(payload.register) !== 'false';
    var irpf = payload.irpf === true || String(payload.irpf) === 'true';
    var borrowed = cleanNumber_(loan.borrowedUsd);
    // Principal EXTINTO é proporcional (borrowed/debt); principal PAGO em
    // dinheiro nunca passa do valor pago. Com dívida < principal (desconto),
    // a fórmula antiga gravava principal pago maior que o pago ("bônus").
    var principalExt = debtNaData > 0 ? Math.min(borrowed, amount * borrowed / debtNaData) : 0;
    var principalPart = Math.min(amount, principalExt);
    var interestPart = Math.max(0, amount - principalPart);
    var btcSold = register ? amount / price : 0;
    var totalColParcial = (loan.lots || []).reduce(function (a, l) { return a + cleanNumber_(l.btc); }, 0);
    if (btcSold > totalColParcial + 1e-8) throw new Error('A parcela venderia mais BTC do que o colateral total (' + btcSold.toFixed(8) + ' > ' + totalColParcial.toFixed(8) + ').');
    if (btcSold >= totalColParcial - 1e-8 && amount < debt - 0.005) throw new Error('A parcela venderia todo o colateral e ainda faltariam US$ ' + (debt - amount).toFixed(2) + ' da dívida. Use a liquidação total (ela registra a falta paga fora do colateral).');
    var propsParcial = props_();
    propsParcial.setProperty('AAVE_PARTIAL_PENDING', JSON.stringify({ id: requestId, date: dateIso, amount: amount, register: register, irpf: irpf }));
    var linhasParcialRows = [];
    var linhasGravadasPar = false;
    try {

    var rows = [], meta = [], targetRow = sheet.getLastRow() + 1, custoSoldBrlTotal = 0;
    var custoFxMap = register ? aaveCustoFxMap_(loan, ss) : {};
    if (register) {
      var grupos = {}, gruposCusto = {}, gruposSupply = {};
      (loan.lots || []).forEach(function (l) {
        var inv = String(l.investor || loan.investor || 'Principal');
        if (!grupos[inv]) grupos[inv] = 0;
        grupos[inv] += cleanNumber_(l.btc);
        gruposCusto[inv] = (gruposCusto[inv] || 0) + (cleanNumber_(l.usd) > 0 ? cleanNumber_(l.usd) : cleanNumber_(l.btc) * cleanNumber_(l.price));
        if (l.source === 'supply') {
          if (!gruposSupply[inv]) gruposSupply[inv] = { btc: 0, custo: 0 };
          gruposSupply[inv].btc += cleanNumber_(l.btc);
          gruposSupply[inv].custo += (cleanNumber_(l.usd) > 0 ? cleanNumber_(l.usd) : cleanNumber_(l.btc) * cleanNumber_(l.price));
        }
      });
      var totalBtc = Object.keys(grupos).reduce(function (a, k) { return a + grupos[k]; }, 0);
      var chaves = Object.keys(grupos);
      if (!chaves.length || !(totalBtc > 0)) throw new Error('Empréstimo sem colateral para ratear a venda.');
      if (btcSold > totalBtc + 1e-8) throw new Error('A venda parcial não pode ser maior que o colateral total.');
      var custoTotal = (loan.lots || []).reduce(function (a, l) {
        return a + (cleanNumber_(l.usd) > 0 ? cleanNumber_(l.usd) : cleanNumber_(l.btc) * cleanNumber_(l.price));
      }, 0);
      var usadoQ = 0, usadoUsd = 0, usadoCusto = 0;
      chaves.forEach(function (inv, idx) {
        var ultimo = idx === chaves.length - 1;
        var share = grupos[inv] / totalBtc;
        var q = ultimo ? btcSold - usadoQ : Math.round(btcSold * share * 1e8) / 1e8;
        var u = ultimo ? amount - usadoUsd : Math.round(amount * share * 100) / 100;
        var c = ultimo ? custoTotal * (btcSold / totalBtc) - usadoCusto : Math.round((gruposCusto[inv] || 0) * (q / grupos[inv]) * 100) / 100;
        usadoQ += q; usadoUsd += u; usadoCusto += c;
        // Compra fictícia só da parcela vendida (custo da Aave) + venda dela.
        // Isso evita consumir BTC antigo do ledger e distorcer PM/fiscal.
        // A compra é separada por origem do colateral (#supply = saldo
        // existente, cujo custo já está no capital alocado; #novo = saldo
        // novo, cujo custo ainda não entrou): sem a separação, o custo da
        // parcela de saldo existente vendida nunca saía do capital alocado.
        if (q > 0) {
          var fxCustoInv = custoFxMap[inv] && custoFxMap[inv].usd > 0 ? custoFxMap[inv].brl / custoFxMap[inv].usd : fx;
          var fracInv = grupos[inv] > 0 ? q / grupos[inv] : 0;
          var supInv = gruposSupply[inv] || { btc: 0, custo: 0 };
          var qSupply = Math.round(supInv.btc * fracInv * 1e8) / 1e8;
          var cSupply = Math.round(supInv.custo * fracInv * 100) / 100;
          if (qSupply > q) qSupply = q;
          if (cSupply > c) cSupply = c;
          var qNovo = Math.round((q - qSupply) * 1e8) / 1e8;
          var cNovo = Math.round((c - cSupply) * 100) / 100;
          // Custo BRL vendido do investidor: uma vez, pelo câmbio de
          // custo dele (supply e novo já estão misturados em c). As
          // linhas antigas somavam com variáveis inexistentes
          // (fxSupplyInv/fxNovoInv) e a parcial com lote supply caía.
          custoSoldBrlTotal += c * fxCustoInv;
          if (qSupply > 0 && cSupply > 0) {
            rows.push([fromIsoDate_(dateIso), 'BTC', cSupply, cSupply / qSupply, (cSupply / qSupply) * fxCustoInv, qSupply, inv, CONTRIBUTION_ORIGIN.AAVE_PARTIAL + '#supply', fxCustoInv]);
            meta.push({ date: dateIso, amountUsd: cSupply, quantity: qSupply, investor: inv, origin: CONTRIBUTION_ORIGIN.AAVE_PARTIAL });
          }
          if (qNovo > 0 && cNovo > 0) {
            rows.push([fromIsoDate_(dateIso), 'BTC', cNovo, cNovo / qNovo, (cNovo / qNovo) * fxCustoInv, qNovo, inv, CONTRIBUTION_ORIGIN.AAVE_PARTIAL + '#novo', fxCustoInv]);
            meta.push({ date: dateIso, amountUsd: cNovo, quantity: qNovo, investor: inv, origin: CONTRIBUTION_ORIGIN.AAVE_PARTIAL });
          }
          if (!(qSupply > 0 && cSupply > 0) && !(qNovo > 0 && cNovo > 0)) {
            rows.push([fromIsoDate_(dateIso), 'BTC', c, c / q, (c / q) * fxCustoInv, q, inv, CONTRIBUTION_ORIGIN.AAVE_PARTIAL, fxCustoInv]);
            meta.push({ date: dateIso, amountUsd: c, quantity: q, investor: inv, origin: CONTRIBUTION_ORIGIN.AAVE_PARTIAL });
          }
        }
        rows.push([fromIsoDate_(dateIso), 'BTC', -u, price, price * fx, -q, inv, CONTRIBUTION_ORIGIN.AAVE_PARTIAL, fx]);
        meta.push({ date: dateIso, amountUsd: -u, quantity: -q, investor: inv, origin: CONTRIBUTION_ORIGIN.AAVE_PARTIAL });
      });
      var candidate = readContributions_(ss).slice();
      meta.forEach(function (m, i) {
        candidate.push({ row: targetRow + i, date: m.date, amountUsd: m.amountUsd, quantity: m.quantity, investor: m.investor, origin: m.origin, isAdjustment: false, isCoinAdjustment: false });
      });
      validateLedgerBalances_(candidate);
      props_().setProperty('AAVE_PARTIAL_PENDING', JSON.stringify({
        id: requestId, date: dateIso, amount: amount, targetRow: targetRow, rows: rows.length, register: register, irpf: irpf
      }));
      var pendAtual = JSON.parse(propsParcial.getProperty('AAVE_PARTIAL_PENDING') || '{}');
      pendAtual.targetRow = targetRow; pendAtual.rows = rows.length;
      pendAtual.rowsHash = JSON.stringify(rows.map(function (r) { return [toIsoDate_(r[0]), Number(r[2]), Number(r[3]), Number(r[5]), String(r[6]), normalizeOrigin_(r[7]), Number(r[8])]; }));
      propsParcial.setProperty('AAVE_PARTIAL_PENDING', JSON.stringify(pendAtual));
      sheet.getRange(targetRow, 1, rows.length, FX_COLUMN).setValues(rows);
      linhasGravadasPar = true;
      linhasParcialRows = rows.map(function (_, iL) { return targetRow + iL; });
    try { var seqBase = Date.now(); for (var rSeq = 0; rSeq < rows.length; rSeq++) sheet.getRange(targetRow + rSeq, CREATED_COLUMN).setValue(new Date(seqBase + rSeq)); } catch (eSeq) {}
      for (var i = 0; i < rows.length; i++) formatContributionRow_(sheet, targetRow + i);
      if (irpf) {
        var marcadas = lerIrpfFlag_();
        for (var j = 0; j < rows.length; j++) {
          var ln = targetRow + j;
          if (marcadas.indexOf(ln) < 0) marcadas.push(ln);
        }
        salvarIrpfFlag_(marcadas);
      }
    }

    } catch (ePreGravPar) { if (!linhasGravadasPar) { try { propsParcial.deleteProperty('AAVE_PARTIAL_PENDING'); } catch (eLimpaPend) {} } throw ePreGravPar; }
    var now = new Date().toISOString();
    var fracVenda = totalBtc > 0 ? btcSold / totalBtc : 0;
    var novosLotes = [], btcPropVend = 0, btcNovoVend = 0, custoPropVend = 0, custoNovoVend = 0, custoSoldTotal = 0;
    (loan.lots || []).forEach(function (l) {
      var b = cleanNumber_(l.btc), u = cleanNumber_(l.usd) > 0 ? cleanNumber_(l.usd) : b * cleanNumber_(l.price);
      if (!(b > 0)) return;
      var vendida = b * fracVenda, custoVend = u * fracVenda;
      var sobra = b - vendida, custoSobra = u - custoVend;
      custoSoldTotal += custoVend;
      if (l.source === 'supply') { btcPropVend += vendida; custoPropVend += custoVend; }
      else { btcNovoVend += vendida; custoNovoVend += custoVend; }
      if (sobra > 1e-10) {
        // Preserva o câmbio carimbado do lote: sem ele, a resposta da
        // parcial divergia da leitura recarregada (carimbada na leitura)
        // e a tela nunca confirmava a atualização (178).
        novosLotes.push({ id: l.id, date: l.date, btc: Math.round(sobra * 1e8) / 1e8, usd: Math.round(custoSobra * 100) / 100, price: l.price, fx: cleanNumber_(l.fx), investor: l.investor, source: l.source, supplyPairId: l.supplyPairId || '', createdAt: l.createdAt || '' });
      }
    });
    var partial = {
      id: requestId, date: dateIso, amountUsd: amount, principalUsd: principalPart, principalExtUsd: principalExt, interestUsd: interestPart,
      btcSold: btcSold, price: price, fx: fx, register: register, irpf: irpf, createdAt: now,
      custoSold: custoSoldTotal, custoSoldBrl: Math.round(custoSoldBrlTotal * 100) / 100, btcProprio: btcPropVend, btcNovo: btcNovoVend, custoProprio: custoPropVend, custoNovo: custoNovoVend,
      retro: !!ctxParcial.retro, debtAtDate: Math.round(debtNaData * 1000000) / 1000000, priceDate: ctxParcial.priceDate || dateIso,
      rows: linhasParcialRows
    };
    var newBorrowed = Math.max(0, borrowed - principalExt);
    // Retroativa: o pago na data também deixa de render juros até hoje.
    var newDebt = Math.max(0, Math.round((debt - amount * ctxParcial.fator) * 1000000) / 1000000);
    var novaCalibrada = Math.max(0, Math.round(((cleanNumber_(loan.debtCalibratedUsd) || debt) - amount * ctxParcial.fator) * 1000000) / 1000000);
    var updated = Object.assign({}, loan, {
      schema: 4, borrowedUsd: newBorrowed, debtUsd: newDebt,
      debtCalibratedUsd: novaCalibrada, debtCalibratedAt: now, lastAccrualAt: now,
      debtSource: 'calibrated', partials: existentesParciais.concat([partial]), lots: novosLotes, updatedAt: now
    });
    var normalized = normalizeAaveLoan_(updated);
    if (!normalized) throw new Error('Empréstimo inválido após a parcial.');
    // Carimba o câmbio dos lotes restantes já na resposta, igual à
    // leitura seguinte: a tela confirma a parcial sem falso alarme.
    carimbarFxLotesAave_(normalized);
    if (normalized.__fxCarimbado) delete normalized.__fxCarimbado;
    props_().setProperty(APP.PROPERTIES.AAVE_LOAN, JSON.stringify(aaveLoanBase_(normalized)));
    try { registrarParcialAave_(normalized, partial); } catch (eHistPar) {
      return { success: false, aavePending: true, message: 'Parcial gravada no empréstimo, mas o histórico falhou. O empréstimo foi mantido; tente novamente: ' + eHistPar.message, aaveLoan: normalized };
    }
    // 566: o par de supply NÃO encolhe na parcial — ele guarda o BTC
    // fora da carteira na quantidade suprida original (o vendido
    // também está fora). Só repara pares encolhidos pelo 211.
    var repPar566 = { desde: '' };
    try { repPar566 = repararParesSupply566_(ss); } catch (eRepPar566) {
      return { success: false, aavePending: true, message: 'Parcial gravada, mas o reparo do par de supply falhou. Tente novamente: ' + eRepPar566.message, aaveLoan: normalized };
    }
    if (register) {
      try { rebuildHistoriesFrom_(ss, repPar566.desde && repPar566.desde < dateIso ? repPar566.desde : dateIso); } catch (eRbP) {
        return { success: false, aavePending: true, message: 'Parcial gravada, mas o rebuild falhou. Tente novamente: ' + eRbP.message, aaveLoan: normalized };
      }
      try { if (irpf || irpfTemDados_()) rebuildIrpfSheet_(ss); } catch (eIrpfP) {
        return { success: false, aavePending: true, message: 'Parcial gravada, mas o IRPF falhou. Tente novamente: ' + eIrpfP.message, aaveLoan: normalized };
      }
    }
    try { props_().deleteProperty('AAVE_PARTIAL_PENDING'); } catch (ePP2) {}
    try { CacheService.getScriptCache().remove(chaveCache597_(APP.CACHE.AUTO_STATUS)); } catch (eCachePar) {}
    return comLedgerAtual_(ss, {
      success: true,
      message: 'Parcial de ' + formatMoney_(amount, 'USD') + ' registrada. Dívida restante: ' + formatMoney_(newDebt, 'USD') + '.',
      aaveLoan: normalized,
      aaveHistory: lerHistoricoAave_(),
      aavePending: false,
      partial: partial
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Alterna "Reportar à Receita" de uma parcial Aave DEPOIS da liquidação.
 * A marca vive nas linhas do ledger da parcial (compras fictícias + venda):
 * marcada, a venda entra nas vendas do mês/fiscal/limite; desmarcada, sai
 * do fiscal/limite e continua no fluxo mensal. A parcial do empréstimo é
 * sincronizada (irpf = alguma venda da parcial marcada).
 */
function alternarReportarParcialAave(payload) {
  exigirDonoWeb_();
  payload = payload || {};
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var ss = getSpreadsheet_();
    var dataParcial = String(payload.date || '').slice(0, 10);
    var investorParcial = String(payload.investor || 'Principal');
    var valorPago = cleanNumber_(payload.valorPago);
    var btcVendido = cleanNumber_(payload.btcVendido);
    var reportar = payload.reportar === true || String(payload.reportar) === 'true';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dataParcial) || !(valorPago > 0) || !(btcVendido > 0)) {
      throw new Error('Parcial inválida para alternar o reporte.');
    }
    var contrib = readContributions_(ss);
    // Caminho exato: parcial nova guarda as linhas gravadas (partial.rows);
    // o evento é o subconjunto dessas linhas do investidor.
    var eventoExato = null;
    var pidExato = String(payload.partialId || '');
    if (pidExato) {
      var loanExato = null;
      try { loanExato = getAaveLoan_(true); } catch (eLoanEx) {}
      var parcialExata = loanExato && (loanExato.partials || []).filter(function (p) { return String(p.id || '') === pidExato; })[0];
      if (parcialExata && Array.isArray(parcialExata.rows) && parcialExata.rows.length) {
        var linhasExatas = contrib.filter(function (c) {
          return parcialExata.rows.indexOf(c.row) >= 0 && String(c.investor || 'Principal') === investorParcial &&
            normalizeOrigin_(c.origin) === CONTRIBUTION_ORIGIN.AAVE_PARTIAL && String(c.date) === dataParcial;
        });
        var vendaExata = linhasExatas.filter(function (c) { return cleanNumber_(c.amountUsd) < 0; })[0];
        if (vendaExata && Math.abs(Math.abs(cleanNumber_(vendaExata.amountUsd)) - valorPago) < 0.02) {
          eventoExato = linhasExatas.map(function (c) { return c.row; });
        }
      }
    }
    // Venda da parcial deste investidor: casa data + valor pago + BTC vendido.
    var venda = contrib.filter(function (c) {
      return normalizeOrigin_(c.origin) === CONTRIBUTION_ORIGIN.AAVE_PARTIAL &&
        String(c.date) === dataParcial &&
        String(c.investor || 'Principal') === investorParcial &&
        cleanNumber_(c.amountUsd) < 0 && cleanNumber_(c.quantity) < 0 &&
        Math.abs(Math.abs(cleanNumber_(c.amountUsd)) - valorPago) < 0.02 &&
        Math.abs(Math.abs(cleanNumber_(c.quantity)) - btcVendido) < 1e-8;
    })[0];
    if (!venda) throw new Error('Venda da parcial não encontrada nas movimentações. Parcial sem registro não tem venda para reportar.');
    // Compras fictícias do mesmo evento: linhas positivas da parcial logo
    // antes da venda, somando o BTC vendido (ou as linhas exatas gravadas).
    var evento = eventoExato && eventoExato.length ? eventoExato.slice() : [venda.row];
    if (!(eventoExato && eventoExato.length)) {
      var somaCompras = 0;
      for (var rAntes = venda.row - 1; rAntes >= Math.max(2, venda.row - 3) && somaCompras < btcVendido - 1e-8; rAntes--) {
        var cand = contrib.filter(function (c) { return c.row === rAntes; })[0];
        if (!cand) break;
        if (normalizeOrigin_(cand.origin) !== CONTRIBUTION_ORIGIN.AAVE_PARTIAL) break;
        if (String(cand.date) !== dataParcial || String(cand.investor || 'Principal') !== investorParcial) break;
        if (!(cleanNumber_(cand.quantity) > 0) || !(cleanNumber_(cand.amountUsd) > 0)) break;
        evento.push(cand.row);
        somaCompras += cleanNumber_(cand.quantity);
      }
    }
    var marcadas = lerIrpfFlag_();
    if (reportar) {
      evento.forEach(function (ln) { if (marcadas.indexOf(ln) < 0) marcadas.push(ln); });
    } else {
      marcadas = marcadas.filter(function (ln) { return evento.indexOf(ln) < 0; });
    }
    salvarIrpfFlag_(marcadas);
    marcarIrpfSheetDirty_();
    // Sincroniza a parcial do empréstimo (se o ciclo ainda está aberto).
    var loanAtual = null;
    try { loanAtual = getAaveLoan_(true); } catch (eLoanAlt) {}
    if (loanAtual && (loanAtual.partials || []).length) {
      var pidAlt = String(payload.partialId || '');
      var parcialAlt = (loanAtual.partials || []).filter(function (p) {
        if (pidAlt && String(p.id || '') === pidAlt) return true;
        return String(p.date || '').slice(0, 10) === dataParcial && Math.abs(cleanNumber_(p.btcSold) - btcVendido) < 1e-8;
      })[0];
      if (parcialAlt) {
        var vendasParcial = contrib.filter(function (c) {
          return normalizeOrigin_(c.origin) === CONTRIBUTION_ORIGIN.AAVE_PARTIAL &&
            String(c.date) === dataParcial && cleanNumber_(c.amountUsd) < 0;
        });
        parcialAlt.irpf = vendasParcial.some(function (c) { return marcadas.indexOf(c.row) >= 0; });
        try {
          var normalizadoAlt = normalizeAaveLoan_(loanAtual);
          if (normalizadoAlt) PropertiesService.getScriptProperties().setProperty(APP.PROPERTIES.AAVE_LOAN, JSON.stringify(aaveLoanBase_(normalizadoAlt)));
          loanAtual = normalizadoAlt || loanAtual;
        } catch (eSyncAlt) { console.warn('Sincronizar parcial: ' + eSyncAlt.message); }
      }
    }
    try { CacheService.getScriptCache().remove(chaveCache597_(APP.CACHE.AUTO_STATUS)); } catch (eCacheAlt) {}
    return comLedgerAtual_(ss, {
      success: true,
      reportar: reportar,
      rows: evento,
      message: reportar ? 'Parcial marcada para reportar à Receita: a venda entra nas vendas do mês e no limite.' : 'Parcial desmarcada: a venda sai do fiscal/limite e continua no fluxo mensal.',
      aaveLoan: loanAtual,
      aaveHistory: lerHistoricoAave_(),
      aavePending: false
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Alterna o reporte de uma parcial a partir de UMA linha dela (modal de
 * movimentações): o evento é o bloco contíguo de linhas "Aave parcial" da
 * mesma data+investidor em volta da linha. Só a marca muda; valores,
 * datas e quantidades da parcial continuam gerenciados pelo empréstimo.
 */
function alternarReportarParcialPorLinha_(ss, contrib, linha, reportar) {
  var dataLinha = String(linha.date || '');
  var invLinha = String(linha.investor || 'Principal');
  var porLinha = {};
  contrib.forEach(function (c) { porLinha[c.row] = c; });
  function doEvento(c) {
    return c && normalizeOrigin_(c.origin) === CONTRIBUTION_ORIGIN.AAVE_PARTIAL &&
      String(c.date || '') === dataLinha && String(c.investor || 'Principal') === invLinha;
  }
  var evento = [linha.row];
  for (var rUp = linha.row - 1; doEvento(porLinha[rUp]); rUp--) evento.push(rUp);
  for (var rDn = linha.row + 1; doEvento(porLinha[rDn]); rDn++) evento.push(rDn);
  var marcadas = lerIrpfFlag_();
  if (reportar) {
    evento.forEach(function (ln) { if (marcadas.indexOf(ln) < 0) marcadas.push(ln); });
  } else {
    marcadas = marcadas.filter(function (ln) { return evento.indexOf(ln) < 0; });
  }
  salvarIrpfFlag_(marcadas);
  marcarIrpfSheetDirty_();
  var loanAtual = null;
  try { loanAtual = getAaveLoan_(true); } catch (eLoanL) {}
  if (loanAtual && (loanAtual.partials || []).length) {
    var vendaLinha = evento.map(function (ln) { return porLinha[ln]; }).filter(function (c) { return c && cleanNumber_(c.amountUsd) < 0; })[0];
    var parcialLinha = (loanAtual.partials || []).filter(function (p) {
      if (Array.isArray(p.rows) && p.rows.indexOf(linha.row) >= 0) return true;
      return String(p.date || '').slice(0, 10) === dataLinha && vendaLinha && Math.abs(cleanNumber_(p.btcSold) - Math.abs(cleanNumber_(vendaLinha.quantity))) < 1e-8;
    })[0];
    if (parcialLinha) {
      var vendasData = contrib.filter(function (c) {
        return normalizeOrigin_(c.origin) === CONTRIBUTION_ORIGIN.AAVE_PARTIAL && String(c.date || '') === dataLinha && cleanNumber_(c.amountUsd) < 0;
      });
      parcialLinha.irpf = vendasData.some(function (c) { return marcadas.indexOf(c.row) >= 0; });
      try {
        var normalizadoL = normalizeAaveLoan_(loanAtual);
        if (normalizadoL) PropertiesService.getScriptProperties().setProperty(APP.PROPERTIES.AAVE_LOAN, JSON.stringify(aaveLoanBase_(normalizadoL)));
        loanAtual = normalizadoL || loanAtual;
      } catch (eSyncL) { console.warn('Sincronizar parcial (linha): ' + eSyncL.message); }
    }
  }
  try { CacheService.getScriptCache().remove(chaveCache597_(APP.CACHE.AUTO_STATUS)); } catch (eCacheL) {}
  return comLedgerAtual_(ss, {
    success: true,
    reportar: reportar,
    rows: evento,
    message: reportar ? 'Parcial marcada para reportar à Receita: a venda entra nas vendas do mês e no limite.' : 'Parcial desmarcada: a venda sai do fiscal/limite e continua no fluxo mensal.',
    aaveLoan: loanAtual,
    aaveHistory: lerHistoricoAave_(),
    aavePending: false
  });
}


/**
 * Taxa variável de empréstimo de USDT na Aave v3 (Ethereum), em % a.a.
 * Lê on-chain o currentVariableBorrowRate do mercado USDT (getReserveData).
 * Se todos os nós públicos falharem, devolve ok:false e o dashboard deixa a
 * taxa para digitar.
 */
/** Preço do WBTC no oráculo da Aave V3 (o mesmo usado no app da Aave). */
function getAaveWbtcPrice_(fallback) {
  var cache = CacheService.getScriptCache();
  var chave = 'AAVE_WBTC_PRICE_V1';
  var salvo = cache.get(chave);
  if (salvo) {
    var salvoN = Number(salvo);
    // Cache corrompido/fora de faixa nao pode virar preco: descarta e busca.
    if (salvoN > 1000 && salvoN < 10000000) return salvoN;
    cache.remove(chave);
  }
  var asset = AAVE_MARKET.WBTC.replace(/^0x/i, '').toLowerCase();
  var data = '0xb3596f07' + ('000000000000000000000000' + asset).slice(-64);
  var body = JSON.stringify({
    jsonrpc: '2.0', id: 1, method: 'eth_call',
    params: [{ to: AAVE_MARKET.ORACLE, data: data }, 'latest']
  });
  for (var i = 0; i < AAVE_MARKET.RPCS.length; i++) {
    try {
      var resp = UrlFetchApp.fetch(AAVE_MARKET.RPCS[i], {
        method: 'post', contentType: 'application/json', payload: body, muteHttpExceptions: true
      });
      if (resp.getResponseCode() !== 200) continue;
      var json = JSON.parse(resp.getContentText());
      if (!json || !json.result || json.result.length < 3) continue;
      var price = parseInt(json.result.slice(2), 16) / 1e8;
      if (price > 1000 && price < 10000000) {
        // Mesmo TTL do snapshot de mercado: oraculo e spot nao podem ficar
        // defasados um do outro por janelas diferentes (900s x 300s).
        cache.put(chave, String(price), APP.CACHE.MARKET_SECONDS);
        return price;
      }
    } catch (e) { /* tenta o próximo RPC */ }
  }
  return Number(fallback) || 0;
}

/**
 * Parâmetros de risco do WBTC na Aave V3 (Ethereum Core), lidos on-chain
 * do bitmap de configuração da reserva (getReserveData, palavra 0):
 * bits 0–15 = LTV, 16–31 = limiar de liquidação, 32–47 = bônus (10500 = 5%).
 * Conferido on-chain em 13/12/2026: LTV 81%, limiar 85%, bônus 5%.
 * Se todos os nós falharem, devolve esses valores verificados como fallback
 * marcado — nunca um número inventado. Modo padrão (sem E-Mode).
 */
function getAaveWbtcRisk_() {
  var fallback = { liqThreshold: 85, ltvMax: 81, liqBonus: 5, source: 'fallback verificado 13/12/2026', fetchedAt: '' };
  var cache = CacheService.getScriptCache();
  var chave = 'AAVE_WBTC_RISK_V1';
  var salvo = cache.get(chave);
  if (salvo) { try { var parsed = JSON.parse(salvo); if (parsed && parsed.liqThreshold > 0) return parsed; } catch (eCache) {} }
  var asset = AAVE_MARKET.WBTC.replace(/^0x/i, '').toLowerCase();
  var data = '0x35ea6a75' + ('000000000000000000000000' + asset).slice(-64);
  var body = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: AAVE_MARKET.POOL, data: data }, 'latest'] });
  for (var i = 0; i < AAVE_MARKET.RPCS.length; i++) {
    try {
      var resp = UrlFetchApp.fetch(AAVE_MARKET.RPCS[i], { method: 'post', contentType: 'application/json', payload: body, muteHttpExceptions: true });
      if (resp.getResponseCode() !== 200) continue;
      var json = JSON.parse(resp.getContentText());
      var result = String((json && json.result) || '');
      if (!/^0x[0-9a-f]+$/i.test(result) || result.length < 66) continue;
      // Decodifica pelos nibbles hexadecimais (sem BigInt): últimos 4
      // dígitos = LTV, próximos 4 = limiar, próximos 4 = bônus.
      var hexCfg = result.slice(2, 66);
      var ltv = parseInt(hexCfg.slice(-4), 16) / 100;
      var thr = parseInt(hexCfg.slice(-8, -4), 16) / 100;
      var bonus = parseInt(hexCfg.slice(-12, -8), 16) / 100 - 100;
      if (!(ltv > 0) || ltv > 100 || !(thr >= ltv) || thr > 100 || !(bonus >= 0) || bonus > 100) continue;
      var out = { liqThreshold: thr, ltvMax: ltv, liqBonus: bonus, source: 'Aave V3 on-chain', fetchedAt: new Date().toISOString() };
      try { cache.put(chave, JSON.stringify(out), 3600); } catch (ePut) {}
      return out;
    } catch (e) { /* tenta o próximo RPC */ }
  }
  return fallback;
}

/**
 * Perf (180): preço do oráculo + parâmetros de risco num lote só.
 * Antes eram duas consultas sequenciais (cada uma podendo varrer 4
 * RPCs em série). Agora: caches primeiro; o que faltar vai num único
 * fetchAll (preço e risco × RPCs em paralelo, timeout por requisição)
 * e vale a primeira resposta válida na ordem dos RPCs. Se o lote
 * falhar inteiro, cai para as consultas sequenciais originais.
 * Cache de risco: 6h (parâmetros da reserva mudam raramente; o
 * fetchedAt continua exposto e o fallback verificado permanece).
 */
function getAaveMarket_(fallbackBtcUsd) {
  var cache = CacheService.getScriptCache();
  var price = 0;
  var risk = null;
  var salvoP = cache.get('AAVE_WBTC_PRICE_V1');
  if (salvoP) price = Number(salvoP) || 0;
  var salvoR = cache.get('AAVE_WBTC_RISK_V1');
  if (salvoR) { try { var pr = JSON.parse(salvoR); if (pr && pr.liqThreshold > 0) risk = pr; } catch (eCacheR) {} }
  if (!(price > 0) || !risk) {
    var asset = AAVE_MARKET.WBTC.replace(/^0x/i, '').toLowerCase();
    var dataPrice = '0xb3596f07' + ('000000000000000000000000' + asset).slice(-64);
    var dataRisk = '0x35ea6a75' + ('000000000000000000000000' + asset).slice(-64);
    var bodyPrice = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: AAVE_MARKET.ORACLE, data: dataPrice }, 'latest'] });
    var bodyRisk = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: AAVE_MARKET.POOL, data: dataRisk }, 'latest'] });
    var reqs = [];
    var kinds = [];
    AAVE_MARKET.RPCS.forEach(function (rpc) {
      if (!(price > 0)) { reqs.push({ url: rpc, method: 'post', contentType: 'application/json', payload: bodyPrice, muteHttpExceptions: true, timeoutSeconds: 8 }); kinds.push('price'); }
      if (!risk) { reqs.push({ url: rpc, method: 'post', contentType: 'application/json', payload: bodyRisk, muteHttpExceptions: true, timeoutSeconds: 8 }); kinds.push('risk'); }
    });
    var resps = null;
    try { resps = UrlFetchApp.fetchAll(reqs); } catch (eBatch) { resps = null; }
    if (resps) {
      for (var i = 0; i < resps.length; i++) {
        try {
          if (resps[i].getResponseCode() !== 200) continue;
          var json = JSON.parse(resps[i].getContentText());
          if (!json || !json.result) continue;
          if (kinds[i] === 'price' && !(price > 0)) {
            if (json.result.length < 3) continue;
            var p = parseInt(json.result.slice(2), 16) / 1e8;
            if (p > 1000 && p < 10000000) { price = p; cache.put('AAVE_WBTC_PRICE_V1', String(p), 900); }
          } else if (kinds[i] === 'risk' && !risk) {
            var result = String(json.result || '');
            if (!/^0x[0-9a-f]+$/i.test(result) || result.length < 66) continue;
            var hexCfg = result.slice(2, 66);
            var ltv = parseInt(hexCfg.slice(-4), 16) / 100;
            var thr = parseInt(hexCfg.slice(-8, -4), 16) / 100;
            var bonus = parseInt(hexCfg.slice(-12, -8), 16) / 100 - 100;
            if (!(ltv > 0) || ltv > 100 || !(thr >= ltv) || thr > 100 || !(bonus >= 0) || bonus > 100) continue;
            risk = { liqThreshold: thr, ltvMax: ltv, liqBonus: bonus, source: 'Aave V3 on-chain', fetchedAt: new Date().toISOString() };
            try { cache.put('AAVE_WBTC_RISK_V1', JSON.stringify(risk), 21600); } catch (ePutR) {}
          }
        } catch (eResp) { /* próxima resposta */ }
      }
    }
    // Lote sem resultado: consultas sequenciais originais (resiliência).
    if (!(price > 0)) price = getAaveWbtcPrice_(fallbackBtcUsd);
    if (!risk) risk = getAaveWbtcRisk_();
  }
  return {
    btcUsd: price > 0 ? price : (Number(fallbackBtcUsd) || 0),
    liqThreshold: risk.liqThreshold,
    ltvMax: risk.ltvMax,
    liqBonus: risk.liqBonus,
    riskSource: risk.source,
    riskFetchedAt: risk.fetchedAt
  };
}

function getAaveUsdtRate() {
  exigirDonoWeb_();
  return getAaveUsdtRate_();
}

/** Versão sem sessão, para a trigger horária. */
function getAaveUsdtRate_() {
  var cache = CacheService.getScriptCache();
  var cached = cache.get(AAVE_MARKET.CACHE_KEY);
  if (cached) {
    try { return JSON.parse(cached); } catch (eCache) { /* consulta de novo */ }
  }
  var asset = AAVE_MARKET.USDT.replace(/^0x/i, '').toLowerCase();
  var data = '0x35ea6a75' + ('000000000000000000000000' + asset).slice(-64);
  var body = JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    method: 'eth_call',
    params: [{ to: AAVE_MARKET.POOL, data: data }, 'latest']
  });
  var lastError = '';
  for (var i = 0; i < AAVE_MARKET.RPCS.length; i++) {
    try {
      var resp = UrlFetchApp.fetch(AAVE_MARKET.RPCS[i], {
        method: 'post',
        contentType: 'application/json',
        payload: body,
        muteHttpExceptions: true
      });
      if (resp.getResponseCode() !== 200) { lastError = 'HTTP ' + resp.getResponseCode(); continue; }
      var json = JSON.parse(resp.getContentText());
      if (json && json.error) { lastError = String(json.error.message || 'erro do nó'); continue; }
      var result = String((json && json.result) || '');
      if (!/^0x[0-9a-f]+$/i.test(result) || result.length < 2 + 64 * 5) { lastError = 'resposta inesperada'; continue; }
      // ReserveData: palavra 4 = currentVariableBorrowRate (ray, 1e27).
      var word = result.slice(2 + 64 * 4, 2 + 64 * 5);
      var apr = (Number('0x' + word) / 1e27) * 100;
      if (!(apr > 0) || apr > 1000) { lastError = 'taxa fora do esperado'; continue; }
      // A Aave mostra APY (juros compostos diários), não o APR cru.
      var apy = (Math.pow(1 + (apr / 100) / 365, 365) - 1) * 100;
      var out = {
        ok: true,
        apr: Math.round(apr * 100) / 100,
        apy: Math.round(apy * 100) / 100,
        rate: Math.round(apy * 100) / 100,
        market: 'Aave v3 · USDT · Ethereum',
        pool: AAVE_MARKET.POOL,
        fetchedAt: new Date().toISOString()
      };
      try { cache.put(AAVE_MARKET.CACHE_KEY, JSON.stringify(out), AAVE_MARKET.CACHE_SECONDS); } catch (ePut) {}
      return out;
    } catch (e) {
      lastError = e && e.message ? e.message : String(e);
    }
  }
  return {
    ok: false,
    apr: 0,
    market: 'Aave v3 · USDT · Ethereum',
    message: 'Não foi possível consultar a Aave agora' + (lastError ? ' (' + lastError + ')' : '') + '. Digite a taxa.',
    fetchedAt: new Date().toISOString()
  };
}

/** Trigger horária: acumula juros pela taxa pública USDT/USD e grava a coleta. */
function accrualAaveDebt() {
  var propsAccrual = props_();
  if (propsAccrual.getProperty('AAVE_SETTLEMENT_PENDING') || propsAccrual.getProperty('AAVE_PARTIAL_PENDING')) return { skipped: true, message: 'Liquidação Aave pendente; accrual não executado.' };
  var primeiro = getAaveLoan_();
  if (!primeiro || !(cleanNumber_(primeiro.debtUsd) > 0)) {
    try { registrarExecucao_('job', 'aaveDebt', 'ok', 'Ignorado: sem empréstimo/dívida Aave.', '', 0); } catch (eSkip) {}
    return { skipped: true, message: 'Sem empréstimo/dívida para acumular.' };
  }
  // A consulta pública pode demorar; ocorre FORA do lock para não travar
  // edição/remoção/liquidação do empréstimo.
  var rateObj = getAaveUsdtRate_();
  if (!rateObj || !rateObj.ok) {
    var msg = (rateObj && rateObj.message) || 'Taxa da Aave indisponível.';
    var retry648a = retryAposExecucao648_('aaveDebt', 'erro');
    try { registrarExecucao_('job', 'aaveDebt', 'erro', (retry648a && retry648a.prefixo ? retry648a.prefixo : '') + msg, '', 0); } catch (eLog) {}
    return { success: false, message: msg };
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (props_().getProperty('AAVE_SETTLEMENT_PENDING') || props_().getProperty('AAVE_PARTIAL_PENDING')) return { skipped: true, message: 'Liquidação Aave pendente; accrual não executado.' };
    var loan = getAaveLoan_(true);
    if (!loan || !(cleanNumber_(loan.debtUsd) > 0)) {
      try { registrarExecucao_('job', 'aaveDebt', 'ok', 'Ignorado: sem empréstimo/dívida Aave.', '', 0); } catch (eSkip2) {}
      return { skipped: true, message: 'Sem empréstimo/dívida para acumular.' };
    }
    var now = new Date();
    var lastRaw = loan.lastAccrualAt || loan.debtCalibratedAt;
    var last = lastRaw ? new Date(lastRaw) : now;
    if (isNaN(last.getTime()) || last.getTime() > now.getTime()) last = now;
    var elapsedDias = Math.max(0, (now.getTime() - last.getTime()) / 86400000);
    var taxa = cleanNumber_(rateObj.rate);
    if (!(taxa >= 0)) taxa = cleanNumber_(loan.rate);
    var debtAntes = cleanNumber_(loan.debtUsd);
    var aprAccrual = cleanNumber_(rateObj && rateObj.apr);
    var fatorAccrual = aprAccrual > 0 ? Math.pow(1 + aprAccrual / 36500, elapsedDias) : Math.pow(1 + taxa / 100, elapsedDias / 365);
    var debtNovo = Math.round(debtAntes * fatorAccrual * 1000000) / 1000000;
    var atualizado = Object.assign({}, loan, {
      schema: 4,
      debtUsd: debtNovo,
      debtCalibratedUsd: loan.debtCalibratedUsd || debtAntes,
      debtCalibratedAt: loan.debtCalibratedAt || last.toISOString(),
      lastAccrualAt: now.toISOString(),
      debtSource: 'estimated',
      rate: taxa,
      rateSource: 'aave',
      rateUpdatedAt: now.toISOString(),
      updatedAt: now.toISOString()
    });
    var normalized = normalizeAaveLoan_(atualizado);
    if (!normalized) throw new Error('Empréstimo inválido ao acumular.');
    props_().setProperty(APP.PROPERTIES.AAVE_LOAN, JSON.stringify(aaveLoanBase_(normalized)));
    registrarAaveDebt_(taxa, debtNovo, 'trigger');
    var retry648ok = retryAposExecucao648_('aaveDebt', 'ok');
    try {
      registrarExecucao_('job', 'aaveDebt', 'ok', (retry648ok && retry648ok.prefixo ? retry648ok.prefixo : '') + 'Dívida estimada: ' + formatMoney_(debtNovo, 'USD') + ' · ' + taxa.toFixed(2) + '% a.a. · ' + elapsedDias.toFixed(3).replace('.', ',') + ' dias', '', 0);
    } catch (eLog2) {}
    return { success: true, debtUsd: debtNovo, rate: taxa, elapsedDias: elapsedDias };
  } catch (e) {
    var retry648e2 = retryAposExecucao648_('aaveDebt', 'erro');
    try { registrarExecucao_('job', 'aaveDebt', 'erro', (retry648e2 && retry648e2.prefixo ? retry648e2.prefixo : '') + e.message, '', 0); } catch (eLog3) {}
    return { success: false, message: e.message };
  } finally {
    lock.releaseLock();
  }
}

/** Garante o gatilho horário de juros da Aave em instalações existentes. */
function garantirTriggerAaveDebt_() { return garantirGatilhoJob627_('aaveDebt'); }

/** Garante o monitor de automações (627: respeita agenda/ligar-desligar). */
function garantirTriggerMonitor_() { return garantirGatilhoJob627_('monitor'); }

/** Recebe segredos pelo painel e os armazena em Script Properties; nunca os devolve ao navegador. */
function saveIntegrationSettings(settings) {
  exigirDonoWeb_();
  settings = settings || {};
  var props = props_();

  if (settings.telegramToken) {
    var token = String(settings.telegramToken).trim();
    if (!/^\d+:[A-Za-z0-9_-]{20,}$/.test(token)) throw new Error('Token do Telegram inválido.');
    props.setProperty(APP.PROPERTIES.TELEGRAM_TOKEN, token);
  }
  if (settings.telegramChatId) {
    var chatId = String(settings.telegramChatId).trim();
    if (!/^-?\d+$/.test(chatId)) throw new Error('Chat ID do Telegram inválido.');
    props.setProperty(APP.PROPERTIES.TELEGRAM_CHAT_ID, chatId);
  }
  if (settings.goalBtc !== undefined && settings.goalBtc !== null && String(settings.goalBtc) !== '') {
    var goal = cleanNumber_(settings.goalBtc);
    if (!(goal >= 0) || goal > 21000000) throw new Error('Meta de BTC inválida.');
    if (goal > 0) {
      var satsGoal = Math.round(goal * 100000000);
      if (satsGoal < 1 || Math.abs(goal - satsGoal / 100000000) > 1e-12) {
        throw new Error('A meta mínima é 0,00000001 BTC (1 satoshi), com no máximo 8 casas decimais.');
      }
      goal = satsGoal / 100000000;
    }
    var investorGoal = String(settings.investor || 'all').trim() || 'all';
    if (investorGoal === 'all') {
      props.setProperty(APP.PROPERTIES.GOAL_BTC, goal.toFixed(8));
    } else {
      var mapaGoals = getGoalsBtc_();
      if (goal > 0) mapaGoals[investorGoal] = goal; else delete mapaGoals[investorGoal];
      props.setProperty('GOALS_BTC_JSON', JSON.stringify(mapaGoals));
    }
  }
  CacheService.getScriptCache().remove(APP.CACHE.ONCHAIN);
  return { success: true, message: 'Integrações salvas com segurança.', status: getIntegrationStatus() };
}

// B76: plural de verdade nas mensagens (sem plural preguiçoso).
function plural_(n, sing, plur) {
  return n + ' ' + (n === 1 ? sing : plur);
}

function maskValue_(value) {
  // Máscara fixa: não expõe comprimento nem últimos dígitos (Chat ID em telas/prints).
  return value ? '••••••••' : '';
}

// -----------------------------------------------------------------------------
// AUTOMAÇÕES · REGISTRO DE EXECUÇÕES
// -----------------------------------------------------------------------------

/** Jobs que aparecem na aba Automações. */
var AUTOMATION_JOBS = Object.freeze([
  { id: 'snapshot', nome: 'Histórico diário', categoria: 'dados', fn: 'recordDailySnapshot', schedule: { type: 'daily', hour: 21 }, scheduleText: 'Diário · 21:00', expected: 24, warn: 30, red: 36, runNow: true, note: '', retry648: { tentativas: 3, esperaMin: 15 } },
  { id: 'backup', nome: 'Backup diário', categoria: 'dados', fn: 'backupDiario', schedule: { type: 'daily', hour: 3 }, scheduleText: 'Diário · 03:00', expected: 24, warn: 30, red: 36, runNow: true, note: '', retry648: { tentativas: 3, esperaMin: 15 } },
  { id: 'benchmarks', nome: 'Comparativo de índices', categoria: 'dados', fn: 'benchAutomacaoDiaria', schedule: { type: 'daily', hour: 4 }, scheduleText: 'Diário · 04:00', expected: 24, warn: 30, red: 36, runNow: true, note: 'Prepara de madrugada o gráfico “E se os aportes tivessem ido para…” (CDI, Ibovespa, IPCA, IFIX e S&P 500) para a Performance abrir pronta. Desligar pausa só essa preparação automática; o gráfico continua usando o último resultado pronto.', retry648: { tentativas: 3, esperaMin: 15 } },
  { id: 'dca', nome: 'Alerta de DCA', categoria: 'alertas', fn: 'sendWeeklyDcaAlert', schedule: { type: 'weekly', weekday: 3, hour: 13 }, scheduleText: 'Quarta · 13:00', expected: 7 * 24, warn: 7.5 * 24, red: 8 * 24, runNow: false, note: '', retry648: { tentativas: 3, esperaMin: 15 } },
  { id: 'weekly', nome: 'Resumo semanal', categoria: 'relatorios', fn: 'sendWeeklySummary', schedule: { type: 'weekly', weekday: 0, hour: 20 }, scheduleText: 'Domingo · 20:00', expected: 7 * 24, warn: 7.5 * 24, red: 8 * 24, runNow: true, note: '', retry648: { tentativas: 3, esperaMin: 15 } },
  { id: 'monthly', nome: 'Relatório mensal', categoria: 'relatorios', fn: 'sendMonthlyReportIfNeeded', schedule: { type: 'daily', hour: 22 }, scheduleText: 'Checagem diária · 22:00', expected: 24, warn: 30, red: 36, runNow: false, note: 'Envia no último dia do mês.', retry648: { tentativas: 3, esperaMin: 15 } },
  { id: 'aave', nome: 'Alerta de risco Aave', categoria: 'alertas', fn: 'sendAaveLoanAlert', schedule: { type: 'hourly' }, scheduleText: 'A cada hora', expected: 1, warn: 2, red: 3, runNow: false, note: '', retry648: { tentativas: 3, esperaMin: 15 } },
  { id: 'halving', nome: 'Cotação do halving', categoria: 'dados', fn: 'aquecerHalving', schedule: { type: 'minutes', minutes: 15 }, scheduleText: 'A cada 15 min', expected: 0.25, warn: 0.5, red: 1, runNow: true, note: 'Mantém a janela do DCA atualizada.' },
  { id: 'aquecimento', nome: 'Pré-aquecimento do dashboard', categoria: 'dados', fn: 'aquecerDashboard', schedule: { type: 'hourly' }, scheduleText: 'A cada hora', expected: 1, warn: 2, red: 3, runNow: true, note: 'Pré-calcula mercado, histórico e resumo para a primeira abertura ser rápida. Não envia notificações nem altera dados.', retry648: { tentativas: 3, esperaMin: 15 } },
  { id: 'aaveDebt', nome: 'Juros Aave (coleta)', categoria: 'dados', fn: 'accrualAaveDebt', schedule: { type: 'hourly' }, scheduleText: 'A cada hora', expected: 1, warn: 2, red: 3, runNow: true, note: 'Acumula juros decorridos pela taxa pública USDT.', retry648: { tentativas: 3, esperaMin: 15 } },
  { id: 'monitor', nome: 'Monitor de automações', categoria: 'dados', fn: 'monitorAutomacoes', schedule: { type: 'hourly' }, scheduleText: 'A cada hora', expected: 1, warn: 2, red: 3, runNow: false, note: 'Verifica os demais jobs.' }
]);
/* 627: agenda editavel por gatilho (Configuracoes -> Automacoes).
 * A config do usuario vive em AUTO_JOB_CONFIG (propriedades do
 * projeto dele; no SLCore o write-back 591 persiste). Sem config,
 * vale a agenda padrao acima. Desligar remove o gatilho real;
 * editar recria o gatilho na nova agenda. O monitor so avalia
 * jobs com gatilho instalado, entao job desligado nunca gera
 * aviso de falha. */
var AUTO_JOB_CONFIG_PROP_ = 'AUTO_JOB_CONFIG';
var AUTO600_HORA_PROP_ = 'AUTO600_HORA';
var MINUTOS_VALIDOS627_ = [1, 5, 10, 15, 30];
var HORAS_VALIDAS627_ = [1, 2, 4, 6, 8, 12];

function configGatilhos627_() {
  try {
    var raw = props_().getProperty(AUTO_JOB_CONFIG_PROP_);
    var cfg = raw ? JSON.parse(raw) : {};
    return (cfg && typeof cfg === 'object' && !Array.isArray(cfg)) ? cfg : {};
  } catch (e) { return {}; }
}

function validarAgenda627_(base, s) {
  s = s || {};
  var tipoBase = (base && base.type) || 'hours';
  function inteiro_(v, min, max, rotulo) {
    var n = Number(v);
    if (!isFinite(n) || Math.floor(n) !== n || n < min || n > max) throw new Error(rotulo + ' inválido.');
    return n;
  }
  if (tipoBase === 'daily') {
    return { type: 'daily', hour: inteiro_(s.hour, 0, 23, 'Horário'), minute: inteiro_(s.minute === undefined ? 0 : s.minute, 0, 59, 'Minuto') };
  }
  if (tipoBase === 'weekly') {
    return { type: 'weekly', weekday: inteiro_(s.weekday, 0, 6, 'Dia da semana'), hour: inteiro_(s.hour, 0, 23, 'Horário'), minute: inteiro_(s.minute === undefined ? 0 : s.minute, 0, 59, 'Minuto') };
  }
  // Intervalo: minutos ou horas (limites reais do Apps Script).
  if (s.type === 'minutes') {
    var m = inteiro_(s.minutes, 1, 30, 'Intervalo');
    if (MINUTOS_VALIDOS627_.indexOf(m) < 0) throw new Error('Intervalo em minutos deve ser 1, 5, 10, 15 ou 30.');
    return { type: 'minutes', minutes: m };
  }
  var h = inteiro_(s.hours === undefined ? 1 : s.hours, 1, 12, 'Intervalo');
  if (HORAS_VALIDAS627_.indexOf(h) < 0) throw new Error('Intervalo em horas deve ser 1, 2, 4, 6, 8 ou 12.');
  return { type: 'hours', hours: h };
}

function limitesAgenda627_(s) {
  if (s.type === 'minutes') { var e = s.minutes / 60; return { expected: e, warn: Math.max(0.5, e * 2), red: Math.max(1, e * 4) }; }
  if (s.type === 'hours') return { expected: s.hours, warn: s.hours * 2, red: s.hours * 3 };
  if (s.type === 'weekly') return { expected: 168, warn: 180, red: 192 };
  return { expected: 24, warn: 30, red: 36 };
}

function agendaPadrao627_(j) {
  var s = j.schedule || {};
  if (s.type === 'hourly') return { type: 'hours', hours: 1 };
  if (s.type === 'daily') return { type: 'daily', hour: s.hour, minute: s.minute || 0 };
  if (s.type === 'weekly') return { type: 'weekly', weekday: s.weekday, hour: s.hour, minute: s.minute || 0 };
  if (s.type === 'minutes') return { type: 'minutes', minutes: s.minutes };
  if (s.type === 'hours') return { type: 'hours', hours: s.hours };
  return { type: 'hours', hours: 1 };
}

function jobsEfetivos627_() {
  var cfg = configGatilhos627_();
  var warmOff = false;
  try { warmOff = props_().getProperty('DASH_WARM_OFF') === '1'; } catch (e) {}
  return AUTOMATION_JOBS.map(function (j) {
    var c = cfg[j.id] || {};
    var schedule = agendaPadrao627_(j);
    if (c.schedule) { try { schedule = validarAgenda627_(j.schedule, c.schedule); } catch (eV) {} }
    var enabled = c.enabled !== false;
    if (j.id === 'aquecimento' && c.enabled === undefined && warmOff) enabled = false;
    var lim = limitesAgenda627_(schedule);
    var out = {};
    Object.keys(j).forEach(function (k) { out[k] = j[k]; });
    out.schedule = schedule;
    out.expected = lim.expected; out.warn = lim.warn; out.red = lim.red;
    out.enabled627 = enabled;
    return out;
  });
}

function jobEfetivo627_(jobId) {
  var jobs = jobsEfetivos627_();
  for (var i = 0; i < jobs.length; i++) if (jobs[i].id === jobId) return jobs[i];
  return null;
}

function criarTrigger627_(fn, s) {
  var b = ScriptApp.newTrigger(fn).timeBased();
  if (s.type === 'minutes') b.everyMinutes(s.minutes);
  else if (s.type === 'hours') b.everyHours(s.hours);
  else if (s.type === 'weekly') {
    var dias = [ScriptApp.WeekDay.SUNDAY, ScriptApp.WeekDay.MONDAY, ScriptApp.WeekDay.TUESDAY, ScriptApp.WeekDay.WEDNESDAY, ScriptApp.WeekDay.THURSDAY, ScriptApp.WeekDay.FRIDAY, ScriptApp.WeekDay.SATURDAY];
    b.onWeekDay(dias[s.weekday]).atHour(s.hour).nearMinute(s.minute || 0);
  } else b.everyDays(1).atHour(s.hour).nearMinute(s.minute || 0);
  b.create();
}

function apagarTriggersFn627_(fn) {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === fn) { try { ScriptApp.deleteTrigger(t); } catch (e) {} }
  });
}

/** Recria o gatilho do job na agenda efetiva (ou remove, se desligado). */
function aplicarGatilho627_(job) {
  apagarTriggersFn627_(job.fn);
  if (job.id === 'aquecimento') apagarTriggersFn627_('aquecerDashboardMadrugada');
  if (!job.enabled627) return { ok: true, ativo: false };
  criarTrigger627_(job.fn, job.schedule);
  return { ok: true, ativo: true };
}

/** Garante o gatilho se ausente; desligado garante ausencia. */
function garantirGatilhoJob627_(jobId) {
  try {
    var job = jobEfetivo627_(jobId);
    if (!job) return false;
    var existe = false;
    ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === job.fn) existe = true; });
    if (!job.enabled627) { if (existe) apagarTriggersFn627_(job.fn); return false; }
    if (existe) return false;
    criarTrigger627_(job.fn, job.schedule);
    return true;
  } catch (e) {
    console.warn('Gatilho ' + jobId + ': ' + e.message);
    return false;
  }
}

function salvarConfigGatilho627_(jobId, patch) {
  var job = jobEfetivo627_(jobId);
  if (!job) throw new Error('Automação não encontrada.');
  var cfg = configGatilhos627_();
  var atual = cfg[jobId] || {};
  var novo = { enabled: atual.enabled !== false, schedule: atual.schedule || null };
  if (patch && patch.enabled !== undefined) novo.enabled = patch.enabled === true;
  if (patch && patch.schedule) novo.schedule = validarAgenda627_(job.schedule, patch.schedule);
  if (!novo.schedule) delete novo.schedule;
  cfg[jobId] = novo;
  props_().setProperty(AUTO_JOB_CONFIG_PROP_, JSON.stringify(cfg));
  if (jobId === 'aquecimento') {
    try {
      if (novo.enabled) props_().deleteProperty('DASH_WARM_OFF');
      else props_().setProperty('DASH_WARM_OFF', '1');
    } catch (eW) {}
  }
  var efetivo = jobEfetivo627_(jobId);
  aplicarGatilho627_(efetivo);
  try { CacheService.getScriptCache().remove(chaveCache597_(APP.CACHE.AUTO_STATUS)); } catch (eC) {}
  return efetivo;
}

/** Liga/desliga um gatilho (chavinha da aba Automações). */
function alternarGatilho(jobId, ativo) {
  exigirDonoWeb_();
  var efetivo = salvarConfigGatilho627_(String(jobId || ''), { enabled: ativo === true });
  var aquecimento = null;
  if (efetivo.id === 'aquecimento' && efetivo.enabled627) {
    try { aquecimento = aquecerDashboard(true); } catch (eWarm) { aquecimento = { ok: false, detalhe: eWarm.message }; }
  }
  return { success: true, ativo: efetivo.enabled627, aquecimento: aquecimento, status: getAutomationStatus(true) };
}

/** Salva a nova agenda de um gatilho e recria o trigger real. */
function salvarAgendaGatilho(jobId, agenda) {
  exigirDonoWeb_();
  var efetivo = salvarConfigGatilho627_(String(jobId || ''), { schedule: agenda || {} });
  return { success: true, schedule: efetivo.schedule, status: getAutomationStatus(true) };
}

/** Horario da atualizacao de madrugada (600), editavel em Automacoes. */
function hora600_627_() {
  try {
    var raw = props_().getProperty(AUTO600_HORA_PROP_);
    var v = raw ? JSON.parse(raw) : null;
    var h = v ? Number(v.h) : 3, m = v ? Number(v.m) : 17;
    if (!(h >= 0 && h <= 23)) h = 3;
    if (!(m >= 0 && m <= 59)) m = 17;
    return { h: Math.floor(h), m: Math.floor(m) };
  } catch (e) { return { h: 3, m: 17 }; }
}

function salvarHoraAtualizacao(hora, minuto) {
  exigirDonoWeb_();
  var h = Number(hora), m = Number(minuto);
  if (!isFinite(h) || Math.floor(h) !== h || h < 0 || h > 23) throw new Error('Horário inválido.');
  if (!isFinite(m) || Math.floor(m) !== m || m < 0 || m > 59) throw new Error('Minuto inválido.');
  props_().setProperty(AUTO600_HORA_PROP_, JSON.stringify({ h: h, m: m }));
  // Recria na hora nova: apaga e deixa o garantir recriar.
  apagarTriggersFn627_(AUTO600_HANDLER_);
  garantirGatilhoNoturno600_();
  try { CacheService.getScriptCache().remove(chaveCache597_(APP.CACHE.AUTO_STATUS)); } catch (eC) {}
  return { success: true, hora: h, minuto: m, status: getAutomationStatus(true) };
}


/** Garante a aba Execuções com um cabeçalho legível, mesmo em projetos antigos. */
function ensureRunSheet_(ss) {
  var sheet = ensureSheet_(ss, APP.SHEETS.RUNS, APP.HEADERS.RUNS);
  if (sheet.getLastRow() <= 1) {
    sheet.getRange(1, 1, 1, 7).setFontWeight('bold').setBackground('#111827').setFontColor('#ffffff');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/** Grava uma execução ou entrega de alerta na aba Execuções. Nunca lança. */
function registrarExecucao_(tipo, job, status, detalhe, canal, duracaoMs) {
  var lockReg = null;
  try {
    // Sob lock: duas execuções concorrentes calculavam a mesma próxima
    // linha e uma sobrescrevia o registro da outra.
    lockReg = LockService.getScriptLock();
    lockReg.waitLock(10000);
    var ss = getSpreadsheet_();
    var sheet = ensureRunSheet_(ss);
    var row = sheet.getLastRow() + 1;
    sheet.getRange(row, 1, 1, 7).setValues([[
      new Date(),
      String(tipo || 'job'),
      String(job || ''),
      String(status || 'ok'),
      sanitizeText_(detalhe || '', 300),
      String(canal || ''),
      Math.max(0, Math.round(Number(duracaoMs) || 0))
    ]]);
    formatStandardRow_(sheet, row, 7, [{ col: 1, fmt: 'dd/MM/yyyy HH:mm:ss' }, { col: 7, fmt: '0' }]);
    // Entrega REAL de alerta atualiza a "ultima entrega" do painel.
    // Status de teste (teste-*) nao entra aqui de proposito (B68/B80).
    if (String(tipo || '') === 'alerta' && ['entregue', 'falhou', 'parcial'].indexOf(String(status || '')) >= 0) {
      var tipoNotif = { dca: 'dca', weekly: 'weekly', monthly: 'monthly', aportes: 'aportes', aave: 'aave', automacao: 'automacao', monitor: 'automacao' }[String(job || '')];
      if (tipoNotif) registrarEntregaReal_(tipoNotif, String(status) !== 'falhou', detalhe || '');
    }
    // 658 (bateria): registro gravado limpa a marca de falha de
    // registro — sem isso LOG_FALHA_<job> ficava para sempre e o
    // heartbeat 204 mascarava execuções boas como "degradado",
    // suprimindo até o alerta de tentativas esgotadas (648).
    try { props_().deleteProperty('LOG_FALHA_' + String(job || '')); } catch (eLimpaLogFalha) {}
    var total = sheet.getLastRow();
    // RETENÇÃO: teto de 5.000 linhas totais (cabeçalho + dados). Ao passar,
    // apaga as mais antigas. A aba Aave Dívida NÃO é podada (é o registro).
    if (total > 5001) {
      try { sheet.deleteRows(2, total - 5000); } catch (ePrune) {}
    }
  } catch (e) {
    console.warn('Falha ao registrar execução: ' + e.message);
    // Falha de registro fica exposta em propriedade (não some em
    // silêncio): o status reconcilia com a evidência (ex.: Drive).
    try { props_().setProperty('LOG_FALHA_' + String(job || ''), new Date().toISOString() + ' ' + e.message); } catch (eLogFalha) {}
    return { ok: false, error: e.message };
  } finally {
    if (lockReg) { try { lockReg.releaseLock(); } catch (eRel) {} }
  }
  return { ok: true };
}

/** Lê as últimas execuções (mais antigas primeiro). */
function readExecucoes_(ss, limite) {
  var sheet = ss.getSheetByName(APP.SHEETS.RUNS) || ensureRunSheet_(ss);
  if (!sheet || sheet.getLastRow() < 2) return [];
  var last = sheet.getLastRow();
  var n = Math.min(last - 1, Math.max(1, Number(limite) || 400));
  var start = last - n + 1;
  var values = sheet.getRange(start, 1, n, 7).getValues();
  var tz = getTimeZone_();
  return values.map(function (r) {
    if (!r[0]) return null;
    var d = r[0] instanceof Date ? r[0] : new Date(r[0]);
    if (isNaN(d.getTime())) return null;
    return {
      when: d.toISOString(),
      whenLabel: Utilities.formatDate(d, tz, 'dd/MM HH:mm'),
      tipo: String(r[1] || 'job'),
      job: String(r[2] || ''),
      status: String(r[3] || ''),
      detalhe: String(r[4] || ''),
      canal: String(r[5] || ''),
      duracaoMs: Number(r[6]) || 0
    };
  }).filter(Boolean);
}

/**
 * 648: retry automático das automações.
 *
 * Jobs com `retry648` em AUTOMATION_JOBS ganham novas tentativas
 * automáticas quando uma execução falha: até `tentativas` execuções
 * no total por ciclo (a execução normal conta como a 1ª), espaçadas
 * de `esperaMin` minutos, via gatilho único (one-shot) que chama
 * retryJob648 (652: handler público — função privada de biblioteca
 * não pode ser handler de gatilho no projeto do usuário SLCore).
 * O alerta de falha do monitor só sai depois da
 * última tentativa; sucesso em qualquer tentativa limpa o estado e
 * o status volta a refletir a última execução (regra vigente).
 * Cada tentativa é registrada na aba Execuções com o prefixo
 * "Tentativa X de N", então o Ver histórico mostra o caminho todo.
 *
 * Segurança por job (análise 648): snapshot sobrescreve a linha do
 * dia (idempotente); backup troca o zip do dia com validação prévia
 * e preservação do anterior; juros Aave recalculam pelo tempo
 * decorrido e a falha de taxa não grava nada; aquecimento só grava
 * cache; alertas/relatórios só contam como falha quando nenhum
 * canal entregou (enviarAviso_ devolve os canais entregues) e os
 * marcadores de envio (AAVE_ALERT_LAST, MONTHLY_REPORT_SENT_CHANNELS)
 * impedem duplicar o que já saiu. Halving (15 min) e monitor (1h)
 * não têm retry dedicado: o próximo ciclo é a nova tentativa.
 */
var RETRY648_PROP_ = 'RETRY648_STATE';
var RETRY648_HANDLER_ = 'retryJob648';
// 652: a 4.6.39/4.6.40 agendava o gatilho para 'retryJob648_'
// (privada, sem stub no loader SLCore) — o gatilho nunca executava.
// O nome legado é apagado na garantia do gatilho.
var RETRY652_HANDLER_LEGADO_ = 'retryJob648_';
// 652: teto de reagendamentos da mesma tentativa quando o gatilho
// one-shot não executa. Ao atingir o teto, o estado esgota e o
// alerta é liberado — nunca segurar o aviso sem prazo.
var RETRY652_MAX_REAGENDAMENTOS_ = 3;
var retry648Contexto_ = null; // {jobId, tentativa, total, ciclo, recuperacao} durante a execução via retry

function retryConfig648_(jobId) {
  for (var i = 0; i < AUTOMATION_JOBS.length; i++) {
    if (AUTOMATION_JOBS[i].id === jobId) {
      var c = AUTOMATION_JOBS[i].retry648;
      if (!c) return null;
      return { tentativas: Math.max(1, Number(c.tentativas) || 3), esperaMin: Math.max(1, Number(c.esperaMin) || 15) };
    }
  }
  return null;
}

function retryEstado648_() {
  try {
    var raw = props_().getProperty(RETRY648_PROP_);
    var st = raw ? JSON.parse(raw) : {};
    return (st && typeof st === 'object' && !Array.isArray(st)) ? st : {};
  } catch (e) { return {}; }
}

function retrySalvar648_(estado) {
  try { props_().setProperty(RETRY648_PROP_, JSON.stringify(estado || {})); } catch (e) {}
}

/** Chave do ciclo agendado atual (diário/semanal: data do disparo; intervalo: janela). */
function retryCiclo648_(job, now) {
  try {
    var disparo = ultimoDisparoAgendado_(job, now);
    if (disparo) return 'd' + Utilities.formatDate(disparo, getTimeZone_(), 'yyyy-MM-dd');
  } catch (e) {}
  var janelaH = Math.max(0.25, Number(job && job.expected) || 1);
  return 'h' + Math.floor(now.getTime() / (janelaH * 3600000));
}

/** Garante exatamente um gatilho one-shot para a próxima tentativa pendente. */
function retryGarantirTrigger648_() {
  try {
    var estado = retryEstado648_();
    var agora = Date.now();
    var proxima = 0;
    Object.keys(estado).forEach(function (k) {
      var st = estado[k];
      if (st && !st.esgotadoEm && st.proximaEm) {
        var t = Date.parse(st.proximaEm);
        if (!isNaN(t) && (!proxima || t < proxima)) proxima = t;
      }
    });
    apagarTriggersFn627_(RETRY648_HANDLER_);
    apagarTriggersFn627_(RETRY652_HANDLER_LEGADO_); // 652: limpa o gatilho morto das 4.6.39/4.6.40
    if (proxima) {
      ScriptApp.newTrigger(RETRY648_HANDLER_).timeBased().after(Math.max(60000, proxima - agora)).create();
    }
  } catch (e) { console.warn('Retry 648 trigger: ' + e.message); }
}

/**
 * Agenda a próxima tentativa após a tentativa `tentativaFeita`.
 * Devolve true se agendou; false se as tentativas esgotaram (o
 * monitor passa a poder alertar, com o dedup 582/595 vigente).
 */
function retryAgendar648_(jobId, tentativaFeita, ciclo, recuperacao, esperaMinOverride, reagendamentos652) {
  var cfg = retryConfig648_(jobId);
  if (!cfg) return false;
  var estado = retryEstado648_();
  var agora = Date.now();
  if (tentativaFeita >= cfg.tentativas) {
    estado[jobId] = { tentativa: tentativaFeita, total: cfg.tentativas, proximaEm: '', ciclo: ciclo || '', recuperacao: !!recuperacao, esgotadoEm: new Date(agora).toISOString(), reagendamentos: Math.max(0, Number(reagendamentos652) || 0) };
    retrySalvar648_(estado);
    retryGarantirTrigger648_();
    return false;
  }
  var espera = Math.max(1, Number(esperaMinOverride) || cfg.esperaMin);
  estado[jobId] = { tentativa: tentativaFeita, total: cfg.tentativas, proximaEm: new Date(agora + espera * 60000).toISOString(), ciclo: ciclo || '', recuperacao: !!recuperacao, esgotadoEm: '', reagendamentos: Math.max(0, Number(reagendamentos652) || 0) };
  retrySalvar648_(estado);
  retryGarantirTrigger648_();
  return true;
}

function retryLimpar648_(jobId) {
  var estado = retryEstado648_();
  if (!estado[jobId]) return;
  delete estado[jobId];
  retrySalvar648_(estado);
  retryGarantirTrigger648_();
}

/** Retry pendente e válido (gatilho ainda dentro da janela tolerada). */
function retryPendente648_(jobId, now) {
  var st = retryEstado648_()[jobId];
  if (!st || st.esgotadoEm || !st.proximaEm) return null;
  var prox = Date.parse(st.proximaEm);
  if (isNaN(prox)) return null;
  if ((now.getTime() - prox) > 45 * 60000) return null; // gatilho perdido: a manutenção reagenda
  return st;
}

/**
 * Gancho pós-execução: agenda a próxima tentativa em falha, limpa o
 * estado em sucesso/parcial/ignorado e devolve o prefixo para o
 * detalhe registrado ("Tentativa X de N · ..."). Nunca lança.
 */
function retryAposExecucao648_(jobId, status) {
  try {
    var cfg = retryConfig648_(jobId);
    if (!cfg) return null;
    var ctx = (retry648Contexto_ && retry648Contexto_.jobId === jobId) ? retry648Contexto_ : null;
    if (status !== 'erro') {
      retryLimpar648_(jobId);
      if (ctx && (ctx.tentativa > 1 || ctx.recuperacao)) return { prefixo: 'Tentativa ' + ctx.tentativa + ' de ' + cfg.tentativas + (ctx.recuperacao ? ' (recuperação automática)' : '') + ' · ' };
      return null;
    }
    var tentativaFeita = ctx ? ctx.tentativa : 1;
    var ciclo = ctx && ctx.ciclo ? ctx.ciclo : retryCiclo648_(jobEfetivo627_(jobId), new Date());
    var agendou = retryAgendar648_(jobId, tentativaFeita, ciclo, !!(ctx && ctx.recuperacao));
    return {
      prefixo: 'Tentativa ' + tentativaFeita + ' de ' + cfg.tentativas +
        (ctx && ctx.recuperacao ? ' (recuperação automática)' : '') +
        (agendou ? ' · nova tentativa em ~' + cfg.esperaMin + ' min · ' : ' · tentativas esgotadas · '),
      agendou: agendou
    };
  } catch (e) {
    console.warn('Retry 648 pós-execução: ' + e.message);
    return null;
  }
}

/** Handler do gatilho one-shot: executa a tentativa devida mais antiga. */
// 652: entrada pública do gatilho. No modelo SLCore o loader do
// projeto do usuário expõe retryJob648() e delega para cá via
// __call; função com sufixo '_' é privada da biblioteca e não pode
// ser handler nem ser chamada pelo loader.
function retryJob648() { return retryJob648_(); }
function retryJob648_() {
  var estado = retryEstado648_();
  var agora = Date.now();
  var devidas = Object.keys(estado).filter(function (k) {
    var st = estado[k];
    return st && !st.esgotadoEm && st.proximaEm && Date.parse(st.proximaEm) <= agora + 30000;
  }).sort(function (a, b) { return Date.parse(estado[a].proximaEm) - Date.parse(estado[b].proximaEm); });
  if (!devidas.length) { retryGarantirTrigger648_(); return { ok: true, skipped: true, message: 'Nenhuma tentativa devida.' }; }
  var jobId = devidas[0];
  var st = estado[jobId];
  var job = jobEfetivo627_(jobId);
  if (!job || job.enabled627 === false || !retryConfig648_(jobId)) {
    retryLimpar648_(jobId);
    return { ok: true, skipped: true, message: 'Retry cancelado (job desligado ou sem retry).' };
  }
  var fns = {
    snapshot: function () { return recordDailySnapshot(); },
    backup: function () { return backupDiario(); },
    dca: function () { return sendWeeklyDcaAlert(); },
    weekly: function () { return sendWeeklySummary(); },
    monthly: function () { return sendMonthlyReportIfNeeded(); },
    aave: function () { return sendAaveLoanAlert(); },
    aquecimento: function () { return aquecerDashboard(false); },
    aaveDebt: function () { return accrualAaveDebt(); },
    benchmarks: function () { return benchAutomacaoDiaria(); }
  };
  if (!fns[jobId]) { retryLimpar648_(jobId); return { ok: true, skipped: true, message: 'Retry sem executor.' }; }
  retry648Contexto_ = { jobId: jobId, tentativa: (Number(st.tentativa) || 0) + 1, total: Number(st.total) || 3, ciclo: st.ciclo || '', recuperacao: !!st.recuperacao };
  try {
    fns[jobId]();
  } catch (e) {
    // executarJob_ já registrou o erro e agendou a próxima tentativa.
    console.warn('Retry 648 ' + jobId + ': ' + e.message);
  } finally {
    retry648Contexto_ = null;
  }
  retryGarantirTrigger648_();
  return { ok: true, job: jobId };
}

/**
 * Manutenção do retry dentro do monitor (roda mesmo com o aviso de
 * falha desligado — recuperação não é notificação): segura o alerta
 * enquanto há tentativa pendente, reagenda gatilho perdido, cobre
 * falha registrada sem estado e dispara a recuperação de disparo
 * perdido (diário/semanal que não rodou até 1h após o horário —
 * o prazo de statusDisparoPerdido_) uma vez por ciclo, antes de
 * qualquer alerta. Devolve o mapa de jobs que NÃO devem alertar
 * nesta rodada.
 */
function retryManutencao648_(status, now) {
  var excluidos = {};
  try {
    var estado = retryEstado648_();
    (status.jobs || []).forEach(function (j) {
      var cfg = retryConfig648_(j.id);
      if (!cfg || !j.triggerOk || j.disabled) return;
      var job = jobEfetivo627_(j.id);
      if (!job) return;
      var ciclo = retryCiclo648_(job, now);
      var st = estado[j.id];
      if (st && !st.esgotadoEm && st.proximaEm) {
        if (retryPendente648_(j.id, now)) { excluidos[j.id] = true; return; }
        // Gatilho one-shot perdido: reagenda a mesma tentativa, com
        // teto (652). Se a tentativa não executar nem após os
        // reagendamentos, o estado esgota e o alerta sai nesta
        // rodada — o aviso nunca fica segurado sem prazo.
        var reag652 = Math.max(0, Number(st.reagendamentos) || 0);
        if (reag652 >= RETRY652_MAX_REAGENDAMENTOS_) {
          estado[j.id] = { tentativa: Number(st.tentativa) || 0, total: Number(st.total) || cfg.tentativas, proximaEm: '', ciclo: st.ciclo || ciclo, recuperacao: !!st.recuperacao, esgotadoEm: now.toISOString(), reagendamentos: reag652, motivo652: 'tentativa-nao-executou' };
          retrySalvar648_(estado);
          retryGarantirTrigger648_();
          return; // sem exclusão: alerta normal
        }
        retryAgendar648_(j.id, Number(st.tentativa) || 0, st.ciclo || ciclo, !!st.recuperacao, undefined, reag652 + 1);
        excluidos[j.id] = true;
        return;
      }
      if (st && st.esgotadoEm && st.ciclo === ciclo) return; // esgotado neste ciclo: alerta normal
      // Disparo perdido (não rodou): recuperação automática imediata.
      if (j.missedHours !== null && j.missedHours !== undefined) {
        retryAgendar648_(j.id, 0, ciclo, true, 1);
        excluidos[j.id] = true;
        return;
      }
      // Falha registrada sem estado de retry (gatilho perdido ou
      // falha anterior ao 648): retoma o ciclo a partir dela.
      if (j.last && j.last.status === 'erro') {
        var idadeFalhaH = (now.getTime() - new Date(j.last.when).getTime()) / 3600000;
        if (idadeFalhaH <= Math.max(1, Number(job.expected) || 1)) {
          retryAgendar648_(j.id, 1, ciclo, false);
          excluidos[j.id] = true;
        }
      }
    });
  } catch (e) { console.warn('Retry 648 manutenção: ' + e.message); }
  return excluidos;
}

/** Executa um job registrando sucesso/erro e a duração. */
function executarJob_(jobId, jobName, fn) {
  var started = Date.now();
  // Heartbeat de início: prova de que o gatilho disparou, mesmo se o
  // registro da execução falhar depois.
  try { props_().setProperty('JOB_LAST_STARTED_' + String(jobId || ''), new Date(started).toISOString()); } catch (eHb) {}
  try {
    var result = fn();
    var detail = (result && (result.message || result.mensagem)) || (jobName + ' executado.');
    var status = 'ok';
    if (result && (result.success === false || result.sent === false || result.ok === false)) status = 'erro';
    if (result && result.partial) status = 'parcial';
    if (result && result.skipped) { status = 'ignorado'; detail = 'Ignorado: ' + detail; }
    var retry648 = retryAposExecucao648_(jobId, status);
    if (retry648 && retry648.prefixo) detail = retry648.prefixo + detail;
    var log = registrarExecucao_('job', jobId, status, detail, '', Date.now() - started);
    if (log && log.ok === false) {
      if (result && typeof result === 'object') result.logError = log.error;
      else result = { success: true, message: (result && result.message) || (jobName + ' executado.'), logError: log.error };
    }
    return result;
  } catch (e) {
    var retry648e = retryAposExecucao648_(jobId, 'erro');
    var detalheErro = (retry648e && retry648e.prefixo ? retry648e.prefixo : '') + e.message;
    var logErro = registrarExecucao_('job', jobId, 'erro', detalheErro, '', Date.now() - started);
    if (logErro && logErro.ok === false) e.message = e.message + ' (falha ao registrar execução: ' + logErro.error + ')';
    throw e;
  }
}

/** Próxima execução prevista, aproximada. */
function proximaExecucao_(job, now) {
  var tz = getTimeZone_();
  var s = job.schedule || {};
  if (s.type === 'hourly') {
    return Utilities.formatDate(new Date(now.getTime() + 3600000), tz, 'dd/MM HH:00');
  }
  if (s.type === 'hours') {
    return Utilities.formatDate(new Date(now.getTime() + Math.max(1, Number(s.hours) || 1) * 3600000), tz, 'dd/MM HH:00');
  }
  if (s.type === 'minutes') {
    return Utilities.formatDate(new Date(now.getTime() + Math.max(1, Number(s.minutes) || 15) * 60000), tz, 'dd/MM HH:mm');
  }
  if (s.type === 'daily') {
    var d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), s.hour, s.minute || 0, 0);
    if (d.getTime() <= now.getTime()) d.setDate(d.getDate() + 1);
    return Utilities.formatDate(d, tz, 'dd/MM HH:mm');
  }
  if (s.type === 'weekly') {
    var w = new Date(now.getFullYear(), now.getMonth(), now.getDate(), s.hour, s.minute || 0, 0);
    var diff = (s.weekday - w.getDay() + 7) % 7;
    w.setDate(w.getDate() + diff);
    if (w.getTime() <= now.getTime()) w.setDate(w.getDate() + 7);
    return Utilities.formatDate(w, tz, 'dd/MM HH:mm');
  }
  return '';
}

/** Texto da agenda no fuso da PLANILHA (o gatilho roda no fuso do script). */
function scheduleTextJob_(job) {
  var s = job.schedule || {};
  var dias = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  if (s.type === 'minutes') return 'A cada ' + Number(s.minutes) + ' min';
  if (s.type === 'hours') return Number(s.hours) === 1 ? 'A cada hora' : 'A cada ' + Number(s.hours) + ' horas';
  if (s.type === 'daily') {
    var d = disparoJob_(s.hour, null, s.minute || 0);
    var hh = d ? d.hhmm : ('0' + Number(s.hour)).slice(-2) + ':' + ('0' + Number(s.minute || 0)).slice(-2);
    return (job.id === 'monthly' ? 'Checagem diária · ' : 'Diário · ') + hh;
  }
  if (s.type === 'weekly') {
    var w = disparoJob_(s.hour, s.weekday, s.minute || 0);
    if (w) return dias[w.weekday] + ' · ' + w.hhmm;
  }
  return job.scheduleText || '';
}

/**
 * B82: job diário/semanal COM última execução que perdeu o disparo mais
 * recente (última antes do disparo, prazo de 1h já vencido). Sem isso o
 * snapshot só amarelava ~42h e avermelhava ~60h depois da última.
 */
function statusDisparoPerdido_(job, now, last) {
  if (!last || job.id === 'monthly') return null;
  var disparo = ultimoDisparoAgendado_(job, now);
  if (!disparo) return null;
  if (!(new Date(last.when).getTime() < disparo.getTime() - 5 * 60000)) return null;
  var prazo = disparo.getTime() + 3600000;
  if (now.getTime() <= prazo) return null;
  var missed = Math.round(((now.getTime() - prazo) / 3600000) * 10) / 10;
  var limite = job.schedule && job.schedule.type === 'weekly' ? 24 : 12;
  return missed > limite
    ? { light: 'red', statusText: 'Não executou — verifique os gatilhos', missedHours: missed }
    : { light: 'yellow', statusText: 'Atrasado', missedHours: missed };
}

function disparoJob_(horaScript, weekdayScript, minutoScript) {
  try {
    var tzPlanilha = getTimeZone_() || 'America/Sao_Paulo';
    var tzScript = Session.getScriptTimeZone() || tzPlanilha;
    var base = fromIsoDate_(Utilities.formatDate(new Date(), tzScript, 'yyyy-MM-dd'));
    if (weekdayScript !== null && weekdayScript !== undefined) {
      base.setDate(base.getDate() + ((Number(weekdayScript) - base.getDay() + 7) % 7));
    }
    var iso = Utilities.formatDate(base, tzScript, 'yyyy-MM-dd');
    var disparo = Utilities.parseDate(iso + ' ' + ('0' + Number(horaScript)).slice(-2) + ':' + ('0' + Number(minutoScript || 0)).slice(-2) + ':00', tzScript, 'yyyy-MM-dd HH:mm:ss');
    var hhmm = Utilities.formatDate(disparo, tzPlanilha, 'HH:mm');
    if (!/^\d{2}:\d{2}$/.test(hhmm)) return null;
    return { hhmm: hhmm, weekday: fromIsoDate_(Utilities.formatDate(disparo, tzPlanilha, 'yyyy-MM-dd')).getDay() };
  } catch (e) {
    return null;
  }
}

/** Último disparo agendado (diário/semanal) até agora; null sem agenda. */
function ultimoDisparoAgendado_(job, now) {
  try {
    var s = job.schedule || {};
    if ((s.type !== 'daily' && s.type !== 'weekly') || s.hour === undefined) return null;
    var tzScript = Session.getScriptTimeZone() || getTimeZone_();
    var hojeIso = Utilities.formatDate(now, tzScript, 'yyyy-MM-dd');
    var base = fromIsoDate_(hojeIso);
    if (s.type === 'weekly') base.setDate(base.getDate() - ((base.getDay() - Number(s.weekday || 0) + 7) % 7));
    var mk = function (d) {
      var iso = Utilities.formatDate(d, tzScript, 'yyyy-MM-dd');
      return Utilities.parseDate(iso + ' ' + ('0' + Number(s.hour)).slice(-2) + ':' + ('0' + Number(s.minute || 0)).slice(-2) + ':00', tzScript, 'yyyy-MM-dd HH:mm:ss');
    };
    var disparo = mk(base);
    if (disparo.getTime() > now.getTime()) {
      base.setDate(base.getDate() - (s.type === 'weekly' ? 7 : 1));
      disparo = mk(base);
    }
    return disparo;
  } catch (eDisp) { return null; }
}

/**
 * Job diário/semanal que NUNCA executou mas já perdeu um disparo depois
 * do início do log: é atraso, não "aguardando". Prazo = disparo + 1h;
 * vermelho após 12h (diário) ou 24h (semanal) de atraso, igual ao ramo
 * com última execução. Sem disparo perdido, devolve null.
 */
function statusPrimeiraExecucao_(job, now, inicioMs) {
  var disparo = ultimoDisparoAgendado_(job, now);
  if (!disparo || !(disparo.getTime() > inicioMs)) return null;
  var prazo = disparo.getTime() + 3600000;
  if (now.getTime() <= prazo) return null;
  var missed = Math.round(((now.getTime() - prazo) / 3600000) * 10) / 10;
  var limite = job.schedule && job.schedule.type === 'weekly' ? 24 : 12;
  return missed > limite
    ? { light: 'red', statusText: 'Não executou — verifique os gatilhos', missedHours: missed }
    : { light: 'yellow', statusText: 'Atrasado', missedHours: missed };
}

/** Token interno do status de automações (não exposto ao navegador). */
function automationStatusToken_() {
  var props = props_();
  var token = props.getProperty('AUTOMATION_STATUS_TOKEN');
  if (!token) {
    token = Utilities.getUuid();
    props.setProperty('AUTOMATION_STATUS_TOKEN', token);
  }
  return token;
}

/** Status de todos os jobs + últimas execuções (inclui entregas de alerta). */
function getAutomationStatus(force) {
  exigirDonoWeb_();
  return buildAutomationStatus_(force, automationStatusToken_());
}

/** Construtor interno; só aceita o token do servidor. */
function buildAutomationStatus_(force, internalToken) {
  if (!internalToken || internalToken !== automationStatusToken_()) throw new Error('Acesso restrito.');
  garantirTriggerHalving_();
  garantirTriggerAquecerDashboard_();
  garantirAquecimentoInicial_();
  garantirTriggerAaveDebt_();
  garantirTriggerMonitor_();
  try { garantirTriggerBackup_(); } catch (eBackupTrigger) { console.warn('Trigger de backup: ' + eBackupTrigger.message); }
  try { garantirTriggerBenchmarks_(); } catch (eBenchTrigger) { console.warn('Trigger do comparativo: ' + eBenchTrigger.message); }
  var cache = CacheService.getScriptCache();
  var statusKey = chaveCache597_(APP.CACHE.AUTO_STATUS); // 597: status é dado do usuário — chave com escopo
  if (!force && statusKey) {
    try {
      var cached = cache.get(statusKey);
      if (cached) {
        try { return JSON.parse(cached); } catch (eParse) {}
      }
    } catch (eRead) { console.warn('Cache de automações indisponível: ' + eRead.message); }
  }
  var ss = getSpreadsheet_();
  var runs = readExecucoes_(ss, 5000);
  var handlers = {};
  try {
    ScriptApp.getProjectTriggers().forEach(function (t) { handlers[t.getHandlerFunction()] = true; });
  } catch (e) { console.warn('Gatilhos indisponíveis: ' + e.message); }

  var nomes = {};
  AUTOMATION_JOBS.forEach(function (j) { nomes[j.id] = j.nome; });
  nomes.aportes = 'Confirmação de aporte';

  var now = new Date();
  var props = props_();
  var logStartedAt = props.getProperty(APP.PROPERTIES.AUTOMATION_LOG_STARTED_AT);
  if (!logStartedAt) {
    logStartedAt = now.toISOString();
    try { props.setProperty(APP.PROPERTIES.AUTOMATION_LOG_STARTED_AT, logStartedAt); } catch (eLog) {}
  }
  var logAgeH = Math.max(0, (now.getTime() - new Date(logStartedAt).getTime()) / 3600000);
  var jobs = jobsEfetivos627_().map(function (j) {
    var last = null, lastAlert = null;
    runs.forEach(function (r) {
      if (r.job !== j.id) return;
      if (r.tipo === 'job') last = r;
      else if (r.tipo === 'alerta') lastAlert = r;
    });
    var falhasSeguidas = 0;
    for (var rj = runs.length - 1; rj >= 0; rj--) {
      var rr = runs[rj];
      if (rr.job !== j.id || rr.tipo !== 'job') continue;
      if (rr.status === 'erro') falhasSeguidas++;
      else break;
    }
    var execRecentes = 0, errosRecentes = 0;
    for (var rk = runs.length - 1; rk >= 0 && execRecentes < 5; rk--) {
      var rrk = runs[rk];
      if (rrk.job !== j.id || rrk.tipo !== 'job') continue;
      execRecentes++;
      if (rrk.status === 'erro') errosRecentes++;
    }
    // 595: backup não usa o histórico de falhas intermitentes —
    // o status dele reflete só a última execução (ok/erro).
    var falhaIntermitente = j.id !== 'backup' && execRecentes >= 3 && (errosRecentes / execRecentes) >= 0.5;
    var firstSeenKey = 'AUTOMATION_JOB_FIRST_SEEN_' + j.id;
    var firstSeen = props.getProperty(firstSeenKey);
    if (!firstSeen) { firstSeen = now.toISOString(); try { props.setProperty(firstSeenKey, firstSeen); } catch (eFirst) {} }
    var jobAgeH = Math.max(0, (now.getTime() - new Date(firstSeen).getTime()) / 3600000);
    if (j.id === 'monitor') {
      var heartbeat = props.getProperty('MONITOR_LAST_STARTED_AT');
      if (heartbeat && (!last || new Date(heartbeat).getTime() > new Date(last.when).getTime())) {
        last = {
          when: heartbeat,
          whenLabel: Utilities.formatDate(new Date(heartbeat), getTimeZone_(), 'dd/MM HH:mm'),
          tipo: 'job', job: 'monitor', status: 'ok', detalhe: 'Execução em andamento.', duracaoMs: 0
        };
      }
    }
    if (j.fn === 'aquecerDashboard') {
      try {
        var warmD = JSON.parse(props.getProperty('DASH_WARM_STATUS') || 'null');
        var warmAt = Number(props.getProperty('DASH_WARM_AT') || 0);
        var warmWhen = warmD && warmD.when ? warmD.when : (warmAt ? new Date(warmAt).toISOString() : '');
        if (warmWhen && (!last || new Date(warmWhen).getTime() > new Date(last.when).getTime())) {
          last = {
            when: warmWhen,
            whenLabel: Utilities.formatDate(new Date(warmWhen), getTimeZone_(), 'dd/MM HH:mm'),
            tipo: 'job', job: j.id,
            status: (warmD && warmD.status) || 'ok',
            detalhe: (warmD && warmD.detalhe) || 'Caches precomputados.',
            duracaoMs: (warmD && warmD.duracaoMs) || 0
          };
        }
      } catch (eWarmD) {}
    }
    if (j.fn === 'aquecerHalving') {
      try {
        var warm = JSON.parse(props.getProperty(APP.PROPERTIES.HALVING_WARM) || 'null');
        if (warm && warm.when && (!last || new Date(warm.when).getTime() > new Date(last.when).getTime())) {
          last = {
            when: warm.when,
            whenLabel: Utilities.formatDate(new Date(warm.when), getTimeZone_(), 'dd/MM HH:mm'),
            tipo: 'job',
            job: j.id,
            status: warm.status || 'ok',
            detalhe: warm.detalhe || '',
            duracaoMs: warm.duracaoMs || 0
          };
        }
      } catch (eWarm) {}
    }
    // 204: heartbeat genérico — JOB_LAST_STARTED_<id> mais novo que o
    // último registro prova execução mesmo se o registro falhou
    // (LOG_FALHA_<id> marca degradado em vez de "Não executou").
    try {
      var hb204 = props.getProperty('JOB_LAST_STARTED_' + j.id);
      var hbFalha204 = props.getProperty('LOG_FALHA_' + j.id);
      if (hb204 && (!last || new Date(hb204).getTime() > new Date(last.when).getTime())) {
        // 658 (bateria): a marca de falha de registro só degrada a
        // execução a que pertence (falha >= início dela); marca
        // antiga de outra execução não mascara execução boa.
        var hbFalhaTs204 = hbFalha204 ? Date.parse(String(hbFalha204).slice(0, 24)) : NaN;
        var hbDegradado204 = !!hbFalha204 && !isNaN(hbFalhaTs204) && hbFalhaTs204 >= new Date(hb204).getTime() - 1000;
        last = {
          when: hb204,
          whenLabel: Utilities.formatDate(new Date(hb204), getTimeZone_(), 'dd/MM HH:mm'),
          tipo: 'job', job: j.id,
          status: hbDegradado204 ? 'degradado' : 'ok',
          detalhe: hbDegradado204 ? 'Executou, mas o registro falhou (' + hbFalha204 + ').' : 'Execução registrada pelo heartbeat.',
          duracaoMs: 0
        };
      }
    } catch (eHb204) {}
    if (j.id === 'backup') {
      // Reconcilia com a evidência do Drive: backup Automático recente na
      // pasta é execução real mesmo se a linha da aba Execuções se perdeu
      // (registro falho/restore) — sem isso o status dizia "Atrasado"
      // contradizendo a lista de backups.
      try {
        var bkDrive = backupsDaPasta_(pastaBackup_()).filter(function (b) { return b.tipo === 'automatico'; })[0];
        if (bkDrive && bkDrive.atualizado && (!last || bkDrive.atualizado > new Date(last.when).getTime())) {
          last = {
            when: new Date(bkDrive.atualizado).toISOString(),
            whenLabel: Utilities.formatDate(new Date(bkDrive.atualizado), getTimeZone_(), 'dd/MM HH:mm'),
            tipo: 'job', job: 'backup', status: 'ok',
            detalhe: 'Backup automático no Drive (' + bkDrive.nome + ').', duracaoMs: 0
          };
        }
      } catch (eBkDrive) {}
    }
    var triggerOk = !!handlers[j.fn];
    var missedHours = null;
    var ageH = last ? (now.getTime() - new Date(last.when).getTime()) / 3600000 : null;
    var light = 'red', statusText = 'Sem gatilho';
    var semDividaAave = false;
    if (j.id === 'aaveDebt') {
      try { var lA = getAaveLoan_(); semDividaAave = !(lA && cleanNumber_(lA.debtUsd) > 0); } catch (eLA) { semDividaAave = false; }
    }
    // Pendência do mensal derivada também do último envio: mês anterior
    // vencido sem envio é pendente mesmo sem a propriedade registrada
    // (a checagem com canais desligados não registrava nada).
    var monthlyPendenteMes = '';
    if (j.id === 'monthly') {
      var mesAnteriorKey = Utilities.formatDate(new Date(now.getFullYear(), now.getMonth() - 1, 1), getTimeZone_(), 'yyyy-MM');
      var ultimoMensal = props.getProperty(APP.PROPERTIES.LAST_MONTHLY_REPORT) || '';
      monthlyPendenteMes = props.getProperty('MONTHLY_REPORT_PENDING') || (ultimoMensal < mesAnteriorKey ? mesAnteriorKey : '');
    }
    var monthlyPendente = j.id === 'monthly' && !!monthlyPendenteMes;
    var monthlyPausado = false;
    if (monthlyPendente && !notifLigada_('monthly')) {
      try { props.deleteProperty('MONTHLY_REPORT_PENDING'); props.deleteProperty('MONTHLY_REPORT_SENT_CHANNELS'); } catch (ePendClear) {}
      monthlyPendente = false;
    } else if (monthlyPendente && !avisoCanais_('monthly').algum) {
      monthlyPausado = true;
    }
    var desligado = j.enabled627 === false || jobNotificacaoDesligado_(j.id) || (j.id === 'aquecimento' && props.getProperty('DASH_WARM_OFF') === '1');
    // 595: status do backup só pela última execução (ver helper).
    var stBackup595 = (j.id === 'backup') ? statusUltimaExecucao595_(last, falhasSeguidas, ageH, j.warn) : null;
    if (semDividaAave) {
      light = 'green'; statusText = 'Sem dívida';
    } else if (desligado && !monthlyPendente) {
      light = 'off'; statusText = triggerOk ? 'Desligado' : 'Desligado (sem gatilho)';
    } else if (!triggerOk) {
      light = 'red'; statusText = 'Sem gatilho';
    } else if (j.id === 'monitor' && !notifBool_(APP.PROPERTIES.NOTIFY_AUTOMACAO, NOTIF_DEFAULTS.automacao)) {
      if (last && ageH > j.red) { light = 'red'; statusText = 'Monitor parado (aviso desligado)'; }
      else { light = 'yellow'; statusText = 'Aviso de automação desligado'; }
    } else if (j.id === 'monitor' && last && last.status === 'ignorado') {
      light = 'yellow'; statusText = 'Aviso de automação desligado';
    } else if (monthlyPausado) {
      light = 'yellow'; statusText = 'Relatório de ' + monthlyPendenteMes + ' pendente — aguardando canal (canais desligados)';
    } else if (monthlyPendente) {
      light = 'red'; statusText = 'Relatório mensal pendente (' + monthlyPendenteMes + ')';
    } else if (!last) {
      // Diário/semanal sem nenhuma execução: se um disparo já passou
      // depois do início do log, é atraso (não "aguardando").
      var spSemLast = statusPrimeiraExecucao_(j, now, new Date(j.id === 'monitor' ? firstSeen : logStartedAt).getTime());
      if (spSemLast) {
        light = spSemLast.light; statusText = spSemLast.statusText; missedHours = spSemLast.missedHours;
      } else {
        // 184: job novo (ex.: aquecimento recem-instalado) mede a espera
        // desde a primeira vez que ELE foi visto, nao desde o inicio do
        // log geral — senao nasce vermelho "Nunca executou" com o
        // gatilho ativo e a proxima execucao ainda no futuro.
        var primeiraIdade = (j.id === 'monitor' || j.id === 'aquecimento') ? jobAgeH : logAgeH;
        var primeiraLimite = j.id === 'monitor' ? j.warn : (Number(j.expected) || 1) + 0.25;
        if (primeiraIdade < primeiraLimite) {
          light = 'yellow'; statusText = 'Aguardando 1ª execução';
        } else {
          light = 'red'; statusText = 'Nunca executou';
        }
      }
    } else if (last.status === 'degradado' && j.id === 'halving') {
      var degradadoDesde = props.getProperty('HALVING_DEGRADED_SINCE') || '';
      if (!degradadoDesde && last && last.when) {
        degradadoDesde = last.when;
        try { props.setProperty('HALVING_DEGRADED_SINCE', degradadoDesde); } catch (eDegSet) {}
      }
      var degradadoH = degradadoDesde ? Math.max(0, (now.getTime() - new Date(degradadoDesde).getTime()) / 3600000) : 0;
      if (degradadoH > 6 || ageH > j.red) { light = 'red'; statusText = 'Fonte externa indisponível há muito tempo'; }
      else { light = 'yellow'; statusText = 'Fonte externa indisponível'; }
    } else if (last.status === 'degradado' && ageH <= j.red) {
      light = 'yellow'; statusText = 'Execução degradada';
    } else if (last.status === 'degradado') {
      light = 'red'; statusText = 'Execução degradada e parada';
    } else if (stBackup595) {
      // 595: backup falhou na última execução — selo direto, sem
      // "Falhas intermitentes". Última execução ok não entra aqui:
      // cai no fluxo normal de idade e fica Ativo.
      light = stBackup595.light; statusText = stBackup595.statusText;
    } else if (falhaIntermitente) {
      light = 'red'; statusText = 'Falhas intermitentes';
    } else if (last.status === 'erro' && (falhasSeguidas >= 2 || ageH > j.warn)) {
      light = 'red'; statusText = 'Falhou e não se recuperou';
    } else if (last.status === 'erro') {
      light = 'yellow'; statusText = 'Falhou recentemente (pode recuperar)';
    } else if (statusDisparoPerdido_(j, now, last)) {
      var spPerdido = statusDisparoPerdido_(j, now, last);
      light = spPerdido.light; statusText = spPerdido.statusText; missedHours = spPerdido.missedHours;
    } else if (ageH > j.red + Math.max(0.25, j.expected || 0)) {
      light = 'red'; statusText = 'Não executou — verifique os gatilhos';
    } else if (ageH > j.warn + Math.max(0.25, (j.expected || 0) / 2)) {
      light = 'yellow'; statusText = 'Atrasado';
    } else {
      light = 'green'; statusText = 'Ativo';
    }
    // 648: com tentativa automática pendente, o selo diz isso (amarelo,
    // sem fingir recuperação nem esconder a falha): a próxima tentativa
    // está agendada e o alerta só sai se ela também falhar.
    var retry648Info = null;
    try {
      var cfgR648 = retryConfig648_(j.id);
      if (cfgR648 && triggerOk && !desligado && !semDividaAave) {
        var stEsgotado648 = retryEstado648_()[j.id];
        if (stEsgotado648 && stEsgotado648.esgotadoEm && falhasSeguidas >= 1) {
          // 658 (bateria): tentativas esgotadas = problema vermelho
          // direto — o alerta do monitor não pode depender de
          // contagem de falhas seguidas nem de selo amarelo herdado.
          light = 'red';
          statusText = 'Falhou ' + (Number(stEsgotado648.total) || cfgR648.tentativas) + ' vezes — tentativas esgotadas';
        }
        var stR648 = retryPendente648_(j.id, now);
        if (stR648) {
          var proxR648 = Date.parse(stR648.proximaEm);
          var minsR648 = Math.max(1, Math.round((proxR648 - now.getTime()) / 60000));
          retry648Info = { tentativa: (Number(stR648.tentativa) || 0) + 1, total: cfgR648.tentativas, proximaEm: stR648.proximaEm, recuperacao: !!stR648.recuperacao };
          light = 'yellow';
          statusText = stR648.recuperacao
            ? 'Atrasado — recuperação automática em ~' + minsR648 + ' min'
            : 'Falhou — nova tentativa em ~' + minsR648 + ' min (' + retry648Info.tentativa + ' de ' + cfgR648.tentativas + ')';
        }
      }
    } catch (eR648) {}
    return {
      id: j.id,
      nome: j.nome,
      categoria: j.categoria,
      scheduleText: scheduleTextJob_(j),
      triggerOk: triggerOk,
      light: light,
      statusText: statusText,
      expected: j.expected,
      warn: j.warn,
      red: j.red,
      ageHours: ageH === null ? null : Math.round(ageH * 10) / 10,
      missedHours: missedHours,
      last: last,
      lastAlert: lastAlert,
      disabled: desligado,
      enabled: j.enabled627 !== false,
      schedule: j.schedule,
      editTipo: (j.schedule.type === 'daily' || j.schedule.type === 'weekly') ? j.schedule.type : 'intervalo',
      nextRun: (triggerOk && !desligado) ? (j.schedule&&j.schedule.type==='minutes'&&last?Utilities.formatDate(new Date(Math.max(now.getTime(),new Date(last.when).getTime()+Math.max(1,Number(j.schedule.minutes)||15)*60000)),getTimeZone_(),'dd/MM HH:mm'):proximaExecucao_(j, now)) : '',
      note: j.note || '',
      runNow: !!j.runNow,
      retry648: retry648Info
    };
  });

  // 632: historico dos ultimos 2 dias para o botao Ver historico.
  var limite2d = now.getTime() - 48 * 3600000;
  var historico2d = runs.filter(function (r) { return new Date(r.when).getTime() >= limite2d; }).slice(-300).reverse().map(function (r) {
    return {
      when: r.when,
      whenLabel: r.whenLabel,
      tipo: r.tipo,
      job: r.job,
      jobNome: nomes[r.job] || r.job || 'Sistema',
      status: r.status,
      detalhe: r.detalhe,
      canal: r.canal,
      duracaoMs: r.duracaoMs
    };
  });
  var history = runs.slice(-20).reverse().map(function (r) {
    return {
      when: r.when,
      whenLabel: r.whenLabel,
      tipo: r.tipo,
      job: r.job,
      jobNome: nomes[r.job] || r.job || 'Sistema',
      status: r.status,
      detalhe: r.detalhe,
      canal: r.canal,
      duracaoMs: r.duracaoMs
    };
  });

  var payload = {
    success: true,
    jobs: jobs,
    history: history,
    historico2d: historico2d,
    summary: {
      total: jobs.length,
      green: jobs.filter(function (j) { return j.light === 'green'; }).length,
      yellow: jobs.filter(function (j) { return j.light === 'yellow'; }).length,
      red: jobs.filter(function (j) { return j.light === 'red'; }).length,
      off: jobs.filter(function (j) { return j.light === 'off'; }).length
    },
    atualizacao600: (function () {
      var hora600 = hora600_627_();
      var trig600 = false;
      try { ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === AUTO600_HANDLER_) trig600 = true; }); } catch (e600) {}
      var mig600 = false; try { mig600 = !!migrado562_().migrado; } catch (eM600) {}
      return { ativo: autoUpdate508_(), migrado: mig600, hora: hora600.h, minuto: hora600.m, triggerOk: trig600 };
    })(),
    generatedAt: new Date().toISOString(),
    timezone: getTimeZone_(),
    logStartedAt: logStartedAt
  };
  try { if (statusKey) cache.put(statusKey, JSON.stringify(payload), APP.CACHE.AUTO_STATUS_SECONDS); } catch (ePut) {}
  return payload;
}

/**
 * Aviso de automação com problema.
 * Só considera jobs com trigger/scheduler instalado; job sem gatilho é tratado
 * como desativado e não gera alerta. Envia no máximo 1 aviso por job a cada 24h.
 */
function monitorAutomacoes(forcarTeste) {
  // 614: o gatilho horario chama esta funcao com o objeto de evento
  // do Apps Script (truthy). Sem normalizar, toda execucao agendada
  // rodava como TESTE: assunto "[TESTE]", dedup 24h/72h (582/595)
  // ignorado e AUTO_ALERT_SENT nunca gravado — e-mail de hora em
  // hora enquanto houvesse job com problema. So o literal true
  // (botao de teste) entra em modo teste. Mesmo padrao do lote 184
  // em aquecerDashboard.
  forcarTeste = forcarTeste === true;
  var started = Date.now();
  try { garantirTriggerMonitor_(); } catch (eTrigMon) {}
  try { props_().setProperty('MONITOR_LAST_STARTED_AT', new Date().toISOString()); } catch (eHeart) {}
  try {
    var r = monitorAutomacoes_(forcarTeste);
    var st = (r && r.success === false) ? 'erro' : ((r && r.disabled) ? 'ignorado' : 'ok');
    registrarExecucao_('job', 'monitor', st, (r && r.message) || 'Monitor executado.', '', Date.now() - started);
    return r;
  } catch (e) {
    registrarExecucao_('job', 'monitor', 'erro', e.message, '', Date.now() - started);
    throw e;
  }
}


/**
 * 582: assinatura da falha conhecida de um job (status + detalhe
 * normalizado, sem números/datas). Mesma assinatura = mesma
 * falha já avisada: o monitor não repete o aviso de hora em hora
 * nem todo dia — só volta a avisar se a falha MUDAR ou depois de
 * 3 dias. Job que se recupera limpa o registro e uma recaída
 * avisa na hora.
 */
function assinaturaFalha582_(j) {
  var base = String((j && j.statusText) || '') + '|' + String((j && j.last && j.last.status) || '') + '|' + String((j && j.last && j.last.detalhe) || '');
  return base.toLowerCase().replace(/\d{4}-\d{2}-\d{2}[t ]\d{2}:\d{2}(:\d{2})?/g, ' ').replace(/\d+/g, '#').replace(/\s+/g, ' ').trim().slice(0, 180);
}

/**
 * 595: status do backup só pela última execução. Se a última
 * falhou, o selo diz isso direto ("Falhou na última execução"):
 * amarelo na falha recente isolada, vermelho se a falha se
 * repetiu em seguida ou já passou do limite de atenção. Se a
 * última execução foi ok, devolve null e o status segue o fluxo
 * normal de idade (Ativo/Atrasado) — o histórico de falhas
 * antigas não mantém mais o selo "Falhas intermitentes" depois
 * de um backup bem-sucedido.
 */
function statusUltimaExecucao595_(last, falhasSeguidas, ageH, warnH) {
  if (!last || last.status !== 'erro') return null;
  var grave = (Number(falhasSeguidas) || 0) >= 2 || (ageH !== null && ageH !== undefined && ageH > (Number(warnH) || 0));
  return { light: grave ? 'red' : 'yellow', statusText: 'Falhou na última execução' };
}

/**
 * 595: backup — no máximo 1 aviso de falha por dia (24h) por
 * falha, somando Telegram e e-mail. Se qualquer canal já avisou
 * nas últimas 24h, não avisa de novo — nem se a assinatura da
 * falha mudar, nem se o backup oscilar entre falha e recuperação
 * dentro do dia. Depois de 24h, um novo aviso diário é permitido
 * enquanto a falha persistir (o backup não usa a janela de 72h
 * do 582). Tentativa sem entrega (attemptAt) não conta como
 * aviso e continua com a retentativa de 6h do monitor.
 */
function podeAvisarBackup595_(rec, agoraMs) {
  var ultimo = 0;
  if (typeof rec === 'string') ultimo = Date.parse(rec) || 0;
  else if (rec && typeof rec === 'object') ultimo = Math.max(Date.parse(rec.telegram || '') || 0, Date.parse(rec.email || '') || 0);
  if (!ultimo) return true;
  return ((Number(agoraMs) || Date.now()) - ultimo) >= 24 * 3600000;
}

function monitorAutomacoes_(forcarTeste) {
  // 627: monitor desligado na aba Automacoes nao avalia nem avisa.
  try { var jm627 = jobEfetivo627_('monitor'); if (jm627 && jm627.enabled627 === false && forcarTeste !== true) return { ok: true, skipped: true, disabled: true, message: 'Monitor de automações desligado.' }; } catch (eM627) {}
  // 614: defesa em profundidade — quem chama direto com o objeto
  // de evento do gatilho tambem cai em modo real; so true e teste.
  forcarTeste = forcarTeste === true;
  try {
    var status = buildAutomationStatus_(true, automationStatusToken_());
    // 648: manutenção do retry roda antes (e independente) do aviso:
    // segura o alerta enquanto há tentativa pendente, reagenda
    // gatilho perdido e dispara a recuperação de disparo perdido.
    // Só depois das tentativas esgotadas o job entra no fluxo de
    // alerta vigente (dedup 582/595).
    var retryExcluidos648 = retryManutencao648_(status, new Date());
    if (!notifBool_(APP.PROPERTIES.NOTIFY_AUTOMACAO, NOTIF_DEFAULTS.automacao)) return { ok: true, skipped: true, disabled: true, message: 'Aviso de falha em automação desligado.' };
    var canais = avisoCanais_('automacao');
    if (!canais.algum) return { ok: true, skipped: true, disabled: true, message: 'Aviso de falha em automação desligado.' };
    var temDividaAave = false;
    try { var lM = getAaveLoan_(); temDividaAave = !!(lM && cleanNumber_(lM.debtUsd) > 0); } catch (eMonA) {}
    var jobs = (status.jobs || []).filter(function (j) {
      if (j.id === 'aaveDebt' && !temDividaAave) return false;
      if (retryExcluidos648[j.id]) return false;
      return !!j.triggerOk && !!j.scheduleText && (j.light === 'red' || (j.light === 'yellow' && (j.id === 'snapshot' || j.id === 'backup')));
    });
    // 596 (D-N1): a carga/limpeza do AUTO_ALERT_SENT roda ANTES do
    // retorno de lista vazia. Antes, sem nenhum job em problema o
    // monitor retornava sem limpar o registro de um job recuperado
    // (limpeza do 582 só rodava com outro job em problema): uma
    // recaída com a mesma assinatura dentro das 72h ficava sem
    // aviso. Agora a recuperação limpa (e persiste) mesmo sem
    // problemas — respeitando o teto de 24h do backup (595).
    var props = props_();
    var hoje = toIsoDate_(new Date());
    var agora = Date.now();
    var sent = {};
    try { sent = JSON.parse(props.getProperty('AUTO_ALERT_SENT') || '{}') || {}; } catch (eSent) { sent = {}; }
    var recente = function (valor) {
      var t = Date.parse(valor);
      return !isNaN(t) && (agora - t) < 24 * 3600000;
    };
    var recCanal = function (rec, ch) {
      if (!rec) return false;
      if (typeof rec === 'string') return recente(rec);
      return recente(rec[ch]);
    };
    var mudou596 = false;
    Object.keys(sent).forEach(function (k) {
      var rec = sent[k];
      var refs = rec && typeof rec === 'object' ? [rec.telegram, rec.email, rec.attemptAt].filter(Boolean) : [rec];
      var maxTs = 0;
      refs.forEach(function (x) { var t = Date.parse(x); if (!isNaN(t) && t > maxTs) maxTs = t; });
      if (!maxTs || (agora - maxTs) > 7 * 86400000) { delete sent[k]; mudou596 = true; }
    });
    // 582: job fora da lista de problemas se recuperou — limpa o
    // registro para uma recaída avisar na hora, sem carregar a
    // supressão da falha antiga.
    var idsProblema582 = {};
    jobs.forEach(function (j) { idsProblema582[j.id] = true; });
    var limpou582 = false;
    Object.keys(sent).forEach(function (k) {
      if (idsProblema582[k]) return;
      // 595: backup recuperado dentro das 24h do último aviso mantém
      // o registro até o teto diário vencer — oscilar entre falha e
      // recuperação no mesmo dia não gera um segundo aviso.
      if (k === 'backup' && !podeAvisarBackup595_(sent[k], agora)) return;
      delete sent[k]; limpou582 = true;
    });
    if ((limpou582 || mudou596) && !forcarTeste) { try { props.setProperty('AUTO_ALERT_SENT', JSON.stringify(sent)); } catch (eLimpa582) {} }
    if (!jobs.length) {
      return { ok: true, skipped: true, message: forcarTeste ? 'Nenhum job com problema no momento; teste de falha não enviado.' : 'Nenhuma automação com scheduler com problema.' };
    }
    var novos = forcarTeste ? jobs : jobs.filter(function (j) {
      var rec = sent[j.id];
      var pendTg = canais.tg && !recCanal(rec, 'telegram');
      var pendEmail = canais.email && !recCanal(rec, 'email');
      if (!pendTg && !pendEmail) return false;
      if (rec && typeof rec === 'object' && rec.attemptAt && !recCanal(rec, 'telegram') && !recCanal(rec, 'email')) {
        var ta = Date.parse(rec.attemptAt);
        if (!isNaN(ta) && (agora - ta) < 6 * 3600000) return false;
      }
      // 595: backup — teto de 1 aviso por dia por falha (24h,
      // Telegram + e-mail somados). Dentro do dia, nem assinatura
      // nova reavisa; depois de 24h o aviso diário é permitido
      // (o backup não usa a janela de 72h do 582 abaixo).
      if (j.id === 'backup') return podeAvisarBackup595_(rec, agora);
      // 582: mesma falha conhecida já avisada — silêncio por 3
      // dias (não "toda hora" nem todo dia). Falha diferente
      // (assinatura nova) avisa; o teto de 1×/dia por canal acima
      // continua valendo para a primeira notificação.
      if (rec && typeof rec === 'object' && rec.assinatura582 && rec.assinatura582 === assinaturaFalha582_(j)) {
        var ultimoAviso582 = Math.max(Date.parse(rec.telegram || '') || 0, Date.parse(rec.email || '') || 0);
        if (ultimoAviso582 && (agora - ultimoAviso582) < 72 * 3600000) return false;
      }
      return true;
    });
    if (!novos.length) return { ok: true, skipped: true, message: 'Aviso de automação já enviado nas últimas 24h.' };

    var impactoMap = { snapshot:'histórico diário sem atualizar', backup:'sem backup novo do ledger', dca:'alerta de aporte pode não chegar', weekly:'resumo da semana pode não chegar', monthly:'relatório mensal pode não chegar', aave:'risco de liquidação sem monitoramento', halving:'janela do DCA pode ficar desatualizada', aaveDebt:'juros da dívida sem acumular', benchmarks:'gráfico de comparação sem atualização', monitor:'monitoramento de falhas pode estar parado' };
    var diasSemana = ['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
    var ultimaTxt = function (j) {
      if (!j.last || !j.last.when) return 'nunca';
      var d = new Date(j.last.when);
      return diasSemana[d.getDay()] + ', ' + Utilities.formatDate(d, getTimeZone_(), 'HH:mm');
    };
    var atrasoTxt = function (j) {
      if (j.id === 'monthly' && props.getProperty('MONTHLY_REPORT_PENDING')) return 'relatório mensal pendente';
      if (j.statusText === 'Falhas intermitentes') return 'falhas intermitentes';
      if (j.statusText === 'Fonte externa indisponível há muito tempo') return 'fonte externa indisponível';
      if (!j.triggerOk) return 'sem gatilho';
      if (!j.last) return 'nunca executou';
      if (j.last.status === 'erro') {
        // 648: o alerta só sai com as tentativas esgotadas — diz isso.
        var stRetry648 = retryEstado648_()[j.id];
        if (stRetry648 && stRetry648.esgotadoEm) return 'falhou ' + (Number(stRetry648.total) || 3) + ' vezes (tentativas esgotadas)';
        return 'falhou na última execução';
      }
      if (j.missedHours !== null && j.missedHours !== undefined) {
        var mh = Math.max(0, Number(j.missedHours) || 0);
        if (mh < 1) return 'atrasado há menos de 1h';
        return mh >= 24 ? 'atrasado há ' + Math.floor(mh / 24) + ' dia' + (Math.floor(mh / 24) === 1 ? '' : 's') : 'atrasado há ' + Math.round(mh) + 'h';
      }
      var h = Math.max(0, (Number(j.ageHours) || 0) - (Number(j.red) || 0));
      if (h < 1) return 'atrasado há menos de 1h';
      return h >= 24 ? 'atrasado há ' + Math.floor(h / 24) + ' dia' + (Math.floor(h / 24) === 1 ? '' : 's') : 'atrasado há ' + Math.round(h) + 'h';
    };
    var resumo = status.summary || {};
    var demaisTotal = Math.max(0, (Number(resumo.total) || 0) - jobs.length);
    var dedupCount = Math.max(0, jobs.length - novos.length);
    var demais = (Number(resumo.green) || 0) + ' de ' + demaisTotal + ' ok ✓' + (Number(resumo.yellow) > 0 ? ' · ' + resumo.yellow + ' em atenção' : '') + (dedupCount > 0 ? ' · ' + dedupCount + ' já avisado' + (dedupCount === 1 ? '' : 's') + ' nas últimas 24h' : '');
    var tagTeste = forcarTeste ? '🧪 <b>TESTE</b> · ' : '';
    var montarMensagem = function (lista) {
      var semRunNow = lista.some(function (j) { return !j.runNow; });
      var temRunNow = lista.some(function (j) { return !!j.runNow; });
      var acao = temRunNow ? 'Use <b>Executar agora</b> para os jobs disponíveis e <b>Reinstalar gatilhos</b> para os demais.' : 'Use <b>Reinstalar gatilhos</b> em Configurações → Automações.';
      if (semRunNow && temRunNow) acao = 'Use <b>Executar agora</b> para os jobs disponíveis e <b>Reinstalar gatilhos</b> para os demais.';
      var blocos = lista.map(function (j) {
        return '<b>' + esc_(j.nome) + '</b> · <b>' + esc_(atrasoTxt(j)) + '</b>\n' +
          'Última execução: <b>' + esc_(ultimaTxt(j)) + '</b>\n' +
          'Impacto: <b>' + esc_(impactoMap[j.id] || 'automação parada') + '</b>';
      }).join('\n\n');
      var texto = tagTeste + '🛠️ <b>FALHA EM AUTOMAÇÃO</b>\n\n<b>' + lista.length + ' job' + (lista.length === 1 ? '' : 's') + '</b> com problema\n\n' +
        blocos + '\n\nDemais automações: <b>' + demais + '</b>\n\n👉 ' + acao + ' Falha conhecida não repete sem parar: o backup avisa no máximo 1 vez por dia; as demais só se mudarem ou após 3 dias.';
      var secoes = lista.map(function (j) {
        return emailCard_(j.nome, emailLinhas_([['Última execução', ultimaTxt(j)], ['Impacto', impactoMap[j.id] || 'automação parada'], ['Situação', atrasoTxt(j)]]));
      }).join('') + '<div style="margin-top:14px;">' + emailCard_('Demais automações', '<div style="font-size:18px;font-weight:800;color:' + EMAIL_MENSAL.COR.verde + ';">' + demais + '</div>') + '</div>';
      var opts = {
        assunto: (forcarTeste ? '[TESTE] ' : '') + (lista.length === 1 ? 'Automação com problema: ' + lista[0].nome + ' ' + atrasoTxt(lista[0]) : 'Automações com problema: ' + lista.length + ' jobs'),
        kicker: (forcarTeste ? 'TESTE · ' : '') + 'AUTOMAÇÕES', corKicker: '#fb6476', titulo: forcarTeste ? 'Teste de falha em automação' : 'Automação com problema',
        valor: lista.length + (lista.length === 1 ? ' job' : ' jobs'),
        sub: lista.map(function (j) { return j.nome + ' ' + atrasoTxt(j); }).join(' · '),
        secoes: secoes,
        acao: acao + ' Falha conhecida não repete sem parar: o backup avisa no máximo 1 vez por dia; as demais só se mudarem ou após 3 dias.',
        cta: 'Abrir Automações', ctaUrl: urlAutomacoes_(), botao: 'Abrir Automações'
      };
      return { texto: texto, opts: opts };
    };
    var paraTg = [], paraEmail = [];
    novos.forEach(function (j) {
      var rec = sent[j.id];
      // B80: nem no teste o monitor fura canal desligado.
      if (canais.tg && (forcarTeste || !recCanal(rec, 'telegram'))) paraTg.push(j);
      if (canais.email && (forcarTeste || !recCanal(rec, 'email'))) paraEmail.push(j);
    });
    if (!paraTg.length && !paraEmail.length) return { ok: true, skipped: true, message: 'Aviso de automação já enviado nas últimas 24h.' };
    var enviados = [], enviadosTg = [], enviadosEmail = [];
    if (paraTg.length) {
      var msgTg = montarMensagem(paraTg);
      enviadosTg = enviarAviso_({ tg: true, email: false }, msgTg.texto, msgTg.opts, { job: 'automacao', nome: 'Falha em automação', detalhe: paraTg.map(function (j) { return j.id + ': ' + atrasoTxt(j); }).join(' | '), teste: !!forcarTeste });
      enviadosTg.forEach(function (c) { if (enviados.indexOf(c) < 0) enviados.push(c); });
    }
    if (paraEmail.length) {
      var msgEmail = montarMensagem(paraEmail);
      enviadosEmail = enviarAviso_({ tg: false, email: true }, msgEmail.texto, msgEmail.opts, { job: 'automacao', nome: 'Falha em automação', detalhe: paraEmail.map(function (j) { return j.id + ': ' + atrasoTxt(j); }).join(' | '), teste: !!forcarTeste });
      enviadosEmail.forEach(function (c) { if (enviados.indexOf(c) < 0) enviados.push(c); });
    }
    if (!forcarTeste) {
      var agoraIso = new Date().toISOString();
      var marcar = function (lista, canal, ok) {
        lista.forEach(function (j) {
          var atual = sent[j.id] && typeof sent[j.id] === 'object' ? sent[j.id] : {};
          if (ok) atual[canal] = agoraIso; else atual.attemptAt = agoraIso;
          atual.assinatura582 = assinaturaFalha582_(j);
          sent[j.id] = atual;
        });
      };
      if (paraTg.length) marcar(paraTg, 'telegram', enviadosTg.indexOf('telegram') >= 0);
      if (paraEmail.length) marcar(paraEmail, 'email', enviadosEmail.indexOf('email') >= 0);
      try { props.setProperty('AUTO_ALERT_SENT', JSON.stringify(sent)); } catch (eSave) {}
    }
    return { success: enviados.length > 0, sent: enviados.length > 0, channels: enviados, jobs: novos.map(function (j) { return j.id; }), message: enviados.length ? 'Aviso de automação enviado.' : 'Nenhum canal entregou o aviso de automação.' };
  } catch (e) {
    console.warn('monitorAutomacoes falhou: ' + e.message);
    return { success: false, message: e.message };
  }
}

/** Executa agora um job seguro (snapshot, backup, resumo semanal). */
function runAutomationNow(jobId) {
  exigirDonoWeb_();
  var id = String(jobId || '');
  var result;
  if (id === 'snapshot') result = recordDailySnapshot();
  else if (id === 'backup') result = backupDiario();
  else if (id === 'weekly') result = sendWeeklySummary();
  else if (id === 'halving') result = aquecerHalving(true);
  else if (id === 'aquecimento') {
    // 184: execucao manual espera a vez no lock, aquece uma vez mesmo
    // com o gatilho desligado e devolve o status ja atualizado, para a
    // tela nao depender de uma segunda leitura (que podia mostrar o
    // status antigo em cache).
    result = aquecerDashboard(true);
    result = result || {};
    result.success = result.ok === true;
    result.message = result.ok
      ? 'Pré-aquecimento concluído. Caches atualizados para a primeira abertura.'
      : (result.motivo === 'ocupado' ? 'O servidor estava ocupado e o aquecimento não concluiu. Toque em Executar agora de novo.' : ('Falha no pré-aquecimento: ' + (result.detalhe || 'erro desconhecido')));
    try { CacheService.getScriptCache().remove(chaveCache597_(APP.CACHE.AUTO_STATUS)); } catch (eCacheAq) {}
    result.status = getAutomationStatus(true);
    return result;
  }
  else if (id === 'aaveDebt') result = accrualAaveDebt();
  else if (id === 'benchmarks') result = benchAutomacaoDiaria();
  else throw new Error('Este job não pode ser executado manualmente.');
  // B95: status fresco na própria resposta para TODOS os jobs (antes só o
  // aquecimento devolvia; os demais dependiam de uma segunda leitura que
  // podia mostrar o status antigo em cache).
  try { SpreadsheetApp.flush(); } catch (eFlush) {}
  try { CacheService.getScriptCache().remove(chaveCache597_(APP.CACHE.AUTO_STATUS)); } catch (eCache) {}
  if (result && typeof result === 'object') {
    try { result.status = getAutomationStatus(true); } catch (eSt) {}
  }
  return result;
}

/** Recria os gatilhos faltantes (idempotente). */
function reinstalarGatilhos() {
  exigirDonoWeb_();
  var created = [], failed = [];
  try {
    var r = installTriggers_();
    created = (r && r.created) || [];
    failed = (r && r.failed) || [];
  } catch (e) { failed.push(e.message); }
  try { if (garantirTriggerBackup_()) created.push('backupDiario'); } catch (e2) { failed.push('backupDiario: ' + e2.message); }
  try { ensureAaveTrigger_(); } catch (e3) { failed.push('sendAaveLoanAlert: ' + e3.message); }
  try { aquecerHalving(); } catch (e4) { failed.push('aquecerHalving: ' + e4.message); }
  try { garantirTriggerAaveDebt_(); } catch (e5) { failed.push('accrualAaveDebt: ' + e5.message); }
  try { garantirTriggerMonitor_(); } catch (e6) { failed.push('monitorAutomacoes: ' + e6.message); }
  try { if (APP.CACHE.AUTO_STATUS) CacheService.getScriptCache().remove(chaveCache597_(APP.CACHE.AUTO_STATUS)); } catch (eCache) {}
  return { success: failed.length === 0, created: created, failed: failed, status: getAutomationStatus(true) };
}

// -----------------------------------------------------------------------------
// HISTÓRICO DE CICLOS DO EMPRÉSTIMO AAVE
// -----------------------------------------------------------------------------
/**
 * Lê o histórico de ciclos encerrados. Cada linha é um empréstimo liquidado,
 * com o colateral separado pela ORIGEM (saldo próprio x saldo novo) e o
 * resultado final do ciclo. O histórico é gravado ANTES do empréstimo ser
 * apagado, então não se perde quando o colateral vira compra na carteira.
 */
/** Normaliza linhas antigas do histórico Aave: o próprio não pode incluir o novo. */
function normalizeAaveHistoryRow_(h) {
  if (!h) return h;
  // Retrato fechado: os números do evento são a verdade. Só completa BRL
  // faltante com o fxLiq gravado e confere a equity contra os campos do
  // próprio retrato (restante × preço de venda − dívida restante) — sem
  // derivar nada de outras linhas nem de janelas de datas.
  if (cleanNumber_(h.retrato) >= 1) {
    if (!(h.btcTotal > 0) && (h.btcProprio > 0 || h.btcNovo > 0)) h.btcTotal = cleanNumber_(h.btcProprio) + cleanNumber_(h.btcNovo);
    if (!(h.custoTotal > 0) && (h.custoProprio > 0 || h.custoNovo > 0)) h.custoTotal = cleanNumber_(h.custoProprio) + cleanNumber_(h.custoNovo);
    if (!(h.custoTotalBrl > 0) && (h.custoProprioBrl > 0 || h.custoNovoBrl > 0)) h.custoTotalBrl = cleanNumber_(h.custoProprioBrl) + cleanNumber_(h.custoNovoBrl);
    var fxSnap = cleanNumber_(h.fxLiq);
    var restanteSnap = cleanNumber_(h.btcRestanteSnap) > 0 || cleanNumber_(h.colateralRestante) > 0 ? Math.max(cleanNumber_(h.btcRestanteSnap), cleanNumber_(h.colateralRestante)) : 0;
    var precoSnap = cleanNumber_(h.precoVendaSnap) > 0 ? cleanNumber_(h.precoVendaSnap) : cleanNumber_(h.precoLiquidacao);
    if (precoSnap > 0 && (restanteSnap > 0 || h.btcTotal > 0)) {
      var equityEsperada = restanteSnap * precoSnap - cleanNumber_(h.dividaRestante);
      var tolSnap = Math.max(2, cleanNumber_(h.custoTotal) * 0.01);
      if (Math.abs(cleanNumber_(h.equityUsd) - equityEsperada) > tolSnap) {
        h.equityUsd = equityEsperada;
        h.equityBtc = restanteSnap - cleanNumber_(h.dividaRestante) / precoSnap;
      }
    }
    if (fxSnap > 0) {
      if (h.equityBrl === 0 && h.equityUsd !== 0) h.equityBrl = h.equityUsd * fxSnap;
      if (!(h.valorPagoBrl > 0) && h.valorPago > 0) h.valorPagoBrl = h.valorPago * fxSnap;
      if (!(h.principalBrl > 0) && h.principal > 0) h.principalBrl = h.principal * fxSnap;
      if (!(h.jurosBrl > 0) && h.juros > 0) h.jurosBrl = h.juros * fxSnap;
    }
    var principalTotalSnap = cleanNumber_(h.principalTotal) > 0 ? cleanNumber_(h.principalTotal) : cleanNumber_(h.principalTotalOrig);
    h.principalTotal = principalTotalSnap;
    if (h.custoTotal > 0 && (h.equityUsd !== 0 || principalTotalSnap > 0 || h.valorPago > 0)) {
      h.lucroUsd = h.equityUsd + principalTotalSnap - h.custoTotal;
      var capitalProprioSnap = h.custoTotal - principalTotalSnap;
      h.roi = capitalProprioSnap > 0.01 ? (h.lucroUsd / capitalProprioSnap) * 100 : (h.custoTotal > 0.01 ? (h.lucroUsd / h.custoTotal) * 100 : 0);
      if (precoSnap > 0) h.lucroBtc = h.lucroUsd / precoSnap;
    }
    var custoBrlCompletoSnap = h.custoTotalBrl > 0 && (!(h.custoProprio > 0) || h.custoProprioBrl > 0) && (!(h.custoNovo > 0) || h.custoNovoBrl > 0);
    if (custoBrlCompletoSnap && (h.equityBrl !== 0 || cleanNumber_(h.principalTotalBrl) > 0 || h.valorPagoBrl > 0)) {
      h.lucroBrl = h.equityBrl + cleanNumber_(h.principalTotalBrl) - h.custoTotalBrl;
    }
    return h;
  }
  // Totais zerados em linha legada: o total é próprio + novo. Sem isso o
  // USD ficava 0 (só o BRL era preenchido pelo backfill) e USD/BRL
  // divergiam na mesma linha.
  if (!(h.btcTotal > 0) && (h.btcProprio > 0 || h.btcNovo > 0)) h.btcTotal = cleanNumber_(h.btcProprio) + cleanNumber_(h.btcNovo);
  if (!(h.custoTotal > 0) && (h.custoProprio > 0 || h.custoNovo > 0)) h.custoTotal = cleanNumber_(h.custoProprio) + cleanNumber_(h.custoNovo);
  if (!(h.custoTotalBrl > 0) && (h.custoProprioBrl > 0 || h.custoNovoBrl > 0)) h.custoTotalBrl = cleanNumber_(h.custoProprioBrl) + cleanNumber_(h.custoNovoBrl);
  // Custo do saldo existente não gravado (linha legada só com o novo): deriva
  // do total − novo ou do PM × BTC próprio, e o total passa a incluí-lo.
  // Sem isso o aporte total excluía o saldo existente e o lucro inflava.
  if (!(h.custoProprio > 0) && h.btcProprio > 0) {
    if (h.custoTotal > h.custoNovo + 0.01) h.custoProprio = h.custoTotal - h.custoNovo;
    else if (h.precoMedio > 0) h.custoProprio = h.btcProprio * h.precoMedio;
    if (h.custoProprio > 0 && h.custoTotal < h.custoProprio + h.custoNovo - 0.01) h.custoTotal = h.custoProprio + h.custoNovo;
  }
  // Total legado que guarda SÓ o saldo novo (total ≈ novo) com saldo
  // existente presente: o total não incluía o próprio — expande o total
  // em vez de zerar o próprio no teto abaixo (era o "câmbio pendente"
  // eterno do saldo existente: o backfill preenchia o BRL próprio e o
  // teto o zerava de novo a cada leitura).
  if (h.btcNovo > 0 && h.btcTotal > 0 && h.btcProprio > 0 && h.btcTotal <= h.btcNovo + 1e-8) h.btcTotal = h.btcProprio + h.btcNovo;
  if (h.custoNovo > 0 && h.custoTotal > 0 && h.custoProprio > 0 && h.custoTotal <= h.custoNovo + 0.01) h.custoTotal = h.custoProprio + h.custoNovo;
  if (h.custoNovoBrl > 0 && h.custoTotalBrl > 0 && h.custoProprioBrl > 0 && h.custoTotalBrl <= h.custoNovoBrl + 0.01) h.custoTotalBrl = h.custoProprioBrl + h.custoNovoBrl;
  if (h.btcNovo > 0 && h.btcTotal > 0) {
    var maxOwn = Math.max(0, h.btcTotal - h.btcNovo);
    if (h.btcProprio > maxOwn + 1e-8) h.btcProprio = maxOwn;
  }
  if (h.custoNovo > 0 && h.custoTotal > 0) {
    var maxOwnCost = Math.max(0, h.custoTotal - h.custoNovo);
    if (h.custoProprio > maxOwnCost + 0.01) h.custoProprio = maxOwnCost;
  }
  if (h.custoNovoBrl > 0 && h.custoTotalBrl > 0) {
    var maxOwnBrl = Math.max(0, h.custoTotalBrl - h.custoNovoBrl);
    if (h.custoProprioBrl > maxOwnBrl + 0.01) h.custoProprioBrl = maxOwnBrl;
  }
  // Equity BTC zerada em linha antiga: deriva do colateral restante menos a
  // dívida restante ao preço do evento; sem restante, total menos vendido.
  if (!(h.equityBtc > 0)) {
    var precoEq = h.precoLiquidacao > 0 ? h.precoLiquidacao : (h.btcVendido > 0 && h.valorPago > 0 ? h.valorPago / h.btcVendido : h.precoMedio);
    var divRestEq = h.dividaRestante > 0 ? h.dividaRestante : cleanNumber_(h.dividaRestanteDerivada);
    if (h.colateralRestante > 0) h.equityBtc = h.colateralRestante - (precoEq > 0 ? divRestEq / precoEq : 0);
    else if (String(h.tipo || '') === 'Parcial' && h.btcTotal > 0 && precoEq > 0) {
      // Linha legada pode guardar o RESTANTE em btcTotal (menor que o
      // vendido acumulado): nesse caso ele já é o restante, sem subtrair de novo.
      var vendidoAcumEq = cleanNumber_(h.btcVendidoAcumulado);
      var restBtcEq = h.btcTotal < vendidoAcumEq - 1e-10 ? h.btcTotal : Math.max(0, h.btcTotal - vendidoAcumEq);
      h.equityBtc = restBtcEq - divRestEq / precoEq;
    }
    else if (String(h.tipo || '') !== 'Parcial' && h.btcTotal > h.btcVendido) h.equityBtc = h.btcTotal - h.btcVendido;
  }
  if (!(h.equityUsd > 0) && h.equityBtc > 0) {
    var precoEqUsd = h.precoLiquidacao > 0 ? h.precoLiquidacao : (h.btcVendido > 0 && h.valorPago > 0 ? h.valorPago / h.btcVendido : h.precoMedio);
    if (precoEqUsd > 0) h.equityUsd = h.equityBtc * precoEqUsd;
  }
  // Equity gravada não é confiável sem conferir: com restante, preço e
  // dívida conhecidos, a equity é restante × preço − dívida. Equity
  // antiga bruta (sem descontar a dívida) quebrava a identidade e o
  // lucro. Recomputa quando a gravada diverge além da tolerância.
  if (String(h.tipo || '') === 'Parcial') {
    var precoEqC = h.precoLiquidacao > 0 ? h.precoLiquidacao : (h.btcVendido > 0 && h.valorPago > 0 ? h.valorPago / h.btcVendido : h.precoMedio);
    var divEfetivaC = h.dividaRestante > 0 ? h.dividaRestante : cleanNumber_(h.dividaRestanteDerivada);
    var vendidoAcumC = cleanNumber_(h.btcVendidoAcumulado);
    var restBtcC = h.colateralRestante > 0 ? h.colateralRestante : (h.btcTotal > 0 ? (h.btcTotal < vendidoAcumC - 1e-10 ? h.btcTotal : Math.max(0, h.btcTotal - vendidoAcumC)) : 0);
    // Equity gravada acima do colateral restante × preço é impossível
    // (equity bruta sem descontar a dívida): recomputa mesmo sem dívida
    // derivada conhecida, limitando ao restante.
    var equityImpossivelC = precoEqC > 0 && restBtcC > 0 && (h.equityBtc > restBtcC + 1e-8 || h.equityUsd > restBtcC * precoEqC + Math.max(2, cleanNumber_(h.custoTotal) * 0.01));
    if (precoEqC > 0 && restBtcC > 0 && (divEfetivaC > 0 || h.dividaRestante > 0 || equityImpossivelC)) {
      var equityCalcC = restBtcC * precoEqC - divEfetivaC;
      var tolEqC = Math.max(2, cleanNumber_(h.custoTotal) * 0.01);
      if (h.equityUsd === 0 || equityImpossivelC || Math.abs(h.equityUsd - equityCalcC) > tolEqC) {
        h.equityUsd = equityCalcC;
        h.equityBtc = restBtcC - divEfetivaC / precoEqC;
      }
      // Equity BRL acompanha a USD no câmbio do evento: equity USD certa
      // com BRL zerada fazia o lucro BRL divergir do USD na mesma linha.
      if (cleanNumber_(h.fxLiq) > 0) {
        var equityBrlCalcC = h.equityUsd * cleanNumber_(h.fxLiq);
        if (h.equityBrl === 0 || Math.abs(h.equityBrl - equityBrlCalcC) > Math.max(10, tolEqC * cleanNumber_(h.fxLiq))) h.equityBrl = equityBrlCalcC;
      }
    }
  }
  // Equity do Total também é conferida: restante × preço de venda −
  // shortfall. Total inconsistente nunca era conferido (só Parcial).
  if (String(h.tipo || '') !== 'Parcial' && h.btcTotal > 0) {
    var vendidoAcumT = cleanNumber_(h.btcVendidoAcumulado);
    var pagoAcumT = cleanNumber_(h.pagoAcumulado);
    var parcelaPagoT = cleanNumber_(h.valorPago) >= pagoAcumT ? cleanNumber_(h.valorPago) - pagoAcumT : cleanNumber_(h.valorPago);
    var parcelaVendT = cleanNumber_(h.btcVendido) >= vendidoAcumT ? cleanNumber_(h.btcVendido) - vendidoAcumT : cleanNumber_(h.btcVendido);
    var precoVendaT = parcelaVendT > 0 ? parcelaPagoT / parcelaVendT : cleanNumber_(h.precoLiquidacao);
    var restanteT = Math.max(0, h.btcTotal - vendidoAcumT - parcelaVendT);
    var shortfallT = Math.max(0, cleanNumber_(h.divida) - parcelaPagoT);
    if (precoVendaT > 0) {
      var equityEsperadaT = restanteT * precoVendaT - shortfallT;
      // Tolerância de centavos: a equity gravada sai das mesmas parcelas;
      // tolerância larga deixava passar divergências reais de R$ 2–4.
      var tolT2 = 0.05;
      if (Math.abs(cleanNumber_(h.equityUsd) - equityEsperadaT) > tolT2) {
        h.equityUsd = equityEsperadaT;
        h.equityBtc = restanteT - shortfallT / precoVendaT;
        if (cleanNumber_(h.fxLiq) > 0) h.equityBrl = h.equityUsd * cleanNumber_(h.fxLiq);
      }
    }
  }
  // Lucro do ciclo = equity + principal TOTAL emprestado − aporte total.
  // A equity já desconta a dívida restante; somar o pago acumulado contaria
  // a dívida duas vezes (o pago inclui principal devolvido e juros pagos).
  // Equivale a: colateral original ao preço do evento − custo − juros totais.
  var principalTotalN = cleanNumber_(h.principalTotal) > 0 ? cleanNumber_(h.principalTotal) : cleanNumber_(h.principal);
  var principalTotalBrlN = cleanNumber_(h.principalTotalBrl) > 0 ? cleanNumber_(h.principalTotalBrl) : cleanNumber_(h.principalBrl);
  h.principalTotal = principalTotalN;
  h.principalTotalBrl = principalTotalBrlN;
  if (h.custoTotal > 0 && (h.equityUsd > 0 || principalTotalN > 0 || h.valorPago > 0)) {
    h.lucroUsd = h.equityUsd + principalTotalN - h.custoTotal;
    var capitalProprioN = h.custoTotal - principalTotalN;
    h.roi = capitalProprioN > 0.01 ? (h.lucroUsd / capitalProprioN) * 100 : (h.custoTotal > 0.01 ? (h.lucroUsd / h.custoTotal) * 100 : 0);
  }
  if (h.btcTotal > 0 && (h.equityBtc > 0 || h.btcVendido > 0 || h.lucroUsd)) {
    var precoLucroN = h.precoLiquidacao > 0 ? h.precoLiquidacao : (h.btcVendido > 0 && h.valorPago > 0 ? h.valorPago / h.btcVendido : h.precoMedio);
    h.lucroBtc = precoLucroN > 0 ? h.lucroUsd / precoLucroN : h.lucroBtc;
  }
  // Lucro BRL só com custo BRL completo (saldo existente + saldo novo):
  // com custo parcial o lucro BRL fica suprimido, nunca calculado sobre
  // custo incompleto (D2/106).
  var custoBrlCompletoN = h.custoTotalBrl > 0 && (!(h.custoProprio > 0) || h.custoProprioBrl > 0) && (!(h.custoNovo > 0) || h.custoNovoBrl > 0);
  if (custoBrlCompletoN && (h.equityBrl !== 0 || principalTotalBrlN > 0 || h.valorPagoBrl > 0)) {
    h.lucroBrl = h.equityBrl + principalTotalBrlN - h.custoTotalBrl;
  } else if (!custoBrlCompletoN && (h.custoProprio > 0 || h.custoNovo > 0)) {
    h.lucroBrl = 0;
  }
  return h;
}
function lerHistoricoAave_() {
  try {
    var ss = getSpreadsheet_();
    var sheet = ss.getSheetByName(APP.SHEETS.AAVE_HISTORY);
    if (!sheet || sheet.getLastRow() < 2) return [];
    var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, APP.HEADERS.AAVE_HISTORY.length).getValues();
    var _loanHistLocal_ = undefined;
    return values.map(function (r, i) {
      if (!r[0] && !r[1]) return null;
      var h = {
        id: String(r[0] || ''), liquidadoEm: toIsoDate_(r[1]), abertoEm: toIsoDate_(r[2]),
        investor: String(r[3] || 'Principal'), btcTotal: cleanNumber_(r[4]), btcProprio: cleanNumber_(r[5]), btcNovo: cleanNumber_(r[6]),
        custoTotal: cleanNumber_(r[7]), custoProprio: cleanNumber_(r[8]), custoNovo: cleanNumber_(r[9]),
        principal: cleanNumber_(r[10]), divida: cleanNumber_(r[11]), juros: cleanNumber_(r[12]),
        precoMedio: cleanNumber_(r[13]), precoLiquidacao: cleanNumber_(r[14]),
        equityBtc: cleanNumber_(r[15]), equityUsd: cleanNumber_(r[16]),
        lucroBtc: cleanNumber_(r[17]), lucroUsd: cleanNumber_(r[18]), roi: cleanNumber_(r[19]), taxa: cleanNumber_(r[20]),
        tipo: String(r[21] || 'Total'), valorPago: cleanNumber_(r[22]), btcVendido: cleanNumber_(r[23]), custoSold: cleanNumber_(r[24]), colateralRestante: cleanNumber_(r[25]), dividaRestante: cleanNumber_(r[26]), custoSoldBrl: cleanNumber_(r[27]), valorPagoBrl: cleanNumber_(r[28]), custoTotalBrl: cleanNumber_(r[29]), custoProprioBrl: cleanNumber_(r[30]), custoNovoBrl: cleanNumber_(r[31]), principalBrl: cleanNumber_(r[32]), jurosBrl: cleanNumber_(r[33]), equityBrl: cleanNumber_(r[34]), lucroBrl: cleanNumber_(r[35]), precoMedioBrl: cleanNumber_(r[36]), fxCusto: cleanNumber_(r[37]), fxLiq: cleanNumber_(r[38]), principalTotalOrig: cleanNumber_(r[39]),
        cicloUid: String(r[40] || ''), pagoAcumSnap: cleanNumber_(r[41]), pagoAcumBrlSnap: cleanNumber_(r[42]), principalPagoAcumSnap: cleanNumber_(r[43]), jurosPagoAcumSnap: cleanNumber_(r[44]), principalTotalBrlSnap: cleanNumber_(r[45]), btcRestanteSnap: cleanNumber_(r[46]), precoVendaSnap: cleanNumber_(r[47]), retrato: cleanNumber_(r[48]), row: i + 2
      };
      return h;
    }).filter(Boolean).sort(function (a, b) { return String(a.liquidadoEm).localeCompare(String(b.liquidadoEm)) || (a.row || 0) - (b.row || 0); }).map(function (h, idx, arr) {
      // Segmento do ciclo em ORDEM DE LINHA (ordem de gravação), cortando
      // em cada Total do investidor — nunca por janela de datas: aporte
      // retroativo fazia dois ciclos compartilharem abertoEm e o
      // acumulado somava o ciclo antigo. Linhas com retrato usam o
      // Ciclo UID gravado; legadas usam o segmento.
      if (h._seg === undefined) {
        // Legadas sem Ciclo UID: impressão digital do ciclo (investidor +
        // BTC/custo totais do colateral) — dois ciclos retroativos com o
        // mesmo abertoEm têm colaterais diferentes; dentro da impressão,
        // ordem de liquidação e o Total fecha o segmento.
        var segCont = {};
        arr.slice().sort(function (a, b) { return String(a.liquidadoEm || '').localeCompare(String(b.liquidadoEm || '')) || (a.row || 0) - (b.row || 0); }).forEach(function (x) {
          if (x.cicloUid) { x._seg = 'uid:' + x.cicloUid; return; }
          var fpS = String(x.investor || 'Principal') + '|' + cleanNumber_(x.btcTotal).toFixed(8) + '|' + cleanNumber_(x.custoTotal).toFixed(2);
          if (segCont[fpS] === undefined) segCont[fpS] = 0;
          x._seg = fpS + '#' + segCont[fpS];
          if (String(x.tipo || '') !== 'Parcial') segCont[fpS]++;
        });
      }
      var mesmoSeg = function (y) { return y._seg === h._seg; };
      // Retrato fechado: a linha volta verbatim do evento. Nenhum acumulado
      // é recalculado por janela de datas — era a fonte do ciclo repetitivo
      // (acumulado somando ciclo antigo, parcial mudando após o Total).
      if (h.retrato >= 1) {
        h.pagoAcumulado = h.pagoAcumSnap;
        h.pagoAcumuladoBrl = h.pagoAcumBrlSnap;
        h.btcVendidoAcumulado = h.btcTotal > 0 ? Math.max(0, h.btcTotal - h.btcRestanteSnap) : h.btcVendido;
        h.principalPagoAcum = h.principalPagoAcumSnap;
        h.jurosPagoAcum = h.jurosPagoAcumSnap;
        h.principalTotal = h.principalTotalOrig > 0 ? h.principalTotalOrig : h.principalPagoAcumSnap;
        h.principalTotalBrl = h.principalTotalBrlSnap;
        h.colateralRestante = h.btcRestanteSnap;
        return normalizeAaveHistoryRow_(h);
      }
      // Pago acumulado do ciclo (segmento em ordem de linha): parcial
      // antiga não pode usar só a parcela atual nem a dívida restante.
      var acc = 0, accBrl = 0, accBtc = 0;
      arr.forEach(function (x) {
        if (!mesmoSeg(x) || String(x.tipo || '') !== 'Parcial') return;
        if ((x.row || 0) > (h.row || 0)) return;
        acc += cleanNumber_(x.valorPago); accBrl += cleanNumber_(x.valorPagoBrl); accBtc += cleanNumber_(x.btcVendido);
      });
      h.pagoAcumulado = acc; h.pagoAcumuladoBrl = accBrl; h.btcVendidoAcumulado = accBtc;
      // Dívida restante derivada ANTES do principal total: parcial legada
      // sem restante gravado calculava o principal com dívida 0 e a equity
      // descontava a dívida derivada — lucro subestimado e restante 0.
      if (String(h.tipo || '') === 'Parcial' && !(cleanNumber_(h.dividaRestante) > 0)) {
        var pagosDepoisH = 0, divFinalH = 0, pagoParcSegH = 0;
        arr.forEach(function (y) {
          if (!mesmoSeg(y)) return;
          if (String(y.tipo || '') === 'Parcial') {
            pagoParcSegH += cleanNumber_(y.valorPago);
            if ((y.row || 0) > (h.row || 0)) pagosDepoisH += cleanNumber_(y.valorPago);
          }
          // Dívida final do segmento: coluna dívida do Total; zerada, a
          // parcela final (pago do Total legado − parciais do segmento).
          // Nunca max(divida, valorPago): valorPago legado é o ciclo inteiro.
          if (String(y.tipo || '') !== 'Parcial') divFinalH = cleanNumber_(y.divida) > 0 ? cleanNumber_(y.divida) : Math.max(0, cleanNumber_(y.valorPago) - pagoParcSegH);
        });
        if (divFinalH > 0) h.dividaRestanteDerivada = divFinalH + pagosDepoisH;
        else {
          // Ciclo ainda aberto: dívida atual do empréstimo (parte do
          // investidor pelo colateral) + pagamentos das parciais posteriores.
          // Sem isso a equity legada saía como colateral bruto (dívida ignorada).
          if (_loanHistLocal_ === undefined) {
            try { _loanHistLocal_ = getAaveLoan_(true); } catch (eLoanH) { _loanHistLocal_ = null; }
          }
          var loanH = _loanHistLocal_;
          if (loanH && String(loanH.openedAt || '').slice(0, 10) === String(h.abertoEm || '')) {
            var btcInvH = 0, btcTotH = 0;
            (loanH.lots || []).forEach(function (l) {
              var b = cleanNumber_(l.btc); btcTotH += b;
              if (String(l.investor || loanH.investor || 'Principal') === String(h.investor || '')) btcInvH += b;
            });
            var shareH = btcTotH > 0 ? btcInvH / btcTotH : 0;
            if (shareH > 0) h.dividaRestanteDerivada = cleanNumber_(loanH.debtUsd) * shareH + pagosDepoisH;
          }
        }
      }
      // Principal TOTAL do ciclo (pago acumulado + restante no evento).
      // Parcial nova guarda a parcela; parcial antiga guarda o acumulado —
      // a porção sai da diferença, igual à tela. Sem isso o lucro somava o
      // pago à equity e contava a dívida duas vezes.
      var fxAbH = h.fxCusto > 0 ? h.fxCusto : (h.custoTotal > 0 && h.custoTotalBrl > 0 ? h.custoTotalBrl / h.custoTotal : 0);
      // Principal em R$ sempre no câmbio do EVENTO (fxLiq), igual ao card e
      // ao registro do ciclo: usar o câmbio de custo/abertura fazia o P&L
      // do histórico divergir do card do ciclo.
      // Sem fxLiq gravado: PTAX da liquidação, nunca o câmbio de custo.
      var fxLiqH = cleanNumber_(h.fxLiq) > 0 ? cleanNumber_(h.fxLiq) : (cotacaoDolarDoDiaExata_(String(h.liquidadoEm || '')) || 0);
      var cumP = 0, cumJ = 0, cumPBrl = 0, cumJBrl = 0, porcaoP = 0, porcaoPBrl = 0;
      arr.slice().sort(function (a, b) { return (a.row || 0) - (b.row || 0); }).forEach(function (y) {
        if (!mesmoSeg(y) || String(y.tipo || '') !== 'Parcial' || (y.row || 0) > (h.row || 0)) return;
        var pagoY = cleanNumber_(y.valorPago), pY = cleanNumber_(y.principal), jY = cleanNumber_(y.juros);
        var tolY = Math.max(0.02, pagoY * 0.001);
        var parcelaNova = pagoY > 0 && Math.abs(pY + jY - pagoY) <= tolY;
        var pp = parcelaNova ? pY : Math.max(0, pY - cumP);
        var pj = parcelaNova ? jY : Math.max(0, jY - cumJ);
        var pBrlY = cleanNumber_(y.principalBrl), jBrlY = cleanNumber_(y.jurosBrl);
        var ppBrl = pBrlY > 0 ? (parcelaNova ? pBrlY : Math.max(0, pBrlY - cumPBrl)) : pp * (cleanNumber_(y.fxLiq) || fxAbH);
        var pjBrl = jBrlY > 0 ? (parcelaNova ? jBrlY : Math.max(0, jBrlY - cumJBrl)) : pj * (cleanNumber_(y.fxLiq) || fxAbH);
        cumP += pp; cumJ += pj; cumPBrl += ppBrl; cumJBrl += pjBrl;
        if (y === h) { porcaoP = pp; porcaoPBrl = ppBrl; }
      });
      if (cleanNumber_(h.principalTotalOrig) > 0) {
        // Linha nova guarda o principal TOTAL original (extinto + restante):
        // sem estimar pela razão pago/dívida, que erra com desconto de juros.
        h.principalPagoAcum = cumP; h.jurosPagoAcum = cumJ;
        h.principalTotal = cleanNumber_(h.principalTotalOrig);
        // Por porções: pagas no câmbio de cada evento (cumPBrl) + restante
        // neste câmbio. O total inteiro neste câmbio revalorizava parcelas
        // antigas e divergia do card e das linhas das parciais.
        h.principalTotalBrl = cumPBrl + Math.max(0, h.principalTotal - cumP) * fxLiqH;
        if (String(h.tipo || '') !== 'Parcial') { h.principalPagoAcum = h.principalTotal; h.jurosPagoAcum = cumJ + cleanNumber_(h.juros); }
      } else if (String(h.tipo || '') === 'Parcial') {
        // Principal restante REAL, não proporcional à dívida: ciclo aberto
        // usa o principal emprestado restante do empréstimo (parte do
        // investidor); ciclo fechado usa o principal da linha Total. A
        // razão pago/dívida só entra como último recurso, sobre a dívida
        // restante efetiva (gravada ou derivada).
        var principalRestanteH = -1;
        if (_loanHistLocal_ === undefined) {
          try { _loanHistLocal_ = getAaveLoan_(true); } catch (eLoanP) { _loanHistLocal_ = null; }
        }
        var loanP = _loanHistLocal_;
        if (loanP && String(loanP.openedAt || '').slice(0, 10) === String(h.abertoEm || '')) {
          var btcInvP = 0, btcTotP = 0;
          (loanP.lots || []).forEach(function (l) {
            var b = cleanNumber_(l.btc); btcTotP += b;
            if (String(l.investor || loanP.investor || 'Principal') === String(h.investor || '')) btcInvP += b;
          });
          var shareP = btcTotP > 0 ? btcInvP / btcTotP : 0;
          if (shareP > 0) {
            var extDepoisP = 0;
            (loanP.partials || []).forEach(function (p) {
              if (String(p.date || '').slice(0, 10) > String(h.liquidadoEm || '')) extDepoisP += cleanNumber_(p.principalExtUsd);
            });
            principalRestanteH = (cleanNumber_(loanP.borrowedUsd) + extDepoisP) * shareP;
          }
        }
        if (!(principalRestanteH >= 0)) {
          var totalCicloP = arr.filter(function (y) {
            return String(y.tipo || '') !== 'Parcial' && mesmoSeg(y);
          })[0];
          // Principal restante da parcial = principal TOTAL do ciclo −
          // pago até ela. O principal da linha Total é só a parcela final:
          // subtrair cumP dele colapsava o principalTotal da parcial
          // quando o Total aparecia (parcial mutável).
          if (totalCicloP && cleanNumber_(totalCicloP.principalTotalOrig) > 0) principalRestanteH = Math.max(0, cleanNumber_(totalCicloP.principalTotalOrig) - cumP);
          else if (totalCicloP && cleanNumber_(totalCicloP.principal) > 0) principalRestanteH = cleanNumber_(totalCicloP.principal);
        }
        if (!(principalRestanteH >= 0)) {
          var divEfetivaP = cleanNumber_(h.dividaRestante) > 0 ? cleanNumber_(h.dividaRestante) : cleanNumber_(h.dividaRestanteDerivada);
          principalRestanteH = h.valorPago > 0 ? divEfetivaP * (porcaoP / h.valorPago) : 0;
        }
        h.principalPagoAcum = cumP; h.jurosPagoAcum = cumJ;
        h.principalTotal = cumP + principalRestanteH;
        h.principalTotalBrl = cumPBrl + principalRestanteH * fxLiqH;
      } else {
        var tolT = Math.max(0.02, cleanNumber_(h.valorPago) * 0.001);
        var totalLegado = cumP > 0.005 && Math.abs(cleanNumber_(h.principal) + cleanNumber_(h.juros) - cleanNumber_(h.valorPago)) <= tolT && Math.abs(cleanNumber_(h.valorPago) - cleanNumber_(h.divida)) <= tolT && cleanNumber_(h.principal) >= cumP - 0.005;
        if (totalLegado) {
          h.principalTotal = cleanNumber_(h.principal);
          h.principalTotalBrl = cleanNumber_(h.principalBrl) > 0 ? cleanNumber_(h.principalBrl) : h.principalTotal * fxLiqH;
          h.principalPagoAcum = h.principalTotal; h.jurosPagoAcum = cleanNumber_(h.juros);
        } else {
          // Total legado com principal zerado: porção final = dívida final
          // descontada pela taxa do trecho final (mesma derivação que o
          // backfill persiste). Sem isso principal/juros exibiam 0.
          var principalFinalH = cleanNumber_(h.principal);
          var jurosFinalH = cleanNumber_(h.juros);
          if (!(principalFinalH > 0) && cleanNumber_(h.divida) > 0) {
            var baseFinalH = String(h.abertoEm || '');
            arr.forEach(function (y, k) {
              if (k < idx && String(y.tipo || '') === 'Parcial' && String(y.investor || '') === String(h.investor || '') && String(y.abertoEm || '') === String(h.abertoEm || '')) baseFinalH = String(y.liquidadoEm || baseFinalH);
            });
            var diasFinalH = Math.max(0, Math.round((fromIsoDate_(String(h.liquidadoEm || '')).getTime() - fromIsoDate_(baseFinalH).getTime()) / 86400000));
            var fatorH = Math.pow(1 + Math.max(0, cleanNumber_(h.taxa)) / 100, diasFinalH / 365);
            principalFinalH = fatorH > 0 ? cleanNumber_(h.divida) / fatorH : cleanNumber_(h.divida);
            if (!(jurosFinalH > 0)) jurosFinalH = Math.max(0, cleanNumber_(h.divida) - principalFinalH);
          }
          h.principalTotal = cumP + principalFinalH;
          h.principalTotalBrl = cumPBrl + (cleanNumber_(h.principalBrl) > 0 && cleanNumber_(h.principal) > 0 ? cleanNumber_(h.principalBrl) : principalFinalH * fxLiqH);
          h.principalPagoAcum = h.principalTotal; h.jurosPagoAcum = cumJ + jurosFinalH;
        }
      }
      return normalizeAaveHistoryRow_(h);
    }).sort(function (a, b) { return String(b.liquidadoEm).localeCompare(String(a.liquidadoEm)) || (b.row || 0) - (a.row || 0); });
  } catch (e) { console.warn('Histórico Aave: ' + e.message); return []; }
}

/** Migração única (idempotente): grava o retrato fechado nas linhas legadas
 *  sem retrato. Segmenta por investidor em ORDEM DE LINHA, cortando em cada
 *  Total — nunca por janela de datas (era a fonte do acumulado somando ciclo
 *  antigo). Dentro do segmento, cada linha usa só as linhas até ela + a
 *  dívida final do Total do segmento. fxLiq: gravado ou PTAX da liquidação,
 *  nunca o câmbio de custo. Segmento ambíguo grava Retrato=2 (estimado).
 */
function migrarRetratoAave_(ss) {
  var sheet = ss.getSheetByName(APP.SHEETS.AAVE_HISTORY);
  if (!sheet || sheet.getLastRow() < 2) return 0;
  var nCols = APP.HEADERS.AAVE_HISTORY.length;
  var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, nCols).getValues();
  var rows = [];
  values.forEach(function (r, i) {
    if (!r[0] && !r[1]) return;
    rows.push({
      row: i + 2, id: String(r[0] || ''), liquidadoEm: toIsoDate_(r[1]), abertoEm: toIsoDate_(r[2]),
      investor: String(r[3] || 'Principal'), btcTotal: cleanNumber_(r[4]), btcProprio: cleanNumber_(r[5]), btcNovo: cleanNumber_(r[6]),
      custoTotal: cleanNumber_(r[7]), custoProprio: cleanNumber_(r[8]), custoNovo: cleanNumber_(r[9]),
      principal: cleanNumber_(r[10]), divida: cleanNumber_(r[11]), juros: cleanNumber_(r[12]),
      precoMedio: cleanNumber_(r[13]), precoLiquidacao: cleanNumber_(r[14]),
      tipo: String(r[21] || 'Total'), valorPago: cleanNumber_(r[22]), btcVendido: cleanNumber_(r[23]), custoSold: cleanNumber_(r[24]),
      colateralRestante: cleanNumber_(r[25]), dividaRestante: cleanNumber_(r[26]),
      custoSoldBrl: cleanNumber_(r[27]), valorPagoBrl: cleanNumber_(r[28]), custoTotalBrl: cleanNumber_(r[29]),
      custoProprioBrl: cleanNumber_(r[30]), custoNovoBrl: cleanNumber_(r[31]), principalBrl: cleanNumber_(r[32]), jurosBrl: cleanNumber_(r[33]),
      fxCusto: cleanNumber_(r[37]), fxLiq: cleanNumber_(r[38]), principalTotalOrig: cleanNumber_(r[39]), retrato: cleanNumber_(r[48])
    });
  });
  var pendentes = rows.filter(function (h) { return !(h.retrato >= 1); });
  if (!pendentes.length) return 0;
  // Segmentos por impressão digital do ciclo (investidor + BTC/custo
  // totais), ordem de liquidação; Total fecha o segmento. Dois ciclos
  // retroativos com o mesmo abertoEm têm colaterais diferentes — agrupar
  // só por investidor somava o ciclo antigo no novo.
  var segmentos = [];
  var abertos = {};
  rows.slice().sort(function (a, b) { return String(a.liquidadoEm || '').localeCompare(String(b.liquidadoEm || '')) || a.row - b.row; }).forEach(function (h) {
    var fp = String(h.investor || 'Principal') + '|' + cleanNumber_(h.btcTotal).toFixed(8) + '|' + cleanNumber_(h.custoTotal).toFixed(2);
    if (!abertos[fp]) { abertos[fp] = []; segmentos.push(abertos[fp]); }
    abertos[fp].push(h);
    if (String(h.tipo || '') !== 'Parcial') abertos[fp] = null;
  });
  var migradas = 0;
  segmentos.forEach(function (seg) {
    if (!seg.length) return;
    var totalRow = null;
    seg.forEach(function (h) { if (String(h.tipo || '') !== 'Parcial') totalRow = h; });
    var aberturas = {};
    seg.forEach(function (h) { aberturas[String(h.abertoEm || '')] = true; });
    var ambiguo = Object.keys(aberturas).length > 1;
    // Parcelas por linha (parcial antiga guarda acumulado; nova, a parcela).
    var cumP0 = 0, cumJ0 = 0, principalTotalSeg = 0;
    seg.forEach(function (h) {
      var pago = cleanNumber_(h.valorPago), p = cleanNumber_(h.principal), j = cleanNumber_(h.juros);
      var tol = Math.max(0.02, pago * 0.001);
      var parcelaNova = pago > 0 && Math.abs(p + j - pago) <= tol;
      h._pParcela = parcelaNova ? p : Math.max(0, p - cumP0);
      h._jParcela = parcelaNova ? j : Math.max(0, j - cumJ0);
      cumP0 += h._pParcela; cumJ0 += h._jParcela;
      principalTotalSeg += h._pParcela;
    });
    if (totalRow && cleanNumber_(totalRow.principalTotalOrig) > 0) principalTotalSeg = cleanNumber_(totalRow.principalTotalOrig);
    var dividaFinalSeg = totalRow ? (cleanNumber_(totalRow.divida) > 0 ? cleanNumber_(totalRow.divida) : 0) : 0;
    var cicloUid = 'leg:' + String(seg[0].investor || 'Principal') + ':' + String(seg[0].abertoEm || '') + ':' + seg[0].row;
    var pagoAcum = 0, pagoAcumBrl = 0, vendidoAcum = 0, principalAcum = 0, jurosAcum = 0, principalAcumBrl = 0;
    seg.forEach(function (h, k) {
      var isTotal = String(h.tipo || '') !== 'Parcial';
      var fxLiq = cleanNumber_(h.fxLiq) > 0 ? cleanNumber_(h.fxLiq) : (cotacaoDolarDoDiaExata_(String(h.liquidadoEm || '')) || 0);
      if (!(fxLiq > 0)) ambiguo = true;
      var pagoParcela, vendidoParcela, custoSoldParcela;
      if (isTotal) {
        // Total legado: valorPago/btcVendido são o ciclo inteiro.
        pagoParcela = Math.max(0, cleanNumber_(h.valorPago) - pagoAcum);
        vendidoParcela = Math.max(0, cleanNumber_(h.btcVendido) - vendidoAcum);
        custoSoldParcela = h.btcTotal > 0 ? cleanNumber_(h.custoTotal) * (vendidoParcela / h.btcTotal) : 0;
      } else {
        pagoParcela = cleanNumber_(h.valorPago);
        vendidoParcela = cleanNumber_(h.btcVendido);
        custoSoldParcela = cleanNumber_(h.custoSold);
      }
      pagoAcum += pagoParcela;
      vendidoAcum += vendidoParcela;
      principalAcum += h._pParcela;
      jurosAcum += h._jParcela;
      var pagoParcelaBrl = pagoParcela * fxLiq;
      pagoAcumBrl += pagoParcelaBrl;
      principalAcumBrl += h._pParcela * fxLiq;
      var precoVenda = vendidoParcela > 0 ? pagoParcela / vendidoParcela : cleanNumber_(h.precoLiquidacao);
      var restante = h.colateralRestante > 0 ? h.colateralRestante : Math.max(0, cleanNumber_(h.btcTotal) - vendidoAcum);
      var divRest;
      if (isTotal) {
        var divFinal = dividaFinalSeg > 0 ? dividaFinalSeg : pagoParcela;
        divRest = Math.max(0, divFinal - vendidoParcela * precoVenda);
      } else if (h.dividaRestante > 0) {
        divRest = h.dividaRestante;
      } else {
        var pagosDepois = 0;
        seg.forEach(function (y, kk) { if (kk > k && String(y.tipo || '') === 'Parcial') pagosDepois += cleanNumber_(y.valorPago); });
        divRest = (dividaFinalSeg > 0 ? dividaFinalSeg : 0) + pagosDepois;
      }
      var equityUsd = restante * precoVenda - divRest;
      var equityBtc = precoVenda > 0 ? equityUsd / precoVenda : 0;
      var principalTotalBrl = principalAcumBrl + Math.max(0, principalTotalSeg - principalAcum) * fxLiq;
      var custoTotalBrl = cleanNumber_(h.custoTotalBrl) > 0 ? cleanNumber_(h.custoTotalBrl) : (cleanNumber_(h.custoProprioBrl) + cleanNumber_(h.custoNovoBrl));
      var equityBrl = equityUsd * fxLiq;
      var lucroUsd = equityUsd + principalTotalSeg - cleanNumber_(h.custoTotal);
      var lucroBrl = custoTotalBrl > 0 ? equityBrl + principalTotalBrl - custoTotalBrl : 0;
      var capitalProprio = cleanNumber_(h.custoTotal) - principalTotalSeg;
      var roi = capitalProprio > 0.01 ? (lucroUsd / capitalProprio) * 100 : (cleanNumber_(h.custoTotal) > 0.01 ? (lucroUsd / cleanNumber_(h.custoTotal)) * 100 : 0);
      if (h.retrato >= 1) return;
      // Grava o retrato e alinha a semântica da parcela final nas colunas base.
      sheet.getRange(h.row, 41, 1, 9).setValues([[cicloUid, Math.round(pagoAcum * 100) / 100, Math.round(pagoAcumBrl * 100) / 100, Math.round(principalAcum * 100) / 100, Math.round(jurosAcum * 100) / 100, Math.round(principalTotalBrl * 100) / 100, restante, precoVenda, ambiguo ? 2 : 1]]);
      sheet.getRange(h.row, 16, 1, 5).setValues([[equityBtc, Math.round(equityUsd * 100) / 100, precoVenda > 0 ? lucroUsd / precoVenda : 0, Math.round(lucroUsd * 100) / 100, roi]]);
      if (fxLiq > 0 && !(cleanNumber_(h.fxLiq) > 0)) sheet.getRange(h.row, 39).setValue(fxLiq);
      if (isTotal) {
        sheet.getRange(h.row, 23, 1, 5).setValues([[Math.round(pagoParcela * 100) / 100, vendidoParcela, Math.round(custoSoldParcela * 100) / 100, restante, Math.round(divRest * 100) / 100]]);
        sheet.getRange(h.row, 28, 1, 2).setValues([[Math.round(custoSoldParcela * (cleanNumber_(h.fxCusto) || fxLiq) * 100) / 100, Math.round(pagoParcelaBrl * 100) / 100]]);
      } else {
        if (!(h.colateralRestante > 0)) sheet.getRange(h.row, 26).setValue(restante);
        if (!(h.dividaRestante > 0)) sheet.getRange(h.row, 27).setValue(Math.round(divRest * 100) / 100);
      }
      sheet.getRange(h.row, 35, 1, 2).setValues([[Math.round(equityBrl * 100) / 100, Math.round(lucroBrl * 100) / 100]]);
      if (!(cleanNumber_(h.principalTotalOrig) > 0)) sheet.getRange(h.row, 40).setValue(Math.round(principalTotalSeg * 100) / 100);
      migradas++;
    });
  });
  return migradas;
}

/** Preenche os valores BRL do histórico Aave com o câmbio do evento.
 *  Ordem: campos já gravados > PTAX da data > câmbio gravado nas linhas Aave
 *  do ledger (mesma data/investidor) > câmbio implícito do Histórico Diário.
 *  Nunca usa o câmbio de hoje em silêncio.
 */
function backfillAaveHistoryBrl_(rows) {
  var fxCache = {}, dailyFx = {}, aaveBuys = [], aaveSells = {}, ledgerFx = [];
  function safeFx(v) { v = cleanNumber_(v); return v > 0 ? v : 0; }
  var ss = null;
  try { ss = getSpreadsheet_(); } catch (eSs) { ss = null; }
  // Câmbio implícito do Histórico Diário (já gravado no evento).
  try {
    (readDailyHistory_(ss) || []).forEach(function (d) {
      var usd = cleanNumber_(d.balanceUsd), brl = cleanNumber_(d.balanceBrl);
      if (usd > 0 && brl > 0) dailyFx[String(d.date).slice(0, 10)] = brl / usd;
    });
  } catch (eD) {}
  var dailyDates = Object.keys(dailyFx).sort();
  function dailyFxAt(iso) {
    iso = String(iso || '').slice(0, 10);
    if (dailyFx[iso]) return dailyFx[iso];
    // Só câmbio de data ATÉ o evento: usar a data gravada mais próxima
    // (inclusive futura) precificava a parcial com câmbio de outro dia.
    var best = '';
    for (var di = 0; di < dailyDates.length; di++) {
      if (dailyDates[di] <= iso && dailyDates[di] > best) best = dailyDates[di];
    }
    return best ? dailyFx[best] : 0;
  }
  // Linhas Aave gravadas no ledger (compra fictícia/custos e venda da dívida).
  try {
    readContributions_(ss).forEach(function (c) {
      var fxAny = safeFx(c.usdBrl);
      if (!(fxAny > 0) && cleanNumber_(c.priceUsd) > 0 && cleanNumber_(c.priceBrl) > 0) fxAny = cleanNumber_(c.priceBrl) / cleanNumber_(c.priceUsd);
      if (fxAny > 0) ledgerFx.push({ inv: String(c.investor || 'Principal'), date: String(c.date).slice(0, 10), fx: fxAny });
      var o = normalizeOrigin_(c.origin);
      if (o !== CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT && o !== CONTRIBUTION_ORIGIN.AAVE_PARTIAL) return;
      var fx = safeFx(c.usdBrl);
      if (!(fx > 0) && cleanNumber_(c.priceUsd) > 0 && cleanNumber_(c.priceBrl) > 0) fx = cleanNumber_(c.priceBrl) / cleanNumber_(c.priceUsd);
      if (!(fx > 0)) return;
      var inv = String(c.investor || 'Principal');
      var date = String(c.date).slice(0, 10);
      var usd = Math.abs(cleanNumber_(c.amountUsd));
      if (!(usd > 0)) return;
      if (usd > 0 && cleanNumber_(c.amountUsd) > 0) aaveBuys.push({ inv: inv, date: date, usd: usd, fx: fx });
      else aaveSells[inv + '|' + date] = aaveSells[inv + '|' + date] || { usd: 0, brl: 0 };
      if (cleanNumber_(c.amountUsd) < 0) { aaveSells[inv + '|' + date].usd += usd; aaveSells[inv + '|' + date].brl += usd * fx; }
    });
  } catch (eC) {}
  function fx(iso) {
    iso = String(iso || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return 0;
    if (fxCache[iso] === undefined) fxCache[iso] = cotacaoDolarDoDiaExata_(iso) || 0;
    return fxCache[iso];
  }
  function costLedger(inv, desde, ate) {
    var u = 0, b = 0;
    aaveBuys.forEach(function (x) {
      if (x.inv !== inv || x.date < desde || x.date > ate) return;
      u += x.usd; b += x.usd * x.fx;
    });
    return u > 0 ? b / u : 0;
  }
  function ledgerFxAt(inv, iso) {
    iso = String(iso || '').slice(0, 10);
    // Só câmbio gravado ATÉ o evento (nunca o de uma data futura).
    var best = 0, bestDate = '';
    ledgerFx.forEach(function (x) {
      if (x.inv !== inv || x.date > iso) return;
      if (x.date > bestDate) { bestDate = x.date; best = x.fx; }
    });
    if (best > 0) return best;
    ledgerFx.forEach(function (x) {
      if (x.date > iso) return;
      if (x.date > bestDate) { bestDate = x.date; best = x.fx; }
    });
    return best;
  }
  function sellLedger(inv, date) {
    var s = aaveSells[inv + '|' + String(date || '').slice(0, 10)];
    return s && s.usd > 0 ? s.brl / s.usd : 0;
  }
  var changed = [];
  (rows || []).forEach(function (h) {
    var aberto = String(h.abertoEm || '').slice(0, 10), liq = String(h.liquidadoEm || '').slice(0, 10);
    var inv = String(h.investor || 'Principal');
    // Bases em US$ que a linha legada não gravou: sem custo vendido o BRL
    // ficava 0 para sempre ("Câmbio pendente" eterno na tabela Fiscal).
    // Deriva das bases gravadas da própria linha e persiste junto.
    h._usdDerivado = false;
    // Linha legada gravava o total só com o saldo novo: o saldo existente
    // ficava fora do total e a equity saía sem ele. Total = próprio+novo.
    if ((h.btcProprio + h.btcNovo) > h.btcTotal + 1e-8) { h.btcTotal = h.btcProprio + h.btcNovo; h._usdDerivado = true; }
    if ((h.custoProprio + h.custoNovo) > h.custoTotal + 0.005) { h.custoTotal = h.custoProprio + h.custoNovo; h._usdDerivado = true; }
    if (!(h.custoProprio > 0) && h.btcProprio > 0) {
      if (h.custoTotal > h.custoNovo + 0.01) h.custoProprio = h.custoTotal - h.custoNovo;
      else if (h.precoMedio > 0) h.custoProprio = h.btcProprio * h.precoMedio;
      if (h.custoProprio > 0) { h.custoTotal = h.custoProprio + h.custoNovo; h._usdDerivado = true; }
    }
    if (!(h.custoTotal > 0) && h.btcTotal > 0 && h.precoMedio > 0) { h.custoTotal = h.btcTotal * h.precoMedio; h._usdDerivado = true; }
    if (!(h.custoSold > 0) && h.btcVendido > 0 && h.btcTotal > 0 && h.custoTotal > 0) {
      h.custoSold = h.custoTotal * (h.btcVendido / h.btcTotal);
      h._usdDerivado = true;
    }
    // Total legado com principal/juros zerados: deriva das parciais do
    // ciclo + dívida final descontada pela taxa do ciclo (principal final
    // = dívida ÷ fator de juros do trecho final; juros = resto).
    h._principalDerivado = false;
    if (String(h.tipo || '') !== 'Parcial' && h.divida > 0 && !(h.principalTotalOrig > 0) && (!(h.principal > 0) || !(h.juros > 0))) {
      var parciaisBf = (rows || []).filter(function (y) {
        return String(y.tipo || '') === 'Parcial' && String(y.investor || 'Principal') === inv && String(y.abertoEm || '') === aberto && String(y.liquidadoEm || '') <= liq;
      }).sort(function (a, b) { return String(a.liquidadoEm).localeCompare(String(b.liquidadoEm)) || (a.row || 0) - (b.row || 0); });
      var cumPBf = 0, cumJBf = 0, cumPBrlBf = 0;
      parciaisBf.forEach(function (y) {
        var pagoY = cleanNumber_(y.valorPago), pY = cleanNumber_(y.principal), jY = cleanNumber_(y.juros);
        var tolY = Math.max(0.02, pagoY * 0.001);
        var novaY = pagoY > 0 && Math.abs(pY + jY - pagoY) <= tolY;
        var ppY = novaY ? pY : Math.max(0, pY - cumPBf);
        var pjY = novaY ? jY : Math.max(0, jY - cumJBf);
        cumPBf += ppY; cumJBf += pjY;
        cumPBrlBf += ppY * (cleanNumber_(y.fxLiq) > 0 ? cleanNumber_(y.fxLiq) : 0);
      });
      var baseFinalBf = parciaisBf.length ? String(parciaisBf[parciaisBf.length - 1].liquidadoEm || aberto) : aberto;
      var diasFinalBf = Math.max(0, Math.round((fromIsoDate_(liq).getTime() - fromIsoDate_(baseFinalBf).getTime()) / 86400000));
      var fatorBf = Math.pow(1 + Math.max(0, cleanNumber_(h.taxa)) / 100, diasFinalBf / 365);
      var principalFinalBf = fatorBf > 0 ? h.divida / fatorBf : h.divida;
      var jurosFinalBf = Math.max(0, h.divida - principalFinalBf);
      if (!(h.principal > 0)) h.principal = cumPBf + principalFinalBf;
      if (!(h.juros > 0)) h.juros = cumJBf + jurosFinalBf;
      h.principalTotalOrig = h.principal;
      h.principalTotal = h.principal;
      h._cumPBrlBf = cumPBrlBf;
      h._principalFinalBf = principalFinalBf;
      h._principalDerivado = true;
      h._usdDerivado = true;
    }
    // Usa primeiro o câmbio ja gravado na propria linha; depois Diario/Ledger/PTAX.
    var fxA = h.fxCusto > 0 ? h.fxCusto : 0;
    if (!(fxA > 0)) {
      // Sem câmbio gravado: saldo existente pelo PM BRL/USD na abertura,
      // saldo novo pela PTAX da abertura — ponderado pelos custos.
      var fxSupplyBf = 0;
      if (h.custoProprio > 0) {
        try {
          var posBf = calculatePosition_(readContributions_(ss).filter(function (c) {
            // Sem o par de supply: o PM com o par ao preço congelado
            // divergia do método do card/histórico (fxCustoLoteAave_).
            // Só o par sai: excluir toda linha com '#' tirava também as
            // compras de liquidação de ciclos anteriores e distorcia o PM.
            if (c.isSupplyOut || c.isSupplyIn) return false;
            return String(c.investor || 'Principal') === inv && String(c.date) <= aberto;
          }), 0);
          if (posBf.averagePrice > 0 && posBf.averagePriceBrl > 0) fxSupplyBf = posBf.averagePriceBrl / posBf.averagePrice;
        } catch (eBfPm) { fxSupplyBf = 0; }
      }
      // Saldo novo: câmbio por lote gravado no ledger do ciclo vence o
      // câmbio único da abertura (ciclo multi-lote tem PTAX por lote).
      var fxNovoBf = costLedger(inv, aberto || '0000-00-00', liq || '9999-99-99') || fx(aberto) || ledgerFxAt(inv, aberto) || dailyFxAt(aberto);
      if (h.custoTotal > 0 && (fxSupplyBf > 0 || fxNovoBf > 0)) {
        fxA = (h.custoProprio * (fxSupplyBf || fxNovoBf) + h.custoNovo * (fxNovoBf || fxSupplyBf)) / h.custoTotal;
      }
      if (!(fxA > 0)) fxA = fxNovoBf;
    }
    // Retrato fechado: câmbio da liquidação é o gravado, sem fallback para
    // o câmbio de custo (era o pago divergindo da venda do ledger).
    var fxL = h.retrato >= 1 ? (h.fxLiq > 0 ? h.fxLiq : (fx(liq) || sellLedger(inv, liq) || 0)) : (h.fxLiq > 0 ? h.fxLiq : (fx(liq) || sellLedger(inv, liq) || ledgerFxAt(inv, liq) || dailyFxAt(liq) || fxA));
    if (!(fxA > 0)) fxA = fxL;
    if (!(fxL > 0) && !(h.retrato >= 1)) fxL = fxA;
    var before = [h.custoSold, h.custoTotal, h.btcTotal, h.custoSoldBrl, h.valorPagoBrl, h.custoTotalBrl, h.custoProprioBrl, h.custoNovoBrl, h.principalBrl, h.jurosBrl, h.equityBrl, h.lucroBrl, h.precoMedioBrl, h.fxCusto, h.fxLiq].join('|');
    // Parcial com BRL completo gravado é IMUTÁVEL: o backfill só completa
    // o que falta, nunca revaloriza valores já gravados.
    // "Completo" exige as PORÇÕES em BRL: linha legada com total BRL só
    // do saldo novo passava no gate e o BRL do saldo existente ficava
    // pendente para sempre.
    var completoBf = h.fxLiq > 0 && h.fxCusto > 0 && h.custoTotalBrl > 0 && h.principalBrl > 0 &&
      (!(h.custoProprio > 0) || h.custoProprioBrl > 0) && (!(h.custoNovo > 0) || h.custoNovoBrl > 0) &&
      h.custoTotalBrl >= h.custoProprioBrl + h.custoNovoBrl - 0.01;
    if (fxA > 0 && !completoBf) {
      // Completa a partir dos US$ + câmbio gravado apenas onde falta BRL.
      h.custoProprioBrl = h.custoProprio * (fxSupplyBf > 0 ? fxSupplyBf : fxA);
      h.custoNovoBrl = h.custoNovo * (fxNovoBf > 0 ? fxNovoBf : fxA);
      h.custoTotalBrl = h.custoProprioBrl + h.custoNovoBrl;
      if (h.custoTotal > 0) fxA = h.custoTotalBrl / h.custoTotal;
      h.principalBrl = h.principal * (fxL > 0 ? fxL : fxA);
      h.custoSoldBrl = h.custoSold * fxA;
      h.precoMedioBrl = h.precoMedio * fxA;
      h.fxCusto = fxA;
    }
    if (fxL > 0) {
      h.jurosBrl = h.juros * fxL;
      h.valorPagoBrl = h.valorPago * fxL;
      // Equity em US$ pode estar zerada em linha antiga mesmo com equity BTC > 0.
      // Deriva do preço gravado do evento: liquidação > venda da dívida
      // (pago/BTC vendido) > PM de retorno. Sem isso equity/lucro zeravam e
      // a tela mostrava "Câmbio pendente" para sempre.
      var precoEvento = h.precoLiquidacao > 0 ? h.precoLiquidacao
        : (h.btcVendido > 0 && h.valorPago > 0 ? h.valorPago / h.btcVendido
        : (h.btcVendido > 0 && h.divida > 0 ? h.divida / h.btcVendido : h.precoMedio));
      var equityUsdCalc = h.equityUsd > 0 ? h.equityUsd : (h.equityBtc > 0 && precoEvento > 0 ? h.equityBtc * precoEvento : 0);
      if (!(h.equityUsd > 0) && equityUsdCalc > 0) h.equityUsd = equityUsdCalc;
      if (!completoBf) h.equityBrl = equityUsdCalc * fxL;
      h.fxLiq = fxL;
    }
    var principalTotalBf = cleanNumber_(h.principalTotal) > 0 ? cleanNumber_(h.principalTotal) : cleanNumber_(h.principal);
    // Por porções (lerHistoricoAave_ já acumula pagas no câmbio de cada
    // evento + restante neste câmbio); total × câmbio só como último recurso.
    var principalTotalBrlBf = cleanNumber_(h.principalTotalBrl) > 0 ? cleanNumber_(h.principalTotalBrl) : (fxL > 0 ? principalTotalBf * fxL : (fxA > 0 ? principalTotalBf * fxA : cleanNumber_(h.principalBrl)));
    // Principal derivado agora: o principalTotalBrl da leitura não tinha a
    // porção final; recompõe por porções (pagas no câmbio de cada parcial
    // + final neste câmbio).
    if (h._principalDerivado && fxL > 0) principalTotalBrlBf = cleanNumber_(h._cumPBrlBf) + cleanNumber_(h._principalFinalBf) * fxL;
    h.principalTotalBrl = principalTotalBrlBf;
    var custoBrlCompletoBf = h.custoTotalBrl > 0 && (!(h.custoProprio > 0) || h.custoProprioBrl > 0) && (!(h.custoNovo > 0) || h.custoNovoBrl > 0);
    if ((h.valorPago > 0 || h.equityBrl > 0 || principalTotalBrlBf > 0) && custoBrlCompletoBf) {
      h.lucroBrl = (h.equityBrl || 0) + principalTotalBrlBf - (h.custoTotalBrl || 0);
    } else if (!custoBrlCompletoBf) {
      h.lucroBrl = 0;
    }
    if (h.custoTotal > 0 && (h.equityUsd > 0 || principalTotalBf > 0 || h.valorPago > 0)) {
      h.lucroUsd = h.equityUsd + principalTotalBf - h.custoTotal;
      var capitalProprioBf = h.custoTotal - principalTotalBf;
      h.roi = capitalProprioBf > 0.01 ? (h.lucroUsd / capitalProprioBf) * 100 : (h.custoTotal > 0.01 ? (h.lucroUsd / h.custoTotal) * 100 : 0);
    }
    if (h.btcTotal > 0 && (h.equityBtc > 0 || h.btcVendido > 0 || h.lucroUsd)) {
      var precoLucroBf = h.precoLiquidacao > 0 ? h.precoLiquidacao : (h.btcVendido > 0 && h.valorPago > 0 ? h.valorPago / h.btcVendido : h.precoMedio);
      if (precoLucroBf > 0) h.lucroBtc = h.lucroUsd / precoLucroBf;
    }
    var after = [h.custoSold, h.custoTotal, h.btcTotal, h.custoSoldBrl, h.valorPagoBrl, h.custoTotalBrl, h.custoProprioBrl, h.custoNovoBrl, h.principalBrl, h.jurosBrl, h.equityBrl, h.lucroBrl, h.precoMedioBrl, h.fxCusto, h.fxLiq].join('|');
    if (after !== before || h._usdDerivado) changed.push(h);
  });
  if (changed.length && ss) {
    var sheet = ss.getSheetByName(APP.SHEETS.AAVE_HISTORY);
    if (sheet) {
      changed.forEach(function (h) {
        if (!h.row) return;
        sheet.getRange(h.row, 28, 1, 12).setValues([[
          h.custoSoldBrl || 0, h.valorPagoBrl || 0, h.custoTotalBrl || 0, h.custoProprioBrl || 0,
          h.custoNovoBrl || 0, h.principalBrl || 0, h.jurosBrl || 0, h.equityBrl || 0,
          h.lucroBrl || 0, h.precoMedioBrl || 0, h.fxCusto || 0, h.fxLiq || 0
        ]]);
        // Bases US$ derivadas persistem também (senão o próximo ciclo
        // re-deriva e a tabela Fiscal continua sem custo gravado).
        if (h._usdDerivado) {
          if (h.btcTotal > 0) sheet.getRange(h.row, 5).setValue(h.btcTotal);
          if (h.custoTotal > 0) sheet.getRange(h.row, 8).setValue(Math.round(h.custoTotal * 100) / 100);
          if (h.custoProprio > 0) sheet.getRange(h.row, 9).setValue(Math.round(h.custoProprio * 100) / 100);
          if (h.custoNovo > 0) sheet.getRange(h.row, 10).setValue(Math.round(h.custoNovo * 100) / 100);
          if (h.custoSold > 0) sheet.getRange(h.row, 25).setValue(Math.round(h.custoSold * 100) / 100);
        }
        if (h._principalDerivado) {
          if (h.principal > 0) sheet.getRange(h.row, 11).setValue(Math.round(h.principal * 100) / 100);
          if (h.juros > 0) sheet.getRange(h.row, 13).setValue(Math.round(h.juros * 100) / 100);
          if (h.principalTotalOrig > 0) sheet.getRange(h.row, 40).setValue(Math.round(h.principalTotalOrig * 100) / 100);
        }
      });
    }
  }
  return changed.length;
}

/** Acrescenta uma linha e formata as colunas do histórico. */
function appendAaveHistoryRow_(row) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(APP.SHEETS.AAVE_HISTORY) || ensureSheet_(ss, APP.SHEETS.AAVE_HISTORY, APP.HEADERS.AAVE_HISTORY);
  while (row.length < APP.HEADERS.AAVE_HISTORY.length) row.push('');
  sheet.appendRow(row);
  _aaveHistPosCache_ = null;
  var r = sheet.getLastRow();
  try { for (var hc = 1; hc <= APP.HEADERS.AAVE_HISTORY.length; hc++) { if (!sheet.getRange(1, hc).getValue()) sheet.getRange(1, hc).setValue(APP.HEADERS.AAVE_HISTORY[hc - 1]); } } catch (eHdr) {}
  sheet.getRange(r, 2, 1, 2).setNumberFormat('dd/MM/yyyy');
  sheet.getRange(r, 5, 1, 3).setNumberFormat('0.0000000');
  sheet.getRange(r, 8, 1, 3).setNumberFormat('$#,##0.00');
  sheet.getRange(r, 11, 1, 3).setNumberFormat('$#,##0.00');
  sheet.getRange(r, 14, 1, 1).setNumberFormat('$#,##0.00');
  sheet.getRange(r, 15, 1, 1).setNumberFormat('$#,##0.00');
  sheet.getRange(r, 16, 1, 1).setNumberFormat('0.0000000');
  sheet.getRange(r, 17, 1, 1).setNumberFormat('$#,##0.00');
  sheet.getRange(r, 18, 1, 1).setNumberFormat('0.0000000');
  sheet.getRange(r, 19, 1, 2).setNumberFormat('$#,##0.00');
  sheet.getRange(r, 20, 1, 2).setNumberFormat('0.00');
  sheet.getRange(r, 23, 1, 1).setNumberFormat('$#,##0.00');
  sheet.getRange(r, 24, 1, 1).setNumberFormat('0.0000000');
  sheet.getRange(r, 25, 1, 1).setNumberFormat('$#,##0.00');
  sheet.getRange(r, 26, 1, 2).setNumberFormat('0.0000000');
  sheet.getRange(r, 28, 1, 10).setNumberFormat('"R$" #,##0.00');
  sheet.getRange(r, 38, 1, 2).setNumberFormat('0.0000');
  formatStandardRow_(sheet, r, APP.HEADERS.AAVE_HISTORY.length, AAVE_HISTORY_FORMATS);
  return r;
}

/** Soma as parciais anteriores de UM investidor DESTE empréstimo (por id da parcial). */
function aavePriorPartialByInv_(historico, loanPartials, inv, excludeId) {
  var ids = {};
  (loanPartials || []).forEach(function (p) {
    if (p && p.id && String(p.id) !== String(excludeId)) ids[String(p.id)] = true;
  });
  var rows = (historico || []).filter(function (h) {
    if (!h || h.tipo !== 'Parcial' || String(h.investor || 'Principal') !== String(inv || 'Principal')) return false;
    var id = String(h.id || '');
    return Object.keys(ids).some(function (pid) { return id === 'par:' + pid || id.indexOf('par:' + pid + ':') === 0; });
  }).sort(function (a, b) { return String(a.liquidadoEm).localeCompare(String(b.liquidadoEm)); });
  var btc = 0, custo = 0, custoBrl = 0, pago = 0, pagoBrl = 0, propBtc = 0, propCusto = 0, novoBtc = 0, novoCusto = 0, last = null;
  rows.forEach(function (h) {
    var sold = cleanNumber_(h.btcVendido), total = cleanNumber_(h.btcTotal), costSold = cleanNumber_(h.custoSold) > 0 ? cleanNumber_(h.custoSold) : (total > 0 ? cleanNumber_(h.custoTotal) * (sold / total) : 0);
    var ownShare = total > 0 ? cleanNumber_(h.btcProprio) / total : 0;
    var ownCostShare = cleanNumber_(h.custoTotal) > 0 ? cleanNumber_(h.custoProprio) / cleanNumber_(h.custoTotal) : ownShare;
    var newShare = total > 0 ? cleanNumber_(h.btcNovo) / total : 0;
    var newCostShare = cleanNumber_(h.custoTotal) > 0 ? cleanNumber_(h.custoNovo) / cleanNumber_(h.custoTotal) : newShare;
    btc += sold; custo += costSold; pago += cleanNumber_(h.valorPago); pagoBrl += cleanNumber_(h.valorPagoBrl);
    // BRL gravado da parcial (por origem), nunca média recalculada.
    custoBrl += cleanNumber_(h.custoSoldBrl) > 0 ? cleanNumber_(h.custoSoldBrl) : costSold * (cleanNumber_(h.fxCusto) || 0);
    propBtc += sold * ownShare; propCusto += costSold * ownCostShare;
    novoBtc += sold * newShare; novoCusto += costSold * newCostShare;
    last = h;
  });
  return { btc: btc, custo: custo, custoBrl: custoBrl, pago: pago, pagoBrl: pagoBrl, propBtc: propBtc, propCusto: propCusto, novoBtc: novoBtc, novoCusto: novoCusto, last: last };
}

/** Grava um ciclo encerrado, uma linha por investidor. */
function registrarCicloAave_(loan, ctx) {
  if (!loan) return null;
  var lots = (loan.lots || []).filter(function (l) { return cleanNumber_(l.btc) > 0; });
  if (!lots.length) return null;
  var price = cleanNumber_(ctx && ctx.price);
  var debt = cleanNumber_(ctx && ctx.debt !== undefined ? ctx.debt : loan.debtUsd);
  var principal = cleanNumber_(loan.borrowedUsd);
  var juros = Math.max(0, debt - principal);
  var abertura = String(loan.openedAt || (lots.map(function (l) { return l.date; }).filter(Boolean).sort()[0] || (ctx && ctx.dateIso) || '')).slice(0, 10);
  var parciais = loan.partials || [];
  var pNovoBtc = parciais.reduce(function (a, p) { return a + cleanNumber_(p.btcNovo); }, 0);
  var pNovoCusto = parciais.reduce(function (a, p) { return a + cleanNumber_(p.custoNovo); }, 0);
  var pPropBtc = parciais.reduce(function (a, p) { return a + cleanNumber_(p.btcProprio); }, 0);
  var pPropCusto = parciais.reduce(function (a, p) { return a + cleanNumber_(p.custoProprio); }, 0);
  var totalPrincipalCiclo = principal + parciais.reduce(function (a, p) { return a + (cleanNumber_(p.principalExtUsd) > 0 ? cleanNumber_(p.principalExtUsd) : cleanNumber_(p.principalUsd)); }, 0);
  var totalJurosCiclo = juros + parciais.reduce(function (a, p) { return a + cleanNumber_(p.interestUsd); }, 0);
  var totalPagoCiclo = debt + parciais.reduce(function (a, p) { return a + cleanNumber_(p.amountUsd); }, 0);
  var totalBtcVendCiclo = (cleanNumber_(ctx && ctx.saleQty) > 0 ? cleanNumber_(ctx.saleQty) : (price > 0 ? Math.min(debt / price, lots.reduce(function (a, l) { return a + cleanNumber_(l.btc); }, 0)) : 0)) + parciais.reduce(function (a, p) { return a + cleanNumber_(p.btcSold); }, 0);
  var totalBtc = lots.reduce(function (a, l) { return a + cleanNumber_(l.btc); }, 0);
  var totalCusto = lots.reduce(function (a, l) { return a + (cleanNumber_(l.usd) > 0 ? cleanNumber_(l.usd) : cleanNumber_(l.btc) * cleanNumber_(l.price)); }, 0);
  var custoFxMap = aaveCustoFxMap_(loan);
  // Câmbio da liquidação = câmbio da VENDA gravada (ctx.fx); a PTAX só
  // entra se a venda não tiver câmbio. PTAX vencendo o câmbio da venda
  // fazia o pago do histórico divergir da venda do ledger.
  var fxLiq = cleanNumber_(ctx && ctx.fx) || cotacaoDolarDoDiaExata_(String(ctx && ctx.dateIso || '').slice(0, 10)) || 0;
  var saleQtyCtx = cleanNumber_(ctx && ctx.saleQty) > 0 ? cleanNumber_(ctx.saleQty) : (price > 0 ? Math.min(debt / price, totalBtc) : 0);
  var proceedsCtx = cleanNumber_(ctx && ctx.proceeds) > 0 ? cleanNumber_(ctx.proceeds) : saleQtyCtx * price;
  var shortfallCtx = cleanNumber_(ctx && ctx.shortfall);
  var precoVendaCtx = saleQtyCtx > 0 ? proceedsCtx / saleQtyCtx : price;
  var grupos = {};
  lots.forEach(function (l) {
    var inv = String(l.investor || loan.investor || 'Principal');
    if (!grupos[inv]) grupos[inv] = { btc: 0, custo: 0, propBtc: 0, propCusto: 0, novoBtc: 0, novoCusto: 0 };
    var u = cleanNumber_(l.usd) > 0 ? cleanNumber_(l.usd) : cleanNumber_(l.btc) * cleanNumber_(l.price);
    grupos[inv].btc += cleanNumber_(l.btc); grupos[inv].custo += u;
    if (l.source === 'supply') {
      grupos[inv].propBtc += cleanNumber_(l.btc); grupos[inv].propCusto += u;
    } else {
      grupos[inv].novoBtc += cleanNumber_(l.btc); grupos[inv].novoCusto += u;
    }
  });
  var existentes = lerHistoricoAave_();
  var escritos = [];
  Object.keys(grupos).forEach(function (inv) {
    var g = grupos[inv];
    var share = totalBtc > 0 ? g.btc / totalBtc : 0;
    var prev = aavePriorPartialByInv_(existentes, loan.partials, inv, '');
    // Aporte próprio é o custo ORIGINAL do colateral. Os BTC vendidos nas parciais
    // não entram como custo de novo: eles são resultado recebido (pago) no ciclo.
    var btcI = g.btc + prev.btc;
    var custoI = g.custo + prev.custo;
    var propBtcI = g.propBtc + prev.propBtc;
    var propCustoI = g.propCusto + prev.propCusto;
    var novoBtcI = g.novoBtc + prev.novoBtc;
    var novoCustoI = g.novoCusto + prev.novoCusto;
    // A linha Total é a PARCELA FINAL: principal/juros/pago que fecharam o ciclo.
    var principalFinalI = Math.min(cleanNumber_(loan.borrowedUsd), debt) * share;
    var jurosFinalI = Math.max(0, debt - cleanNumber_(loan.borrowedUsd)) * share;
    var pagoFinalI = debt * share;
    var pagoTotalI = totalPagoCiclo * share;
    var principalI = principalFinalI;
    var jurosI = jurosFinalI;
    // Retrato fechado: valorPago/btcVendido/custoSold da linha Total são a
    // PARCELA FINAL; os totais do ciclo vão nas colunas de acumulado.
    var pagoI = pagoFinalI;
    var btcVendFinalI = saleQtyCtx * share;
    var btcVendI = btcVendFinalI;
    var custoSoldFinalI = g.btc > 0 ? g.custo * (btcVendFinalI / g.btc) : 0;
    // Equity ASSINADA pelo retrato: BTC restante × preço da venda −
    // shortfall. Dívida maior que o colateral gera equity negativa;
    // zerar escondia a perda e inflava o lucro do ciclo.
    var restanteI = Math.max(0, g.btc - btcVendFinalI);
    var equityUsdI = restanteI * precoVendaCtx - shortfallCtx * share;
    var equityI = precoVendaCtx > 0 ? equityUsdI / precoVendaCtx : 0;
    // Lucro do ciclo = equity final + principal TOTAL − custo total. O pago
    // das parciais não entra de novo: a equity já desconta a dívida restante.
    var principalTotalI = totalPrincipalCiclo * share;
    var lucroUsdI = equityUsdI + principalTotalI - custoI;
    var lucroBtcI = price > 0 ? lucroUsdI / price : 0;
    var capitalProprioI = custoI - principalTotalI;
    // Principal >= aporte: capital próprio ~0 e o ROI sobre ele explodiria;
    // usa o aporte total como base (nunca 0% com lucro).
    var roiI = capitalProprioI > 0.01 ? (lucroUsdI / capitalProprioI) * 100 : (custoI > 0.01 ? (lucroUsdI / custoI) * 100 : 0);
    var cycleUid = String(loan.uid || '').slice(0, 80) || lots.map(function (l) { return String(l.id || ''); }).filter(Boolean).sort().join(',');
    // Um total por cycleUid + investidor: retry/duas chamadas no mesmo dia não duplicam.
    var cycleId = 'cyc:' + (cycleUid || abertura || '') + ':' + inv;
    escritos.push(cycleId);
    if (existentes.some(function (h) { return h.id === cycleId; })) return;
    var mapaI = custoFxMap[inv] || { usd: 0, brl: 0, supply: { usd: 0, brl: 0 }, novo: { usd: 0, brl: 0 } };
    var fxSupplyI = mapaI.supply.usd > 0 ? mapaI.supply.brl / mapaI.supply.usd : 0;
    var fxNovoI = mapaI.novo.usd > 0 ? mapaI.novo.brl / mapaI.novo.usd : 0;
    var fxCostI = mapaI.usd > 0 ? mapaI.brl / mapaI.usd : fxLiq;
    var fxAb = cotacaoDolarDoDiaExata_(abertura) || fxCostI || fxLiq;
    // Custo BRL por ORIGEM: saldo existente pelo câmbio histórico do PM,
    // saldo novo pela PTAX do lote. As parciais vendem pro-rata, então o
    // câmbio médio de cada origem vale também para a parte já vendida.
    var custoPropBrlI = propCustoI * (fxSupplyI || fxCostI);
    var custoNovoBrlI = novoCustoI * (fxNovoI || fxCostI);
    var custoTotalBrlI = custoPropBrlI + custoNovoBrlI;
    if (custoI > 0) fxCostI = custoTotalBrlI / custoI;
    // Colunas de PAGAMENTO todas no câmbio da liquidação: principal +
    // juros = pago também em R$ (antes o principal usava o câmbio da
    // abertura e a soma não fechava). Custo segue no câmbio histórico.
    var principalBrlI = principalI * fxLiq;
    var jurosBrlI = jurosI * fxLiq;
    var pagoBrlI = pagoI * fxLiq;
    var equityBrlI = equityUsdI * fxLiq;
    // Principal total em R$ por porções: extintos das parciais no câmbio de
    // cada evento + principal final neste câmbio.
    var extintoBrlCicloI = parciais.reduce(function (a, p) { return a + (cleanNumber_(p.principalExtUsd) > 0 ? cleanNumber_(p.principalExtUsd) : cleanNumber_(p.principalUsd)) * (cleanNumber_(p.fx) > 0 ? cleanNumber_(p.fx) : fxLiq); }, 0) * share;
    var principalTotalBrlI = extintoBrlCicloI + principalFinalI * fxLiq;
    var lucroBrlI = equityBrlI + principalTotalBrlI - custoTotalBrlI; // equity + principal total (por porções) − custo
    var pmBrlI = btcI > 0 ? custoTotalBrlI / btcI : 0;
    appendAaveHistoryRow_([
      cycleId, fromIsoDate_(ctx.dateIso), abertura ? fromIsoDate_(abertura) : '', inv,
      btcI, propBtcI, novoBtcI, custoI, propCustoI, novoCustoI,
      principalI, pagoFinalI, jurosI, btcI > 0 ? custoI / btcI : 0, price,
      equityI, equityUsdI, lucroBtcI, lucroUsdI, roiI, cleanNumber_(loan.rate),
      'Total', pagoI, btcVendI, custoSoldFinalI, restanteI, shortfallCtx * share, custoSoldFinalI * fxCostI, pagoBrlI,
      custoTotalBrlI, custoPropBrlI, custoNovoBrlI, principalBrlI, jurosBrlI, equityBrlI, lucroBrlI, pmBrlI, fxCostI, fxLiq, principalTotalI,
      // Retrato fechado do ciclo (lido verbatim, sem recálculo por datas).
      cycleUid || abertura, pagoTotalI, prev.pagoBrl + pagoBrlI, principalTotalI, totalJurosCiclo * share,
      principalTotalBrlI, restanteI, precoVendaCtx, 1
    ]);
  });
  return escritos;
}

/** Custo histórico em R$ por investidor (lotes originais, nunca o câmbio de hoje). */
function aaveCustoFxMap_(loan, ss) {
  var out = {};
  var contribsMap = null;
  (loan && loan.lots || []).forEach(function (l) {
    var b = cleanNumber_(l.btc);
    if (!(b > 0)) return;
    var u = cleanNumber_(l.usd) > 0 ? cleanNumber_(l.usd) : b * cleanNumber_(l.price);
    var inv = String(l.investor || loan.investor || 'Principal');
    // Mesmo método do card e do carimbo (fxCustoLoteAave_): gravado vence;
    // supply = PM BRL/USD na data excluindo o par; novo = PTAX da data.
    if (l.source === 'supply' && !contribsMap) {
      try { contribsMap = readContributions_(ss || getSpreadsheet_()); } catch (eFxMap) { contribsMap = []; }
    }
    var fx = fxCustoLoteAave_(l, contribsMap || []);
    if (!(fx > 0)) throw new Error('Câmbio histórico do lote de ' + String(l.date || '') + ' indisponível. Cadastre o câmbio do lote ou tente novamente quando a PTAX responder.');
    if (!out[inv]) out[inv] = { usd: 0, brl: 0, supply: { usd: 0, brl: 0 }, novo: { usd: 0, brl: 0 } };
    out[inv].usd += u;
    out[inv].brl += u * fx;
    var bucket = l.source === 'supply' ? out[inv].supply : out[inv].novo;
    bucket.usd += u;
    bucket.brl += u * fx;
  });
  return out;
}

/** Grava uma liquidação PARCIAL, uma linha por investidor, sem fechar o ciclo. */
function registrarParcialAave_(loan, partial) {
  if (!loan || !partial || !(cleanNumber_(partial.amountUsd) > 0)) return null;
  var lots = (loan.lots || []).filter(function (l) { return cleanNumber_(l.btc) > 0; });
  if (!lots.length) return null;
  var totalBtc = lots.reduce(function (a, l) { return a + cleanNumber_(l.btc); }, 0);
  if (!(totalBtc > 0)) return null;
  var custoFxMap = aaveCustoFxMap_(loan);
  // Câmbio da liquidação = câmbio da venda gravada; PTAX só como fallback.
  var fxLiq = cleanNumber_(partial.fx) || cotacaoDolarDoDiaExata_(String(partial.date || '').slice(0, 10)) || 0;
  var price = cleanNumber_(partial.price);
  var precoVendaP = cleanNumber_(partial.btcSold) > 0 ? cleanNumber_(partial.amountUsd) / cleanNumber_(partial.btcSold) : price;
  var debt = cleanNumber_(loan.debtUsd);
  var abertura = String(loan.openedAt || (lots.map(function (l) { return l.date; }).filter(Boolean).sort()[0] || partial.date || '')).slice(0, 10);
  var grupos = {};
  lots.forEach(function (l) {
    var inv = String(l.investor || loan.investor || 'Principal');
    if (!grupos[inv]) grupos[inv] = { btc: 0, custo: 0, propBtc: 0, propCusto: 0, novoBtc: 0, novoCusto: 0 };
    var u = cleanNumber_(l.usd) > 0 ? cleanNumber_(l.usd) : cleanNumber_(l.btc) * cleanNumber_(l.price);
    grupos[inv].btc += cleanNumber_(l.btc); grupos[inv].custo += u;
    if (l.source === 'supply') {
      grupos[inv].propBtc += cleanNumber_(l.btc); grupos[inv].propCusto += u;
    } else {
      grupos[inv].novoBtc += cleanNumber_(l.btc); grupos[inv].novoCusto += u;
    }
  });
  var existentes = lerHistoricoAave_();
  var anterioresParc = (loan.partials || []).filter(function (p) { return p && p.id !== partial.id; });
  var prevNovo = anterioresParc.reduce(function (a, p) { return a + cleanNumber_(p.btcNovo); }, 0);
  var prevNovoCusto = anterioresParc.reduce(function (a, p) { return a + cleanNumber_(p.custoNovo); }, 0);
  var escritos = [];
  Object.keys(grupos).forEach(function (inv) {
    var g = grupos[inv];
    var share = totalBtc > 0 ? g.btc / totalBtc : 0;
    var prev = aavePriorPartialByInv_(existentes, loan.partials, inv, partial.id);
    var soldBtcI = cleanNumber_(partial.btcSold) * share;
    var custoSoldI = totalBtc > 0 ? g.custo * (cleanNumber_(partial.btcSold) / totalBtc) : 0;
    // Colateral/custo ORIGINAIS; o vendido é resultado, não custo adicional.
    var btcCicloI = g.btc + prev.btc + soldBtcI;
    var custoCicloI = g.custo + prev.custo + custoSoldI;
    var propBtcI = g.propBtc + prev.propBtc + cleanNumber_(partial.btcProprio) * share;
    var propCustoI = g.propCusto + prev.propCusto + cleanNumber_(partial.custoProprio) * share;
    var novoBtcI = g.novoBtc + prev.novoBtc + cleanNumber_(partial.btcNovo) * share;
    var novoCustoI = g.novoCusto + prev.novoCusto + cleanNumber_(partial.custoNovo) * share;
    var btcVendAcumI = prev.btc + soldBtcI;
    var pagoAcumI = prev.pago + cleanNumber_(partial.amountUsd) * share;
    // Retrato: equity = BTC restante × preço da venda − dívida restante.
    var restanteI = g.btc;
    var equityUsdI = restanteI * precoVendaP - debt * share;
    var equityI = precoVendaP > 0 ? equityUsdI / precoVendaP : 0;
    var principalPagoAcumI = (loan.partials || []).reduce(function (a, p) { return a + (cleanNumber_(p.principalExtUsd) > 0 ? cleanNumber_(p.principalExtUsd) : cleanNumber_(p.principalUsd)); }, 0) * share;
    var jurosPagoAcumI = (loan.partials || []).reduce(function (a, p) { return a + cleanNumber_(p.interestUsd); }, 0) * share;
    // Principal TOTAL do ciclo = restante atual + principal de todas as
    // parciais (inclui esta). Lucro = equity + principal total − custo;
    // somar o pago acumulado contaria a dívida duas vezes.
    var principalTotalI = (cleanNumber_(loan.borrowedUsd) + (loan.partials || []).reduce(function (a, p) { return a + (cleanNumber_(p.principalExtUsd) > 0 ? cleanNumber_(p.principalExtUsd) : cleanNumber_(p.principalUsd)); }, 0)) * share;
    var lucroUsdI = equityUsdI + principalTotalI - custoCicloI;
    var lucroBtcI = price > 0 ? lucroUsdI / price : 0;
    var capitalProprioI = custoCicloI - principalTotalI;
    var roiI = capitalProprioI > 0.01 ? (lucroUsdI / capitalProprioI) * 100 : (custoCicloI > 0.01 ? (lucroUsdI / custoCicloI) * 100 : 0);
    var id = 'par:' + String(partial.id || '') + ':' + inv;
    escritos.push(id);
    if (existentes.some(function (h) { return h.id === id; })) return;
    var mapaP = custoFxMap[inv] || { usd: 0, brl: 0, supply: { usd: 0, brl: 0 }, novo: { usd: 0, brl: 0 } };
    var fxSupplyP = mapaP.supply.usd > 0 ? mapaP.supply.brl / mapaP.supply.usd : 0;
    var fxNovoP = mapaP.novo.usd > 0 ? mapaP.novo.brl / mapaP.novo.usd : 0;
    var fxCostI = mapaP.usd > 0 ? mapaP.brl / mapaP.usd : fxLiq;
    var fxAb = cotacaoDolarDoDiaExata_(abertura) || fxCostI || fxLiq;
    // Fiscal da parcial = custo BRL gravado por origem no ledger (compras
    // fictícias), nunca a média dos lotes restantes.
    var custoSoldBrlI = cleanNumber_(partial.custoSoldBrl) > 0
      ? Math.round(cleanNumber_(partial.custoSoldBrl) * share * 100) / 100
      : (cleanNumber_(partial.custoProprio) * share * (fxSupplyP || fxCostI) + cleanNumber_(partial.custoNovo) * share * (fxNovoP || fxCostI));
    var pagoBrlI = cleanNumber_(partial.amountUsd) * share * fxLiq;
    var pagoBrlAcumI = cleanNumber_(prev.pagoBrl) + pagoBrlI;
    var custoPropBrlI = propCustoI * (fxSupplyP || fxCostI);
    var custoNovoBrlI = novoCustoI * (fxNovoP || fxCostI);
    var custoTotalBrlI = custoPropBrlI + custoNovoBrlI;
    if (custoCicloI > 0) fxCostI = custoTotalBrlI / custoCicloI;
    // Guarda a parcela ATUAL (não o acumulado): exibir e reabrir não recalcula.
    var principalI = cleanNumber_(partial.principalUsd) * share;
    var jurosI = cleanNumber_(partial.interestUsd) * share;
    var principalBrlI = principalI * fxLiq;
    var jurosBrlI = jurosI * fxLiq;
    var equityBrlI = equityUsdI * fxLiq;
    // Principal total em R$ por porções: extintos de cada parcial no câmbio
    // do seu evento + principal restante neste câmbio.
    var extintoBrlI = (loan.partials || []).reduce(function (a, p) { return a + (cleanNumber_(p.principalExtUsd) > 0 ? cleanNumber_(p.principalExtUsd) : cleanNumber_(p.principalUsd)) * (cleanNumber_(p.fx) > 0 ? cleanNumber_(p.fx) : fxLiq); }, 0) * share;
    var principalTotalBrlI = extintoBrlI + cleanNumber_(loan.borrowedUsd) * share * fxLiq;
    var lucroBrlI = equityBrlI + principalTotalBrlI - custoTotalBrlI;
    var pmBrlI = btcCicloI > 0 ? custoTotalBrlI / btcCicloI : 0;
    appendAaveHistoryRow_([
      id, fromIsoDate_(partial.date), abertura ? fromIsoDate_(abertura) : '', inv,
      btcCicloI, propBtcI, novoBtcI, custoCicloI, propCustoI, novoCustoI,
      principalI, (prev.last ? cleanNumber_(prev.last.divida) : 0) + cleanNumber_(partial.amountUsd) * share, jurosI,
      btcCicloI > 0 ? custoCicloI / btcCicloI : 0, price, equityI, equityUsdI, lucroBtcI, lucroUsdI, roiI, cleanNumber_(loan.rate),
      'Parcial', cleanNumber_(partial.amountUsd) * share, cleanNumber_(partial.btcSold) * share, custoSoldI, g.btc, debt * share,
      custoSoldBrlI, pagoBrlI,
      custoTotalBrlI, custoPropBrlI, custoNovoBrlI, principalBrlI, jurosBrlI, equityBrlI, lucroBrlI, pmBrlI, fxCostI, fxLiq, principalTotalI,
      // Retrato fechado do ciclo (lido verbatim, sem recálculo por datas).
      String(loan.uid || '').slice(0, 80) || abertura, pagoAcumI, pagoBrlAcumI, principalPagoAcumI, jurosPagoAcumI,
      principalTotalBrlI, restanteI, precoVendaP, 1
    ]);
  });
  return escritos;
}

/** Corrige linhas Parciais antigas do histórico que ficaram com equity/lucro/ROI zerados. */
function corrigirHistoricosParciaisAave_(ss) {
  var sheet = ss.getSheetByName(APP.SHEETS.AAVE_HISTORY);
  if (!sheet || sheet.getLastRow() < 2) return 0;
  var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, APP.HEADERS.AAVE_HISTORY.length).getValues();
  var corrigidos = 0, abortadas = [];
  var loanAtual = null;
  try { loanAtual = getAaveLoan_(true); } catch (eLoanHist) {}
  values.forEach(function (r, i) {
    if (String(r[21] || '') !== 'Parcial') return;
    // Retrato fechado é imutável: parcial nunca é reescrita após o Total.
    if (cleanNumber_(r[48]) >= 1) return;
    var btcVend = cleanNumber_(r[23]);
    // Preço do evento: liquidação > pago/BTC vendido > PM gravado. Linha
    // antiga sem preço de liquidação não pode ficar sem reparo para sempre.
    var price = cleanNumber_(r[14]) > 0 ? cleanNumber_(r[14]) : (btcVend > 0 && cleanNumber_(r[22]) > 0 ? cleanNumber_(r[22]) / btcVend : cleanNumber_(r[13]));
    if (!(btcVend > 0) || !(price > 0)) return;
    var allZero = cleanNumber_(r[15]) === 0 && cleanNumber_(r[16]) === 0 && cleanNumber_(r[17]) === 0 && cleanNumber_(r[18]) === 0 && cleanNumber_(r[19]) === 0;
    // Equity omitida (zerada) numa parcial com venda e custo também é o
    // bug: o lucro/ROI gravados (−100%) não fecham com equity zero.
    // Legada de saldo existente pode ter o custo só em próprio/novo (ou só o
    // pago): qualquer parcial com venda e equity zerada entra no reparo.
    var equityOmitida = cleanNumber_(r[15]) === 0 && cleanNumber_(r[16]) === 0 && (cleanNumber_(r[7]) > 0 || cleanNumber_(r[8]) + cleanNumber_(r[9]) > 0 || cleanNumber_(r[22]) > 0);
    // O gate final fica depois de derivar restante/dívida/custo: parcial
    // legada com equity calculada sem o saldo existente (não zerada)
    // também precisa de reparo.
    var inv = String(r[3] || 'Principal'), aberto = toIsoDate_(r[2]);
    var loanAberto = loanAtual ? toIsoDate_(loanAtual.openedAt) : '';
    var pidParts = String(r[0] || '').split(':');
    var pid = pidParts.length >= 3 ? pidParts.slice(1, -1).join(':') : String(r[0] || '').replace(/^par:/, '');
    var pids = {};
    if (loanAtual && loanAberto === aberto) {
      (loanAtual.partials || []).forEach(function (p) { if (p && p.id && String(p.id) !== pid) pids[String(p.id)] = true; });
    }
    var totalRows = values.filter(function (t) {
      return String(t[21] || '') === 'Total' && String(t[3] || 'Principal') === inv && toIsoDate_(t[2]) === aberto;
    });
    var totalCiclo = totalRows.filter(function (t) { return String(t[0] || '').indexOf(pid) >= 0; })[0] || totalRows[0];
    if (!Object.keys(pids).length && totalCiclo) {
      var mCiclo = String(totalCiclo[0] || '').match(/^cyc:[^:]*:[^:]*:[^:]*:[^:]*:[^:]*:(.*)$/);
      var cycleKeyTotal = mCiclo ? mCiclo[1] : '';
      var mPids = cycleKeyTotal.match(/:p\d+:(.+)$/);
      if (mPids) mPids[1].split('|').forEach(function (id) { if (id && id !== pid) pids[id] = true; });
    }
    // Sem ids codificados no ciclo, agrupa por investidor + abertura na
    // ordem da planilha (mesma regra da leitura) em vez de abortar.
    var temPids = Object.keys(pids).length > 0;
    var cumSold = 0, cumPago = 0;
    values.forEach(function (p, j) {
      if (j > i || String(p[21] || '') !== 'Parcial') return;
      if (String(p[3] || 'Principal') !== inv) return;
      if (toIsoDate_(p[2]) !== aberto) return;
      var ppid = String(p[0] || '').split(':').slice(1, -1).join(':');
      if (temPids && !pids[ppid]) return;
      cumSold += cleanNumber_(p[23]);
      cumPago += cleanNumber_(p[22]);
    });
    var originalDebt = totalCiclo ? cleanNumber_(totalCiclo[10]) + cleanNumber_(r[12]) : 0;
    if (!(originalDebt > 0)) {
      if (loanAtual && loanAberto === aberto) {
        var pagosDepois = 0;
        values.forEach(function (p, j) {
          if (j <= i || String(p[21] || '') !== 'Parcial') return;
          if (String(p[3] || 'Principal') !== inv || toIsoDate_(p[2]) !== aberto) return;
          var ppid = String(p[0] || '').split(':').slice(1, -1).join(':');
          if (pids[ppid]) pagosDepois += cleanNumber_(p[22]);
        });
        originalDebt = cleanNumber_(loanAtual.debtUsd) + pagosDepois;
      }
    }
    // BTC original do ciclo: o maior entre total gravado e próprio+novo
    // (linha legada gravava o total só com o saldo novo).
    var originalBtc = Math.max(
      totalCiclo ? cleanNumber_(totalCiclo[4]) : 0,
      totalCiclo ? cleanNumber_(totalCiclo[5]) + cleanNumber_(totalCiclo[6]) : 0,
      cleanNumber_(r[4]),
      cleanNumber_(r[5]) + cleanNumber_(r[6])
    );
    if (!(originalBtc > 0) && loanAtual && loanAberto === aberto) {
      var vendidoDepois = 0;
      values.forEach(function (p, j) {
        if (j <= i || String(p[21] || '') !== 'Parcial') return;
        if (String(p[3] || 'Principal') !== inv || toIsoDate_(p[2]) !== aberto) return;
        var ppid = String(p[0] || '').split(':').slice(1, -1).join(':');
        if (pids[ppid]) vendidoDepois += cleanNumber_(p[23]);
      });
      originalBtc = (loanAtual.lots || []).reduce(function (a, l) { return String(l.investor || loanAtual.investor || 'Principal') === inv ? a + cleanNumber_(l.btc) : a; }, 0) + vendidoDepois;
    }
    // Restante = BTC original do ciclo − vendido acumulado (inclui o
    // saldo existente). O colateralRestante gravado pode ser o total do
    // ciclo (semântica nova) ou só o saldo novo (legado): derivar é a
    // única leitura consistente. btcTotal legado menor que o vendido
    // acumulado = restante gravado no lugar do total: não subtrai duas vezes.
    var btcRest;
    if (originalBtc > 0 && originalBtc >= cumSold - 1e-10) btcRest = Math.max(0, originalBtc - cumSold);
    else if (originalBtc > 0) btcRest = originalBtc;
    else btcRest = cleanNumber_(r[25]) > 0 ? cleanNumber_(r[25]) : NaN;
    // Dívida restante: gravada > dívida final do ciclo + pagamentos das
    // parciais posteriores > empréstimo atual + pagamentos posteriores.
    var debtRest = cleanNumber_(r[26]) > 0 ? cleanNumber_(r[26]) : NaN;
    if (!isFinite(debtRest)) {
      var pagosDepoisHist = 0;
      values.forEach(function (p, j) {
        if (j <= i || String(p[21] || '') !== 'Parcial') return;
        if (String(p[3] || 'Principal') !== inv || toIsoDate_(p[2]) !== aberto) return;
        var ppidD = String(p[0] || '').split(':').slice(1, -1).join(':');
        if (temPids && !pids[ppidD]) return;
        pagosDepoisHist += cleanNumber_(p[22]);
      });
      if (totalCiclo && cleanNumber_(totalCiclo[11]) > 0) debtRest = cleanNumber_(totalCiclo[11]) + pagosDepoisHist;
      else if (loanAtual && loanAberto === aberto) {
        // Dívida do empréstimo é do ciclo inteiro: usa a parte do investidor.
        var btcInvHist = 0, btcTotHist = 0;
        (loanAtual.lots || []).forEach(function (l) {
          var bL = cleanNumber_(l.btc); btcTotHist += bL;
          if (String(l.investor || loanAtual.investor || 'Principal') === inv) btcInvHist += bL;
        });
        var shareHist = btcTotHist > 0 ? btcInvHist / btcTotHist : 0;
        debtRest = (shareHist > 0 ? cleanNumber_(loanAtual.debtUsd) * shareHist : cleanNumber_(loanAtual.debtUsd)) + pagosDepoisHist;
      }
      else if (originalDebt > 0) debtRest = Math.max(0, originalDebt - cumPago);
    }
    if (!isFinite(btcRest) || !isFinite(debtRest)) { abortadas.push(inv + ' ' + String(r[1] || '').slice(0, 10)); return; }
    var equityBtc = btcRest - debtRest / price;
    var equityUsd = equityBtc * price;
    // Custo total do ciclo: gravado > próprio+novo > linha Total do ciclo >
    // custo vendido proporcional > BTC original × PM gravado.
    var custoTotalHist = cleanNumber_(r[7]);
    if (cleanNumber_(r[8]) + cleanNumber_(r[9]) > custoTotalHist + 0.005) custoTotalHist = cleanNumber_(r[8]) + cleanNumber_(r[9]);
    if (!(custoTotalHist > 0) && totalCiclo) custoTotalHist = Math.max(cleanNumber_(totalCiclo[7]), cleanNumber_(totalCiclo[8]) + cleanNumber_(totalCiclo[9]));
    if (!(custoTotalHist > 0) && cleanNumber_(r[24]) > 0 && cumSold > 0 && originalBtc > 0) custoTotalHist = cleanNumber_(r[24]) * (originalBtc / cumSold);
    if (!(custoTotalHist > 0) && originalBtc > 0 && cleanNumber_(r[13]) > 0) custoTotalHist = originalBtc * cleanNumber_(r[13]);
    // Gate do reparo: zerada/omitida OU equity/restante/custo gravados
    // inconsistentes com o ciclo completo (saldo existente incluído).
    var tolEquityHist = Math.max(2, custoTotalHist * 0.01);
    var equityInconsistente = Math.abs(cleanNumber_(r[16]) - equityUsd) > tolEquityHist;
    var restanteInconsistente = cleanNumber_(r[25]) > 0 && Math.abs(cleanNumber_(r[25]) - btcRest) > 1e-8;
    var custoInconsistente = custoTotalHist > cleanNumber_(r[7]) + 0.005;
    if (!allZero && !equityOmitida && !equityInconsistente && !restanteInconsistente && !custoInconsistente) return;
    // Pago/vendido ACUMULADOS do ciclo até esta parcial (mesmo investidor+abertura).
    var pagoAcumHist = 0, vendidoAcumHist = 0;
    values.forEach(function (p, j) {
      if (j > i || String(p[21] || '') !== 'Parcial') return;
      if (String(p[3] || 'Principal') !== inv || toIsoDate_(p[2]) !== aberto) return;
      pagoAcumHist += cleanNumber_(p[22]); vendidoAcumHist += cleanNumber_(p[23]);
    });
    // Principal total: porções pagas até esta parcial + principal restante
    // (a dívida restante guarda a mesma proporção principal/pago da parcela).
    var cumPrincipalHist = 0, porcaoPrincipalHist = 0, cumPrincipalBrlHist = 0;
    values.forEach(function (p, j) {
      if (j > i || String(p[21] || '') !== 'Parcial') return;
      if (String(p[3] || 'Principal') !== inv || toIsoDate_(p[2]) !== aberto) return;
      var pagoP = cleanNumber_(p[22]), princP = cleanNumber_(p[10]), jurP = cleanNumber_(p[12]);
      var tolP = Math.max(0.02, pagoP * 0.001);
      var porcaoP = (pagoP > 0 && Math.abs(princP + jurP - pagoP) <= tolP) ? princP : Math.max(0, princP - cumPrincipalHist);
      cumPrincipalHist += porcaoP;
      var fxP = cleanNumber_(p[38]) > 0 ? cleanNumber_(p[38]) : (pagoP > 0 && cleanNumber_(p[28]) > 0 ? cleanNumber_(p[28]) / pagoP : 0);
      cumPrincipalBrlHist += porcaoP * fxP;
      if (j === i) porcaoPrincipalHist = porcaoP;
    });
    var principalRestanteHist = cleanNumber_(r[22]) > 0 ? debtRest * (porcaoPrincipalHist / cleanNumber_(r[22])) : 0;
    var principalTotalHist = cumPrincipalHist + principalRestanteHist;
    var lucroUsd = equityUsd + principalTotalHist - custoTotalHist;
    var lucroBtc = price > 0 ? lucroUsd / price : 0;
    var btcOrig = Math.max(originalBtc > 0 ? originalBtc : 0, cumSold + btcRest, cleanNumber_(r[4]));
    if (Math.abs(equityBtc) > btcOrig + 1e-9 || Math.abs(lucroBtc) > btcOrig + 1e-9) {
      abortadas.push(inv + ' ' + String(r[1] || '').slice(0, 10) + ' (sanidade)');
      return;
    }
    var capitalProprioHist = custoTotalHist - principalTotalHist;
    var roi = capitalProprioHist > 0.01 ? (lucroUsd / capitalProprioHist) * 100 : (custoTotalHist > 0.01 ? (lucroUsd / custoTotalHist) * 100 : 0);
    sheet.getRange(i + 2, 16, 1, 5).setValues([[equityBtc, equityUsd, lucroBtc, lucroUsd, roi]]);
    if (custoTotalHist > cleanNumber_(r[7]) + 0.005) sheet.getRange(i + 2, 8).setValue(Math.round(custoTotalHist * 100) / 100);
    if (originalBtc > cleanNumber_(r[4]) + 1e-8) sheet.getRange(i + 2, 5).setValue(originalBtc);
    if (Math.abs(cleanNumber_(r[25]) - btcRest) > 1e-8) sheet.getRange(i + 2, 26).setValue(btcRest);
    if (!(cleanNumber_(r[26]) > 0)) sheet.getRange(i + 2, 27).setValue(Math.round(debtRest * 100) / 100);
    var fxLiqHist = cleanNumber_(r[38]) > 0 ? cleanNumber_(r[38]) : (cleanNumber_(r[22]) > 0 && cleanNumber_(r[28]) > 0 ? cleanNumber_(r[28]) / cleanNumber_(r[22]) : 0);
    if (!(fxLiqHist > 0)) fxLiqHist = cotacaoDolarDoDiaExata_(toIsoDate_(r[1]));
    if (fxLiqHist > 0) {
      var equityBrlHist = equityUsd * fxLiqHist;
      // Lucro BRL só com custo BRL real: subtrair custoTotalBrl zerado
      // inflava o lucro. Sem custo BRL gravado, deriva do custo US$ pelo
      // câmbio de custo (gravado ou PTAX da abertura); o backfill fecha
      // os demais campos BRL na sequência.
      var fxCustoHist = cleanNumber_(r[37]) > 0 ? cleanNumber_(r[37]) : cotacaoDolarDoDiaExata_(aberto);
      var custoTotalBrlHist = cleanNumber_(r[29]) > 0 ? cleanNumber_(r[29]) : (fxCustoHist > 0 && custoTotalHist > 0 ? custoTotalHist * fxCustoHist : 0);
      if (custoTotalBrlHist > 0) {
        var lucroBrlHist = equityBrlHist + (cumPrincipalBrlHist + principalRestanteHist * fxLiqHist) - custoTotalBrlHist;
        sheet.getRange(i + 2, 35, 1, 2).setValues([[equityBrlHist, lucroBrlHist]]);
      } else {
        sheet.getRange(i + 2, 35).setValue(equityBrlHist);
      }
      if (!(cleanNumber_(r[38]) > 0)) sheet.getRange(i + 2, 39).setValue(Math.round(fxLiqHist * 10000) / 10000);
      if (!(cleanNumber_(r[37]) > 0) && fxCustoHist > 0) sheet.getRange(i + 2, 38).setValue(Math.round(fxCustoHist * 10000) / 10000);
    }
    corrigidos++;
  });
  if (abortadas.length) console.warn('Correção de histórico abortada: ' + abortadas.join(', '));
  return corrigidos;
}

/**
 * Migra linhas de parcial antigas (gravadas como 'Liquidacao Aave') para
 * 'Aave parcial'. Só reclassifica o par compra+venda que casa com uma linha
 * Parcial do histórico (data, investidor, valor pago e BTC vendido).
 * Sem confirm=true apenas devolve o preview; não altera nada.
 */
function migrarParciaisAave(payload) {
  exigirDonoWeb_();
  payload = payload || {};
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var ss = getSpreadsheet_();
    var sheet = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
    if (!sheet) throw new Error('Aba "Aportes" não encontrada.');
    var history = lerHistoricoAave_();
    var parciais = history.filter(function (h) { return h.tipo === 'Parcial' && h.btcVendido > 0 && h.valorPago > 0; });
    var contrib = readContributions_(ss);
    var usados = {};
    var matches = [];
    parciais.forEach(function (h) {
      var negs = contrib.filter(function (c) {
        return normalizeOrigin_(c.origin) === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT &&
          String(c.date) === String(h.liquidadoEm) &&
          String(c.investor || 'Principal') === String(h.investor || 'Principal') &&
          cleanNumber_(c.quantity) < 0 && cleanNumber_(c.amountUsd) < 0 &&
          Math.abs(Math.abs(cleanNumber_(c.amountUsd)) - cleanNumber_(h.valorPago)) < 0.02 &&
          Math.abs(Math.abs(cleanNumber_(c.quantity)) - cleanNumber_(h.btcVendido)) < 1e-8 &&
          !usados[c.row];
      });
      negs.forEach(function (neg) {
        var pos = contrib.filter(function (c) {
          return Number(c.row) === Number(neg.row) - 1 &&
            normalizeOrigin_(c.origin) === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT &&
            String(c.date) === String(h.liquidadoEm) &&
            String(c.investor || 'Principal') === String(h.investor || 'Principal') &&
            cleanNumber_(c.amountUsd) > 0 && cleanNumber_(c.quantity) > 0 &&
            Math.abs(cleanNumber_(c.quantity) - cleanNumber_(h.btcVendido)) < 1e-8;
        })[0];
        if (!pos) return;
        if (usados[neg.row] || usados[pos.row]) return;
        usados[neg.row] = true; usados[pos.row] = true;
        matches.push({ rowBuy: pos.row, rowSell: neg.row, date: h.liquidadoEm, investor: h.investor, btc: h.btcVendido, pago: h.valorPago });
      });
    });
    var price = cleanNumber_(getMarketSnapshot_().btcUsd);
    var invPreview = String(payload.investor || 'all');
    var before = calculatePosition_(invPreview === 'all' ? contrib : contrib.filter(function (c) { return String(c.investor || 'Principal') === invPreview; }), price);
    var historyZero = history.filter(function (h) { return h.tipo === 'Parcial' && h.btcVendido > 0 && h.equityBtc === 0 && h.equityUsd === 0 && h.lucroBtc === 0 && h.lucroUsd === 0 && h.roi === 0; }).length;
    // Parcial com câmbio pendente (equity US$ presente, mas sem câmbio/
    // custo/lucro BRL) também é alvo da migração: antes ela não era
    // detectada e a migração respondia "nenhum par" sem completar nada.
    var fxPendente = history.filter(function (h) {
      if (h.tipo !== 'Parcial' || !(h.btcVendido > 0)) return false;
      return !(h.fxCusto > 0) || !(h.fxLiq > 0) ||
        (h.custoSold > 0 && !(h.custoSoldBrl > 0)) ||
        (h.valorPago > 0 && !(h.valorPagoBrl > 0)) ||
        (h.custoTotal > 0 && !(h.custoTotalBrl > 0)) ||
        (!(h.custoSold > 0) && h.custoTotal > 0 && h.btcTotal > 0);
    }).length;
    var afterLedger = contrib.map(function (c) {
      var m = matches.filter(function (x) { return x.rowBuy === c.row || x.rowSell === c.row; })[0];
      if (!m) return c;
      var copy = Object.assign({}, c);
      copy.origin = CONTRIBUTION_ORIGIN.AAVE_PARTIAL;
      return copy;
    });
    var after = calculatePosition_(invPreview === 'all' ? afterLedger : afterLedger.filter(function (c) { return String(c.investor || 'Principal') === invPreview; }), price);
    var result = {
      success: true,
      preview: true,
      matches: matches.length,
      historyZero: historyZero,
      fxPendente: fxPendente,
      rows: matches,
      qtyBefore: before.quantityBtc, qtyAfter: after.quantityBtc,
      pmBefore: before.averagePrice, pmAfter: after.averagePrice,
      message: matches.length ? (plural_(matches.length, 'par de parcial antiga encontrado', 'pares de parcial antiga encontrados') + '. Quantidade ' + before.quantityBtc.toFixed(8) + ' -> ' + after.quantityBtc.toFixed(8) + ' BTC; PM US$ ' + before.averagePrice.toFixed(2) + ' -> ' + after.averagePrice.toFixed(2) + '.') : ((historyZero || fxPendente) ? ((historyZero ? plural_(historyZero, 'linha de histórico Parcial zerada para corrigir', 'linhas de histórico Parcial zeradas para corrigir') : '') + (historyZero && fxPendente ? '; ' : '') + (fxPendente ? plural_(fxPendente, 'parcial com câmbio pendente para completar câmbio, custo e lucro', 'parciais com câmbio pendente para completar câmbio, custo e lucro') : '') + '; nenhum par de ledger antigo.') : 'Nenhum par de parcial antiga para migrar.')
    };
    if (payload.confirm !== true && String(payload.confirm) !== 'true') return result;
    if (!matches.length) {
      if (!historyZero && !fxPendente) return result;
      var histN = corrigirHistoricosParciaisAave_(ss);
      var bfN = 0;
      try { bfN = backfillAaveHistoryBrl_(lerHistoricoAave_()); } catch (eBfMig) { console.warn('Backfill na migração: ' + eBfMig.message); }
      var earliestH = parciais.map(function (p) { return p.liquidadoEm; }).sort()[0];
      try { rebuildHistoriesFrom_(ss, earliestH); } catch (eRbH) { throw new Error('Histórico corrigido, mas o rebuild falhou: ' + eRbH.message); }
      return { success: true, preview: false, matches: 0, rows: [], historyZero: 0, fxPendente: 0, message: plural_(histN, 'linha de histórico Aave corrigida', 'linhas de histórico Aave corrigidas') + '.' + (bfN ? '; ' + plural_(bfN, 'linha com câmbio/custo/lucro completados', 'linhas com câmbio/custo/lucro completados') + '.' : '') };
    }
    var earliest = matches.map(function (m) { return m.date; }).sort()[0];
    matches.forEach(function (m) {
      sheet.getRange(m.rowBuy, 8).setValue(CONTRIBUTION_ORIGIN.AAVE_PARTIAL);
      sheet.getRange(m.rowSell, 8).setValue(CONTRIBUTION_ORIGIN.AAVE_PARTIAL);
    });
    var historicoCorrigido = corrigirHistoricosParciaisAave_(ss);
    try { backfillAaveHistoryBrl_(lerHistoricoAave_()); } catch (eBfMig2) { console.warn('Backfill na migração: ' + eBfMig2.message); }
    try { rebuildHistoriesFrom_(ss, earliest); } catch (eRbMig) { throw new Error('Parciais reclassificadas, mas o rebuild dos históricos falhou: ' + eRbMig.message); }
    try { if (irpfTemDados_()) rebuildIrpfSheet_(ss); } catch (eIrpfMig) { throw new Error('Parciais reclassificadas, mas o IRPF falhou: ' + eIrpfMig.message); }
    try { CacheService.getScriptCache().remove(chaveCache597_(APP.CACHE.AUTO_STATUS)); } catch (eCacheMig) {}
    result.preview = false;
    result.message = plural_(matches.length, 'par migrado para Aave parcial', 'pares migrados para Aave parcial') + '; ' + plural_(historicoCorrigido, 'linha de histórico corrigida', 'linhas de histórico corrigidas') + '. PM corrigido de US$ ' + before.averagePrice.toFixed(2) + ' para US$ ' + after.averagePrice.toFixed(2) + '.';
    return result;
  } finally { lock.releaseLock(); }
}

/** Histórico de ciclos Aave (chamada dedicada para a tela). */
function getAaveHistory() {
  exigirDonoWeb_();
  try { backfillAaveHistoryBrl_(lerHistoricoAave_()); } catch (eBf) { console.warn('Backfill Aave BRL: ' + eBf.message); }
  return { success: true, history: lerHistoricoAave_() };
}

/**
 * Caixa atual (chamada dedicada para o modal Ajustar caixa): recalcula
 * do ledger gravado, para o modal reaberto após uma mutação nunca
 * mostrar o saldo do snapshot anterior.
 */
function getCashAtual() {
  exigirDonoWeb_();
  var ss = getSpreadsheet_();
  var market = getMarketSnapshot_();
  var contributions = readContributions_(ss);
  return { success: true, cash: cashCompleto_(ss, contributions, market), generatedAt: new Date().toISOString() };
}

// -----------------------------------------------------------------------------
// DASHBOARD DATA
// -----------------------------------------------------------------------------

/** Confere/cria os gatilhos no máximo a cada 6h, em vez de a cada abertura. */
function garantirTriggersDashboard_() {
  var props = props_();
  var ultimo = Number(props.getProperty('TRIGGERS_CHECKED_AT') || 0);
  if (Date.now() - ultimo <= 21600000) return false;
  garantirTriggerHalving_();
  garantirTriggerAaveDebt_();
  garantirTriggerMonitor_();
  // Backup também: sem isto, gatilho de backup removido só voltava ao
  // abrir a aba Automações, e o backup diário parava em silêncio.
  try { garantirTriggerBackup_(); } catch (eBackupDash) { console.warn('Trigger de backup: ' + eBackupDash.message); }
  // 590: a coleta horaria da divida Aave se autorrepara na
  // abertura (como backup/monitor) — sem isso, gatilho perdido
  // deixava a estimativa velha para sempre.
  try { garantirTriggerAaveDebt_(); } catch (eAaveDash590) { console.warn('Trigger Aave: ' + eAaveDash590.message); }
  try { garantirTriggerBenchmarks_(); } catch (eBenchDash) { console.warn('Trigger do comparativo: ' + eBenchDash.message); }
  try { props.setProperty('TRIGGERS_CHECKED_AT', String(Date.now())); } catch (e) {}
  return true;
}

/** Caixa completo no mesmo formato do getDashboardData. */
function cashCompleto_(ss, contributions, market) {
  var cash = calculateCash_(contributions, market);
  cash.specialUsd = getSpecialCashUsd_(cash.balanceUsd);
  cash.normalUsd = caixaCentavos_(cash.balanceUsd, cash.specialUsd).normalUsd;
  cashBrlFields_(cash, market);
  cash.audit = cashAudit_(cash);
  var cashInv = calculateCashByInvestor_(contributions, market, cash);
  cash.byInvestor = cashInv.byInvestor;
  cash.principalInvestor = cashInv.principalInvestor;
  return cash;
}

/**
 * Ledger atual (movimentações + caixa) para a resposta de um salvamento:
 * a tela aplica na hora e não fica stale esperando a recarga completa.
 */
function comLedgerAtual_(ss, res) {
  res = res || {};
  try {
    var market = getMarketSnapshot_();
    var contributions = readContributions_(ss);
    res.contributions = contributions;
    res.cash = cashCompleto_(ss, contributions, market);
  } catch (eLedger) { console.warn('Ledger na resposta: ' + eLedger.message); }
  res.generatedAt = new Date().toISOString();
  res.dataVersion = bumpDadosVersao_();
  res.pendenteConfirmacao = true;
  return res;
}

function getDashboardData(forceLive) {
  exigirDonoWeb_();
  // Perf (183): abertura pinta o payload precomputado (se a versao dos
  // dados e a mesma e ele tem no maximo 20 min) e o cliente busca o
  // vivo em seguida. forceLive pula o cache e recomputa.
  if (forceLive !== true) {
    var pre = dashPayloadCacheGet_();
    if (pre) {
      // O cache guarda so derivados do ledger (posicao, historicos,
      // planos). Spot/cambio sao buscados AO VIVO ja nesta pintura e o
      // caixa em R$ e recalculado com eles; o restante confirma na
      // leitura viva logo atras (selo "Atualizando...").
      try {
        var _tm0 = Date.now();
        var mktVivo = getMarketSnapshot_(true);
        pre.market = mktVivo;
        pre.cash = cashCompleto_(getSpreadsheet_(), pre.contributions, mktVivo);
        try { pre.aaveMarket = getAaveMarket_(mktVivo.btcUsd); } catch (eAaveVivo) {}
        // Planos e Aave tambem dependem do mercado: recalculados com o
        // spot ao vivo (a quantidade BTC vem do ledger versionado; o
        // valor em R$/US$ nunca fica fixo do cache).
        try { pre.accumulationPlan = buildAccumulationPlan_(mktVivo, pre.cash, pre.halving, pre.contributions); } catch (ePlanVivo) {}
        try { pre.sellPlan = buildSellPlan_(mktVivo, pre.halving, pre.contributions); } catch (eSellVivo) {}
        try { pre.aaveLoan = getAaveLoan_(); } catch (eLoanVivo) {}
        pre._mercadoAoVivo = !!mktVivo.aoVivo;
        pre._mercadoStale = !!mktVivo.stale;
        pre._perf.mercadoMs = Date.now() - _tm0;
      } catch (eMktVivo) { /* sem rede: vale o mercado do cache, com selo */ }
      pre.version = APP.VERSION; // 228 (D5): rodape nunca mostra versao anterior
      return pre;
    }
  }
  // Perf (180): cache de propriedades só nesta carga de leitura.
  _propsCacheAtivo = true;
  try {
    var payload = getDashboardData_();
    payload.dataVersion = dadosVersao_();
    dashPayloadCachePut_(payload);
    return payload;
  } finally {
    _propsCacheAtivo = false;
    _propsCache = null;
  }
}

function getDashboardData_() {
  var _p0 = Date.now();
  var _perf = {};
  var _pm = _p0;
  function _mark(nome) { var agora = Date.now(); _perf[nome] = agora - _pm; _pm = agora; }
  exigirDonoWeb_();
  _mark('acesso');
  // Perf (180): aquecer o halving aqui custava uma chamada de rede
  // síncrona (blockchain.info/mempool) em cargas com cache expirado.
  // O gatilho de 15 min mantém a projeção fresca e a fase 2 do cliente
  // (refreshHalvingPlan) busca ao vivo quando não há projeção
  // autoritativa. Só aquece em linha se a última projeção ao vivo
  // tiver mais de 6h (gatilho parado) — aí uma carga repara o estado.
  try {
    var ultimoLiveWarm = halvingUltimoLive_();
    var idadeLiveWarm = ultimoLiveWarm && ultimoLiveWarm.updatedAt ? (Date.now() - new Date(ultimoLiveWarm.updatedAt).getTime()) : Infinity;
    if (!(idadeLiveWarm <= 6 * 3600000)) aquecerHalving(false);
  } catch (eAutoHalving) {}
  _mark('halvingWarm');
  garantirTriggersDashboard_();
  _mark('triggers');
  var ss = getSpreadsheet_();
  // 566: reparo unico dos pares de supply encolhidos pelo 211 (a
  // parcial ressuscitava o BTC vendido na carteira). Roda uma vez,
  // antes da leitura, e reconstrói os históricos da data do par.
  try { var pp566 = props_(); if (pp566.getProperty('REPARO_566') !== '1') { var lk566 = LockService.getScriptLock(); if (lk566.tryLock(2000)) { try { var rep566 = repararParesSupply566_(ss); if (rep566.reparados) rebuildHistoriesFrom_(ss, rep566.desde || '2020-01-01'); pp566.setProperty('REPARO_566', '1'); } finally { lk566.releaseLock(); } } } } catch (eRep566) { console.warn('Reparo 566: ' + eRep566.message); }
  var market = getMarketSnapshot_(true);
  _mark('mercado');
  var aaveMarket = getAaveMarket_(market.btcUsd);
  _mark('aaveMercado');
  var contributions = readContributions_(ss);
  _mark('aportes');
  // Aba IRPF é espelho: reconstrói aqui (uma vez) quando algum ajuste
  // fiscal marcou dirty, em vez de travar cada salvamento fiscal.
  try {
    if (props_().getProperty('IRPF_SHEET_DIRTY')) {
      var lkIrpfDash = LockService.getScriptLock();
      if (lkIrpfDash.tryLock(2000)) { try { rebuildIrpfSheet_(ss); } finally { lkIrpfDash.releaseLock(); } }
    }
  } catch (eIrpfDash) { console.warn('Rebuild IRPF preguiçoso: ' + eIrpfDash.message); }
  _mark('irpfRebuild');
  // Perf (183): rebuild do diario e notificacoes adiados pelo
  // salvamento sao processados aqui, uma vez, antes de ler o diario.
  try { processarPendenciasPerf_(ss); } catch (ePendPerf) { console.warn('Pendencias perf: ' + ePendPerf.message); }
  _mark('pendencias');
  var diarioLite_ = lerDiarioLite_(ss);
  var daily = diarioLite_.daily;
  _perf.diarioCacheHit = diarioLite_.cacheHit ? 1 : 0;
  // Aporte retroativo sem dias no Diário (ex.: 2023/2024 com Diário começando
  // depois): insere os dias faltantes com preços/câmbio históricos, no
  // máximo 1x por hora, e relê. Sem isso a rentabilidade mensal retroativa
  // ficava "—" para sempre.
  try {
    var primeiroAporteDash = contributions.map(function (c) { return String(c.date).slice(0, 10); }).filter(Boolean).sort()[0] || '';
    var primeiroDiaDash = daily.length ? String(daily[0].date).slice(0, 10) : '';
    var ultimoDiaDash = daily.length ? String(daily[daily.length - 1].date).slice(0, 10) : '';
    var mesesDiario = {};
    daily.forEach(function (d) { mesesDiario[String(d.date).slice(0, 7)] = true; });
    var paDash = primeiroAporteDash ? primeiroAporteDash.split('-') : [];
    var ultimoDiaMesAnteriorDash = paDash.length === 3 ? toIsoDate_(new Date(Number(paDash[0]), Number(paDash[1]) - 1, 0)) : '';
    var faltaRetro = primeiroAporteDash && (!primeiroDiaDash || primeiroDiaDash > ultimoDiaMesAnteriorDash);
    if (!faltaRetro && primeiroAporteDash && ultimoDiaDash) {
      var cursorMes = primeiroAporteDash.slice(0, 7), fimMes = ultimoDiaDash.slice(0, 7), guardaMes = 0;
      while (cursorMes <= fimMes && guardaMes++ < 600) {
        if (!mesesDiario[cursorMes]) { faltaRetro = true; break; }
        var pm = cursorMes.split('-');
        var proxMes = new Date(Number(pm[0]), Number(pm[1]), 1);
        cursorMes = toIsoDate_(proxMes).slice(0, 7);
      }
    }
    if (faltaRetro) {
      var ppDash = props_();
      var ultBackfillDash = Number(ppDash.getProperty('DAILY_BACKFILL_AT') || 0);
      if (Date.now() - ultBackfillDash > 3600000) {
        var lkDash = LockService.getScriptLock();
        if (lkDash.tryLock(2000)) {
          try { inserirDiasHistoricosFaltantes_(ss, null); daily = readDailyHistory_(ss); } finally { lkDash.releaseLock(); }
        }
        ppDash.setProperty('DAILY_BACKFILL_AT', String(Date.now()));
      }
    }
  } catch (eBackfillDash) { console.warn('Backfill diário retroativo: ' + eBackfillDash.message); }
  _mark('diario');
  // A mesma estimativa usada no plano do DCA é a que vai para a tela.
  // Sem rede aqui: usa o cache/fallback; a janela não pisca e a carga não espera.
  var halving = getCachedHalvingData_();
  _mark('halvingCache');
  var cash = cashCompleto_(ss, contributions, market);

  // O plano NUNCA pode derrubar o dashboard: qualquer falha vira plano inativo.
  var plan;
  try {
    plan = buildAccumulationPlan_(market, cash, halving, contributions);
  } catch (planError) {
    console.warn('Plano de acúmulo indisponível: ' + planError.message);
    plan = { active: false, reason: 'error' };
  }
  var sellPlan;
  try { sellPlan = buildSellPlan_(market, halving, contributions); } catch (eSell) { console.warn('Plano de venda indisponível: ' + eSell.message); sellPlan = { active:false, reason:'error' }; }
  _mark('caixaPlanos');
  var aaveLoanDash = getAaveLoan_();
  var aaveHistoryDash = (function(){ var h=lerHistoricoAave_(); try { var pp=props_(); var ult=Number(pp.getProperty('AAVE_BACKFILL_AT')||0); var semRetrato=h.some(function(x){return !(x.retrato>=1)}); if((semRetrato&&Date.now()-ult>60000)||Date.now()-ult>3600000){try{var lk33=LockService.getScriptLock(); if(lk33.tryLock(2000)){try{migrarRetratoAave_(ss); corrigirHistoricosParciaisAave_(ss);}finally{lk33.releaseLock();}}}catch(eMig33){console.warn('Migração parcial antiga: '+eMig33.message);} h=lerHistoricoAave_(); backfillAaveHistoryBrl_(h); pp.setProperty('AAVE_BACKFILL_AT',String(Date.now()));} } catch (eBf) {} return h; })();
  _mark('aave');
  var integrationDash = getIntegrationStatus();
  _mark('integracao');
  _perf.total = Date.now() - _p0;

  return {
    version: APP.VERSION,
    generatedAt: new Date().toISOString(),
    market: market,
    aaveMarket: aaveMarket,
    halving: halving,
    onchain: getCachedOnChainSnapshot_(),
    contributions: contributions,
    sellPlan: sellPlan,
    dailyHistory: diarioLite_.lite,
    cash: cash,
    irpfPm: cleanNumber_(props_().getProperty('IRPF_PM')),
    irpfPmMap: lerIrpfPmMap_(),
    irpfOverrides: lerIrpfOverrides_(),
    irpfHidden: lerIrpfHidden_(),
    irpfHiddenMap: lerIrpfHiddenMap_(),
    irpfExtra: lerIrpfExtra_(),
    irpfMissingDates: irpfMissingDates_(),
    accumulationPlan: plan,
    aaveLoan: aaveLoanDash,
    aaveHistory: aaveHistoryDash,
    aavePending: !!(props_().getProperty('AAVE_SETTLEMENT_PENDING') || props_().getProperty('AAVE_PARTIAL_PENDING')),
    integrationStatus: integrationDash,
    _perf: _perf
  };
}

/** Nome canônico do investidor: apara espaços e casa sem diferenciar
 *  maiúsculas/acentos com um nome já existente ("teste" = "Teste"). */
function investorKey_(name) {
  var t = String(name || '').trim().replace(/\s+/g, ' ');
  try { t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (eN) {}
  return t.toLowerCase();
}
function canonicalInvestor_(name, known) {
  var t = String(name || '').trim().replace(/\s+/g, ' ').slice(0, 50);
  if (!t) return t;
  var k = investorKey_(t);
  var hit = (known || []).filter(function (x) { return investorKey_(x) === k; })[0];
  return hit ? String(hit).trim().replace(/\s+/g, ' ').slice(0, 50) : t;
}

function readContributions_(ss) {
  var sheet = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
  if (!sheet || sheet.getLastRow() < 2) return [];
  var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, FX_PROVISIONAL_COLUMN).getValues();
  var marcadas = lerIrpfFlag_();
  var rows = [];
  values.forEach(function (row, index) {
    if (!row[0]) return;
    var originRaw = String(row[7] || '').trim();
    var origin = normalizeOrigin_(originRaw);
    var lowOrigin = originRaw.toLowerCase();
    var supplyOut = lowOrigin.indexOf('saida para supply') === 0 || lowOrigin.indexOf('saída para supply') === 0;
    var supplyIn = lowOrigin.indexOf('colateral aave') === 0 || lowOrigin.indexOf('emprestimo aave') === 0 || lowOrigin.indexOf('empréstimo aave') === 0 || lowOrigin.indexOf('entrada para supply') === 0;
    rows.push({
      row: index + 2,
      date: toIsoDate_(row[0]),
      token: String(row[1] || 'BTC').toUpperCase(),
      amountUsd: cleanNumber_(row[2]),
      priceUsd: cleanNumber_(row[3]),
      priceBrl: cleanNumber_(row[4]),
      quantity: cleanNumber_(row[5]),
      investor: origin === CONTRIBUTION_ORIGIN.ADJUSTMENT ? '' : String(row[6] || 'Principal').trim().replace(/\s+/g, ' '),
      origin: origin,
      originRaw: originRaw,
      usdBrl: cleanNumber_(row[8]),
      createdAt: row[9] ? (row[9] instanceof Date ? row[9].toISOString() : String(row[9])) : '',
      note: String(row[10] || '').trim() || (origin === CONTRIBUTION_ORIGIN.ADJUSTMENT ? String(row[6] || '').trim() : ''),
      currency: String(row[11] || 'USD').toUpperCase(),
      fxProvisional: cleanNumber_(row[12]) === 1,
      // 238: proveniência do câmbio persistida na coluna 13:
      // 1=provisório(today), 2=PTAX confirmada, 3=manual,
      // vazio/outro = legado registrado (fonte não-PTAX conhecida).
      fxSource: cleanNumber_(row[12]) === 1 ? 'today' : (cleanNumber_(row[12]) === 2 ? 'ptax' : (cleanNumber_(row[12]) === 3 ? 'manual' : '')),
      isSupplyOut: supplyOut,
      isSupplyIn: supplyIn,
      isAdjustment: origin === CONTRIBUTION_ORIGIN.ADJUSTMENT || supplyIn,
      isCoinAdjustment: origin === CONTRIBUTION_ORIGIN.COIN_ADJUSTMENT || supplyOut,
      irpf: marcadas.indexOf(index + 2) >= 0
    });
  });
  rows.sort(function (a, b) { return a.date.localeCompare(b.date) || a.row - b.row; });
  // Ajuste de moedas LEGADO (196): o adjustCoin antigo gravava a
  // OBSERVAÇÃO (padrão "Ajuste de moedas") na coluna Investidor. Sem
  // esta canonização, a linha vira um "investidor" separado com saldo
  // zero: qualquer delta negativo (taxa) deixa esse balde negativo e
  // bloqueia TODA gravação que valida o ledger ("deixaria Ajuste de
  // moedas com saldo negativo"), além de fragmentar a posição. A
  // observação é preservada na nota e o ajuste passa a pertencer ao
  // investidor real (único conhecido; senão Principal).
  var invConhecidos196 = {};
  rows.forEach(function (r) {
    if (r.origin === CONTRIBUTION_ORIGIN.COIN_ADJUSTMENT || r.origin === CONTRIBUTION_ORIGIN.ADJUSTMENT) return;
    if (!r.investor) return;
    var k = investorKey_(r.investor);
    if (!invConhecidos196[k]) invConhecidos196[k] = r.investor;
  });
  var chavesConhecidas196 = Object.keys(invConhecidos196);
  rows.forEach(function (r) {
    if (r.origin !== CONTRIBUTION_ORIGIN.COIN_ADJUSTMENT) return;
    var invTexto = String(r.investor || '').trim();
    var legado = normalizeOrigin_(invTexto) === CONTRIBUTION_ORIGIN.COIN_ADJUSTMENT ||
      !invConhecidos196[investorKey_(invTexto)];
    if (!legado) return;
    if (!r.note && invTexto) r.note = invTexto;
    r.coinAdjLegacyInvestor = invTexto;
    r.investor = chavesConhecidas196.length === 1 ? invConhecidos196[chavesConhecidas196[0]]
      : (invConhecidos196['principal'] || (chavesConhecidas196.length ? invConhecidos196[chavesConhecidas196[0]] : 'Principal'));
  });
  // Canoniza investidores: grafias que só diferem por maiúsculas/acentos
  // viram o mesmo investidor (a primeira grafia gravada vence), senão o
  // saldo e o limite fiscal mensal fragmentavam por grafia.
  var canonMap = {};
  rows.forEach(function (r) {
    if (!r.investor) return;
    var k = investorKey_(r.investor);
    if (!canonMap[k]) canonMap[k] = r.investor;
    r.investor = canonMap[k];
  });
  return rows;
}

// Perf (180): CacheService em chunks (limite de 100KB por item). O
// historico diario enxuto (lite) cabe em 1-2 chunks; o formato antigo
// (objetos com 7 campos) nao caberia e ainda custava ~3x mais bytes no
// payload do boot.
function cachePutChunked_(keyBase, texto, ttlSegundos) {
  try {
    var cache = CacheService.getScriptCache();
    var TAM = 60000;
    var n = Math.max(1, Math.ceil(texto.length / TAM));
    var obj = {};
    obj[keyBase + '_n'] = String(n);
    for (var i = 0; i < n; i++) obj[keyBase + '_' + i] = texto.slice(i * TAM, (i + 1) * TAM);
    cache.putAll(obj, ttlSegundos);
  } catch (e) {}
}
function cacheGetChunked_(keyBase) {
  try {
    var cache = CacheService.getScriptCache();
    var meta = cache.get(keyBase + '_n');
    if (!meta) return null;
    var n = parseInt(meta, 10);
    if (!(n >= 1 && n <= 20)) return null;
    var chaves = [];
    for (var i = 0; i < n; i++) chaves.push(keyBase + '_' + i);
    var partes = cache.getAll(chaves);
    var texto = '';
    for (var j = 0; j < n; j++) {
      var p = partes[keyBase + '_' + j];
      if (p === undefined || p === null) return null;
      texto += p;
    }
    return texto;
  } catch (e) { return null; }
}
// Invalida o cache do diario: chamada por TODA escrita na aba Historico
// Diario (snapshot diario, backfills, rebuilds, restore). A chave do
// cache tambem inclui a ultima linha da aba, entao appends invalidam
// mesmo se algum caminho esquecer o bump; o TTL de 6h e o teto final.
function bumpDiarioVersao_() {
  try { props_().setProperty('DAILY_VERSION', String(Date.now())); } catch (e) {}
}
// Perf (183): versao dos dados do ledger. Toda escrita que muda o que a
// tela mostra incrementa; o cache de payload do dashboard e chaveado
// por ela, entao payload precomputado nunca sobrevive a um salvamento.
function bumpDadosVersao_() {
  var v = String(Date.now());
  try { props_().setProperty('DATA_VERSION', v); } catch (e) {}
  return v;
}
function dadosVersao_() {
  try { return props_().getProperty('DATA_VERSION') || '0'; } catch (e) { return '0'; }
}
// 224 (D2): guarda de versão do dataset. A tela captura a versão dos
// dados ao abrir o formulário; se outra gravação ou uma restauração de
// backup trocar o dataset nesse meio-tempo, salvar com a versão velha
// aplicaria o alvo/valores da tela antiga sobre dados novos (a bateria
// viu a edição do ajuste "trocar o dataset"). Bloqueia sem gravar.
function conferirVersaoDataset224_(baseDataVersion) {
  var base = String(baseDataVersion || '');
  if (!base) return; // cliente antigo sem a guarda: comportamento anterior
  if (base !== dadosVersao_()) {
    throw new Error('Os dados mudaram desde que esta tela foi aberta (outra gravação ou uma restauração de backup). Nada foi gravado: recarregue a página e tente novamente.');
  }
}
// Perf (183): o salvamento nao reconstrói o diario na hora (era parte
// dos 10-18s reais): marca o trecho sujo e a proxima leitura completa
// (confirmacao em segundo plano / abertura) reconstrói uma vez. Os
// saldos da tela nao dependem da aba: o cliente recalcula das
// movimentacoes + precos do diario, que nao mudam com o salvamento.
function marcarDiarioDirty_(fromIso) {
  try {
    var p = props_();
    var atual = p.getProperty('DAILY_DIRTY_FROM') || '';
    var novo = String(fromIso || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(novo)) novo = '2000-01-01';
    if (!atual || novo < atual) p.setProperty('DAILY_DIRTY_FROM', novo);
  } catch (e) {}
  bumpDadosVersao_();
}
// Perf (183): processa o que o salvamento adiou (rebuild do diario,
// notificacoes enfileiradas) na leitura completa seguinte.
var _aquecimentoSemNotif = false;
function processarPendenciasPerf_(ss) {
  var p = props_();
  var dirtyFrom = p.getProperty('DAILY_DIRTY_FROM') || '';
  var filaRaw = p.getProperty('NOTIF_QUEUE') || '';
  if (!dirtyFrom && !filaRaw) return;
  var lk = LockService.getScriptLock();
  if (!lk.tryLock(3000)) return;
  try {
    if (dirtyFrom) {
      rebuildHistoriesFrom_(ss, dirtyFrom);
      try { p.deleteProperty('DAILY_DIRTY_FROM'); } catch (eD) {}
      bumpDiarioVersao_();
    }
    if (filaRaw && !_aquecimentoSemNotif) {
      var fila = [];
      try { fila = JSON.parse(filaRaw) || []; } catch (eF) { fila = []; }
      if (fila.length) {
        var contribsN = readContributions_(ss);
        fila.forEach(function (item) {
          var criada = contribsN.filter(function (c) { return Number(c.row) === Number(item.row); })[0];
          if (criada && criada.amountUsd) { try { notificarAporte_(contribsN, criada); } catch (eN) { console.warn('Notificacao adiada: ' + eN.message); } }
        });
      }
      try { p.deleteProperty('NOTIF_QUEUE'); } catch (eQ) {}
    }
    // 234: pendência derivada (rebuild do diário/notificações) NÃO é
    // escrita do usuário — bumpDadosVersao_ aqui invalidava o modal
    // aberto entre o ack rápido e a leitura de confirmação, e a
    // segunda edição na mesma sessão caía na guarda 224. A versão
    // do diário (bumpDiarioVersao_) já invalida o cache derivado.
  } finally { lk.releaseLock(); }
}
// Perf (183): payload precomputado do dashboard (cache resumo servidor).
// Chave = versao dos dados: qualquer salvamento invalida. A abertura
// pinta o precomputado com selo "Atualizando..." e busca o vivo em
// seguida — nunca e o estado final.
// A chave do payload precomputado e uma impressao digital de TUDO que
// muda a tela: versao dos dados, PM fiscal, ajustes/ocultos/extras
// fiscais, metas, caixa especial, emprestimo Aave e versao do diario.
// Qualquer escrita nessas fontes muda a chave e o cache antigo e
// descartado — o precomputado so serve para o estado exato atual.
function dashCacheKey_() {
  var p = {};
  try { p = props_().getProperties() || {}; } catch (e) {}
  var chaves = ['DATA_VERSION', 'DAILY_VERSION', 'IRPF_PM', 'IRPF_PM_MAP', 'IRPF_OVERRIDES', 'IRPF_HIDDEN', 'IRPF_HIDDEN_MAP', 'IRPF_EXTRA', 'IRPF_FLAG', 'GOAL_BTC', 'GOALS_BTC', 'CASH_SPECIAL', 'AAVE_LOAN', 'AAVE_SETTLEMENT_PENDING', 'AAVE_PARTIAL_PENDING', 'SELL_TARGET_BTC', 'SELL_TARGET_ISO', 'DCA_WEEKLY_FIXED'];
  // 228 (D5): a versao do codigo entra na chave — payload precomputado
  // gerado pelo codigo antigo nunca pinta o rodape com a versao anterior.
  var texto = chaves.map(function (k) { return k + '=' + (p[k] || ''); }).join('|') + '|HOJE=' + toIsoDate_(new Date()) + '|APP=' + APP.VERSION;
  var h = 5381;
  for (var i = 0; i < texto.length; i++) h = ((h << 5) + h + texto.charCodeAt(i)) >>> 0;
  return 'DASH_PAYLOAD_V2_' + h.toString(16) + '_' + texto.length + '_' + escopoCache597_(); // 597: payload é dado do usuário
}
function dashPayloadCacheGet_() {
  try {
    var texto = cacheGetChunked_(dashCacheKey_());
    if (!texto) return null;
    var obj = JSON.parse(texto);
    if (!obj || !obj.payload || !obj.generatedAt) return null;
    var idade = Date.now() - new Date(obj.generatedAt).getTime();
    if (!(idade >= 0 && idade <= 70 * 60000)) return null;
    obj.payload._precomputado = true;
    obj.payload._perf = { cacheHit: 1, idadeMs: idade };
    return obj.payload;
  } catch (e) { return null; }
}
function dashPayloadCachePut_(payload) {
  try {
    var copia = {};
    Object.keys(payload).forEach(function (k) { if (k !== '_perf' && k !== '_precomputado') copia[k] = payload[k]; });
    cachePutChunked_(dashCacheKey_(), JSON.stringify({ generatedAt: payload.generatedAt, payload: copia }), 21600);
  } catch (e) {}
}
// Perf (183): gatilho de aquecimento leve (1h — 24 execucoes/dia de
// poucos segundos, folga larga nas quotas; o mercado e buscado ao vivo
// na abertura e o restante so muda com escrita, entao 10 min nao
// traria ganho). Mantem mercado, diario e
// payload precomputado frescos e o script "acordado", para a primeira
// abertura apos idle nao pagar cold start + rede + recomputacao.
function aquecimentoDesligado_() {
  try { return props_().getProperty('DASH_WARM_OFF') === '1'; } catch (e) { return false; }
}
function aquecerDashboard(manual) {
  var manual = manual === true;
  // 184: execucao manual ("Executar agora") aquece uma vez mesmo com o
  // gatilho desligado, sem religar o agendamento; a agendada respeita o
  // desligamento.
  if (!manual && aquecimentoDesligado_()) return { ok: false, desligado: true };
  try { garantirTriggerAquecerDashboard_(); } catch (eTrig) {}
  var lk = LockService.getScriptLock();
  // 184: manual espera a vez (ate 30s) em vez de desistir em 5s com
  // "ocupado" silencioso; agendado mantem a tentativa curta.
  if (manual) { try { lk.waitLock(30000); } catch (eLock) { return { ok: false, motivo: 'ocupado' }; } }
  else if (!lk.tryLock(5000)) {
    // 648: lock ocupado na execução agendada agenda nova tentativa
    // em vez de perder o aquecimento da hora em silêncio.
    var retry648ocup = retryAposExecucao648_('aquecimento', 'erro');
    try { registrarExecucao_('job', 'aquecimento', 'erro', (retry648ocup && retry648ocup.prefixo ? retry648ocup.prefixo : '') + 'Servidor ocupado; aquecimento adiado.', '', 0); } catch (eRegOcup) {}
    return { ok: false, motivo: 'ocupado' };
  }
  var t0 = Date.now();
  try {
    // Aquecimento nunca envia notificacao nem altera dados do usuario:
    // so precomputa caches (mercado, diario, payload) e processa o
    // rebuild derivado pendente. Notificacoes enfileiradas esperam a
    // proxima abertura real.
    _aquecimentoSemNotif = true;
    try { getDashboardData(true); } finally { _aquecimentoSemNotif = false; }
    // Comparativo: aquece o cache da simulacao junto (sem gatilho novo),
    // para entrar na Performance ja cair no caminho quente.
    try { benchAquecer_(); } catch (eBenchWarm) {}
    var dur = Date.now() - t0;
    // 591: registra a execucao tambem na planilha (Execucoes), para o
    // status refletir a ultima execucao real mesmo se a escrita de
    // propriedade atrasar; o write-back do loader (591) persiste o
    // DASH_WARM_STATUS nas propriedades do projeto do usuario.
    var retry648warmOk = retryAposExecucao648_('aquecimento', 'ok');
    try { registrarExecucao_('job', 'aquecimento', 'ok', (retry648warmOk && retry648warmOk.prefixo ? retry648warmOk.prefixo : '') + 'Caches precomputados para a primeira abertura.', '', dur); } catch (eReg) {}
    try { props_().setProperty('DASH_WARM_AT', String(Date.now())); } catch (e) {}
    try { props_().setProperty('DASH_WARM_STATUS', JSON.stringify({ when: new Date().toISOString(), status: 'ok', detalhe: 'Caches precomputados para a primeira abertura.', duracaoMs: dur })); } catch (eS) {}
    try { CacheService.getScriptCache().remove(chaveCache597_(APP.CACHE.AUTO_STATUS)); } catch (eC) {}
    return { ok: true, status: 'ok', detalhe: 'Caches precomputados para a primeira abertura.', ms: dur };
  } catch (e) {
    var durErro = Date.now() - t0;
    var retry648warm = manual ? null : retryAposExecucao648_('aquecimento', 'erro');
    try { registrarExecucao_('job', 'aquecimento', 'erro', (retry648warm && retry648warm.prefixo ? retry648warm.prefixo : '') + e.message, '', durErro); } catch (eReg2) {}
    try { props_().setProperty('DASH_WARM_STATUS', JSON.stringify({ when: new Date().toISOString(), status: 'erro', detalhe: e.message, duracaoMs: durErro })); } catch (eS2) {}
    try { CacheService.getScriptCache().remove(chaveCache597_(APP.CACHE.AUTO_STATUS)); } catch (eC2) {}
    return { ok: false, status: 'erro', detalhe: e.message, ms: durErro };
  } finally { lk.releaseLock(); }
}
// 184: primeira instalacao/abertura de Automacoes aquece na hora, para
// o status nao nascer "nunca executou" com o gatilho ja ativo. So roda
// quando ainda nao existe nenhuma execucao registrada; a marca de
// tentativa evita repetir o aquecimento pesado a cada leitura de
// status se o servidor estiver ocupado.
function garantirAquecimentoInicial_() {
  try {
    if (aquecimentoDesligado_()) return false;
    var p = props_();
    if (p.getProperty('DASH_WARM_STATUS') || Number(p.getProperty('DASH_WARM_AT') || 0) > 0) return false;
    var tentativa = Number(p.getProperty('DASH_WARM_BOOTSTRAP_AT') || 0);
    if (tentativa && Date.now() - tentativa < 10 * 60000) return false;
    p.setProperty('DASH_WARM_BOOTSTRAP_AT', String(Date.now()));
    var r = aquecerDashboard(true);
    return !!(r && r.ok);
  } catch (e) {
    console.warn('Aquecimento inicial: ' + e.message);
    return false;
  }
}
// Liga/desliga o aquecimento (aba Automacoes). Desligar apaga o gatilho
// horario (e um eventual gatilho antigo das 04:30); ligar recria somente
// o gatilho de 1h. Nenhum outro job e afetado.
function setAquecimentoAtivo(ativo) {
  exigirDonoWeb_();
  var ligar = ativo === true || String(ativo) === 'true';
  var p = props_();
  var aquecimento = null;
  if (ligar) {
    try { p.deleteProperty('DASH_WARM_OFF'); } catch (e) {}
    try { salvarConfigGatilho627_('aquecimento', { enabled: true }); } catch (eCfg) { garantirTriggerAquecerDashboard_(); }
    // 184: ligar ja aquece uma vez, para o status sair de "nunca
    // executou" na hora em vez de esperar o proximo disparo horario.
    try { aquecimento = aquecerDashboard(true); } catch (eWarm) { aquecimento = { ok: false, detalhe: eWarm.message }; }
  } else {
    try { p.setProperty('DASH_WARM_OFF', '1'); } catch (e) {}
    try { salvarConfigGatilho627_('aquecimento', { enabled: false }); } catch (eCfg2) {
      try {
        ScriptApp.getProjectTriggers().forEach(function (t) {
          var fn = t.getHandlerFunction();
          if (fn === 'aquecerDashboard' || fn === 'aquecerDashboardMadrugada') ScriptApp.deleteTrigger(t);
        });
      } catch (eT) {}
    }
  }
  try { CacheService.getScriptCache().remove(chaveCache597_(APP.CACHE.AUTO_STATUS)); } catch (eC) {}
  return { success: true, ativo: ligar, aquecimento: aquecimento, status: getAutomationStatus(true) };
}
function garantirTriggerAquecerDashboard_() { return garantirGatilhoJob627_('aquecimento'); }
function fxEfetivoDiario_(row) {
  var fx = cleanNumber_(row.fx);
  if (fx > 0) return fx;
  var usd = cleanNumber_(row.balanceUsd), brl = cleanNumber_(row.balanceBrl);
  return usd > 0 ? brl / usd : 0;
}
// Le o diario no formato enxuto enviado ao cliente no boot:
// [data, precoBtc, fxEfetivo, saldoBrl, saldoUsd] por dia. E tudo que
// o cliente usa (posicao/graficos recalculam saldos das movimentacoes;
// PM 200s usa preco; cambios usam fxEfetivo/razao). O mensal do
// servidor expande os mesmos campos (fxEfetivo == fx||razao, identico
// ao uso anterior). Cache com chave = versao dos dados + ultima linha.
function lerDiarioLite_(ss) {
  var sheet = ss.getSheetByName(APP.SHEETS.DAILY);
  if (!sheet || sheet.getLastRow() < 2) return { lite: [], daily: [], cacheHit: false };
  var lastRow = sheet.getLastRow();
  var versao = '0';
  try { versao = props_().getProperty('DAILY_VERSION') || '0'; } catch (e) {}
  var keyBase = 'DAILY_LITE_V1_' + versao + '_' + lastRow + '_' + escopoCache597_(); // 597: diário é dado do usuário
  var texto = cacheGetChunked_(keyBase);
  if (texto) {
    try {
      var liteHit = JSON.parse(texto);
      if (Array.isArray(liteHit)) {
        return { lite: liteHit, daily: liteHit.map(expandirDiarioLite_), cacheHit: true };
      }
    } catch (e) {}
  }
  var daily = readDailyHistory_(ss);
  var lite = daily.map(function (row) {
    return [row.date, row.btcPrice, fxEfetivoDiario_(row), row.balanceBrl, row.balanceUsd];
  });
  cachePutChunked_(keyBase, JSON.stringify(lite), 21600);
  return { lite: lite, daily: daily, cacheHit: false };
}
function expandirDiarioLite_(a) {
  return {
    date: a[0],
    btcPrice: a[1],
    fx: a[2],
    balanceBrl: a[3],
    balanceUsd: a[4],
    quantityBtc: 0,
    averagePrice: 0
  };
}

function readDailyHistory_(ss) {
  var sheet = ss.getSheetByName(APP.SHEETS.DAILY);
  if (!sheet || sheet.getLastRow() < 2) return [];
  var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 7).getValues();
  var rows = [];
  values.forEach(function (row) {
    if (!row[0]) return;
    var usd = cleanNumber_(row[1]), brl = cleanNumber_(row[2]);
    rows.push({
      date: toIsoDate_(row[0]),
      balanceUsd: usd,
      balanceBrl: brl,
      quantityBtc: cleanNumber_(row[3]),
      averagePrice: cleanNumber_(row[4]),
      btcPrice: cleanNumber_(row[5]),
      fx: cleanNumber_(row[6]) > 0 ? cleanNumber_(row[6]) : (usd > 0 && brl > 0 ? brl / usd : 0)
    });
  });
  rows.sort(function (a, b) { return a.date.localeCompare(b.date); });
  return dedupeByDate_(rows);
}

function readMonthlyHistory_(ss, daily, contributions) {
  var calculated = buildMonthlyAnalytics_(daily, contributions);
  if (calculated.length) return calculated;

  var sheet = ss.getSheetByName(APP.SHEETS.MONTHLY);
  if (!sheet || sheet.getLastRow() < 2) return [];
  var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 6).getValues();
  return values.filter(function (row) { return row[0]; }).map(function (row) {
    return {
      month: toIsoDate_(row[0]).slice(0, 7),
      startUsd: cleanNumber_(row[1]),
      endUsd: cleanNumber_(row[2]),
      startBrl: cleanNumber_(row[3]),
      endBrl: cleanNumber_(row[4]),
      netFlowUsd: cleanNumber_(row[5]),
      modifiedDietz: null
    };
  });
}

function dedupeByDate_(rows) {
  var map = {};
  rows.forEach(function (row) { map[row.date] = row; });
  return Object.keys(map).sort().map(function (date) { return map[date]; });
}

// -----------------------------------------------------------------------------
// MERCADO E ON-CHAIN
// -----------------------------------------------------------------------------

// 188: leitura leve so de mercado para o refresh intra-pagina (spot
// a cada <=60s sem recarregar o dashboard inteiro). Forca a fonte ao
// vivo; fallback continua marcado stale com o carimbo original (187).
function getMarketLive() {
  exigirDonoWeb_();
  return getMarketSnapshot_(true);
}
function getMarketSnapshot_(forcarLive) {
  var cache = CacheService.getScriptCache();
  var cached = cache.get(APP.CACHE.MARKET);
  var stale = null;
  if (cached) {
    try {
      var parsedCache = JSON.parse(cached);
      var idadeMs = parsedCache && parsedCache.updatedAt ? (Date.now() - new Date(parsedCache.updatedAt).getTime()) : Infinity;
      // Fresco: devolve direto. Vencido: vira reserva resiliente (a
      // entrada vive 1h no cache; o frescor é governado por updatedAt).
      // 187: forcarLive (abertura/confirmacao) nunca aceita o cache
      // como "ao vivo" — busca na fonte agora.
      var cacheSao = parsedCache && cleanNumber_(parsedCache.btcUsd) > 1000 && cleanNumber_(parsedCache.btcUsd) < 10000000 && cleanNumber_(parsedCache.usdBrl) > 1 && cleanNumber_(parsedCache.usdBrl) < 20;
      if (cacheSao) parsedCache.btcBrl = cleanNumber_(parsedCache.btcUsd) * cleanNumber_(parsedCache.usdBrl);
      if (forcarLive !== true && cacheSao && idadeMs <= APP.CACHE.MARKET_SECONDS * 1000) {
        parsedCache.aoVivo = false;
        parsedCache.cacheSeg = Math.round(idadeMs / 1000);
        return parsedCache;
      }
      if (cacheSao) stale = parsedCache;
      else if (parsedCache) cache.remove(APP.CACHE.MARKET);
    } catch (eCache) {}
  }

  var saneBtc = function (v) { return v > 1000 && v < 10000000; };
  var saneFx = function (v) { return v > 1 && v < 20; };

  var btcUsd = 0;
  var usdBrl = 0;
  var source = [];
  var addSource = function (label) { if (source.indexOf(label) < 0) source.push(label); };

  // Fonte live primeiro: a aba Moedas é manual e pode estar velha. Ela vira
  // fallback (marcado) apenas quando a API não responde ou devolve valor fora
  // de uma faixa mínima de sanidade.
  // Perf (180): as duas consultas Coinbase em paralelo (fetchAll), com
  // timeout por requisição — antes eram sequenciais (~1,4s somados).
  var live = fetchJsonAll_([
    'https://api.coinbase.com/v2/prices/BTC-USD/spot',
    'https://api.coinbase.com/v2/exchange-rates?currency=USD'
  ]);
  if (live[0] && live[0].ok) {
    var liveBtc = cleanNumber_(live[0].data && live[0].data.data && live[0].data.data.amount);
    if (saneBtc(liveBtc)) { btcUsd = liveBtc; addSource('Coinbase'); }
  } else {
    console.warn('Coinbase BTC/USD indisponível: ' + (live[0] && live[0].error));
  }
  if (live[1] && live[1].ok) {
    var liveFx = cleanNumber_(live[1].data && live[1].data.data && live[1].data.data.rates && live[1].data.data.rates.BRL);
    if (saneFx(liveFx)) { usdBrl = liveFx; addSource('Coinbase'); }
  } else {
    console.warn('Coinbase USD/BRL indisponível: ' + (live[1] && live[1].error));
  }

  // Fallbacks só quando o live falta: último snapshot em cache (≤1h,
  // mais fresco que a aba manual), depois a aba Moedas (1 leitura).
  if (!btcUsd && stale && saneBtc(cleanNumber_(stale.btcUsd))) { btcUsd = cleanNumber_(stale.btcUsd); addSource('Cache (fallback)'); }
  if (!usdBrl && stale && saneFx(cleanNumber_(stale.usdBrl))) { usdBrl = cleanNumber_(stale.usdBrl); addSource('Cache (fallback)'); }
  if (!btcUsd || !usdBrl) {
    var sheetBtc = 0, sheetUsdBrl = 0;
    try {
      var currencySheet = getSpreadsheet_().getSheetByName(APP.SHEETS.CURRENCIES);
      if (currencySheet) {
        var valsMoedas = currencySheet.getRange('B1:B2').getValues();
        sheetBtc = cleanNumber_(valsMoedas[0] && valsMoedas[0][0]);
        sheetUsdBrl = cleanNumber_(valsMoedas[1] && valsMoedas[1][0]);
      }
    } catch (eSheet) {}
    if (!btcUsd && saneBtc(sheetBtc)) { btcUsd = sheetBtc; addSource('Planilha (fallback)'); }
    if (!usdBrl && saneFx(sheetUsdBrl)) { usdBrl = sheetUsdBrl; addSource('Planilha (fallback)'); }
  }

  // Fallback do câmbio: em vez de 5.5 fixo (defasado), usa o último câmbio válido conhecido.
  if (!usdBrl) usdBrl = getLastKnownFx_();
  if (!btcUsd) throw new Error('Não foi possível obter a cotação BTC/USD.');
  if (!(usdBrl > 0)) throw new Error('Não foi possível obter o câmbio USD/BRL.');
  rememberFx_(usdBrl);

  // 187: "ao vivo" so quando a fonte respondeu NESTA chamada. Se o
  // valor veio da reserva (cache velho/planilha), o carimbo original
  // e preservado — renovar updatedAt fazia spot velho parecer novo
  // para sempre (spot identico por 13+ min sob selo "ao vivo").
  var aoVivo = source.indexOf('Coinbase') >= 0 && !source.some(function (s) { return s.indexOf('fallback') >= 0; });
  var result = {
    btcUsd: btcUsd,
    btcBrl: btcUsd * usdBrl,
    usdBrl: usdBrl,
    source: source.join(' + ') || 'Fallback',
    fallback: source.some(function (s) { return s.indexOf('fallback') >= 0; }),
    aoVivo: aoVivo,
    stale: !aoVivo,
    // Fallback sem reserva: nao renova o carimbo como se fosse live; entra
    // ja perto de vencer para a API voltar a ser tentada em ~60s.
    updatedAt: aoVivo ? new Date().toISOString() : ((stale && stale.updatedAt) || new Date(Date.now() - Math.max(0, APP.CACHE.MARKET_SECONDS - 60) * 1000).toISOString())
  };
  // TTL de 1h só para a reserva resiliente; a renovação continua a
  // cada MARKET_SECONDS pela idade de updatedAt.
  cache.put(APP.CACHE.MARKET, JSON.stringify(result), 3600);
  return result;
}

/** Persiste o último câmbio USD/BRL válido para servir de fallback quando a API falhar. */
function rememberFx_(fx) {
  try {
    var atual = props_().getProperty(APP.PROPERTIES.LAST_FX);
    if (atual !== String(fx)) props_().setProperty(APP.PROPERTIES.LAST_FX, String(fx));
  } catch (e) {}
}

/** Recupera o último câmbio conhecido: Script Property (fonte viva), senão o Diário com idade ≤10 dias; fora disso 0. */
function getLastKnownFx_() {
  var stored = cleanNumber_(props_().getProperty(APP.PROPERTIES.LAST_FX));
  if (stored > 0) return stored;
  try {
    // 204: lê data + FX gravado (col. G) via readDailyHistory_ e exige
    // idade ≤10 dias — a razão saldoR$/saldoUS$ de qualquer idade
    // (meses) não é câmbio de hoje.
    var hojeFx = toIsoDate_(new Date());
    var diarioFx = readDailyHistory_(getSpreadsheet_());
    for (var i = diarioFx.length - 1; i >= 0; i--) {
      var rowFx = diarioFx[i];
      if (!rowFx.date || rowFx.date > hojeFx) continue;
      var idadeDias = Math.round((fromIsoDate_(hojeFx).getTime() - fromIsoDate_(rowFx.date).getTime()) / 86400000);
      if (idadeDias > 10) return 0;
      if (cleanNumber_(rowFx.fx) > 0) return cleanNumber_(rowFx.fx);
    }
  } catch (e) {}
  return 0;
}

/** Trigger de 15 em 15 min: mantém o cache do halving fresco para a janela do DCA. */
function aquecerHalving(manual) {
  // 614 (auditoria de handlers): mesmo padrao do monitor — o
  // gatilho de 15 min passa o objeto de evento; sem normalizar,
  // `manual` truthy furava o throttle do log de execucao (registrava
  // a cada disparo em vez de no maximo 1x/55min quando ok). Sem
  // efeito em avisos ao usuario, mas a classe do defeito fecha aqui.
  manual = manual === true;
  var started = Date.now();
  var status = 'ok', detalhe = 'Estimativa ao vivo atualizada.';
  try {
    var h = getHalvingData(true);
    if (h && h.source === 'deterministic-date') {
      status = 'degradado';
      detalhe = 'Fontes indisponíveis; usando estimativa fixa.';
    }
  } catch (e) {
    status = 'erro';
    detalhe = 'Falha ao atualizar: ' + e.message;
  }
  try {
    var propsH = props_();
    var anteriorWarm = null;
    try { anteriorWarm = JSON.parse(propsH.getProperty(APP.PROPERTIES.HALVING_WARM) || 'null'); } catch (eWarmOld) {}
    if (status === 'degradado') {
      if (!propsH.getProperty('HALVING_DEGRADED_SINCE')) {
        var inicioDegradado = anteriorWarm && anteriorWarm.status === 'degradado' && anteriorWarm.when ? anteriorWarm.when : new Date().toISOString();
        propsH.setProperty('HALVING_DEGRADED_SINCE', inicioDegradado);
      }
    } else if (status === 'ok') {
      propsH.deleteProperty('HALVING_DEGRADED_SINCE');
    }
    propsH.setProperty(APP.PROPERTIES.HALVING_WARM, JSON.stringify({
      when: new Date().toISOString(), status: status, detalhe: detalhe, duracaoMs: Date.now() - started
    }));
    try {
      var lastOkLog = Number(propsH.getProperty('HALVING_LAST_OK_LOG') || 0);
      if (manual || status !== 'ok' || !lastOkLog || (Date.now() - lastOkLog) > 55 * 60 * 1000) {
        registrarExecucao_('job', 'halving', status, detalhe, '', Date.now() - started);
        if (status === 'ok') propsH.setProperty('HALVING_LAST_OK_LOG', String(Date.now()));
      }
    } catch (eLogHalving) {}
  } catch (eProp) {}
  return { success: status !== 'erro', status: status, detalhe: detalhe, message: detalhe };
}

/**
 * Busca/cache do halving. O dashboard lê o cache/fallback; o trigger de 15 min
 * e o alerta semanal chamam esta função para atualizar.
 */
function getHalvingData(force) {
  var cache = CacheService.getScriptCache();
  var cachedBackup = force ? cache.get(APP.CACHE.HALVING) : null;
  if (!force) {
    var cached = cache.get(APP.CACHE.HALVING);
    if (cached) {
      try {
        var parsed = JSON.parse(cached);
        parsed.cached = true;
        return parsed;
      } catch (cacheError) {
        cache.remove(APP.CACHE.HALVING);
      }
    }
  }

  var now = new Date();
  var result;
  try {
    result = fetchLiveHalvingData_(now);
    result.autoritativo = true;
  } catch (liveError) {
    if (cachedBackup) {
      try {
        var keep = JSON.parse(cachedBackup);
        if (keep && keep.source !== 'deterministic-date') {
          keep.cached = true;
          keep.autoritativo = true;
          return keep;
        }
      } catch (eKeep) {}
    }
    // Sem rede: a última projeção AO VIVO persistida é o cache validado —
    // vence a estimativa fixa e não deixa o determinístico envenenar o
    // cache (era ele que pintava a janela errada no boot frio seguinte).
    var ultimoLive = halvingUltimoLive_();
    if (ultimoLive) return ultimoLive;
    console.warn('Altura do bloco indisponível; usando estimativa determinística: ' + liveError.message);
    result = createHalvingFallback_(now);
  }
  cache.put(APP.CACHE.HALVING, JSON.stringify(result), APP.CACHE.HALVING_SECONDS);
  // Persiste a última projeção AO VIVO: o cache dura 15 min e a carga
  // inicial não pode alternar entre alvo ao vivo e fallback determinístico
  // (a janela do DCA mudava de um carregamento para outro).
  if (result && result.source !== 'deterministic-date') {
    try { props_().setProperty('HALVING_LAST_LIVE', JSON.stringify(result)); } catch (eLive) {}
  }
  return result;
}

/**
 * Usado no carregamento inicial (getDashboardData). NUNCA faz chamada de rede:
 * devolve o cache se existir, senão uma estimativa determinística instantânea.
 * A busca ao vivo fica por conta de getHalvingData(), chamado depois pelo cliente.
 */
/** Última projeção AO VIVO persistida (cache validado), ou null. */
function halvingUltimoLive_() {
  try {
    var lastLive = props_().getProperty('HALVING_LAST_LIVE');
    if (lastLive) {
      var pLive = JSON.parse(lastLive);
      if (pLive && pLive.targetDate && pLive.source !== 'deterministic-date') {
        pLive.cached = true;
        pLive.autoritativo = true;
        return pLive;
      }
    }
  } catch (eLastLive) {}
  return null;
}

function getCachedHalvingData_() {
  var cached = CacheService.getScriptCache().get(APP.CACHE.HALVING);
  if (cached) {
    try {
      var parsed = JSON.parse(cached);
      if (parsed && parsed.source !== 'deterministic-date') {
        parsed.cached = true;
        parsed.autoritativo = true;
        return parsed;
      }
      // Cache com estimativa fixa: a projeção ao vivo persistida vence.
      var liveCache = halvingUltimoLive_();
      if (liveCache) return liveCache;
      if (parsed) { parsed.cached = true; parsed.autoritativo = false; return parsed; }
    } catch (cacheError) {}
  }
  // Cache expirado: a última projeção ao vivo persistida vence o fallback
  // determinístico — mesma janela do DCA em cargas consecutivas.
  var ultimoLive = halvingUltimoLive_();
  if (ultimoLive) return ultimoLive;
  return createHalvingFallback_(new Date());
}

/**
 * Fase 2 do boot frio: busca o halving AO VIVO e remonta os planos do DCA
 * com ele. O cliente só pinta janela/semana/BTC/PM depois desta resposta
 * (ou de um cache validado); antes disso a seção fica em skeleton.
 */
function refreshHalvingPlan() {
  exigirDonoWeb_();
  var halving = getHalvingData(true);
  var ss = getSpreadsheet_();
  var market = getMarketSnapshot_();
  var contributions = readContributions_(ss);
  var cash = cashCompleto_(ss, contributions, market);
  var plan;
  try {
    plan = buildAccumulationPlan_(market, cash, halving, contributions);
  } catch (planError) {
    console.warn('Plano de acúmulo indisponível: ' + planError.message);
    plan = { active: false, reason: 'error' };
  }
  var sellPlan;
  try {
    sellPlan = buildSellPlan_(market, halving, contributions);
  } catch (sellError) {
    console.warn('Plano de venda indisponível: ' + sellError.message);
    sellPlan = { active: false, reason: 'error' };
  }
  return { halving: halving, accumulationPlan: plan, sellPlan: sellPlan, market: market };
}

/**
 * Projeta a data do próximo halving a partir de fontes públicas e gratuitas
 * (sem chave de API):
 *   1) blockchain.info — altura do bloco + carimbo de tempo de 2.016 blocos atrás
 *      para medir o ritmo REAL de blocos (não assume 10 min fixos);
 *   2) mempool.space — altura do bloco (ritmo padrão de 10 min);
 *   3) estimativa determinística (âncora do bloco 840.000).
 */
function fetchLiveHalvingData_(now) {
  var porBloco = null;
  try {
    porBloco = fetchHalvingBlockchainInfo_();
  } catch (erroBc) {
    console.warn('blockchain.info indisponível: ' + erroBc.message);
  }
  if (porBloco) return porBloco;
  try {
    return fetchHalvingMempool_(now);
  } catch (erroMp) {
    console.warn('mempool.space indisponível: ' + erroMp.message);
    throw erroMp;
  }
}

/** Fonte primária: blockchain.info (grátis, sem chave). */
function fetchHalvingBlockchainInfo_() {
  var agora = new Date();
  var tip = fetchJson_('https://blockchain.info/latestblock');
  var height = Number(tip && tip.height);
  var tipTime = Number(tip && tip.time);
  if (!(height > 0) || !isFinite(height)) throw new Error('altura inválida');
  if (!(tipTime > 0)) throw new Error('timestamp do topo inválido');

  // Ritmo médio desde o último halving (bloco 840.000): é o horizonte certo para
  // projetar 2 anos à frente. Medir só as últimas 2 semanas é ruidoso demais e
  // desloca a data em semanas.
  var minutos = HALVING_BLOCK_MINUTES;
  var blocosDesdeAncora = height - HALVING_ANCHOR_BLOCK;
  var segundosAncora = HALVING_ANCHOR_DATE.getTime() / 1000;
  if (blocosDesdeAncora > 1000 && tipTime > segundosAncora) {
    var medidoLongo = (tipTime - segundosAncora) / blocosDesdeAncora / 60;
    if (medidoLongo > 8 && medidoLongo < 13) minutos = medidoLongo;  // faixa de sanidade
  }
  // Referência secundária: últimas 2 semanas (usada só se a longa falhar).
  if (minutos === HALVING_BLOCK_MINUTES) {
    try {
      var antigo = fetchJson_('https://blockchain.info/block-height/' + (height - 2016) + '?format=json');
      var bloco = antigo && antigo.blocks && antigo.blocks[0];
      var t0 = Number(bloco && bloco.time);
      if (t0 > 0 && tipTime > t0) {
        var medido = (tipTime - t0) / 2016 / 60;
        if (medido > 8 && medido < 13) minutos = medido;
      }
    } catch (erroJanela) {
      console.warn('Ritmo de blocos indisponível; usando 10 min: ' + erroJanela.message);
    }
  }

  return montarProjecaoHalving_(agora, height, minutos, 'blockchain.info');
}

/** Fonte secundária: mempool.space (só a altura). */
function fetchHalvingMempool_(now) {
  var response = UrlFetchApp.fetch('https://mempool.space/api/blocks/tip/height', {
    muteHttpExceptions: true,
    followRedirects: true,
    headers: { 'Accept': 'text/plain', 'User-Agent': 'Satoshi-Ledger-Apps-Script/2.1' }
  });
  var status = response.getResponseCode();
  var body = String(response.getContentText() || '').trim();
  if (status < 200 || status >= 300) throw new Error('HTTP ' + status + ' em mempool.space');
  if (!/^\d+$/.test(body)) throw new Error('Resposta inválida da altura do bloco.');
  var height = Number(body);
  if (!(height > 0) || !isFinite(height)) throw new Error('Altura do bloco inválida.');
  return montarProjecaoHalving_(now, height, HALVING_BLOCK_MINUTES, 'mempool.space');
}

/** Monta o objeto do halving a partir da altura e do ritmo médio de blocos. */
function montarProjecaoHalving_(agora, height, minutosPorBloco, fonte) {
  var halvingBlock = (Math.floor(height / HALVING_INTERVAL) + 1) * HALVING_INTERVAL;
  var blocksRemaining = halvingBlock - height;
  var targetDate = new Date(agora.getTime() + blocksRemaining * minutosPorBloco * 60000);
  return {
    status: 'live',
    days: Math.ceil((targetDate.getTime() - agora.getTime()) / 86400000),
    targetDate: targetDate.toISOString(),
    source: fonte,
    blockHeight: height,
    halvingBlock: halvingBlock,
    blocksRemaining: blocksRemaining,
    avgBlockMinutes: Math.round(minutosPorBloco * 1000) / 1000,
    cached: false,
    updatedAt: agora.toISOString()
  };
}

/**
 * Projeta o próximo ciclo a partir do halving do bloco 840.000.
 * O ciclo avança automaticamente a cada 210.000 blocos estimados em 10 min/bloco.
 */
function createHalvingFallback_(now) {
  var cycleMs = HALVING_INTERVAL * HALVING_BLOCK_MINUTES * 60000;
  var elapsedMs = now.getTime() - HALVING_ANCHOR_DATE.getTime();
  var cyclesAhead = elapsedMs < 0 ? 0 : Math.floor(elapsedMs / cycleMs) + 1;
  var targetDate = new Date(HALVING_ANCHOR_DATE.getTime() + cyclesAhead * cycleMs);
  var halvingBlock = HALVING_ANCHOR_BLOCK + cyclesAhead * HALVING_INTERVAL;
  return {
    status: 'estimated',
    days: Math.ceil((targetDate.getTime() - now.getTime()) / 86400000),
    targetDate: targetDate.toISOString(),
    source: 'deterministic-date',
    // Estimativa fixa NÃO é autoritativa: a tela não pinta janela/semana/
    // BTC/PM do DCA com ela (boot frio mostrava valores transitórios
    // errados até o halving ao vivo chegar).
    autoritativo: false,
    blockHeight: null,
    halvingBlock: halvingBlock,
    blocksRemaining: null,
    cached: false,
    updatedAt: now.toISOString()
  };
}

// -----------------------------------------------------------------------------
// DCA FIXO + CAIXA ESPECIAL
// -----------------------------------------------------------------------------

/**
 * Caixa quantizado uma única vez (B72+B103): as parcelas EXIBIDAS
 * (centavos de USD) somam o total exibido — total e especial em
 * centavos, normal como resíduo. O saldo EXATO (6 casas) continua
 * disponível para o alvo em BRL preservar o centavo digitado: com
 * centavos de USD, R$ 6.710,55 caía entre dois centavos de USD e
 * exibia R$ 6.710,57.
 */
function caixaCentavos_(totalUsd, specialUsd) {
  var r6 = function (v) { return Math.round(cleanNumber_(v) * 1000000) / 1000000; };
  var tEx = r6(totalUsd);
  var sEx = tEx > 0 ? r6(Math.min(Math.max(0, cleanNumber_(specialUsd)), tEx)) : 0;
  var t = round2_(tEx);
  var s = t > 0 ? round2_(Math.min(sEx, t)) : 0;
  return { totalUsd: t, specialUsd: s, normalUsd: round2_(t - s), totalExato: tEx, specialExato: sEx, normalExato: r6(tEx - sEx) };
}

/**
 * Pedido excede o disponível NA MOEDA da movimentação, em centavos
 * (189): comparar em USD com tolerância fixa de US$0,005 deixava
 * passar R$0,01 (US$0,0018) numa compra retroativa em BRL. A
 * comparação é centavo × centavo da moeda digitada — a mesma conta
 * da prévia do cliente.
 */
function caixaPedidoExcede_(pedidoUsd, dispUsd, currency, fx) {
  var cur = String(currency || 'USD').toUpperCase();
  var f = cleanNumber_(fx);
  if (cur === 'BRL' && f > 0) return round2_(cleanNumber_(pedidoUsd) * f) > round2_(cleanNumber_(dispUsd) * f) + 1e-9;
  return round2_(cleanNumber_(pedidoUsd)) > round2_(cleanNumber_(dispUsd)) + 1e-9;
}

/**
 * Delta (USD, sub-centavo) para o saldo exibido em BRL ser exatamente
 * o centavo digitado (B103): parte do saldo exato e corrige em
 * passos de 1e-6 até round2((atual+delta)*fx) == alvo.
 */
function caixaAlvoBrlDelta_(atualExato, alvoBrl, fx) {
  var r6 = function (v) { return Math.round(v * 1000000) / 1000000; };
  var atual = cleanNumber_(atualExato), alvo = round2_(cleanNumber_(alvoBrl));
  if (round2_(atual * fx) === alvo) return 0;
  var delta = r6(alvo / fx - atual);
  var passos = 0;
  while (round2_((atual + delta) * fx) !== alvo && passos < 10) {
    delta = r6(delta + (round2_((atual + delta) * fx) < alvo ? 0.000001 : -0.000001));
    passos++;
  }
  return delta;
}

/** Valor reservado no caixa especial (Script Property). Nunca maior que o caixa total. */
function getSpecialCashUsd_(totalCashUsd) {
  var v = cleanNumber_(props_().getProperty(APP.PROPERTIES.CASH_SPECIAL));
  if (!(v > 0)) return 0;
  // Precisão sub-centavo (189): reserva fixada em BRL guarda o USD
  // exato (6 casas) para o R$ exibido ser o centavo digitado; a
  // exibição em USD quantiza em centavos via caixaCentavos_.
  var r6 = function (x) { return Math.round(cleanNumber_(x) * 1000000) / 1000000; };
  if (totalCashUsd !== undefined && v > totalCashUsd) return r6(Math.max(0, totalCashUsd));
  return r6(v);
}

function setSpecialCashUsd_(v) { props_().setProperty(APP.PROPERTIES.CASH_SPECIAL, String(Math.round(Math.max(0, cleanNumber_(v)) * 1000000) / 1000000)); }

/**
 * Soma (USD) dos aportes do caixa NORMAL feitos na semana corrente (domingo→sábado).
 * Conta só origem 'Caixa' (DCA). Ignora 'Especial', 'Ajuste' e dinheiro novo.
 */
/**
 * Plano de venda: 20% da posição diluída nas 10 semanas entre 480 e 550 dias
 * depois do próximo halving. Só informativo — não mexe em saldo nem em PM.
 */
/**
 * Janela REAL do ciclo de DCA: primeiro aporte do bloco contínuo mais recente
 * (gap > 30 dias separa ciclos). Exige 2 semanas seguidas, como o card.
 * Fecha o ciclo se houver venda depois do início; nesse caso não há ciclo vivo.
 */
function isAaveOriginServer_(origin) {
  var o = normalizeOrigin_(origin);
  return o === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT || o === CONTRIBUTION_ORIGIN.AAVE_PARTIAL || o === CONTRIBUTION_ORIGIN.SUPPLY_OUT || o === CONTRIBUTION_ORIGIN.SUPPLY_IN;
}

function currentDcaCycleStart_(contributions, allowSales) {
  var buys = (contributions || []).filter(function (c) {
    return !c.isAdjustment && !c.isCoinAdjustment && !isAaveOriginServer_(c.origin) && cleanNumber_(c.amountUsd) > 0 && cleanNumber_(c.quantity) > 0;
  }).map(function (c) { return String(c.date).slice(0, 10); }).filter(Boolean).sort();
  if (!buys.length) return '';
  var startIdx = 0;
  for (var i = 1; i < buys.length; i++) {
    var gap = (fromIsoDate_(buys[i]).getTime() - fromIsoDate_(buys[i - 1]).getTime()) / 86400000;
    if (gap > 30) startIdx = i;
  }
  var start = buys[startIdx];
  var sold = (contributions || []).some(function (c) {
    if (c.isAdjustment || c.isCoinAdjustment || isAaveOriginServer_(c.origin)) return false;
    var d = String(c.date).slice(0, 10);
    return d > start && (cleanNumber_(c.amountUsd) < 0 || cleanNumber_(c.quantity) < 0);
  });
  if (sold && !allowSales) return '';
  var weekKeys = [];
  buys.slice(startIdx).forEach(function (iso) {
    var d = fromIsoDate_(iso);
    var dow = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - dow);
    weekKeys.push(toIsoDate_(d));
  });
  weekKeys = weekKeys.filter(function (v, idx, arr) { return arr.indexOf(v) === idx; }).sort();
  var two = false;
  for (var k = 1; k < weekKeys.length; k++) {
    if (Math.round((fromIsoDate_(weekKeys[k]).getTime() - fromIsoDate_(weekKeys[k - 1]).getTime()) / 604800000) === 1) { two = true; break; }
  }
  return two ? start : '';
}

function buildSellPlan_(market, halving, contributions) {
  contributions = (contributions || []).filter(function (c) { return normalizeOrigin_(c.origin) !== CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT && normalizeOrigin_(c.origin) !== CONTRIBUTION_ORIGIN.AAVE_PARTIAL && !c.isSupplyOut && !c.isSupplyIn; });
  var totalWeeks = Math.round((SELL_PLAN.END_DAYS_AFTER_HALVING - SELL_PLAN.START_DAYS_AFTER_HALVING) / 7);
  var plan = { active: false, reason: 'inactive', pctOfPosition: SELL_PLAN.PCT_OF_POSITION, weeksTotal: totalWeeks };
  var cycleStart = currentDcaCycleStart_(contributions, true);
  if (!cycleStart) { plan.reason = 'no-cycle'; return plan; }
  var anchor = fromIsoDate_(cycleStart);
  // B04: a janela de venda nasce do HALVING real do ciclo, não do primeiro
  // aporte. Ancorar no aporte deslocava a janela sempre que o ciclo começava
  // depois do dia 725 (ex.: primeiro aporte no dia 600 empurrava a venda
  // 125 dias para frente). Halvings passados são datas exatas; para o ciclo
  // corrente vale a projeção ao vivo (targetDate) quando ela cai no ciclo
  // do aporte; sem halving identificável, mantém a âncora antiga.
  var knownHalvings = ['2012-11-28', '2016-07-09', '2020-05-11', '2024-04-20'];
  var halvingIso = '';
  for (var hi = 0; hi < knownHalvings.length; hi++) {
    var diffKnown = Math.round((fromIsoDate_(knownHalvings[hi]).getTime() - anchor.getTime()) / 86400000);
    if (diffKnown >= 0 && diffKnown <= 1461) { halvingIso = knownHalvings[hi]; break; }
  }
  if (!halvingIso && halving && halving.targetDate) {
    var hd = new Date(halving.targetDate);
    if (!isNaN(hd.getTime())) {
      var diffLive = Math.round((hd.getTime() - anchor.getTime()) / 86400000);
      if (diffLive >= 0 && diffLive <= 1461) halvingIso = toIsoDate_(hd);
    }
  }
  if (!halvingIso) {
    // Ciclo futuro sem projeção utilizável: próximo halving estimado a
    // partir da âncora pública (bloco 840.000 + ciclos de 210.000 blocos).
    var est = createHalvingFallback_(anchor);
    var diffEst = Math.round((new Date(est.targetDate).getTime() - anchor.getTime()) / 86400000);
    if (diffEst >= 0 && diffEst <= 1461) halvingIso = toIsoDate_(new Date(est.targetDate));
  }
  var halvingDate = halvingIso ? fromIsoDate_(halvingIso) : new Date(anchor.getTime() + DCA_PLAN.START_DAYS_BEFORE_HALVING * 86400000);
  var windowStartIso = toIsoDate_(new Date(halvingDate.getTime() + SELL_PLAN.START_DAYS_AFTER_HALVING * 86400000));
  var windowEndIso = toIsoDate_(new Date(halvingDate.getTime() + SELL_PLAN.END_DAYS_AFTER_HALVING * 86400000));
  plan.windowStartIso = windowStartIso;
  plan.windowEndIso = windowEndIso;
  plan.cycleStartIso = cycleStart;
  plan.windowBasis = 'real';
  var todayIso = toIsoDate_(new Date());
  var daysToWindow = Math.round((fromIsoDate_(windowStartIso).getTime() - fromIsoDate_(todayIso).getTime()) / 86400000);
  plan.daysToWindow = daysToWindow;

  var pos = calculatePosition_(contributions || [], cleanNumber_(market.btcUsd));
  var priceUsd = cleanNumber_(market.btcUsd);
  var fx = cleanNumber_(market.usdBrl) || 1;

  // Alvo FIXO no início da janela de venda: 20% da posição naquele dia.
  // Vender depois não encolhe o alvo; restante = alvo − já vendido.
  var posInicio = calculatePosition_((contributions || []).filter(function (c) { return String(c.date).slice(0, 10) <= windowStartIso; }), priceUsd);
  var targetBtc = Math.max(0, posInicio.quantityBtc * SELL_PLAN.PCT_OF_POSITION);
  plan.targetFrozen = true;
  plan.targetFrozenIso = windowStartIso;
  plan.targetBtc = targetBtc;
  plan.targetUsd = round2_(targetBtc * priceUsd);
  plan.positionBtc = pos.quantityBtc;

  var soldBtc = 0, soldUsd = 0;
  (contributions || []).forEach(function (c) {
    if (c.isAdjustment || c.isCoinAdjustment) return;
    var d = String(c.date).slice(0, 10);
    if (d < windowStartIso || d > windowEndIso) return;
    if (cleanNumber_(c.quantity) < 0 || cleanNumber_(c.amountUsd) < 0) {
      soldBtc += Math.abs(cleanNumber_(c.quantity));
      soldUsd += Math.abs(cleanNumber_(c.amountUsd));
    }
  });
  plan.soldBtc = soldBtc;
  plan.soldUsd = round2_(soldUsd);
  plan.soldPct = targetBtc > 0 ? Math.min(100, soldBtc / targetBtc * 100) : 0;

  if (todayIso < windowStartIso) {
    plan.reason = 'before-window';
    plan.weeksDone = 0;
    plan.weeksRemaining = totalWeeks;
    plan.weeklyBtc = totalWeeks > 0 ? targetBtc / totalWeeks : 0;
    plan.weeklyUsd = round2_(plan.weeklyBtc * priceUsd);
    plan.weeklyBrl = round2_(plan.weeklyBtc * priceUsd * fx);
    return plan;
  }
  if (todayIso > windowEndIso) {
    plan.reason = 'after-window';
    plan.closed = true;
    plan.weeksDone = totalWeeks;
    plan.weeksRemaining = 0;
    plan.weeklyBtc = 0; plan.weeklyUsd = 0; plan.weeklyBrl = 0;
    return plan;
  }

  plan.active = true;
  plan.reason = 'in-window';
  var diasDentro = Math.max(0, Math.floor((fromIsoDate_(todayIso).getTime() - fromIsoDate_(windowStartIso).getTime()) / 86400000));
  var weeksDone = Math.min(totalWeeks, Math.floor(diasDentro / 7));
  var weeksRemaining = Math.max(1, totalWeeks - weeksDone);
  var remainingBtc = Math.max(0, targetBtc - soldBtc);
  plan.weeksDone = weeksDone;
  plan.weeksRemaining = weeksRemaining;
  plan.remainingBtc = remainingBtc;
  plan.weeklyBtc = remainingBtc / weeksRemaining;
  plan.weeklyUsd = round2_(plan.weeklyBtc * priceUsd);
  plan.weeklyBrl = round2_(plan.weeklyBtc * priceUsd * fx);
  plan.priceUsd = round2_(priceUsd);
  plan.usdBrl = fx;
  return plan;
}

function cashBuysThisWeekUsd_(contributions, market) {
  if (!contributions || !contributions.length) return 0;
  var now = new Date();
  var dow = now.getDay(); // 0 = domingo
  var sunday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow);
  var sundayIso = toIsoDate_(sunday);
  var saturdayIso = toIsoDate_(new Date(sunday.getTime() + 6 * 86400000));
  var sum = 0;
  contributions.forEach(function (c) {
    if (c.origin === CONTRIBUTION_ORIGIN.CASH && !c.isAdjustment && c.amountUsd > 0 &&
        c.date >= sundayIso && c.date <= saturdayIso) {
      sum += c.amountUsd;
    }
  });
  return sum;
}

/** Aporte semanal FIXO (USD), calculado 1x no início do ciclo e guardado. */
function getWeeklyFixedUsd_() {
  return cleanNumber_(props_().getProperty(APP.PROPERTIES.DCA_WEEKLY_FIXED));
}
function setWeeklyFixedUsd_(v) {
  props_().setProperty(APP.PROPERTIES.DCA_WEEKLY_FIXED, String(Math.max(0, cleanNumber_(v))));
}

/**
 * Grava o aporte semanal fixo dividindo o caixa normal por um número de semanas.
 *   aporte fixo = (caixa total − especial) ÷ weeks
 */
function setWeeklyFromWeeks_(totalCashUsd, specialUsd, weeks) {
  var w = Math.max(1, Math.round(weeks));
  var normal = Math.max(0, totalCashUsd - specialUsd);
  var weekly = normal / w;
  setWeeklyFixedUsd_(weekly);
  return weekly;
}

/**
 * INÍCIO DO CICLO (dia 725): divide o caixa normal pelo TOTAL de semanas da janela
 * (START−END dias). Usado no init único e no rebalanceamento do dia 725.
 */
function recomputeWeeklyFixed_(totalCashUsd, specialUsd) {
  var totalWeeks = Math.max(1, Math.round((DCA_PLAN.START_DAYS_BEFORE_HALVING - DCA_PLAN.END_DAYS_BEFORE_HALVING) / 7));
  return setWeeklyFromWeeks_(totalCashUsd, specialUsd, totalWeeks);
}

/**
 * RECÁLCULO PONTUAL (meio do ciclo): divide o caixa normal pelas semanas que
 * FALTAM até os 500 dias antes do halving, para o caixa durar exatamente até lá.
 * Grava como novo aporte fixo (fica constante até o próximo recálculo).
 */
function recomputeWeeklyFromRemaining_() {
  var ss = getSpreadsheet_();
  var market = getMarketSnapshot_();
  var cash = calculateCash_(readContributions_(ss), market);
  var totalCashUsd = cleanNumber_(cash.balanceUsd);
  var specialUsd = getSpecialCashUsd_(totalCashUsd);
  var halving = getCachedHalvingData_();
  var days = halving && typeof halving.days === 'number' && isFinite(halving.days) ? halving.days : null;
  if (days === null) return { success: false, message: 'Halving indeterminado.' };
  var daysToEnd = days - DCA_PLAN.END_DAYS_BEFORE_HALVING;
  var weeksRemaining = Math.max(1, Math.ceil(daysToEnd / 7));
  var weekly = setWeeklyFromWeeks_(totalCashUsd, specialUsd, weeksRemaining);
  return { success: true, weeklyUsd: weekly, weeksRemaining: weeksRemaining, normalUsd: Math.max(0, totalCashUsd - specialUsd) };
}

/**
 * Endpoint do dashboard: reserva o caixa especial MANUALMENTE.
 * payload:
 *   { mode: 'pct', pct: 20 }                      → especial = 20% do caixa total
 *   { mode: 'fixed', amount: 1000, currency:'USD'} → especial = valor fixo (USD/BRL)
 * O valor fica travado (não reajusta sozinho). Nunca excede o caixa total.
 * Recalcula o aporte semanal fixo (caixa normal ÷ semanas restantes).
 */
function reserveSpecialCash(payload) {
  exigirDonoWeb_();
  payload = payload || {};
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var ss = getSpreadsheet_();
    var market = getMarketSnapshot_();
    var cash = calculateCash_(readContributions_(ss), market);
    // Base em centavos (B72): o % incide sobre o total exibido,
    // igual à prévia do cliente.
    var totalUsd = caixaCentavos_(cash.balanceUsd, 0).totalUsd;
    var fx = market.usdBrl || getExchangeRate_();

    var specialUsd;
    var mode = String(payload.mode || 'pct').toLowerCase();
    if (mode === 'fixed') {
      var amount = cleanNumber_(payload.amount);
      if (!(amount > 0)) throw new Error('Informe um valor válido.');
      var cur = String(payload.currency || 'USD').toUpperCase();
      // BRL fixo (189): USD exato sub-centavo para o R$ gravado ser o
      // centavo digitado (arredondar em centavos de USD derivava R$).
      specialUsd = cur === 'BRL' ? (fx > 0 ? caixaAlvoBrlDelta_(0, amount, fx) : 0) : amount;
    } else {
      // 204: pct ausente/vazio não é 0 — zerar a reserva exige "0" explícito.
      if (payload.pct === undefined || payload.pct === null || String(payload.pct).trim() === '') throw new Error('Porcentagem inválida.');
      var pct = cleanNumber_(payload.pct);
      if (!(pct >= 0) || pct > 100) throw new Error('Porcentagem inválida.');
      specialUsd = totalUsd * (pct / 100);
    }

    // Nunca pode exceder o caixa total disponível. BRL fixo preserva
    // o exato (teto no total exato); os demais gravam em centavos.
    var specialExatoFinal = caixaCentavos_(caixaCentavos_(cash.balanceUsd, 0).totalExato, specialUsd).specialExato;
    specialUsd = caixaCentavos_(totalUsd, specialUsd).specialUsd;
    setSpecialCashUsd_(mode === 'fixed' && String(payload.currency || 'USD').toUpperCase() === 'BRL' ? specialExatoFinal : specialUsd);
    props_().setProperty(APP.PROPERTIES.SPECIAL_INITIALIZED, '1');

    // Reajusta o aporte semanal fixo pelas semanas que FALTAM (meio do ciclo) ou
    // pelo total da janela (fora/início) — usa o que estiver disponível.
    try { recomputeWeeklyFromRemaining_(); } catch (e) { recomputeWeeklyFixed_(totalUsd, specialUsd); }

    return comLedgerAtual_(ss, {
      success: true,
      message: 'Caixa especial definido em US$ ' + round2_(specialUsd).toFixed(2) + '.',
      specialUsd: round2_(specialUsd),
      specialBrl: round2_(specialExatoFinal * fx),
      totalCashUsd: round2_(totalUsd),
      pctOfTotal: totalUsd > 0 ? Math.round(specialUsd / totalUsd * 1000) / 10 : 0
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Plano de DCA FIXO da semana. O caixa é dividido em NORMAL (DCA) e ESPECIAL (20%).
 * Cota semanal fixa = caixa normal ÷ semanas restantes até os 500 dias.
 * Payload só com campos finitos (ver RCA: nada de Infinity/NaN).
 */
function buildAccumulationPlan_(market, cash, halving, contributions) {
  contributions = (contributions || []).filter(function (c) { return normalizeOrigin_(c.origin) !== CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT && normalizeOrigin_(c.origin) !== CONTRIBUTION_ORIGIN.AAVE_PARTIAL; });
  var plan = { active: false, reason: 'inactive' };
  // Janela REAL: primeiro aporte do ciclo contínuo atual. Recalculada a cada abertura.
  var cycleStartIso = currentDcaCycleStart_(contributions);
  if (!cycleStartIso) { plan.reason = 'no-cycle'; return plan; }
  var cycleStart = fromIsoDate_(cycleStartIso);
  var totalWeeks = Math.max(1, Math.round((DCA_PLAN.START_DAYS_BEFORE_HALVING - DCA_PLAN.END_DAYS_BEFORE_HALVING) / 7));
  var windowStartIso = cycleStartIso;
  var windowEndIso = toIsoDate_(new Date(cycleStart.getTime() + (DCA_PLAN.START_DAYS_BEFORE_HALVING - DCA_PLAN.END_DAYS_BEFORE_HALVING) * 86400000));
  var todayIso = toIsoDate_(new Date());
  var daysToEnd = Math.round((fromIsoDate_(windowEndIso).getTime() - fromIsoDate_(todayIso).getTime()) / 86400000);
  plan.cycleStartIso = cycleStartIso;
  plan.windowBasis = 'real';

  var totalCashUsd = cash ? cleanNumber_(cash.balanceUsd) : 0;
  // O caixa especial é 100% manual (botões no card). Começa em 0 até o usuário reservar.
  // Centavos únicos (B72): normal = total − especial já em centavos.
  var caixaC = caixaCentavos_(totalCashUsd, getSpecialCashUsd_(totalCashUsd));
  totalCashUsd = caixaC.totalUsd;
  var specialUsd = caixaC.specialUsd;
  var normalUsd = caixaC.normalUsd;

  if (todayIso < windowStartIso) { plan.reason = 'before-window'; plan.windowStartIso = windowStartIso; plan.windowEndIso = windowEndIso; plan.totalWeeks = totalWeeks; plan.specialUsd = round2_(specialUsd); return plan; }
  if (daysToEnd < 0) {
    // Janela encerrada: o dashboard continua mostrando o resumo do ciclo e o
    // gráfico "Aportado × valor", então o plano segue carregando as datas e o
    // total de semanas (antes só vinha o motivo e o card ficava sem conteúdo).
    plan.reason = 'after-window';
    plan.inWindow = false;
    plan.windowStartIso = windowStartIso;
    plan.windowEndIso = windowEndIso;
    plan.totalWeeks = totalWeeks;
    plan.weeksDone = plan.totalWeeks;
    plan.weeksRemaining = 0;
    plan.cashUsd = round2_(normalUsd);
    plan.specialUsd = round2_(specialUsd);
    plan.specialPctOfTotal = totalCashUsd > 0 ? Math.round(specialUsd / totalCashUsd * 1000) / 10 : 0;
    plan.totalCashUsd = round2_(totalCashUsd);
    plan.suggestedUsd = 0;
    plan.suggestedBtc = 0;
    plan.weekComplete = false;
    // Compras feitas DEPOIS da janela: continuam contando para o ciclo (PM, valor
    // aportado...). O caixa tem prazo, mas quem segue aportando quer acompanhar.
    var afterUsd = 0, afterBtc = 0, afterCount = 0, afterLast = '';
    (contributions || []).forEach(function (c) {
      if (c.isAdjustment || c.isCoinAdjustment) return;
      if (!(c.quantity > 0 && c.amountUsd > 0)) return;
      if (!plan.windowEndIso || !(c.date > plan.windowEndIso)) return;
      afterUsd += Number(c.amountUsd) || 0;
      afterBtc += Number(c.quantity) || 0;
      afterCount++;
      if (c.date > afterLast) afterLast = c.date;
    });
    plan.afterWindowUsd = round2_(afterUsd);
    plan.afterWindowBtc = afterBtc;
    plan.afterWindowCount = afterCount;
    plan.afterWindowLastIso = afterLast;
    return plan;
  }

  var weeksRemaining = Math.max(1, Math.ceil(daysToEnd / 7));
  var weeksDone = Math.max(0, totalWeeks - weeksRemaining);
  var priceUsd = cleanNumber_(market.btcUsd);

  // Aportes já feitos dentro da janela (compras reais, excl. ajustes).
  var buysInWindow = 0;
  if (contributions && windowStartIso) {
    contributions.forEach(function (c) {
      if (!c.isAdjustment && c.quantity > 0 && c.amountUsd > 0 && c.date >= windowStartIso) buysInWindow++;
    });
  }

  var base = {
    cycleStartIso: cycleStartIso,
    windowBasis: 'real',
    cycleBuys: contributions.filter(function (c) { return !c.isAdjustment && !c.isCoinAdjustment && !isAaveOriginServer_(c.origin) && cleanNumber_(c.quantity) > 0 && cleanNumber_(c.amountUsd) > 0 && String(c.date).slice(0,10) >= cycleStartIso; }).length,
    totalWeeks: totalWeeks,
    weeksDone: weeksDone,
    weeksRemaining: weeksRemaining,
    buysInWindow: buysInWindow,
    windowStartIso: windowStartIso,
    windowEndIso: windowEndIso,
    cashUsd: round2_(normalUsd),
    specialUsd: round2_(specialUsd),
    specialPctOfTotal: totalCashUsd > 0 ? Math.round(specialUsd / totalCashUsd * 1000) / 10 : 0,
    totalCashUsd: round2_(totalCashUsd),
    priceUsd: round2_(priceUsd),
    usdBrl: cleanNumber_(market.usdBrl)
  };

  if (!(normalUsd > 0)) {
    base.active = false; base.reason = 'no-cash'; base.inWindow = true;
    base.suggestedUsd = 0; base.suggestedBtc = 0;
    return base;
  }

  // Cota VIVA: caixa normal dividido pelas semanas que faltam na janela real.
  // Não usa valor congelado; recalcula a cada abertura.
  var weekly = weeksRemaining > 0 ? normalUsd / weeksRemaining : 0;
  weekly = Math.min(weekly, normalUsd);  // nunca mais que o caixa normal (resíduo final)

  // Quanto já foi aportado NESTA semana (domingo→sábado) com o caixa NORMAL (DCA).
  // Aportes 'Especial' NÃO contam. Tolerância de US$1 para fechar a semana.
  var doneThisWeek = cashBuysThisWeekUsd_(contributions, market);
  var remainingWeek = weekly - doneThisWeek;
  if (remainingWeek < 1) remainingWeek = 0;           // já cumpriu a cota desta semana
  var suggestedUsd = Math.min(remainingWeek, normalUsd);

  base.active = true;
  base.reason = 'active';
  base.inWindow = true;
  base.weeklyTargetUsd = round2_(weekly);             // cota cheia da semana
  base.doneThisWeekUsd = round2_(doneThisWeek);       // já aportado nesta semana
  base.weekComplete = (suggestedUsd <= 0);            // semana concluída?
  base.suggestedUsd = round2_(suggestedUsd);          // quanto FALTA aportar
  base.suggestedBtc = priceUsd > 0 ? suggestedUsd / priceUsd : 0;
  return base;
}

function round2_(v) {
  var x = Number(v);
  return isFinite(x) ? Math.round(x * 100) / 100 : 0;
}

function getOnChainData() {
  return getOnChainSnapshot_(getMarketSnapshot_());
}

function getCachedOnChainSnapshot_() {
  var cached = CacheService.getScriptCache().get(APP.CACHE.ONCHAIN);
  return cached ? JSON.parse(cached) : createEmptyOnChainSnapshot_();
}

function createEmptyOnChainSnapshot_() {
  return {
    realizedPrice: null,
    sthRealizedPrice: null,
    lthRealizedPrice: null,
    asOf: null,
    mvrv: null,
    activeAddresses: null,
    hashRateEh: null,
    difficulty: null,
    fees: null,
    sources: [],
    updatedAt: null
  };
}

function getOnChainSnapshot_(market) {
  var cache = CacheService.getScriptCache();
  var cached = cache.get(APP.CACHE.ONCHAIN);
  if (cached) return JSON.parse(cached);

  var result = createEmptyOnChainSnapshot_();
  result.updatedAt = new Date().toISOString();

  // BGeometrics (bitcoin-data.com): API pública, sem chave.
  // Limite do plano gratuito: 10 requisições/hora e atraso de até 7 dias.
  // Fazemos 4 chamadas e guardamos por 6h; se falhar, reaproveita a última leitura.
  var props = props_();
  try {
    var rp = bgMetric_('realized-price', 'realizedPrice');
    var sth = bgMetric_('sth-realized-price', 'sthRealizedPrice');
    var lth = bgMetric_('lth-realized-price', 'lthRealizedPrice');
    var mv = bgMetric_('mvrv', 'mvrv');
    if (!rp && !sth && !lth) throw new Error('sem dados (limite de requisições?)');
    if (rp) { result.realizedPrice = rp.value; result.asOf = rp.date; }
    if (sth) result.sthRealizedPrice = sth.value;
    if (lth) result.lthRealizedPrice = lth.value;
    if (mv) result.mvrv = mv.value;
    result.sources.push('BGeometrics');
    props.setProperty('ONCHAIN_LAST', JSON.stringify(result));
  } catch (bgError) {
    console.warn('BGeometrics indisponível: ' + bgError.message);
    var ultima = props.getProperty('ONCHAIN_LAST');
    if (ultima) {
      try { result = JSON.parse(ultima); result.sources.push('cache'); } catch (e2) {}
    }
  }

  try {
    var feeData = fetchJson_('https://mempool.space/api/v1/fees/recommended');
    result.fees = {
      fastest: cleanNumber_(feeData.fastestFee),
      halfHour: cleanNumber_(feeData.halfHourFee),
      hour: cleanNumber_(feeData.hourFee),
      economy: cleanNumber_(feeData.economyFee)
    };
    result.sources.push('mempool.space');
  } catch (feeError) {
    console.warn('Taxas mempool indisponíveis: ' + feeError.message);
  }

  try {
    var mining = fetchJson_('https://mempool.space/api/v1/mining/hashrate/1m');
    result.hashRateEh = cleanNumber_(mining.currentHashrate) / 1e18;
    result.difficulty = cleanNumber_(mining.currentDifficulty);
    if (result.sources.indexOf('mempool.space') === -1) result.sources.push('mempool.space');
  } catch (hashError) {
    console.warn('Hashrate indisponível: ' + hashError.message);
  }

  if (result.realizedPrice && !result.mvrv) result.mvrv = market.btcUsd / result.realizedPrice;
  cache.put(APP.CACHE.ONCHAIN, JSON.stringify(result), APP.CACHE.ONCHAIN_SECONDS);
  return result;
}

/** Lê uma métrica da BGeometrics. Devolve { value, date } ou null. */
function bgMetric_(slug, campo) {
  var json = fetchJson_('https://bitcoin-data.com/v1/' + slug + '/last');
  var valor = cleanNumber_(json && json[campo]);
  if (!(valor > 0)) return null;
  return { value: valor, date: json.d || null };
}

function fetchJson_(url, options) {
  var requestOptions = options || {};
  requestOptions.muteHttpExceptions = true;
  requestOptions.followRedirects = true;
  if (!requestOptions.timeoutSeconds) requestOptions.timeoutSeconds = 8;
  requestOptions.headers = Object.assign({
    'Accept': 'application/json',
    'User-Agent': 'Satoshi-Ledger-Apps-Script/2.0'
  }, requestOptions.headers || {});
  var response = UrlFetchApp.fetch(url, requestOptions);
  var status = response.getResponseCode();
  var body = response.getContentText();
  if (status < 200 || status >= 300) throw new Error('HTTP ' + status + ' em ' + url.split('?')[0]);
  return JSON.parse(body);
}

/** Busca várias URLs independentes em paralelo (fetchAll). */
function fetchJsonAll_(urls) {
  var requests = urls.map(function (url) {
    return {
      url: url,
      muteHttpExceptions: true,
      followRedirects: true,
      timeoutSeconds: 8,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Satoshi-Ledger-Apps-Script/2.0'
      }
    };
  });
  // 204: timeout/erro de rede do fetchAll vira {ok:false} por URL —
  // lançar aqui tornava inalcançáveis os fallbacks de quem chama
  // (cache vencido, aba Moedas, último câmbio).
  var responses;
  try { responses = UrlFetchApp.fetchAll(requests); }
  catch (eFetchAll) { return urls.map(function () { return { ok: false, error: 'Rede: ' + (eFetchAll && eFetchAll.message ? eFetchAll.message : eFetchAll) }; }); }
  return responses.map(function (response) {
    try {
      var status = response.getResponseCode();
      var body = response.getContentText();
      if (status < 200 || status >= 300) return { ok: false, error: 'HTTP ' + status };
      return { ok: true, data: JSON.parse(body) };
    } catch (e) { return { ok: false, error: 'Resposta inválida' }; }
  });
}

// -----------------------------------------------------------------------------
// POSIÇÃO, HISTÓRICOS E SNAPSHOTS
// -----------------------------------------------------------------------------


/** Data efetiva de ordenação: compra da liquidação Aave vale na data da
 *  venda casada (o BTC só volta à posição comum na liquidação), embora a
 *  linha guarde data/custo do lote. Sem isso, vendas comuns entre o lote
 *  e a liquidação herdavam o PM do BTC travado na Aave. */
function isoDia_(v) {
  var s = String(v === null || v === undefined ? '' : v).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  var d = new Date(s);
  if (!isNaN(d.getTime())) return Utilities.formatDate(d, getTimeZone_(), 'yyyy-MM-dd');
  return s.slice(0, 10);
}
function criadoMs_(v) { var ms = Date.parse(String(v || '')); return isFinite(ms) ? ms : null; }
function dataEfetiva_(item, all) {
  if (normalizeOrigin_(item && item.origin) === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT && cleanNumber_(item.amountUsd) > 0) {
    var inv = String(item.investor || 'Principal');
    var best = '';
    (all || []).forEach(function (x) {
      if (normalizeOrigin_(x.origin) === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT && cleanNumber_(x.amountUsd) < 0 && String(x.investor || 'Principal') === inv && isoDia_(x.date) >= isoDia_(item.date)) {
        var xd = isoDia_(x.date); if (!best || xd < best) best = xd;
      }
    });
    if (best) return best;
  }
  return isoDia_(item && item.date);
}
function cmpCronologico_(all) {
  return function (a, b) {
    var da = dataEfetiva_(a, all), db = dataEfetiva_(b, all);
    if (da !== db) return da.localeCompare(db);
    var ca = criadoMs_(a.createdAt), cb = criadoMs_(b.createdAt);
    if (ca !== null && cb !== null && ca !== cb) return ca - cb;
    // Categoria só desempata mesmo carimbo/legado sem createdAt (D4/79):
    // compra de liquidação registrada depois de uma venda comum do mesmo
    // dia não entra antes dela.
    var pa = (normalizeOrigin_(a.origin) === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT && cleanNumber_(a.amountUsd) > 0) ? 0 : 1;
    var pb = (normalizeOrigin_(b.origin) === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT && cleanNumber_(b.amountUsd) > 0) ? 0 : 1;
    if (pa !== pb) return pa - pb;
    return (Number(a.row) || 0) - (Number(b.row) || 0);
  };
}
var _aaveHistPosCache_ = null;
function aaveHistoryForPosition_() {
  if (!_aaveHistPosCache_) {
    try { _aaveHistPosCache_ = lerHistoricoAave_(); } catch (eHistPos) { _aaveHistPosCache_ = []; }
  }
  return _aaveHistPosCache_;
}

function calculatePosition_(contributions, currentPrice) {
  // 196: ajuste de moedas legado não fragmenta a posição num
  // "investidor" próprio (o delta era clampado a zero na parte dele).
  var _conhecidos196 = investidoresConhecidos196_(contributions || []);
  var _invDe = function (t) { return investidorEfetivo196_(t, _conhecidos196); };
  var _invs = {};
  (contributions || []).forEach(function (t) { _invs[_invDe(t)] = true; });
  var _invKeys = Object.keys(_invs);
  if (_invKeys.length > 1) {
    var _parts = _invKeys.map(function (inv) {
      return calculatePosition_((contributions || []).filter(function (t) { return _invDe(t) === inv; }), currentPrice);
    });
    var _sum = function (k) { return _parts.reduce(function (a, x) { return a + (Number(x[k]) || 0); }, 0); };
    var _qty = _sum('quantityBtc'), _cost = round2_(_sum('costBasisUsd')), _value = round2_(_qty * (Number(currentPrice) || 0));
    var _first = _parts.map(function (x) { return x.firstContributionDate; }).filter(Boolean).sort()[0] || null;
    return {
      quantityBtc: _qty, costBasisUsd: _cost, costBasisBrl: round2_(_sum('costBasisBrl')),
      grossInvestedUsd: round2_(_sum('grossInvestedUsd')), newMoneyInvestedUsd: round2_(_sum('newMoneyInvestedUsd')),
      totalWithdrawnUsd: round2_(_sum('totalWithdrawnUsd')), realizedPnlUsd: round2_(_sum('realizedPnlUsd')),
      marketValueUsd: _value, unrealizedPnlUsd: round2_(_value - _cost), totalPnlUsd: round2_(round2_(_sum('realizedPnlUsd')) + round2_(_value - _cost)),
      netInvestedUsd: round2_(round2_(_sum('grossInvestedUsd')) - round2_(_sum('totalWithdrawnUsd'))), aportadoNovo: round2_(_sum('newMoneyInvestedUsd')),
      averagePrice: _qty > 0 ? _parts.reduce(function (a, x) { return a + (Number(x.averagePrice) || 0) * (Number(x.quantityBtc) || 0); }, 0) / _qty : 0, averagePriceBrl: _qty > 0 ? _parts.reduce(function (a, x) { return a + (Number(x.averagePriceBrl) || 0) * (Number(x.quantityBtc) || 0); }, 0) / _qty : 0,
      unrealizedPnlPct: _cost > 0 ? round2_(_value - _cost) / _cost * 100 : 0, firstContributionDate: _first
    };
  }
  // Ordem cronológica SEMPRE: aporte retroativo precisa entrar antes das vendas
  // que já existiam, mesmo que a linha tenha sido gravada no fim da planilha.
  contributions = (contributions || []).slice().sort(cmpCronologico_(contributions));
  var quantity = 0;
  var costBasis = 0;
  var costBasisBrl = 0;
  // 204: custo exato (sem round2_ por linha) só para o PM — compra
  // sub-centavo em US$ zerava o custo em centavos e o PM virava 0.
  var costBasisExato = 0;
  var costBasisBrlExato = 0;
  var grossInvested = 0;
  var newMoneyInvestedUsd = 0;
  var totalWithdrawn = 0;
  var realizedPnl = 0;
  var firstDate = null;
  // Parcial Aave isolada: a venda entra no fluxo líquido (retirado) e no
  // realizado, sem tocar quantidade/custo/PM da posição comum.
  var partialQty = 0, partialCost = 0;
  // Pool do custo dos lotes devolvidos pela liquidação total: a venda da
  // dívida remove o custo DO LOTE vendido, não o PM misturado da posição
  // (sem isso sobrava custo do BTC vendido e o PM/P&L ficavam errados).
  var settleQty = 0, settleCost = 0, settleCostBrl = 0;
  // O pool é do CICLO da liquidação: compra de liquidação depois de uma
  // venda de liquidação abre pool novo (109).
  var settleSaleSeen = false;
  // Crédito de supply: custo (US$ e R$) do BTC que saiu das movimentações
  // para o colateral. Quando esse BTC volta na liquidação, a compra de
  // liquidação NÃO entra de novo no bruto — esse custo já foi contado na
  // compra original. Sem o crédito, o servidor duplicava o supply no
  // grossInvested/netInvested (a tela já compensava; o servidor, não).
  var supplyCredit = 0, supplyCreditBrl = 0;
  var parcSupplyCost = 0, parcSupplyCostBrl = 0;
  // Consumo de crédito ainda não formado (supply do mesmo dia ordenado
  // depois da parcial): aplicado quando o crédito nasce, sem duplicar.
  var supplyPendingUse = 0, supplyPendingUseBrl = 0;
  var histParciaisUsadas = {};

  contributions.forEach(function (item) {
    // Linhas de ajuste de caixa não são compra/venda de BTC: não afetam posição.
    if (item.isAdjustment || item.origin === CONTRIBUTION_ORIGIN.ADJUSTMENT) return;
    if (normalizeOrigin_(item.origin) === CONTRIBUTION_ORIGIN.AAVE_PARTIAL) {
      var qP = Number(item.quantity) || 0, aP = Number(item.amountUsd) || 0;
      var fxP = cleanNumber_(item.usdBrl) > 0 ? cleanNumber_(item.usdBrl) : ((item.priceBrl && item.priceUsd) ? item.priceBrl / item.priceUsd : 0);
      if (qP > 0 && aP > 0) {
        partialQty += qP; partialCost += round2_(aP);
        if (String(item.originRaw || '').indexOf('#supply') >= 0) { parcSupplyCost += round2_(aP); parcSupplyCostBrl += fxP ? round2_(aP * fxP) : 0; }
      }
      else if (qP < 0 || aP < 0) {
        var soldP = Math.min(Math.abs(qP), Math.max(0, partialQty));
        var removedP = round2_(partialQty > 0 ? (partialCost / partialQty) * soldP : 0);
        realizedPnl += round2_(round2_(Math.abs(aP)) - removedP);
        totalWithdrawn += round2_(Math.abs(aP));
        // A parcela de supply vendida na parcial consome o crédito: sem
        // isso, o crédito cheio compensaria depois um lote NOVO da
        // liquidação total do mesmo ciclo.
        var remSupplyP = 0, remSupplyPBrl = 0;
        if (parcSupplyCost > 0 && partialQty > 0) {
          remSupplyP = round2_(Math.min(removedP, parcSupplyCost * (soldP / partialQty)));
          remSupplyPBrl = round2_(parcSupplyCostBrl * (soldP / partialQty));
        } else {
          // Legada sem #supply: a parte de saldo existente é PROPORCIONAL
          // (custo vendido × próprio/total do ciclo no histórico), nunca o
          // custo próprio inteiro do ciclo nem todo o crédito aberto.
          var invP = String(item.investor || 'Principal');
          var histP = null;
          var histAaveP = aaveHistoryForPosition_();
          for (var hiP = 0; hiP < histAaveP.length; hiP++) {
            var hhP = histAaveP[hiP];
            if (histParciaisUsadas[hhP.row]) continue;
            if (String(hhP.tipo || '') !== 'Parcial' || String(hhP.investor || 'Principal') !== invP || String(hhP.liquidadoEm || '') !== String(item.date || '')) continue;
            if (Math.abs(cleanNumber_(hhP.valorPago) - Math.abs(aP)) < 0.05 || Math.abs(cleanNumber_(hhP.btcVendido) - Math.abs(qP)) < 1e-8) { histP = hhP; break; }
          }
          if (histP) {
            histParciaisUsadas[histP.row] = true;
            var shareOwnP = 0;
            if (cleanNumber_(histP.custoTotal) > 0 && cleanNumber_(histP.custoProprio) > 0) shareOwnP = Math.min(1, cleanNumber_(histP.custoProprio) / cleanNumber_(histP.custoTotal));
            else if (cleanNumber_(histP.btcTotal) > 0 && cleanNumber_(histP.btcProprio) > 0) shareOwnP = Math.min(1, cleanNumber_(histP.btcProprio) / cleanNumber_(histP.btcTotal));
            else if (cleanNumber_(histP.custoTotal) > 0 && supplyCredit > 0) shareOwnP = Math.min(1, supplyCredit / cleanNumber_(histP.custoTotal));
            var baseSoldP = cleanNumber_(histP.custoSold) > 0 ? cleanNumber_(histP.custoSold) : removedP;
            remSupplyP = round2_(Math.min(removedP, baseSoldP * shareOwnP));
            var shareOwnPBrl = shareOwnP;
            if (cleanNumber_(histP.custoTotalBrl) > 0 && cleanNumber_(histP.custoProprioBrl) > 0) shareOwnPBrl = Math.min(1, cleanNumber_(histP.custoProprioBrl) / cleanNumber_(histP.custoTotalBrl));
            var baseSoldPBrl = cleanNumber_(histP.custoSoldBrl) > 0 ? cleanNumber_(histP.custoSoldBrl) : (fxP > 0 ? remSupplyP * fxP : 0);
            remSupplyPBrl = round2_(Math.min(fxP > 0 ? round2_(removedP * fxP) : baseSoldPBrl, baseSoldPBrl * shareOwnPBrl));
          } else if (supplyCredit > 0) {
            remSupplyP = round2_(Math.min(removedP, supplyCredit));
            remSupplyPBrl = supplyCredit > 0 ? round2_(supplyCreditBrl * (remSupplyP / supplyCredit)) : 0;
          }
        }
        var usaCreditoP = Math.min(supplyCredit, remSupplyP);
        supplyCredit = Math.max(0, supplyCredit - usaCreditoP);
        supplyPendingUse += remSupplyP - usaCreditoP;
        var usaCreditoPBrl = Math.min(supplyCreditBrl, remSupplyPBrl);
        supplyCreditBrl = Math.max(0, supplyCreditBrl - usaCreditoPBrl);
        supplyPendingUseBrl += remSupplyPBrl - usaCreditoPBrl;
        parcSupplyCost = Math.max(0, round2_(parcSupplyCost - remSupplyP));
        parcSupplyCostBrl = Math.max(0, round2_(parcSupplyCostBrl - remSupplyPBrl));
        partialQty = Math.max(0, partialQty - soldP);
        partialCost = Math.max(0, round2_(partialCost - removedP));
      }
      return;
    }

    // Ajuste de MOEDA: corrige a quantidade (sats perdidos em taxas, poeira...).
    // NÃO é compra nem venda: o preço médio é preservado e o custo acompanha a
    // quantidade na mesma proporção (senão o ajuste distorceria o PM).
    if (item.isCoinAdjustment || item.origin === CONTRIBUTION_ORIGIN.COIN_ADJUSTMENT) {
      var deltaMoeda = Number(item.quantity) || 0;
      var pmAntes = quantity > 0 ? costBasis / quantity : 0;
      var pmAntesBrl = quantity > 0 ? costBasisBrl / quantity : 0;
      var pmAntesExato = quantity > 0 ? costBasisExato / quantity : 0;
      var pmAntesBrlExato = quantity > 0 ? costBasisBrlExato / quantity : 0;
      var qAntesMoeda = quantity;
      quantity = Math.max(0, quantity + deltaMoeda);
      costBasis = round2_(pmAntes * quantity);
      costBasisBrl = round2_(pmAntesBrl * quantity);
      costBasisExato = pmAntesExato * quantity;
      costBasisBrlExato = pmAntesBrlExato * quantity;
      if (item.isSupplyOut && deltaMoeda < 0) {
        var qSupply = Math.min(Math.abs(deltaMoeda), qAntesMoeda);
        supplyCredit += round2_(pmAntes * qSupply);
        supplyCreditBrl += round2_(pmAntesBrl * qSupply);
        var usaPend = Math.min(supplyCredit, supplyPendingUse);
        supplyCredit -= usaPend; supplyPendingUse -= usaPend;
        var usaPendBrl = Math.min(supplyCreditBrl, supplyPendingUseBrl);
        supplyCreditBrl -= usaPendBrl; supplyPendingUseBrl -= usaPendBrl;
      }
      return;
    }
    var qty = Number(item.quantity) || 0;
    var amount = Number(item.amountUsd) || 0;
    // Câmbio implícito do próprio aporte (Cotação R$ / Cotação $), com fallback.
    var fx = cleanNumber_(item.usdBrl) > 0 ? cleanNumber_(item.usdBrl) : ((item.priceBrl && item.priceUsd) ? item.priceBrl / item.priceUsd : 0);
    if (item.date && !firstDate) firstDate = item.date;
    if (qty > 0 && amount > 0) {
      quantity += qty;
      costBasis += round2_(amount);
      costBasisBrl += fx ? round2_(amount * fx) : 0;
      costBasisExato += amount;
      costBasisBrlExato += fx ? amount * fx : 0;
      var grossAdd = round2_(amount);
      if (normalizeOrigin_(item.origin) === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT) {
        if (settleSaleSeen) { settleQty = 0; settleCost = 0; settleCostBrl = 0; settleSaleSeen = false; }
        settleQty += qty; settleCost += round2_(amount); settleCostBrl += fx ? round2_(amount * fx) : 0;
        // Compra de liquidação: a parcela de supply já estava no bruto
        // (compra original) e não entra de novo. Marcada #supply é exata;
        // #novo entra inteira; sem marca (legado) compensa pelo crédito
        // aberto, com a conversão R$ proporcional à parcela compensada.
        var rawSettle = String(item.originRaw || '');
        if (rawSettle.indexOf('#supply') >= 0) {
          var offSupply = Math.min(supplyCredit, amount);
          var offSupplyBrl = supplyCredit > 0 ? supplyCreditBrl * (offSupply / supplyCredit) : 0;
          supplyCredit = Math.max(0, supplyCredit - offSupply);
          supplyCreditBrl = Math.max(0, supplyCreditBrl - offSupplyBrl);
          grossAdd = 0;
        } else if (rawSettle.indexOf('#novo') < 0 && supplyCredit > 0) {
          var offLegado = Math.min(supplyCredit, amount);
          var offLegadoBrl = supplyCredit > 0 ? supplyCreditBrl * (offLegado / supplyCredit) : 0;
          supplyCredit = Math.max(0, supplyCredit - offLegado);
          supplyCreditBrl = Math.max(0, supplyCreditBrl - offLegadoBrl);
          grossAdd = amount - offLegado;
        }
      }
      grossInvested += grossAdd;
      if (normalizeOrigin_(item.origin) === CONTRIBUTION_ORIGIN.NEW) newMoneyInvestedUsd += round2_(amount);
    } else if (qty < 0 || amount < 0) {
      var soldQty = Math.min(Math.abs(qty), Math.max(0, quantity));
      var proceeds = round2_(Math.abs(amount));
      var averageCostExato = quantity > 0 ? costBasisExato / quantity : 0;
      var averageCostBrlExato = quantity > 0 ? costBasisBrlExato / quantity : 0;
      var averageCost = quantity > 0 ? costBasis / quantity : 0;
      var averageCostBrl = quantity > 0 ? costBasisBrl / quantity : 0;
      var removedCost = round2_(averageCost * soldQty);
      var removedCostBrl = round2_(averageCostBrl * soldQty);
      if (normalizeOrigin_(item.origin) === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT && settleQty > 0) {
        // Venda da liquidação: custo removido = custo do lote (pool), igual
        // à parcial isolada. O restante do pool fica como custo do BTC que
        // voltou à carteira.
        var fromPool = Math.min(soldQty, settleQty);
        var poolRemoved = round2_((settleCost / settleQty) * fromPool);
        var poolRemovedBrl = round2_((settleCostBrl / settleQty) * fromPool);
        // O excedente além do pool sai pelo PM do restante FORA do pool
        // (custo−pool)/(qtd−pool): usar o PM misturado removia custo a
        // mais e zerava o capital com BTC ainda em carteira (135).
        var avgForaPool = quantity > settleQty ? Math.max(0, costBasis - settleCost) / (quantity - settleQty) : averageCost;
        var avgForaPoolBrl = quantity > settleQty ? Math.max(0, costBasisBrl - settleCostBrl) / (quantity - settleQty) : averageCostBrl;
        removedCost = round2_(poolRemoved + round2_(avgForaPool * (soldQty - fromPool)));
        removedCostBrl = round2_(poolRemovedBrl + round2_(avgForaPoolBrl * (soldQty - fromPool)));
        settleQty = Math.max(0, settleQty - fromPool);
        settleCost = Math.max(0, round2_(settleCost - poolRemoved));
        settleCostBrl = Math.max(0, round2_(settleCostBrl - poolRemovedBrl));
        settleSaleSeen = true;
      }
      realizedPnl += round2_(proceeds - removedCost);
      totalWithdrawn += proceeds;
      quantity = Math.max(0, quantity - soldQty);
      costBasis = Math.max(0, round2_(costBasis - removedCost));
      costBasisBrl = Math.max(0, round2_(costBasisBrl - removedCostBrl));
      costBasisExato = Math.max(0, costBasisExato - averageCostExato * soldQty);
      costBasisBrlExato = Math.max(0, costBasisBrlExato - averageCostBrlExato * soldQty);
    }
  });

  costBasis = round2_(costBasis); costBasisBrl = round2_(costBasisBrl);
  grossInvested = round2_(grossInvested); newMoneyInvestedUsd = round2_(newMoneyInvestedUsd); totalWithdrawn = round2_(totalWithdrawn);
  // 201: a quantidade final é a replay em satoshis inteiros do gravado
  // (a mesma do ajuste, posicaoSatsLedger_). A soma em float do loop
  // divergia 1 sat da soma por linha — o cabeçalho mostrava
  // 0,92931107 e o formulário do ajuste 0,92931108 para a mesma
  // posição. Custo/PM seguem do loop (a diferença é sub-centavo).
  if (typeof posicaoSatsLedger_ === 'function') quantity = posicaoSatsLedger_(contributions) / 1e8;
  var marketValue = round2_(quantity * currentPrice);
  var unrealizedPnl = round2_(marketValue - costBasis);
  return {
    quantityBtc: quantity,
    costBasisUsd: costBasis,
    costBasisBrl: costBasisBrl,
    averagePrice: quantity > 0 ? costBasisExato / quantity : 0,
    averagePriceBrl: quantity > 0 ? costBasisBrlExato / quantity : 0,
    marketValueUsd: marketValue,
    grossInvestedUsd: grossInvested,
    newMoneyInvestedUsd: newMoneyInvestedUsd,
    aportadoNovo: newMoneyInvestedUsd,
    totalWithdrawnUsd: totalWithdrawn,
    netInvestedUsd: grossInvested - totalWithdrawn,
    realizedPnlUsd: round2_(realizedPnl),
    unrealizedPnlUsd: unrealizedPnl,
    totalPnlUsd: round2_(round2_(realizedPnl) + unrealizedPnl),
    unrealizedPnlPct: costBasis > 0 ? unrealizedPnl / costBasis * 100 : 0,
    firstContributionDate: firstDate
  };
}

/** Registra no máximo uma linha por dia; se já existir, atualiza. */
/**
 * Insere os dias que faltam no Histórico Diário entre o primeiro aporte e
 * `ateIso` (inclusive dias ANTES da primeira linha atual e buracos internos),
 * usando fechamentos diários históricos do BTC e câmbio PTAX da época —
 * nunca o preço/câmbio de hoje. Também grava o fechamento do último dia do
 * mês anterior ao primeiro aporte (saldo zero, com câmbio na coluna 7) para
 * a rentabilidade do primeiro mês ter base. Devolve quantos dias gravou.
 */
function inserirDiasHistoricosFaltantes_(ss, ateIso, contribsOpt) {
  ss = ss || getSpreadsheet_();
  var sheet = ss.getSheetByName(APP.SHEETS.DAILY) || ensureSheet_(ss, APP.SHEETS.DAILY, APP.HEADERS.DAILY);
  var contribs = contribsOpt || readContributions_(ss);
  if (!contribs.length) return 0;
  var primeiroAporte = contribs.map(function (c) { return String(c.date).slice(0, 10); }).filter(Boolean).sort()[0];
  if (!primeiroAporte) return 0;
  var ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
  var ate = String(ateIso || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ate) || ate > toIsoDate_(ontem)) ate = toIsoDate_(ontem);
  if (ate < primeiroAporte) ate = primeiroAporte;
  var existentes = {};
  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues().forEach(function (r) {
      if (r[0]) existentes[toIsoDate_(r[0])] = true;
    });
  }
  var pa = primeiroAporte.split('-');
  var ultimoDiaMesAnterior = toIsoDate_(new Date(Number(pa[0]), Number(pa[1]) - 1, 0));
  var faltando = [];
  if (!existentes[ultimoDiaMesAnterior]) faltando.push(ultimoDiaMesAnterior);
  for (var d = fromIsoDate_(primeiroAporte); toIsoDate_(d) <= ate; d = new Date(d.getTime() + 86400000)) {
    var isoD = toIsoDate_(d);
    if (!existentes[isoD]) faltando.push(isoD);
    if (faltando.length > 5000) break;
  }
  if (!faltando.length) return 0;
  var inicioBusca = faltando[0] < ultimoDiaMesAnterior ? faltando[0] : ultimoDiaMesAnterior;
  // Perf (182): só os dias faltantes precisam de preço/câmbio — buscar
  // até ontem varria anos de fontes externas por um dia faltante.
  var fimBusca = faltando[faltando.length - 1];
  var fechamentos = {};
  try { fechamentos = buscarFechamentosCache_(inicioBusca, fimBusca).precos || {}; } catch (eF) { fechamentos = {}; }
  // Semente do carry-forward: último preço já gravado até o início da
  // busca. Sem ela, dias antigos sem fechamento da fonte eram pulados e
  // o mensal ficava sem preço (jun/2019–jan/2020).
  var precoSemente = 0;
  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, 6).getValues().forEach(function (r) {
      if (!r[0]) return;
      var dS = toIsoDate_(r[0]), pS = cleanNumber_(r[5]);
      if (pS > 0 && dS <= inicioBusca) precoSemente = pS;
    });
  }
  var fxSerie = {};
  try { fxSerie = completarSerieDolar_(buscarCotacoesDolar_(inicioBusca, fimBusca), inicioBusca, fimBusca) || {}; } catch (eFx) { fxSerie = {}; }
  if (String(sheet.getRange(1, 7).getValue() || '').trim() !== 'Dólar R$') {
    try { sheet.getRange(1, 7).setValue('Dólar R$').setFontWeight('bold'); } catch (eHdr7) {}
  }
  var linhas = [], ultimoPreco = precoSemente, ultimoFx = 0;
  // Mesmo reaproveitamento do rebuild: posição só muda em data de
  // movimentação; sem isso inserir anos de dias era O(dias × aportes).
  var contribsOrdIns = contribs.slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)) || (Number(a.row) || 0) - (Number(b.row) || 0); });
  var datasIns = contribsOrdIns.map(function (c) { return String(c.date).slice(0, 10); });
  var posCacheIns = {};
  var posicaoIns = function (iso) {
    var lo = 0, hi = datasIns.length;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (datasIns[mid] <= iso) lo = mid + 1; else hi = mid; }
    var chave = String(lo);
    if (!posCacheIns[chave]) posCacheIns[chave] = calculatePosition_(contribsOrdIns.slice(0, lo), 0);
    return posCacheIns[chave];
  };
  faltando.forEach(function (iso) {
    var preco = Number(fechamentos[iso]) > 0 ? Number(fechamentos[iso]) : ultimoPreco;
    if (!(preco > 0)) return; // sem fechamento histórico confiável: não inventa
    ultimoPreco = preco;
    var fx = Number(fxSerie[iso]) > 0 ? Number(fxSerie[iso]) : (ultimoFx > 0 ? ultimoFx : cotacaoDolarDoDiaExata_(iso));
    if (fx > 0) ultimoFx = fx;
    var pos = posicaoIns(iso);
    var valorIns = pos.quantityBtc * preco;
    linhas.push([serialMeioDia_(iso), valorIns, fx > 0 ? valorIns * fx : 0, pos.quantityBtc, pos.averagePrice, preco, fx || '']);
  });
  if (!linhas.length) return 0;
  var alvo = sheet.getLastRow() + 1;
  sheet.getRange(alvo, 1, linhas.length, 7).setValues(linhas);
  bumpDiarioVersao_();
  var total = sheet.getLastRow() - 1;
  if (total > 1) sheet.getRange(2, 1, total, 7).sort([{ column: 1, ascending: true }]);
  return linhas.length;
}

/**
 * Completa os dias sem snapshot (antes da primeira linha, buracos internos
 * e depois da última), com preços/câmbio históricos. Sem tocar nas linhas
 * que já existem. Devolve quantos dias gravou.
 */
function preencherBuracosDiarios_(ss, limite) {
  return inserirDiasHistoricosFaltantes_(ss, null);
}

function recordDailySnapshot() {
  return executarJob_('snapshot', 'Histórico diário', recordDailySnapshot_);
}

function recordDailySnapshot_() {
  garantirTriggerHalving_();
  garantirTriggerAaveDebt_();
  garantirTriggerMonitor_();
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var ss = getSpreadsheet_();
    garantirAportesParaHistorico_(ss);
    var sheet = ss.getSheetByName(APP.SHEETS.DAILY) || ensureSheet_(ss, APP.SHEETS.DAILY, APP.HEADERS.DAILY);
    var market = getMarketSnapshot_();
    var contributions = readContributions_(ss);
    var position = calculatePosition_(contributions, market.btcUsd);
    var today = toIsoDate_(new Date());
    var targetRow = sheet.getLastRow() + 1;

    if (sheet.getLastRow() >= 2) {
      var dates = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
      for (var i = dates.length - 1; i >= 0; i--) {
        if (dates[i][0] && toIsoDate_(dates[i][0]) === today) {
          targetRow = i + 2;
          break;
        }
      }
    }

    sheet.getRange(targetRow, 1, 1, 6).setValues([[
      serialMeioDia_(today),
      position.marketValueUsd,
      position.marketValueUsd * market.usdBrl,
      position.quantityBtc,
      position.averagePrice,
      market.btcUsd
    ]]);
    formatDailyRow_(sheet, targetRow);
    bumpDiarioVersao_();
    // Salvaguarda: renormaliza as linhas recentes com a lógica atual (evita "degraus"
    // de versões antigas) SEM varrer todo o histórico — o que cresceria O(n) e poderia
    // estourar o limite de 6 min. O rebuild COMPLETO fica no menu (rebuildHistories /
    // Backup + reconstruir), para quando for preciso reprocessar tudo.
    // Backfill: se o gatilho falhou por dias, completa os buracos (no máximo 30
    // por execução, para não encostar no limite de 6 min do Apps Script).
    var preenchidos = 0;
    try { preenchidos = preencherBuracosDiarios_(ss, 30); } catch (eBackfill) {}

    rebuildRecentDailyUnlocked_(ss, 60);
    // 658: o comparativo tem automação própria (madrugada, card em
    // Automações com retry/alerta) — não roda mais acoplado aqui.
    SpreadsheetApp.flush();
    return { success: true, date: today, diasPreenchidos: preenchidos,
      message: 'Histórico diário registrado' + (preenchidos ? ' (' + plural_(preenchidos, 'dia faltante preenchido', 'dias faltantes preenchidos') + ')' : '') + '.' };
  } finally {
    lock.releaseLock();
  }
}

function formatDailyRow_(sheet, row) {
  sheet.getRange(row, 1).setNumberFormat('dd/MM/yyyy');
  sheet.getRange(row, 2, 1, 2).setNumberFormat('$#,##0.00');
  sheet.getRange(row, 4).setNumberFormat('0.00000000');
  sheet.getRange(row, 5, 1, 2).setNumberFormat('$#,##0.00');
  sheet.getRange(row, 7).setNumberFormat('"R$" #,##0.0000');
  sheet.getRange(row, 1, 1, 7).setFontFamily('Arial').setFontSize(9)
    .setBorder(true, true, true, true, true, true, '#E5E7EB', SpreadsheetApp.BorderStyle.SOLID);
  var average = cleanNumber_(sheet.getRange(row, 5).getValue());
  var price = cleanNumber_(sheet.getRange(row, 6).getValue());
  sheet.getRange(row, 5).setBackground(price > average ? '#D1FAE5' : price < average ? '#FEE2E2' : '#FEF3C7');
}

/**
 * Duplica a aba "Histórico Diário" para uma aba de backup com data/hora no nome.
 * Retorna o nome da aba criada. Usado antes de reprocessar o histórico.
 */
function backupDailyHistory_(ss) {
  ss = ss || getSpreadsheet_();
  var source = ss.getSheetByName(APP.SHEETS.DAILY);
  if (!source) throw new Error('Aba "' + APP.SHEETS.DAILY + '" não encontrada.');
  var stamp = Utilities.formatDate(new Date(), getTimeZone_(), 'yyyy-MM-dd_HH-mm-ss');
  var name = 'BKP Diário ' + stamp;
  // Nome de aba limitado a 100 chars; o nosso é curto, mas garantimos unicidade.
  if (ss.getSheetByName(name)) name = name + '_' + Math.floor(Math.random() * 1000);
  var copy = source.copyTo(ss);
  copy.setName(name);
  // Move o backup para o fim para não atrapalhar a navegação.
  ss.setActiveSheet(copy);
  ss.moveActiveSheet(ss.getNumSheets());
  ss.setActiveSheet(source);
  return name;
}

/** Endpoint de menu: gera backup da aba Diário e só então reconstrói os históricos. */
function backupAndRebuildHistories() {
  var ss = getSpreadsheet_();
  garantirAportesParaHistorico_(ss);
  var backupName = backupDailyHistory_(ss);
  var res = rebuildHistories();
  var msg = 'Backup criado em "' + backupName + '". Históricos reconstruídos (' +
    (res && res.rows != null ? res.rows + ' dias' : 'ok') + '). ' +
    'Confira o dashboard; depois pode excluir a aba de backup.';
  try { ss.toast(msg, 'Satoshi Ledger', 12); } catch (e) {}
  return { success: true, message: msg, backupSheet: backupName };
}

/** Recalcula saldo, quantidade e PM em cada data, preservando preço BTC e câmbio histórico implícito. */
// -----------------------------------------------------------------------------
// COTAÇÃO DO DÓLAR (USD→BRL) POR DATA
// -----------------------------------------------------------------------------
//
// A coluna I da aba "Aportes" guarda o câmbio do dia de cada aporte. Fontes
// públicas gratuitas, sem chave: PTAX do Banco Central (oficial) e Frankfurter
// (Banco Central Europeu) como reserva. Fins de semana e feriados usam a cotação
// do último dia útil anterior.

/** Lado da PTAX pela operação: compra usa a PTAX de compra, venda usa a
 *  PTAX de venda. Prévia e registro leem o MESMO lado — trocar o tipo no
 *  formulário atualiza o câmbio para o lado da nova operação. */
function ladoPtaxOperacao_(tipo) {
  var t = String(tipo || '').toLowerCase();
  return (t === 'sell' || t === 'venda' || t === 'venda' || t === '-1') ? 'venda' : 'compra';
}

/** Série diária USD→BRL com os dois lados: { 'yyyy-mm-dd': {compra, venda} }. */
function buscarCotacoesDolarPar_(inicioIso, fimIso) {
  var out = {};
  var ini = String(inicioIso).slice(0, 10), fim = String(fimIso).slice(0, 10);
  var p = ini.split('-'), f = fim.split('-');
  var br = function (a) { return a[1] + '-' + a[2] + '-' + a[0]; };
  // 198: PTAX e BCE em paralelo (fetchAll) — sequencial, uma fonte
  // lenta segurava o formulário por dezenas de segundos. A PTAX
  // continua preferida; o BCE só entra se a PTAX voltar vazia.
  var urlPtax = 'https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoDolarPeriodo'
    + '(dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)'
    + '?@dataInicial=%27' + br(p) + '%27&@dataFinalCotacao=%27' + br(f) + '%27'
    + '&$format=json&$top=10000';
  var urlBce = 'https://api.frankfurter.app/' + ini + '..' + fim + '?from=USD&to=BRL';
  var respPtax = null, respBce = null;
  try {
    var respsPar = UrlFetchApp.fetchAll([
      { url: urlPtax, muteHttpExceptions: true },
      { url: urlBce, muteHttpExceptions: true }
    ]);
    try { respPtax = JSON.parse(respsPar[0].getContentText()); } catch (eJsonP) { respPtax = null; }
    try { respBce = JSON.parse(respsPar[1].getContentText()); } catch (eJsonB) { respBce = null; }
  } catch (ePar) {
    try { respPtax = fetchJson_(urlPtax); } catch (ePtaxSeq) { console.warn('PTAX (par) indisponível: ' + ePtaxSeq.message); }
  }
  var lerPtaxPar_ = function (resp) {
    var dias = {};
    (resp && resp.value ? resp.value : []).forEach(function (r) {
      var compra = Number(r.cotacaoCompra) || 0;
      var venda = Number(r.cotacaoVenda) || 0;
      var ts = String(r.dataHoraCotacao || '');
      var d = ts.slice(0, 10);
      if (!d || (!(compra > 0) && !(venda > 0))) return;
      var fechamento = /fechamento/i.test(String(r.tipoBoletim || ''));
      var atual = dias[d];
      if (!atual || (fechamento && !atual.fechamento) || (fechamento === atual.fechamento && ts > atual.ts)) {
        dias[d] = { compra: compra > 0 ? compra : venda, venda: venda > 0 ? venda : compra, ts: ts, fechamento: fechamento };
      }
    });
    var limpo = {};
    Object.keys(dias).forEach(function (d) { limpo[d] = { compra: dias[d].compra, venda: dias[d].venda }; });
    return limpo;
  };
  try {
    out = lerPtaxPar_(respPtax);
  } catch (e) {
    console.warn('PTAX (par) indisponível: ' + e.message);
  }
  // 237: PTAX do período vazia (falha transitória do Olinda) não pode
  // cair direto no BCE: tenta de novo o período e o boletim do dia
  // final (CotacaoDolarDia) antes de aceitar a reserva.
  if (!Object.keys(out).length) {
    try { out = lerPtaxPar_(fetchJson_(urlPtax)); } catch (ePtaxRetry) { console.warn('PTAX (par) retry indisponível: ' + ePtaxRetry.message); }
  }
  if (!Object.keys(out).length) {
    try {
      var urlDia = 'https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoDolarDia'
        + '(dataCotacao=@dataCotacao)?@dataCotacao=%27' + br(f) + '%27&$format=json&$top=100';
      out = lerPtaxPar_(fetchJson_(urlDia));
    } catch (ePtaxDia) { console.warn('PTAX (dia) indisponível: ' + ePtaxDia.message); }
  }
  if (Object.keys(out).length) return { dias: out, fonte: 'ptax' };
  try {
    var taxas = (respBce && respBce.rates) ? respBce.rates : {};
    Object.keys(taxas).forEach(function (d) {
      var v = Number(taxas[d].BRL) || 0;
      if (v > 0) out[d] = { compra: v, venda: v };
    });
  } catch (e2) {
    console.warn('Frankfurter (par) indisponível: ' + e2.message);
  }
  return { dias: out, fonte: Object.keys(out).length ? 'bce' : '' };
}

/** Série diária USD→BRL: { 'yyyy-mm-dd': taxa } — só dias úteis. */
function buscarCotacoesDolar_(inicioIso, fimIso) {
  var out = {};
  var ini = String(inicioIso).slice(0, 10), fim = String(fimIso).slice(0, 10);
  var p = ini.split('-'), f = fim.split('-');
  var br = function (a) { return a[1] + '-' + a[2] + '-' + a[0]; };  // MM-DD-YYYY

  // 1) PTAX (Banco Central)
  try {
    var url = 'https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoDolarPeriodo'
      + '(dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)'
      + '?@dataInicial=%27' + br(p) + '%27&@dataFinalCotacao=%27' + br(f) + '%27'
      + '&$format=json&$top=10000';
    var resp = fetchJson_(url);
    // A PTAX publica vários boletins por dia (abertura, intermediários e
    // fechamento) e a ordem do array OData não é garantida: sobrescrever
    // na ordem de chegada fazia a mesma data devolver câmbio diferente
    // entre a busca do formulário e a do salvamento. Vale sempre o
    // boletim de FECHAMENTO; sem ele, o de maior horário do dia.
    var porDia = {};
    (resp && resp.value ? resp.value : []).forEach(function (r) {
      var v = Number(r.cotacaoVenda) || Number(r.cotacaoCompra) || 0;
      var ts = String(r.dataHoraCotacao || '');
      var d = ts.slice(0, 10);
      if (!(v > 0) || !d) return;
      var fechamento = /fechamento/i.test(String(r.tipoBoletim || ''));
      var atual = porDia[d];
      if (!atual || (fechamento && !atual.fechamento) || (fechamento === atual.fechamento && ts > atual.ts)) {
        porDia[d] = { v: v, ts: ts, fechamento: fechamento };
      }
    });
    Object.keys(porDia).forEach(function (d) { out[d] = porDia[d].v; });
  } catch (e) {
    console.warn('PTAX indisponível: ' + e.message);
  }
  if (Object.keys(out).length) return out;

  // 2) Frankfurter (BCE)
  try {
    var r2 = fetchJson_('https://api.frankfurter.app/' + ini + '..' + fim + '?from=USD&to=BRL');
    var taxas = (r2 && r2.rates) ? r2.rates : {};
    Object.keys(taxas).forEach(function (d) {
      var v = Number(taxas[d].BRL) || 0;
      if (v > 0) out[d] = v;
    });
  } catch (e2) {
    console.warn('Frankfurter indisponível: ' + e2.message);
  }
  return out;
}

/** Preenche as datas sem cotação com a do último dia útil anterior (e a primeira para trás). */
function completarSerieDolar_(serie, inicioIso, fimIso) {
  var datas = Object.keys(serie).sort();
  if (!datas.length) return serie;
  // Sem backfill: data anterior à primeira PTAX da janela fica sem câmbio
  // (0) em vez de receber o câmbio de um dia FUTURO.
  var out = {}, ultimo = 0;
  var d = fromIsoDate_(inicioIso);
  var fim = fromIsoDate_(fimIso);
  while (d <= fim) {
    var iso = toIsoDate_(d);
    if (serie[iso]) ultimo = serie[iso];
    out[iso] = ultimo;
    d = new Date(d.getTime() + 86400000);
  }
  return out;
}

/** Cotação do dólar numa data específica (com cache de 6 h). */
function cotacaoDolarDoDia_(iso) {
  iso = String(iso).slice(0, 10);
  var cache = CacheService.getScriptCache();
  var chave = 'fx_' + iso;
  var salvo = cache.get(chave);
  if (salvo) return Number(salvo) || 0;

  // Janela de 15 dias (igual à cotacaoDolarDoDiaInfo_): sábado após um
  // feriadão longo usa o último boletim anterior, nunca o câmbio de hoje.
  var inicio = toIsoDate_(new Date(fromIsoDate_(iso).getTime() - 15 * 86400000));
  var serie = completarSerieDolar_(buscarCotacoesDolar_(inicio, iso), inicio, iso);
  var valor = Number(serie[iso]) || 0;
  if (!(valor > 0)) valor = cotacaoDolarDoDiaExata_(iso);
  if (valor > 0) cache.put(chave, String(valor), 21600);
  return valor;
}

/** Câmbio de uma data com a DATA REAL do boletim usado.
 *  Fins de semana/feriados: último boletim PTAX/BCE até a data (approx=true
 *  quando o boletim é de dia anterior). Nunca usa o câmbio de hoje. */
function cotacaoDolarDoDiaInfo_(iso, lado) {
  iso = String(iso).slice(0, 10);
  lado = lado === 'compra' ? 'compra' : 'venda';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return { fx: 0, fxDate: '', approx: false, lado: lado, fxCompra: 0, fxVenda: 0 };
  var cache = CacheService.getScriptCache();
  // 237: chave nova — entradas antigas podem guardar BCE como
  // "confirmado" (fonte indistinguível) por até 6h.
  var chave = 'fx_info237_' + lado + '_' + iso;
  var salvo = cache.get(chave);
  if (salvo) { try { var j = JSON.parse(salvo); if (j && Number(j.fx) > 0 && j.fonte !== undefined) return j; } catch (eJ) {} }
  // A PTAX não publica boletim em fim de semana e o período terminando em
  // sábado/domingo pode voltar vazio: a busca termina no dia útil anterior
  // (fallback explícito), nunca no câmbio de hoje.
  var alvo = fromIsoDate_(iso);
  while (alvo.getDay() === 0 || alvo.getDay() === 6) alvo = new Date(alvo.getTime() - 86400000);
  var alvoIso = toIsoDate_(alvo);
  var inicio = toIsoDate_(new Date(alvo.getTime() - 15 * 86400000));
  var busca237 = buscarCotacoesDolarPar_(inicio, alvoIso) || {};
  var serie = busca237.dias || {};
  var fonte237 = String(busca237.fonte || '');
  if (!Object.keys(serie).length) {
    var inicioLargo = toIsoDate_(new Date(alvo.getTime() - 45 * 86400000));
    busca237 = buscarCotacoesDolarPar_(inicioLargo, alvoIso) || {};
    serie = busca237.dias || {};
    fonte237 = String(busca237.fonte || '');
  }
  var fxDate = '';
  Object.keys(serie).sort().forEach(function (d) { if (d <= alvoIso && serie[d] && Number(serie[d][lado]) > 0) fxDate = d; });
  var par = fxDate ? serie[fxDate] : null;
  // 235: câmbio de HOJE sem o boletim de fechamento de hoje é
  // PROVISÓRIO (último boletim publicado). Data passada com o último
  // dia útil é a PTAX confirmada daquela data (fim de semana).
  // 237: fonte diferente de PTAX (BCE/spot/histórico) é PROVISÓRIA
  // em qualquer data — só a PTAX da data/lado confirma trade.
  var hojeIso235 = toIsoDate_(new Date());
  var provisorio235 = !!fxDate && (fonte237 !== 'ptax' || (iso === hojeIso235 && fxDate !== iso));
  var info = { fx: par ? Number(par[lado]) : 0, fxDate: fxDate, approx: !!fxDate && fxDate !== iso, provisorio: provisorio235, confirmado: !!fxDate && !provisorio235, fonte: fonte237, lado: lado, fxCompra: par ? Number(par.compra) : 0, fxVenda: par ? Number(par.venda) : 0 };
  // Só guarda se veio de fonte histórica real; nunca cacheia fallback
  // de hoje. Provisório cacheia só 5 min: cachear 6h escondia o
  // fechamento publicado depois (235).
  if (info.fx > 0) cache.put(chave, JSON.stringify(info), provisorio235 ? 300 : 21600);
  return info;
}

/** Câmbio EXATO de uma data (PTAX/BCE), sem cair para o câmbio de hoje. */
function cotacaoDolarDoDiaExata_(iso, lado) {
  return cotacaoDolarDoDiaInfo_(iso, lado).fx;
}

/**
 * Câmbio que será GRAVADO num salvamento: exatamente o confirmado no
 * formulário, quantizado em 4 casas (a precisão da PTAX e a exibida na
 * tela). A PTAX do servidor só entra quando o formulário não trouxe
 * câmbio. Rebuscar outra leitura no salvamento fazia o câmbio gravado
 * divergir do PTAX exibido e o preço em R$ perder a coerência.
 */
function fxSalvamento_(fxInformado, fxDaData, preservarExato) {
  var v = cleanNumber_(fxInformado);
  // PTAX é gravada em 4 casas (131). Manual/salvo/derivado são o fato
  // confirmado: preservar a precisão cheia (B71) — truncar o derivado
  // fazia o preço R$ deixar de fechar na edição de linha legada.
  if (v > 0) return preservarExato ? v : Math.round(v * 10000) / 10000;
  var exata = cleanNumber_(fxDaData);
  return exata > 0 ? Math.round(exata * 10000) / 10000 : 0;
}

/**
 * Troca do câmbio provisório pela PTAX publicada, mantendo os fatos
 * digitados: linha em R$ preserva valor e preço em R$ (valor/preço
 * US$ derivam da PTAX); linha em US$ preserva valor e preço US$
 * (preço R$ deriva). A quantidade BTC nunca muda na troca — só trocar
 * a coluna do câmbio fazia o custo BRL divergir do valor digitado
 * (~0,5%) e a edição seguinte recalculava a quantidade.
 */
function trocarFxProvisorio_(amountUsd, priceUsd, priceBrl, fxAntigo, ptax, currency) {
  var amt = cleanNumber_(amountUsd), pu = cleanNumber_(priceUsd), pb = cleanNumber_(priceBrl);
  var fxOld = cleanNumber_(fxAntigo), fxNew = cleanNumber_(ptax);
  if (!(fxNew > 0)) return { amountUsd: amt, priceUsd: pu, priceBrl: pb, fx: fxOld };
  if (String(currency || 'USD').toUpperCase() === 'BRL' && fxOld > 0) {
    var amtBrl = amt * fxOld;
    var pbFact = pb > 0 ? pb : pu * fxOld;
    return { amountUsd: amtBrl / fxNew, priceUsd: pbFact > 0 ? pbFact / fxNew : pu, priceBrl: pbFact, fx: fxNew };
  }
  return { amountUsd: amt, priceUsd: pu, priceBrl: pu > 0 ? pu * fxNew : pb, fx: fxNew };
}

/** Endpoint do formulário: câmbio da data para compra retroativa. */
function getBtcPriceForDate(dateIso) {
  exigirDonoWeb_();
  var iso = String(dateIso || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return { ok: false, message: 'Data inválida.' };
  // 1) Fechamento externo EXATO da data (fonte pública). O Diário interno
  // pode ter preço velho/errado gravado; confiar nele sem limite de
  // distância devolvia cotação de outro dia (40%+ acima do fechamento).
  var diasEntre = function (a, b) { return Math.round((fromIsoDate_(a).getTime() - fromIsoDate_(b).getTime()) / 86400000); };
  try {
    var ini = toIsoDate_(new Date(fromIsoDate_(iso).getTime() - 4 * 86400000));
    var ext = buscarFechamentosCache_(ini, iso);
    var precos = (ext && ext.precos) || {}, fontes = (ext && ext.fontes) || {};
    if (cleanNumber_(precos[iso]) > 0) return { ok: true, price: cleanNumber_(precos[iso]), date: iso, source: fontes[iso] || 'history' };
    var perto = null;
    Object.keys(precos).forEach(function (k) {
      if (k < iso && cleanNumber_(precos[k]) > 0 && diasEntre(iso, k) <= 3 && (!perto || k > perto.date)) perto = { price: cleanNumber_(precos[k]), date: k, source: fontes[k] || 'history' };
    });
    if (perto) return { ok: true, price: perto.price, date: perto.date, source: perto.source };
  } catch (eF) {}
  // 2) Diário interno só como reserva: data exata ou até 3 dias antes.
  var ss = getSpreadsheet_();
  var best = null;
  (readDailyHistory_(ss) || []).forEach(function (d) {
    var dt = String(d.date || '').slice(0, 10);
    if (dt && dt <= iso && cleanNumber_(d.btcPrice) > 0 && diasEntre(iso, dt) <= 3 && (!best || dt > best.date)) best = { price: cleanNumber_(d.btcPrice), date: dt };
  });
  if (best) return { ok: true, price: best.price, date: best.date, source: 'daily' };
  return { ok: false, message: 'Preço histórico do BTC indisponível para a data.' };
}

/**
 * Endpoint único do formulário retroativo: preço BTC + PTAX da data numa
 * só chamada (antes eram 2 roundtrips e a busca de preço varria o ano).
 */
function getTradeDateQuote(dateIso, tipo) {
  exigirDonoWeb_();
  var iso = String(dateIso || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return { ok: false, message: 'Data inválida.' };
  var preco = getBtcPriceForDate(iso);
  var info = cotacaoDolarDoDiaInfo_(iso, ladoPtaxOperacao_(tipo));
  return {
    ok: !!(preco && preco.ok && cleanNumber_(preco.price) > 0 && info.fx > 0),
    price: preco && preco.ok ? cleanNumber_(preco.price) : 0,
    priceDate: preco && preco.date ? preco.date : iso,
    // 498: `source` é a fonte do PREÇO do BTC. A fonte do câmbio vai
    // em `fonteFx` e a data real do boletim PTAX em `fxRefDate` —
    // o cliente lia `source` como fonte do câmbio, marcava a PTAX
    // de sábado como provisória e a prévia rotulava só a cotação
    // do BTC (12/12) em vez da PTAX de referência (11/12).
    source: preco && preco.source ? preco.source : '',
    fonteFx: String(info.fonte || ''),
    fx: info.fx, fxDate: info.fxDate, fxRefDate: info.fxDate, approx: info.approx, provisorio: !!info.provisorio, confirmado: !!info.confirmado, date: iso,
    lado: info.lado, fxCompra: info.fxCompra, fxVenda: info.fxVenda
  };
}

function getFxForDate(date, tipo) {
  exigirDonoWeb_();
  var iso = String(date || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) throw new Error('Data inválida para buscar o câmbio.');
  var info = cotacaoDolarDoDiaInfo_(iso, ladoPtaxOperacao_(tipo));
  return { ok: info.fx > 0, date: iso, fx: info.fx, fxDate: info.fxDate, fxRefDate: info.fxDate, approx: info.approx, provisorio: !!info.provisorio, confirmado: !!info.confirmado, source: String(info.fonte || ''), fonteFx: String(info.fonte || ''), lado: info.lado, fxCompra: info.fxCompra, fxVenda: info.fxVenda };
}

/** Garante a coluna "Dólar R$" na aba Aportes. */
function ensureDolarColumn_(ss) {
  ss = ss || getSpreadsheet_();
  var sheet = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
  if (!sheet) return;
  if (String(sheet.getRange(1, FX_COLUMN).getValue() || '').trim() !== FX_HEADER) {
    sheet.getRange(1, FX_COLUMN).setValue(FX_HEADER).setFontWeight('bold');
  }
}

/**
 * Preenche a coluna "Dólar R$" dos aportes que estiverem vazios.
 * Use pelo menu: ₿ Satoshi Ledger → Preencher cotação do dólar.
 */
function preencherDolarAportes() {
  var res = preencherDolarAportes_(false);
  try { getSpreadsheet_().toast(res.message, 'Satoshi Ledger', 8); } catch (e) {}
  return res;
}

/** Versão de teste: simula sem gravar. */
function testarPreenchimentoDolar() {
  var r = preencherDolarAportes_(true);
  Logger.log(JSON.stringify({ preenchidos: r.preenchidos, primeira: r.primeira, ultima: r.ultima, exemplo: r.exemplo, message: r.message }, null, 2));
  return r;
}

function preencherDolarAportes_(dryRun) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
  if (!sheet || sheet.getLastRow() < 2) return { success: false, preenchidos: 0, message: 'Nenhum aporte cadastrado.' };
  ensureDolarColumn_(ss);

  var n = sheet.getLastRow() - 1;
  var rows = sheet.getRange(2, 1, n, FX_PROVISIONAL_COLUMN).getValues();
  var vazios = [], primeira = null, ultima = null;
  rows.forEach(function (r, i) {
    if (!r[0]) return;
    if (!cleanNumber_(r[8])) vazios.push(i + 2);
    var d = toIsoDate_(r[0]);
    if (d && (!primeira || d < primeira)) primeira = d;
    if (d && (!ultima || d > ultima)) ultima = d;
  });
  if (!vazios.length) return { success: true, preenchidos: 0, message: 'Todos os aportes já têm a cotação do dólar.' };

  var serie = completarSerieDolar_(buscarCotacoesDolar_(primeira, ultima), primeira, ultima);
  var valores = vazios.map(function (linha) {
    var iso = toIsoDate_(rows[linha - 2][0]);
    var v = Number(serie[iso]) || 0;
    if (!(v > 0)) { try { v = cleanNumber_(getExchangeRate_()) || 0; } catch (e) { v = 0; } }
    return [v];
  });

  if (!dryRun) {
    // grava a coluna inteira de uma vez (1 chamada, em vez de N)
    var coluna = rows.map(function (r) { return [cleanNumber_(r[8]) || 0]; });
    vazios.forEach(function (linha, i) { coluna[linha - 2][0] = valores[i][0]; });
    var rng = sheet.getRange(2, FX_COLUMN, coluna.length, 1);
    rng.setValues(coluna);
    rng.setNumberFormat('"R$" #,##0.0000');
    SpreadsheetApp.flush();
  }
  var exemplo = vazios.length ? [toIsoDate_(rows[vazios[0] - 2][0]), valores[0][0]] : null;
  return {
    success: true,
    preenchidos: vazios.length,
    primeira: primeira,
    ultima: ultima,
    exemplo: exemplo,
    message: (dryRun ? '[TESTE] ' : '') + plural_(vazios.length, 'aporte com a cotação do dólar preenchida', 'aportes com a cotação do dólar preenchida') + '.'
  };
}

// -----------------------------------------------------------------------------
// HISTÓRICO INICIAL DE PREÇOS
// -----------------------------------------------------------------------------
//
// Quem acabou de montar a planilha só tem a aba "Aportes" preenchida. O
// "Histórico Diário" começa vazio e só passa a crescer depois que o gatilho
// diário roda — por isso os gráficos de patrimônio e de preço médio ficam sem
// passado. Esta rotina completa as datas FALTANTES do primeiro aporte até hoje,
// usando o fechamento diário do BTC de uma fonte pública gratuita.
//
// Regras:
//  - nunca sobrescreve linha existente (só adiciona datas que faltam);
//  - roda quantas vezes quiser (idempotente);
//  - se a fonte de preço falhar, usa o preço do próprio aporte mais próximo.

/** ISO (yyyy-MM-dd) a partir de um timestamp UTC — o candle diário é fechado em UTC. */
function isoUtc_(ms) {
  var d = new Date(Number(ms));
  var p = function (v) { return (v < 10 ? '0' : '') + v; };
  return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate());
}

/**
 * Fechamentos diários do BTC entre duas datas ISO: { 'yyyy-mm-dd': close }.
 * Fontes públicas gratuitas, sem chave: Coinbase Exchange (principal) e Kraken
 * (reserva). A Binance responde 451 a partir dos servidores do Google, por isso
 * não é usada.
 */
function buscarFechamentosDiarios_(inicioIso, fimIso) {
  return buscarFechamentosComFonte_(inicioIso, fimIso).precos;
}

/**
 * Fechamentos diários com a fonte de cada data. Bitstamp é a principal
 * (histórico longo, candles validados dentro do período pedido);
 * Coinbase e Kraken preenchem o que faltar. Candle fora do período é
 * descartado: aceitar timestamp fora do intervalo gravava preço de
 * outro dia no Diário.
 */
function buscarFechamentosComFonte_(inicioIso, fimIso) {
  var out = {}, fontes = {};
  var inicio = fromIsoDate_(inicioIso).getTime() - 86400000;
  var fim = fromIsoDate_(fimIso).getTime() + 86400000;
  var aceita = function (tsMs, preco, fonte) {
    var dIso = isoUtc_(tsMs);
    if (!(preco > 0) || dIso < inicioIso || dIso > fimIso || out[dIso]) return;
    out[dIso] = preco; fontes[dIso] = fonte;
  };

  // --- 1) Bitstamp: até 1000 candles por chamada ---
  try {
    var cursorB = inicio, voltasB = 0;
    while (cursorB < fim && voltasB < 10) {
      voltasB++;
      var blocoFimB = Math.min(fim, cursorB + 1000 * 86400000);
      var urlB = 'https://www.bitstamp.net/api/v2/ohlc/btcusd/?step=86400&limit=1000'
        + '&start=' + Math.floor(cursorB / 1000) + '&end=' + Math.floor(blocoFimB / 1000);
      var respB = fetchJson_(urlB);
      var ohlc = respB && respB.data ? respB.data.ohlc : null;
      if (!ohlc || !ohlc.length) break;
      ohlc.forEach(function (k) { aceita(Number(k.timestamp) * 1000, Number(k.close), 'bitstamp'); });
      cursorB = blocoFimB;
    }
  } catch (eB) {
    console.warn('Bitstamp indisponível: ' + eB.message);
  }

  // Cobertura completa do período: os próximos provedores não são
  // chamados (varrer 3 provedores para uma data custava ~37s).
  var cobreTudo = function () {
    var d = fromIsoDate_(inicioIso).getTime(), fimT = fromIsoDate_(fimIso).getTime();
    while (d <= fimT) { if (!out[isoUtc_(d)]) return false; d += 86400000; }
    return true;
  };
  if (cobreTudo()) return { precos: out, fontes: fontes };

  // --- 2) Coinbase: até 300 candles por chamada (preenche faltantes) ---
  try {
    var cursor = inicio, voltas = 0;
    while (cursor < fim && voltas < 20) {
      voltas++;
      var blocoFim = Math.min(fim, cursor + 300 * 86400000);
      var url = 'https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=86400'
        + '&start=' + new Date(cursor).toISOString()
        + '&end=' + new Date(blocoFim).toISOString();
      var data = fetchJson_(url);
      if (!data || !data.length) break;
      data.forEach(function (k) { aceita(Number(k[0]) * 1000, Number(k[4]), 'coinbase'); });
      cursor = blocoFim;
    }
  } catch (e) {
    console.warn('Coinbase indisponível: ' + e.message);
  }
  if (cobreTudo()) return { precos: out, fontes: fontes };

  // --- 3) Kraken: até 720 candles por chamada (só ~2 anos de histórico) ---
  try {
    var since = Math.floor(inicio / 1000) - 86400, voltasK = 0;
    while (voltasK < 8) {
      voltasK++;
      var resp = fetchJson_('https://api.kraken.com/0/public/OHLC?pair=XBTUSD&interval=1440&since=' + since);
      var serie = resp && resp.result ? (resp.result.XXBTZUSD || resp.result.XBTUSD) : null;
      if (!serie || !serie.length) break;
      var ultimo = 0;
      serie.forEach(function (k) {
        aceita(Number(k[0]) * 1000, Number(k[4]), 'kraken');
        ultimo = Number(k[0]);
      });
      if (!ultimo || ultimo <= since) break;
      since = ultimo;
      if (ultimo * 1000 >= fim) break;
    }
  } catch (e) {
    console.warn('Kraken indisponível: ' + e.message);
  }
  return { precos: out, fontes: fontes };
}

/** Fechamentos com cache por ano (6h): evita refetch pesado a cada rebuild. */
function buscarFechamentosCache_(inicioIso, fimIso) {
  var precos = {}, fontes = {};
  // Janela estreita (consulta de uma data): busca só a janela, com cache
  // por janela — varrer o ano inteiro custava ~37s por data retroativa.
  var spanDiasCache = Math.round((fromIsoDate_(fimIso).getTime() - fromIsoDate_(inicioIso).getTime()) / 86400000);
  if (spanDiasCache >= 0 && spanDiasCache <= 31) {
    var cacheW = null;
    try { cacheW = CacheService.getScriptCache(); } catch (eCW) {}
    var chaveW = 'BTC_CLOSES_W_' + inicioIso + '_' + fimIso;
    if (cacheW) {
      try {
        var brutoW = cacheW.get(chaveW);
        if (brutoW) { var parsedW = JSON.parse(brutoW); if (parsedW && parsedW.precos) return { precos: parsedW.precos, fontes: parsedW.fontes || {} }; }
      } catch (eGW) {}
    }
    var buscaW = buscarFechamentosComFonte_(inicioIso, fimIso);
    if (cacheW) { try { cacheW.put(chaveW, JSON.stringify({ precos: buscaW.precos, fontes: buscaW.fontes }), 21600); } catch (ePW) {} }
    return buscaW;
  }
  var anoIni = Number(String(inicioIso).slice(0, 4)), anoFim = Number(String(fimIso).slice(0, 4));
  if (!(anoIni > 0) || !(anoFim >= anoIni)) return { precos: precos, fontes: fontes };
  var cache = null;
  try { cache = CacheService.getScriptCache(); } catch (eC) {}
  for (var ano = anoIni; ano <= anoFim; ano++) {
    var iniAno = ano + '-01-01', fimAno = ano + '-12-31';
    var dados = null;
    var chave = 'BTC_CLOSES_' + ano;
    if (cache) {
      try {
        var bruto = cache.get(chave);
        if (bruto) {
          var parsed = JSON.parse(bruto);
          if (parsed && parsed.precos && (ano < anoFim || String(parsed.ate || '') >= fimIso)) dados = parsed;
        }
      } catch (eGet) {}
    }
    if (!dados) {
      var busca = buscarFechamentosComFonte_(iniAno, fimAno);
      dados = { precos: busca.precos, fontes: busca.fontes, ate: fimIso < fimAno ? fimIso : fimAno };
      if (cache) { try { cache.put(chave, JSON.stringify(dados), 21600); } catch (ePut) {} }
    }
    Object.keys(dados.precos || {}).forEach(function (k) {
      if (k >= inicioIso && k <= fimIso) { precos[k] = dados.precos[k]; fontes[k] = (dados.fontes || {})[k] || 'history'; }
    });
  }
  return { precos: precos, fontes: fontes };
}

/**
 * Completa o Histórico Diário (e o Mensal) do primeiro aporte até hoje.
 * Use pelo menu: ₿ Satoshi Ledger → Carregar histórico de preços (1º uso).
 */
function preencherHistoricoDiario() {
  var resultado = preencherHistoricoDiario_(false);
  try {
    getSpreadsheet_().toast(resultado.message, 'Satoshi Ledger', 8);
  } catch (e) {}
  return resultado;
}

/** Versão de teste: calcula tudo e NÃO escreve na planilha. */
function testarPreenchimentoHistorico() {
  var r = preencherHistoricoDiario_(true);
  Logger.log(JSON.stringify({ adicionados: r.adicionados, primeiraData: r.primeiraData, ultimaData: r.ultimaData, exemplo: r.exemplo, fonte: r.fonte, message: r.message }, null, 2));
  return r;
}

function preencherHistoricoDiario_(dryRun) {
  var ss = getSpreadsheet_();
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var contributions = readContributions_(ss).filter(function (c) { return !c.isAdjustment && !isAaveParcial_(c.origin); });
    if (!contributions.length) {
      return { success: false, adicionados: 0, message: 'Cadastre pelo menos um aporte antes de carregar o histórico.' };
    }

    var sheet = ss.getSheetByName(APP.SHEETS.DAILY) || ensureSheet_(ss, APP.SHEETS.DAILY, APP.HEADERS.DAILY);

    // datas que já existem
    var existentes = {};
    if (sheet.getLastRow() > 1) {
      sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues().forEach(function (r) {
        if (r[0]) existentes[toIsoDate_(r[0])] = true;
      });
    }

    var inicioIso = contributions[0].date;
    var hojeIso = toIsoDate_(new Date());

    // datas faltantes (na ordem)
    var faltantes = [];
    for (var d = fromIsoDate_(inicioIso); toIsoDate_(d) <= hojeIso; d = new Date(d.getTime() + 86400000)) {
      var iso = toIsoDate_(d);
      if (!existentes[iso]) faltantes.push(iso);
      if (faltantes.length > 4000) break;   // trava de segurança
    }
    if (!faltantes.length) {
      return { success: true, adicionados: 0, message: 'O histórico já está completo — nada a fazer.' };
    }

    // preços: API pública; se falhar, cai para os preços dos próprios aportes
    var precos = {};
    var fonte = 'binance';
    try { precos = buscarFechamentosDiarios_(inicioIso, hojeIso); } catch (e) { precos = {}; }
    var porAporte = {};
    contributions.forEach(function (c) { if (!isAaveParcial_(c.origin) && !c.isAdjustment && c.priceUsd > 0) porAporte[c.date] = c.priceUsd; });
    if (!Object.keys(precos).length) fonte = 'aportes';

    var fxSerieHist = {};
    try { fxSerieHist = completarSerieDolar_(buscarCotacoesDolar_(inicioIso, hojeIso), inicioIso, hojeIso) || {}; } catch (eFxH) { fxSerieHist = {}; }
    var fx = 0;

    // posição incremental (O(dias + aportes))
    var ordenados = contributions.slice().sort(function (a, b) { return a.date.localeCompare(b.date); });
    var idx = 0, qtd = 0, custo = 0, ultimoPreco = 0;
    var linhas = [];
    var faltantesSet = {};
    faltantes.forEach(function (iso) { faltantesSet[iso] = true; });

    for (var dia = fromIsoDate_(inicioIso); ; dia = new Date(dia.getTime() + 86400000)) {
      var isoDia = toIsoDate_(dia);
      if (isoDia > hojeIso) break;

      // aplica aportes do dia
      while (idx < ordenados.length && ordenados[idx].date <= isoDia) {
        var c = ordenados[idx];
        var q = Number(c.quantity) || 0;
        var v = Number(c.amountUsd) || 0;
        if (c.isCoinAdjustment) {
          var pmAjuste = qtd > 0 ? custo / qtd : 0;
          qtd = Math.max(0, qtd + q);
          custo = pmAjuste * qtd;
        } else if (q > 0 && v > 0) {
          qtd += q; custo += v;
        } else if (q < 0 || v < 0) {
          var vendido = Math.min(Math.abs(q), qtd);
          var pm = qtd > 0 ? custo / qtd : 0;
          qtd = Math.max(0, qtd - vendido);
          custo = Math.max(0, custo - pm * vendido);
        }
        if (c.priceUsd > 0) ultimoPreco = Number(c.priceUsd);
        idx++;
      }

      var preco = precos[isoDia];
      if (!(preco > 0)) preco = porAporte[isoDia];
      if (!(preco > 0)) preco = ultimoPreco;
      if (!(preco > 0)) continue;   // sem preço nenhum: pula o dia
      ultimoPreco = preco;

      if (Number(fxSerieHist[isoDia]) > 0) fx = Number(fxSerieHist[isoDia]);
      if (faltantesSet[isoDia]) {
        var valor = qtd * preco;
        linhas.push([serialMeioDia_(isoDia), valor, valor * fx, qtd, qtd > 0 ? custo / qtd : 0, preco, fx || '']);
      }
    }

    if (!linhas.length) {
      return { success: false, adicionados: 0, message: 'Não foi possível obter preços para preencher o histórico.' };
    }

    if (!dryRun) {
      if (String(sheet.getRange(1, 7).getValue() || '').trim() !== 'Dólar R$') {
        try { sheet.getRange(1, 7).setValue('Dólar R$').setFontWeight('bold'); } catch (eHdr7b) {}
      }
      var alvo = sheet.getLastRow() + 1;
      sheet.getRange(alvo, 1, linhas.length, 7).setValues(linhas);
      bumpDiarioVersao_();
      // formata o bloco inteiro de uma vez (rápido) e colore a coluna do PM
      var rng = sheet.getRange(alvo, 1, linhas.length, 6);
      rng.setFontFamily('Arial').setFontSize(9)
        .setBorder(true, true, true, true, true, true, '#E5E7EB', SpreadsheetApp.BorderStyle.SOLID);
      sheet.getRange(alvo, 1, linhas.length, 1).setNumberFormat('dd/MM/yyyy');
      sheet.getRange(alvo, 2, linhas.length, 2).setNumberFormat('$#,##0.00');
      sheet.getRange(alvo, 4, linhas.length, 1).setNumberFormat('0.00000000');
      sheet.getRange(alvo, 5, linhas.length, 2).setNumberFormat('$#,##0.00');
      // mantém a aba ordenada por data
      var total = sheet.getLastRow() - 1;
      if (total > 1) sheet.getRange(2, 1, total, 7).sort([{ column: 1, ascending: true }]);
      rebuildMonthlyHistory_(ss);
      SpreadsheetApp.flush();
    }

    var msg = (dryRun ? '[TESTE] ' : '') + plural_(linhas.length, 'dia adicionado', 'dias adicionados') + ' ao Histórico Diário'
      + (dryRun ? '' : ' e resumo mensal recalculado')
      + ' · preços: ' + (fonte === 'binance' ? 'fechamento diário (fonte pública)' : 'seus próprios aportes');
    return {
      success: true,
      adicionados: linhas.length,
      primeiraData: faltantes[0],
      ultimaData: faltantes[faltantes.length - 1],
      fonte: fonte,
      exemplo: linhas[linhas.length - 1],
      message: msg
    };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

function rebuildHistories() {
  var ss = getSpreadsheet_();
  garantirAportesParaHistorico_(ss);
  var dailySheet = ss.getSheetByName(APP.SHEETS.DAILY);
  if (!dailySheet || dailySheet.getLastRow() < 2) {
    return recordDailySnapshot();
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var contributions = readContributions_(ss);
    var values = dailySheet.getRange(2, 1, dailySheet.getLastRow() - 1, 6).getValues();
    var output = [];

    values.forEach(function (row) {
      if (!row[0]) return;
      var date = toIsoDate_(row[0]);
      var price = cleanNumber_(row[5]);
      if (!price) return;
      var existingUsd = cleanNumber_(row[1]);
      var existingBrl = cleanNumber_(row[2]);
      var impliedFx = existingUsd > 0 && existingBrl > 0 ? existingBrl / existingUsd : 0;
      var state = calculatePosition_(contributions.filter(function (c) { return c.date <= date; }), price);
      var fx = impliedFx || getExchangeRate_();
      output.push([serialMeioDia_(date), state.marketValueUsd, state.marketValueUsd * fx, state.quantityBtc, state.averagePrice, price]);
    });

    output.sort(function (a, b) { return a[0] - b[0]; });
    if (dailySheet.getLastRow() > 1) dailySheet.getRange(2, 1, dailySheet.getLastRow() - 1, 6).clearContent();
    if (output.length) dailySheet.getRange(2, 1, output.length, 6).setValues(output);
    rebuildMonthlyHistory_(ss);
    formatSheets_(ss);
    SpreadsheetApp.flush();
    return { success: true, message: 'Históricos reconstruídos.', rows: output.length };
  } finally {
    lock.releaseLock();
  }
}

function rebuildMonthlyHistory_(ss, contributionsOpt) {
  var monthlySheet = ss.getSheetByName(APP.SHEETS.MONTHLY) || ensureSheet_(ss, APP.SHEETS.MONTHLY, APP.HEADERS.MONTHLY);
  var daily = readDailyHistory_(ss);
  // Perf (182): quem já leu as movimentações passa a lista pronta.
  var contributions = contributionsOpt || readContributions_(ss);
  var analytics = buildMonthlyAnalytics_(daily, contributions);
  var rows = analytics.map(function (item) {
    // Coluna "Mês" gravada como string M/yy (ex.: 10/26), mesmo formato da geração
    // legada (gravarHistoricoMensal), para a aba não misturar datas e strings.
    return [monthLabel_(item.month), item.startUsd, item.endUsd, item.startBrl, item.endBrl, item.netFlowUsd];
  });

  var mensalLinhasAntes = Math.max(0, monthlySheet.getLastRow() - 1);
  if (monthlySheet.getLastRow() > 1) monthlySheet.getRange(2, 1, monthlySheet.getLastRow() - 1, 6).clearContent();
  if (rows.length) monthlySheet.getRange(2, 1, rows.length, 6).setValues(rows);
  // Sem isso a aba ficava com a última linha "crua" (sem moeda/negrito/zebra).
  // Perf (182): cabeçalho/larguras já aplicados não são refeitos a cada
  // salvamento; com o mesmo nº de linhas, formatos/zebra persistem nas
  // células e nem o corpo precisa ser refeito.
  var mensalCabecalhoOk = mensalLinhasAntes > 0 && String(monthlySheet.getRange(1, 1).getValue() || '').trim() !== '';
  if (!(mensalCabecalhoOk && rows.length === mensalLinhasAntes)) {
    applySheetStandard_(monthlySheet, Object.assign({}, MONTHLY_FORMAT, { somenteCorpo: mensalCabecalhoOk }));
  }
}

var MONTHLY_FORMAT = {
  columns: 6,
  formats: [
    { col: 1, fmt: 'M/yy' },
    { col: 2, fmt: '$#,##0.00;-$#,##0.00' },
    { col: 3, fmt: '$#,##0.00;-$#,##0.00' },
    { col: 4, fmt: '"R$" #,##0.00;-"R$" #,##0.00' },
    { col: 5, fmt: '"R$" #,##0.00;-"R$" #,##0.00' },
    { col: 6, fmt: '$#,##0.00;-$#,##0.00' }
  ],
  widths: [78, 128, 128, 136, 136, 128]
};

/** Padroniza todas as abas de uma vez (formato + IRPF espelhando Aportes). */
function padronizarPlanilha() {
  var ss = getSpreadsheet_();
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    rebuildMonthlyHistory_(ss);
    rebuildIrpfSheet_(ss);
    formatSheets_(ss);
    SpreadsheetApp.flush();
    return { success: true, message: 'Abas padronizadas: Aportes, IRPF, Histórico Diário, Mensal, Execuções, Aave Dívida e Aave Histórico.' };
  } finally {
    lock.releaseLock();
  }
}

function buildMonthlyAnalytics_(daily, contributions) {
  if (!daily || !daily.length) return [];
  var groups = {};
  daily.forEach(function (row) {
    var month = row.date.slice(0, 7);
    if (!groups[month]) groups[month] = [];
    groups[month].push(row);
  });

  var months = Object.keys(groups).sort();
  var previousEndUsd = null;
  var previousEndBrl = null;
  var previousPrice = 0;
  var previousFx = 0;
  return months.map(function (month) {
    var rows = groups[month].sort(function (a, b) { return a.date.localeCompare(b.date); });
    var first = rows[0];
    var last = rows[rows.length - 1];
    // Fluxo mensal considera apenas dinheiro NOVO. Ajustes de caixa e aportes
    // pagos com o caixa (capital reciclado, já contabilizado na venda que abasteceu
    // o caixa) NÃO são fluxo novo e ficam de fora do Modified Dietz / aporte-resgate.
    // 204: Caixa/Especial só excluem COMPRAS (capital reciclado); venda
    // comum legada com essa origem continua sendo venda no fluxo.
    var flows = contributions.filter(function (item) {
      var o = normalizeOrigin_(item.origin);
      var caixaCompra = (o === CONTRIBUTION_ORIGIN.CASH || o === CONTRIBUTION_ORIGIN.CASH_SPECIAL) && cleanNumber_(item.amountUsd) > 0;
      return item.date.slice(0, 7) === month && !item.isAdjustment && !item.isCoinAdjustment && !caixaCompra && o !== CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT && o !== CONTRIBUTION_ORIGIN.AAVE_PARTIAL;
    });
    var netFlowExternal = flows.reduce(function (sum, item) { return sum + item.amountUsd; }, 0);
    // Receita de venda Aave (parcial/total) entra no fluxo líquido do mês
    // como resgate; a compra fictícia/residual Aave não é aporte externo.
    var aaveSellFlow = contributions.filter(function (item) {
      var o = normalizeOrigin_(item.origin);
      return item.date.slice(0, 7) === month && (o === CONTRIBUTION_ORIGIN.AAVE_PARTIAL || o === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT) && cleanNumber_(item.amountUsd) < 0;
    }).reduce(function (sum, item) { return sum + cleanNumber_(item.amountUsd); }, 0);
    var netFlow = netFlowExternal + aaveSellFlow;
    var specialFlow = contributions.filter(function (item) {
      return item.date.slice(0, 7) === month && !item.isAdjustment && !item.isCoinAdjustment && normalizeOrigin_(item.origin) === CONTRIBUTION_ORIGIN.CASH_SPECIAL && cleanNumber_(item.amountUsd) > 0;
    }).reduce(function (sum, item) { return sum + item.amountUsd; }, 0);
    var initialFlows = contributions.filter(function (item) {
      var o = normalizeOrigin_(item.origin);
      var caixaCompraI = (o === CONTRIBUTION_ORIGIN.CASH || o === CONTRIBUTION_ORIGIN.CASH_SPECIAL) && cleanNumber_(item.amountUsd) > 0;
      return item.date <= first.date && !item.isAdjustment && !item.isCoinAdjustment && !caixaCompraI && o !== CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT && o !== CONTRIBUTION_ORIGIN.AAVE_PARTIAL;
    }).reduce(function (sum, item) { return sum + item.amountUsd; }, 0);
    var firstFx = first.balanceUsd > 0 ? first.balanceBrl / first.balanceUsd : 0;
    var startUsd = previousEndUsd === null ? Math.max(0, first.balanceUsd - initialFlows) : previousEndUsd;
    var startBrl = previousEndBrl === null ? Math.max(0, first.balanceBrl - initialFlows * firstFx) : previousEndBrl;
    var dietz = calculateModifiedDietz_(startUsd, last.balanceUsd, flows, month);
    // Retorno do mês = fechamento do mês anterior → fechamento deste mês
    // (preços históricos do Diário), igual à tela. Sem mês anterior, usa o
    // primeiro preço do mês só se ele for o dia 01; senão, o Dietz.
    var p0 = previousPrice > 0 ? previousPrice : (String(first.date).slice(8, 10) === '01' ? cleanNumber_(first.btcPrice) : 0);
    var p1 = cleanNumber_(last.btcPrice);
    var ret = (p0 > 0 && p1 > 0) ? ((p1 / p0) - 1) * 100 : dietz;
    var fx1M = cleanNumber_(last.fx) > 0 ? cleanNumber_(last.fx) : (last.balanceUsd > 0 ? last.balanceBrl / last.balanceUsd : 0);
    // Sem câmbio histórico numa das pontas, retBrl é null (148):
    // nunca o retorno USD disfarçado de BRL.
    var retBrl = (p0 > 0 && p1 > 0 && previousFx > 0 && fx1M > 0) ? (((p1 * fx1M) / (p0 * previousFx)) - 1) * 100 : null;
    previousEndUsd = last.balanceUsd;
    previousEndBrl = last.balanceBrl;
    previousPrice = p1;
    previousFx = fx1M > 0 ? fx1M : previousFx;
    return {
      month: month,
      startUsd: startUsd,
      endUsd: last.balanceUsd,
      startBrl: startBrl,
      endBrl: last.balanceBrl,
      netFlowUsd: netFlow,
      specialFlowUsd: specialFlow,
      // 204: nomes explícitos — fiscal (só Aave marcada) × fluxo (toda Aave).
      aaveSalesFiscalUsd: contributions.filter(function (item) { var o = normalizeOrigin_(item.origin); return String(item.date).slice(0,7) === month && item.irpf && (o === CONTRIBUTION_ORIGIN.AAVE_PARTIAL || o === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT) && cleanNumber_(item.amountUsd) < 0; }).reduce(function (s,item){return s+Math.abs(cleanNumber_(item.amountUsd));},0),
      aaveSalesFluxoUsd: Math.abs(aaveSellFlow),
      ret: ret,
      retBrl: retBrl,
      modifiedDietz: dietz,
      // P&L de mercado usa só fluxos externos: a receita Aave paga dívida
      // interna e o saldo do Diário não inclui a equity Aave.
      pnlExFlowsUsd: last.balanceUsd - startUsd - netFlowExternal
    };
  });
}

function calculateModifiedDietz_(startValue, endValue, flows, month) {
  var parts = month.split('-');
  var start = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
  var end = new Date(Number(parts[0]), Number(parts[1]), 0);
  var totalDays = Math.max(1, (end - start) / 86400000 + 1);
  var netFlow = 0;
  var weightedFlow = 0;
  flows.forEach(function (flow) {
    var date = fromIsoDate_(flow.date);
    var amount = Number(flow.amountUsd) || 0;
    var elapsed = Math.max(0, Math.min(totalDays, (date - start) / 86400000));
    var weight = (totalDays - elapsed) / totalDays;
    netFlow += amount;
    weightedFlow += amount * weight;
  });
  var denominator = startValue + weightedFlow;
  if (!denominator) return null;
  return (endValue - startValue - netFlow) / denominator * 100;
}

// -----------------------------------------------------------------------------
// CRUD DE APORTES
// -----------------------------------------------------------------------------

function addContribution(payload) {
  exigirDonoWeb_();
  return saveContribution_(payload, null);
}

function updateContribution(payload) {
  exigirDonoWeb_();
  if (!payload || !payload.row || Number(payload.row) < 2) throw new Error('Linha inválida.');
  return saveContribution_(payload, Number(payload.row));
}

// Compatibilidade com o dashboard anterior.
function addAporte(payload) { return addContribution(normalizeLegacyPayload_(payload)); }
function updateAporte(payload) { return updateContribution(normalizeLegacyPayload_(payload)); }
function deleteAporte(row) {
  exigirDonoWeb_(); return deleteContribution(row); }

function normalizeLegacyPayload_(payload) {
  payload = payload || {};
  return {
    row: payload.row,
    date: payload.date || payload.data,
    type: payload.type || payload.tipo,
    currency: payload.currency || payload.moeda,
    price: payload.price || payload.cotacao,
    amount: payload.amount || payload.valor,
    investor: payload.investor || payload.investidor,
    origin: payload.origin || payload.origem,
    special: payload.special,
    irpf: payload.irpf !== undefined ? payload.irpf : payload.reportar,
    requestId: payload.requestId,
    expected: payload.expected,
    fx: payload.fx !== undefined ? payload.fx : (payload.dolar !== undefined ? payload.dolar : payload.cambio),
    // Preserva a decisão do formulário: manual vence a busca automática da data.
    fxSource: payload.fxSource,
    fxManual: payload.fxManual,
    // 234: campos de edição não podem cair na normalização — sem
    // preserveQuantity o servidor recalculava a quantidade de
    // valor÷cotação na troca de data (BRL e USD), divergindo da
    // prévia e da regra 211.
    preserveQuantity: payload.preserveQuantity,
    semAlteracao: payload.semAlteracao,
    clampToBalance: payload.clampToBalance,
    fxBulletin: payload.fxBulletin,
    fxFonteAnterior: payload.fxFonteAnterior,
    fxProvisional: payload.fxProvisional,
    baseDataVersion: payload.baseDataVersion
  };
}

/** Bloqueia alterações no ledger enquanto houver liquidação Aave pendente. */
function exigirSemPendenteAave_() {
  var props = props_();
  if (props.getProperty('AAVE_SETTLEMENT_PENDING') || props.getProperty('AAVE_PARTIAL_PENDING')) {
    throw new Error('Há uma liquidação Aave pendente. Cancele ou conclua antes de alterar as movimentações.');
  }
}

function saveContribution_(payload, rowNumber) {
  exigirSemPendenteAave_();
  payload = normalizeLegacyPayload_(payload);
  validateContributionPayload_(payload);
  var _ps0 = Date.now(); var _perfSave = {}; var _psm = _ps0;
  var _pmark = function (nome) { var a = Date.now(); _perfSave[nome] = a - _psm; _psm = a; };
  var requestId = String(payload.requestId || '').slice(0, 100);
  var requestHash = JSON.stringify({row:payload.row||'',date:payload.date||'',type:payload.type||'',currency:payload.currency||'',price:payload.price||'',amount:payload.amount||'',investor:payload.investor||'',origin:payload.origin||'',special:!!payload.special,irpf:!!payload.irpf,fx:payload.fx||'',fxSource:String(payload.fxSource||''),fxManual:payload.fxManual===true,preserveQuantity:payload.preserveQuantity||'',semAlteracao:payload.semAlteracao===true,fxBulletin:String(payload.fxBulletin||'')});
  // 200: duplo envio/retry espera o status da operação em vez de
  // estourar no lock — ao concluir a primeira, o duplicado recebe o
  // resultado já gravado, sem duplicar e sem tela de falha.
  var travaSave = aguardarLockLedger_(requestId, requestHash, rowNumber ? 'editar' : 'criar');
  if (travaSave.jaConcluida) {
    var opSaveOk = travaSave.jaConcluida;
    if (opSaveOk.hash && opSaveOk.hash !== requestHash) throw new Error('Esta solicitação já foi concluída com outros valores. Recarregue a página e tente novamente.');
    return { success: true, jaConcluida: true, message: opSaveOk.message || 'Movimentação registrada.', savedRow: opSaveOk.savedRow, savedQuantity: opSaveOk.savedQuantity, generatedAt: new Date().toISOString(), dataVersion: dadosVersao_() };
  }
  var lock = travaSave.lock;
  _pmark('lock');
  var reqCache = CacheService.getScriptCache();
  try {
    // 198: operação já concluída com este opId devolve o resumo sem
    // reexecutar — retry após NetworkError nunca duplica.
    if (requestId) {
      var opAnterior = lerStatusLedgerOp_(requestId);
      if (opAnterior && opAnterior.estado === 'ok') {
        if (opAnterior.hash && opAnterior.hash !== requestHash) throw new Error('Esta solicitação já foi concluída com outros valores. Recarregue a página e tente novamente.');
        return { success: true, jaConcluida: true, message: opAnterior.message || 'Movimentação registrada.', savedRow: opAnterior.savedRow, savedQuantity: opAnterior.savedQuantity, generatedAt: new Date().toISOString(), dataVersion: dadosVersao_() };
      }
    }
    if (requestId) {
      try {
        var jaFeita = reqCache.get('contrib_req_' + escopoCache597_() + '_' + requestId);
        if (jaFeita) {
          var anterior = JSON.parse(jaFeita);
          if (anterior._hash && anterior._hash !== requestHash) throw new Error('Esta solicitação já foi concluída com outros valores. Recarregue a página e tente novamente.');
          return anterior;
        }
      } catch (eReq) { if (eReq && /já foi concluída/.test(eReq.message)) throw eReq; }
    }
    conferirVersaoDataset224_(payload.baseDataVersion);
    var ss = getSpreadsheet_();
    var sheet = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
    if (!sheet) throw new Error('Aba "Aportes" não encontrada. Execute setupProject().');
    if (String(sheet.getRange(1, NOTE_COLUMN).getValue() || '').trim() !== 'Observação') sheet.getRange(1, NOTE_COLUMN).setValue('Observação').setFontWeight('bold');
    if (String(sheet.getRange(1, CURRENCY_COLUMN).getValue() || '').trim() !== 'Moeda') sheet.getRange(1, CURRENCY_COLUMN).setValue('Moeda').setFontWeight('bold');
    if (rowNumber && rowNumber > sheet.getLastRow()) throw new Error('Registro não encontrado.');

    var market = getMarketSnapshot_();
    var currency = String(payload.currency || 'USD').toUpperCase();
    var type = String(payload.type || 'buy').toLowerCase();
    var priceParse = parseNumberInput_(payload.price);
    if (!priceParse.ok) throw new Error('Cotação: ' + priceParse.error);
    var amountParse = parseNumberInput_(payload.amount);
    if (!amountParse.ok) throw new Error('Valor: ' + amountParse.error);
    var enteredPrice = priceParse.value;
    var enteredAmount = amountParse.value;
    // Câmbio do DIA do aporte, não o de hoje: compra retroativa em BRL precisa
    // do dólar daquela data para o custo em USD ficar correto.
    // Câmbio explícito do formulário (editável) tem prioridade. Sem ele,
    // busca o dólar da data; o valor usado é gravado na coluna "Dólar R$".
    var fxParse = parseFxInput_(payload.fx);
    if (!fxParse.ok && !fxParse.empty) throw new Error('Câmbio: ' + fxParse.error);
    var dolarInformado = fxParse.ok ? fxParse.value : 0;
    var hojeIsoFx = toIsoDate_(new Date());
    var retroativoFx = String(payload.date) < hojeIsoFx;
    // O câmbio gravado é EXATAMENTE o confirmado no formulário (PTAX da
    // data exibido na tela, ou o manual digitado), quantizado em 4 casas.
    // A PTAX do servidor só entra quando o formulário não trouxe câmbio;
    // rebuscar outra leitura aqui gravava um câmbio diferente do exibido.
    var dolarDia;
    var ladoSave = ladoPtaxOperacao_(type);
    var fxProvisionalSave = false;
    // 238: proveniência final do câmbio gravado — PTAX quando o
    // servidor confirmou a PTAX da data/lado; manual quando digitado;
    // 'saved' preserva a fonte anterior da linha; resto = registrado.
    var fxFonteFinal238 = 'registrado';
    var fxFonteSave = String(payload.fxSource || '');
    var fxManualSave = payload.fxManual === true || fxFonteSave === 'manual';
    if (retroativoFx) {
      // 235: só grava câmbio CONFIRMADO (PTAX da data, manual ou salvo
      // da linha). O fallback do histórico diário ('history') é
      // provisório: o servidor tenta de novo a PTAX confirmada
      // (PTAX+BCE); sem confirmação, nada grava.
      // 237/238: 'date' do cliente não basta — o servidor confere a
      // PTAX da data/lado abaixo e grava ela com fonte PTAX.
      var fxConfirmadoRetro = fxManualSave || fxFonteSave === 'saved';
      if (fxConfirmadoRetro && dolarInformado > 0) {
        dolarDia = fxSalvamento_(dolarInformado, 0, fxManualSave || fxFonteSave === 'saved');
        fxFonteFinal238 = fxManualSave ? 'manual' : (String(payload.fxFonteAnterior || '') === 'ptax' ? 'ptax' : (String(payload.fxFonteAnterior || '') === 'manual' ? 'manual' : 'registrado'));
      } else {
        var fxRetry235 = cotacaoDolarDoDiaInfo_(String(payload.date), ladoSave);
        if (cleanNumber_(fxRetry235.fx) > 0 && fxRetry235.provisorio !== true && String(fxRetry235.fonte || '') === 'ptax') {
          dolarDia = fxSalvamento_(cleanNumber_(fxRetry235.fx), 0, false);
          fxFonteFinal238 = 'ptax';
        } else {
          throw new Error('Câmbio provisório da data ' + dataBr_(payload.date) + ': a PTAX confirmada ainda não foi obtida. Aguarde a confirmação ou informe o câmbio manualmente para salvar. Nada foi salvo.');
        }
      }
    } else {
      // Hoje grava a PTAX do servidor (mesma fonte das datas passadas):
      // o spot que a prévia antiga semeava na abertura nunca vira o
      // câmbio gravado. Antes do boletim de fechamento, o último
      // boletim entra como PROVISÓRIO (selo + troca posterior coerente).
      var fxInfoSave = null;
      if (fxManualSave) {
        dolarDia = fxSalvamento_(dolarInformado, 0, true);
        fxProvisionalSave = false;
        fxFonteFinal238 = 'manual';
      } else if (fxFonteSave === 'saved' && dolarInformado > 0) {
        // Edição: o câmbio salvo da linha é o fato (edição sem alteração
        // não troca o câmbio por uma leitura nova da PTAX).
        dolarDia = fxSalvamento_(dolarInformado, 0, true);
        fxProvisionalSave = payload.fxProvisional === true;
        fxFonteFinal238 = String(payload.fxFonteAnterior || '') === 'ptax' ? 'ptax' : (String(payload.fxFonteAnterior || '') === 'manual' ? 'manual' : 'registrado');
      } else if ((fxFonteSave === 'date' || fxFonteSave === 'history') && dolarInformado > 0) {
        // 189: o câmbio confirmado exibido na prévia é o gravado —
        // rebuscar a PTAX aqui podia trocar o boletim entre prévia e
        // salvamento e divergir a validação de caixa prévia×servidor.
        // 235: provisório (boletim anterior ao fechamento de hoje ou
        // histórico diário) NÃO grava: tenta a PTAX confirmada de
        // novo; sem o fechamento publicado, bloqueia.
        var provHoje235 = fxFonteSave === 'history' || payload.fxProvisional === true || (String(payload.fxBulletin || '') !== '' && String(payload.fxBulletin) !== hojeIsoFx);
        if (provHoje235) {
          var fxRetryHoje235 = cotacaoDolarDoDiaInfo_(hojeIsoFx, ladoSave);
          if (cleanNumber_(fxRetryHoje235.fx) > 0 && fxRetryHoje235.provisorio !== true && String(fxRetryHoje235.fxDate || '') === hojeIsoFx) {
            dolarDia = fxSalvamento_(cleanNumber_(fxRetryHoje235.fx), 0, false);
            fxProvisionalSave = false;
            fxFonteFinal238 = 'ptax';
          } else {
            throw new Error('Câmbio provisório: a PTAX de fechamento de hoje ainda não foi publicada. Aguarde a publicação ou informe o câmbio manualmente para salvar. Nada foi salvo.');
          }
        } else {
          // 237: confere a PTAX de hoje no servidor antes de gravar.
          var fxConfHoje238 = cotacaoDolarDoDiaInfo_(hojeIsoFx, ladoSave);
          if (cleanNumber_(fxConfHoje238.fx) > 0 && fxConfHoje238.provisorio !== true && String(fxConfHoje238.fonte || '') === 'ptax' && String(fxConfHoje238.fxDate || '') === hojeIsoFx) {
            dolarDia = fxSalvamento_(cleanNumber_(fxConfHoje238.fx), 0, false);
            fxProvisionalSave = false;
            fxFonteFinal238 = 'ptax';
          } else {
            throw new Error('Câmbio provisório: a PTAX de fechamento de hoje ainda não foi publicada. Aguarde a publicação ou informe o câmbio manualmente para salvar. Nada foi salvo.');
          }
        }
      } else {
        // Perf (182): a PTAX de hoje só é buscada quando ela realmente
        // decide o câmbio gravado (manual/salvo não pagam a busca).
        fxInfoSave = cotacaoDolarDoDiaInfo_(hojeIsoFx, ladoSave);
        // 235: sem o fechamento de hoje publicado, nada grava com o
        // boletim anterior como se fosse final.
        if (cleanNumber_(fxInfoSave.fx) > 0 && fxInfoSave.provisorio === true) {
          throw new Error('Câmbio provisório: a PTAX de fechamento de hoje ainda não foi publicada. Aguarde a publicação ou informe o câmbio manualmente para salvar. Nada foi salvo.');
        }
        dolarDia = fxSalvamento_(cleanNumber_(fxInfoSave.fx), cleanNumber_(fxInfoSave.fx));
        fxProvisionalSave = false;
        fxFonteFinal238 = String(fxInfoSave.fonte || '') === 'ptax' ? 'ptax' : 'registrado';
      }
      if (!(dolarDia > 0)) throw new Error('Informe o câmbio R$/US$ da data. Nada foi salvo.');
    }
    if (retroativoFx && !(dolarDia > 0)) throw new Error('Câmbio da data ' + dataBr_(payload.date) + ' indisponível. Informe o câmbio manualmente para salvar.');
    if (!(dolarDia > 0)) throw new Error('Informe o câmbio da data manualmente.');
    var priceUsd = currency === 'BRL' ? enteredPrice / dolarDia : enteredPrice;
    var amountUsd = currency === 'BRL' ? enteredAmount / dolarDia : enteredAmount;
    var priceBrl = currency === 'BRL' ? enteredPrice : enteredPrice * dolarDia;
    var sign = type === 'sell' || type === 'venda' ? -1 : 1;
    amountUsd = Math.abs(amountUsd) * sign;
    var quantity = Math.abs(amountUsd / priceUsd) * sign;

    // Origem só faz sentido para compras. Vendas são sempre 'Novo' (não vêm do caixa)
    // e alimentam o caixa por serem valores negativos.
    var origin = sign > 0 ? normalizeOrigin_(payload.origin) : CONTRIBUTION_ORIGIN.NEW;
    // Cadastro comum aceita somente estas origens. Supply, Aave e ajustes têm
    // fluxos próprios; não podem ser forjados por payload.
    if ([CONTRIBUTION_ORIGIN.NEW, CONTRIBUTION_ORIGIN.CASH, CONTRIBUTION_ORIGIN.CASH_SPECIAL].indexOf(origin) < 0) {
      throw new Error('Origem inválida para movimentação comum. Use Novo, Caixa ou Especial.');
    }
    // Compra do caixa marcada como especial é gravada com origem 'Especial'
    // (consome o caixa como Caixa, mas não conta na cota semanal do DCA).
    var isSpecialBuy = sign > 0 && (payload.special === true || String(payload.special) === 'true');
    if (isSpecialBuy && origin === CONTRIBUTION_ORIGIN.CASH) origin = CONTRIBUTION_ORIGIN.CASH_SPECIAL;

    var date = fromIsoDate_(payload.date);
    var ledger = readContributions_(ss);
    _pmark('leitura');
    var investor = canonicalInvestor_(sanitizeText_(payload.investor || '', 50), ledger.map(function (c) { return c.investor; }));
    if (!investor) throw new Error('Informe o investidor da movimentação.');
    // Linha de parcial Aave (B90): valores são gerenciados pelo empréstimo,
    // mas alternar SOMENTE o "Reportar à Receita" é permitido aqui (mesma
    // marca do botão na tabela Fiscal Aave). Qualquer outra mudança
    // continua bloqueada.
    if (rowNumber) {
      var oldItemIrpf = ledger.filter(function (item) { return item.row === rowNumber; })[0];
      if (oldItemIrpf && normalizeOrigin_(oldItemIrpf.origin) === CONTRIBUTION_ORIGIN.AAVE_PARTIAL) {
        var soIrpf = String(payload.date || '').slice(0, 10) === String(oldItemIrpf.date || '') &&
          investor === String(oldItemIrpf.investor || 'Principal') &&
          Math.abs(amountUsd - cleanNumber_(oldItemIrpf.amountUsd)) < 0.02 &&
          Math.abs(quantity - cleanNumber_(oldItemIrpf.quantity)) < 2e-6 &&
          Math.abs(priceUsd - cleanNumber_(oldItemIrpf.priceUsd)) < 0.02 &&
          (!(cleanNumber_(oldItemIrpf.usdBrl) > 0) || Math.abs(dolarDia - cleanNumber_(oldItemIrpf.usdBrl)) < 0.0002);
        if (soIrpf) {
          var resultadoIrpf = alternarReportarParcialPorLinha_(ss, ledger, oldItemIrpf, payload.irpf === true || String(payload.irpf) === 'true');
          if (requestId) { try { reqCache.put('contrib_req_' + escopoCache597_() + '_' + requestId, JSON.stringify(Object.assign({ _hash: requestHash }, resultadoIrpf)), 21600); } catch (eCacheIrpf) {} }
          return resultadoIrpf;
        }
        throw new Error('Movimentação de liquidação Aave é gerenciada pelo empréstimo e não pode ser editada aqui. Para mudar só o reporte à Receita, altere apenas o "Reportar" (ou use o botão Reportar na tabela Fiscal Aave).');
      }
    }
    // Vender o saldo exato (134): valor/preço arredondados em centavos
    // derivam quantidade levemente acima do saldo e a venda era
    // rejeitada como insuficiente. Dentro da margem de arredondamento,
    // grava a quantidade do saldo na data e deriva o preço dela.
    var clampAplicado204 = false;
    if (sign < 0 && payload.clampToBalance === true) {
      var saldoDataClamp = 0;
      ledger.slice().sort(cmpCronologico_(ledger)).forEach(function (item) {
        if (item.row === rowNumber) return;
        if (String(item.date || '') > String(payload.date || '')) return;
        if (String(item.investor || 'Principal') !== investor) return;
        if ((item.isAdjustment && !item.isCoinAdjustment) ||
            item.origin === CONTRIBUTION_ORIGIN.ADJUSTMENT ||
            item.origin === CONTRIBUTION_ORIGIN.AAVE_PARTIAL ||
            (item.origin === CONTRIBUTION_ORIGIN.SUPPLY_IN)) return;
        saldoDataClamp += cleanNumber_(item.quantity);
      });
      var qtdPedidaClamp = Math.abs(quantity);
      var epsClamp = Math.max(1e-8, (0.02 + Math.max(0, saldoDataClamp) * 0.01) / (priceUsd > 0 ? priceUsd : 1));
      if (saldoDataClamp > 0 && qtdPedidaClamp > saldoDataClamp && qtdPedidaClamp - saldoDataClamp <= epsClamp) {
        clampAplicado204 = true;
        quantity = -saldoDataClamp;
        priceUsd = Math.abs(amountUsd) / saldoDataClamp;
        priceBrl = priceUsd * dolarDia;
      }
    }
    // Edição sem mudar o valor (compra ou venda): a quantidade BTC
    // gravada é fato da movimentação e não pode ser recalculada do
    // valor convertido (PTAX/troca provisório/preço sincronizado
    // mudariam a quantidade). Preserva a quantidade da linha antiga e
    // deriva o preço dela; sem nenhuma alteração, preserva também
    // preço e valor gravados (no-op exato). (130/131)
    var preservadoSemAlteracao204 = false;
    var preservadoQtd204 = false;
    if (rowNumber && cleanNumber_(payload.preserveQuantity) > 0) {
      var oldItemPres = ledger.filter(function (item) { return item.row === rowNumber; })[0];
      var qtyAntiga = oldItemPres ? Math.abs(cleanNumber_(oldItemPres.quantity)) : 0;
      // 233 (M1/B1): a quantidade GRAVADA manda sempre na edição
      // (regra 211). A igualdade exata de 1e-9 falhava com float
      // legado/sub-sat lido da planilha e a quantidade caía para
      // valor÷cotação exibida (arredondada em 2 casas) — prévia e
      // gravado divergiam. Com preserveQuantity enviado, preserva a
      // quantidade da linha antiga; o preço é derivado dela.
      if (qtyAntiga > 0) {
        preservadoQtd204 = true;
        var fxAntigoPres = cleanNumber_(oldItemPres.usdBrl) > 0 ? cleanNumber_(oldItemPres.usdBrl) : (cleanNumber_(oldItemPres.priceUsd) > 0 && cleanNumber_(oldItemPres.priceBrl) > 0 ? cleanNumber_(oldItemPres.priceBrl) / cleanNumber_(oldItemPres.priceUsd) : 0);
        var precoAntigoMoeda = currency === 'BRL' ? cleanNumber_(oldItemPres.priceBrl) : cleanNumber_(oldItemPres.priceUsd);
        var valorAntigoMoeda = currency === 'BRL' ? Math.abs(cleanNumber_(oldItemPres.amountUsd)) * fxAntigoPres : Math.abs(cleanNumber_(oldItemPres.amountUsd));
        var semAlteracaoPres = payload.semAlteracao === true &&
          String(payload.date || '').slice(0, 10) === String(oldItemPres.date || '') &&
          sign === (cleanNumber_(oldItemPres.amountUsd) < 0 ? -1 : 1) &&
          currency === String(oldItemPres.currency || 'USD').toUpperCase() &&
          Math.abs(enteredPrice - precoAntigoMoeda) < 0.0051 &&
          Math.abs(enteredAmount - valorAntigoMoeda) < 0.0051 &&
          fxAntigoPres > 0 && Math.abs(dolarDia - fxAntigoPres) < 0.00021;
        if (semAlteracaoPres) {
          preservadoSemAlteracao204 = true;
          quantity = cleanNumber_(oldItemPres.quantity);
          amountUsd = cleanNumber_(oldItemPres.amountUsd);
          priceUsd = cleanNumber_(oldItemPres.priceUsd);
          priceBrl = cleanNumber_(oldItemPres.priceBrl);
          dolarDia = fxAntigoPres;
        } else {
          quantity = sign * qtyAntiga;
          priceUsd = Math.abs(amountUsd) / qtyAntiga;
          priceBrl = priceUsd * dolarDia;
        }
      }
    }

    // 204: quantidade DERIVADA (valor÷cotação) quantizada em satoshis
    // inteiros, com o preço rederivado do valor (o valor é o fato
    // monetário). Sem isso, 1,8 sat gravado em float virava 2 sats no
    // replay em sats inteiros. Preservada/clamp não quantizam.
    if (!preservadoQtd204 && !clampAplicado204) {
      var qtySats204 = Math.round(Math.abs(quantity) * 1e8);
      if (qtySats204 >= 1) {
        quantity = sign * qtySats204 / 1e8;
        priceUsd = Math.abs(amountUsd) / (qtySats204 / 1e8);
        priceBrl = priceUsd * dolarDia;
      }
    }
    // 204: quantidade abaixo de 1 satoshi gravaria 0,00000000 BTC e a
    // posição em satoshis inteiros leria zero. Bloqueia (exceto o no-op
    // exato de linha legada sub-sat, que preserva o já gravado).
    if (!preservadoSemAlteracao204 && Math.round(Math.abs(quantity) * 1e8) < 1) {
      throw new Error('Quantidade abaixo de 1 satoshi (' + Math.abs(quantity).toFixed(10) + ' BTC): o mínimo registrável é 0,00000001 BTC. Aumente o valor ou ajuste a cotação. Nada foi gravado.');
    }

    var retryNovo = false, retrySpecialDone = false;
    // Retry após timeout: se a execução anterior chegou a gravar, devolve o
    // resultado em vez de duplicar a movimentação.
    if (requestId) {
      try {
        var pendenteRaw = reqCache.get('contrib_pending_' + escopoCache597_() + '_' + requestId);
        if (pendenteRaw) {
          var pendente;
          try { pendente = JSON.parse(pendenteRaw); } catch (ePendJson) { throw new Error('Marcador de retry inválido. Recarregue a página e confira as Movimentações.'); }
          if (!pendente || !pendente.hash) throw new Error('Marcador de retry sem assinatura. Recarregue a página e confira as Movimentações.');
          if (pendente.hash !== requestHash) throw new Error('Esta solicitação já foi iniciada com outros valores. Recarregue a página e tente novamente.');
          var achouIgual = ledger.filter(function (item) {
            if (pendente.row && Number(item.row) !== Number(pendente.row)) return false;
            return item.date === pendente.date && Math.abs(cleanNumber_(item.amountUsd) - cleanNumber_(pendente.amountUsd)) < 0.01 &&
              Math.abs(cleanNumber_(item.quantity) - cleanNumber_(pendente.quantity)) < 1e-9 && item.investor === pendente.investor &&
              item.origin === pendente.origin;
          })[0];
          if (achouIgual) {
            // Completa o pós-processamento na própria linha já gravada:
            // caixa especial, IRPF, rebuild e cache de conclusão.
            retryNovo = !payload.row;
            retrySpecialDone = !!pendente.specialDone;
            rowNumber = Number(achouIgual.row);
          }
        }
      } catch (ePend) {
        if (ePend && /já foi iniciada|já foi concluída|Marcador de retry/.test(ePend.message)) throw ePend;
        console.warn('Idempotência pendente: ' + ePend.message);
      }
    }
    var targetRow = rowNumber || sheet.getLastRow() + 1;
    var oldItem = rowNumber ? ledger.filter(function (item) { return item.row === rowNumber; })[0] : null;
    // 198: identidade da linha + investidor conhecido na edição. Linha
    // deslocada por deleteRow de outra operação não recebe a escrita;
    // investidor desconhecido bloqueia antes de tocar na planilha.
    if (rowNumber) {
      conferirIdentidadeLinha_(oldItem, payload.expected);
      if (investorKey_(investor) === investorKey_('Ajuste de moedas')) throw new Error('Investidor "Ajuste de moedas" não é um investidor. Selecione o investidor real; nada foi gravado.');
      exigirInvestidorConhecido_(investor, ledger, 'edição de movimentação');
    } else if (investorKey_(investor) === investorKey_('Ajuste de moedas')) {
      throw new Error('Investidor "Ajuste de moedas" não é um investidor. Selecione o investidor real; nada foi gravado.');
    }
    if (oldItem && (oldItem.isSupplyOut || oldItem.isSupplyIn)) throw new Error('Movimentação de colateral Aave é gerenciada pelo empréstimo; remova o lote no Aave para desfazer o par.');
    if (oldItem && (oldItem.origin === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT || normalizeOrigin_(oldItem.origin) === CONTRIBUTION_ORIGIN.AAVE_PARTIAL)) throw new Error('Movimentação de liquidação Aave é gerenciada pelo empréstimo e não pode ser editada aqui.');
    if (retryNovo && origin === CONTRIBUTION_ORIGIN.CASH_SPECIAL && !retrySpecialDone && pendente && pendente.specialBefore !== undefined) {
      var specialAgora = getSpecialCashUsd_();
      if (Math.abs(specialAgora - (cleanNumber_(pendente.specialBefore) - Math.abs(amountUsd))) < 0.01) retrySpecialDone = true;
    }
    var oldSpecial = oldItem && oldItem.origin === CONTRIBUTION_ORIGIN.CASH_SPECIAL ? Math.max(0, cleanNumber_(oldItem.amountUsd)) : 0;
    var oldCaixa = oldItem && (oldItem.origin === CONTRIBUTION_ORIGIN.CASH || oldItem.origin === CONTRIBUTION_ORIGIN.CASH_SPECIAL) ? Math.abs(cleanNumber_(oldItem.amountUsd)) : 0;
    if (retryNovo && !retrySpecialDone) oldSpecial = 0;
    // A venda de liquidação da Aave é um registro de sistema: não pode virar
    // uma venda "Novo" ao editar, senão os proceeds voltam para o caixa.
    if (oldItem && (oldItem.origin === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT || normalizeOrigin_(oldItem.origin) === CONTRIBUTION_ORIGIN.AAVE_PARTIAL) && rowNumber) {
      if (cleanNumber_(oldItem.amountUsd) < 0 && sign > 0) {
        throw new Error('A venda da liquidação Aave não pode ser transformada em compra. Exclua e registre novamente, se necessário.');
      }
      origin = CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT;
    }
    var candidateLedger = ledger.filter(function (item) {
      return item.row !== rowNumber;
    });
    candidateLedger.push({
      row: targetRow,
      date: payload.date,
      amountUsd: amountUsd,
      quantity: quantity,
      investor: investor,
      origin: origin,
      isAdjustment: false,
      // Moeda/câmbio/preços da candidata: a validação cronológica usa
      // para montar a mensagem de caixa na moeda da movimentação.
      currency: currency,
      usdBrl: dolarDia,
      priceUsd: priceUsd,
      priceBrl: priceBrl
    });
    validateLedgerBalances_(candidateLedger);

    // Toda edição precisa preservar caixa >= 0. Ex.: venda -> compra mudava o
    // sinal da linha e podia deixar o caixa negativo sem passar pelos blocos
    // específicos de venda/Caixa.
    // Disponível antes da alteração (sem a linha editada) para a
    // mensagem mostrar disponível/pedido na moeda da movimentação.
    var cashAntesMsg = calculateCash_(ledger.filter(function (item) { return item.row !== rowNumber; }), market);
    var cashGeral = calculateCash_(candidateLedger, market);
    if (cashGeral.balanceUsd < -1e-6) {
      var dispGeralMsg = Math.max(0, cleanNumber_(cashAntesMsg.balanceUsd));
      var pedidoGeralMsg = Math.max(0, dispGeralMsg - cleanNumber_(cashGeral.balanceUsd));
      throw new Error('A movimentação deixaria o caixa negativo: disponível líquido ' + caixaMsgMoney_(dispGeralMsg, currency, dolarDia) + ', pedido ' + caixaMsgMoney_(pedidoGeralMsg, currency, dolarDia) + ' (faltam ' + caixaMsgMoney_(Math.abs(cashGeral.balanceUsd), currency, dolarDia) + '). Ajuste o caixa antes.');
    }
    validarCaixaCronologico_(candidateLedger, market);

    // Editar uma venda para um valor menor reduz o dinheiro que ela devolve ao
    // caixa. Se o caixa ficaria negativo, bloqueia em vez de deixar silencioso.
    if (sign < 0) {
      var cashVenda = calculateCash_(candidateLedger, market);
      if (cashVenda.balanceUsd < -1e-6) {
        var dispVendaMsg = Math.max(0, cleanNumber_(cashAntesMsg.balanceUsd));
        var pedidoVendaMsg = Math.max(0, dispVendaMsg - cleanNumber_(cashVenda.balanceUsd));
        throw new Error('A venda deixaria o caixa negativo: disponível líquido ' + caixaMsgMoney_(dispVendaMsg, currency, dolarDia) + ', pedido ' + caixaMsgMoney_(pedidoVendaMsg, currency, dolarDia) + ' (faltam ' + caixaMsgMoney_(Math.abs(cashVenda.balanceUsd), currency, dolarDia) + '). Ajuste o caixa antes.');
      }
    }

    // Uso do caixa especial: debita a reserva (property). Origem já é 'Especial'.
    var useSpecial = origin === CONTRIBUTION_ORIGIN.CASH_SPECIAL;

    // Aporte pago com o caixa (normal ou especial) não pode exceder o caixa total.
    if (origin === CONTRIBUTION_ORIGIN.CASH || origin === CONTRIBUTION_ORIGIN.CASH_SPECIAL) {
      // 204: base CANDIDATA (sem a linha antiga) — editar uma venda
      // para compra Caixa não pode gastar os proceeds da própria venda
      // editada nem invadir a reserva especial. Disponível derivado de
      // caixaCentavos_ (mesma base r6 do cliente, fronteira de centavo).
      var before = calculateCash_(ledger.filter(function (item) { return item.row !== rowNumber; }), market);
      var specialBase = Math.min(getSpecialCashUsd_(cleanNumber_(before.balanceUsd)) + oldSpecial, Math.max(0, cleanNumber_(before.balanceUsd)));
      var centavosDisp = caixaCentavos_(before.balanceUsd, specialBase);
      var specialDisponivel = centavosDisp.specialExato;
      var normalDisponivel = Math.max(0, centavosDisp.normalExato);
      // Mensagem cita o disponível do caixa da ORIGEM (normal ou
      // especial), o pedido e a moeda da movimentação (B02+B38).
      var dispOrigemMsg = useSpecial ? specialDisponivel : normalDisponivel;
      var nomeCaixaMsg = useSpecial ? 'Caixa especial insuficiente' : 'Caixa normal insuficiente';
      var cashAfter = calculateCash_(candidateLedger, market);
      if (cashAfter.balanceUsd < -1e-6) {
        throw new Error(nomeCaixaMsg + ': disponível líquido ' + caixaMsgMoney_(dispOrigemMsg, currency, dolarDia) + ', pedido ' + caixaMsgMoney_(Math.abs(amountUsd), currency, dolarDia) + ' (faltam ' + caixaMsgMoney_(Math.abs(cleanNumber_(cashAfter.balanceUsd)), currency, dolarDia) + ').');
      }
      if (useSpecial) {
        if (caixaPedidoExcede_(Math.abs(amountUsd), specialDisponivel, currency, dolarDia)) {
          throw new Error('Caixa especial insuficiente: disponível líquido ' + caixaMsgMoney_(specialDisponivel, currency, dolarDia) + ', pedido ' + caixaMsgMoney_(Math.abs(amountUsd), currency, dolarDia) + ' (faltam ' + caixaMsgMoney_(Math.max(0, Math.abs(amountUsd) - specialDisponivel), currency, dolarDia) + ').');
        }
      } else {
        if (caixaPedidoExcede_(Math.abs(amountUsd), normalDisponivel, currency, dolarDia)) {
          throw new Error('Caixa normal insuficiente: disponível líquido ' + caixaMsgMoney_(normalDisponivel, currency, dolarDia) + ', pedido ' + caixaMsgMoney_(Math.abs(amountUsd), currency, dolarDia) + ' (faltam ' + caixaMsgMoney_(Math.max(0, Math.abs(amountUsd) - normalDisponivel), currency, dolarDia) + ').');
        }
      }
    }

    // Cotação do dólar do dia do aporte (coluna I) — preenchida sozinha.

    if (requestId) {
      var specialBeforePend = (retryNovo && pendente && pendente.specialBefore !== undefined) ? pendente.specialBefore : (useSpecial ? getSpecialCashUsd_() : undefined);
      try { reqCache.put('contrib_pending_' + escopoCache597_() + '_' + requestId, JSON.stringify({row:rowNumber||targetRow,date:payload.date,amountUsd:amountUsd,quantity:quantity,investor:investor,origin:origin,hash:requestHash,specialDone:retrySpecialDone,specialBefore:specialBeforePend}), 21600); } catch (ePendPut) {}
    }
    _pmark('validacao');
    // 198: a partir daqui a operação pode gravar; o status permite ao
    // cliente confirmar o desfecho se a resposta se perder.
    if (requestId) gravarStatusLedgerOp_(requestId, { estado: 'executando', hash: requestHash, tipo: rowNumber ? 'editar' : 'criar', row: targetRow });
    // Perf (182): uma escrita por bloco contíguo (1–10 e 12–13) em vez
    // de quatro setValue; a Observação (coluna 11) fica intacta.
    sheet.getRange(targetRow, 1, 1, CREATED_COLUMN).setValues([[
      date, 'BTC', amountUsd, priceUsd, priceBrl, quantity, investor, origin, dolarDia, new Date()
    ]]);
    try { sheet.getRange(targetRow, CURRENCY_COLUMN, 1, 2).setValues([[currency, (fxProvisionalSave || String(payload.fxSource || '') === 'today' || String(payload.fxSource || '') === 'spot') ? 1 : (fxFonteFinal238 === 'ptax' ? 2 : (fxFonteFinal238 === 'manual' ? 3 : ''))]]); } catch (eCurFx) {}
    // Formato só na linha nova: edição mantém o formato já aplicado.
    if (!rowNumber || retryNovo) formatContributionRow_(sheet, targetRow);

    // A reserva especial é uma propriedade, não uma linha do extrato. Ao editar
    // ou excluir um aporte Especial, devolve o valor antigo antes de descontar o
    // novo; ao trocar para normal, só devolve. Sem isso, excluir não restaura.
    var specialAtual = getSpecialCashUsd_();
    var specialNovo = specialAtual + oldSpecial - (useSpecial ? Math.abs(amountUsd) : 0);
    if (sign < 0) {
      // Venda credita o caixa NORMAL: a reserva especial fica limitada ao
      // caixa que existia antes desta venda, para o produto da venda (ou o
      // delta de uma edição) não "encher" o especial.
      var caixaAntesVenda = calculateCash_(ledger.filter(function (item) { return item.row !== rowNumber; }), market);
      // O teto é o caixa candidato DEPOIS da edição (cashVenda, que já
      // inclui o débito da compra especial posterior e o novo valor da
      // venda), não o caixa antes da venda: caixaAntesVenda excluía o
      // efeito da própria venda editada e zerava a reserva especial ao
      // editar qualquer venda. O produto da venda continua sem encher o
      // especial porque specialNovo não soma o valor da venda.
      specialNovo = Math.min(specialNovo, Math.max(0, cleanNumber_(cashVenda.balanceUsd)));
    }
    setSpecialCashUsd_(Math.max(0, specialNovo));
    reconcileCash_(ss, market);
    if (requestId && useSpecial) {
      try {
        var pAtual = JSON.parse(reqCache.get('contrib_pending_' + escopoCache597_() + '_' + requestId) || 'null');
        if (pAtual) { pAtual.specialDone = true; reqCache.put('contrib_pending_' + escopoCache597_() + '_' + requestId, JSON.stringify(pAtual), 21600); }
      } catch (ePendDone) {}
    }

    // Marcação "Reportar para a Receita" (vive em IRPF_FLAG, não na planilha).
    var marcadasAntesSave = lerIrpfFlag_();
    var eraMarcadaSave = marcadasAntesSave.indexOf(targetRow) >= 0;
    var querIrpfSave = eraMarcadaSave;
    if (payload.irpf !== undefined) {
      var querIrpf = payload.irpf === true || String(payload.irpf) === 'true';
      querIrpfSave = querIrpf;
      var marcadas = marcadasAntesSave.slice();
      var pos = marcadas.indexOf(targetRow);
      if (querIrpf && pos < 0) marcadas.push(targetRow);
      if (!querIrpf && pos >= 0) marcadas.splice(pos, 1);
      salvarIrpfFlag_(marcadas);
    }

    var fromIso = String(payload.date || '').slice(0, 10);
    if (oldItem && oldItem.date && oldItem.date < fromIso) fromIso = oldItem.date;
    // Perf (183): rebuild do diario e da aba IRPF sao adiados para a
    // confirmacao em segundo plano (processarPendenciasPerf_ na leitura
    // completa). A tela recalcula saldos das movimentacoes, entao nada
    // fica defasado como final; o ack volta em segundos.
    marcarDiarioDirty_(fromIso);
    if (eraMarcadaSave || querIrpfSave) { try { props_().setProperty('IRPF_SHEET_DIRTY', '1'); } catch (eDirtySave) {} }
    _pmark('escrita');

    // Aviso opcional no Telegram (só em movimentação nova, não em edição).
    // Retry após timeout não reenvia: o marcador pendente guarda notified.
    var jaNotificado = !!(retryNovo && pendente && pendente.notified);
    if ((!rowNumber || retryNovo) && !jaNotificado) {
      // Perf (182): sem canal ligado não relê o ledger; com canal, a
      // lista pós-salvamento é montada em memória (ledger já lido +
      // linha gravada), sem nova leitura da planilha.
      var canaisSave = null;
      try { canaisSave = avisoCanais_('aportes'); } catch (eCanaisSave) {}
      if (canaisSave && canaisSave.algum) {
        // Perf (183): a notificacao (rede) sai do caminho do ack; entra
        // na fila e a confirmacao em segundo plano envia uma vez.
        try {
          var filaN = [];
          try { filaN = JSON.parse(props_().getProperty('NOTIF_QUEUE') || '[]') || []; } catch (eFila) { filaN = []; }
          filaN.push({ row: targetRow, requestId: requestId || '' });
          props_().setProperty('NOTIF_QUEUE', JSON.stringify(filaN.slice(-10)));
        } catch (eEnq) { console.warn('Enfileirar notificacao: ' + eEnq.message); }
      }
      if (requestId) {
        try {
          var pNotif = JSON.parse(reqCache.get('contrib_pending_' + escopoCache597_() + '_' + requestId) || 'null');
          if (pNotif) { pNotif.notified = true; reqCache.put('contrib_pending_' + escopoCache597_() + '_' + requestId, JSON.stringify(pNotif), 21600); }
        } catch (eNotifPend) {}
      }
    }
    var avisosSanidade = [];
    // 198: a referência histórica é o último fechamento ATÉ a data do
    // lançamento (payload.date), e o aviso nomeia as duas datas — a
    // comparação antiga usava String(Date).slice(0,10), que nunca
    // casava, e o rótulo podia citar a data errada.
    var dataLancamentoIso = String(payload.date || '').slice(0, 10);
    var spotRef = cleanNumber_(market.btcUsd); var refLabel = 'spot atual'; try { var histBest = null; (lerDiarioLite_(ss).daily || []).forEach(function(d){var dt=String(d.date||toIsoDate_(d[0])||'').slice(0,10); var prHist = d.btcPrice !== undefined ? cleanNumber_(d.btcPrice) : cleanNumber_(d[5]); if(dt && dt<=dataLancamentoIso && prHist>0 && (!histBest || dt>histBest.date)) histBest={price:prHist,date:dt};}); if(histBest){spotRef=histBest.price; refLabel='último fechamento até '+dataBr_(dataLancamentoIso)+' ('+dataBr_(histBest.date)+')';} else if(dataLancamentoIso<toIsoDate_(new Date())){spotRef=0;} } catch(eHist) { if(dataLancamentoIso<toIsoDate_(new Date())) spotRef=0; }
    // Avisos na moeda da movimentação (B40): BRL cita R$ (com o US$
    // entre parênteses na cotação); o limiar continua US$ 100 mil.
    var precoAviso_ = function (usd) { return currency === 'BRL' && dolarDia > 0 ? formatMoney_(usd * dolarDia, 'BRL') + ' (' + formatMoney_(usd, 'USD') + ')' : formatMoney_(usd, 'USD'); };
    if (priceUsd < 100) avisosSanidade.push('Atenção: cotação de ' + precoAviso_(priceUsd) + ' por BTC é muito baixa — confira preço e quantidade.');
    else if (priceUsd > 10000000) avisosSanidade.push('Atenção: cotação de ' + precoAviso_(priceUsd) + ' por BTC é muito alta — confira o preço.');
    else if (spotRef > 0 && (priceUsd < spotRef * 0.5 || priceUsd > spotRef * 2)) avisosSanidade.push('Atenção: cotação de ' + precoAviso_(priceUsd) + ' está muito fora do ' + refLabel + ' (' + precoAviso_(spotRef) + ') — confira.');
    if (quantity > 1000) avisosSanidade.push('Atenção: ' + quantity.toFixed(8) + ' BTC em uma única movimentação é um volume incomum — confira a quantidade.');
    if (Math.abs(amountUsd) > 100000) avisosSanidade.push('Atenção: valor de ' + (currency === 'BRL' ? formatMoney_(Math.abs(enteredAmount), 'BRL') : formatMoney_(Math.abs(amountUsd), 'USD')) + ' em uma única movimentação é incomum — confira.');
    var avisoSanidade = avisosSanidade.join(' ');
    var resultado = { success: true, message: (rowNumber && !retryNovo) ? 'Movimentação atualizada.' : 'Movimentação registrada.', warning: avisoSanidade || undefined, _hash: requestHash };
    if (requestId) {
      try { reqCache.put('contrib_req_' + escopoCache597_() + '_' + requestId, JSON.stringify(resultado), 21600); } catch (eReqPut) {}
      try { reqCache.remove('contrib_pending_' + escopoCache597_() + '_' + requestId); } catch (ePendDel) {}
    }
    // Perf (183): ack rapido — devolve o ledger pos-salvamento montado
    // em memoria (sem reler a planilha nem recomputar o dashboard
    // inteiro, que era o grosso dos 10-18s reais). O cliente aplica,
    // recalcula local e confirma com a leitura completa em segundo
    // plano; o selo "Atualizando..." fica ate a confirmacao.
    try {
      var criadaAck = {
        row: targetRow, date: payload.date, token: 'BTC', amountUsd: amountUsd,
        priceUsd: priceUsd, priceBrl: priceBrl, quantity: quantity, investor: investor,
        origin: origin, originRaw: origin, usdBrl: dolarDia,
        createdAt: (oldItem && oldItem.createdAt) || new Date().toISOString(),
        note: (oldItem && oldItem.note) || '', currency: currency,
        fxProvisional: !!fxProvisionalSave, fxSource: fxProvisionalSave ? 'today' : (fxFonteFinal238 === 'ptax' ? 'ptax' : (fxFonteFinal238 === 'manual' ? 'manual' : '')),
        isSupplyOut: false, isSupplyIn: false, isAdjustment: false, isCoinAdjustment: false,
        irpf: querIrpfSave
      };
      var ackContribs = ledger.filter(function (c) { return Number(c.row) !== Number(targetRow); });
      ackContribs.push(criadaAck);
      ackContribs.sort(function (a, b) { return String(a.date).localeCompare(String(b.date)) || (Number(a.row) || 0) - (Number(b.row) || 0); });
      resultado.contributions = ackContribs;
      resultado.cash = cashCompleto_(ss, ackContribs, market);
      resultado.savedRow = targetRow;
      resultado.savedQuantity = quantity;
    } catch (eAck) { console.warn('Ack leve: ' + eAck.message); }
    resultado.generatedAt = new Date().toISOString();
    resultado.dataVersion = dadosVersao_();
    resultado.pendenteConfirmacao = true;
    _pmark('ack');
    _perfSave.total = Date.now() - _ps0;
    resultado._perfSave = _perfSave;
    if (requestId) gravarStatusLedgerOp_(requestId, { estado: 'ok', hash: requestHash, tipo: rowNumber ? 'editar' : 'criar', savedRow: targetRow, savedQuantity: quantity, message: resultado.message });
    return resultado;
  } catch (eSave) {
    if (requestId) gravarStatusLedgerOp_(requestId, { estado: 'falha', hash: requestHash, mensagem: eSave && eSave.message ? eSave.message : String(eSave || '') });
    throw eSave;
  } finally {
    lock.releaseLock();
  }
}

function deleteContribution(row, expected, opId, baseDataVersion) {
  exigirSemPendenteAave_();
  exigirDonoWeb_();
  row = Number(row);
  if (!row || row < 2) throw new Error('Linha inválida.');
  var opDel = sanitizarRestoreOpId_(opId);
  // 200: duplo envio da exclusão espera o status em vez de estourar
  // no lock; a segunda recebe jaConcluida sem apagar outra linha.
  var travaDel = aguardarLockLedger_(opDel, '', 'excluir');
  if (travaDel.jaConcluida) {
    return { success: true, jaConcluida: true, message: travaDel.jaConcluida.message || 'Movimentação excluída.', generatedAt: new Date().toISOString(), dataVersion: dadosVersao_() };
  }
  var lock = travaDel.lock;
  try {
    // 198: exclusão já concluída com este opId não apaga outra linha.
    if (opDel) {
      var opDelAnterior = lerStatusLedgerOp_(opDel);
      if (opDelAnterior && opDelAnterior.estado === 'ok') {
        return { success: true, jaConcluida: true, message: opDelAnterior.message || 'Movimentação excluída.', generatedAt: new Date().toISOString(), dataVersion: dadosVersao_() };
      }
    }
    conferirVersaoDataset224_(baseDataVersion);
    var ss = getSpreadsheet_();
    var sheet = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
    if (!sheet || row > sheet.getLastRow()) throw new Error('Registro não encontrado.');
    var rowValues = sheet.getRange(row, 1, 1, FX_COLUMN).getValues()[0];
    var origemDel = String(rowValues[7] || '').toLowerCase();
    if (origemDel.indexOf('liquidacao aave') === 0 || origemDel.indexOf('liquidação aave') === 0) throw new Error('Movimentação de liquidação Aave é gerenciada pelo empréstimo e não pode ser excluída aqui.');
    if (origemDel.indexOf('saida para supply') === 0 || origemDel.indexOf('saída para supply') === 0 || origemDel.indexOf('colateral aave') === 0 || origemDel.indexOf('entrada para supply') === 0 || origemDel.indexOf('emprestimo aave') === 0 || origemDel.indexOf('empréstimo aave') === 0) {
      throw new Error('Movimentação de colateral Aave é gerenciada pelo empréstimo; remova o lote no Aave para desfazer o par.');
    }

    // Confere a identidade da linha. Sem isso, um duplo clique (ou retry)
    // apagava a linha seguinte, porque o número da linha já tinha subido.
    if (expected) {
      var actualDate = toIsoDate_(rowValues[0]);
      var mismatch = false;
      if (expected.date && String(expected.date).slice(0, 10) !== actualDate) mismatch = true;
      if (expected.amountUsd !== undefined && expected.amountUsd !== null &&
          Math.abs(cleanNumber_(rowValues[2]) - cleanNumber_(expected.amountUsd)) > 0.01) mismatch = true;
      if (expected.quantity !== undefined && expected.quantity !== null &&
          Math.abs(cleanNumber_(rowValues[5]) - cleanNumber_(expected.quantity)) > 1e-10) mismatch = true;
      if (expected.investor !== undefined && expected.investor !== null) {
        var ehAjusteCaixa = normalizeOrigin_(rowValues[7]) === CONTRIBUTION_ORIGIN.ADJUSTMENT;
        var rowInvestor = ehAjusteCaixa ? '' : (String(rowValues[6] || 'Principal').trim() || 'Principal');
        if (rowInvestor !== String(expected.investor).trim()) mismatch = true;
      }
      if (expected.origin !== undefined && expected.origin !== null &&
          normalizeOrigin_(rowValues[7]) !== normalizeOrigin_(expected.origin)) mismatch = true;
      if (mismatch) throw new Error('A movimentação mudou desde que a tela foi carregada. Recarregue e tente de novo.');
    }

    // Excluir uma venda tira o dinheiro dela do caixa. Se isso deixaria o
    // caixa negativo, bloqueia antes de apagar e explica o motivo.
    var market = getMarketSnapshot_();
    var ledger = readContributions_(ss);
    var cashAfterDelete = calculateCash_(ledger.filter(function (item) { return item.row !== row; }), market);
    if (cashAfterDelete.balanceUsd < -1e-6) {
      throw new Error('Excluir deixaria o caixa negativo em ' + formatMoney_(Math.abs(cashAfterDelete.balanceUsd), 'USD') + '. Ajuste o caixa antes.');
    }

    // O par da liquidação Aave é protegido mesmo quando há outros BTC cobrindo
    // a venda: excluir só a compra do supply quebraria o custo/lucro realizado.
    var rowOrigin = normalizeOrigin_(rowValues[7]);
    var rowAmount = cleanNumber_(rowValues[2]);
    if (rowOrigin === CONTRIBUTION_ORIGIN.AAVE_PARTIAL) throw new Error('Linha de parcial Aave é gerenciada pelo histórico Aave e não pode ser excluída aqui.');
    if ((rowOrigin === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT || normalizeOrigin_(rowOrigin) === CONTRIBUTION_ORIGIN.AAVE_PARTIAL) && rowAmount > 0) {
      var temVendaAave = ledger.some(function (item) {
        return item.row !== row && item.origin === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT && cleanNumber_(item.amountUsd) < 0;
      });
      if (temVendaAave) {
        throw new Error('Esta compra faz parte da liquidação Aave e sustenta a venda de liquidação. Para desfazer, exclua a venda de liquidação primeiro; para corrigir, edite o valor.');
      }
    }

    // Confere se a compra que está sendo excluída não é a base de uma venda
    // posterior. Sem isso, o par quebrava e a venda ficava "descoberta".
    var semLinha = ledger.filter(function (item) { return item.row !== row; });
    try { validarCaixaCronologico_(semLinha, market); } catch (eCaixaDel) {
      throw new Error('Não é possível excluir: ' + eCaixaDel.message);
    }
    try { validateLedgerBalances_(semLinha); }
    catch (eSaldo) {
      throw new Error('Não é possível excluir esta compra: ela sustenta uma venda posterior. Exclua ou edite a venda primeiro. ' + eSaldo.message);
    }

    var oldOrigin = normalizeOrigin_(rowValues[7]);
    var rowDate = toIsoDate_(rowValues[0]);
    var oldSpecial = oldOrigin === CONTRIBUTION_ORIGIN.CASH_SPECIAL ? Math.max(0, cleanNumber_(rowValues[2])) : 0;
    if (opDel) gravarStatusLedgerOp_(opDel, { estado: 'executando', tipo: 'excluir', row: row });
    sheet.deleteRow(row);
    // Devolve ao caixa especial o que aquele aporte consumiu (se era Especial).
    var specialAtual = getSpecialCashUsd_();
    setSpecialCashUsd_(Math.max(0, specialAtual + oldSpecial));
    reconcileCash_(ss, market);

    // Ao excluir, as linhas abaixo sobem uma posição. Os ajustes fiscais são
    // guardados por número de linha, então precisam acompanhar o deslocamento —
    // senão um ajuste passaria a apontar para a compra errada.
    var mapa = lerIrpfOverrides_();
    var novoMapa = {};
    Object.keys(mapa).forEach(function (chave) {
      var n = Number(chave);
      if (n === row) return;              // ajuste da linha excluída: descarta
      novoMapa[String(n > row ? n - 1 : n)] = mapa[chave];
    });
    salvarIrpfOverrides_(novoMapa);

    var ocultas = lerIrpfHidden_().filter(function (n) { return Number(n) !== row; })
      .map(function (n) { return Number(n) > row ? Number(n) - 1 : Number(n); });
    salvarIrpfHidden_(ocultas);
    var hmapDel = lerIrpfHiddenMap_();
    Object.keys(hmapDel).forEach(function (inv) {
      hmapDel[inv] = (hmapDel[inv] || []).filter(function (n) { return Number(n) !== row; })
        .map(function (n) { return Number(n) > row ? Number(n) - 1 : Number(n); });
    });
    salvarIrpfHiddenMap_(hmapDel);

    var marcadasAntesDel = lerIrpfFlag_();
    var eraMarcadaDel = marcadasAntesDel.indexOf(row) >= 0;
    var marcadas = marcadasAntesDel.filter(function (n) { return n !== row; })
      .map(function (n) { return n > row ? n - 1 : n; });
    salvarIrpfFlag_(marcadas);

    // Perf (183): rebuilds adiados (confirmacao em segundo plano).
    if (oldOrigin !== CONTRIBUTION_ORIGIN.ADJUSTMENT) marcarDiarioDirty_(rowDate);
    if (eraMarcadaDel) { try { props_().setProperty('IRPF_SHEET_DIRTY', '1'); } catch (eDirtyDel) {} }
    var resultadoDel = { success: true, message: 'Movimentação excluída.' };
    try {
      var marcadasAck = lerIrpfFlag_();
      resultadoDel.contributions = ledger.filter(function (c) { return Number(c.row) !== row; }).map(function (c) {
        var copia = {};
        Object.keys(c).forEach(function (k) { copia[k] = c[k]; });
        if (Number(copia.row) > row) copia.row = Number(copia.row) - 1;
        copia.irpf = marcadasAck.indexOf(Number(copia.row)) >= 0;
        return copia;
      });
      resultadoDel.cash = cashCompleto_(ss, resultadoDel.contributions, market);
    } catch (eAckDel) { console.warn('Ack leve delete: ' + eAckDel.message); }
    resultadoDel.generatedAt = new Date().toISOString();
    resultadoDel.dataVersion = bumpDadosVersao_();
    resultadoDel.pendenteConfirmacao = true;
    if (opDel) gravarStatusLedgerOp_(opDel, { estado: 'ok', tipo: 'excluir', row: row, message: resultadoDel.message });
    return resultadoDel;
  } catch (eDel) {
    if (opDel) gravarStatusLedgerOp_(opDel, { estado: 'falha', tipo: 'excluir', mensagem: eDel && eDel.message ? eDel.message : String(eDel || '') });
    throw eDel;
  } finally {
    lock.releaseLock();
  }
}

function rebuildHistoriesUnlocked_(ss) {
  try { inserirDiasHistoricosFaltantes_(ss, null); } catch (eInsU) { console.warn('Inserir dias históricos: ' + eInsU.message); }
  var dailySheet = ss.getSheetByName(APP.SHEETS.DAILY);
  if (!dailySheet || dailySheet.getLastRow() < 2) return;
  var contributions = readContributions_(ss);
  var values = dailySheet.getRange(2, 1, dailySheet.getLastRow() - 1, 7).getValues();
  var output = [];
  values.forEach(function (row) {
    if (!row[0] || !cleanNumber_(row[5])) { output.push(row); return; }
    var date = toIsoDate_(row[0]);
    var oldUsd = cleanNumber_(row[1]);
    var oldBrl = cleanNumber_(row[2]);
    var fx = cleanNumber_(row[6]) > 0 ? cleanNumber_(row[6]) : (date === toIsoDate_(new Date()) ? getExchangeRate_() : (cotacaoDolarDoDiaExata_(date) || (oldUsd > 0 && oldBrl > 0 ? oldBrl / oldUsd : 0)));
    var price = cleanNumber_(row[5]);
    var state = calculatePosition_(contributions.filter(function (c) { return c.date <= date; }), price);
    output.push([serialMeioDia_(date), state.marketValueUsd, fx > 0 ? state.marketValueUsd * fx : oldBrl, state.quantityBtc, state.averagePrice, price, fx || row[6] || '']);
  });
  output.sort(function (a, b) { return a[0] - b[0]; });
  dailySheet.getRange(2, 1, dailySheet.getLastRow() - 1, 7).clearContent();
  if (output.length) dailySheet.getRange(2, 1, output.length, 7).setValues(output);
  bumpDiarioVersao_();
  rebuildMonthlyHistory_(ss);
  SpreadsheetApp.flush();
}

/**
 * Rebuild incremental: recalcula e reescreve só os dias >= fromIso.
 * Uma compra de hoje afeta ~1 dia; uma retroativa afeta do dia dela em diante.
 */
function rebuildHistoriesFrom_(ss, fromIso, contribsOpt) {
  fromIso = String(fromIso || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fromIso)) return rebuildHistoriesUnlocked_(ss);
  // Aporte retroativo anterior à primeira linha do Diário: insere os dias
  // que faltam (preços/câmbio históricos) antes de recalcular; sem isso os
  // meses retroativos ficavam sem rentabilidade.
  try { inserirDiasHistoricosFaltantes_(ss, null, contribsOpt); } catch (eInsF) { console.warn('Inserir dias históricos: ' + eInsF.message); }
  var dailySheet = ss.getSheetByName(APP.SHEETS.DAILY);
  if (!dailySheet || dailySheet.getLastRow() < 2) return;
  var lastRow = dailySheet.getLastRow();
  var all = dailySheet.getRange(2, 1, lastRow - 1, 7).getValues();
  // Varre TODAS as linhas: dias inseridos retroativamente podem estar fora
  // de ordem na planilha; parar no primeiro >= fromIso deixava dias antigos
  // com valores velhos (capital da compra excluída "ressurgia" no gráfico).
  var fxTrocadosRb = 0;
  try { fxTrocadosRb = preencherFxFaltantes_(ss) || 0; } catch (eFxFill) { console.warn('Preencher FX faltante: ' + eFxFill.message); }
  // Perf (182): reaproveita as movimentações já lidas por quem chamou;
  // se o preenchimento de FX trocou alguma linha, relê para não
  // recalcular posição/mensal com câmbio velho.
  var contributions = (contribsOpt && !fxTrocadosRb) ? contribsOpt : readContributions_(ss);
  var output = [];
  var algum = false;
  var fxSerieRb = {}, fechRb = {};
  // Perf (182): PTAX só é buscada se alguma linha do trecho está sem
  // câmbio (a série só entra como fallback dessas linhas); fechamentos
  // só quando falta preço no trecho ou o trecho é retroativo longo
  // (reparo de divergência; em trecho curto o preço gravado já é o
  // fechamento do snapshot e a busca era só latência).
  var precisaFxRb = false, precisaPrecoRb = false;
  all.forEach(function (r) {
    if (!r[0]) return;
    if (toIsoDate_(r[0]) < fromIso) return;
    if (!(cleanNumber_(r[6]) > 0)) precisaFxRb = true;
    if (!(cleanNumber_(r[5]) > 0)) precisaPrecoRb = true;
  });
  var spanRbDias = Math.round((fromIsoDate_(toIsoDate_(new Date())).getTime() - fromIsoDate_(fromIso).getTime()) / 86400000);
  try { fxSerieRb = precisaFxRb ? (completarSerieDolar_(buscarCotacoesDolar_(fromIso, toIsoDate_(new Date())), fromIso, toIsoDate_(new Date())) || {}) : {}; } catch (eFxRb) { fxSerieRb = {}; }
  try { fechRb = (precisaPrecoRb || spanRbDias > 31) ? (buscarFechamentosCache_(fromIso, toIsoDate_(new Date())).precos || {}) : {}; } catch (eFechRb) { fechRb = {}; }
  // Reparo de preços: o fechamento externo é a verdade. Preço gravado
  // ausente ou divergente (>2%) é corrigido; dia sem fechamento usa o
  // último preço positivo conhecido (carry-forward), nunca zero com
  // posição aberta — era isso que zerava o patrimônio pré-2025.
  var mapaPrecosRb = {};
  all.forEach(function (r) {
    if (!r[0]) return;
    var dR = toIsoDate_(r[0]), pR = cleanNumber_(r[5]);
    if (pR > 0) mapaPrecosRb[dR] = pR;
  });
  Object.keys(fechRb).forEach(function (dF) {
    var pF = cleanNumber_(fechRb[dF]);
    if (!(pF > 0)) return;
    var pAtual = cleanNumber_(mapaPrecosRb[dF]);
    if (!(pAtual > 0) || Math.abs(pAtual - pF) / pF > 0.02) mapaPrecosRb[dF] = pF;
  });
  var datasRb = Object.keys(mapaPrecosRb).sort();
  var precoCarryRb = function (date) {
    var p = cleanNumber_(mapaPrecosRb[date]);
    if (p > 0) return p;
    var melhor = '';
    for (var di = 0; di < datasRb.length; di++) { if (datasRb[di] <= date) melhor = datasRb[di]; else break; }
    return melhor ? cleanNumber_(mapaPrecosRb[melhor]) : 0;
  };
  // Performance: a posição (quantidade/custo/PM) só muda nas datas de
  // movimentação. Recalcular calculatePosition_ para cada dia era
  // O(dias × movimentações) e estourava o timeout em retroativos longos.
  // Calcula uma vez por subconjunto distinto e reutiliza nos dias
  // seguintes (o valor de mercado é quantidade × preço do dia).
  // Prefixo por DATA BRUTA (mesmo subconjunto do filter original); a
  // ordenação cronológica continua dentro de calculatePosition_.
  var contribsOrdenadas = contributions.slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)) || (Number(a.row) || 0) - (Number(b.row) || 0); });
  var datasContrib = contribsOrdenadas.map(function (c) { return String(c.date).slice(0, 10); });
  var posCacheRb = {};
  var posicaoNaDataRb = function (date) {
    var lo = 0, hi = datasContrib.length;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (datasContrib[mid] <= date) lo = mid + 1; else hi = mid; }
    var chave = String(lo);
    if (!posCacheRb[chave]) posCacheRb[chave] = calculatePosition_(contribsOrdenadas.slice(0, lo), 0);
    return posCacheRb[chave];
  };
  for (var i = 0; i < all.length; i++) {
    var row = all[i];
    if (!row[0] || toIsoDate_(row[0]) < fromIso) { output.push(row); continue; }
    var date = toIsoDate_(row[0]);
    var price = precoCarryRb(date);
    if (!(price > 0)) { output.push(row); continue; }
    algum = true;
    var oldUsd = cleanNumber_(row[1]);
    var oldBrl = cleanNumber_(row[2]);
    var fx = cleanNumber_(row[6]) > 0 ? cleanNumber_(row[6]) : (cleanNumber_(fxSerieRb[date]) > 0 ? cleanNumber_(fxSerieRb[date]) : (cotacaoDolarDoDiaExata_(date) || (oldUsd > 0 && oldBrl > 0 ? oldBrl / oldUsd : (date === toIsoDate_(new Date()) ? getExchangeRate_() : 0))));
    var posRb = posicaoNaDataRb(date);
    var valorRb = posRb.quantityBtc * price;
    output.push([serialMeioDia_(date), valorRb, fx > 0 ? valorRb * fx : oldBrl, posRb.quantityBtc, posRb.averagePrice, price, fx || row[6] || '']);
  }
  if (!algum) { rebuildMonthlyHistory_(ss, contributions); SpreadsheetApp.flush(); return all; }
  // Trava de fechamento da repreçificação: mesmo nº de linhas; cada linha
  // reescrita fecha (valor = quantidade × preço; R$ = US$ × câmbio gravado)
  // e quantidade/custo vêm só das movimentações. Linha que não fecha fica
  // como estava — repreçificar nunca distorce o histórico.
  if (output.length !== all.length) throw new Error('Rebuild abortado: número de linhas do Diário mudaria (' + all.length + ' → ' + output.length + ').');
  for (var vi = 0; vi < output.length; vi++) {
    var oRow = output[vi];
    if (!oRow[0]) continue;
    var vUsd = cleanNumber_(oRow[1]), vBrl = cleanNumber_(oRow[2]), vQty = cleanNumber_(oRow[3]), vPrice = cleanNumber_(oRow[5]), vFx = cleanNumber_(oRow[6]);
    var fechaUsd = Math.abs(vUsd - vQty * vPrice) <= Math.max(0.01, Math.abs(vUsd) * 1e-9);
    var fechaBrl = !(vFx > 0) || Math.abs(vBrl - vUsd * vFx) <= Math.max(0.01, Math.abs(vBrl) * 1e-9);
    if (!fechaUsd || !fechaBrl) {
      var origRow = null;
      for (var oi = 0; oi < all.length; oi++) { if (all[oi][0] && toIsoDate_(all[oi][0]) === toIsoDate_(oRow[0])) { origRow = all[oi]; break; } }
      if (origRow) output[vi] = origRow;
    }
  }
  output.sort(function (a, b) { return (a[0] ? a[0].getTime() : 0) - (b[0] ? b[0].getTime() : 0); });
  // Perf (182): com a planilha já ordenada por data (caso normal),
  // escreve só o trecho contíguo que mudou — reescrever as ~1.800
  // linhas a cada salvamento custava segundos. Fora de ordem, mantém
  // a escrita completa (que também reordena).
  var ordenadaRb = true, ultimaDataRb = '';
  for (var oiRb = 0; oiRb < all.length; oiRb++) {
    if (!all[oiRb][0]) continue;
    var dOiRb = toIsoDate_(all[oiRb][0]);
    if (dOiRb < ultimaDataRb) { ordenadaRb = false; break; }
    ultimaDataRb = dOiRb;
  }
  var iniWRb = -1, fimWRb = -1;
  if (ordenadaRb) {
    for (var wiRb = 0; wiRb < output.length; wiRb++) {
      var oWRb = output[wiRb], aWRb = all[wiRb];
      var igualWRb = (!oWRb[0] && !aWRb[0]) || (oWRb[0] && aWRb[0] &&
        toIsoDate_(oWRb[0]) === toIsoDate_(aWRb[0]) &&
        cleanNumber_(oWRb[1]) === cleanNumber_(aWRb[1]) &&
        cleanNumber_(oWRb[2]) === cleanNumber_(aWRb[2]) &&
        cleanNumber_(oWRb[3]) === cleanNumber_(aWRb[3]) &&
        cleanNumber_(oWRb[4]) === cleanNumber_(aWRb[4]) &&
        cleanNumber_(oWRb[5]) === cleanNumber_(aWRb[5]) &&
        cleanNumber_(oWRb[6]) === cleanNumber_(aWRb[6]));
      if (!igualWRb) { if (iniWRb < 0) iniWRb = wiRb; fimWRb = wiRb; }
    }
  }
  if (ordenadaRb && iniWRb >= 0) {
    dailySheet.getRange(2 + iniWRb, 1, fimWRb - iniWRb + 1, 7).setValues(output.slice(iniWRb, fimWRb + 1));
    bumpDiarioVersao_();
  } else if (!ordenadaRb) {
    dailySheet.getRange(2, 1, output.length, 7).setValues(output);
    bumpDiarioVersao_();
  }
  try { props_().deleteProperty('DAILY_BACKFILL_AT'); } catch (eGate) {}
  rebuildMonthlyHistory_(ss, contributions);
  SpreadsheetApp.flush();
  return output;
}

/**
 * Reprocessa APENAS as últimas `days` linhas do Histórico Diário (padrão 60),
 * em vez do histórico inteiro. Mantém a mesma lógica do rebuild completo, mas
 * reescreve só o range recente — evita custo O(n) e risco de timeout no snapshot
 * diário. O recálculo de cada dia usa todos os aportes com data <= aquele dia,
 * então os valores ficam idênticos ao do rebuild completo.
 */
function rebuildRecentDailyUnlocked_(ss, days) {
  var dailySheet = ss.getSheetByName(APP.SHEETS.DAILY);
  if (!dailySheet || dailySheet.getLastRow() < 2) return;
  var lastRow = dailySheet.getLastRow();
  var window = Math.max(1, Math.round(days || 60));
  var startRow = Math.max(2, lastRow - window + 1);   // primeira linha a recalcular
  var count = lastRow - startRow + 1;
  var contributions = readContributions_(ss);
  var values = dailySheet.getRange(startRow, 1, count, 7).getValues();
  var output = [];
  values.forEach(function (row) {
    if (!row[0] || !cleanNumber_(row[5])) { output.push(row); return; }
    var date = toIsoDate_(row[0]);
    var oldUsd = cleanNumber_(row[1]);
    var oldBrl = cleanNumber_(row[2]);
    var fx = cleanNumber_(row[6]) > 0 ? cleanNumber_(row[6]) : (date === toIsoDate_(new Date()) ? getExchangeRate_() : (cotacaoDolarDoDiaExata_(date) || (oldUsd > 0 && oldBrl > 0 ? oldBrl / oldUsd : 0)));
    var price = cleanNumber_(row[5]);
    var state = calculatePosition_(contributions.filter(function (c) { return c.date <= date; }), price);
    output.push([serialMeioDia_(date), state.marketValueUsd, fx > 0 ? state.marketValueUsd * fx : oldBrl, state.quantityBtc, state.averagePrice, price, fx || row[6] || '']);
  });
  dailySheet.getRange(startRow, 1, count, 7).setValues(output);
  bumpDiarioVersao_();
  rebuildMonthlyHistory_(ss);
  SpreadsheetApp.flush();
}

function validateContributionPayload_(payload) {
  if (!payload.date || !/^\d{4}-\d{2}-\d{2}$/.test(String(payload.date))) throw new Error('Informe uma data válida.');
  var date = fromIsoDate_(payload.date);
  if (isNaN(date.getTime())) throw new Error('Data inválida.');
  if (Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy-MM-dd') !== String(payload.date)) throw new Error('Data inexistente. Confira o dia e o mês.');
  if (String(payload.date) > toIsoDate_(new Date())) {
    throw new Error('Data futura não é permitida. Use a data do aporte (hoje ou anterior).');
  }
  // 573 (D2): texto digitado passa pelo parser antes da faixa —
  // "abc" virava 0 no cleanNumber_ e caia na mensagem generica de
  // faixa; agora recebe a mensagem especifica do campo, como ja
  // acontecia com "12a34". Numero (JSON) e vazio mantem o caminho
  // antigo e as mensagens de faixa.
  function numDigitado573_(v, rotulo) {
    if (typeof v === 'string' && v.trim() !== '') {
      var p573 = parseNumberInput_(v);
      if (!p573.ok) throw new Error(rotulo + ': ' + p573.error);
      return p573.value;
    }
    return cleanNumber_(v);
  }
  var price = numDigitado573_(payload.price, 'Cotação');
  var amount = numDigitado573_(payload.amount, 'Valor');
  if (!(price > 0)) throw new Error('A cotação deve ser maior que zero.');
  if (!(amount > 0)) throw new Error('O valor deve ser maior que zero.');
  var currency = String(payload.currency || 'USD').toUpperCase();
  if (['USD', 'BRL'].indexOf(currency) === -1) throw new Error('Moeda inválida.');
  var type = String(payload.type || 'buy').toLowerCase();
  if (['buy', 'sell', 'compra', 'venda'].indexOf(type) === -1) throw new Error('Tipo inválido.');
}

/** Garante que o caixa não fica negativo em nenhum ponto da cronologia. */
function validarCaixaCronologico_(items, market) {
  var ordenado = (items || []).slice().sort(function (a, b) {
    return String(a.date || '').localeCompare(String(b.date || '')) || (Number(a.row) || 0) - (Number(b.row) || 0);
  });
  var saldo = 0;
  var fxNow = market && market.usdBrl ? market.usdBrl : 1;
  ordenado.forEach(function (c) {
    if (c.isCoinAdjustment) return;
    if (normalizeOrigin_(c.origin) === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT || normalizeOrigin_(c.origin) === CONTRIBUTION_ORIGIN.AAVE_PARTIAL) return;
    var amount = Number(c.amountUsd) || 0;
    var saldoAntes = saldo;
    if (c.isAdjustment) saldo += amount;
    else if (amount < 0) saldo += Math.abs(amount);
    else if (c.origin === CONTRIBUTION_ORIGIN.CASH || c.origin === CONTRIBUTION_ORIGIN.CASH_SPECIAL) saldo -= amount;
    // Tolerância de meio centavo DA MOEDA da linha (189): em BRL,
    // R$0,01 acima do disponível é US$0,0018 — a tolerância fixa
    // antiga deixava a retroativa passar.
    var fxEpsMsg = cleanNumber_(c.usdBrl) > 0 ? cleanNumber_(c.usdBrl) : ((cleanNumber_(c.priceUsd) > 0 && cleanNumber_(c.priceBrl) > 0) ? cleanNumber_(c.priceBrl) / cleanNumber_(c.priceUsd) : fxNow);
    var epsCron = String(c.currency || 'USD').toUpperCase() === 'BRL' && fxEpsMsg > 0 ? 0.005 / fxEpsMsg : 1e-6;
    if (saldo < -epsCron) {
      // Mensagem clara (B02+B38): data DD/MM/AAAA, disponível antes da
      // linha, pedido (o que ela debita do caixa) e a falta, na moeda
      // da movimentação pelo câmbio da própria linha.
      var fxMsg = cleanNumber_(c.usdBrl) > 0 ? cleanNumber_(c.usdBrl) : ((cleanNumber_(c.priceUsd) > 0 && cleanNumber_(c.priceBrl) > 0) ? cleanNumber_(c.priceBrl) / cleanNumber_(c.priceUsd) : fxNow);
      var pedidoMsg = Math.max(0, saldoAntes - saldo);
      // Nomeia o caixa da origem da linha (B41): o bloqueio cronológico
      // é do caixa total na data, mas a mensagem diz de qual caixa o
      // aporte sairia (normal/especial).
      var nomeCaixa = c.origin === CONTRIBUTION_ORIGIN.CASH_SPECIAL ? 'caixa especial' : (c.origin === CONTRIBUTION_ORIGIN.CASH ? 'caixa normal' : 'caixa');
      throw new Error('O ' + nomeCaixa + ' ficaria negativo em ' + dataBr_(c.date) + ': disponível líquido na data ' + caixaMsgMoney_(Math.max(0, saldoAntes), c.currency, fxMsg) + ', pedido ' + caixaMsgMoney_(pedidoMsg, c.currency, fxMsg) + ' (faltam ' + caixaMsgMoney_(Math.abs(saldo), c.currency, fxMsg) + '). Ajuste a cronologia dos aportes/vendas.');
    }
  });
}

function ehAjusteMoeda196_(item) {
  if (!item) return false;
  if (normalizeOrigin_(item.origin) === CONTRIBUTION_ORIGIN.COIN_ADJUSTMENT) return true;
  return item.isCoinAdjustment === true && !item.isSupplyOut &&
    normalizeOrigin_(item.origin) !== CONTRIBUTION_ORIGIN.SUPPLY_OUT;
}

// Investidor efetivo de uma linha para saldos/posição (196): ajuste de
// moedas legado (observação na coluna Investidor, ex. "Ajuste de
// moedas") não é um investidor — o delta pertence ao investidor real.
// Sem isto, o balde "Ajuste de moedas" nasce em zero e qualquer taxa
// negativa bloqueia compras/vendas válidas.
function investidorEfetivo196_(item, conhecidos) {
  var inv = String((item && item.investor) || 'Principal').trim() || 'Principal';
  if (!ehAjusteMoeda196_(item)) return inv;
  var chaves = Object.keys(conhecidos || {});
  if (normalizeOrigin_(inv) !== CONTRIBUTION_ORIGIN.COIN_ADJUSTMENT && conhecidos[investorKey_(inv)]) return inv;
  if (chaves.length === 1) return conhecidos[chaves[0]];
  return conhecidos['principal'] || (chaves.length ? conhecidos[chaves[0]] : 'Principal');
}

function investidoresConhecidos196_(items) {
  var conhecidos = {};
  (items || []).forEach(function (item) {
    if (!item || ehAjusteMoeda196_(item)) return;
    if ((item.isAdjustment && !item.isCoinAdjustment) || item.origin === CONTRIBUTION_ORIGIN.ADJUSTMENT) return;
    var inv = String(item.investor || 'Principal').trim() || 'Principal';
    var k = investorKey_(inv);
    if (!conhecidos[k]) conhecidos[k] = inv;
  });
  return conhecidos;
}

function validateLedgerBalances_(items) {
  var conhecidos = investidoresConhecidos196_(items);
  var balances = {};
  // Ordem cronológica por DIA (196): dentro do mesmo dia, aquisições
  // entram antes das vendas e o ajuste de moedas fecha o dia (ele é a
  // reconciliação com a carteira real, não uma operação com hora). O
  // createdAt é o instante do REGISTRO (uma compra retroativa é
  // registrada hoje) e não pode fazer uma compra do dia deixar de
  // cobrir o ajuste/venda do mesmo dia.
  function categoriaDia_(item) {
    if (ehAjusteMoeda196_(item) || item.isSupplyOut ||
        normalizeOrigin_(item.origin) === CONTRIBUTION_ORIGIN.SUPPLY_OUT) return 2;
    return (Number(item.quantity) || 0) > 0 ? 0 : 1;
  }
  var ordenados = (items || []).slice().sort(function (a, b) {
    var da = dataEfetiva_(a, items), db = dataEfetiva_(b, items);
    if (da !== db) return da.localeCompare(db);
    var ca = categoriaDia_(a), cb = categoriaDia_(b);
    if (ca !== cb) return ca - cb;
    var ma = criadoMs_(a.createdAt), mb = criadoMs_(b.createdAt);
    if (ma !== null && mb !== null && ma !== mb) return ma - mb;
    return (Number(a.row) || 0) - (Number(b.row) || 0);
  });
  ordenados.forEach(function (item) {
    // Correções (caixa/moeda) não são operações: não entram nesta validação.
    // Elas guardam a observação na coluna Investidor, então não podem ser
    // tratadas como se fossem um investidor com cotas negativas.
    // Ajuste de caixa e a ponta de ENTRADA do supply não são operações.
    // Ajuste de BTC e a ponta de SAÍDA do supply movem BTC e entram na conta.
    if ((item.isAdjustment && !item.isCoinAdjustment) ||
        item.origin === CONTRIBUTION_ORIGIN.ADJUSTMENT ||
        item.origin === CONTRIBUTION_ORIGIN.AAVE_PARTIAL ||
        (item.origin === CONTRIBUTION_ORIGIN.SUPPLY_IN)) return;
    var investor = investidorEfetivo196_(item, conhecidos);
    var antes = balances[investor] || 0;
    var delta = Number(item.quantity) || 0;
    balances[investor] = antes + delta;
    if (balances[investor] < -0.5e-8) {
      var rotulo = ehAjusteMoeda196_(item) ? 'o ajuste de moedas' : (delta < 0 ? 'a venda' : 'a movimentação');
      throw new Error('A movimentação deixaria a posição de ' + investor + ' com saldo negativo em ' + dataBr_(item.date) +
        ': saldo antes ' + Math.max(0, antes).toFixed(8) + ' BTC, ' + rotulo + ' de ' + Math.abs(delta).toFixed(8) +
        ' BTC (faltam ' + Math.abs(balances[investor]).toFixed(8) + ' BTC).');
    }
  });
}

// -----------------------------------------------------------------------------
// CAIXA
// -----------------------------------------------------------------------------
//
// O caixa é o dinheiro disponível para novos aportes, derivado inteiramente da
// aba Aportes (nenhuma outra fonte de verdade). Fórmula:
//
//   Caixa = Σ(vendas)  −  Σ(aportes com Origem "Caixa")  +  Σ(ajustes manuais)
//
//  - Venda de BTC (amountUsd < 0) abastece o caixa com o valor recebido.
//  - Aporte com Origem "Caixa" consome o caixa (é compra de BTC paga com o caixa).
//  - Linha de Origem "Ajuste" (qty = 0) soma/subtrai direto no caixa para corrigir
//    o saldo real (ex.: sacou parte do caixa para outra finalidade).
//
// Valores são mantidos em USD internamente (mesma base do resto do sistema) e o
// câmbio BRL vem do câmbio implícito de cada linha, com fallback no câmbio atual.

/** Calcula o saldo do caixa em USD e BRL a partir das linhas da aba Aportes. */
function calculateCash_(contributions, market) {
  contributions = (contributions || []).slice().sort(function (a, b) {
    return String(a.date || '').localeCompare(String(b.date || '')) || (Number(a.row) || 0) - (Number(b.row) || 0);
  });
  var fxNow = market && market.usdBrl ? market.usdBrl : getExchangeRate_();
  var usd = 0;
  var brl = 0;
  var salesUsd = 0;
  var usedUsd = 0;
  var adjustmentsUsd = 0;

  contributions.forEach(function (item) {
    // Ajuste de moeda não movimenta caixa (valor é sempre 0).
    if (item.isCoinAdjustment) return;
    var amount = Number(item.amountUsd) || 0;
    var lineFx = (item.priceBrl && item.priceUsd) ? item.priceBrl / item.priceUsd : fxNow;

    if (item.isAdjustment) {
      // Ajuste: o valor (com sinal) vai direto para o caixa.
      usd += amount;
      brl += amount * lineFx;
      adjustmentsUsd += amount;
    } else if (normalizeOrigin_(item.origin) === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT || normalizeOrigin_(item.origin) === CONTRIBUTION_ORIGIN.AAVE_PARTIAL) {
      // Venda casada da liquidação Aave: o BTC é vendido para pagar a dívida,
      // então o valor sai para a Aave e NÃO vira caixa do usuário.
    } else if (amount < 0) {
      // Venda: proceeds entram no caixa.
      var proceeds = Math.abs(amount);
      usd += proceeds;
      brl += proceeds * lineFx;
      salesUsd += proceeds;
    } else if ((item.origin === CONTRIBUTION_ORIGIN.CASH || item.origin === CONTRIBUTION_ORIGIN.CASH_SPECIAL) && amount > 0) {
      // Aporte pago com o caixa (normal ou especial): consome o saldo total.
      usd -= amount;
      brl -= amount * lineFx;
      usedUsd += amount;
    }
  });

  // balanceUsd é a fonte de verdade. balanceBrl aqui usa o câmbio histórico por
  // linha (informativo); o dashboard NÃO usa este campo — ele reconverte o
  // balanceUsd pelo câmbio atual, para refletir o "caixa disponível hoje" em BRL.
  return {
    balanceUsd: usd,
    balanceBrl: brl,
    salesUsd: salesUsd,
    usedUsd: usedUsd,
    adjustmentsUsd: adjustmentsUsd,
    usdBrl: fxNow
  };
}

/** Deriva normal/especial em BRL da mesma base histórica do caixa. */
function cashBrlFields_(cash, market) {
  // Mesmo câmbio atual em card, Editar caixa e patrimônio BRL.
  // BRL em centavos com normal como resíduo (B72): as parcelas
  // exibidas somam o total exibido. O total BRL nasce do saldo
  // EXATO (B103), para o alvo em R$ digitado ser o exibido.
  var fx = cleanNumber_(market && market.usdBrl) || cleanNumber_(cash && cash.usdBrl) || 1;
  var c = caixaCentavos_(cash && cash.balanceUsd, cash && cash.specialUsd);
  cash.balanceBrl = round2_(c.totalExato * fx);
  cash.specialBrl = round2_(c.specialExato * fx);
  cash.normalBrl = round2_(cash.balanceBrl - cash.specialBrl);
  cash.normalUsd = c.normalUsd;
  cash.specialUsd = c.specialUsd;
  cash.totalExato = c.totalExato;
  cash.specialExato = c.specialExato;
  cash.normalExato = c.normalExato;
  return cash;
}

/** Investidor principal: dono dos ajustes de caixa sem atribuição. */
function investidorPrincipal_(contributions) {
  var gross = {};
  (contributions || []).forEach(function (c) {
    if (c.isAdjustment || c.isCoinAdjustment) return;
    var inv = String(c.investor || 'Principal');
    gross[inv] = (gross[inv] || 0) + Math.abs(cleanNumber_(c.amountUsd));
  });
  var nomes = Object.keys(gross);
  if (!nomes.length) return 'Principal';
  if (gross['Principal'] !== undefined) return 'Principal';
  nomes.sort(function (a, b) { return gross[b] - gross[a] || a.localeCompare(b); });
  return nomes[0];
}

/** Caixa atribuído por investidor: vendas − compras com caixa/especial +
 *  ajustes (sem atribuição → principal). A reserva especial global é
 *  rateada pelos saldos positivos. Σ investidores = caixa global, ao
 *  centavo, em USD e BRL — sem dupla contagem entre investidores. */
function calculateCashByInvestor_(contributions, market, cashGlobal) {
  var principal = investidorPrincipal_(contributions);
  var fx = cleanNumber_(market && market.usdBrl) || cleanNumber_(cashGlobal && cashGlobal.usdBrl) || 1;
  var porInv = {};
  var garante = function (inv) {
    if (!porInv[inv]) porInv[inv] = { balanceUsd: 0, salesUsd: 0, usedUsd: 0, adjustmentsUsd: 0 };
    return porInv[inv];
  };
  garante(principal);
  (contributions || []).forEach(function (item) {
    if (item.isCoinAdjustment) return;
    var amount = Number(item.amountUsd) || 0;
    if (item.isAdjustment) {
      var aAdj = garante(principal);
      aAdj.balanceUsd += amount; aAdj.adjustmentsUsd += amount;
      return;
    }
    var inv = String(item.investor || 'Principal');
    var a = garante(inv);
    if (normalizeOrigin_(item.origin) === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT || normalizeOrigin_(item.origin) === CONTRIBUTION_ORIGIN.AAVE_PARTIAL) return;
    if (amount < 0) { a.balanceUsd += Math.abs(amount); a.salesUsd += Math.abs(amount); }
    else if ((item.origin === CONTRIBUTION_ORIGIN.CASH || item.origin === CONTRIBUTION_ORIGIN.CASH_SPECIAL) && amount > 0) { a.balanceUsd -= amount; a.usedUsd += amount; }
  });
  var totalGlobal = round2_(cleanNumber_(cashGlobal && cashGlobal.balanceUsd));
  var specialGlobal = round2_(cleanNumber_(cashGlobal && cashGlobal.specialUsd));
  var nomes = Object.keys(porInv);
  nomes.forEach(function (inv) { porInv[inv].balanceUsd = round2_(porInv[inv].balanceUsd); });
  var somaBal = nomes.reduce(function (acc, inv) { return acc + porInv[inv].balanceUsd; }, 0);
  porInv[principal].balanceUsd = round2_(porInv[principal].balanceUsd + (totalGlobal - round2_(somaBal)));
  var positivos = nomes.filter(function (inv) { return porInv[inv].balanceUsd > 0; });
  var somaPos = positivos.reduce(function (acc, inv) { return acc + porInv[inv].balanceUsd; }, 0);
  nomes.forEach(function (inv) {
    porInv[inv].specialUsd = (somaPos > 0 && porInv[inv].balanceUsd > 0) ? round2_(specialGlobal * porInv[inv].balanceUsd / somaPos) : 0;
  });
  var somaEsp = nomes.reduce(function (acc, inv) { return acc + porInv[inv].specialUsd; }, 0);
  if (positivos.length) {
    var maiorPos = positivos.slice().sort(function (a, b) { return porInv[b].balanceUsd - porInv[a].balanceUsd; })[0];
    porInv[maiorPos].specialUsd = round2_(porInv[maiorPos].specialUsd + (specialGlobal - round2_(somaEsp)));
  }
  var totalBrlGlobal = round2_(cleanNumber_(cashGlobal && cashGlobal.balanceBrl));
  var specialBrlGlobal = round2_(cleanNumber_(cashGlobal && cashGlobal.specialBrl));
  // Especial em BRL nasce do exato global (189): ratear os centavos de
  // USD e reconverter derivava centavos entre investidores e o total.
  var specialExatoGlobal = cleanNumber_(cashGlobal && cashGlobal.specialExato) > 0 ? cleanNumber_(cashGlobal.specialExato) : specialGlobal;
  nomes.forEach(function (inv) {
    var a = porInv[inv];
    a.normalUsd = round2_(a.balanceUsd - a.specialUsd);
    a.balanceBrl = round2_(a.balanceUsd * fx);
    var shareExato = (somaPos > 0 && a.balanceUsd > 0) ? specialExatoGlobal * a.balanceUsd / somaPos : 0;
    a.specialBrl = round2_(shareExato * fx);
    a.salesUsd = round2_(a.salesUsd); a.usedUsd = round2_(a.usedUsd); a.adjustmentsUsd = round2_(a.adjustmentsUsd);
  });
  var somaBrl = nomes.reduce(function (acc, inv) { return acc + porInv[inv].balanceBrl; }, 0);
  porInv[principal].balanceBrl = round2_(porInv[principal].balanceBrl + (totalBrlGlobal - round2_(somaBrl)));
  var somaEspBrl = nomes.reduce(function (acc, inv) { return acc + porInv[inv].specialBrl; }, 0);
  if (positivos.length) {
    var maiorPosBrl = positivos.slice().sort(function (a, b) { return porInv[b].balanceUsd - porInv[a].balanceUsd; })[0];
    porInv[maiorPosBrl].specialBrl = round2_(porInv[maiorPosBrl].specialBrl + (specialBrlGlobal - round2_(somaEspBrl)));
  }
  nomes.forEach(function (inv) { porInv[inv].normalBrl = round2_(porInv[inv].balanceBrl - porInv[inv].specialBrl); });
  return { principalInvestor: principal, byInvestor: porInv };
}

function cashAudit_(cash) {
  // Componentes em centavos que fecham na exibição (B72):
  // vendas − usos + ajustes = calculado, ao centavo.
  var sales = round2_(cleanNumber_(cash && cash.salesUsd));
  var used = round2_(cleanNumber_(cash && cash.usedUsd));
  var adjustments = round2_(cleanNumber_(cash && cash.adjustmentsUsd));
  var computed = round2_(sales - used + adjustments);
  var balance = cleanNumber_(cash && cash.balanceUsd);
  return {
    salesUsd: sales,
    usedUsd: used,
    adjustmentsUsd: adjustments,
    computedUsd: computed,
    diff: round2_(balance - computed),
    specialUsd: cleanNumber_(cash && cash.specialUsd),
    normalUsd: cleanNumber_(cash && cash.normalUsd)
  };
}

/** Caixa sempre derivado do ledger vigente; reserva especial apenas limitada ao total. */
function reconcileCash_(ss, market) {
  var ledger = readContributions_(ss);
  var cash = calculateCash_(ledger, market);
  var total = Math.max(0, cleanNumber_(cash.balanceUsd));
  // Teto só de exibição: não grava o teto na propriedade, senão uma queda
  // temporária do caixa destruía a reserva e ela não voltava.
  var special = Math.min(Math.max(0, getSpecialCashUsd_(total)), total);
  cash.specialUsd = special;
  cash.normalUsd = Math.max(0, total - special);
  cashBrlFields_(cash, market);
  cash.audit = cashAudit_(cash);
  var cashInvRec = calculateCashByInvestor_(ledger, market, cash);
  cash.byInvestor = cashInvRec.byInvestor;
  cash.principalInvestor = cashInvRec.principalInvestor;
  return cash;
}

/** Endpoint: saldo atual do caixa (usado pelo dashboard). */
/**
 * Ajusta a QUANTIDADE de BTC para casar com a carteira real.
 * Use quando alguns sats se perdem em taxas de transferência (ou sobram de poeira)
 * e a posição do ledger divergir do saldo on-chain.
 *
 * payload: { targetQty?: number, deltaQty?: number, note?: string }
 * Grava uma linha com Origem 'Ajuste BTC', Aporte $ = 0 e Qtd = diferença.
 * Não mexe no caixa, não conta como compra/venda e não altera o custo investido.
 */
/**
 * 204: snapshot de mercado SEM rede (só cache são). O ajuste de moedas
 * não depende de spot/câmbio — quantidade e PM vêm do ledger — e uma
 * falha de rede dentro do lock abortava o ajuste inteiro.
 */
function mercadoCacheApenas_() {
  try {
    var cached = CacheService.getScriptCache().get(APP.CACHE.MARKET);
    if (cached) {
      var parsed = JSON.parse(cached);
      var btc = cleanNumber_(parsed && parsed.btcUsd), fx = cleanNumber_(parsed && parsed.usdBrl);
      if (btc > 1000 && btc < 10000000 && fx > 1 && fx < 20) return { btcUsd: btc, usdBrl: fx, btcBrl: btc * fx };
    }
  } catch (eCacheCoin) {}
  return { btcUsd: 0, usdBrl: 0, btcBrl: 0 };
}

function adjustCoin(payload) {
  exigirDonoWeb_();
  exigirSemPendenteAave_();
  payload = payload || {};
  var opAjuste = sanitizarRestoreOpId_(payload.opId);
  var hashAjuste = JSON.stringify({ targetQty: payload.targetQty, deltaQty: payload.deltaQty, investor: String(payload.investor || ''), replaceRow: Number(payload.replaceRow) || 0, note: String(payload.note || '') });
  // 200: duplo envio espera o status em vez de estourar no lock — a
  // primeira execução grava uma vez e o duplicado recebe jaConcluida.
  var responderAjusteConcluido_ = function (stOk) {
    if (stOk.hash && stOk.hash !== hashAjuste) throw new Error('Esta solicitação já foi concluída com outros valores. Recarregue a página e tente novamente.');
    var ssOk = getSpreadsheet_();
    var invOk = String(stOk.investor || payload.investor || 'Principal');
    var posOk = calculatePosition_(readContributions_(ssOk).filter(function (t) { return t.investor === invOk; }), mercadoCacheApenas_().btcUsd);
    return comLedgerAtual_(ssOk, { success: true, jaConcluida: true, message: stOk.message || 'Quantidade ajustada.', position: { quantityBtc: posicaoSatsLedger_(readContributions_(ssOk).filter(function (t) { return t.investor === invOk; })) / 1e8, averagePrice: posOk.averagePrice, costBasisUsd: posOk.costBasisUsd }, deltaBtc: cleanNumber_(stOk.deltaBtc) });
  };
  var travaAjuste = aguardarLockLedger_(opAjuste, hashAjuste, 'ajuste');
  if (travaAjuste.jaConcluida) return responderAjusteConcluido_(travaAjuste.jaConcluida);
  var lock = travaAjuste.lock;
  try {
    // 198: retry com o mesmo opId devolve o resultado já gravado.
    if (opAjuste) {
      var opAjusteAnterior = lerStatusLedgerOp_(opAjuste);
      if (opAjusteAnterior && opAjusteAnterior.estado === 'ok') {
        return responderAjusteConcluido_(opAjusteAnterior);
      }
    }
    conferirVersaoDataset224_(payload.baseDataVersion);
    var ss = getSpreadsheet_();
    var sheet = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
    if (!sheet) throw new Error('Aba "Aportes" não encontrada. Execute setupProject().');

    // 204: sem rede — spot/câmbio são só informativos na linha do
    // ajuste (preencherFxFaltantes_ completa a PTAX depois).
    var market = mercadoCacheApenas_();
    var fx = market.usdBrl || 0;
    var investorReq = String(payload.investor || 'all').trim() || 'all';
    var todasAportes = readContributions_(ss);

    // 197: edição de ajuste pode TROCAR o investidor. A linha antiga só
    // sai da planilha depois que o ledger candidato (sem ela, com a nova)
    // passar na validação cronológica de origem e destino.
    var replaceRow = Number(payload.replaceRow) || 0;
    var linhaAntiga = null;
    var investorOrigem = '';
    if (replaceRow > 1) {
      linhaAntiga = todasAportes.filter(function (t) { return Number(t.row) === replaceRow; })[0];
      if (!linhaAntiga || linhaAntiga.origin !== CONTRIBUTION_ORIGIN.COIN_ADJUSTMENT) throw new Error('A linha informada não é um ajuste de BTC editável.');
      // 198: identidade da linha aberta na tela — linha deslocada não
      // recebe a edição nem é apagada.
      conferirIdentidadeLinha_(linhaAntiga, payload.expected);
      investorOrigem = String(linhaAntiga.investor || 'Principal');
    }
    var semAntiga = todasAportes.filter(function (t) { return Number(t.row) !== replaceRow; });

    // Investidor destino: o pedido; 'all' cai no investidor da linha
    // antiga (edição) ou no único investidor com operações (novo).
    var investorAjuste = investorReq;
    if (investorReq === 'all') {
      if (linhaAntiga) {
        investorAjuste = investorOrigem;
      } else {
        var invsAjuste = {};
        todasAportes.forEach(function (t) {
          if (t.isAdjustment || t.isCoinAdjustment) return;
          invsAjuste[String(t.investor || 'Principal')] = true;
        });
        var chavesInvAjuste = Object.keys(invsAjuste);
        if (chavesInvAjuste.length > 1) throw new Error('Há mais de um investidor. Selecione o investidor para ajustar o BTC.');
        investorAjuste = chavesInvAjuste[0] || 'Principal';
      }
    }
    // 198: destino desconhecido bloqueia sem apagar/mover nada (o
    // ajuste não some para um investidor fantasma).
    if (investorKey_(investorAjuste) === investorKey_('Ajuste de moedas')) throw new Error('Investidor "Ajuste de moedas" não é um investidor. Selecione o investidor real; nada foi gravado.');
    exigirInvestidorConhecido_(investorAjuste, todasAportes, 'ajuste de quantidade BTC');

    // Posição do destino SEM a linha antiga: o alvo vale sobre ela e o
    // PM mantido é o do destino.
    var baseDestino = semAntiga.filter(function (t) { return t.investor === investorAjuste; });
    var atual = calculatePosition_(baseDestino, market.btcUsd);
    var qtdAtual = atual.quantityBtc;

    var deltaBtc;
    // 198/200: aritmética em satoshis inteiros somados do GRAVADO por
    // linha. Somar quantidades de 8 casas em float derivava 1 sat
    // entre a prévia (cliente) e o servidor na edição do ajuste
    // legado (artefato sub-sat gravado em float cheio).
    var qtdAtualSats = posicaoSatsLedger_(baseDestino);
    qtdAtual = qtdAtualSats / 1e8;
    if (payload.targetQty !== undefined && payload.targetQty !== null && String(payload.targetQty) !== '') {
      var alvoParse = parseNumberInput_(payload.targetQty);
      if (!alvoParse.ok) throw new Error('Quantidade: ' + alvoParse.error);
      var alvo = alvoParse.value;
      if (alvo < 0) throw new Error('A quantidade não pode ser negativa.');
      if (Math.abs(alvo * 1e8 - Math.round(alvo * 1e8)) > 1e-4) throw new Error('A quantidade deve ser múltiplo de 1 satoshi (no máximo 8 casas decimais).');
      deltaBtc = (Math.round(alvo * 1e8) - qtdAtualSats) / 1e8;
    } else if (payload.deltaQty !== undefined && payload.deltaQty !== null && String(payload.deltaQty) !== '') {
      var deltaParse = parseNumberInput_(payload.deltaQty);
      if (!deltaParse.ok) throw new Error('Ajuste: ' + deltaParse.error);
      if (Math.abs(deltaParse.value * 1e8 - Math.round(deltaParse.value * 1e8)) > 1e-4) throw new Error('O ajuste deve ser múltiplo de 1 satoshi (no máximo 8 casas decimais).');
      deltaBtc = Math.round(deltaParse.value * 1e8) / 1e8;
    } else {
      throw new Error('Informe a quantidade real de BTC ou o ajuste.');
    }
    if (!isFinite(deltaBtc)) throw new Error('Quantidade inválida.');
    var deltaSats = Math.round(deltaBtc * 1e8);
    deltaBtc = deltaSats / 1e8;

    var dataAjuste = toIsoDate_(new Date());
    // Delta zero em satoshis: ajuste de exatamente 1 sat é válido (171).
    if (deltaSats === 0) {
      if (!linhaAntiga) {
        return comLedgerAtual_(ss, {
          success: true,
          message: 'A quantidade já estava com esse valor.',
          position: { quantityBtc: qtdAtual, averagePrice: atual.averagePrice, costBasisUsd: atual.costBasisUsd },
          deltaBtc: 0
        });
      }
      // Edição com alvo igual à posição sem a linha antiga = remover o
      // ajuste. Valida a origem sem ele antes de excluir.
      validateLedgerBalances_(semAntiga);
      if (opAjuste) gravarStatusLedgerOp_(opAjuste, { estado: 'executando', hash: hashAjuste, tipo: 'ajuste-remover', row: replaceRow });
      sheet.deleteRow(replaceRow);
      deslocarReferenciasLinhaExcluida_(replaceRow);
      rebuildHistoriesFrom_(ss, linhaAntiga.date || dataAjuste);
      var posRemovido = calculatePosition_(readContributions_(ss).filter(function (t) { return t.investor === investorAjuste; }), market.btcUsd);
      posRemovido.quantityBtc = posicaoSatsLedger_(readContributions_(ss).filter(function (t) { return t.investor === investorAjuste; })) / 1e8;
      var msgRemovido = 'Ajuste removido: a posição de ' + investorAjuste + ' voltou a ' + posRemovido.quantityBtc.toFixed(8) + ' BTC.';
      if (opAjuste) gravarStatusLedgerOp_(opAjuste, { estado: 'ok', hash: hashAjuste, tipo: 'ajuste-remover', investor: investorAjuste, deltaBtc: 0, message: msgRemovido });
      return comLedgerAtual_(ss, {
        success: true,
        message: msgRemovido,
        position: { quantityBtc: posRemovido.quantityBtc, averagePrice: posRemovido.averagePrice, costBasisUsd: posRemovido.costBasisUsd },
        deltaBtc: 0
      });
    }
    if (qtdAtualSats + deltaSats < 0) throw new Error('O ajuste deixaria a posição de ' + investorAjuste + ' negativa.');

    // Ledger candidato: origem sem a linha antiga + destino com a nova.
    // Se a remoção quebra a cronologia da origem (ex.: o ajuste positivo
    // cobria uma venda posterior) ou o destino fica negativo em alguma
    // data, nada é gravado.
    var candidato = semAntiga.concat([{
      row: 999999999,
      date: dataAjuste,
      quantity: deltaBtc,
      amountUsd: 0,
      investor: investorAjuste,
      origin: CONTRIBUTION_ORIGIN.COIN_ADJUSTMENT,
      isCoinAdjustment: true,
      isAdjustment: false,
      createdAt: new Date().toISOString()
    }]);
    validateLedgerBalances_(candidato);

    // 224 (D3): a linha gravada carrega o custo do ajuste (valor =
    // delta de custo, cotação = PM mantido) — antes gravava valor 0 e
    // cotação do spot em cache (0 com cache frio), divergindo da
    // prévia "custo ±US$ X". O cálculo da posição ignora o valor em
    // ajuste de moedas (recalcula pelo PM), então gravar o custo não
    // muda nenhum total; só torna a linha fiel à prévia.
    var priceUsd = 0;
    var priceBrl = 0;
    if (String(sheet.getRange(1, NOTE_COLUMN).getValue() || '').trim() !== 'Observação') {
      sheet.getRange(1, NOTE_COLUMN).setValue('Observação').setFontWeight('bold');
    }
    if (String(sheet.getRange(1, CURRENCY_COLUMN).getValue() || '').trim() !== 'Moeda') {
      sheet.getRange(1, CURRENCY_COLUMN).setValue('Moeda').setFontWeight('bold');
    }
    var pmAntes = atual.averagePrice;
    // 224 (D3): delta de custo EXATO (PM × delta), igual à prévia do
    // cliente. Usar o custo arredondado em centavos como base fazia a
    // prévia e o gravado divergirem por centavos.
    var deltaCusto = pmAntes * deltaBtc;
    priceUsd = pmAntes;
    if (!(fx > 0)) fx = cleanNumber_(props_().getProperty(APP.PROPERTIES.LAST_FX)) || 0;
    priceBrl = priceUsd && fx > 0 ? priceUsd * fx : 0;
    var efeito = 'PM mantido em ' + formatMoney_(pmAntes, 'USD') + '; custo ' + (deltaCusto >= 0 ? '+' : '-') + formatMoney_(Math.abs(deltaCusto), 'USD');
    var motivo = sanitizeText_(payload.note || '', 180);
    if (!motivo && linhaAntiga) motivo = sanitizeText_(String(linhaAntiga.note || '').split(' · PM mantido')[0], 180);
    var nota = motivo ? (motivo + ' · ' + efeito) : efeito;
    var trocouInvestidor = !!(linhaAntiga && investorOrigem !== investorAjuste);
    if (trocouInvestidor) nota += ' · ajuste movido de ' + investorOrigem + ' para ' + investorAjuste;

    // 198: edição escreve NA MESMA linha (sem deleteRow+append): o
    // número da linha não muda, nenhuma outra linha se desloca e uma
    // falha no meio não apaga o ajuste antigo.
    if (opAjuste) gravarStatusLedgerOp_(opAjuste, { estado: 'executando', hash: hashAjuste, tipo: linhaAntiga ? 'ajuste-editar' : 'ajuste-criar', row: linhaAntiga ? replaceRow : 0 });
    var targetRow = linhaAntiga ? replaceRow : sheet.getLastRow() + 1;
    sheet.getRange(targetRow, 1, 1, CREATED_COLUMN).setValues([[
      fromIsoDate_(dataAjuste),
      'BTC',
      round2_(deltaCusto),
      priceUsd,
      priceBrl,
      deltaBtc,
      investorAjuste,
      CONTRIBUTION_ORIGIN.COIN_ADJUSTMENT,
      fx,
      new Date()
    ]]);
    try { sheet.getRange(targetRow, NOTE_COLUMN).setValue(nota); } catch (eNote) {}
    try { sheet.getRange(targetRow, CURRENCY_COLUMN).setValue('BTC'); } catch (eCur) {}
    formatContributionRow_(sheet, targetRow);

    rebuildHistoriesFrom_(ss, linhaAntiga && linhaAntiga.date < dataAjuste ? linhaAntiga.date : dataAjuste);
    var relidas = readContributions_(ss);
    var novo = calculatePosition_(relidas.filter(function (t) { return t.investor === investorAjuste; }), market.btcUsd);
    novo.quantityBtc = posicaoSatsLedger_(relidas.filter(function (t) { return t.investor === investorAjuste; })) / 1e8;
    var resposta = {
      success: true,
      message: 'Quantidade ajustada em ' + (deltaBtc >= 0 ? '+' : '') + deltaBtc.toFixed(8) + ' BTC (' +
        Math.round(Math.abs(deltaBtc) * 1e8).toLocaleString('pt-BR') + ' sats) · ' + efeito + '.' +
        (trocouInvestidor ? ' Ajuste movido de ' + investorOrigem + ' para ' + investorAjuste + '.' : ''),
      position: {
        quantityBtc: novo.quantityBtc,
        averagePrice: novo.averagePrice,
        costBasisUsd: novo.costBasisUsd
      },
      deltaBtc: deltaBtc
    };
    if (trocouInvestidor) {
      var posOrigem = calculatePosition_(relidas.filter(function (t) { return t.investor === investorOrigem; }), market.btcUsd);
      posOrigem.quantityBtc = posicaoSatsLedger_(relidas.filter(function (t) { return t.investor === investorOrigem; })) / 1e8;
      resposta.originPosition = { investor: investorOrigem, quantityBtc: posOrigem.quantityBtc, averagePrice: posOrigem.averagePrice, costBasisUsd: posOrigem.costBasisUsd };
    }
    if (opAjuste) gravarStatusLedgerOp_(opAjuste, { estado: 'ok', hash: hashAjuste, tipo: linhaAntiga ? 'ajuste-editar' : 'ajuste-criar', investor: investorAjuste, deltaBtc: deltaBtc, message: resposta.message });
    return comLedgerAtual_(ss, resposta);
  } catch (eAjuste) {
    if (opAjuste) gravarStatusLedgerOp_(opAjuste, { estado: 'falha', hash: hashAjuste, mensagem: eAjuste && eAjuste.message ? eAjuste.message : String(eAjuste || '') });
    throw eAjuste;
  } finally {
    lock.releaseLock();
  }
}

// ---------------------------------------------------------------------------
// Modo bandido: caderno fiscal SEPARADO do ledger.
// Guardamos aqui os ajustes feitos na visão fiscal (valor, cotação, quantidade,
// data, observação) e as linhas ocultadas. Nada disso entra em calculatePosition_,
// calculateCash_ ou em qualquer outro cálculo da carteira.
// ---------------------------------------------------------------------------
/** Linhas marcadas para IRPF que estão sem data na planilha (não entram no relatório). */
function irpfMissingDates_() {
  try {
    var sheet = getSpreadsheet_().getSheetByName(APP.SHEETS.CONTRIBUTIONS);
    if (!sheet || sheet.getLastRow() < 2) return [];
    var flags = lerIrpfFlag_();
    var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
    var out = [];
    values.forEach(function (row, i) {
      if (!row[0] && flags.indexOf(i + 2) >= 0) out.push(i + 2);
    });
    return out;
  } catch (e) { return []; }
}

function lerIrpfFlag_() {
  var raw = props_().getProperty('IRPF_FLAG');
  if (!raw) return [];
  try { var arr = JSON.parse(raw); return Array.isArray(arr) ? arr.map(Number) : []; } catch (e) { return []; }
}

/** Há algum dado fiscal que justifique reconstruir a aba IRPF? */
function irpfTemDados_() {
  try {
    if (lerIrpfFlag_().length) return true;
    if (lerIrpfHidden_().length) return true;
    if (Object.keys(lerIrpfOverrides_() || {}).length) return true;
    if (lerIrpfExtra_().length) return true;
  } catch (e) { return true; }
  return false;
}
function salvarIrpfFlag_(arr) {
  props_().setProperty('IRPF_FLAG', JSON.stringify((arr || []).map(Number)));
}

function lerIrpfOverrides_() {
  var raw = props_().getProperty('IRPF_ITEMS');
  if (!raw) return {};
  try { return JSON.parse(raw) || {}; } catch (e) { return {}; }
}
function salvarIrpfOverrides_(mapa) {
  props_().setProperty('IRPF_ITEMS', JSON.stringify(mapa || {}));
}
function lerIrpfHidden_() {
  var raw = props_().getProperty('IRPF_HIDDEN');
  if (!raw) return [];
  try { var arr = JSON.parse(raw); return Array.isArray(arr) ? arr : []; } catch (e) { return []; }
}

function lerIrpfPmMap_() {
  var raw = props_().getProperty('IRPF_PM_MAP');
  if (!raw) return {};
  try { var obj = JSON.parse(raw); return (obj && typeof obj === 'object' && !Array.isArray(obj)) ? obj : {}; } catch (e) { return {}; }
}
function salvarIrpfPmMap_(mapa) {
  props_().setProperty('IRPF_PM_MAP', JSON.stringify(mapa || {}));
}
function lerIrpfHiddenMap_() {
  var raw = props_().getProperty('IRPF_HIDDEN_MAP');
  if (!raw) return {};
  try { var obj = JSON.parse(raw); return (obj && typeof obj === 'object' && !Array.isArray(obj)) ? obj : {}; } catch (e) { return {}; }
}
function salvarIrpfHiddenMap_(mapa) {
  props_().setProperty('IRPF_HIDDEN_MAP', JSON.stringify(mapa || {}));
}
/**
 * Reconstrói a aba IRPF no MESMO formato da aba Aportes.
 * É um espelho somente-leitura do que está marcado para a Receita:
 * compras/vendas do ledger marcadas + lançamentos criados no painel.
 * Não é fonte de verdade e não entra em nenhum cálculo da carteira.
 */
/**
 * Marca a aba IRPF para reconstrução preguiçosa. O rebuild síncrono
 * (clearFormats + formatação) estourava o timeout do cliente e fazia
 * salvar/ocultar ajuste fiscal parecer inoperante, embora o dado já
 * estivesse gravado nas propriedades (a tela lê das propriedades).
 */
function marcarIrpfSheetDirty_() {
  try { props_().setProperty('IRPF_SHEET_DIRTY', '1'); } catch (eDirty) {}
}

function rebuildIrpfSheet_(ss) {
  ss = ss || getSpreadsheet_();
  var irpfExistia = !!ss.getSheetByName('IRPF');
  var sheet = ss.getSheetByName('IRPF') || ss.insertSheet('IRPF');
  // Perf (182): com cabeçalho já aplicado, não limpa formatos nem
  // refaz cabeçalho/larguras — clearContents preserva a formatação.
  var irpfCabecalhoOk = irpfExistia && String(sheet.getRange(1, 1).getValue() || '').trim() !== '';
  // Nunca chama rede aqui: o fx atual vem do último mercado salvo.
  var fxAtual = cleanNumber_(props_().getProperty(APP.PROPERTIES.LAST_FX)) || 1;
  var marcadas = lerIrpfFlag_();
  var overrides = lerIrpfOverrides_();
  var ocultas = lerIrpfHidden_().map(Number);
  var ocultasMap = lerIrpfHiddenMap_();
  Object.keys(ocultasMap).forEach(function (inv) { (ocultasMap[inv] || []).forEach(function (r) { if (ocultas.indexOf(Number(r)) < 0) ocultas.push(Number(r)); }); });

  var linhas = [];
  readContributions_(ss).forEach(function (t) {
    if (marcadas.indexOf(t.row) < 0) return;
    if (ocultas.indexOf(t.row) >= 0) return;
    var o = overrides[String(t.row)] || {};
    var preco = (o.priceUsd !== undefined && o.priceUsd !== null) ? o.priceUsd : t.priceUsd;
    var qtd = (o.quantity !== undefined && o.quantity !== null) ? o.quantity : t.quantity;
    var data = o.date || t.date;
    var fxLinha = (t.priceBrl && t.priceUsd) ? (t.priceBrl / t.priceUsd) : fxAtual;
    // O sinal é o da linha do ledger: ajuste de VENDA nunca vira compra
    // (overrides antigos gravados positivos são corrigidos aqui).
    var sinal = (cleanNumber_(t.quantity) < 0 || cleanNumber_(t.amountUsd) < 0) ? -1 : 1;
    qtd = sinal * Math.abs(cleanNumber_(qtd));
    // Valor declarado: se o dono corrigiu o valor no ajuste fiscal, ele manda.
    var valorLinha = (o.amountUsd !== undefined && o.amountUsd !== null && Number(o.amountUsd) !== 0)
      ? sinal * Math.abs(Number(o.amountUsd)) : preco * qtd;
    linhas.push([
      data, 'BTC', valorLinha, preco, preco * fxLinha, qtd,
      t.investor || 'Principal', t.origin, fxLinha
    ]);
  });
  lerIrpfExtra_().forEach(function (x) {
    var preco = cleanNumber_(x.priceUsd);
    var qtd = cleanNumber_(x.quantity);
    var fxLinha = cleanNumber_(x.fx) > 0 ? cleanNumber_(x.fx) : fxAtual;
    var valorExtra = (preco > 0 && qtd !== 0) ? preco * qtd : cleanNumber_(x.amountUsd);
    linhas.push([
      x.date, 'BTC', valorExtra, preco, preco * fxLinha, qtd,
      x.investor || 'Fiscal', 'Fiscal', fxLinha
    ]);
  });
  linhas.sort(function (a, b) { return String(a[0]).localeCompare(String(b[0])); });

  var irpfLinhasAntes = Math.max(0, sheet.getLastRow() - 1);
  sheet.clearContents();
  if (!irpfCabecalhoOk) sheet.clearFormats();
  var total = linhas.length;
  var cabecalho = APP.HEADERS.CONTRIBUTIONS.slice(0, FX_COLUMN - 1).concat([FX_HEADER]);
  sheet.getRange(1, 1, 1, FX_COLUMN).setValues([cabecalho]);
  if (total > 0) {
    sheet.getRange(2, 1, total, FX_COLUMN).setValues(linhas);
  }
  // Perf (182): mesmo nº de linhas com cabeçalho ok = formatos e
  // zebra já estão nas células (clearContents não os apaga).
  if (!(irpfCabecalhoOk && total === irpfLinhasAntes)) {
    applySheetStandard_(sheet, {
      columns: FX_COLUMN,
      formats: [
        { col: 1, fmt: 'dd/MM/yyyy' },
        { col: 3, fmt: '$#,##0.00;-$#,##0.00' },
        { col: 4, fmt: '$#,##0.00' },
        { col: 5, fmt: '"R$" #,##0.00' },
        { col: 6, fmt: '0.00000000' },
        { col: FX_COLUMN, fmt: '"R$" #,##0.0000' }
      ],
      widths: [96, 62, 118, 112, 122, 122, 112, 96, 104],
      somenteCorpo: irpfCabecalhoOk
    });
  }
  try { props_().deleteProperty('IRPF_SHEET_DIRTY'); } catch (eDirtyOk) {}
  return { linhas: total };
}

function lerIrpfExtra_() {
  var raw = props_().getProperty('IRPF_EXTRA');
  if (!raw) return [];
  try { var arr = JSON.parse(raw); return Array.isArray(arr) ? arr : []; } catch (e) { return []; }
}
function salvarIrpfExtra_(arr) {
  props_().setProperty('IRPF_EXTRA', JSON.stringify(arr || []));
}

function salvarIrpfHidden_(arr) {
  props_().setProperty('IRPF_HIDDEN', JSON.stringify(arr || []));
}

/**
 * Salva um ajuste FISCAL de uma compra (não altera a linha da aba Aportes).
 * payload: { row, date?, amountUsd?, priceUsd?, quantity?, note? }
 */
function setIrpfOverride(payload) {
  exigirDonoWeb_();
  payload = payload || {};
  var row = Number(payload.row);
  if (!row || row < 2) throw new Error('Registro inválido.');
  var cAve = readContributions_(getSpreadsheet_()).filter(function (c) { return Number(c.row) === row; })[0];
  if (!cAve) throw new Error('Registro inválido.');
  if (cAve && (cAve.origin === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT || normalizeOrigin_(cAve.origin) === CONTRIBUTION_ORIGIN.AAVE_PARTIAL || cAve.isSupplyOut || cAve.isSupplyIn)) throw new Error('Linha de colateral/liquidação Aave é gerenciada pelo empréstimo; o ajuste fiscal não pode ser editado aqui.');
  var mapa = lerIrpfOverrides_();
  var atual = mapa[String(row)] || {};
  // O sinal vem da linha do ledger: venda ajustada continua venda.
  var sinalFiscal = (cleanNumber_(cAve.quantity) < 0 || cleanNumber_(cAve.amountUsd) < 0) ? -1 : 1;
  // 204: data do ajuste fiscal validada (existente e não futura).
  if (payload.date !== undefined && payload.date !== null && String(payload.date) !== '' && !aaveDataPassada_(String(payload.date).slice(0, 10))) throw new Error('Data fiscal inválida, inexistente ou futura. Use hoje ou uma data passada.');
  var prox = {
    date: payload.date ? String(payload.date).slice(0, 10) : atual.date,
    amountUsd: payload.amountUsd !== undefined && payload.amountUsd !== '' ? sinalFiscal * Math.abs(payloadNumber_(payload.amountUsd, 'Valor fiscal')) : (atual.amountUsd !== undefined && atual.amountUsd !== null ? sinalFiscal * Math.abs(cleanNumber_(atual.amountUsd)) : atual.amountUsd),
    priceUsd: payload.priceUsd !== undefined && payload.priceUsd !== '' ? payloadNumber_(payload.priceUsd, 'Cotação fiscal') : atual.priceUsd,
    quantity: payload.quantity !== undefined && payload.quantity !== '' ? sinalFiscal * Math.abs(payloadNumber_(payload.quantity, 'Quantidade fiscal')) : (atual.quantity !== undefined && atual.quantity !== null ? sinalFiscal * Math.abs(cleanNumber_(atual.quantity)) : atual.quantity),
    note: payload.note !== undefined ? sanitizeText_(payload.note, 60) : atual.note
  };
  if (prox.priceUsd !== undefined && prox.priceUsd !== null && !(cleanNumber_(prox.priceUsd) > 0)) throw new Error('Informe a cotação do BTC.');
  if (prox.quantity !== undefined && prox.quantity !== null && !(Math.abs(cleanNumber_(prox.quantity)) > 0)) throw new Error('Informe a quantidade ' + (sinalFiscal < 0 ? 'vendida' : 'comprada') + '.');
  // 204: quantidade fiscal em satoshis inteiros (mínimo 1 sat).
  if (prox.quantity !== undefined && prox.quantity !== null && (Math.round(Math.abs(cleanNumber_(prox.quantity)) * 1e8) < 1 || Math.abs(Math.abs(cleanNumber_(prox.quantity)) * 1e8 - Math.round(Math.abs(cleanNumber_(prox.quantity)) * 1e8)) > 1e-4)) throw new Error('A quantidade fiscal deve ser múltiplo de 1 satoshi (no máximo 8 casas decimais; mínimo 0,00000001 BTC).');
  if (prox.quantity !== undefined && prox.quantity !== null) prox.quantity = sinalFiscal * Math.round(Math.abs(cleanNumber_(prox.quantity)) * 1e8) / 1e8;
  // Sanidade (defesa em profundidade): quantidade/valor absurdos de um
  // parse errado (ex.: 100000 BTC) nunca são gravados no ajuste fiscal.
  var qtdSan = Math.abs(cleanNumber_(prox.quantity)), precoSan = cleanNumber_(prox.priceUsd);
  if (qtdSan > 1000 || (precoSan > 0 && Math.abs(precoSan * qtdSan) > 100000000)) throw new Error('Quantidade fiscal incomum (' + qtdSan + ' BTC). Confira a quantidade — sanidade: nada foi salvo.');
  mapa[String(row)] = prox;
  salvarIrpfOverrides_(mapa);
  marcarIrpfSheetDirty_();
  return { success: true, message: 'Ajuste fiscal salvo. Sua carteira não foi alterada.', irpfOverrides: mapa };
}

/** Remove o ajuste fiscal de uma compra (volta ao que está no ledger). */
function removeIrpfOverride(row) {
  exigirDonoWeb_();
  var cAveR = readContributions_(getSpreadsheet_()).filter(function (c) { return Number(c.row) === Number(row); })[0];
  if (cAveR && (cAveR.origin === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT || normalizeOrigin_(cAveR.origin) === CONTRIBUTION_ORIGIN.AAVE_PARTIAL || cAveR.isSupplyOut || cAveR.isSupplyIn)) throw new Error('Linha de colateral/liquidação Aave é gerenciada pelo empréstimo; o ajuste fiscal não pode ser removido aqui.');
  var mapa = lerIrpfOverrides_();
  delete mapa[String(Number(row))];
  salvarIrpfOverrides_(mapa);
  marcarIrpfSheetDirty_();
  return { success: true, message: 'Ajuste fiscal removido.', irpfOverrides: mapa };
}

/**
 * Cria ou atualiza uma compra que existe SÓ no caderno fiscal.
 * Não entra na aba Aportes, não altera saldo, posição, PM nem históricos.
 * payload: { id?, date, amountUsd, priceUsd, quantity?, note? }
 */
function saveIrpfExtra(payload) {
  exigirDonoWeb_();
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return saveIrpfExtra_(payload); } finally { lock.releaseLock(); }
}

function saveIrpfExtra_(payload) {
  payload = payload || {};
  var data = String(payload.date || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) throw new Error('Informe uma data válida.');
  // 204: data fiscal existente e não futura (antes 2099/31-02 salvavam).
  if (!aaveDataPassada_(data)) throw new Error('Data fiscal inválida, inexistente ou futura. Use hoje ou uma data passada.');
  var requestId = String(payload.requestId || '').slice(0, 100);
  var requestHash = JSON.stringify({id:payload.id||'',date:data,price:payload.priceUsd||'',qty:payload.quantity||'',note:payload.note||'',investor:payload.investor||'',fx:payload.fx||'',fxSource:payload.fxSource||''});
  var reqCache = CacheService.getScriptCache();
  var idPendente = '';
  if (requestId) {
    try {
      var jaFeita = reqCache.get('irpf_req_' + escopoCache597_() + '_' + requestId);
      if (jaFeita) {
        var anterior = JSON.parse(jaFeita);
        if (anterior._hash && anterior._hash !== requestHash) throw new Error('Esta solicitação já foi concluída com outros valores. Recarregue a página e tente novamente.');
        return anterior;
      }
      var pendAntes = reqCache.get('irpf_pending_' + escopoCache597_() + '_' + requestId);
      if (pendAntes) {
        var pa = JSON.parse(pendAntes);
        if (pa.hash && pa.hash !== requestHash) throw new Error('Esta solicitação já foi iniciada com outros valores. Recarregue a página e tente novamente.');
        idPendente = String(pa.id || '');
      }
    } catch (eReq) { if (eReq && /já foi (concluída|iniciada)/.test(eReq.message)) throw eReq; }
  }
  var preco = payloadNumber_(payload.priceUsd, 'Cotação fiscal');
  var qtd = payloadNumber_(payload.quantity, 'Quantidade fiscal');
  if (!(preco > 0)) throw new Error('Informe a cotação do BTC.');
  // Quantidade com sinal: venda fiscal (negativa) é válida no caderno;
  // exigir > 0 fazia salvar venda fiscal falhar sem explicação útil.
  if (!(Math.abs(qtd) > 0)) throw new Error('Informe a quantidade ' + (qtd < 0 ? 'vendida' : 'comprada') + '.');
  // 204: quantidade fiscal em satoshis inteiros (mínimo 1 sat).
  if (Math.round(Math.abs(qtd) * 1e8) < 1 || Math.abs(Math.abs(qtd) * 1e8 - Math.round(Math.abs(qtd) * 1e8)) > 1e-4) throw new Error('A quantidade fiscal deve ser múltiplo de 1 satoshi (no máximo 8 casas decimais; mínimo 0,00000001 BTC).');
  qtd = (qtd < 0 ? -1 : 1) * Math.round(Math.abs(qtd) * 1e8) / 1e8;
  // Sanidade (defesa em profundidade): quantidade/valor absurdos de um
  // parse errado (ex.: 100000 BTC) nunca são gravados no caderno fiscal.
  if (Math.abs(qtd) > 1000 || Math.abs(preco * qtd) > 100000000) throw new Error('Quantidade fiscal incomum (' + Math.abs(qtd) + ' BTC). Confira a quantidade — sanidade: nada foi salvo.');
  // O valor pago é sempre derivado: cotação × quantidade.
  var valor = preco * qtd;
  var fxInfParsed = payload.fx !== undefined && payload.fx !== '' ? parseFxInput_(payload.fx) : { ok: true, value: 0 };
  if (!fxInfParsed.ok) throw new Error('Câmbio fiscal: ' + fxInfParsed.error);
  var fxInf = fxInfParsed.value;
  var fxDia = 0;
  if (data < toIsoDate_(new Date())) {
    // Retroativo: vale o câmbio confirmado no formulário (PTAX exibido ou
    // manual), quantizado em 4 casas; a PTAX do servidor só entra sem
    // câmbio informado. Nunca o câmbio de hoje em silêncio.
    // N14: fallback do servidor no lado da operacao fiscal — compra
    // PTAX de compra, venda PTAX de venda (o padrao sem lado era venda).
    fxDia = fxSalvamento_(fxInf, fxInf > 0 ? 0 : cotacaoDolarDoDiaExata_(data, qtd < 0 ? 'venda' : 'compra'), fxInf > 0);
    if (!(fxDia > 0)) throw new Error('Câmbio da data ' + data + ' indisponível. O salvamento fiscal foi bloqueado; não usamos o câmbio de hoje.');
  } else {
    fxDia = fxSalvamento_(fxInf, 0, fxInf > 0) || (cleanNumber_(props_().getProperty(APP.PROPERTIES.LAST_FX)) || 1);
    if (!(fxDia > 0)) throw new Error('Câmbio do dia indisponível.');
  }

  var lista = lerIrpfExtra_();
  if (requestId) {
    try {
      var pendRaw = reqCache.get('irpf_pending_' + escopoCache597_() + '_' + requestId);
      if (pendRaw) {
        var pend = JSON.parse(pendRaw);
        var hit = lista.filter(function (x) {
          if (pend.id && String(x.id) !== String(pend.id)) return false;
          return x.date === pend.date && Math.abs(cleanNumber_(x.priceUsd) - cleanNumber_(pend.priceUsd)) < 0.01 && Math.abs(cleanNumber_(x.quantity) - cleanNumber_(pend.quantity)) < 1e-9;
        })[0];
        if (hit) {
          marcarIrpfSheetDirty_();
          var repetido = { success: true, message: 'Compra fiscal já registrada (retry).', irpfExtra: lista, id: hit.id, _hash: requestHash };
          try { reqCache.put('irpf_req_' + escopoCache597_() + '_' + requestId, JSON.stringify(repetido), 21600); } catch (eRep) {}
          return repetido;
        }
      }
    } catch (ePend) {}
  }
  var id = String(payload.id || '').trim() || idPendente;
  var item = {
    id: id || ('x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)),
    date: data,
    amountUsd: valor,
    costUsd: valor,
    priceUsd: preco,
    quantity: qtd,
    fx: fxDia,
    createdAt: new Date().toISOString(),
    note: sanitizeText_(payload.note || '', 60),
    investor: canonicalInvestor_(sanitizeText_(payload.investor || '', 50), readContributions_(getSpreadsheet_()).map(function (c) { return c.investor; }))
  };
  var achou = false;
  for (var i = 0; i < lista.length; i++) {
    if (String(lista[i].id) === item.id) { lista[i] = item; achou = true; break; }
  }
  if (!achou) lista.push(item);
  if (requestId) { try { reqCache.put('irpf_pending_' + escopoCache597_() + '_' + requestId, JSON.stringify({id:item.id,date:data,priceUsd:preco,quantity:qtd,hash:requestHash}), 21600); } catch (ePendPut) {} }
  salvarIrpfExtra_(lista);
  marcarIrpfSheetDirty_();
  var resultado = { success: true, message: achou ? 'Compra fiscal atualizada.' : 'Compra fiscal registrada. Sua carteira não foi alterada.', irpfExtra: lista, id: item.id, _hash: requestHash };
  if (requestId) {
    try { reqCache.put('irpf_req_' + escopoCache597_() + '_' + requestId, JSON.stringify(resultado), 21600); } catch (eReqPut) {}
  }
  return resultado;
}

/** Remove uma compra do caderno fiscal (não toca no ledger). */
function removeIrpfExtra(id) {
  exigirDonoWeb_();
  var lock = LockService.getScriptLock();
  // Remoção rápida: só a lista do caderno fiscal. O rebuild da aba IRPF
  // pode levar dezenas de segundos e não pode travar o botão Excluir.
  if (!lock.tryLock(5000)) throw new Error('Caderno fiscal ocupado no momento. Tente novamente em instantes; nada foi apagado.');
  try {
    var alvo = String(id || '');
    var lista = lerIrpfExtra_().filter(function (x) { return String(x.id) !== alvo; });
    salvarIrpfExtra_(lista);
    try { props_().setProperty('IRPF_SHEET_DIRTY', '1'); } catch (eDirty) {}
    return { success: true, message: 'Compra fiscal removida.', irpfExtra: lista };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}

/** Oculta (ou mostra) uma compra apenas na visão fiscal. */
function setIrpfHidden(row, hidden, investor) {
  exigirDonoWeb_();
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return setIrpfHidden_(row, hidden, investor); } finally { lock.releaseLock(); }
}
function setIrpfHidden_(row, hidden, investor) {
  var inv = String(investor || 'all').trim() || 'all';
  var alvo = Number(row);
  var ocultar = !(hidden === false || String(hidden) === 'false');
  if (ocultar) {
    var cOcult = readContributions_(getSpreadsheet_()).filter(function (c) { return Number(c.row) === alvo; })[0];
    if (!cOcult) throw new Error('Registro não encontrado para ocultar.');
    if (cOcult.origin === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT || normalizeOrigin_(cOcult.origin) === CONTRIBUTION_ORIGIN.AAVE_PARTIAL || cOcult.isSupplyOut || cOcult.isSupplyIn) throw new Error('Linha de colateral/liquidação Aave é gerenciada pelo empréstimo; não pode ser ocultada no fiscal.');
  }
  var arr, mapa;
  if (inv === 'all') {
    arr = lerIrpfHidden_().map(Number);
  } else {
    mapa = lerIrpfHiddenMap_();
    arr = (mapa[inv] || []).map(Number);
  }
  var idx = arr.indexOf(alvo);
  if (hidden === false || String(hidden) === 'false') {
    if (idx >= 0) arr.splice(idx, 1);
  } else if (idx < 0) {
    arr.push(alvo);
  }
  if (inv === 'all') {
    salvarIrpfHidden_(arr);
    // Mantém as visões por investidor iguais à visão Todos.
    var mapAll = lerIrpfHiddenMap_();
    Object.keys(mapAll).forEach(function (k) {
      var a = (mapAll[k] || []).map(Number);
      var p = a.indexOf(alvo);
      if (hidden === false || String(hidden) === 'false') { if (p >= 0) a.splice(p, 1); }
      else if (p < 0) a.push(alvo);
      mapAll[k] = a;
    });
    salvarIrpfHiddenMap_(mapAll);
  } else { mapa[inv] = arr; salvarIrpfHiddenMap_(mapa); }
  marcarIrpfSheetDirty_();
  // Devolve SEMPRE a lista global + mapa: devolver só o escopo fazia a
  // tela sobrescrever o global com a lista de um investidor.
  return { success: true, message: 'Visão fiscal atualizada.', irpfHidden: lerIrpfHidden_(), irpfHiddenMap: lerIrpfHiddenMap_() };
}

/** Restaura todas as compras ocultas na visão fiscal. */
function limparIrpfHidden(investor) {
  exigirDonoWeb_();
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var inv = String(investor || 'all').trim() || 'all';
    if (inv === 'all') { salvarIrpfHidden_([]); salvarIrpfHiddenMap_({}); }
    else { var mapa = lerIrpfHiddenMap_(); delete mapa[inv]; salvarIrpfHiddenMap_(mapa); }
    marcarIrpfSheetDirty_();
    return { success: true, message: 'Compras restauradas.', irpfHidden: lerIrpfHidden_(), irpfHiddenMap: lerIrpfHiddenMap_() };
  } finally { lock.releaseLock(); }
}

/**
 * Marca ou desmarca uma compra como "Reportar para a Receita" (coluna I).
 * Só controle fiscal: não altera nenhum cálculo.
 */
function setIrpfFlag(row, flag) {
  exigirDonoWeb_();
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var ss = getSpreadsheet_();
    var sheet = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
    if (!sheet) throw new Error('Aba "Aportes" não encontrada.');
    var linha = Number(row);
    if (!linha || linha < 2 || linha > sheet.getLastRow()) throw new Error('Registro não encontrado.');
    var cAveF = readContributions_(ss).filter(function (c) { return Number(c.row) === linha; })[0];
    if (cAveF && (cAveF.origin === CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT || normalizeOrigin_(cAveF.origin) === CONTRIBUTION_ORIGIN.AAVE_PARTIAL || cAveF.isSupplyOut || cAveF.isSupplyIn)) throw new Error('Linha de colateral/liquidação Aave é gerenciada pelo empréstimo; a marcação fiscal não pode ser alterada aqui.');
    var desmarcar = flag === false || String(flag) === 'false';
    var marcadas = lerIrpfFlag_();
    var pos = marcadas.indexOf(linha);
    if (desmarcar) { if (pos >= 0) marcadas.splice(pos, 1); }
    else if (pos < 0) { marcadas.push(linha); }
    salvarIrpfFlag_(marcadas);
    if (desmarcar) {
      var mapa = lerIrpfOverrides_();
      delete mapa[String(linha)];
      salvarIrpfOverrides_(mapa);
      var ocultas = lerIrpfHidden_().filter(function (r) { return Number(r) !== linha; });
      salvarIrpfHidden_(ocultas);
      var mapOc = lerIrpfHiddenMap_();
      Object.keys(mapOc).forEach(function (inv) { mapOc[inv] = (mapOc[inv] || []).filter(function (r) { return Number(r) !== linha; }); });
      salvarIrpfHiddenMap_(mapOc);
    }
    marcarIrpfSheetDirty_();
    return { success: true, message: 'Marca atualizada.' };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Define (ou limpa) o preço médio declarado do conjunto marcado.
 * Guardado em Script Property: não toca no ledger. Vazio = usar o calculado.
 */
function setIrpfPm(value, investor) {
  exigirDonoWeb_();
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return setIrpfPm_(value, investor); } finally { lock.releaseLock(); }
}
function setIrpfPm_(value, investor) {
  var inv = String(investor || 'all').trim() || 'all';
  var props = props_();
  var limpo = String(value === undefined || value === null ? '' : value).trim();
  var numero = 0;
  if (limpo !== '') {
    numero = payloadNumber_(limpo, 'PM fiscal');
    if (!(numero > 0)) throw new Error('Informe um preço médio válido.');
  }
  if (inv === 'all') {
    if (limpo === '') props.deleteProperty('IRPF_PM'); else props.setProperty('IRPF_PM', String(numero));
  } else {
    var mapa = lerIrpfPmMap_();
    if (limpo === '') delete mapa[inv]; else mapa[inv] = numero;
    salvarIrpfPmMap_(mapa);
  }
  // Perf (182): o PM declarado vive só nas propriedades e não entra
  // nas linhas da aba IRPF — reconstruir a aba aqui era custo puro.
  return { success: true, message: limpo === '' ? 'Preço médio declarado voltou ao calculado.' : 'Preço médio declarado salvo.', irpfPm: limpo === '' ? 0 : numero, irpfPmMap: lerIrpfPmMap_() };
}

function getCashBalance() {
  exigirDonoWeb_();
  var ss = getSpreadsheet_();
  var market = getMarketSnapshot_();
  var cash = calculateCash_(readContributions_(ss), market);
  cash.specialUsd = getSpecialCashUsd_(cash.balanceUsd);
  cash.normalUsd = Math.max(0, cash.balanceUsd - cash.specialUsd);
  cashBrlFields_(cash, market);
  return cash;
}

/**
 * Registra um ajuste de caixa. O usuário informa o VALOR FINAL desejado do caixa
 * (na moeda escolhida); gravamos uma linha de Origem "Ajuste" com a diferença
 * necessária para o saldo bater. Também aceita um delta direto via {delta,...}.
 *
 * payload: { targetBalance?: number, delta?: number, currency?: 'USD'|'BRL', note?: string }
 */
function adjustCash(payload) {
  exigirDonoWeb_();
  exigirSemPendenteAave_();
  payload = payload || {};
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var ss = getSpreadsheet_();
    var sheet = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
    if (!sheet) throw new Error('Aba "Aportes" não encontrada. Execute setupProject().');

    var market = getMarketSnapshot_();
    var fx = market.usdBrl || getExchangeRate_();
    var currency = String(payload.currency || 'USD').toUpperCase();
    if (['USD', 'BRL'].indexOf(currency) === -1) throw new Error('Moeda inválida.');

    var current = calculateCash_(readContributions_(ss), market);
    var deltaUsd;

    if (payload.targetBalance !== undefined && payload.targetBalance !== null && String(payload.targetBalance) !== '') {
      var targetParse = parseNumberInput_(payload.targetBalance);
      if (!targetParse.ok) throw new Error('Caixa: ' + targetParse.error);
      var target = targetParse.value;
      var targetUsd = currency === 'BRL' ? (fx > 0 ? target / fx : 0) : target;
      deltaUsd = targetUsd - current.balanceUsd;
    } else if (payload.delta !== undefined && payload.delta !== null && String(payload.delta) !== '') {
      var deltaParse = parseNumberInput_(payload.delta);
      if (!deltaParse.ok) throw new Error('Caixa: ' + deltaParse.error);
      var delta = deltaParse.value;
      deltaUsd = currency === 'BRL' ? (fx > 0 ? delta / fx : 0) : delta;
    } else {
      throw new Error('Informe o novo valor do caixa ou um ajuste.');
    }

    if (!isFinite(deltaUsd)) throw new Error('Valor de caixa inválido.');
    // Alvo em BRL (B103): delta sub-centavo sobre o saldo exato com
    // pós-condição — o saldo exibido em BRL é o centavo digitado.
    // Alvo/delta em USD: centavos de USD (B72), para modal, toast e
    // card mostrarem o mesmo valor.
    var temAlvoCash = payload.targetBalance !== undefined && payload.targetBalance !== null && String(payload.targetBalance) !== '';
    if (currency === 'BRL' && temAlvoCash && fx > 0) {
      deltaUsd = caixaAlvoBrlDelta_(current.balanceUsd, parseNumberInput_(payload.targetBalance).value, fx);
    } else if (currency === 'USD' && temAlvoCash) {
      deltaUsd = round2_(round2_(parseNumberInput_(payload.targetBalance).value) - round2_(current.balanceUsd));
    } else if (currency === 'USD') {
      deltaUsd = round2_(deltaUsd);
    } else {
      deltaUsd = Math.round(deltaUsd * 1000000) / 1000000;
    }
    if (current.balanceUsd + deltaUsd < -1e-6) {
      throw new Error('O saldo do caixa não pode ficar negativo: disponível ' + caixaMsgMoney_(Math.max(0, current.balanceUsd), currency, fx) + ', pedido ' + caixaMsgMoney_(Math.abs(deltaUsd), currency, fx) + ' (faltam ' + caixaMsgMoney_(Math.abs(current.balanceUsd + deltaUsd), currency, fx) + ').');
    }
    if (Math.abs(deltaUsd) < 1e-9) {
      return comLedgerAtual_(ss, { success: true, message: 'Caixa já estava com esse valor.' });
    }

    var deltaBrl = deltaUsd * fx;
    var priceUsd = market.btcUsd || 0;
    var priceBrl = priceUsd ? priceUsd * fx : 0;
    var note = sanitizeText_(payload.note || 'Ajuste de caixa', 50);
    var targetRow = sheet.getLastRow() + 1;

    // Linha de ajuste: qty = 0 e Origem = 'Ajuste'. Não afeta posição/PM/histórico;
    // a coluna C (Aporte $) carrega o delta apenas para o cálculo do caixa.
    sheet.getRange(targetRow, 1, 1, FX_COLUMN).setValues([[
      fromIsoDate_(toIsoDate_(new Date())),
      'BTC',
      deltaUsd,
      priceUsd,
      priceBrl,
      0,
      '',
      CONTRIBUTION_ORIGIN.ADJUSTMENT,
      fx
    ]]);
    try { sheet.getRange(targetRow, CREATED_COLUMN).setValue(new Date()); } catch (eCreatedAdj) {}
    try { sheet.getRange(targetRow, NOTE_COLUMN).setValue(note); } catch (eNoteAdj) {}
    try { sheet.getRange(targetRow, CURRENCY_COLUMN).setValue(currency); } catch (eCurAdj) {}
    formatContributionRow_(sheet, targetRow);

    // Ajuste de caixa não muda posição nem histórico; não precisa rebuild.
    var updated = reconcileCash_(ss, market);
    return {
      success: true,
      // Toast na moeda do ajuste (B72): em BRL, o delta exibido é o
      // que o card em R$ mostra (centavos), não a conversão crua.
      message: 'Caixa ajustado em ' + (deltaUsd >= 0 ? '+' : '') + (currency === 'BRL' ? formatMoney_(round2_(deltaUsd * fx), 'BRL') : formatMoney_(deltaUsd, 'USD')) + '.',
      cash: updated
    };
  } finally {
    lock.releaseLock();
  }
}

// -----------------------------------------------------------------------------
// ALERTAS DE DCA NO TELEGRAM
// -----------------------------------------------------------------------------

/** Monta o plano "ao vivo" (DCA fixo + caixa especial). */
function buildLiveDcaPlan_() {
  var ss = getSpreadsheet_();
  var market = getMarketSnapshot_();
  var contributions = readContributions_(ss);
  var cash = calculateCash_(contributions, market);
  return { plan: buildAccumulationPlan_(market, cash, getCachedHalvingData_(), contributions), market: market };
}

/** Mensagem do aporte fixo da semana (em R$ e US$). */
function dcaWeeklyMessage_(plan, market, pos) {
  var fx = cleanNumber_(market.usdBrl) || 1;
  var preco = cleanNumber_(market.btcUsd);
  var faltaUsd = Math.max(0, cleanNumber_(plan.suggestedUsd));
  var faltaBrl = faltaUsd * fx;
  var doneBrl = cleanNumber_(plan.doneThisWeekUsd) * fx;
  var caixaApos = Math.max(0, cleanNumber_(plan.cashUsd) - faltaUsd);
  var semanas = cleanNumber_(plan.weeklyTargetUsd) > 0 ? Math.floor(caixaApos / cleanNumber_(plan.weeklyTargetUsd)) : -1;
  var semana = (Number(plan.weeksDone) || 0) + 1;
  var total = Number(plan.totalWeeks) || 0;
  var pct = total > 0 ? Math.min(100, ((Number(plan.weeksDone) || 0) / total) * 100) : 0;
  var pm = pos && pos.averagePrice ? Number(pos.averagePrice) : 0;
  var btcVsPm = pm > 0 && preco > 0 ? (preco / pm - 1) * 100 : null;
  var pt = function (v, d) { return numero_(v, d); };
  if (plan.weekComplete) {
    return [
      '🟠 <b>APORTE DA SEMANA · DCA</b>',
      '',
      '✅ Você já concluiu o aporte desta semana.',
      'Cota semanal: <code>R$ ' + pt(plan.weeklyTargetUsd * fx, 0) + ' · US$ ' + pt(plan.weeklyTargetUsd, 0) + '</code>',
      '',
      'Caixa normal restante: <code>US$ ' + pt(plan.cashUsd, 0) + '</code>'
    ].join('\n');
  }
  var t = [];
  t.push('🟠 <b>APORTE DA SEMANA · DCA</b>');
  t.push('');
  t.push('Falta aportar <b>R$ ' + pt(faltaBrl, 0) + '</b> · US$ ' + pt(faltaUsd, 0));
  t.push('≈ <code>' + pt(plan.suggestedBtc, 8) + ' BTC</code> ao preço de agora (US$ ' + pt(preco, 0) + ')');
  t.push('');
  t.push('Semana do ciclo: <b>' + semana + ' de ' + total + '</b>');
  t.push(barra10_(pct));
  t.push('Já aportado nesta semana: <b>R$ ' + pt(doneBrl, 0) + '</b>');
  t.push('Caixa normal após o aporte: <b>US$ ' + pt(caixaApos, 0) + (semanas >= 0 ? ' · ~' + semanas + ' semanas' : '') + '</b>');
  t.push('Caixa especial (reservado): <b>US$ ' + pt(plan.specialUsd, 0) + '</b>');
  if (btcVsPm !== null) t.push('BTC vs seu preço médio: <b>' + pct_(btcVsPm, 1) + (btcVsPm < 0 ? ' abaixo do PM' : ' acima do PM') + '</b>');
  t.push('');
  t.push('👉 Registre a compra com origem <b>Caixa</b> até sábado para fechar a semana.');
  return t.join('\n');
}

/**
 * Alerta do aporte fixo da semana. A TRIGGER é criada manualmente pelo usuário
 * (terça 13h). TODA a decisão de "quando enviar" fica AQUI:
 *  - Só envia se o Telegram estiver configurado.
 *  - Só envia DENTRO da janela de DCA (entre START e END dias antes do halving).
 *  - FORA da janela: não envia nada (fail-safe: se o halving não for determinável,
 *    também não envia).
 *  - Dentro da janela sem caixa normal: envia o aviso "sem caixa".
 * Usa o halving AO VIVO (altura real do bloco) para a decisão de período.
 */
function sendWeeklyDcaAlert() {
  return executarJob_('dca', 'Alerta de DCA', sendWeeklyDcaAlert_);
}

function sendWeeklyDcaAlert_(forcarTeste) {
  var canais = avisoCanais_('dca');
  if (!canais.algum) return { skipped: true, message: 'Alerta de DCA desativado nas notificações.' };
  var config = getTelegramConfig_();
  if (canais.tg && (!config.token || !config.chatId)) canais.tg = false;
  if (!canais.tg && !canais.email) return { skipped: true, message: 'Nenhum canal disponível (Telegram não configurado).' };

  // Halving ao vivo (fail-safe: sem halving confiável, não envia).
  var halving;
  try { halving = getHalvingData(); } catch (e) { halving = getCachedHalvingData_(); }
  var days = halving && typeof halving.days === 'number' && isFinite(halving.days) ? halving.days : null;
  if (!forcarTeste) {
    if (days === null) return { skipped: true, message: 'Halving indeterminado — alerta não enviado.' };
    if (days > DCA_PLAN.START_DAYS_BEFORE_HALVING) return { skipped: true, message: 'Antes da janela de DCA (faltam ' + days + ' dias para o halving).' };
    if (days < DCA_PLAN.END_DAYS_BEFORE_HALVING) return { skipped: true, message: 'Após a janela de DCA.' };
  }

  var ss = getSpreadsheet_();
  var market = getMarketSnapshot_();
  var contributions = readContributions_(ss);
  var cash = calculateCash_(contributions, market);
  var pos = calculatePosition_(contributions, market.btcUsd);
  var plan = buildAccumulationPlan_(market, cash, halving, contributions);

  // Dentro da janela, mas sem caixa normal: avisa para registrar o caixa.
  if (plan.reason === 'no-cash' && plan.inWindow) {
    var enviadosSemCaixa = enviarAviso_(canais, [
      (forcarTeste ? '🧪 <b>TESTE</b> · ' : '') + '🟠 <b>APORTE DA SEMANA · DCA</b>',
      '',
      '⚠️ Você está em período de DCA, mas o <b>caixa normal está zerado</b>.',
      'Cadastre ou ajuste o caixa no dashboard para o aporte da semana.',
      '',
      '👉 Registre o caixa no card de Patrimônio para voltar a aportar.'
    ].join('\n'), {
      assunto: (forcarTeste ? '[TESTE] ' : '') + 'DCA sem caixa: ajuste o caixa para aportar',
      kicker: (forcarTeste ? 'TESTE · ' : '') + 'DCA · ATENÇÃO',
      titulo: 'Caixa normal zerado',
      valor: 'US$ 0',
      sub: 'você está em período de DCA, mas não há caixa para o aporte da semana',
      linhas: [['Caixa normal', 'US$ ' + numero_(plan.cashUsd || 0, 0)], ['Caixa especial', 'US$ ' + numero_(plan.specialUsd || 0, 0)]],
      acao: 'Ajuste o caixa no card de Patrimônio (lápis) para voltar a ter aporte semanal.',
      cta: 'Abrir o dashboard'
    }, { job: 'dca', nome: 'Alerta de DCA', detalhe: 'Caixa normal zerado', teste: !!forcarTeste });
    return { success: enviadosSemCaixa.length > 0, sent: enviadosSemCaixa.length > 0, canais: enviadosSemCaixa, message: enviadosSemCaixa.length ? 'Aviso de caixa vazio enviado.' : 'Nenhum canal entregou o aviso de caixa vazio.' };
  }
  if (!plan.active && !forcarTeste) return { skipped: true, message: 'Fora da janela de DCA (' + plan.reason + ').' };

  // Semana já cumprida (ou nada pendente): não incomoda.
  if (!forcarTeste && (plan.weekComplete === true || !(plan.suggestedUsd > 0))) {
    return { skipped: true, message: 'Semana já concluída — alerta não enviado.' };
  }

  var fxEmail = cleanNumber_(market && market.usdBrl) || 0;
  var faltaBrl = (Number(plan.suggestedUsd) || 0) * fxEmail;
  var caixaApos = Math.max(0, (Number(plan.cashUsd) || 0) - (Number(plan.suggestedUsd) || 0));
  var semanasCaixa = Number(plan.weeklyTargetUsd) > 0 ? Math.floor(caixaApos / Number(plan.weeklyTargetUsd)) : -1;
  var semanaAtual = (Number(plan.weeksDone) || 0) + 1, totalSemanas = Number(plan.totalWeeks) || 0;
  var pctCiclo = totalSemanas > 0 ? Math.min(100, ((Number(plan.weeksDone) || 0) / totalSemanas) * 100) : 0;
  var pm = pos && pos.averagePrice ? Number(pos.averagePrice) : 0;
  var btcVsPm = pm > 0 && Number(market.btcUsd) > 0 ? ((Number(market.btcUsd) / pm) - 1) * 100 : null;
  var enviadosDca = enviarAviso_(canais, (forcarTeste ? '🧪 <b>TESTE</b> · ' : '') + dcaWeeklyMessage_(plan, market, pos), {
    assunto: (forcarTeste ? '[TESTE] ' : '') + 'Faltam ' + formatMoney_(faltaBrl, 'BRL') + ' para fechar a semana do DCA',
    kicker: (forcarTeste ? 'TESTE · ' : '') + 'DCA · SEMANA ' + semanaAtual + ' DE ' + totalSemanas,
    titulo: 'Aporte da semana',
    valor: formatMoney_(faltaBrl, 'BRL'),
    sub: formatMoney_(plan.suggestedUsd, 'USD') + ' · ≈ ' + formatNumber_(plan.suggestedBtc || 0, 8) + ' BTC ao preço de agora (US$ ' + formatMoney_(market.btcUsd, 'USD') + ')',
    bar: pctCiclo, barLabel: numero_(pctCiclo, 0) + '% do ciclo de compra concluído',
    linhas: [
      ['Já aportado nesta semana', formatMoney_(plan.doneThisWeekUsd * fxEmail, 'BRL')],
      ['Caixa normal após o aporte', formatMoney_(caixaApos, 'USD') + (semanasCaixa >= 0 ? ' · cobre ~' + semanasCaixa + ' semanas' : '')],
      ['Caixa especial (reservado)', formatMoney_(plan.specialUsd || 0, 'USD')]
    ].concat(btcVsPm === null ? [] : [['BTC vs seu preço médio', pct_(btcVsPm, 1) + (btcVsPm < 0 ? ' abaixo do PM' : ' acima do PM'), 0, cor_(btcVsPm)]]),
    acao: 'Registre a compra com origem Caixa até sábado para fechar a semana. Se já aportou, ignore.',
    cta: 'Abrir o dashboard'
  }, { job: 'dca', nome: 'Alerta de DCA', detalhe: 'Faltam ' + formatMoney_(faltaBrl, 'BRL'), teste: !!forcarTeste });
  return { success: enviadosDca.length > 0, sent: enviadosDca.length > 0, canais: enviadosDca, message: enviadosDca.length ? 'Aporte da semana enviado.' : 'Nenhum canal entregou o alerta de DCA.' };
}

/** Resumo semanal (domingo à noite) — Telegram. Respeita o interruptor do tipo. */
function sendWeeklySummary() {
  return executarJob_('weekly', 'Resumo semanal', sendWeeklySummary_);
}

function sendWeeklySummary_(forcarTeste) {
  var canais = avisoCanais_('weekly');
  if (!canais.algum) return { skipped: true, message: 'Resumo semanal desativado nas notificações.' };
  var config = getTelegramConfig_();
  if (canais.tg && (!config.token || !config.chatId)) canais.tg = false;
  if (!canais.tg && !canais.email) return { skipped: true, message: 'Nenhum canal disponível (Telegram não configurado).' };

  var ss = getSpreadsheet_(), market = getMarketSnapshot_(), contributions = readContributions_(ss);
  var pos = calculatePosition_(contributions, market.btcUsd);
  var cash = calculateCash_(contributions, market);
  var fx = cleanNumber_(market.usdBrl) || 1;
  var loanAaveW = null; try { loanAaveW = getAaveLoan_(); } catch (eLoanW) {}
  var aaveEqW = 0;
  if (loanAaveW && cleanNumber_(market.btcUsd) > 0) aaveEqW = Math.max(0, cleanNumber_(loanAaveW.collateralBtc) - cleanNumber_(loanAaveW.debtUsd) / cleanNumber_(market.btcUsd));
  var patrimonioLedgerW = pos.marketValueUsd + cash.balanceUsd;
  var patrimonioUsd = patrimonioLedgerW + aaveEqW * cleanNumber_(market.btcUsd);
  var diario = readDailyHistory_(ss);
  var antigo = diario.length ? diario[Math.max(0, diario.length - 8)] : null;
  var baseUsd = antigo ? Number(antigo.balanceUsd) + caixaAte_(contributions, antigo.date) : 0;
  var hoje = toIsoDate_(new Date()), limite = toIsoDate_(new Date(Date.now() - 7 * 86400000));
  var semana = contributions.filter(function (c) { return c.date >= limite && c.date <= hoje && normalizeOrigin_(c.origin) !== CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT && normalizeOrigin_(c.origin) !== CONTRIBUTION_ORIGIN.AAVE_PARTIAL && !c.isSupplyOut && !c.isSupplyIn && !c.isAdjustment && !c.isCoinAdjustment && c.amountUsd > 0; });
  var externos = semana.filter(function (c) { return normalizeOrigin_(c.origin) === 'Novo'; });
  var fluxoUsd = externos.reduce(function (a, c) { return a + c.amountUsd; }, 0);
  var ret = baseUsd > 0 ? retornoDoMes_(
    { date: antigo.date, balanceUsd: baseUsd, balanceBrl: baseUsd * (antigo.balanceUsd > 0 ? antigo.balanceBrl / antigo.balanceUsd : fx) },
    { date: hoje, balanceUsd: patrimonioLedgerW, balanceBrl: patrimonioLedgerW * fx }, externos) : { brl: 0 };
  var varPct = Number(ret.brl) || 0;
  var valorizacaoUsd = patrimonioLedgerW - baseUsd - fluxoUsd;
  var btcVar = antigo && Number(antigo.btcPrice) > 0 ? (Number(market.btcUsd) / Number(antigo.btcPrice) - 1) * 100 : 0;
  var vendas = contributions.filter(function (c) { return c.date >= limite && c.date <= hoje && normalizeOrigin_(c.origin) !== CONTRIBUTION_ORIGIN.AAVE_SETTLEMENT && normalizeOrigin_(c.origin) !== CONTRIBUTION_ORIGIN.AAVE_PARTIAL && !c.isSupplyOut && !c.isSupplyIn && !c.isAdjustment && !c.isCoinAdjustment && (c.amountUsd < 0 || c.quantity < 0); });
  var vendidoUsd = vendas.reduce(function (a, c) { return a + Math.abs(c.amountUsd); }, 0);
  var aportado = semana.reduce(function (a, c) { return a + Number(c.amountUsd); }, 0);
  var plan = null;
  try { plan = buildAccumulationPlan_(market, cash, getCachedHalvingData_(), contributions); } catch (ePlan) {}
  var faltaBrl = plan ? Math.max(0, Number(plan.suggestedUsd) || 0) * fx : 0;
  var dcaTxt = '';
  if (plan) dcaTxt = plan.active ? (plan.weekComplete ? 'semana concluída ✓' : 'faltam R$ ' + numero_(faltaBrl, 0)) : (plan.reason === 'no-cash' ? 'sem caixa' : 'fora da janela');
  var frase = '';
  if (plan && plan.active && !plan.weekComplete) frase = 'Falta o aporte da semana para fechar o DCA.';
  else if (semana.length) frase = varPct >= btcVar ? 'Semana no plano: aporte feito e carteira acima do BTC pelos aportes.' : 'Semana no plano: aporte feito; a diferença para o BTC é o caixa parado e o momento da compra.';
  else frase = 'Sem aporte nesta semana: a carteira acompanhou o BTC, descontado o caixa parado.';
  var diff = varPct - btcVar;
  var pt = function (v, d) { return numero_(v, d); };

  var tg = [
    (forcarTeste ? '🧪 <b>TESTE</b> · ' : '') + '📊 <b>RESUMO DA SEMANA</b>', '',
    '<b>US$ ' + pt(patrimonioUsd, 2) + '</b> <b>' + pct_(varPct, 1) + ' na semana</b>',
    'R$ ' + pt(patrimonioUsd * fx, 2) + ' · ' + pt(pos.quantityBtc + aaveEqW, 8) + ' BTC (inclui ' + pt(aaveEqW, 6) + ' BTC de equity Aave) · PM US$ ' + pt(pos.averagePrice, 2), '',
    'Aportado na semana: <b>US$ ' + pt(aportado, 2) + (semana.length ? ' em ' + semana.length + ' aporte' + (semana.length === 1 ? '' : 's') : '') + '</b>',
    'Equity Aave: <b>' + pt(aaveEqW, 6) + ' BTC</b> (fora da variação da carteira)',
    'Valorização da posição: <b>' + (valorizacaoUsd >= 0 ? '+' : '−') + 'US$ ' + pt(Math.abs(valorizacaoUsd), 2) + '</b>',
    'Bitcoin na semana: <b>' + pct_(btcVar, 1) + '</b> · você <b>' + pct_(varPct, 1) + '</b>'
  ];
  if (dcaTxt) tg.push('DCA: <b>' + dcaTxt + '</b>');
  tg.push('Vendas comuns na semana: <b>' + (vendas.length ? 'R$ ' + pt(vendidoUsd * fx, 0) : 'nenhuma') + '</b>');
  tg.push('', frase);
  var emailOpts = {
    assunto: (forcarTeste ? '[TESTE] ' : '') + 'Sua semana: US$ ' + pt(patrimonioUsd, 2) + ' (' + pct_(varPct, 1) + ')',
    kicker: (forcarTeste ? 'TESTE · ' : '') + 'RESUMO SEMANAL', titulo: 'A semana em números',
    valor: 'US$ ' + pt(patrimonioUsd, 2),
    sub: 'R$ ' + pt(patrimonioUsd * fx, 2) + ' · ' + pt(pos.quantityBtc, 8) + ' BTC · PM US$ ' + pt(pos.averagePrice, 2),
    pill: pct_(varPct, 1) + ' na semana',
    pillBg: varPct >= 0 ? 'rgba(32,201,151,.15)' : 'rgba(251,100,118,.15)', pillCor: cor_(varPct),
    linhas: (function () {
      var ls = [
        ['Aportado na semana', 'US$ ' + pt(aportado, 2) + (semana.length ? ' em ' + semana.length + ' aporte' + (semana.length === 1 ? '' : 's') : '')],
        ['Equity Aave', pt(aaveEqW, 6) + ' BTC (fora da variação)'],
        ['Valorização da posição', (valorizacaoUsd >= 0 ? '+' : '−') + 'US$ ' + pt(Math.abs(valorizacaoUsd), 2), 0, cor_(valorizacaoUsd)],
        ['Bitcoin na semana', pct_(btcVar, 1) + ' · você ' + pct_(varPct, 1)]
      ];
      if (dcaTxt) ls.push(['DCA', dcaTxt]);
      ls.push(['Vendas comuns na semana', vendas.length ? 'R$ ' + pt(vendidoUsd * fx, 0) : 'nenhuma']);
      return ls;
    })(),
    acao: frase,
    cta: 'Abrir o dashboard'
  };
  var enviados = enviarAviso_(canais, tg.join('\n'), emailOpts, { job: 'weekly', nome: 'Resumo semanal', detalhe: 'Sua semana', teste: !!forcarTeste });
  return { success: enviados.length > 0, sent: enviados.length > 0, canais: enviados, message: enviados.length ? 'Resumo semanal enviado.' : 'Nenhum canal entregou o resumo semanal.' };
}

/** Confirmação curta no Telegram a cada movimentação registrada (opcional). */
function notificarAporte_(contributions, item, teste) {
  try {
    var canais = avisoCanais_('aportes');
    if (!canais.algum) return;
    var market = getMarketSnapshot_(), fx = cleanNumber_(market.usdBrl) || 1;
    var previous = contributions.filter(function (c) { return Number(c.row) !== Number(item.row); });
    var posAntes = calculatePosition_(previous, market.btcUsd);
    var pos = calculatePosition_(contributions, market.btcUsd);
    var cash = calculateCash_(contributions, market);
    var special = getSpecialCashUsd_();
    var cashNormal = Math.max(0, Number(cash.balanceUsd) - special);
    var plan = null;
    try { plan = buildAccumulationPlan_(market, cash, getCachedHalvingData_(), contributions); } catch (ePlan) {}
    var temCotaSemana = !!(plan && Number(plan.weeklyTargetUsd) > 0);
    var semanas = temCotaSemana ? Math.floor(cashNormal / Number(plan.weeklyTargetUsd)) : 0;
    var loanAaveN = null; try { loanAaveN = getAaveLoan_(); } catch (eLoanN) {}
    var aaveEqN = 0;
    if (loanAaveN && cleanNumber_(market.btcUsd) > 0) aaveEqN = Math.max(0, cleanNumber_(loanAaveN.collateralBtc) - cleanNumber_(loanAaveN.debtUsd) / cleanNumber_(market.btcUsd));
    var patrimonio = pos.marketValueUsd + Number(cash.balanceUsd) + aaveEqN * cleanNumber_(market.btcUsd);
    var venda = Number(item.amountUsd) < 0;
    var qtd = Math.abs(Number(item.quantity) || 0);
    var valorUsd = Math.abs(Number(item.amountUsd) || 0);
    var valorBrl = valorUsd * (cambialDaLinha_(item, fx) || fx);
    var origem = normalizeOrigin_(item.origin);
    var pmA = Number(posAntes.averagePrice) || 0, pmD = Number(pos.averagePrice) || 0;
    var seta = pmD > pmA + 1e-9 ? ' ▲' : pmD < pmA - 1e-9 ? ' ▼' : '';
    var metaQtyN = pos.quantityBtc + aaveEqN;
    var meta = getGoalBtc_() > 0 ? getGoalBtc_() : (Math.floor((Number(metaQtyN) || 0) / 0.5 + 1e-9) + 1) * 0.5;
    var pctMeta = meta > 0 ? Math.min(100, metaQtyN / meta * 100) : 0;
    var mes = String(item.date || '').slice(0, 7);
    var vendidoMes = contributions.filter(function (c) { return String(c.date).slice(0, 7) === mes && String(c.investor || 'Principal') === String(item.investor || 'Principal') && (c.irpf || !isAaveOriginServer_(c.origin)) && !c.isAdjustment && !c.isCoinAdjustment && (c.amountUsd < 0 || c.quantity < 0); })
      .reduce(function (a, c) { return a + Math.abs(c.amountUsd) * cambialDaLinha_(c, fx); }, 0);
    var pt = function (v, d) { return numero_(v, d); };
    var t = [];
    t.push((teste ? '🧪 <b>TESTE</b> · ' : '') + '✅ <b>' + (venda ? 'VENDA REGISTRADA' : 'APORTE REGISTRADO') + '</b>');
    t.push('');
    t.push('<b>' + (venda ? '−' : '+') + 'US$ ' + pt(valorUsd, 2) + '</b> · R$ ' + pt(valorBrl, 2));
    t.push('<code>' + (venda ? '−' : '+') + pt(qtd, 8) + ' BTC</code> a US$ ' + pt(item.priceUsd, 2) + ' (origem: ' + esc_(origem || 'Novo') + ')');
    t.push('');
    t.push('Preço médio: <code>US$ ' + pt(pmA, 2) + '</code> → <code>US$ ' + pt(pmD, 2) + '</code>' + seta);
    t.push('Posição agora: <b>' + pt(metaQtyN, 8) + ' BTC</b> (inclui ' + pt(aaveEqN, 6) + ' BTC de equity Aave)');
    t.push('Patrimônio: <b>US$ ' + pt(patrimonio, 2) + '</b>');
    if (venda) {
      t.push('Caixa normal agora: <b>US$ ' + pt(cashNormal, 2) + '</b>');
      t.push('Vendas no mês: <b>R$ ' + pt(vendidoMes, 0) + ' de R$ 35.000</b> · ' + (Math.round(vendidoMes*100)/100 > 35000 ? 'acima da isenção' : 'dentro da isenção'));
    } else {
      t.push('Caixa normal restante: <b>US$ ' + pt(cashNormal, 2) + (temCotaSemana ? ' · ~' + semanas + ' semanas de DCA' : '') + '</b>');
    }
    t.push('Meta ' + pt(meta, 2) + ' BTC: <b>' + pt(pctMeta, 1) + '%</b>');
    t.push(barra10_(pctMeta));
    var fechou = !venda && plan && plan.weekComplete;
    t.push('');
    t.push((fechou ? 'Semana do DCA fechada ✓ · ' : '') + 'Lançou errado? Edite em Movimentações.');
    var linhas = [
      ['Preço médio', 'US$ ' + pt(pmA, 2) + ' → US$ ' + pt(pmD, 2) + seta],
      ['Posição agora', pt(pos.quantityBtc, 8) + ' BTC'],
      ['Patrimônio', 'US$ ' + pt(patrimonio, 2)],
      venda ? ['Caixa normal agora', 'US$ ' + pt(cashNormal, 2)] : ['Caixa normal restante', 'US$ ' + pt(cashNormal, 2) + (temCotaSemana ? ' · ~' + semanas + ' semanas de DCA' : '')],
      ['Meta ' + pt(meta, 2) + ' BTC', pt(pctMeta, 1) + '%']
    ];
    if (venda) linhas.splice(4, 0, ['Vendas no mês', 'R$ ' + pt(vendidoMes, 0) + ' de R$ 35.000 · ' + (Math.round(vendidoMes*100)/100 > 35000 ? 'acima da isenção' : 'dentro da isenção'), 0, Math.round(vendidoMes*100)/100 > 35000 ? '#fb6476' : '#20c997']);
    var enviadosAporte = enviarAviso_(canais, t.join('\n'), {
      assunto: (teste ? '[TESTE] ' : '') + (venda ? 'Venda registrada: ' : 'Aporte registrado: ') + 'US$ ' + pt(valorUsd, 2),
      kicker: (teste ? 'TESTE · ' : '') + 'MOVIMENTAÇÃO REGISTRADA',
      titulo: venda ? 'Venda registrada ✓' : 'Aporte registrado ✓',
      valor: (venda ? '−' : '+') + 'US$ ' + pt(valorUsd, 2),
      sub: 'R$ ' + pt(valorBrl, 2) + ' · ' + (venda ? '−' : '+') + pt(qtd, 8) + ' BTC a US$ ' + pt(item.priceUsd, 2) + ' · origem ' + esc_(origem || 'Novo'),
      bar: pctMeta, barLabel: pt(pctMeta, 1) + '% da meta de ' + pt(meta, 2) + ' BTC',
      linhas: linhas,
      acao: (fechou ? 'Semana do DCA fechada ✓ · ' : '') + 'Lançou errado? Edite em Movimentações, o histórico se recalcula sozinho.',
      cta: 'Abrir o dashboard'
    }, { job: 'aportes', nome: 'Confirmação de aporte', detalhe: (venda ? 'Venda registrada' : 'Aporte registrado') + ' · US$ ' + pt(valorUsd, 2), teste: !!teste });
    return enviadosAporte;
  } catch (e) { console.warn('notificarAporte_ falhou: ' + e.message); return []; }
}

/**
 * Normaliza os canais entregues de qualquer retorno de envio para uma lista
 * ['telegram','email']. Cada caminho devolve um formato: enviarAviso_
 * devolve lista, o relatório mensal devolve objeto {email,telegram} e o
 * envio mensal agendado devolve {delivered:{...}}. Sem normalizar, o teste
 * do mensal quebrava com "canaisEntregues.indexOf is not a function".
 */
function normalizarCanaisEntregues_(inner, res) {
  var fontes = [
    inner && inner.canais,
    res && res.channels,
    inner && inner.delivered,
    res && res.delivered,
    inner && inner.channels
  ];
  var out = [];
  function add(canal) { if ((canal === 'telegram' || canal === 'email') && out.indexOf(canal) < 0) out.push(canal); }
  fontes.forEach(function (f) {
    if (!f) return;
    if (Array.isArray(f)) { f.forEach(function (c) { add(String(c || '').toLowerCase()); }); return; }
    if (typeof f === 'object') {
      if (f.telegram) add('telegram');
      if (f.email) add('email');
      if (f.tg) add('telegram');
    }
  });
  return out;
}

/**
 * Teste de uma notificação específica. Usa os canais configurados para aquele
 * tipo e registra entregue/falhou por canal na aba Execuções.
 */
function sendNotificationTest(tipo) {
  var t = String(tipo || '').toLowerCase();
  var res;
  try {
    res = sendNotificationTest_(t);
  } catch (e) {
    // Erro do teste grava so o status do TESTE; a entrega real fica intacta.
    registrarStatusTesteNotif_(t, { ok: false, sent: false, attempted: true, message: e.message });
    throw e;
  }
  if (!res || typeof res !== 'object') res = { success: false, sent: false, message: 'Teste sem resposta.' };
  var innerT = res.result || res;
  var canaisNormT = normalizarCanaisEntregues_(innerT, res);
  if (!res.canais) res.canais = canaisNormT;
  var cT = avisoCanais_(t);
  var enviado = canaisNormT.length > 0 || res.sent === true;
  var pulado = res.skipped === true || (innerT && innerT.skipped === true) || res.pulado === true;
  // Tentativa de verdade = algum canal enviavel foi acionado. Pulado
  // (sem emprestimo, sem job com problema, sem canal...) nao e entrega.
  var tentou = !pulado && (enviado || res.attempted === true || (res.success === false && !!cT.algum));
  res.sent = enviado;
  res.attempted = tentou;
  res.skipped = pulado;
  res.success = enviado;
  if (pulado && String(res.message || '').indexOf('Teste não enviado') !== 0) {
    res.message = 'Teste não enviado: ' + String(res.message || 'nada a enviar agora.');
  }
  if (!res.channelsDetail) {
    res.channelsDetail = {
      telegram: { ativo: !!cT.tg, entregue: canaisNormT.indexOf('telegram') >= 0 },
      email: { ativo: !!cT.email, entregue: canaisNormT.indexOf('email') >= 0 }
    };
  }
  // Canal desligado nao foi testado: diz isso em vez de fingir cobertura.
  var naoTestados = [];
  if (!cT.tg) naoTestados.push('Telegram desligado — não testado');
  if (!cT.email) naoTestados.push('E-mail desligado — não testado');
  if (naoTestados.length && tentou) res.message = String(res.message || '') + ' (' + naoTestados.join('; ') + '.)';
  registrarStatusTesteNotif_(t, { ok: enviado, sent: enviado, attempted: tentou, message: res.message });
  try { res.testLast = ultimoTesteNotif_(t); } catch (e2) {}
  try { res.last = ultimaEntregaNotif_(t); } catch (e3) {}
  return res;
}

function sendNotificationTest_(tipo) {
  exigirDonoWeb_();
  tipo = String(tipo || '').toLowerCase();
  var nomes = { dca:'Alerta de DCA', weekly:'Resumo semanal', monthly:'Relatório mensal', aportes:'Confirmação de aporte', aave:'Risco de liquidação Aave', automacao:'Falha em automação' };
  var nome = nomes[tipo];
  if (!nome) throw new Error('Tipo de notificação inválido.');
  if (!tipoLigado_(tipo)) return { success: false, sent: false, skipped: true, message: nome + ' está desligado nas notificações.' };
  var canais = avisoCanais_(tipo);
  if (!canais.algum) return { success: false, sent: false, skipped: true, message: 'Nenhum canal ativo para ' + nome + '. Ligue Telegram ou e-mail nas Configurações.' };

  if (tipo === 'monthly') {
    var rm = enviarEmailRelatorioMensal(null, true);
    if (rm && rm.pulado) return { success: false, sent: false, skipped: true, message: rm.motivo || 'Relatório mensal pulado.', result: rm };
    return { success: !!rm.ok, sent: !!rm.ok, attempted: true, message: rm.ok ? 'Relatório mensal de teste enviado (conteúdo real).' : ('Nenhum canal entregou o mensal. ' + JSON.stringify(rm.erros || {})), result: rm };
  }
  if (tipo === 'weekly') {
    var rw = sendWeeklySummary_(true);
    if (rw && rw.skipped) return { success: false, sent: false, skipped: true, message: rw.message || 'Resumo semanal pulado.', result: rw };
    return { success: !!rw.success, sent: !!rw.sent, attempted: true, message: rw.message || 'Resumo semanal processado.', result: rw };
  }
  if (tipo === 'dca') {
    var rd = sendWeeklyDcaAlert_(true);
    if (rd && rd.skipped) return { success: false, sent: false, skipped: true, message: rd.message || 'Alerta de DCA pulado.', result: rd };
    return { success: !!(rd.success || rd.sent), sent: !!(rd.success || rd.sent), attempted: true, message: rd.message || 'DCA testado com o conteúdo real.', result: rd };
  }
  if (tipo === 'aave') {
    var ra = sendAaveLoanAlert_(true);
    if (ra && ra.skipped) return { success: false, sent: false, skipped: true, message: ra.message || 'Alerta Aave pulado.', result: ra };
    return { success: !!ra.sent, sent: !!ra.sent, attempted: true, message: ra.message || 'Alerta Aave testado com o conteúdo real.', result: ra };
  }
  if (tipo === 'automacao') {
    var rmon = monitorAutomacoes(true);
    if (rmon && rmon.skipped) return { success: false, sent: false, skipped: true, message: rmon.message || 'Aviso de automação pulado.', result: rmon };
    var okMon = !!(rmon && (rmon.success || rmon.ok));
    return { success: okMon, sent: !!(rmon && rmon.sent), attempted: true, message: rmon.message || 'Aviso de automação testado com o conteúdo real.', result: rmon };
  }
  if (tipo === 'aportes') {
    var ss = getSpreadsheet_(), cs = readContributions_(ss);
    var item = cs.slice().reverse().filter(function (c) { return !c.isAdjustment && !c.isCoinAdjustment; })[0];
    if (!item) return { success: false, sent: false, skipped: true, message: 'Sem movimentação para usar como exemplo real de confirmação.' };
    var env = notificarAporte_(cs, item, true);
    return { success: env && env.length > 0, sent: env && env.length > 0, attempted: true, message: env && env.length ? 'Confirmação de teste enviada (conteúdo real).' : 'Nenhum canal entregou a confirmação.', channels: env || [] };
  }
  throw new Error('Tipo de notificação inválido.');
}
/** Compatibilidade: o botão do DCA testa o tipo DCA pelos canais configurados. */
function sendDcaTestAlert() {
  return sendNotificationTest('dca');
}

// -----------------------------------------------------------------------------
// TELEGRAM E RELATÓRIO MENSAL
// -----------------------------------------------------------------------------

function sendMonthlyReportIfNeeded() {
  return executarJob_('monthly', 'Relatório mensal', sendMonthlyReportIfNeeded_);
}

function sendMonthlyReportIfNeeded_() {
  var props = props_();
  if (!notifLigada_('monthly')) {
    props.deleteProperty('MONTHLY_REPORT_PENDING');
    props.deleteProperty('MONTHLY_REPORT_SENT_CHANNELS');
    return { success: true, skipped: true, message: 'Relatório mensal desativado; pendência descartada.' };
  }
  var now = new Date();
  var tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  var ultimoDia = tomorrow.getDate() === 1;
  var monthKey = Utilities.formatDate(now, getTimeZone_(), 'yyyy-MM');
  var pendente = props.getProperty('MONTHLY_REPORT_PENDING') || '';
  var jaEnviado = props.getProperty(APP.PROPERTIES.LAST_MONTHLY_REPORT) || '';
  if (!avisoCanais_('monthly').algum) {
    // Canais desligados no fim do mês: registra a pendência do mês que
    // venceu (antes retornava sem registrar e o status não distinguia
    // aguardando-canal de atraso real).
    if (!pendente && ultimoDia && jaEnviado !== monthKey) props.setProperty('MONTHLY_REPORT_PENDING', monthKey);
    return { success: true, skipped: true, message: 'Sem canal de relatório mensal; pendência mantida até religar.' };
  }
  if (!pendente && !ultimoDia) return { success: true, skipped: true, message: 'Hoje não é o último dia do mês.' };
  var alvo = pendente || monthKey;
  if (!pendente && jaEnviado === alvo) return { success: true, skipped: true, message: 'Relatório já enviado.' };
  // Marca a pendência ANTES do envio: se o processo morrer no meio, o próximo
  // ciclo diário tenta de novo e o monitor continua vermelho.
  var entregues = {};
  try { entregues = JSON.parse(props.getProperty('MONTHLY_REPORT_SENT_CHANNELS') || '{}') || {}; } catch (eEntregues) { entregues = {}; }
  if (entregues.month !== alvo) entregues = { month: alvo };
  var canaisAtuais = avisoCanais_('monthly');
  var pendentes = {
    tg: !!(canaisAtuais.tg && !entregues.telegram),
    email: !!(canaisAtuais.email && !entregues.email)
  };
  pendentes.algum = !!(pendentes.tg || pendentes.email);
  if (!pendentes.algum) {
    props.deleteProperty('MONTHLY_REPORT_PENDING');
    props.deleteProperty('MONTHLY_REPORT_SENT_CHANNELS');
    props.setProperty(APP.PROPERTIES.LAST_MONTHLY_REPORT, alvo);
    return { success: true, skipped: true, message: 'Relatório já entregue nos canais ativos.' };
  }
  props.setProperty('MONTHLY_REPORT_PENDING', alvo);
  try {
    var result = sendMonthlyReport(alvo, pendentes);
    if (result && result.partial) {
      entregues.month = alvo;
      if (result.delivered && result.delivered.telegram) entregues.telegram = true;
      if (result.delivered && result.delivered.email) entregues.email = true;
      props.setProperty('MONTHLY_REPORT_SENT_CHANNELS', JSON.stringify(entregues));
      return result;
    }
    props.deleteProperty('MONTHLY_REPORT_PENDING');
    props.deleteProperty('MONTHLY_REPORT_SENT_CHANNELS');
    props.setProperty(APP.PROPERTIES.LAST_MONTHLY_REPORT, alvo);
    return result;
  } catch (e) {
    props.setProperty('MONTHLY_REPORT_PENDING', alvo);
    throw e;
  }
}

/**
 * Relatório mensal — enviado por EMAIL.
 * Substitui o antigo envio pelo Telegram (texto + gráficos via QuickChart).
 * Mantém o mesmo nome para não quebrar o gatilho e o menu existentes.
 */
function sendMonthlyReport(mes, canaisOverride) {
  var alvo = mes || Utilities.formatDate(new Date(), getTimeZone_(), 'yyyy-MM');
  try {
    var envio = enviarEmailRelatorioMensal(alvo, false, canaisOverride);
    if (!envio || envio.ok === false || envio.pulado) {
      throw new Error('Nenhum canal entregou o relatório mensal. ' + JSON.stringify((envio && envio.erros) || {}));
    }
    var errosEnvio = envio.erros || {};
    var canaisOk = [];
    if (envio.canais && envio.canais.email) canaisOk.push('E-mail');
    if (envio.canais && envio.canais.telegram) canaisOk.push('Telegram');
    var parcial = Object.keys(errosEnvio).length > 0;
    var detalheEnvio = 'Relatório mensal ' + alvo + (parcial ? ' · falha: ' + JSON.stringify(errosEnvio) : '');
    registrarExecucao_('alerta', 'monthly', parcial ? 'parcial' : 'entregue', detalheEnvio, canaisOk.join('/'));
    return {
      success: true,
      partial: parcial,
      delivered: { email: !!(envio.canais && envio.canais.email), telegram: !!(envio.canais && envio.canais.telegram) },
      message: parcial ? 'Relatório de ' + alvo + ' enviado parcialmente (' + canaisOk.join('/') + ').' : 'Relatório de ' + alvo + ' enviado.',
      email: envio
    };
  } catch (e) {
    registrarExecucao_('alerta', 'monthly', 'falhou', e.message, 'E-mail/Telegram');
    throw e;
  }
}

function telegramSendMessage_(text, buttonText, buttonUrl) {
  var payload = {
    chat_id: getTelegramConfig_().chatId,
    text: text,
    parse_mode: 'HTML',
    disable_web_page_preview: true
  };
  if (buttonText && buttonUrl) {
    payload.reply_markup = { inline_keyboard: [[{ text: String(buttonText), url: String(buttonUrl) }]] };
  }
  telegramRequest_('sendMessage', payload, true);
}

function telegramRequest_(method, payload, asJson) {
  var config = getTelegramConfig_();
  var options = { method: 'post', muteHttpExceptions: true };
  if (asJson) {
    options.contentType = 'application/json';
    options.payload = JSON.stringify(payload);
  } else {
    options.payload = payload;
  }
  var response = UrlFetchApp.fetch('https://api.telegram.org/bot' + config.token + '/' + method, options);
  var result = JSON.parse(response.getContentText());
  if (!result.ok) throw new Error('Telegram: ' + (result.description || 'erro desconhecido'));
  return result;
}

function getTelegramConfig_() {
  var props = props_();
  return {
    token: props.getProperty(APP.PROPERTIES.TELEGRAM_TOKEN),
    chatId: props.getProperty(APP.PROPERTIES.TELEGRAM_CHAT_ID)
  };
}

function assertTelegramConfigured_() {
  var config = getTelegramConfig_();
  if (!config.token || !config.chatId) throw new Error('Configure o token e o Chat ID do Telegram no painel.');
}

// -----------------------------------------------------------------------------
// HELPERS
// -----------------------------------------------------------------------------

var TIME_ZONE_CACHE_ = null;

function getTimeZone_() {
  if (TIME_ZONE_CACHE_) return TIME_ZONE_CACHE_;
  try {
    TIME_ZONE_CACHE_ = getSpreadsheet_().getSpreadsheetTimeZone();
  } catch (e) {
    TIME_ZONE_CACHE_ = 'America/Sao_Paulo';
  }
  return TIME_ZONE_CACHE_;
}

function getExchangeRate_() {
  try { return getMarketSnapshot_().usdBrl; } catch (e) { return getLastKnownFx_(); }
}


/** Parser único de números digitados: aceita pt-BR e en, e bloqueia ambiguidade. */
function parseNumberInput_(value) {
  if (typeof value === 'number') {
    return isFinite(value) ? { ok: true, value: value } : { ok: false, error: 'Número inválido.' };
  }
  var raw = String(value === null || value === undefined ? '' : value).trim();
  if (!raw) return { ok: false, empty: true, error: 'Informe um número.' };
  var s = raw.replace(/\s/g, '').replace(/R\$|US\$|\$/gi, '');
  // 573 (D3): mesma notacao exponencial que o cliente aceita desde o
  // 211 ("1e-8" do dataset.full de 1 sat) — servidor e cliente
  // concordam; o cleanNumber_ ja aceitava.
  if (/^[+-]?[0-9]+(\.[0-9]+)?[eE][+-]?[0-9]+$/.test(s)) {
    var expVal573 = Number(s);
    return isFinite(expVal573) ? { ok: true, value: expVal573 } : { ok: false, error: 'Número inválido.' };
  }
  var sign = 1;
  if (s.charAt(0) === '-') { sign = -1; s = s.slice(1); }
  else if (s.charAt(0) === '+') { s = s.slice(1); }
  if (!s || !/^[0-9.,]+$/.test(s)) return { ok: false, error: 'Use apenas números, vírgula e ponto.' };
  var hasDot = s.indexOf('.') >= 0, hasComma = s.indexOf(',') >= 0;
  var lastDot = s.lastIndexOf('.'), lastComma = s.lastIndexOf(',');
  var invalid = { ok: false, error: 'Formato de número inválido.' };
  var ambiguous = { ok: false, ambiguous: true, error: 'Número ambíguo. Use 1.234,56 (pt-BR) ou 1234.56 (en).' };
  if (hasDot && hasComma) {
    var dec = lastDot > lastComma ? '.' : ',';
    var thou = dec === '.' ? ',' : '.';
    var parts = s.split(dec);
    if (parts.length !== 2) return invalid;
    var intPart = parts[0], frac = parts[1];
    if (!/^[0-9]+$/.test(frac)) return invalid;
    var intNorm;
    if (intPart.indexOf(thou) >= 0) {
      var groups = intPart.split(thou);
      if (!/^[0-9]{1,3}$/.test(groups[0]) || groups.slice(1).some(function (g) { return !/^[0-9]{3}$/.test(g); })) return invalid;
      intNorm = groups.join('');
    } else {
      if (!/^[0-9]+$/.test(intPart)) return invalid;
      intNorm = intPart;
    }
    return { ok: true, value: sign * Number(intNorm + '.' + frac) };
  }
  if (hasDot || hasComma) {
    var sep = hasDot ? '.' : ',';
    var pieces = s.split(sep);
    if (pieces.length === 2) {
      if (!/^[0-9]+$/.test(pieces[0]) || !/^[0-9]+$/.test(pieces[1])) return invalid;
      if (pieces[1].length === 3 && Number(pieces[0]) !== 0 && sep === '.') return ambiguous;
      return { ok: true, value: sign * Number(pieces[0] + '.' + pieces[1]) };
    }
    if (pieces.length > 2) {
      if (!/^[0-9]{1,3}$/.test(pieces[0]) || pieces.slice(1).some(function (p) { return !/^[0-9]{3}$/.test(p); })) return invalid;
      return { ok: true, value: sign * Number(pieces.join('')) };
    }
  }
  if (!/^[0-9]+$/.test(s)) return invalid;
  return { ok: true, value: sign * Number(s) };
}

/**
 * Parser do campo de CÂMBIO (B71): igual ao parser geral, mas câmbio
 * com 3 casas e ponto ("5.432") é decimal — câmbio R$/US$ é sempre
 * menor que 100, nunca milhar ambíguo. Valores monetários continuam
 * com a proteção de ambiguidade do parser geral.
 */
function parseFxInput_(value) {
  var p = parseNumberInput_(value);
  if (p.ok) return p;
  var raw = String(value === null || value === undefined ? '' : value).trim().replace(/\s/g, '');
  if (p.ambiguous && /^\d+\.\d{3}$/.test(raw) && Number(raw) < 100) return { ok: true, value: Number(raw) };
  return p;
}

/** Converte campo de formulário com o parser único; erro claro e sem fallback silencioso. */
function payloadNumber_(value, label, optional) {
  var parsed = parseNumberInput_(value);
  if (!parsed.ok) {
    if (optional && parsed.empty) return 0;
    throw new Error((label ? label + ': ' : '') + parsed.error);
  }
  return parsed.value;
}

function cleanNumber_(value) {
  if (typeof value === 'number') return isFinite(value) ? value : 0;
  if (value === null || value === undefined || value === '') return 0;
  var str = String(value).trim().replace(/\s/g, '').replace(/R\$|US\$|\$/gi, '');
  if (/^[+-]?\d+(\.\d+)?[eE][+-]?\d+$/.test(str)) {
    var expNumber = Number(str);
    return isFinite(expNumber) ? expNumber : 0;
  }
  var lastComma = str.lastIndexOf(',');
  var lastDot = str.lastIndexOf('.');
  if (lastComma > lastDot) {
    // Formato brasileiro: ponto é milhar e vírgula é decimal.
    str = str.replace(/\./g, '').replace(',', '.');
  } else if (lastComma >= 0) {
    // Formato inglês: vírgula é milhar e ponto é decimal.
    str = str.replace(/,/g, '');
  } else if (lastDot >= 0) {
    // Só ponto: grupos de 3 são milhar (12.345 -> 12345; 1.234.567 -> 1234567).
    // Fora disso, é decimal (0.0000001; 12.34).
    var groupou = /^-?[1-9]\d{0,2}(\.\d{3})+$/.test(str);
    var pontos = (str.match(/\./g) || []).length;
    if (groupou || pontos > 1) str = str.replace(/\./g, '');
  }
  str = str.replace(/[^0-9.\-]/g, '');
  var number = Number(str);
  return isFinite(number) ? number : 0;
}

function toIsoDate_(value) {
  var date;
  if (value instanceof Date) date = value;
  else {
    var str = String(value || '').trim();
    // 204: sem rollover silencioso — componentes construídos precisam
    // conferir (31/02 e 2026-02-31 retornam '').
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
      var iso = str.slice(0, 10), pIso = iso.split('-').map(Number);
      var dIso = new Date(pIso[0], pIso[1] - 1, pIso[2]);
      return (dIso.getFullYear() === pIso[0] && dIso.getMonth() === pIso[1] - 1 && dIso.getDate() === pIso[2]) ? iso : '';
    }
    var parts = str.split('/');
    if (parts.length === 3) {
      date = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
      if (date.getFullYear() !== Number(parts[2]) || date.getMonth() !== Number(parts[1]) - 1 || date.getDate() !== Number(parts[0])) return '';
    }
    else if (parts.length === 2) date = new Date(2000 + Number(parts[1]), Number(parts[0]) - 1, 1);
    else date = new Date(str);
  }
  if (!date || isNaN(date.getTime())) return '';
  return Utilities.formatDate(date, getTimeZone_(), 'yyyy-MM-dd');
}

function fromIsoDate_(iso) {
  var parts = String(iso).slice(0, 10).split('-').map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

/**
 * 658 (bateria): serial do meio-dia para gravar datas do Histórico
 * Diário. Gravar fromIsoDate_ (meia-noite do fuso do script) numa
 * planilha em fuso a oeste (ex.: America/Los_Angeles) pousa o
 * serial no dia anterior — o rebuild pós-restore deslocava as
 * datas do Diário em -1 dia a cada restauração. O serial do
 * meio-dia relê na mesma data civil em qualquer fuso entre -12h e
 * +11h e sobrevive ao backup/restore sem deslocamento.
 */
function serialMeioDia_(iso) {
  var p = String(iso).slice(0, 10).split('-').map(Number);
  return (Date.UTC(p[0], p[1] - 1, p[2]) - Date.UTC(1899, 11, 30)) / 86400000 + 0.5;
}

/** Converte 'yyyy-MM' no rótulo de mês M/yy usado na aba Histórico Mensal (ex.: 2026-10 -> 10/26). */
function monthLabel_(yyyyMm) {
  var parts = String(yyyyMm).split('-');
  var year = parts[0] || '';
  var month = Number(parts[1]) || 0;
  return month + '/' + year.slice(-2);
}

function sanitizeText_(value, maxLength) {
  var str = String(value || '').replace(/[<>]/g, '').trim();
  // Evita injeção de fórmula no Sheets (=, +, -, @ no início).
  if (/^[=+\-@]/.test(str)) str = "'" + str;
  // 204: corte por code points (não parte surrogate de emoji) e sem
  // espaço final após o corte.
  return Array.from(str).slice(0, maxLength || 100).join('').replace(/\s+$/, '');
}

function escapeHtml_(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function formatMoney_(value, currency) {
  return Number(value || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: currency || 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

// Data ISO (AAAA-MM-DD) → DD/MM/AAAA para mensagens ao usuário (B38).
function dataBr_(iso) {
  var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? m[3] + '/' + m[2] + '/' + m[1] : String(iso || '');
}

// Valor de caixa na moeda da movimentação (B02+B38): movimentação em
// BRL mostra R$ pelo câmbio da linha, com o US$ entre parênteses;
// em USD (ou sem câmbio da linha) mostra só US$ — nunca um câmbio
// estranho à movimentação.
function caixaMsgMoney_(usd, currency, fx) {
  var cur = String(currency || 'USD').toUpperCase();
  var f = cleanNumber_(fx);
  if (cur === 'BRL' && f > 0) return formatMoney_(cleanNumber_(usd) * f, 'BRL') + ' (' + formatMoney_(cleanNumber_(usd), 'USD') + ')';
  return formatMoney_(cleanNumber_(usd), 'USD');
}

function signedMoney_(value) {
  var number = Number(value) || 0;
  return (number >= 0 ? '+' : '-') + formatMoney_(Math.abs(number), 'USD');
}

function signedPercent_(value) {
  var number = Number(value) || 0;
  return (number >= 0 ? '+' : '') + number.toFixed(2) + '%';
}

function formatMonthPt_(month) {
  var months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  var parts = month.split('-');
  return months[Number(parts[1]) - 1] + ' de ' + parts[0];
}

// -----------------------------------------------------------------------------
// BACKUP E RESTAURAÇÃO (diário, zip único, retenção de 7 dias)
// -----------------------------------------------------------------------------

var BACKUP = Object.freeze({
  PASTA: 'Backup',
  DIAS: 7,
  PREFIXO: 'Backup · ',
  ZIP: 'backup.zip'
});

/** Pasta "Backup" dentro da pasta onde a planilha está hospedada. */
function pastaBackup_() {
  var pai = null;
  try {
    var ss = getSpreadsheet_();
    var pais = DriveApp.getFileById(ss.getId()).getParents();
    if (pais.hasNext()) pai = pais.next();
  } catch (e) {}
  if (!pai) pai = DriveApp.getRootFolder();
  var it = pai.getFoldersByName(BACKUP.PASTA);
  if (it.hasNext()) return it.next();
  return pai.createFolder(BACKUP.PASTA);
}

function hojeBackup_() {
  return Utilities.formatDate(new Date(), getTimeZone_(), 'yyyy-MM-dd');
}

function agoraBackup_() {
  // 186: segundos no carimbo — dois backups no mesmo minuto nao
  // nascem com o mesmo nome.
  return Utilities.formatDate(new Date(), getTimeZone_(), 'yyyy-MM-dd HH:mm:ss');
}

/** 186: nome unico na pasta (sufixo curto se ja existir). */
function nomeBackupUnico_(pasta, base) {
  var nome = base + '.zip';
  for (var i = 0; i < 5; i++) {
    var it = pasta.getFilesByName(nome);
    if (!it.hasNext()) return nome;
    nome = base + ' · ' + Utilities.getUuid().slice(0, 6) + '.zip';
  }
  return nome;
}

/** Todas as abas em JSON (valores). */
function dadosDaPlanilha_(ss) {
  var out = {};
  ss.getSheets().forEach(function (aba) {
    var nome = aba.getName();
    var ultima = aba.getLastRow();
    var colunas = aba.getLastColumn();
    if (ultima < 1 || colunas < 1) { out[nome] = []; return; }
    out[nome] = aba.getRange(1, 1, ultima, colunas).getValues();
  });
  return out;
}

/** Únicas propriedades que podem ir/voltar em backup. Evita lixo/transitórios. */
var PROPS_BACKUP_PERMITIDAS = Object.freeze([
  'SPREADSHEET_ID','AUTOMATION_LOG_STARTED_AT','HALVING_WARM','CASH_SPECIAL','DCA_WEEKLY_FIXED',
  'WEEKLY_MIDCYCLE_FIX_V1','SPECIAL_INITIALIZED','LAST_SPECIAL_REBALANCE','GOAL_BTC',
  'NOTIFY_TELEGRAM','NOTIFY_EMAIL','NOTIFY_DCA','NOTIFY_WEEKLY','NOTIFY_MONTHLY','NOTIFY_APORTES',
  'NOTIFY_AAVE','NOTIFY_AUTOMACAO','AAVE_LOAN','AAVE_LOAN_SEED_REV','SELL_TARGET_BTC','SELL_TARGET_ISO',
  'LAST_FX','IRPF_FLAG','IRPF_EXTRA','IRPF_ITEMS','IRPF_HIDDEN','IRPF_PM','IRPF_PM_MAP','IRPF_HIDDEN_MAP','NOTIFY_CHANNELS','GOALS_BTC_JSON',
  'LAST_MONTHLY_REPORT','MONTHLY_REPORT_PENDING','MONTHLY_REPORT_SENT_CHANNELS'
]);

/** Propriedades do script, sem credenciais. */
function propriedadesBackup_() {
  var todas = props_().getProperties();
  var limpo = {};
  Object.keys(todas).forEach(function (k) {
    if (PROPS_BACKUP_PERMITIDAS.indexOf(k) < 0) return;
    if (/TOKEN|SECRET|SENHA/i.test(k)) return;
    // Configuração sensível não vai no zip; o restore mantém a atual.
    if (k === 'EMAIL_DESTINO' || k === 'TELEGRAM_CHAT_ID') return;
    limpo[k] = todas[k];
  });
  return limpo;
}

/** Planilha em XLSX (para abrir fora do Google). */
function xlsxValido_(blob) {
  try {
    var arqs = Utilities.unzip(blob);
    var wb = arqs.filter(function (b) { return /xl\/workbook\.xml$/i.test(String(b.getName() || '')); })[0];
    var sh = arqs.filter(function (b) { return /xl\/worksheets\/sheet1\.xml$/i.test(String(b.getName() || '')); })[0];
    if (!wb || !sh) return false;
    var wt = String(wb.getDataAsString() || '');
    var st = String(sh.getDataAsString() || '');
    return /<sheets[\s>]/i.test(wt) && (wt.match(/<sheet[^>]*name="[^"]+"/g) || []).length >= 3 && /<worksheet[\s>]/i.test(st) && (st.match(/<c[\s>]/g) || []).length >= 10;
  } catch (e) { return false; }
}

function xlsxBlob_(ss) {
  try {
    var resp = UrlFetchApp.fetch(
      'https://docs.google.com/spreadsheets/d/' + ss.getId() + '/export?format=xlsx',
      { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true }
    );
    if (resp.getResponseCode() === 200) {
      var blob = resp.getBlob();
      var bytes = blob.getBytes();
      if (bytes && bytes.length > 4 && bytes[0] === 80 && bytes[1] === 75 && xlsxValido_(blob)) return blob.setName('planilha.xlsx');
    }
  } catch (e) {
    console.warn('Export XLSX por URL falhou: ' + e.message);
  }
  // Fallback: conversão direta pelo Drive (não depende do endpoint de export).
  try {
    var file = DriveApp.getFileById(ss.getId());
    var b = file.getAs(MimeType.MICROSOFT_EXCEL);
    var bb = b.getBytes();
    if (bb && bb.length > 4 && bb[0] === 80 && bb[1] === 75 && xlsxValido_(b)) return b.setName('planilha.xlsx');
  } catch (e2) {
    console.warn('Conversão XLSX pelo Drive falhou: ' + e2.message);
  }
  return null;
}

/**
 * 581: código para o backup. No modelo clássico, os arquivos do
 * próprio projeto (API) ou o repositório público. No modelo
 * SLCore o projeto do usuário só tem o loader fino — exigir os
 * arquivos completos dele reprovava todo backup ("código
 * incompleto"). No SLCore o código vem da BIBLIOTECA servida
 * (Apps Script API, na versão do pin instalado) ou, sem API, da
 * tag pública da versão instalada; junto vão os arquivos do
 * loader e um codigo-referencia.json (libraryId, pin, versão e
 * impressões digitais) que permite reinstalar o código exato.
 * O restore usa dados.json — o código é reprodutibilidade, e a
 * falta dele nunca pode derrubar o backup dos dados.
 */
function blobsDeArquivosApi581_(arquivosApi, prefixo) {
  var blobs = [];
  (arquivosApi || []).forEach(function (f) {
    if (!f || f.source === undefined) return;
    var ext = f.type === 'HTML' ? '.html' : f.type === 'JSON' ? '.json' : '.js';
    var nome = f.type === 'JSON' ? 'appsscript.json' : String(f.name || '') + ext;
    blobs.push(Utilities.newBlob(String(f.source || ''), 'text/plain', (prefixo || '') + nome));
  });
  return blobs;
}
function codigoCompleto581_(blobs) {
  var nomes = (blobs || []).map(function (b) { return String(b.getName() || '').toLowerCase(); });
  return ['code', 'dashboard', 'email', 'cotacao', 'gravahistoricomensal', 'appsscript'].every(function (pre) {
    return nomes.some(function (n) { return n.indexOf(pre) === 0; });
  });
}
function codigoBackup581_() {
  var mig581 = { migrado: false, pin: 0 };
  try { mig581 = migrado562_(); } catch (eMig581) {}
  if (mig581 && mig581.migrado) {
    var instalada581 = null;
    try { instalada581 = bibliotecaInstalada514_(); } catch (eInst581) {}
    var man581 = null;
    try { man581 = manifestoUpgrade495_(); } catch (eMan581) {}
    var libraryId581 = (instalada581 && instalada581.libraryId) || (man581 && man581.libraryId) || '';
    var pin581 = Number((instalada581 && instalada581.pin) || mig581.pin || 0);
    var blobs581 = [];
    var fonte581 = 'referencia';
    // 1) conteúdo servido da biblioteca no pin instalado (fonte da verdade)
    if (libraryId581 && pin581 > 0) {
      try {
        var conteudoLib581 = scriptApi_('GET', 'projects/' + encodeURIComponent(libraryId581) + '/content?versionNumber=' + encodeURIComponent(pin581));
        var blobsLib581 = blobsDeArquivosApi581_((conteudoLib581 && conteudoLib581.files) || [], '');
        if (codigoCompleto581_(blobsLib581)) { blobs581 = blobsLib581; fonte581 = 'biblioteca-api'; }
      } catch (eLib581) {}
    }
    // 2) tag pública da versão instalada (nunca a main, que pode ser outra versão)
    if (fonte581 === 'referencia') {
      try {
        var lista581 = ['Code.gs', 'Cotacao.gs', 'Dashboard.html', 'Email.gs', 'GravaHistoricoMensal.gs', 'appsscript.json'];
        var blobsTag581 = [];
        for (var ti581 = 0; ti581 < lista581.length; ti581++) {
          var r581 = UrlFetchApp.fetch('https://raw.githubusercontent.com/eduardodba/satoshi-ledger/v' + APP.VERSION + '/src/' + lista581[ti581], { muteHttpExceptions: true });
          if (r581.getResponseCode() !== 200) { blobsTag581 = []; break; }
          blobsTag581.push(Utilities.newBlob(r581.getContentText(), 'text/plain', lista581[ti581]));
        }
        if (codigoCompleto581_(blobsTag581)) { blobs581 = blobsTag581; fonte581 = 'github-tag'; }
      } catch (eTag581) {}
    }
    // 3) loader do projeto hospedeiro (a "portinha" que aponta para a biblioteca)
    try {
      var host581 = hostScriptId213_();
      if (host581) {
        var conteudoHost581 = scriptApi_('GET', 'projects/' + encodeURIComponent(host581) + '/content');
        blobsDeArquivosApi581_((conteudoHost581 && conteudoHost581.files) || [], 'loader/').forEach(function (b) { blobs581.push(b); });
      }
    } catch (eHost581) {}
    var hash581 = '';
    if (man581 && man581.libraryHash && Number(man581.libraryVersion) === pin581 && man581.version === APP.VERSION) hash581 = man581.libraryHash;
    if (!hash581 && libraryId581 && pin581 > 0) { try { hash581 = hashBibliotecaServida514_(libraryId581, pin581) || ''; } catch (eHash581) {} }
    var referencia581 = {
      app: 'satoshi-ledger', modelo: 'slcore', version: APP.VERSION,
      libraryId: libraryId581, pin: pin581, libraryHash: hash581,
      loaderFingerprint: (man581 && man581.loaderFingerprint) || '', fonte: fonte581
    };
    blobs581.push(Utilities.newBlob(JSON.stringify(referencia581, null, 2), 'application/json', 'codigo-referencia.json'));
    return { blobs: blobs581, referencia: referencia581 };
  }
  return { blobs: blobsCodigo_(), referencia: null };
}

/** Código do projeto clássico: API ou, se falhar, o repositório público. */
function blobsCodigo_() {
  try {
    var id = ScriptApp.getScriptId();
    var resp = UrlFetchApp.fetch('https://script.googleapis.com/v1/projects/' + id + '/content', {
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
      muteHttpExceptions: true
    });
    if (resp.getResponseCode() === 200) {
      var arquivos = (JSON.parse(resp.getContentText()).files || []).filter(function (f) { return f.source !== undefined; });
      // 581: projeto só com loader (SLCore) NÃO é código clássico —
      // devolver os arquivos do loader aqui fazia o validador
      // reprovar o backup. Sem os arquivos completos, cai para o
      // caminho SLCore/repositório em codigoBackup581_.
      var blobsApi581 = blobsDeArquivosApi581_(arquivos, '');
      if (codigoCompleto581_(blobsApi581)) return blobsApi581;
    }
  } catch (e) {}

  try {
    var lista = ['Code.gs', 'Cotacao.gs', 'Dashboard.html', 'Email.gs',
      'GravaHistoricoMensal.gs', 'appsscript.json'];
    var blobs = [];
    for (var i = 0; i < lista.length; i++) {
      var r = UrlFetchApp.fetch('https://raw.githubusercontent.com/eduardodba/satoshi-ledger/v' + APP.VERSION + '/src/' + lista[i], { muteHttpExceptions: true });
      if (r.getResponseCode() !== 200) return [];
      blobs.push(Utilities.newBlob(r.getContentText(), 'text/plain', lista[i]));
    }
    return blobs;
  } catch (e) {
    return [];
  }
}

/** Monta o zip do dia. */
function zipDoDia_(ss) {
  var dados = dadosDaPlanilha_(ss);
  var blobs = [];
  blobs.push(Utilities.newBlob(JSON.stringify(dados), 'application/json', 'dados.json'));
  blobs.push(Utilities.newBlob(JSON.stringify(propriedadesBackup_(), null, 2), 'application/json', 'propriedades.json'));
  var codigo581 = codigoBackup581_();
  blobs.push(Utilities.newBlob(JSON.stringify({
    app: 'satoshi-ledger',
    version: APP.VERSION,
    createdAt: new Date().toISOString(),
    sheets: Object.keys(dados),
    modelo581: codigo581.referencia ? 'slcore' : 'classico',
    pin581: codigo581.referencia ? codigo581.referencia.pin : 0
  }), 'application/json', 'backup-meta.json'));
  // XLSX é opcional e a conversão do Drive pode demorar; o restore usa dados.json.
  var xlsx = null;
  codigo581.blobs.forEach(function (b) { blobs.push(b); });
  return Utilities.zip(blobs, BACKUP.ZIP);
}

/** Valida o conteúdo real do zip: meta, abas obrigatórias, Aportes, XLSX e código. */
/** Valida a forma do propriedades.json antes de qualquer substituição. */
function validarPropriedadesBackup_(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return { ok: false, erro: 'propriedades.json com formato inválido' };
  var chaves = Object.keys(p);
  if (!chaves.length) return { ok: false, erro: 'propriedades.json vazio' };
  var jsonKeys = ['AAVE_LOAN','HALVING_WARM','IRPF_FLAG','IRPF_EXTRA','IRPF_ITEMS','IRPF_HIDDEN','IRPF_PM_MAP','IRPF_HIDDEN_MAP','NOTIFY_CHANNELS','GOALS_BTC_JSON'];
  var numKeys = ['GOAL_BTC','CASH_SPECIAL','LAST_FX','SELL_TARGET_BTC','IRPF_PM'];
  var dateKeys = ['AUTOMATION_LOG_STARTED_AT','SELL_TARGET_ISO'];
  var notifKeys = ['NOTIFY_TELEGRAM','NOTIFY_EMAIL','NOTIFY_DCA','NOTIFY_WEEKLY','NOTIFY_MONTHLY','NOTIFY_APORTES','NOTIFY_AAVE','NOTIFY_AUTOMACAO'];
  var achadas = 0;
  for (var i = 0; i < chaves.length; i++) {
    var k = chaves[i], v = p[k];
    if (typeof v !== 'string') return { ok: false, erro: 'propriedades.json com valor não textual em ' + k };
    if (PROPS_BACKUP_PERMITIDAS.indexOf(k) < 0) return { ok: false, erro: 'propriedades.json com chave desconhecida: ' + k };
    achadas++;
    if (jsonKeys.indexOf(k) >= 0 && v !== '') {
      try {
        var parsed = JSON.parse(v);
        if (!parsed || typeof parsed !== 'object') return { ok: false, erro: 'propriedades.json com JSON inválido em ' + k };
        var precisaArray = ['IRPF_FLAG','IRPF_EXTRA','IRPF_HIDDEN'].indexOf(k) >= 0;
        if (Array.isArray(parsed) !== precisaArray) return { ok: false, erro: 'propriedades.json com formato inválido em ' + k };
        if (k === 'GOALS_BTC_JSON') {
          var chavesGoal = Object.keys(parsed);
          for (var gi = 0; gi < chavesGoal.length; gi++) {
            if (!(cleanNumber_(parsed[chavesGoal[gi]]) > 0) || cleanNumber_(parsed[chavesGoal[gi]]) > 21000000) return { ok: false, erro: 'meta inválida no backup em ' + chavesGoal[gi] };
          }
        }
      } catch (eJson) { return { ok: false, erro: 'propriedades.json com JSON inválido em ' + k }; }
    }
    if (numKeys.indexOf(k) >= 0 && v !== '') {
      if (!/^-?\d+(\.\d+)?$/.test(v)) return { ok: false, erro: 'propriedades.json com número inválido em ' + k };
      var numVal = Number(v);
      if (numVal < 0 || numVal > 21000000) return { ok: false, erro: 'propriedades.json com número fora da faixa em ' + k };
    }
    if (dateKeys.indexOf(k) >= 0 && v !== '' && isNaN(new Date(v).getTime())) return { ok: false, erro: 'propriedades.json com data inválida em ' + k };
    if (notifKeys.indexOf(k) >= 0 && v !== '' && v !== 'on' && v !== 'off') return { ok: false, erro: 'propriedades.json com booleano inválido em ' + k };
  }
  if (!p.SPREADSHEET_ID || String(p.SPREADSHEET_ID).trim() === '') return { ok: false, erro: 'propriedades.json sem SPREADSHEET_ID' };
  if (achadas < 3) return { ok: false, erro: 'propriedades.json com poucas chaves do app' };
  return { ok: true };
}

function validarConteudoBackup_(blob) {
  var arquivos;
  try { arquivos = Utilities.unzip(blob); } catch (e) { return { ok: false, erro: 'zip corrompido: ' + e.message }; }
  var dados = null, meta = null, props = null, xlsx = null, codigo = [], referencia581 = null, loader581 = [];
  arquivos.forEach(function (b) {
    var n = String(b.getName() || '');
    if (n === 'dados.json') { try { dados = JSON.parse(b.getDataAsString()); } catch (e) {} }
    else if (n === 'propriedades.json') { try { props = JSON.parse(b.getDataAsString()); } catch (e) {} }
    else if (n === 'backup-meta.json') { try { meta = JSON.parse(b.getDataAsString()); } catch (e) {} }
    else if (n === 'codigo-referencia.json') { try { referencia581 = JSON.parse(b.getDataAsString()); } catch (e) {} }
    else if (n.indexOf('loader/') === 0) { loader581.push(n); }
    else if (/\.xlsx$/i.test(n)) xlsx = b;
    else if (/\.(gs|js|html)$/i.test(n) || /^appsscript\.json$/i.test(n)) {
      var txt = String(b.getDataAsString() || '');
      var lower = n.toLowerCase();
      var min = /^Code/i.test(n) ? 2000 : /^Dashboard/i.test(n) ? 5000 : /^appsscript/i.test(n) ? 50 : 100;
      var assinatura = true;
      if (lower.indexOf('dashboard') === 0) assinatura = /<html|<script/i.test(txt) && /id="app"/.test(txt) && /const state=/.test(txt);
      else if (lower.indexOf('appsscript') === 0) assinatura = /"timeZone"/.test(txt) && /"runtimeVersion"/.test(txt);
      else if (lower.indexOf('code') === 0) assinatura = /getDashboardData/.test(txt) && /saveContribution/.test(txt) && /addContribution/.test(txt) && /APP\.SHEETS/.test(txt) && /function rebuildHistories/.test(txt);
      else if (lower.indexOf('email') === 0) assinatura = /function enviarEmail/.test(txt) && /emailTabelaMov_/.test(txt);
      // 567: GravaHistoricoMensal virou stub delegante (204: 12
      // linhas, 2 chaves) e os limiares genericos reprovavam todo
      // backup do codigo atual (e o restore morria no backup de
      // seguranca interno). Assinatura e limiares proprios do stub;
      // a implementacao legada longa continua aceita pela assinatura.
      else if (lower.indexOf('gravahistoricomensal') === 0) assinatura = /function\s+gravarHistoricoMensal\s*\(/.test(txt);
      else assinatura = /function\s+\w+|const\s+\w+|var\s+\w+/i.test(txt);
      var linhasCod = txt.split('\n').length;
      var chavesCod = (txt.match(/[{}]/g) || []).length;
      var ehStubMensal567 = lower.indexOf('gravahistoricomensal') === 0;
      var minLinhas = lower.indexOf('appsscript') === 0 || ehStubMensal567 ? 5 : (lower.indexOf('code') === 0 || lower.indexOf('dashboard') === 0 ? 300 : 20);
      var minChaves = (lower.indexOf('code') === 0 || lower.indexOf('dashboard') === 0) ? 20 : (ehStubMensal567 ? 2 : 5);
      if (txt.trim().length >= min && assinatura && linhasCod >= minLinhas && chavesCod >= minChaves) codigo.push(n);
    }
  });
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return { ok: false, erro: 'dados.json com formato inválido' };
  // Backups antigos não tinham backup-meta.json; aceita desde que todo o resto valide.
  if (meta && meta.app !== 'satoshi-ledger') return { ok: false, erro: 'backup-meta.json de outro app' };
  var obrigatorias = ['Aportes', 'Histórico Diário', 'Histórico Mensal', 'Moedas'];
  var faltando = obrigatorias.filter(function (a) { return !Array.isArray(dados[a]); });
  if (faltando.length) return { ok: false, erro: 'abas ausentes/inválidas: ' + faltando.join(', ') };
  var todasAbas = Object.keys(dados);
  for (var ai0 = 0; ai0 < todasAbas.length; ai0++) {
    var arrAba = dados[todasAbas[ai0]];
    if (!Array.isArray(arrAba)) return { ok: false, erro: 'aba com formato inválido: ' + todasAbas[ai0] };
    if (!arrAba.every(function (r) { return Array.isArray(r); })) return { ok: false, erro: 'linhas em formato inválido na aba: ' + todasAbas[ai0] };
  }
  var aportes = dados['Aportes'];
  if (!aportes.every(function (r) { return Array.isArray(r); })) return { ok: false, erro: 'Aportes com linhas em formato inválido' };
  if (aportes.length < 2) return { ok: false, erro: 'Aportes sem movimentações' };
  var temMov = aportes.slice(1).some(function (r) { return r && r[0] && (cleanNumber_(r[2]) || cleanNumber_(r[5])); });
  if (!temMov) return { ok: false, erro: 'Aportes sem movimentações válidas' };
  var cabAportes = aportes[0] || [];
  if (String(cabAportes[0] || '').toLowerCase().indexOf('aporte') < 0 || String(cabAportes[1] || '').toLowerCase().indexOf('token') < 0) {
    return { ok: false, erro: 'Aportes com cabeçalho inválido' };
  }
  var abasShape = ['Histórico Diário', 'Histórico Mensal', 'Moedas'];
  var headersEsperados = {'Histórico Diário': APP.HEADERS.DAILY, 'Histórico Mensal': APP.HEADERS.MONTHLY, 'Moedas': APP.HEADERS.CURRENCIES};
  for (var ai = 0; ai < abasShape.length; ai++) {
    var arr = dados[abasShape[ai]];
    if (!Array.isArray(arr) || !arr.length) return { ok: false, erro: 'aba vazia/inválida: ' + abasShape[ai] };
    var cab = arr[0] || [], esperado = headersEsperados[abasShape[ai]];
    for (var hi = 0; hi < esperado.length; hi++) {
      if (String(cab[hi] || '').toLowerCase().indexOf(String(esperado[hi]).toLowerCase().split(' ')[0]) < 0) return { ok: false, erro: 'cabeçalho inválido em ' + abasShape[ai] };
    }
    if (arr.some(function (r) { return r.some(function (c) { return c !== null && typeof c === 'object'; }); })) return { ok: false, erro: 'célula com objeto aninhado em ' + abasShape[ai] };
  }
  for (var ao = 0; ao < RESTORE_ABAS.length; ao++) {
    var nomeOpc = RESTORE_ABAS[ao];
    if (dados[nomeOpc] !== undefined && !Array.isArray(dados[nomeOpc])) return { ok: false, erro: 'aba opcional inválida: ' + nomeOpc };
  }
  if (!props) return { ok: false, erro: 'propriedades.json ausente/ilegível' };
  var propsCheck = validarPropriedadesBackup_(props);
  if (!propsCheck.ok) return propsCheck;
  // A planilha XLSX é conveniência para abrir fora do Google; o restore usa
  // dados.json. Se a conversão do Drive falhar, o backup ainda é restaurável.
  if (xlsx) {
    try {
      var xls = Utilities.unzip(xlsx);
      var wbBlob = xls.filter(function (b) { return /xl\/workbook\.xml$/i.test(String(b.getName() || '')); })[0];
      var shBlob = xls.filter(function (b) { return /xl\/worksheets\/sheet1\.xml$/i.test(String(b.getName() || '')); })[0];
      var wbTxt = wbBlob ? String(wbBlob.getDataAsString() || '') : '';
      var shTxt = shBlob ? String(shBlob.getDataAsString() || '') : '';
      if (!/<sheets[\s>]/i.test(wbTxt) || (wbTxt.match(/<sheet[^>]*name="[^"]+"/g) || []).length < 3 || !/<sheet[^>]*name="Aportes"/i.test(wbTxt) || !/<sheet[^>]*name="Histórico Diário"/i.test(wbTxt) || !/<worksheet[\s>]/i.test(shTxt) || (shTxt.match(/<c[\s>]/g) || []).length < 10) return { ok: false, erro: 'planilha.xlsx inválida (sem abas/células reais)' };
    } catch (e2) { return { ok: false, erro: 'planilha.xlsx inválida/corrompida' }; }
  }
  var obrigatoriosCodigo = ['Code', 'Dashboard', 'Email', 'Cotacao', 'GravaHistoricoMensal', 'appsscript'];
  var codigoOk = obrigatoriosCodigo.every(function (prefixo) { return codigo.some(function (n) { return n.toLowerCase().indexOf(prefixo.toLowerCase()) === 0; }); });
  // 581: backup SLCore — o código completo pode vir da biblioteca
  // (arquivos acima) ou só referenciado (codigo-referencia.json +
  // loader), porque o restore usa dados.json e o código exato se
  // reinstala pela biblioteca no pin registrado. A referência só
  // vale íntegra: modelo slcore, versão = meta, pin > 0, libraryId
  // válido e hashes, quando presentes, em SHA-256.
  var refOk581 = false;
  if (referencia581 && referencia581.modelo === 'slcore' && meta && referencia581.version === meta.version &&
      Number(referencia581.pin) > 0 && Math.floor(Number(referencia581.pin)) === Number(referencia581.pin) &&
      /^[A-Za-z0-9_-]{20,}$/.test(String(referencia581.libraryId || '')) &&
      (!referencia581.libraryHash || /^[0-9a-f]{64}$/.test(String(referencia581.libraryHash))) &&
      (!referencia581.loaderFingerprint || /^[0-9a-f]{64}$/.test(String(referencia581.loaderFingerprint))) &&
      loader581.some(function (n) { return /appsscript\.json$/i.test(n); })) refOk581 = true;
  if (!codigoOk && !refOk581) return { ok: false, erro: 'código incompleto (faltam arquivos obrigatórios)' };
  return { ok: true, dados: dados, meta: meta, codigo: codigo, codigoModo581: codigoOk ? 'completo' : 'slcore-referencia', xlsx: xlsx ? xlsx.getName() : '' };
}

/** Remove o zip de hoje (para não duplicar quando roda duas vezes). */
function limparHoje_(pasta, nome) {
  var it = pasta.getFilesByName(nome);
  while (it.hasNext()) { try { it.next().setTrashed(true); } catch (e) {} }
}

/** Apaga zips com mais de 7 dias. */
function limparBackupsAntigos_(pasta) {
  var limite = new Date();
  limite.setDate(limite.getDate() - BACKUP.DIAS);
  var limiteIso = Utilities.formatDate(limite, getTimeZone_(), 'yyyy-MM-dd');
  var apagados = 0;
  var it = pasta.getFiles();
  while (it.hasNext()) {
    var f = it.next();
    var nome = f.getName();
    if (nome.indexOf(BACKUP.PREFIXO) !== 0) continue;
    var m = nome.match(/(\d{4}-\d{2}-\d{2})/);
    if (m && m[1] < limiteIso) { try { f.setTrashed(true); apagados++; } catch (e) {} }
  }
  return apagados;
}

/** Backup completo: um zip por dia. */
function backupDiario() {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return executarJob_('backup', 'Backup diário', backupDiario_); } finally { lock.releaseLock(); }
}

function backupDiario_() {
  try { garantirTriggerBackup_(); } catch (e) {}
  var ss = getSpreadsheet_();
  var pasta = pastaBackup_();
  var dia = hojeBackup_();
  var nome = BACKUP.PREFIXO + dia + '.zip';
  var feito = { dia: dia, arquivo: nome };

  try {
    var zip = zipDoDia_(ss);
    var conteudo = validarConteudoBackup_(zip);
    if (!conteudo.ok) throw new Error('Backup incompleto: ' + conteudo.erro + '. O zip anterior foi preservado.');
    // Troca segura: os arquivos do dia (inclusive duplicados) viram nomes
    // temporários DENTRO do prefixo, então continuam visíveis no backup/restore.
    var antigos = [];
    var itHoje = pasta.getFilesByName(nome);
    while (itHoje.hasNext()) antigos.push(itHoje.next());
    var antigosMovidos = [];
    for (var aiB = 0; aiB < antigos.length; aiB++) {
      var nomeAntigoTemp = BACKUP.PREFIXO + dia + ' (anterior ' + Utilities.getUuid().slice(0, 8) + ').zip';
      try { antigos[aiB].setName(nomeAntigoTemp); antigosMovidos.push(antigos[aiB]); }
      catch (eMove) { throw new Error('Não consegui preservar o backup anterior: ' + eMove.message); }
    }
    try {
      pasta.createFile(zip.setName(nome));
    } catch (eCreate) {
      for (var riB = 0; riB < antigosMovidos.length; riB++) {
        try { antigosMovidos[riB].setName(nome); } catch (eRestoreName) { eCreate.message += ' (e não consegui restaurar o anterior: ' + eRestoreName.message + ')'; }
      }
      throw eCreate;
    }
    for (var tiB = 0; tiB < antigosMovidos.length; tiB++) {
      try { antigosMovidos[tiB].setTrashed(true); } catch (eTrash) { feito.avisoLixeira = 'Alguns backups anteriores continuam na pasta (não foi possível mandar para a lixeira).'; }
    }
    feito.ok = true;
  } catch (e) {
    feito.ok = false;
    feito.erro = e.message;
  }
  if (feito.ok) {
    try { feito.apagados = limparBackupsAntigos_(pasta); } catch (e) {}
  }
  feito.success = !!feito.ok;
  feito.message = feito.ok
    ? ('Backup de ' + dia + ' criado.' + (feito.avisoLixeira ? ' ' + feito.avisoLixeira : ''))
    : ('Falha no backup: ' + (feito.erro || 'erro desconhecido'));

  Logger.log(JSON.stringify(feito));
  return feito;
}

function abrirPastaBackup() {
  var url = pastaBackup_().getUrl();
  var html = HtmlService.createHtmlOutput(
    '<div style="font-family:system-ui;padding:24px">' +
    '<a href="' + url + '" target="_blank" style="font-size:16px">Abrir a pasta Backup</a>' +
    '</div>').setWidth(360).setHeight(110);
  SpreadsheetApp.getUi().showModalDialog(html, 'Backup');
}

/** Garante o gatilho de 15 min do halving em instalações que ainda não o têm. */
function garantirTriggerHalving_() {
  var criou = garantirGatilhoJob627_('halving');
  if (criou) { try { aquecerHalving(); } catch (eWarm) { console.warn('Aquecer halving inicial: ' + eWarm.message); } }
  return criou;
}

/** Garante o gatilho de backup (627: agenda editavel). */
function garantirTriggerBackup_() { return garantirGatilhoJob627_('backup'); }

/** Lista backups (automáticos, pontuais e de segurança) de uma pasta. */
function backupsDaPasta_(pasta) {
  var lista = [];
  if (!pasta) return lista;
  var it = pasta.getFiles(), vistos = 0;
  while (it.hasNext() && vistos < 100) {
    var f = it.next();
    vistos++;
    var nome = f.getName();
    if (!/^Backup/i.test(nome) || !/\.zip$/i.test(nome)) continue;
    var m = nome.match(/(\d{4}-\d{2}-\d{2})/);
    if (!m) continue;
    var atualizado = f.getLastUpdated();
    var criado = f.getDateCreated();
    var tipo = /pontual/i.test(nome) ? 'manual' : (/\(antes de restaurar\)/.test(nome) ? 'seguranca' : (/\(anterior /.test(nome) ? 'anterior' : 'automatico'));
    lista.push({
      dia: m[1], nome: nome, id: f.getId(), tamanho: f.getSize(),
      temporario: tipo !== 'automatico' && tipo !== 'manual', tipo: tipo,
      source: tipo === 'manual' ? 'Manual' : (tipo === 'seguranca' ? 'Segurança' : (tipo === 'anterior' ? 'Anterior' : 'Automático')),
      atualizado: atualizado.getTime(),
      criado: criado ? criado.getTime() : atualizado.getTime(),
      hora: Utilities.formatDate(atualizado, getTimeZone_(), 'HH:mm'),
      horaSeg: Utilities.formatDate(atualizado, getTimeZone_(), 'HH:mm:ss'),
      rotuloId: String(f.getId()).slice(-6)
    });
  }
  lista.sort(function (a, b) { return b.dia.localeCompare(a.dia) || (b.atualizado || 0) - (a.atualizado || 0) || (b.criado || 0) - (a.criado || 0) || String(a.id).localeCompare(String(b.id)); });
  return lista;
}

/** Lista os dias disponíveis na pasta padrão (compatibilidade do menu). */
function backupsDisponiveis_() {
  return backupsDaPasta_(pastaBackup_());
}

/** Resolve uma pasta por ID, URL do Drive ou nome. */
function resolverPastaBackup_(valor) {
  var raw = String(valor || '').trim();
  if (!raw) return pastaBackup_();
  var m = raw.match(/\/folders\/([A-Za-z0-9_-]+)/);
  var id = m ? m[1] : raw;
  try { return DriveApp.getFolderById(id); } catch (e) {}
  try {
    var it = DriveApp.getFoldersByName(raw);
    if (it.hasNext()) return it.next();
  } catch (e2) {}
  throw new Error('Pasta não encontrada. Use o link/ID de uma pasta do Drive que você possa editar.');
}

/** Pastas oferecidas no seletor: raiz + pasta do projeto + Backup automático. */
function pastasBackupDisponiveis_(auto) {
  var out = {}, arr = [];
  function add(f, kind) {
    if (!f) return;
    try {
      var id = f.getId();
      if (out[id]) return;
      out[id] = true;
      arr.push({ id: id, name: f.getName(), url: f.getUrl(), kind: kind || 'drive' });
    } catch (e) {}
  }
  // Lista curta e rápida; pastas fora dela entram por link/ID/nome.
  add(auto || pastaBackup_(), 'auto');
  try {
    var pais = DriveApp.getFileById(getSpreadsheet_().getId()).getParents();
    if (pais.hasNext()) add(pais.next(), 'projeto');
  } catch (e) {}
  try {
    var salva = props_().getProperty('BACKUP_MANUAL_FOLDER');
    if (salva) add(DriveApp.getFolderById(salva), 'manual');
  } catch (e2) {}
  return arr;
}

/** Dados da aba Backup do dashboard. */
function getBackupPanel(folderId) {
  exigirDonoWeb_();
  var auto = pastaBackup_();
  var selecionada = folderId ? resolverPastaBackup_(folderId) : auto;
  var pastas = pastasBackupDisponiveis_(auto);
  return {
    ok: true,
    automatico: { id: auto.getId(), name: auto.getName(), url: auto.getUrl(), retencaoDias: BACKUP.DIAS, horario: (function () { var d = disparoJob_(3); return d ? d.hhmm : '—'; })(), fuso: getTimeZone_() },
    selecionada: { id: selecionada.getId(), name: selecionada.getName(), url: selecionada.getUrl() },
    pastas: pastas,
    backups: backupsDaPasta_(selecionada)
  };
}

/** Backup pontual na pasta escolhida; não altera a pasta dos automáticos. */
function makeBackupPontual(folderId, label) {
  exigirDonoWeb_();
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var pasta = resolverPastaBackup_(folderId);
    var ss = getSpreadsheet_();
    var zip = zipDoDia_(ss);
    var validacao = validarConteudoBackup_(zip);
    if (!validacao.ok) throw new Error('Backup incompleto: ' + validacao.erro);
    var carimbo = agoraBackup_().replace(/:/g, '-').replace(/\s+/g, ' ');
    var nome = nomeBackupUnico_(pasta, 'Backup pontual · ' + carimbo);
    var file = pasta.createFile(zip.setName(nome));
    try { props_().setProperty('BACKUP_MANUAL_FOLDER', pasta.getId()); } catch (eProp) {}
    return { ok: true, message: 'Backup pontual criado em "' + pasta.getName() + '".', id: file.getId(), nome: nome, folderId: pasta.getId(), folderUrl: pasta.getUrl() };
  } finally { lock.releaseLock(); }
}

// -----------------------------------------------------------------------------
// UPGRADE (GitHub público → Apps Script API)
// -----------------------------------------------------------------------------

var UPGRADE = Object.freeze({
  REPO: 'https://raw.githubusercontent.com/eduardodba/satoshi-ledger/main/',
  SRC: 'https://raw.githubusercontent.com/eduardodba/satoshi-ledger/main/src/'
});

var UPGRADE_FILES = Object.freeze([
  { name: 'Code', remote: 'Code.gs', type: 'SERVER_JS' },
  { name: 'Cotacao', remote: 'Cotacao.gs', type: 'SERVER_JS' },
  { name: 'Dashboard', remote: 'Dashboard.html', type: 'HTML' },
  { name: 'Email', remote: 'Email.gs', type: 'SERVER_JS' },
  { name: 'GravaHistoricoMensal', remote: 'GravaHistoricoMensal.gs', type: 'SERVER_JS' },
  { name: 'appsscript', remote: 'appsscript.json', type: 'JSON' }
]);

function publicRaw_(url) {
  var r = UrlFetchApp.fetch(url + (url.indexOf('?') >= 0 ? '&' : '?') + 't=' + Date.now(), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('GitHub respondeu ' + r.getResponseCode() + ' ao baixar ' + url);
  return r.getContentText();
}

function versionDe_(src) {
  var m = String(src || '').match(/VERSION\s*:\s*['"]([^'"]+)['"]/);
  return m ? m[1] : '';
}

function compararVersoes_(a, b) {
  var pa = String(a || '').split('.').map(function (x) { return parseInt(x, 10) || 0; });
  var pb = String(b || '').split('.').map(function (x) { return parseInt(x, 10) || 0; });
  var n = Math.max(pa.length, pb.length);
  for (var i = 0; i < n; i++) {
    var va = pa[i] || 0, vb = pb[i] || 0;
    if (va !== vb) return va > vb ? 1 : -1;
  }
  return 0;
}

function changelogDeTexto612_(s, versao) {
  try {
    var re = new RegExp('##\\s*v?' + String(versao).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^\\n]*\\n([\\s\\S]*?)(?=\\n##\\s|$)'); // 571: prefixo v opcional
    var m = s.match(re);
    if (!m) return '';
    return m[1].trim().replace(/\n{3,}/g, '\n\n').slice(0, 1200);
  } catch (e) { return ''; }
}
function changelogRecente_(versao) {
  try { return changelogDeTexto612_(publicRaw_(UPGRADE.REPO + 'CHANGELOG.md'), versao); } catch (e) { return ''; }
}

/** Limpa marcação Markdown simples de uma linha do CHANGELOG. */
function limparLinhaChangelog_(s) {
  return String(s || '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Converte o CHANGELOG.md público nas entradas da tela "Sobre → Novidades".
 * Formatos aceitos de cada entrada (571):
 *   ## 4.6.21            (titulo vem do primeiro item)
 *   ## v4.6.10
 *   ## 4.6.05 — Título
 *   ## 4.5.55 · 14/12/2026 — Título
 *   - item
 * Retorna no máximo `limite` entradas, da mais recente para a mais antiga.
 */
function parseChangelogNovidades_(md, limite) {
  var max = Math.max(1, Math.min(30, parseInt(limite, 10) || 10)); // 652: teto 30 (a 4.6.21 precisa continuar visivel no historico)
  var entradas = [];
  var atual = null;
  var linhas = String(md || '').split(/\r?\n/);
  function fechar571_() {
    if (!atual) return;
    // 571+589: cabecalho sem titulo ganha o titulo da primeira
    // frase COMPLETA do primeiro item (sem corte no meio), e essa
    // frase sai do item — titulo e primeiro bullet nao duplicam.
    if (!atual.t && atual.b.length) {
      var primeira = atual.b[0];
      var corte = primeira.indexOf('. ');
      if (corte > 12) {
        atual.t = limparLinhaChangelog_(primeira.slice(0, corte + 1));
        var resto589 = primeira.slice(corte + 2).trim();
        if (resto589) atual.b[0] = resto589; else atual.b.shift();
      } else {
        atual.t = limparLinhaChangelog_(primeira);
        atual.b.shift();
      }
    }
    // 589: titulo de cabecalho repetido no inicio do primeiro item
    // sai do item ("Versao nunca publicada: o numero..." com titulo
    // "Versao nunca publicada" vira so o restante da frase).
    if (atual.t && atual.b.length && atual.b[0].indexOf(atual.t) === 0) {
      var restoTitulo589 = atual.b[0].slice(atual.t.length).replace(/^\s*[:—–-]\s*/, '').trim();
      if (restoTitulo589) atual.b[0] = restoTitulo589.charAt(0).toUpperCase() + restoTitulo589.slice(1);
      else atual.b.shift();
    }
    // 589: titulo derivado do unico item mantem a entrada (o
    // item vira o titulo, sem duplicar nem sumir a versao).
    if (atual.v && atual.t) entradas.push(atual);
    atual = null;
  }
  for (var i = 0; i < linhas.length; i++) {
    var linha = linhas[i];
    // 571: aceita os formatos reais do CHANGELOG publico —
    // "## 4.6.21", "## v4.6.10", "## 4.6.05 — Titulo" e o formato
    // antigo "## 4.5.55 · 14/12/2026 — Titulo". Antes so o formato
    // antigo casava (0 matches no arquivo atual) e a sincronizacao
    // com o GitHub morria no fallback embutido.
    var cab = linha.match(/^##\s+v?(\d+\.\d+(?:\.\d+)?)\s*(?:·\s*(\d{2}\/\d{2})\/\d{4}\s*)?(?:—|–|-)\s*(.+?)\s*$/) ||
      linha.match(/^##\s+v?(\d+\.\d+(?:\.\d+)?)\s*$/);
    if (cab) {
      fechar571_();
      atual = { v: cab[1], d: cab[2] || '', t: cab[3] ? limparLinhaChangelog_(cab[3]) : '', b: [] };
      continue;
    }
    if (/^#\s/.test(linha)) { fechar571_(); continue; }
    if (!atual) continue;
    var item = linha.match(/^\s*-\s+(.+?)\s*$/);
    if (item) {
      var texto = limparLinhaChangelog_(item[1]);
      if (texto && atual.b.length < 16) atual.b.push(texto.length > 240 ? texto.slice(0, 239).replace(/\s+\S*$/, '') + '…' : texto);
      continue;
    }
    // Linha de continuacao de item quebrado no arquivo (indentada):
    // junta ao item anterior em vez de descartar o resto da frase.
    if (atual.b.length && /^\s{2,}\S/.test(linha)) {
      var cont = limparLinhaChangelog_(linha);
      if (cont) {
        var junto = atual.b[atual.b.length - 1] + ' ' + cont;
        atual.b[atual.b.length - 1] = junto.length > 240 ? junto.slice(0, 239).replace(/\s+\S*$/, '') + '…' : junto;
      }
    }
  }
  fechar571_();
  // Sem duplicar versao (fica a entrada com mais itens) e da mais
  // recente para a mais antiga, mesmo se o arquivo sair de ordem.
  var porVersao = {};
  entradas.forEach(function (e) { if (!porVersao[e.v] || e.b.length > porVersao[e.v].b.length) porVersao[e.v] = e; });
  return Object.keys(porVersao).map(function (v) { return porVersao[v]; })
    .sort(function (a, b) { return compararVersoes_(b.v, a.v); }).slice(0, max);
}

/**
 * Novidades automáticas da tela "Sobre": lê o CHANGELOG.md do GitHub
 * público (a mesma fonte do Upgrade) e devolve as entradas recentes.
 * Assim, cada nova versão publicada aparece sem editar a lista estática
 * do Dashboard. Resultado em cache por 30min e nunca atrás da versão
 * instalada; em falha, o cliente mantém a lista estática embutida
 * como fallback.
 */
function novidadesRecentes(force) {
  exigirDonoWeb_();
  var cache = CacheService.getScriptCache();
  var chave = 'novidades_changelog_v5_589'; // 571: parser novo, cache antigo nao vale
  if (!force) {
    try {
      var emCache = cache.get(chave);
      if (emCache) {
        var guardado = JSON.parse(emCache);
        // Cache nunca pode esconder a versão instalada: se o topo
        // guardado é mais antigo que o código rodando, busca de novo.
        if (guardado && guardado.entries && guardado.entries.length &&
            compararVersoes_(guardado.latest || guardado.entries[0].v, APP.VERSION) >= 0) return guardado;
      }
    } catch (eCache) {}
  }
  // 577: falha do GitHub (404/outage) ou CHANGELOG ilegivel degrada
  // para o fallback da versao instalada — nunca lanca para o cliente
  // (o boot mantem a lista estatica embutida do Dashboard).
  var md577 = '';
  try { md577 = publicRaw_(UPGRADE.REPO + 'CHANGELOG.md'); } catch (eNov577) { md577 = ''; }
  var entries = md577 ? parseChangelogNovidades_(md577, 10) : [];
  if (!entries.length) {
    return {
      ok: false,
      degradado577: true,
      motivo577: 'github-indisponivel',
      message: 'Não consegui ler as novidades no GitHub agora. Mostrando a lista embutida desta versão.',
      current: APP.VERSION,
      latest: APP.VERSION,
      updateAvailable: false,
      entries: [{ v: APP.VERSION, d: '', t: 'Versão instalada neste dashboard', b: ['Você está usando esta versão. As novidades abaixo são das versões anteriores.'] }],
      source: 'fallback',
      checkedAt: new Date().toISOString()
    };
  }
  // 228 (D4): GitHub atras da versao instalada (ex.: versao de teste a
  // frente do publico) nao pode deixar Novidades indisponivel: entra uma
  // entrada da versao instalada no topo e a lista carrega como fallback.
  var fonteNov228 = 'github';
  if (compararVersoes_(entries[0].v, APP.VERSION) < 0) {
    fonteNov228 = 'fallback';
    entries = [{ v: APP.VERSION, d: '', t: 'Versão instalada neste dashboard', b: ['Você está usando esta versão. As novidades abaixo são das versões anteriores.'] }].concat(entries).slice(0, 10);
  }
  var resultado = {
    ok: true,
    current: APP.VERSION,
    latest: entries[0].v,
    updateAvailable: compararVersoes_(entries[0].v, APP.VERSION) > 0,
    entries: entries,
    source: fonteNov228,
    checkedAt: new Date().toISOString()
  };
  try { cache.put(chave, JSON.stringify(resultado), 1800); } catch (ePut) {}
  return resultado;
}

/** Só consulta: versão atual x última do repositório público.
 * 218: cache curto (10 min) — aberturas repetidas da aba Atualizações
 * não refazem as buscas no GitHub; a checagem automática roda em
 * segundo plano no cliente, nunca no caminho da abertura. */
/**
 * 230: rollback da última atualização hospedada, lido fresco do
 * atualizador (sem cache em nenhuma camada). Só existe no caminho
 * biblioteca+loader (SL_CTX com deploymentId); no standalone
 * clássico devolve hasRollback=false. Falha vira false, nunca erro.
 */
function parseRollback612_(texto) {
  var urlUpd607 = UPGRADE_HOSTED_URL_ + '?scriptId=' + encodeURIComponent(SL_CTX.scriptId) + '&deploymentId=' + encodeURIComponent(SL_CTX.deploymentId);
  var j230 = JSON.parse(texto);
    // 599: o endereço do atualizador é determinístico (URL fixa +
    // scriptId/deploymentId do host) — ele volta mesmo quando a
    // leitura do rollback falha; sem isso o cliente SLCore ficava
    // sem endereço e o "Atualizar agora" morria no erro.
    var urlUpd599 = UPGRADE_HOSTED_URL_ + '?scriptId=' + encodeURIComponent(SL_CTX.scriptId) + '&deploymentId=' + encodeURIComponent(SL_CTX.deploymentId);
    if (!j230 || !j230.ok) return { hasRollback: false, rollbackVersion: '', updaterUrl: urlUpd599, ok612: false };
    return {
      hasRollback: !!j230.hasRollback,
      rollbackVersion: String(j230.rollbackVersion || ''),
      updaterUrl: urlUpd599, ok612: true
    };
}
function rollbackUpgrade230_(force612) {
  var vazio230 = { hasRollback: false, rollbackVersion: '', updaterUrl: '' };
  try {
    if (typeof SL_CTX === 'undefined' || !SL_CTX || !SL_CTX.deploymentId || !SL_CTX.scriptId) return vazio230;
    if (typeof UPGRADE_HOSTED_URL_ === 'undefined' || !UPGRADE_HOSTED_URL_) return vazio230;
    var urlUpd607 = UPGRADE_HOSTED_URL_ + '?scriptId=' + encodeURIComponent(SL_CTX.scriptId) + '&deploymentId=' + encodeURIComponent(SL_CTX.deploymentId);
    // 612: cache curto de 120s escopado por usuario+versao (o
    // force ignora a leitura; so respostas ok entram no cache).
    var chaveRb612 = chaveCache597_('upgrade_rollback612_' + APP.VERSION);
    if (force612 !== true) { try { var hitRb612 = CacheService.getScriptCache().get(chaveRb612); if (hitRb612) { var parsedRb612 = JSON.parse(hitRb612); if (parsedRb612 && typeof parsedRb612.hasRollback === 'boolean') return parsedRb612; } } catch (eHitRb612) {} }
    var url230 = UPGRADE_HOSTED_URL_ + '?mode=rollbackInfo&scriptId=' + encodeURIComponent(SL_CTX.scriptId) + '&deploymentId=' + encodeURIComponent(SL_CTX.deploymentId) + '&t=' + Date.now();
    var resp230 = UrlFetchApp.fetch(url230, { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'Cache-Control': 'no-cache', Pragma: 'no-cache' } });
    var rb612 = parseRollback612_(resp230.getContentText());
    if (rb612.ok612) { try { CacheService.getScriptCache().put(chaveRb612, JSON.stringify(rb612), 120); } catch (ePutRb612) {} }
    return rb612;
  } catch (e230) { return { hasRollback: false, rollbackVersion: '', updaterUrl: (typeof urlUpd607 !== 'undefined' ? urlUpd607 : '') }; } // 607: excecao tambem devolve o endereco deterministico
}

/**
 * 563: URL publica do dashboard para o recarregamento pos-update.
 * O cliente navega o topo para ela (equivalente ao Enter na barra
 * de endereco); location.reload() dentro do iframe do Apps Script
 * servia pagina em branco apos a troca de conteudo.
 */
function dashboardUrl563_() {
  try {
    var dep563 = deploymentIdAtual_();
    if (dep563) return 'https://script.google.com/macros/s/' + dep563 + '/exec';
    var u563 = String(ScriptApp.getService().getUrl() || '');
    return u563 ? u563.replace(/\/dev(\?|$)/, '/exec$1') : '';
  } catch (e563) { return ''; }
}
/**
 * 633: Adiar 24h independente por faixa do topo.
 * - Nova versão: guarda {until, version}; uma versão maior que a
 *   adiada faz a faixa voltar na hora.
 * - Compartilhamento: guarda {until, assinatura}; se o estado de
 *   risco mudar (assinatura diferente), a faixa volta na hora.
 * Adiar uma faixa nunca afeta a outra.
 */
function lerAdiarUpgrade633_() {
  try {
    var raw = props_().getProperty('sl_upgrade_adiada_633');
    if (!raw) return null;
    var s = JSON.parse(raw);
    if (!(Number(s.until) > Date.now())) return null;
    return s;
  } catch (e633a) { return null; }
}
function faixaUpgradeAdiada633_(latest) {
  var s = lerAdiarUpgrade633_();
  if (!s) return false;
  return compararVersoes_(String(s.version || ''), String(latest || '')) >= 0;
}
function adiarFaixaUpgrade633(versao) {
  exigirDonoWeb_();
  var ate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  var v = String(versao || '').replace(/^v/i, '');
  if (!/^\d+\.\d+\.\d+$/.test(v)) { try { v = String(verificarUpgrade(false).latest || APP.VERSION); } catch (e633v) { v = APP.VERSION; } }
  props_().setProperty('sl_upgrade_adiada_633', JSON.stringify({ until: Date.parse(ate), version: v }));
  return { ok: true, adiadaAte: ate, versaoAdiada: v };
}
function lerAdiarCompartilhamento633_() {
  try {
    var raw = props_().getProperty('sl_share_adiada_633');
    if (!raw) return null;
    var s = JSON.parse(raw);
    if (!(Number(s.until) > Date.now())) return null;
    return { until: Number(s.until), assinatura: String(s.assinatura || '') };
  } catch (e633b) { return null; }
}
function adiarFaixaCompartilhamento633(assinatura) {
  exigirDonoWeb_();
  var ate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  var ass = String(assinatura || '').slice(0, 500);
  props_().setProperty('sl_share_adiada_633', JSON.stringify({ until: Date.parse(ate), assinatura: ass }));
  return { ok: true, adiadaAte: ate, assinatura: ass };
}
function verificarUpgrade(force) {
  exigirDonoWeb_();
  persistirDeployment636_(); // 636: id real da implantacao para a madrugada
  garantirGatilhoThrottled612_(); // 612: escrita fora do caminho comum de leitura
  var atual = APP.VERSION;
  var chave218 = chaveCache597_('upgrade_check_218_' + atual); // 597: resultado guarda modelo/pin/URL do usuário
  var cacheAnterior577 = null;
  try {
    var hitAnt577 = CacheService.getScriptCache().get(chave218);
    if (hitAnt577) { var parsedAnt577 = JSON.parse(hitAnt577); if (parsedAnt577 && /^\d+\.\d+\.\d+$/.test(String(parsedAnt577.latest || ''))) cacheAnterior577 = parsedAnt577; }
  } catch (eAnt577) {}
  if (force === true) { try { CacheService.getScriptCache().remove(chave218); } catch (eForce219) {} }
  else {
    try {
      var hit218 = CacheService.getScriptCache().get(chave218);
      if (hit218) {
        // 612: manifesto/instalada/rollback calculados UMA vez (com
        // caches curtos de 120s) e reusados — antes o cache-hit
        // buscava o manifesto 2-3x e a instalada 3x em serie.
        var cached218 = JSON.parse(hit218);
        cached218.current = atual;
        cached218.alertasAtivos = upgradeAlertasAtivos_();
        cached218.faixaAdiada633 = faixaUpgradeAdiada633_(cached218.latest);
        var manHit612 = manifestoUpgrade495_();
        var instHit612 = bibliotecaInstalada514_();
        var migHit612 = migrado562_(instHit612);
        var rbCache230 = rollbackUpgrade230_();
        cached218.hasRollback = rbCache230.hasRollback;
        cached218.rollbackVersion = rbCache230.rollbackVersion;
        cached218.updaterUrl = rbCache230.updaterUrl;
        var a600c = lerAuto600_();
        cached218.autoRollback600 = a600c.hasRollback;
        cached218.autoUpdate600 = a600c.ultimo;
        var ffC636 = faixaFalha636_(!!cached218.updateAvailable, cached218.latest);
        cached218.auto600Falha = ffC636.auto600Falha;
        cached218.auto655Historico = lerAuto600_().historico655 || [];
        cached218.faixaFalha636 = ffC636.faixaFalha636;
        if (a600c.hasRollback) { cached218.hasRollback = true; cached218.rollbackVersion = a600c.rollbackVersion; }
        var h495c = hostedUpgrade495_(manHit612, migHit612);
        cached218.hostedAvailable = h495c.hostedAvailable;
        cached218.hostedUpdaterUrl = h495c.hostedUpdaterUrl;
        cached218.hostedVersion = h495c.hostedVersion;
        cached218.hostedNotes = h495c.hostedNotes;
        cached218.hostedMotivo = h495c.hostedMotivo || '';
        cached218.autoUpdate508 = { ativo: autoUpdate508_(), migrado: migHit612.migrado, pin: migHit612.pin };
        cached218.pin562 = migHit612.pin;
        cached218.dashboardUrl563 = dashboardUrl563_();
        cached218.modelo562 = migHit612.migrado ? 'slcore' : 'classico';
        cached218.codigo514 = codigoRodando514_(manHit612, instHit612);
        return cached218;
      }
    } catch (eCache218) {}
  }
  // 612: cache-miss em ondas paralelas — Code.gs publico, manifesto,
  // rollbackInfo e CHANGELOG sao independentes e vao num fetchAll
  // so (antes: ~9 buscas seriais com manifesto/instalada repetidos).
  // A instalada (API) e o hash (cache 3600) fecham em seguida.
  // 577: falha do GitHub degrada com ok:false + fallback em cadeia
  // (manifesto -> ultima verificacao boa -> versao instalada).
  var latest = '';
  var erro577 = '';
  var man612 = null, rb612 = null, changelogTxt612 = '';
  try {
    var reqs612 = [
      { url: UPGRADE.SRC + 'Code.gs' + '?t=' + Date.now(), muteHttpExceptions: true },
      { url: 'https://raw.githubusercontent.com/eduardodba/satoshi-ledger/main/upgrade-manifest.json?t=' + Date.now(), muteHttpExceptions: true, headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' } },
      { url: UPGRADE.REPO + 'CHANGELOG.md' + '?t=' + Date.now(), muteHttpExceptions: true }
    ];
    var idxRb612 = -1;
    if (typeof SL_CTX !== 'undefined' && SL_CTX && SL_CTX.deploymentId && SL_CTX.scriptId && typeof UPGRADE_HOSTED_URL_ !== 'undefined' && UPGRADE_HOSTED_URL_) {
      idxRb612 = reqs612.length;
      reqs612.push({ url: UPGRADE_HOSTED_URL_ + '?mode=rollbackInfo&scriptId=' + encodeURIComponent(SL_CTX.scriptId) + '&deploymentId=' + encodeURIComponent(SL_CTX.deploymentId) + '&t=' + Date.now(), muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'Cache-Control': 'no-cache', Pragma: 'no-cache' } });
    }
    var resps612 = UrlFetchApp.fetchAll(reqs612);
    try {
      if (resps612[0].getResponseCode() !== 200) throw new Error('GitHub respondeu ' + resps612[0].getResponseCode() + ' ao baixar ' + UPGRADE.SRC + 'Code.gs');
      latest = versionDe_(resps612[0].getContentText());
      if (!latest) erro577 = 'Não consegui ler a versão no Code.gs público.';
    } catch (e577) { erro577 = String((e577 && e577.message) || e577 || 'GitHub indisponível.'); }
    try { if (resps612[1].getResponseCode() === 200) man612 = parseManifesto612_(resps612[1].getContentText()); } catch (eM612) {}
    if (man612) { try { CacheService.getScriptCache().put('upgrade_manifesto612', JSON.stringify(man612), 120); } catch (ePutM612b) {} }
    try { if (resps612[2].getResponseCode() === 200) changelogTxt612 = resps612[2].getContentText(); } catch (eCh612) {}
    if (idxRb612 >= 0) { try { rb612 = parseRollback612_(resps612[idxRb612].getContentText()); if (rb612.ok612) { try { CacheService.getScriptCache().put(chaveCache597_('upgrade_rollback612_' + APP.VERSION), JSON.stringify(rb612), 120); } catch (ePutRb612b) {} } } catch (eRb612c) { rb612 = null; } }
  } catch (eOnda612) { erro577 = String((eOnda612 && eOnda612.message) || eOnda612 || 'GitHub indisponível.'); }
  var fonte577 = 'github';
  if (!latest) {
    if (!man612) { try { man612 = manifestoUpgrade495_(force === true); } catch (eMan577) {} }
    if (man612 && man612.version) { latest = man612.version; fonte577 = 'manifesto'; }
  }
  if (!latest && cacheAnterior577) { latest = String(cacheAnterior577.latest); fonte577 = 'cache'; }
  if (!latest) { latest = atual; fonte577 = 'embutido'; }
  var inst612 = bibliotecaInstalada514_(force === true);
  var mig612 = migrado562_(inst612);
  var rb230 = rb612 || rollbackUpgrade230_(force === true);
  var h495 = hostedUpgrade495_(man612, mig612);
  var a600612 = lerAuto600_();
  var resultado218 = {
    ok: !erro577,
    degradado577: !!erro577,
    fonte577: fonte577,
    motivo577: erro577 ? 'github-indisponivel' : '',
    message: erro577 ? ('Não consegui verificar agora: o GitHub público não respondeu (' + erro577 + '). Mostrando a versão instalada; toque em Verificar atualizações para tentar de novo.') : '',
    error: erro577,
    current: atual,
    latest: latest,
    updateAvailable: compararVersoes_(latest, atual) > 0,
    ahead: compararVersoes_(atual, latest) > 0,
    alertasAtivos: upgradeAlertasAtivos_(),
    faixaAdiada633: faixaUpgradeAdiada633_(latest),
    hasRollback: rb230.hasRollback,
    rollbackVersion: rb230.rollbackVersion,
    updaterUrl: rb230.updaterUrl,
    autoRollback600: a600612.hasRollback,
    autoUpdate600: a600612.ultimo,
    auto655Historico: a600612.historico655 || [],
    auto600Falha: faixaFalha636_(compararVersoes_(latest, atual) > 0, latest).auto600Falha,
    faixaFalha636: faixaFalha636_(compararVersoes_(latest, atual) > 0, latest).faixaFalha636,
    hostedAvailable: h495.hostedAvailable,
    hostedUpdaterUrl: h495.hostedUpdaterUrl,
    hostedVersion: h495.hostedVersion,
    hostedNotes: h495.hostedNotes,
    hostedMotivo: h495.hostedMotivo || '',
    autoUpdate508: { ativo: autoUpdate508_(), migrado: mig612.migrado, pin: mig612.pin },
    pin562: mig612.pin,
    dashboardUrl563: dashboardUrl563_(),
    modelo562: mig612.migrado ? 'slcore' : 'classico',
    codigo514: codigoRodando514_(man612, inst612),
    notes: erro577 ? '' : changelogDeTexto612_(changelogTxt612, latest),
    repo: 'https://github.com/eduardodba/satoshi-ledger',
    checkedAt: new Date().toISOString()
  };
  var a600f = lerAuto600_();
  if (a600f.hasRollback) { resultado218.hasRollback = true; resultado218.rollbackVersion = a600f.rollbackVersion; }
  // 577: resultado degradado nao entra no cache de 10 min — a
  // proxima abertura/manual tenta o GitHub de novo em vez de
  // repetir o outage cacheado.
  if (!erro577) { try { CacheService.getScriptCache().put(chave218, JSON.stringify(resultado218), 600); } catch (ePut218) {} }
  return resultado218;
}


/** 495: migração standalone -> loader+biblioteca pelo atualizador hospedado. */
var UPGRADE_HOSTED_URL_ = 'https://script.google.com/macros/s/AKfycbwblD1zvO68WxEz-QjV7A20F9ltPe8QyLVdPEkKPiAC51pzZrUddwM_DDpZZRNr-Q34qw/exec';
// 655: transporte da troca automatica. O POST com o token do
// dashboard para a implantacao USER_ACCESSING do atualizador nao
// executa (a pagina de autorizacao responde no lugar do JSON:
// o token e de outro projeto GCP). A troca automatica usa a
// implantacao USER_DEPLOYING do atualizador, que recebe o token
// do proprio projeto no corpo, valida e usa so para trocar o
// pin aprovado deste projeto.
var UPGRADE_TOKEN_URL_655 = '__UPGRADE_TOKEN_URL_655__';
// 655 (rota sem cota): projeto de cota da Apps Script API usado
// SO como reserva. A ordem e sempre: primeiro SEM o cabecalho
// X-Goog-User-Project (a cota e o projeto do proprio usuario —
// quem ativou a Apps Script API na migracao conclui a troca
// direta sem depender de concessao do mantenedor); somente apos
// um erro SERVICE_DISABLED a chamada e repetida COM o cabecalho
// apontando para o projeto do mantenedor. Se essa reserva for
// negada (USER_PROJECT_DENIED, sem concessao de cota), o erro
// primario continua sendo a API desativada — o cabecalho nunca
// derruba um caminho que funcionaria sem ele. O build substitui
// o placeholder.
var UPGRADE_QUOTA_PROJECT_655 = '__UPGRADE_QUOTA_PROJECT_655__';
function parseManifesto612_(texto) {
  try {
    var m = JSON.parse(texto);
    if (!m || typeof m !== 'object') return null;
    if (!/^\d+\.\d+\.\d+$/.test(String(m.version || ''))) return null;
    var pin = Number(m.libraryVersion || 0);
    if (!(pin > 0) || Math.floor(pin) !== pin) return null;
    if (!/^[A-Za-z0-9_-]{20,}$/.test(String(m.libraryId || ''))) return null;
    if (!/^[0-9a-f]{64}$/.test(String(m.loaderFingerprint || ''))) return null;
    var lh514 = /^[0-9a-f]{64}$/.test(String(m.libraryHash || '')) ? String(m.libraryHash) : '';
    return { version: String(m.version), libraryVersion: pin, libraryId: String(m.libraryId), libraryHash: lh514, loaderFingerprint: String(m.loaderFingerprint), notes: String(m.notes || '') };
  } catch (e495) { return null; }
}
function manifestoUpgrade495_(force612) {
  // 612: manifesto publico com cache curto de 120s (o force ignora
  // a leitura e regrava; dado publico, igual para todos).
  try {
    if (force612 !== true) { try { var hitM612 = CacheService.getScriptCache().get('upgrade_manifesto612'); if (hitM612) { var parsedM612 = JSON.parse(hitM612); if (parsedM612 && parsedM612.version) return parsedM612; } } catch (eHitM612) {} }
    var resp = UrlFetchApp.fetch('https://raw.githubusercontent.com/eduardodba/satoshi-ledger/main/upgrade-manifest.json?t=' + Date.now(), { muteHttpExceptions: true, headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' } });
    if (resp.getResponseCode() !== 200) return null;
    var man612 = parseManifesto612_(resp.getContentText());
    if (man612) { try { CacheService.getScriptCache().put('upgrade_manifesto612', JSON.stringify(man612), 120); } catch (ePutM612) {} }
    return man612;
  } catch (e495) { return null; }
}
// 514: auditoria do código em execução, sem nada fixo no código:
// - libraryId + pin são LIDOS do manifesto do projeto hospedeiro
//   instalado (appsscript.json via Apps Script API);
// - a impressão digital é CALCULADA agora, do conteúdo servido da
//   biblioteca na versão do pin instalado (mesmo hash canônico do
//   kit: nome + conteúdo normalizado, ordem alfabética);
// - o selo "confere" só aparece se pin instalado == pin do
//   manifesto público do GitHub E hash calculado == libraryHash do
//   manifesto E versão servida == versão do manifesto.
// O selo é conveniência calculada pelo próprio dashboard; a fonte
// da verdade é o editor do projeto do usuário (Bibliotecas mostra
// ID+versão vinculados) comparado ao GitHub — o Sobre traz os
// passos dessa auditoria independente. Sem API/manifesto, nenhum
// número é inventado: o motivo volta explícito.
function bibliotecaInstalada514_(force612) {
  // 612: leitura do appsscript do host com cache curto de 120s
  // escopado por usuario+versao (pin muda -> versao muda -> miss).
  try {
    var chaveInst612 = chaveCache597_('upgrade_instalada612_' + APP.VERSION);
    if (force612 !== true) { try { var hitI612 = CacheService.getScriptCache().get(chaveInst612); if (hitI612) { var parsedI612 = JSON.parse(hitI612); return parsedI612 && parsedI612.pin ? parsedI612 : null; } } catch (eHitI612) {} }
    var inst612 = bibliotecaInstaladaSemCache612_();
    try { CacheService.getScriptCache().put(chaveInst612, JSON.stringify(inst612 || { classico612: 1 }), 120); } catch (ePutI612) {}
    return inst612;
  } catch (eInst612) { return null; }
}
function bibliotecaInstaladaSemCache612_() {
  try {
    var hostId = hostScriptId213_();
    if (!hostId) return null;
    var conteudo = scriptApi_('GET', 'projects/' + encodeURIComponent(hostId) + '/content');
    var arquivos = (conteudo && conteudo.files) || [];
    for (var i = 0; i < arquivos.length; i++) {
      var f = arquivos[i];
      if (f && f.type === 'JSON' && String(f.name || '') === 'appsscript') {
        var m = JSON.parse(String(f.source || '{}'));
        var libs = (m.dependencies && m.dependencies.libraries) || [];
        for (var j = 0; j < libs.length; j++) {
          var pin = Number(libs[j].version || 0);
          if (libs[j].libraryId && pin > 0) return { libraryId: String(libs[j].libraryId), pin: pin };
        }
        return null; // manifesto lido, sem biblioteca vinculada (clássico)
      }
    }
    return null;
  } catch (eInst514) { return null; }
}
function hashCanonico514_(arquivos) {
  var nomes = Object.keys(arquivos).sort();
  var texto = '';
  nomes.forEach(function (nome) {
    texto += nome + '\n' + String(arquivos[nome]).replace(/\r\n/g, '\n') + '\n---\n';
  });
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, texto, Utilities.Charset.UTF_8);
  return bytes.map(function (b) { var v = (b + 256) % 256; return (v < 16 ? '0' : '') + v.toString(16); }).join('');
}
function hashBibliotecaServida514_(libraryId, pin) {
  var chave = 'hash514_' + libraryId + '_' + pin;
  try { var hit = CacheService.getScriptCache().get(chave); if (hit) return hit; } catch (eHit514) {}
  var conteudo = scriptApi_('GET', 'projects/' + encodeURIComponent(libraryId) + '/content?versionNumber=' + encodeURIComponent(pin));
  var arquivosApi = (conteudo && conteudo.files) || [];
  if (!arquivosApi.length) return '';
  var arquivos = {};
  arquivosApi.forEach(function (f) {
    if (!f || f.source === undefined) return;
    var nome = String(f.name || '');
    if (f.type === 'SERVER_JS') arquivos[nome + '.js'] = String(f.source);
    else if (f.type === 'HTML') arquivos[nome + '.html'] = String(f.source);
    else if (f.type === 'JSON') arquivos['appsscript.json'] = String(f.source);
  });
  if (!arquivos['Code.js'] || !arquivos['Dashboard.html']) return '';
  var hash = hashCanonico514_(arquivos);
  try { CacheService.getScriptCache().put(chave, hash, 3600); } catch (ePut514) {}
  return hash;
}
function codigoRodando514_(manPre612, instPre612) {
  var man = manPre612 !== undefined ? manPre612 : null;
  if (manPre612 === undefined) { try { man = manifestoUpgrade495_(); } catch (e514) {} }
  var instalada = instPre612 !== undefined ? instPre612 : bibliotecaInstalada514_();
  var migrado = !!instalada;
  var hashCalculado = '';
  var motivo = 'ok';
  if (instalada) {
    try { hashCalculado = hashBibliotecaServida514_(instalada.libraryId, instalada.pin); } catch (eHash514) { hashCalculado = ''; }
    if (!hashCalculado) motivo = 'sem-api';
  }
  if (!man) motivo = 'sem-manifesto';
  var confere = !!(instalada && man && hashCalculado &&
    instalada.libraryId === man.libraryId &&
    instalada.pin === man.libraryVersion &&
    hashCalculado === man.libraryHash &&
    man.version === APP.VERSION);
  if (instalada && man && hashCalculado && !confere) motivo = 'diverge';
  if (!instalada && man) motivo = 'classico';
  return {
    versao: APP.VERSION,
    migrado: migrado,
    hostScriptId: hostScriptId213_() || '',
    instalada: instalada,
    hashCalculado: hashCalculado,
    manifesto: man ? { versao: man.version, pin: man.libraryVersion, libraryId: man.libraryId, libraryHash: man.libraryHash, loaderFingerprint: man.loaderFingerprint } : null,
    confere: confere,
    motivo: motivo
  };
}
/**
 * 562: modelo real do projeto (SLCore x classico) pela leitura do
 * pin — nunca so pelo SL_CTX.deploymentId, que no HEAD vinha vazio
 * (o loader extraia o deploymentId de uma URL /exec e o HEAD serve
 * /dev): a aba Atualizacoes dizia "modelo classico" apos a
 * migracao, enquanto o Sobre (514, leitura via API) mostrava o pin.
 * Fontes, nesta ordem: pin do loader (SL_CTX.pin), leitura real do
 * manifesto do projeto hospedeiro (bibliotecaInstalada514_).
 */
function migrado562_(instPre612) {
  try {
    if (typeof SL_CTX !== 'undefined' && SL_CTX && Number(SL_CTX.pin) > 0) return { migrado: true, pin: Number(SL_CTX.pin), fonte: 'loader' };
  } catch (ePin562) {}
  try {
    var inst562 = instPre612 !== undefined ? instPre612 : bibliotecaInstalada514_();
    if (inst562 && Number(inst562.pin) > 0) return { migrado: true, pin: Number(inst562.pin), fonte: 'api' };
  } catch (eApi562) {}
  return { migrado: false, pin: 0, fonte: '' };
}
function hostedUpgrade495_(manPre612, migPre612) {
  var vazio = { hostedAvailable: false, hostedUpdaterUrl: '', hostedVersion: '', hostedNotes: '', hostedMotivo: '' };
  try {
    // Na biblioteca o fluxo hospedado ja e o infoUpgrade/faixa; aqui
    // so o standalone precisa da migracao. 562: deteccao pelo pin real.
    if ((migPre612 !== undefined ? migPre612 : migrado562_()).migrado) {
      // 599: usuário SLCore também precisa do endereço do
      // atualizador aqui — é este campo que o "Atualizar agora"
      // da aba consome. Antes voltava vazio ("biblioteca") e o
      // clique morria em "Não consegui obter o endereço do
      // atualizador" (tela do Eduardo, 4.6.24 pin 31 → 4.6.25).
      var dep599 = deploymentIdAtual_();
      var sid599 = (typeof SL_CTX !== 'undefined' && SL_CTX && SL_CTX.scriptId) ? String(SL_CTX.scriptId) : ScriptApp.getScriptId();
      if (dep599 && sid599) {
        return {
          hostedAvailable: true,
          hostedUpdaterUrl: UPGRADE_HOSTED_URL_ + '?scriptId=' + encodeURIComponent(sid599) + '&deploymentId=' + encodeURIComponent(dep599),
          hostedVersion: '', hostedNotes: '', hostedMotivo: 'biblioteca'
        };
      }
      vazio.hostedMotivo = 'biblioteca'; return vazio;
    }
    var man = manPre612 !== undefined ? manPre612 : manifestoUpgrade495_();
    if (!man) { vazio.hostedMotivo = 'sem-manifesto'; return vazio; }
    var dep = deploymentIdAtual_();
    if (!dep) { vazio.hostedMotivo = 'sem-deployment'; return vazio; }
    return {
      hostedAvailable: true,
      hostedUpdaterUrl: UPGRADE_HOSTED_URL_ + '?scriptId=' + encodeURIComponent(ScriptApp.getScriptId()) + '&deploymentId=' + encodeURIComponent(dep),
      hostedVersion: man.version,
      hostedNotes: man.notes
    };
  } catch (eH495) { return vazio; }
}
/** 236: contagem de versões do projeto (limite do Google: 200).
 * A API lista versões (não há exclusão por API — excluir em lote é no
 * editor, Histórico do projeto). Sem leitura autorizada (API desativada
 * e atualizador indisponível) a contagem fica "não foi possível" —
 * nunca um número inventado. */
function contarVersoesProjeto236_() {
  var scriptId = hostScriptId213_();
  if (!scriptId) return { ok: false, motivo: 'sem-script-id' };
  try {
    var total = 0, maior = 0, token = '';
    for (var pg = 0; pg < 6; pg++) {
      var lista = scriptApi_('GET', 'projects/' + encodeURIComponent(scriptId) + '/versions?pageSize=50' + (token ? '&pageToken=' + encodeURIComponent(token) : ''));
      var vs = (lista && lista.versions) || [];
      total += vs.length;
      vs.forEach(function (v) { var n = Number(v.versionNumber || 0); if (n > maior) maior = n; });
      token = String((lista && lista.nextPageToken) || '');
      if (!token) break;
    }
    return { ok: true, total: total, limite: 200, alerta: total >= 190, critico: total >= 198, maior: maior, fonte: 'api' };
  } catch (eV236) {
    var msg = String(eV236 && eV236.message || eV236 || '');
    return { ok: false, motivo: msg.indexOf('APPS_SCRIPT_API_DISABLED') === 0 ? 'api-desativada' : 'api-erro' };
  }
}


var UPGRADE_ALERTS_PROP_ = 'UPGRADE_ALERTS_DISABLED';

/** Alertas de nova versão ativos? (preferência persistida do dono) */
function upgradeAlertasAtivos_() {
  try { return props_().getProperty(UPGRADE_ALERTS_PROP_) !== '1'; } catch (e) { return true; }
}

/**
 * Liga/desliga os alertas de nova versão (faixa no topo do
 * dashboard), espelhando setSharingMonitor: a preferência persiste
 * nas propriedades do projeto e vale em qualquer abertura. Desligar
 * só esconde a faixa — a aba Configurações → Atualizações continua
 * mostrando e aplicando a atualização normalmente. Sem token de
 * confirmação: diferente do monitoramento de compartilhamento,
 * aqui não há risco de exposição envolvido.
 */
var AUTO_UPDATE_PROP_ = 'AUTO_UPDATE_DISABLED';

/** 508: atualização automática ligada? (preferência persistida) */
function autoUpdate508_() {
  try { return props_().getProperty(AUTO_UPDATE_PROP_) !== '1'; } catch (e) { return true; }
}

/**
 * 508: liga/desliga a atualização automática pela chavinha da aba
 * Atualizações. Desligar também silencia a faixa de nova versão
 * (alertas off); a verificação manual continua funcionando.
 * Ligar reativa faixa e alertas. A ativação inicial (migração)
 * continua sendo o fluxo do atualizador hospedado.
 */
function garantirGatilhoThrottled612_() {
  // 612: a leitura (verificarUpgrade/infoUpgrade) confere o gatilho
  // no maximo 1x/hora; a escrita (setAutoUpdate508) continua
  // imediata. Sem isso, toda abertura da aba listava gatilhos e
  // podia buscar o pin via API so para conferir o gatilho.
  try {
    var chaveG612 = chaveCache597_('gatilho600_check612');
    try { if (CacheService.getScriptCache().get(chaveG612)) return; } catch (eG612) {}
    garantirGatilhoNoturno600_();
    try { CacheService.getScriptCache().put(chaveG612, '1', 3600); } catch (eG612b) {}
  } catch (eGT612) {}
}
function setAutoUpdate508(enabled) {
  exigirDonoWeb_();
  var props = props_();
  if (enabled === true) {
    props.deleteProperty(AUTO_UPDATE_PROP_);
    props.deleteProperty(UPGRADE_ALERTS_PROP_);
  } else {
    props.setProperty(AUTO_UPDATE_PROP_, '1');
    props.setProperty(UPGRADE_ALERTS_PROP_, '1');
  }
  try { CacheService.getScriptCache().remove(chaveCache597_('upgrade_check_218_' + APP.VERSION)); } catch (eC508) {}
  try { CacheService.getScriptCache().remove(chaveCache597_('gatilho600_check612')); } catch (eC612) {}
  garantirGatilhoNoturno600_();
  return { ok: true, ativo: enabled === true, alertasAtivos: enabled === true };
}

/** 600: atualização automática de verdade — de madrugada, sem clique.
 * Com a chavinha ligada, um gatilho diário (~03:17) no projeto do
 * próprio usuário troca o pin do SLCore para a versão aprovada no
 * manifesto, com backup antes, conferência de saúde depois e volta
 * automática se algo falhar. Sem aviso (decisão do Eduardo): o
 * resultado fica registrado nas propriedades e o "Voltar para a
 * versão X" continua disponível na aba Atualizações. Com a
 * chavinha desligada, nada roda sozinho: a atualização é pelo
 * botão "Atualizar agora", no fluxo de sempre.
 * A troca usa a Apps Script API com o token do dono (o gatilho roda
 * como o dono, no projeto dele — escopos script.projects e
 * script.deployments já estão no manifesto do projeto). Nenhuma
 * sessão de navegador é necessária. */
var AUTO600_HANDLER_ = 'atualizarAutomaticoNoturno600';
var AUTO600_PREV_PROP_ = 'AUTO600_PREV';
var AUTO600_ULTIMO_PROP_ = 'AUTO600_ULTIMO';
var AUTO655_LOG_PROP_ = 'AUTO655_LOG';

/** 655: detalhe tecnico seguro para o registro (sem token). */
function detalhe655_(v) {
  var t = String((v && v.message) || v || '');
  t = t.replace(/ya29\.[A-Za-z0-9_\-]+/g, '[token]').replace(/Bearer\s+\S+/gi, 'Bearer [token]');
  return t.slice(0, 300);
}

/** 655: abre o registro detalhado de uma tentativa automatica. */
function iniciarTentativa655_(origem, de, para) {
  return { quando: new Date().toISOString(), origem: String(origem || ''), de: String(de || ''), para: String(para || ''), etapas: [], ok: null, motivo: '', motivoSimples: '' };
}

/** 655: anota uma etapa da tentativa (nome, resultado, detalhe). */
function etapa655_(tent, etapa, ok, detalhe) {
  if (!tent) return;
  tent.etapas.push({ etapa: String(etapa || ''), ok: ok === true, detalhe: detalhe655_(detalhe), quando: new Date().toISOString() });
}

/** 655: fecha a tentativa no historico (ultimas 12) e no AUTO600_ULTIMO. */
function concluirTentativa655_(tent, ok, motivo) {
  if (!tent) return;
  tent.ok = ok === true;
  tent.motivo = detalhe655_(motivo);
  tent.motivoSimples = tent.ok ? '' : motivoSimples600_636_(tent.motivo, tent.etapas);
  tent.quandoFim = new Date().toISOString();
  try {
    var raw = props_().getProperty(AUTO655_LOG_PROP_);
    var lista = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(lista)) lista = [];
    lista.push(tent);
    if (lista.length > 12) lista = lista.slice(lista.length - 12);
    props_().setProperty(AUTO655_LOG_PROP_, JSON.stringify(lista));
  } catch (eLog655) {}
  registrarAuto600_({ ok: tent.ok, de: tent.de, para: tent.para, quando: tent.quandoFim, motivo: tent.motivo, origem: tent.origem });
}

/** 655: historico de tentativas para a aba Atualizacoes. */
function historicoAuto655_() {
  try {
    var raw = props_().getProperty(AUTO655_LOG_PROP_);
    var lista = raw ? JSON.parse(raw) : [];
    return Array.isArray(lista) ? lista.slice().reverse() : [];
  } catch (eH655) { return []; }
}

var AUTO640_HANDLER_ = 'verificarAtualizacao640';
var AUTO640_INTERVALO_MIN_ = 15;

function garantirGatilhoNoturno600_() {
  try {
    var ligado = autoUpdate508_() && migrado562_().migrado;
    var existentes = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === AUTO600_HANDLER_; });
    if (ligado && !existentes.length) {
      var h600 = 3, m600 = 17;
      try { var h600v = hora600_627_(); h600 = h600v.h; m600 = h600v.m; } catch (e600) {}
      ScriptApp.newTrigger(AUTO600_HANDLER_).timeBased().everyDays(1).atHour(h600).nearMinute(m600).create();
    } else if (ligado && existentes.length > 1) {
      existentes.slice(1).forEach(function (t) { try { ScriptApp.deleteTrigger(t); } catch (eDup600) {} }); // 607: sem gatilhos duplicados
    } else if (!ligado) {
      existentes.forEach(function (t) { try { ScriptApp.deleteTrigger(t); } catch (eDel600) {} });
    }
    // 640: alem da madrugada (rede de seguranca), um gatilho de
    // intervalo curto aplica a versao nova assim que ela sair.
    var intervalos640 = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === AUTO640_HANDLER_; });
    if (ligado && !intervalos640.length) {
      ScriptApp.newTrigger(AUTO640_HANDLER_).timeBased().everyMinutes(AUTO640_INTERVALO_MIN_).create();
    } else if (ligado && intervalos640.length > 1) {
      intervalos640.slice(1).forEach(function (t) { try { ScriptApp.deleteTrigger(t); } catch (eDup640) {} });
    } else if (!ligado) {
      intervalos640.forEach(function (t) { try { ScriptApp.deleteTrigger(t); } catch (eDel640) {} });
    }
  } catch (eG600) {}
}

function lerAuto600_() {
  var out = { hasRollback: false, rollbackVersion: '', ultimo: null, falha: null, historico655: historicoAuto655_() };
  try {
    var prevRaw = props_().getProperty(AUTO600_PREV_PROP_);
    var ultRaw = props_().getProperty(AUTO600_ULTIMO_PROP_);
    if (ultRaw) out.ultimo = JSON.parse(ultRaw);
    if (prevRaw) {
      var prev = JSON.parse(prevRaw);
      var pinAtual600 = migrado562_().pin;
      if (prev && Number(prev.paraPin || 0) === pinAtual600 && Number(prev.dePin || 0) > 0 && Number(prev.dePin) !== pinAtual600) {
        out.hasRollback = true;
        out.rollbackVersion = String(prev.deVersao || '');
      }
    }
    // 636: falha da madrugada vira estado visivel (antes o registro
    // existia mas nenhuma tela o mostrava — silencio total).
    if (out.ultimo && out.ultimo.ok === false) {
      // 655 rota sem cota: a faixa usa as etapas da tentativa que
      // fechou com este ultimo (a causa raiz mora nas etapas, nao
      // sempre no texto do motivo).
      var etapas636 = [];
      try {
        var hist636 = out.historico655 || [];
        for (var h636 = hist636.length - 1; h636 >= 0; h636--) {
          if (String(hist636[h636].quandoFim || '') === String(out.ultimo.quando || '')) { etapas636 = hist636[h636].etapas || []; break; }
        }
        if (!etapas636.length && hist636.length) etapas636 = hist636[hist636.length - 1].etapas || [];
      } catch (eEtapas636) {}
      var simples636 = motivoSimples600_636_(String(out.ultimo.motivo || ''), etapas636);
      out.falha = {
        quando: String(out.ultimo.quando || ''),
        de: String(out.ultimo.de || ''),
        para: String(out.ultimo.para || ''),
        motivoSimples: simples636,
        assinatura: String(out.ultimo.para || '') + '|' + simples636 + '|' + String(out.ultimo.quando || '').slice(0, 10)
      };
    }
  } catch (eL600) {}
  return out;
}

/** 636: motivo da falha da madrugada em linguagem simples. */
function motivoSimples600_636_(motivo, etapas655) {
  var m = String(motivo || '');
  // 655 rota sem cota: cota negada nao e culpa do usuario; a API
  // desativada pede a ativacao nas configuracoes da conta (a
  // mesma ativacao que a migracao ja exige), com o link. A causa
  // raiz pode morar nas etapas (api-sem-cota/api-com-cota) mesmo
  // quando o texto do motivo so cita o atualizador: quem tem a
  // API desativada precisa da orientacao de ativacao, nao do
  // "falta autorizar o atualizador".
  var apiDesativada655 = m.indexOf('APPS_SCRIPT_API_DISABLED') >= 0 || m.indexOf('api-desativada-conta') >= 0;
  var apiDesativadaUpd655 = false;
  var cotaNegada655 = m.indexOf('cota-negada') >= 0 || m.indexOf('USER_PROJECT_DENIED') >= 0;
  try {
    var listasLocais655 = [etapas655, (typeof TENTATIVAS_API655_ !== 'undefined' ? TENTATIVAS_API655_ : [])];
    listasLocais655.forEach(function (lista655) {
      (Array.isArray(lista655) ? lista655 : []).forEach(function (item655) {
        var texto655 = String((item655 && (item655.detalhe || item655.classe || item655.reason)) || '');
        var classe655 = String((item655 && item655.classe) || '');
        if (classe655 === 'api-desativada' || texto655.indexOf('SERVICE_DISABLED') >= 0) apiDesativada655 = true;
        if (classe655 === 'cota-negada' || texto655.indexOf('USER_PROJECT_DENIED') >= 0) cotaNegada655 = true;
      });
    });
    ((typeof ULTIMAS_TENTATIVAS_UPD655_ !== 'undefined' && Array.isArray(ULTIMAS_TENTATIVAS_UPD655_)) ? ULTIMAS_TENTATIVAS_UPD655_ : []).forEach(function (item655) {
      var texto655 = String((item655 && (item655.detalhe || item655.classe || item655.reason)) || '');
      var classe655 = String((item655 && item655.classe) || '');
      if (classe655 === 'api-desativada' || texto655.indexOf('SERVICE_DISABLED') >= 0) apiDesativadaUpd655 = true;
      if (classe655 === 'cota-negada' || texto655.indexOf('USER_PROJECT_DENIED') >= 0) cotaNegada655 = true;
    });
  } catch (eMotivo655) {}
  if (apiDesativada655) return 'a Apps Script API está desativada neste projeto; ative em script.google.com/home/usersettings e toque em Atualizar agora';
  if (m.indexOf('api-desativada-gcp-atualizador') >= 0) return 'o atualizador está com um ajuste pendente do mantenedor; toque em Atualizar agora para aplicar a versão nova';
  if (apiDesativadaUpd655) return 'a Apps Script API está desativada neste projeto; ative em script.google.com/home/usersettings e toque em Atualizar agora';
  if (m.indexOf('api-desativada') >= 0) return 'a Apps Script API está desativada neste projeto; ative em script.google.com/home/usersettings e toque em Atualizar agora';
  if (cotaNegada655) return 'o Google não liberou a cota de atualização automática neste projeto; toque em Atualizar agora para aplicar a versão nova';
  if (/404|NOT_FOUND|sem-implantacao|não localizei/i.test(m)) return 'não consegui localizar a publicação do dashboard';
  if (m.indexOf('backup-falhou') >= 0) return 'o backup de segurança antes da troca falhou';
  if (m.indexOf('sem-manifesto') >= 0) return 'não consegui confirmar a versão nova';
  if (/conferência|saúde|não confirmou/i.test(m)) return 'a versão nova não confirmou a abertura';
  if (m.indexOf('sem-autorizacao') >= 0 || /respondeu 403|api-403/.test(m)) return 'falta autorizar o atualizador uma vez';
  // 653: loader de geração anterior recusado pelo atualizador — o
  // toque manual resolve (ele regrava o loader); nunca o genérico.
  if (m.indexOf('loader-refresh') >= 0) return 'a versão subiu, mas o carregador não foi regravado; ele tenta de novo sozinho';
  if (m.indexOf('loader-divergente') >= 0) return 'toque em Atualizar agora para concluir esta atualização';
  // 655: motivos internos antes sem traducao (caíam no generico).
  if (/conferencia|conferência/i.test(m)) return 'a versão nova não confirmou a abertura';
  if (m.indexOf('acesso-mudou') >= 0) return 'a troca foi desfeita para manter o acesso do dashboard como estava';
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(m)) return 'o Google limitou as tentativas por enquanto; ele tenta de novo sozinho';
  if (/insufficient|PERMISSION_DENIED|sem-permissao|permissão/i.test(m)) return 'falta uma permissão do Google neste projeto; toque em Atualizar agora para autorizar';
  if (/token-invalido|sem-token|token-expirado/i.test(m)) return 'a autorização da atualização automática expirou; toque em Atualizar agora uma vez';
  if (m.indexOf('sem-rollback') >= 0) return 'não consegui desfazer a troca; toque em Atualizar agora para concluir';
  return 'a atualização automática não concluiu';
}

/** 636: a faixa de falha esta adiada (24h, por assinatura)? */
function faixaFalhaAdiada636_(falha) {
  try {
    if (!falha) return false;
    var raw = props_().getProperty('sl_auto_falha_adiada_636');
    if (!raw) return false;
    var s636 = JSON.parse(raw);
    return Number(s636.until) > Date.now() && String(s636.assinatura || '') === String(falha.assinatura || '');
  } catch (e636) { return false; }
}

/** 636: adia a faixa de falha da madrugada por 24h. */
function adiarFalhaAuto636() {
  exigirDonoWeb_();
  var a636 = lerAuto600_();
  var ate636 = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  props_().setProperty('sl_auto_falha_adiada_636', JSON.stringify({ until: Date.parse(ate636), assinatura: a636.falha ? a636.falha.assinatura : '' }));
  return { ok: true, adiadaAte: ate636 };
}

/** 636: estado da faixa de falha para as respostas de upgrade. */
function faixaFalha636_(updateAvailable, latest) {
  try {
    var a636 = lerAuto600_();
    if (!a636.falha || !updateAvailable || !autoUpdate508_()) return { auto600Falha: null, faixaFalha636: false };
    if (a636.falha.para && latest && compararVersoes_(String(latest), a636.falha.para) < 0) return { auto600Falha: null, faixaFalha636: false };
    return { auto600Falha: a636.falha, faixaFalha636: !faixaFalhaAdiada636_(a636.falha) };
  } catch (eF636) { return { auto600Falha: null, faixaFalha636: false }; }
}

var SL_DEPLOYMENT_PROP_636 = 'SL_DEPLOYMENT_ID_636';

/**
 * 636: persiste a implantacao real em contexto web. Em contexto de
 * gatilho, ScriptApp.getService().getUrl() devolve um id que a API
 * rejeita (404) — foi o que derrubou a madrugada do pin 37: a troca
 * gravava o pin novo, a leitura da implantacao falhava e o rollback
 * desfazia tudo. O id visto na web (a URL que serve o dashboard) e
 * o id real da implantacao; ele fica guardado para a madrugada.
 */
function persistirDeployment636_() {
  try {
    var cand636 = deploymentIdAtual_();
    if (cand636 && props_().getProperty(SL_DEPLOYMENT_PROP_636) !== cand636) props_().setProperty(SL_DEPLOYMENT_PROP_636, cand636);
  } catch (eP636) {}
}

function erroApiDesativada636_(e) {
  return String((e && e.message) || e || '').indexOf('APPS_SCRIPT_API_DISABLED') === 0;
}

/**
 * 636: resolve a implantacao de verdade ANTES de tocar no conteudo.
 * Ordem: id persistido na web, id do contexto, id da URL de servico
 * — cada candidato e validado na API; id rejeitado (404, o caso do
 * gatilho) cai para a lista de implantacoes (HEAD primeiro). API
 * desativada lanca com marca apiDesativada636 para o fallback do
 * atualizador hospedado (637).
 */
function resolverDeployment600_636_(scriptId) {
  var candidatos636 = [];
  try { var persistido636 = String(props_().getProperty(SL_DEPLOYMENT_PROP_636) || ''); if (persistido636) candidatos636.push(persistido636); } catch (eC636) {}
  try { if (typeof SL_CTX !== 'undefined' && SL_CTX && SL_CTX.deploymentId) candidatos636.push(String(SL_CTX.deploymentId)); } catch (eC636b) {}
  try { var atual636 = deploymentIdAtual_(); if (atual636) candidatos636.push(atual636); } catch (eC636c) {}
  var vistos636 = {};
  for (var i636 = 0; i636 < candidatos636.length; i636++) {
    var id636 = candidatos636[i636];
    if (!id636 || vistos636[id636]) continue;
    vistos636[id636] = true;
    try {
      var dep636 = scriptApi_('GET', 'projects/' + encodeURIComponent(scriptId) + '/deployments/' + encodeURIComponent(id636));
      var vn636 = Number((dep636.deploymentConfig || {}).versionNumber || 0);
      try { props_().setProperty(SL_DEPLOYMENT_PROP_636, id636); } catch (eS636) {}
      return { deploymentId: id636, versionNumber: vn636 };
    } catch (eV636) {
      if (erroApiDesativada636_(eV636)) { var err636 = new Error('APPS_SCRIPT_API_DISABLED'); err636.apiDesativada636 = true; throw err636; }
      // 404 e afins: tenta o proximo candidato / a lista.
    }
  }
  var lista636;
  try {
    lista636 = scriptApi_('GET', 'projects/' + encodeURIComponent(scriptId) + '/deployments');
  } catch (eL636) {
    if (erroApiDesativada636_(eL636)) { var errL636 = new Error('APPS_SCRIPT_API_DISABLED'); errL636.apiDesativada636 = true; throw errL636; }
    throw eL636;
  }
  var deps636 = (lista636 && lista636.deployments) || [];
  var web636 = deps636.filter(function (d636) {
    return (d636.entryPoints || []).some(function (ep636) { return ep636.entryPointType === 'WEB_APP'; });
  });
  var head636 = null, melhor636 = null;
  web636.forEach(function (d636) {
    var vnD636 = Number((d636.deploymentConfig || {}).versionNumber || 0);
    if (!vnD636) head636 = d636;
    if (!melhor636 || vnD636 > Number((melhor636.deploymentConfig || {}).versionNumber || 0)) melhor636 = d636;
  });
  var escolhido636 = head636 || melhor636;
  if (!escolhido636) throw new Error('Não localizei a implantação do dashboard.');
  var idEsc636 = String(escolhido636.deploymentId || '');
  try { props_().setProperty(SL_DEPLOYMENT_PROP_636, idEsc636); } catch (eS636b) {}
  return { deploymentId: idEsc636, versionNumber: Number((escolhido636.deploymentConfig || {}).versionNumber || 0) };
}

/**
 * 653: fingerprint canônico do loader (mesmo canon 215/553 do
 * atualizador). A troca direta de pin só muda o número do pin —
 * quando o loader muda de geração (ex.: 652, stub novo), quem
 * sobe pelo caminho direto fica com o loader velho e os handlers
 * novos nunca existem no projeto. Detectar a divergência aqui
 * permite rotear a troca pelo atualizador hospedado, que regrava
 * o loader aprovado.
 */
function canon653_(v) {
  if (Array.isArray(v)) return v.map(canon653_);
  if (v && typeof v === 'object') { var o = {}; Object.keys(v).sort().forEach(function (k) { o[k] = canon653_(v[k]); }); return o; }
  return v;
}
function sha256653_(s) {
  var d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8);
  return d.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}
function fingerprintLoader653_(files) {
  var code = '', man = '';
  (files || []).forEach(function (f) { if (f.name === 'Code') code = f.source || ''; if (f.name === 'appsscript') man = f.source || ''; });
  if (!code || !man) return '';
  code = code.replace(/\r\n/g, '\n').replace(/var LOADER_PIN = \d+;/, 'var LOADER_PIN = __MASK553_PIN__;').replace(/\s+$/, '') + '\n';
  try {
    var m = JSON.parse(man);
    ((m.dependencies && m.dependencies.libraries) || []).forEach(function (l) { if (l.userSymbol === 'SLCore') { l.version = '__MASK553_PIN__'; l.libraryId = '__MASK553_LIB__'; } });
    m.oauthScopes = (m.oauthScopes || []).slice().sort();
    if (m.webapp) { m.webapp.access = '__MASK553_ACCESS__'; m.webapp.executeAs = '__MASK553_EXEC__'; }
    man = JSON.stringify(canon653_(m));
  } catch (e653) { return ''; }
  return sha256653_(code + '\n' + man);
}
/** 653: o loader gravado diverge do fingerprint do manifesto? */
function loaderDivergente653_(scriptId, man) {
  var alvo653 = String((man && man.loaderFingerprint) || '');
  if (!/^[0-9a-f]{64}$/.test(alvo653)) return false;
  try {
    var conteudo653 = scriptApi_('GET', 'projects/' + encodeURIComponent(scriptId) + '/content');
    var fp653 = fingerprintLoader653_((conteudo653 && conteudo653.files) || []);
    return !!fp653 && fp653 !== alvo653;
  } catch (e653) {
    // Sem API não dá para ler o loader: o atualizador decide (ele
    // regrava o loader quando a geração é antiga e genuína).
    if (erroApiDesativada636_(e653)) return true;
    return false;
  }
}

function registrarAuto600_(registro) {
  try { props_().setProperty(AUTO600_ULTIMO_PROP_, JSON.stringify(registro)); } catch (eR600) {}
}

function trocarPin600_(scriptId, deploymentId, pinNovo) {
  // 636: a implantacao e resolvida e validada ANTES de gravar o
  // conteudo — antes a leitura vinha depois do PUT e um 404 no id
  // do contexto de gatilho derrubava a troca ja gravada.
  var resolvido636 = resolverDeployment600_636_(scriptId);
  var depId636 = resolvido636.deploymentId;
  var versaoImplantacao = resolvido636.versionNumber;
  var conteudo = scriptApi_('GET', 'projects/' + encodeURIComponent(scriptId) + '/content');
  var files = (conteudo && conteudo.files) || [];
  var achouManifesto = false, achouPin = false;
  files.forEach(function (f) {
    if (f.name === 'appsscript' && f.type === 'JSON') {
      var man = JSON.parse(f.source);
      var libs = (man.dependencies && man.dependencies.libraries) || [];
      libs.forEach(function (l) { if (l.userSymbol === 'SLCore') { l.version = String(pinNovo); achouPin = true; } });
      if (achouPin) { f.source = JSON.stringify(man, null, 2); achouManifesto = true; }
    }
    if (f.name === 'Code' && /var LOADER_PIN = \d+;/.test(f.source)) {
      f.source = f.source.replace(/var LOADER_PIN = \d+;/, 'var LOADER_PIN = ' + pinNovo + ';');
    }
  });
  if (!achouManifesto) throw new Error('Não localizei a biblioteca SLCore no manifesto do projeto.');
  scriptApi_('PUT', 'projects/' + encodeURIComponent(scriptId) + '/content', { files: files });
  var resultado = { versionado: versaoImplantacao > 0, versaoAnterior: versaoImplantacao, versaoNova: versaoImplantacao, deploymentId: depId636 };
  if (versaoImplantacao > 0) {
    var v = scriptApi_('POST', 'projects/' + encodeURIComponent(scriptId) + '/versions', {});
    var novaVersao = Number(v.versionNumber || 0);
    if (!novaVersao) throw new Error('Não consegui criar a versão do projeto para a atualização.');
    var depAtual636 = scriptApi_('GET', 'projects/' + encodeURIComponent(scriptId) + '/deployments/' + encodeURIComponent(depId636));
    var cfg636 = (depAtual636 && depAtual636.deploymentConfig) || {};
    scriptApi_('PUT', 'projects/' + encodeURIComponent(scriptId) + '/deployments/' + encodeURIComponent(depId636), {
      deploymentConfig: { scriptId: scriptId, versionNumber: novaVersao, manifestFileName: cfg636.manifestFileName || 'appsscript', description: cfg636.description || 'Satoshi Ledger' }
    });
    resultado.versaoNova = novaVersao;
  }
  return resultado;
}

function conferirSaude600_(scriptId, pinEsperado, versaoEsperada) {
  // 636: propagacao pode passar de 1 min (543/548) — a conferencia
  // antiga desistia em ~34s e revertia atualizacoes boas.
  var esperas = [0, 5, 10, 15, 20, 30, 45];
  var pinOkDesde636 = 0;
  for (var i = 0; i < esperas.length; i++) {
    if (esperas[i]) { try { Utilities.sleep(esperas[i] * 1000); } catch (eS600) {} }
    try {
      var conteudo = scriptApi_('GET', 'projects/' + encodeURIComponent(scriptId) + '/content');
      var files = (conteudo && conteudo.files) || [];
      var pinLido = 0;
      files.forEach(function (f) {
        if (f.name === 'appsscript') { try { var man = JSON.parse(f.source); ((man.dependencies && man.dependencies.libraries) || []).forEach(function (l) { if (l.userSymbol === 'SLCore') pinLido = Number(l.version || 0); }); } catch (eM600) {} }
      });
      if (pinLido !== pinEsperado) continue;
      if (!pinOkDesde636) pinOkDesde636 = Date.now();
      var depSaude636 = '';
      try { depSaude636 = String(props_().getProperty(SL_DEPLOYMENT_PROP_636) || ''); } catch (eD636) {}
      var url = depSaude636 ? ('https://script.google.com/macros/s/' + depSaude636 + '/exec') : dashboardUrl563_();
      if (!url) return true;
      try {
        var resp = UrlFetchApp.fetch(url + '?satoshiVersion=1&t=' + Date.now(), { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'Cache-Control': 'no-cache' } });
        var j = JSON.parse(resp.getContentText());
        if (j && j.ok && String(j.version || '') === String(versaoEsperada)) return true;
      } catch (eV636) {}
      // Pin gravado e estavel ha 30s+ com a sonda de versao
      // inconclusiva: o conteudo servido e a fonte da verdade.
      if (Date.now() - pinOkDesde636 >= 30000) return true;
    } catch (eC600) {
      if (erroApiDesativada636_(eC600)) return conferirSaudeViaVersao636_(versaoEsperada);
    }
  }
  return false;
}

/** 636: saude sem API (fallback): so a sonda de versao servida. */
function conferirSaudeViaVersao636_(versaoEsperada) {
  var esperas636 = [0, 5, 10, 15, 20, 30, 45];
  var dep636 = '';
  try { dep636 = String(props_().getProperty(SL_DEPLOYMENT_PROP_636) || ''); } catch (eD636) {}
  var url636 = dep636 ? ('https://script.google.com/macros/s/' + dep636 + '/exec') : dashboardUrl563_();
  if (!url636) return false;
  for (var i636 = 0; i636 < esperas636.length; i636++) {
    if (esperas636[i636]) { try { Utilities.sleep(esperas636[i636] * 1000); } catch (eS636) {} }
    try {
      var resp636 = UrlFetchApp.fetch(url636 + '?satoshiVersion=1&t=' + Date.now(), { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'Cache-Control': 'no-cache' } });
      var j636 = JSON.parse(resp636.getContentText());
      if (j636 && j636.ok && String(j636.version || '') === String(versaoEsperada)) return true;
    } catch (eV636) {}
  }
  return false;
}

/**
 * 637: troca de pin pelo atualizador hospedado quando a Apps
 * Script API esta desativada no projeto do usuario (projeto GCP
 * padrao). O atualizador roda como o usuario que acessa
 * (USER_ACCESSING) no GCP do mantenedor, onde a API esta ligada —
 * o mesmo caminho do "Atualizar agora", sem clique: o token do
 * proprio projeto autentica a chamada e o atualizador so aceita
 * trocar para o pin aprovado do manifesto, com backup, conferencia
 * e volta automatica do lado dele.
 */
var ULTIMAS_TENTATIVAS_UPD655_ = [];
function trocarViaAtualizador637_(scriptId, dePin, rollback637) {
  ULTIMAS_TENTATIVAS_UPD655_ = [];
  // 655: primeiro o transporte por token (implantacao
  // USER_DEPLOYING do atualizador); o POST USER_ACCESSING antigo
  // fica como segunda tentativa para projetos ja autorizados.
  var depHint637 = '';
  try { depHint637 = String(props_().getProperty(SL_DEPLOYMENT_PROP_636) || ''); } catch (eH637) {}
  var erros655 = [];
  if (typeof UPGRADE_TOKEN_URL_655 !== 'undefined' && UPGRADE_TOKEN_URL_655 && UPGRADE_TOKEN_URL_655.indexOf('__UPGRADE') !== 0) {
    try {
      var resp655 = UrlFetchApp.fetch(UPGRADE_TOKEN_URL_655 + '?mode=autoSwapToken655', {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify({ scriptId: scriptId, deploymentId: depHint637, dePin: dePin, rollback: rollback637 === true, token: ScriptApp.getOAuthToken() }),
        muteHttpExceptions: true
      });
      var code655 = resp655.getResponseCode();
      var j655 = null;
      try { j655 = JSON.parse(resp655.getContentText()); } catch (eJ655) {}
      if (code655 >= 200 && code655 < 300 && j655) {
        if (Array.isArray(j655.tentativasCota655)) ULTIMAS_TENTATIVAS_UPD655_ = j655.tentativasCota655;
        if (!j655.ok) throw new Error(String(j655.motivo || 'atualizador recusou a troca'));
        return j655;
      }
      erros655.push('transporte-token respondeu ' + code655);
    } catch (eT655) {
      if (eT655 && eT655.message && String(eT655.message).indexOf('transporte-token') !== 0 && String(eT655.message).indexOf('atualizador recusou') !== 0) throw eT655;
      erros655.push(detalhe655_(eT655));
    }
  }
  var resp637 = UrlFetchApp.fetch(UPGRADE_HOSTED_URL_ + '?mode=autoSwap636', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ scriptId: scriptId, deploymentId: depHint637, dePin: dePin, rollback: rollback637 === true }),
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true
  });
  var code637 = resp637.getResponseCode();
  var j637 = null;
  try { j637 = JSON.parse(resp637.getContentText()); } catch (eJ637) {}
  if (code637 < 200 || code637 >= 300 || !j637) throw new Error('atualizador respondeu ' + code637 + (erros655.length ? ' (' + erros655.join('; ') + ')' : ''));
  if (Array.isArray(j637.tentativasCota655)) ULTIMAS_TENTATIVAS_UPD655_ = j637.tentativasCota655;
  if (!j637.ok) throw new Error(String(j637.motivo || 'atualizador recusou a troca'));
  return j637;
}

function atualizarAutomaticoNoturno600() {
  return executarAtualizacaoAutomatica640_('madrugada');
}

/**
 * 640: verificacao leve a cada 15 min (decisao do Eduardo: correcao
 * critica nao espera a madrugada). Sem versao nova, nao grava nada
 * — so o fetch do manifesto (com cache de 120s). Com versao nova,
 * roda o mesmo nucleo da madrugada (backup, troca, saude, volta
 * automatica). Falha recente para a mesma versao aguarda 60 min
 * antes de tentar de novo pelo intervalo; a madrugada tenta sempre.
 */
function verificarAtualizacao640() {
  try {
    if (!autoUpdate508_()) return { ok: false, motivo: 'desligado' };
    var m640 = migrado562_();
    if (!m640.migrado) return { ok: false, motivo: 'classico' };
    var man640 = manifestoUpgrade495_();
    if (!man640 || !man640.version) return { ok: false, motivo: 'sem-manifesto' };
    if (compararVersoes_(String(man640.version), APP.VERSION) <= 0) return atualizarLoader653_(m640, man640);
    var pinAlvo640 = Number(man640.libraryVersion || 0);
    if (!pinAlvo640 || pinAlvo640 <= m640.pin) return atualizarLoader653_(m640, man640);
    try {
      var ult640 = lerAuto600_().ultimo;
      if (ult640 && ult640.ok === false && String(ult640.para || '') === String(man640.version)) {
        var idade640 = Date.now() - Date.parse(String(ult640.quando || ''));
        if (idade640 >= 0 && idade640 < 60 * 60 * 1000) return { ok: false, motivo: 'aguardando-retry' };
      }
    } catch (eT640) {}
    return executarAtualizacaoAutomatica640_('intervalo');
  } catch (eV640) {
    return { ok: false, motivo: String(eV640 && eV640.message || eV640) };
  }
}

/**
 * 653: pin já atual, loader de geração antiga — regrava o loader
 * pelo atualizador (a troca direta de pin nunca o atualizou).
 * Falha recente aguarda 60 min; sem versão nova a faixa de falha
 * não aparece (a versão instalada continua íntegra).
 */
function atualizarLoader653_(m653, man653) {
  try {
    var scriptId653 = (typeof SL_CTX !== 'undefined' && SL_CTX && SL_CTX.scriptId) ? String(SL_CTX.scriptId) : ScriptApp.getScriptId();
    if (!scriptId653) return { ok: true, motivo: 'sem-novidade' };
    if (!loaderDivergente653_(scriptId653, man653)) return { ok: true, motivo: 'sem-novidade' };
    try {
      var ult653 = lerAuto600_().ultimo;
      if (ult653 && ult653.ok === false && String(ult653.para || '') === String(man653.version)) {
        var idade653 = Date.now() - Date.parse(String(ult653.quando || ''));
        if (idade653 >= 0 && idade653 < 60 * 60 * 1000) return { ok: false, motivo: 'aguardando-retry' };
      }
    } catch (e653a) {}
    var lock653 = LockService.getScriptLock();
    if (!lock653.tryLock(10000)) return { ok: false, motivo: 'ocupado' };
    // 655: a regravacao do carregador tambem entra no registro
    // detalhado (antes so o AUTO600_ULTIMO sabia dela).
    var tent653 = iniciarTentativa655_('intervalo', APP.VERSION, String(man653.version));
    etapa655_(tent653, 'loader', true, 'carregador de geracao anterior');
    emitirEtapasCota655_(tent653);
    try {
      var r653b = trocarViaAtualizador637_(scriptId653, m653.pin, false);
      emitirEtapasCotaUpd655_(tent653, ULTIMAS_TENTATIVAS_UPD655_);
      if (r653b.deploymentId) { try { props_().setProperty(SL_DEPLOYMENT_PROP_636, String(r653b.deploymentId)); } catch (e653b) {} }
      etapa655_(tent653, 'loader-refresh', true, 'carregador regravado na geracao atual');
      concluirTentativa655_(tent653, true, 'loader-atualizado');
      return { ok: true, motivo: 'loader-atualizado' };
    } catch (e653c) {
      emitirEtapasCotaUpd655_(tent653, ULTIMAS_TENTATIVAS_UPD655_);
      etapa655_(tent653, 'loader-refresh', false, e653c);
      concluirTentativa655_(tent653, false, 'loader-refresh-falhou: ' + detalhe655_(e653c));
      return { ok: false, motivo: 'loader-refresh-falhou' };
    } finally { try { lock653.releaseLock(); } catch (e653d) {} }
  } catch (e653e) {
    return { ok: true, motivo: 'sem-novidade' };
  }
}

function executarAtualizacaoAutomatica640_(origem640) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return { ok: false, motivo: 'ocupado' };
  var tent655 = null;
  try {
    if (!autoUpdate508_()) return { ok: false, motivo: 'desligado' };
    var m562 = migrado562_();
    if (!m562.migrado) return { ok: false, motivo: 'classico' };
    var man = manifestoUpgrade495_();
    if (!man || !man.version) {
      tent655 = iniciarTentativa655_(origem640, APP.VERSION, '');
      etapa655_(tent655, 'manifesto', false, 'sem-manifesto');
      concluirTentativa655_(tent655, false, 'sem-manifesto');
      return { ok: false, motivo: 'sem-manifesto' };
    }
    if (compararVersoes_(String(man.version), APP.VERSION) <= 0) return { ok: true, motivo: 'atualizado' };
    var pinAlvo = Number(man.libraryVersion || 0);
    if (!pinAlvo || pinAlvo <= m562.pin) return { ok: true, motivo: 'atualizado' };
    tent655 = iniciarTentativa655_(origem640, APP.VERSION, String(man.version));
    TENTATIVAS_API655_ = [];
    etapa655_(tent655, 'manifesto', true, 'versao nova ' + String(man.version) + ' (pin ' + pinAlvo + ')');
    var scriptId = (typeof SL_CTX !== 'undefined' && SL_CTX && SL_CTX.scriptId) ? String(SL_CTX.scriptId) : ScriptApp.getScriptId();
    if (!scriptId) {
      etapa655_(tent655, 'implantacao', false, 'sem-implantacao');
      concluirTentativa655_(tent655, false, 'sem-implantacao');
      return { ok: false, motivo: 'sem-implantacao' };
    }
    try { backupDiario_(); etapa655_(tent655, 'backup', true, 'backup de seguranca concluido'); } catch (eBk600) {
      etapa655_(tent655, 'backup', false, eBk600);
      concluirTentativa655_(tent655, false, 'backup-falhou: ' + detalhe655_(eBk600));
      return { ok: false, motivo: 'backup-falhou' };
    }
    var troca = null;
    var viaAtualizador637 = false;
    try {
      // 653: loader de geração antiga vai pelo atualizador (ele
      // regrava o loader aprovado); a troca direta só muda o pin
      // e deixaria os handlers novos sem stub no projeto.
      var divergente653 = loaderDivergente653_(scriptId, man);
      var fezViaAtualizador653 = false;
      if (divergente653) {
        etapa655_(tent655, 'loader', true, 'loader de geracao anterior; troca pelo atualizador');
        try {
          var r653 = trocarViaAtualizador637_(scriptId, m562.pin, false);
          viaAtualizador637 = true;
          fezViaAtualizador653 = true;
          troca = { versaoAnterior: Number(r653.versaoAnterior || 0), deploymentId: String(r653.deploymentId || '') };
          if (troca.deploymentId) { try { props_().setProperty(SL_DEPLOYMENT_PROP_636, troca.deploymentId); } catch (eP653) {} }
          emitirEtapasCotaUpd655_(tent655, ULTIMAS_TENTATIVAS_UPD655_);
          etapa655_(tent655, 'troca-atualizador', true, 'pin ' + m562.pin + ' -> ' + pinAlvo);
        } catch (e653) {
          emitirEtapasCotaUpd655_(tent655, ULTIMAS_TENTATIVAS_UPD655_);
          etapa655_(tent655, 'troca-atualizador', false, e653);
          fezViaAtualizador653 = false;
        }
      }
      if (!fezViaAtualizador653) {
        try {
          troca = trocarPin600_(scriptId, '', pinAlvo);
          emitirEtapasCota655_(tent655);
          etapa655_(tent655, 'troca-direta', true, 'pin ' + m562.pin + ' -> ' + pinAlvo);
        } catch (eDir637) {
          emitirEtapasCota655_(tent655);
          // 655: QUALQUER falha da troca direta cai para o
          // atualizador hospedado (antes so a API desativada
          // caia; um 403/400/429 direto virava falha definitiva
          // com texto generico, sem nunca tentar o outro caminho).
          etapa655_(tent655, 'troca-direta', false, eDir637);
          var r637 = trocarViaAtualizador637_(scriptId, m562.pin, false);
          viaAtualizador637 = true;
          troca = { versaoAnterior: Number(r637.versaoAnterior || 0), deploymentId: String(r637.deploymentId || '') };
          if (troca.deploymentId) { try { props_().setProperty(SL_DEPLOYMENT_PROP_636, troca.deploymentId); } catch (eP637) {} }
          emitirEtapasCotaUpd655_(tent655, ULTIMAS_TENTATIVAS_UPD655_);
          etapa655_(tent655, 'troca-atualizador', true, 'pin ' + m562.pin + ' -> ' + pinAlvo);
        }
      }
      if (!conferirSaude600_(scriptId, pinAlvo, String(man.version))) {
        etapa655_(tent655, 'conferencia', false, 'versao nova nao confirmou a abertura');
        throw new Error('A conferência pós-atualização não confirmou a versão nova.');
      }
      etapa655_(tent655, 'conferencia', true, 'versao ' + String(man.version) + ' confirmada');
      // 655: subiu pela troca direta com loader de geracao
      // anterior — a troca direta so muda o pin e o corpo do
      // loader continua antigo (handlers novos sem stub, classe
      // do 652). Regravar o carregador agora, na mesma
      // tentativa; se o transporte falhar, a versao ja subiu e
      // a proxima verificacao tenta de novo (atualizarLoader653_).
      if (divergente653 && !fezViaAtualizador653) {
        try {
          var rRef655 = trocarViaAtualizador637_(scriptId, pinAlvo, false);
          if (rRef655 && rRef655.deploymentId) { try { props_().setProperty(SL_DEPLOYMENT_PROP_636, String(rRef655.deploymentId)); } catch (ePRef655) {} }
          emitirEtapasCotaUpd655_(tent655, ULTIMAS_TENTATIVAS_UPD655_);
          etapa655_(tent655, 'loader-refresh', true, 'carregador regravado na geracao atual');
        } catch (eRef655) {
          emitirEtapasCotaUpd655_(tent655, ULTIMAS_TENTATIVAS_UPD655_);
          etapa655_(tent655, 'loader-refresh', false, eRef655);
        }
      }
    } catch (eT600) {
      etapa655_(tent655, 'troca', false, eT600);
      var rollbackOk636 = false;
      try { trocarPin600_(scriptId, '', m562.pin); rollbackOk636 = true; emitirEtapasCota655_(tent655); etapa655_(tent655, 'volta', true, 'volta direta para o pin ' + m562.pin); } catch (eRb600) { emitirEtapasCota655_(tent655); etapa655_(tent655, 'volta', false, eRb600); }
      if (!rollbackOk636) {
        try { trocarViaAtualizador637_(scriptId, pinAlvo, true); rollbackOk636 = true; emitirEtapasCotaUpd655_(tent655, ULTIMAS_TENTATIVAS_UPD655_); etapa655_(tent655, 'volta-atualizador', true, 'volta pelo atualizador'); } catch (eRb637) { emitirEtapasCotaUpd655_(tent655, ULTIMAS_TENTATIVAS_UPD655_); etapa655_(tent655, 'volta-atualizador', false, eRb637); }
      }
      concluirTentativa655_(tent655, false, 'revertido: ' + detalhe655_(eT600));
      return { ok: false, motivo: 'revertido' };
    }
    try {
      props_().setProperty(AUTO600_PREV_PROP_, JSON.stringify({ dePin: m562.pin, paraPin: pinAlvo, deVersao: APP.VERSION, paraVersao: String(man.version), versaoImplantacaoAnterior: troca ? troca.versaoAnterior : 0, quando: new Date().toISOString() }));
      props_().deleteProperty('UPGRADE_SNOOZE_UNTIL'); props_().deleteProperty('UPGRADE_SNOOZE_VERSION'); props_().deleteProperty('UPGRADE_SNOOZE_PIN');
      props_().deleteProperty('sl_auto_falha_adiada_636');
    } catch (eP600) {}
    concluirTentativa655_(tent655, true, viaAtualizador637 ? 'via-atualizador' : 'via-direta');
    try { CacheService.getScriptCache().remove(chaveCache597_('upgrade_check_218_' + APP.VERSION)); } catch (eCC600) {}
    return { ok: true, de: APP.VERSION, para: String(man.version) };
  } finally { try { lock.releaseLock(); } catch (eF600) {} }
}

function desfazerAutoUpdate600() {
  exigirDonoWeb_();
  var prevRaw = props_().getProperty(AUTO600_PREV_PROP_);
  if (!prevRaw) throw new Error('Não há atualização automática para desfazer.');
  var prev = JSON.parse(prevRaw);
  var scriptId = (typeof SL_CTX !== 'undefined' && SL_CTX && SL_CTX.scriptId) ? String(SL_CTX.scriptId) : ScriptApp.getScriptId();
  if (!scriptId) throw new Error('Não localizei esta implantação.');
  try {
    trocarPin600_(scriptId, '', Number(prev.dePin));
  } catch (eDir637) {
    // 655: qualquer falha direta tenta o atualizador.
    trocarViaAtualizador637_(scriptId, Number(prev.paraPin || 0), true);
  }
  if (!conferirSaude600_(scriptId, Number(prev.dePin), String(prev.deVersao || ''))) throw new Error('A volta para a versão anterior não foi confirmada; tente de novo em instantes.');
  try { props_().deleteProperty(AUTO600_PREV_PROP_); } catch (eD600) {}
  registrarAuto600_({ ok: true, de: String(prev.paraVersao || ''), para: String(prev.deVersao || ''), quando: new Date().toISOString(), motivo: 'desfeito-pelo-usuario' });
  return { ok: true, versao: String(prev.deVersao || '') };
}

function setUpgradeAlerts(enabled) {
  exigirDonoWeb_();
  var props = props_();
  if (enabled === true) {
    props.deleteProperty(UPGRADE_ALERTS_PROP_);
    // 635: religar os alertas limpa o Adiar 24h — a faixa volta na
    // hora se houver versão nova.
    props.deleteProperty('sl_upgrade_adiada_633');
    props.deleteProperty('UPGRADE_SNOOZE_UNTIL');
    props.deleteProperty('UPGRADE_SNOOZE_VERSION');
    props.deleteProperty('UPGRADE_SNOOZE_PIN');
  } else {
    props.setProperty(UPGRADE_ALERTS_PROP_, '1');
  }
  // O verificarUpgrade cacheia o estado dos alertas junto do
  // resultado; invalida para a próxima leitura já vir atualizada.
  try { CacheService.getScriptCache().remove(chaveCache597_('upgrade_check_218_' + APP.VERSION)); } catch (eC221) {}
  return { ok: true, alertasAtivos: enabled === true };
}

/** 222: requisição da Apps Script API como objeto (fetch ou fetchAll). */
function scriptApiRequest222_(method, path, payload, comCota655) {
  var req = {
    url: 'https://script.googleapis.com/v1/' + path,
    method: method,
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true
  };
  // 655 rota sem cota: o cabecalho so entra na reserva (apos
  // SERVICE_DISABLED), nunca na primeira tentativa.
  if (comCota655 === true && quotaConfigurada655_()) req.headers['X-Goog-User-Project'] = UPGRADE_QUOTA_PROJECT_655;
  if (payload !== undefined) req.payload = JSON.stringify(payload);
  return req;
}

/** 655 rota sem cota: projeto de cota do mantenedor configurado no build? */
function quotaConfigurada655_() {
  return typeof UPGRADE_QUOTA_PROJECT_655 !== 'undefined' && !!UPGRADE_QUOTA_PROJECT_655 && UPGRADE_QUOTA_PROJECT_655.indexOf('__UPGRADE') !== 0;
}

/** 655 rota sem cota: tentativas de API da execucao (para as etapas do log). */
var TENTATIVAS_API655_ = [];
function registrarTentativaApi655_(rota, classe, code) {
  try {
    TENTATIVAS_API655_.push({ rota: String(rota || ''), classe: String(classe || ''), code: Number(code || 0) });
    if (TENTATIVAS_API655_.length > 40) TENTATIVAS_API655_ = TENTATIVAS_API655_.slice(TENTATIVAS_API655_.length - 40);
  } catch (eT655) {}
}

/** 655 rota sem cota: classifica a resposta da Apps Script API pelo corpo. */
function classificarRespostaApi655_(resp) {
  var code = 0, text = '';
  try { code = resp.getResponseCode(); text = resp.getContentText(); } catch (eC655) {}
  if (code >= 200 && code < 300) return { classe: 'ok', code: code, msg: '', projeto: '' };
  var status = '', reason = '', msg = text;
  try {
    var err655 = (JSON.parse(text) || {}).error || {};
    status = String(err655.status || ''); msg = String(err655.message || text);
    var det655 = err655.details || [];
    for (var i655 = 0; i655 < det655.length; i655++) { if (det655[i655] && det655[i655].reason) { reason = String(det655[i655].reason); break; } }
  } catch (eP655) {}
  var corpo655 = (status + ' ' + reason + ' ' + msg).toUpperCase();
  var pm655 = msg.match(/project\s+(\d+)/i);
  var projeto655 = pm655 ? pm655[1] : '';
  if (corpo655.indexOf('USER_PROJECT_DENIED') >= 0 || /quota project|serviceusage|permission to use (the )?project/i.test(msg)) return { classe: 'cota-negada', code: code, msg: msg, projeto: projeto655 };
  if (code === 403 && (corpo655.indexOf('SERVICE_DISABLED') >= 0 || /has not been used in project|it is disabled|API has not been used/i.test(msg))) return { classe: 'api-desativada', code: code, msg: msg, projeto: projeto655 };
  return { classe: 'erro', code: code, msg: msg, projeto: projeto655 };
}

/**
 * 655 rota sem cota: fetch da Apps Script API na ordem certa.
 * 1) SEM o cabecalho (projeto do proprio usuario). 2) Somente se
 * a resposta for SERVICE_DISABLED, repete COM o cabecalho do
 * mantenedor. Se a reserva for negada (USER_PROJECT_DENIED) ou
 * falhar, devolve a resposta primaria (API desativada) marcada
 * com cotaNegada655 — o cabecalho nunca piora o resultado.
 */
function fetchApi655_(method, path, payload, respInicial655) {
  var resp655 = respInicial655 || null;
  if (!resp655) {
    var reqSem655 = scriptApiRequest222_(method, path, payload, false);
    resp655 = UrlFetchApp.fetch(reqSem655.url, reqSem655);
  }
  var clsSem655 = classificarRespostaApi655_(resp655);
  registrarTentativaApi655_('sem-cota', clsSem655.classe, clsSem655.code);
  if (clsSem655.classe !== 'api-desativada' || !quotaConfigurada655_()) return resp655;
  var reqCom655 = scriptApiRequest222_(method, path, payload, true);
  var respCom655 = UrlFetchApp.fetch(reqCom655.url, reqCom655);
  var clsCom655 = classificarRespostaApi655_(respCom655);
  registrarTentativaApi655_('com-cota', clsCom655.classe, clsCom655.code);
  if (clsCom655.classe === 'ok') return respCom655;
  try { resp655.cotaNegada655 = clsCom655.classe === 'cota-negada'; resp655.cotaClasse655 = clsCom655.classe; } catch (eM655) {}
  return resp655;
}

/** 222: interpreta a resposta da Apps Script API (mesmos erros de scriptApi_). */
function scriptApiParse222_(resp) {
  var code = resp.getResponseCode();
  var text = resp.getContentText();
  if (code < 200 || code >= 300) {
    var cls655 = classificarRespostaApi655_(resp);
    if (cls655.classe === 'api-desativada') {
      var errDes655 = new Error('APPS_SCRIPT_API_DISABLED|' + (cls655.projeto || '') + '|' + cls655.msg + (resp.cotaNegada655 ? ' [cota do mantenedor negada: USER_PROJECT_DENIED]' : ''));
      errDes655.cotaNegada655 = resp.cotaNegada655 === true;
      throw errDes655;
    }
    if (cls655.classe === 'cota-negada') {
      var errCota655 = new Error('COTA_NEGADA655|' + cls655.msg);
      errCota655.cotaNegada655 = true;
      throw errCota655;
    }
    throw new Error('Apps Script API ' + code + ': ' + cls655.msg);
  }
  return text ? JSON.parse(text) : {};
}

function scriptApi_(method, path, payload) {
  return scriptApiParse222_(fetchApi655_(method, path, payload));
}

/**
 * 655 rota sem cota: transforma as tentativas de API registradas
 * em etapas do log (sem-cota primeiro; com-cota so quando a
 * reserva foi tentada) e limpa o registro.
 */
function emitirEtapasCota655_(tent) {
  if (!tent) { TENTATIVAS_API655_ = []; return; }
  var sem655 = TENTATIVAS_API655_.filter(function (t655) { return t655.rota === 'sem-cota'; });
  var com655 = TENTATIVAS_API655_.filter(function (t655) { return t655.rota === 'com-cota'; });
  TENTATIVAS_API655_ = [];
  if (sem655.length) {
    var semOk655 = sem655.filter(function (t655) { return t655.classe === 'ok'; }).length;
    var semDes655 = sem655.filter(function (t655) { return t655.classe === 'api-desativada'; }).length;
    var detSem655 = semDes655
      ? 'Apps Script API desativada no projeto do usuário (SERVICE_DISABLED), sem projeto de cota'
      : 'chamadas no projeto do próprio usuário, sem projeto de cota (' + semOk655 + ' ok)';
    etapa655_(tent, 'api-sem-cota', semDes655 === 0, detSem655);
  }
  if (com655.length) {
    var comOk655 = com655.some(function (t655) { return t655.classe === 'ok'; });
    var comNeg655 = com655.some(function (t655) { return t655.classe === 'cota-negada'; });
    var detCom655 = comOk655
      ? 'reserva com o projeto de cota do mantenedor concluiu a chamada'
      : (comNeg655 ? 'reserva com o projeto de cota do mantenedor negada (USER_PROJECT_DENIED); vale o motivo primário' : 'reserva com o projeto de cota do mantenedor não concluiu; vale o motivo primário');
    etapa655_(tent, 'api-com-cota', comOk655, detCom655);
  }
}

/** 655 rota sem cota: etapas a partir das tentativas devolvidas pelo atualizador. */
function emitirEtapasCotaUpd655_(tent, tentativasUpd655) {
  if (!tent || !Array.isArray(tentativasUpd655) || !tentativasUpd655.length) return;
  var semU655 = tentativasUpd655.filter(function (t655) { return t655.rota === 'sem-cota'; });
  var comU655 = tentativasUpd655.filter(function (t655) { return t655.rota === 'com-cota'; });
  if (semU655.length) {
    var semDesU655 = semU655.some(function (t655) { return t655.classe === 'api-desativada'; });
    etapa655_(tent, 'api-sem-cota', !semDesU655, semDesU655 ? 'atualizador: Apps Script API desativada no projeto do usuário (SERVICE_DISABLED), sem projeto de cota' : 'atualizador: chamadas no projeto do próprio usuário, sem projeto de cota');
  }
  if (comU655.length) {
    var comOkU655 = comU655.some(function (t655) { return t655.classe === 'ok'; });
    var comNegU655 = comU655.some(function (t655) { return t655.classe === 'cota-negada'; });
    etapa655_(tent, 'api-com-cota', comOkU655, comOkU655 ? 'atualizador: reserva com o projeto de cota do mantenedor concluiu a chamada' : (comNegU655 ? 'atualizador: reserva com o projeto de cota do mantenedor negada (USER_PROJECT_DENIED); vale o motivo primário' : 'atualizador: reserva com o projeto de cota do mantenedor não concluiu; vale o motivo primário'));
  }
}

function deploymentIdAtual_() {
  // 500: implantação HEAD devolve URL /dev em getService().getUrl() —
  // a regex antiga (só /exec) retornava '' e o cartão de ativação
  // sumia em produção (HEAD), embora aparecesse em teste (versionada).
  try {
    var url = ScriptApp.getService().getUrl() || '';
    var id500 = deploymentIdDeUrl497_(url);
    if (id500) return id500;
    var m = url.match(/\/macros\/s\/([A-Za-z0-9_-]+)\/exec/);
    return m ? m[1] : '';
  } catch (e) { return ''; }
}

/* =====================================================================
 * 199 — Alerta de compartilhamento (dashboard publicado além do dono)
 *
 * O risco principal é o DEPLOYMENT do web app: se "Quem pode acessar"
 * não estiver em "Somente eu" (MYSELF), outras contas (ANYONE/DOMAIN)
 * ou até visitantes sem login (ANYONE_ANONYMOUS) alcançam a URL.
 * Detecção em camadas, sem exigir Google Cloud do usuário comum:
 *   1) Apps Script API (projects.deployments) — autoritativa quando a
 *      API está habilitada no projeto GCP associado; devolve access e
 *      executeAs do deployment atual.
 *   2) Probe anônimo (UrlFetchApp sem credenciais para a própria URL
 *      com ?satoshiProbe=199): o marcador só responde sem login em
 *      ANYONE_ANONYMOUS. Sem a API, ANYONE (qualquer conta Google
 *      logada) não é distinguível de MYSELF por probe — nesse caso o
 *      estado é "não confirmado" e a aba Segurança orienta conferir.
 *   3) DriveApp (secundário): planilha e projeto Apps Script com
 *      acesso além do dono (link aberto ou pessoas nomeadas, incluindo
 *      herança de pasta compartilhada).
 * A guarda exigirDonoWeb_() continua bloqueando os DADOS para quem
 * não é o dono mesmo com deployment amplo; o alerta existe porque a
 * publicação ampla é o risco que o usuário precisa corrigir.
 * ===================================================================== */

function emailUsuarioDrive_(u) {
  try { return String(u && u.getEmail ? (u.getEmail() || '') : '').trim().toLowerCase(); } catch (e) { return ''; }
}

/** Conta pessoas com acesso além do dono (editores/leitores nomeados). */
function contarPessoasDrive_(file, donoEmail) {
  var vistos = {};
  var editores = 0, leitores = 0;
  function contar(lista, ehEditor) {
    (lista || []).forEach(function (u) {
      var em = emailUsuarioDrive_(u);
      if (!em || em === donoEmail || vistos[em]) return;
      vistos[em] = true;
      if (ehEditor) editores++; else leitores++;
    });
  }
  try { contar(file.getEditors(), true); } catch (e) {}
  try { contar(file.getViewers(), false); } catch (e) {}
  return { editores: editores, leitores: leitores, total: editores + leitores };
}

/** Risco Drive puro: link/domínio aberto ou qualquer pessoa além do dono. */
function riscoDrive_(access, totalPessoas) {
  return String(access || '') !== 'PRIVATE' || Number(totalPessoas || 0) > 0;
}

/**
 * Status de compartilhamento de um arquivo/pasta do Drive, incluindo
 * herança: uma pasta-mãe compartilhada expõe o arquivo mesmo com o
 * arquivo em PRIVATE. Sobe até 5 níveis de pastas.
 */
function statusDriveItem_(file, rotulo) {
  var dono = '';
  try { dono = emailUsuarioDrive_(file.getOwner()); } catch (e) {}
  var access = '', permission = '', erro = '';
  try { access = String(file.getSharingAccess() || ''); } catch (eA) { erro = eA.message; }
  try { permission = String(file.getSharingPermission() || ''); } catch (eP) {}
  var pessoas = contarPessoasDrive_(file, dono);
  var risco = riscoDrive_(access, pessoas.total);
  var herdadoDe = '';
  var atual = file;
  for (var nivel = 0; nivel < 5 && !risco; nivel++) {
    var pai = null;
    try { var it = atual.getParents(); if (it && it.hasNext()) pai = it.next(); } catch (ePar) {}
    if (!pai) break;
    var pAccess = '', pPessoas = { total: 0 };
    try { pAccess = String(pai.getSharingAccess() || ''); } catch (ePA) {}
    try { pPessoas = contarPessoasDrive_(pai, dono); } catch (ePP) {}
    if (riscoDrive_(pAccess, pPessoas.total)) {
      risco = true;
      herdadoDe = 'pasta compartilhada';
      if (!access || access === 'PRIVATE') access = pAccess;
      pessoas = { editores: pessoas.editores + pPessoas.editores, leitores: pessoas.leitores + pPessoas.leitores, total: pessoas.total + pPessoas.total };
      break;
    }
    atual = pai;
  }
  var url = '';
  try { url = String(file.getUrl() || ''); } catch (eU) {}
  // 210: o botão de correção abre a PASTA onde o arquivo está (não o
  // arquivo), para o dono mexer no compartilhamento pelas propriedades
  // do Drive. Sem pasta legível, cai para o Meu Drive.
  var pastaUrl = 'https://drive.google.com/drive/my-drive', pastaNome = '', nomeArquivo = '';
  try { nomeArquivo = String(file.getName() || ''); } catch (eN) {}
  try {
    var pais210 = file.getParents();
    if (pais210 && pais210.hasNext()) {
      var pasta210 = pais210.next();
      pastaUrl = 'https://drive.google.com/drive/folders/' + pasta210.getId();
      try { pastaNome = String(pasta210.getName() || ''); } catch (ePN) {}
    }
  } catch (ePasta) {}
  return {
    rotulo: rotulo, access: access || 'DESCONHECIDO', permission: permission,
    editores: pessoas.editores, leitores: pessoas.leitores, pessoas: pessoas.total,
    // 201: sem leitura do acesso não há confirmação — a tela não pode
    // mostrar "Restrito" sobre um erro de leitura.
    confirmado: !erro && !!access,
    risco: risco, herdadoDe: herdadoDe, url: url, erro: erro,
    nomeArquivo: nomeArquivo, pastaUrl: pastaUrl, pastaNome: pastaNome
  };
}

/** 213: identidade do projeto HOSPEDEIRO (loader), não da biblioteca. */
function hostScriptId213_() {
  try { if (typeof SL_CTX !== 'undefined' && SL_CTX && SL_CTX.scriptId) return String(SL_CTX.scriptId); } catch (e) {}
  try { return String(ScriptApp.getScriptId() || ''); } catch (e2) { return ''; }
}
function hostDeploymentId213_() {
  try { if (typeof SL_CTX !== 'undefined' && SL_CTX && SL_CTX.deploymentId) return String(SL_CTX.deploymentId); } catch (e) {}
  return deploymentIdAtual_();
}
function hostServiceUrl213_() {
  var depId = hostDeploymentId213_();
  if (depId) return 'https://script.google.com/macros/s/' + depId + '/exec';
  try { return String(ScriptApp.getService().getUrl() || ''); } catch (e) { return ''; }
}
function normalizarUrlDeployment213_(u) {
  var idUrl = deploymentIdDeUrl497_(u);
  if (idUrl) return 'id:' + idUrl.toLowerCase();
  return String(u || '').split('?')[0].replace(/\/+$/, '').toLowerCase();
}

/** 497: extrai o deploymentId de uma URL /macros/s/<id>/exec|dev. */
function deploymentIdDeUrl497_(u) {
  var m = String(u || '').match(/\/macros\/s\/([A-Za-z0-9_-]+)\/(?:exec|dev)\b/);
  return m ? m[1] : '';
}

/** 497: URL bruta de qualquer entryPoint (mesmo sem access). */
function urlBrutaDeployment497_(dep) {
  var eps = (dep && dep.entryPoints) || [];
  for (var i = 0; i < eps.length; i++) {
    var ep = eps[i] || {};
    var cfg = ep.entryPointConfig || {};
    var url = String((cfg.webApp && cfg.webApp.url) || (ep.webApp && ep.webApp.url) || cfg.url || ep.url || '');
    if (url) return url;
  }
  var cfgDep = (dep && dep.deploymentConfig) || {};
  return String((cfgDep.webApp && cfgDep.webApp.url) || cfgDep.url || '');
}

/** 219: extrai access/executeAs/url de TODOS os formatos da API:
 * entryPoints[].entryPointConfig.webApp (formato real atual),
 * entryPoints[].webApp (direto), entryPointConfig plano e
 * deploymentConfig/webApp no nível do deployment. Também devolve
 * versão/updateTime da implantação (a confirmação manual é amarrada
 * a essa versão — mudar a implantação invalida a confirmação). */
function webAppConfigDoDeployment_(dep) {
  if (!dep) return null;
  var cfgDep = dep.deploymentConfig || {};
  var versao = Number(cfgDep.versionNumber || dep.versionNumber || 0) || 0;
  var atualizadoEm = String(dep.updateTime || cfgDep.updateTime || '');
  function montar(w, cfg) {
    w = w || {}; cfg = cfg || {};
    var wc = w.entryPointConfig || {};
    var access = String(w.access || wc.access || cfg.access || '');
    var url = String(w.url || wc.url || cfg.url || '');
    if (!access && !url) return null;
    return { access: access, executeAs: String(w.executeAs || wc.executeAs || cfg.executeAs || ''), url: url, versionNumber: versao, updateTime: atualizadoEm };
  }
  var eps = dep.entryPoints || [];
  for (var i = 0; i < eps.length; i++) {
    var ep = eps[i] || {};
    var cfg = ep.entryPointConfig || {};
    var r = montar(cfg.webApp, cfg) || montar(ep.webApp, cfg);
    if (r && r.access) return r;
    if (r && !r.access) { var r2 = montar(ep.webApp, ep.webApp && ep.webApp.entryPointConfig); if (r2 && r2.access) return r2; }
    if (r) return r;
  }
  return montar(dep.webApp, cfgDep) || montar(cfgDep.webApp, cfgDep) || montar(null, cfgDep);
}

/**
 * Acesso do deployment atual pela Apps Script API. Sem a API
 * habilitada no projeto GCP associado, devolve ok:false com o motivo
 * (o probe anônimo cobre o caso mais grave, ANYONE_ANONYMOUS).
 */
function resultadoApi219_(cfg, id) {
  return { ok: true, access: cfg.access, executeAs: cfg.executeAs, deploymentId: id, versionNumber: cfg.versionNumber || 0, updateTime: cfg.updateTime || '' };
}

/** 222: interpreta a resposta do GET direto do deployment (fetch ou fetchAll). */
function deploymentDiretoDeResposta222_(resp) {
  try {
    var cfg = webAppConfigDoDeployment_(scriptApiParse222_(resp));
    if (cfg) {
      var meta = { versionNumber: cfg.versionNumber || 0, updateTime: cfg.updateTime || '' };
      if (cfg.access) return { cfg: cfg, meta: meta };
      return { erroDireto: 'sem-access-no-deployment', meta: meta };
    }
    return { erroDireto: 'sem-access-no-deployment', meta: { versionNumber: 0, updateTime: '' } };
  } catch (eDireto) {
    return { erroDireto: String(eDireto && eDireto.message || eDireto || ''), meta: { versionNumber: 0, updateTime: '' } };
  }
}

/**
 * 219/222: lista paginada de deployments; casa SOMENTE o deployment
 * atual (ID exato ou URL exata) e guarda versão/updateTime mesmo sem
 * access. Só roda quando o GET direto não devolveu o access.
 */
function deploymentAccessLista222_(scriptId, depId, serviceUrl, erroDireto, meta219) {
  meta219 = meta219 || { versionNumber: 0, updateTime: '' };
  // 497: o ID da URL é chave de casamento tão forte quanto o depId
  // (HEAD: getService pode devolver /dev, a lista devolve /exec).
  var idAlvo = depId || deploymentIdDeUrl497_(serviceUrl);
  var diag = { paginas: 0, deps: 0, idCasou: false };
  try {
    var pageToken = '';
    for (var pagina = 0; pagina < 40; pagina++) {
      var lista = scriptApi_('GET', 'projects/' + encodeURIComponent(scriptId) + '/deployments?pageSize=50' + (pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : ''));
      diag.paginas++;
      var deps = (lista && lista.deployments) || [];
      diag.deps += deps.length;
      for (var i = 0; i < deps.length; i++) {
        var idDep = String(deps[i].deploymentId || '');
        var urlDep = urlBrutaDeployment497_(deps[i]);
        var idUrlDep = deploymentIdDeUrl497_(urlDep);
        // 497: casa pelo ID bruto ANTES de exigir webAppConfig — a
        // lista pode omitir entryPoints/access (caso HEAD do Eduardo:
        // a API respondia mas o casamento nunca acontecia).
        var casou = (idAlvo && (idDep === idAlvo || idUrlDep === idAlvo)) ||
          (serviceUrl && urlDep && normalizarUrlDeployment213_(urlDep) === normalizarUrlDeployment213_(serviceUrl));
        if (!casou) continue;
        diag.idCasou = true;
        var c = webAppConfigDoDeployment_(deps[i]);
        if (c) {
          meta219 = { versionNumber: c.versionNumber || 0, updateTime: c.updateTime || '' };
          if (c.access) return resultadoApi219_(c, idDep || idAlvo);
        }
        // Casou mas a lista não trouxe o access: GET direto por ID.
        var idGet = idDep || idUrlDep || idAlvo;
        if (idGet) {
          var direto = deploymentDiretoDeResposta222_(fetchApi655_('GET', 'projects/' + encodeURIComponent(scriptId) + '/deployments/' + encodeURIComponent(idGet)));
          if (direto.meta) meta219 = direto.meta;
          if (direto.cfg) return resultadoApi219_(direto.cfg, idGet);
          erroDireto = direto.erroDireto || erroDireto;
        }
      }
      pageToken = String((lista && lista.nextPageToken) || '');
      if (!pageToken) break;
    }
    var detalhe497 = (String(erroDireto || '') + ' [paginas=' + diag.paginas + ' deps=' + diag.deps + ' idCasou=' + (diag.idCasou ? 'sim' : 'nao') + ']').slice(0, 160);
    return { ok: false, motivo: 'sem-deployment-webapp', detalhe: detalhe497, versionNumber: meta219.versionNumber, updateTime: meta219.updateTime };
  } catch (eApi) {
    var msg = String(eApi && eApi.message || eApi || '');
    if (msg.indexOf('APPS_SCRIPT_API_DISABLED') === 0) return { ok: false, motivo: 'api-desativada', versionNumber: meta219.versionNumber, updateTime: meta219.updateTime };
    return { ok: false, motivo: 'api-erro', detalhe: msg.slice(0, 160), versionNumber: meta219.versionNumber, updateTime: meta219.updateTime };
  }
}

function deploymentAccessApi_() {
  var scriptId = hostScriptId213_();
  if (!scriptId) return { ok: false, motivo: 'sem-script-id' };
  var depId = hostDeploymentId213_();
  var serviceUrl = hostServiceUrl213_();
  if (!depId) depId = deploymentIdDeUrl497_(serviceUrl); // 497: GET direto pelo ID da URL
  var erroDireto = '';
  var meta219 = { versionNumber: 0, updateTime: '' };
  if (depId) {
    var direto = deploymentDiretoDeResposta222_(fetchApi655_('GET', 'projects/' + encodeURIComponent(scriptId) + '/deployments/' + encodeURIComponent(depId)));
    meta219 = direto.meta || meta219;
    if (direto.cfg) return resultadoApi219_(direto.cfg, depId);
    erroDireto = direto.erroDireto || '';
  }
  return deploymentAccessLista222_(scriptId, depId, serviceUrl, erroDireto, meta219);
}

/**
 * Probe anônimo: busca a própria URL sem credenciais. Só o marcador
 * do doGet(?satoshiProbe=199) prova acesso sem login; página de
 * login do Google ou qualquer outro conteúdo = não anônimo.
 */
/** 222: requisição do probe anônimo como objeto (fetch ou fetchAll). */
function probeRequest222_() {
  var url = hostServiceUrl213_();
  if (!url) return null;
  var probeUrl = url + (url.indexOf('?') >= 0 ? '&' : '?') + 'satoshiProbe=199&t=' + Date.now(); // 219: sem cache de redirect
  return {
    url: probeUrl, method: 'get', followRedirects: false, muteHttpExceptions: true,
    headers: { 'User-Agent': 'SatoshiLedgerSharingProbe/1.0' }
  };
}

/** 222: classifica a primeira resposta do probe (segue o redirect de conteúdo uma vez). */
function classificarProbe222_(resp) {
  var code = resp.getResponseCode();
  var headers = resp.getAllHeaders() || {};
  var location = String(headers.Location || headers.location || '');
  if (code >= 300 && code < 400 && location) {
    if (/accounts\.google\.com|ServiceLogin/i.test(location)) return { ok: true, anonimo: false, http: code, motivo: 'login' };
    // Redirect do Apps Script para o conteúdo (googleusercontent):
    // segue UMA vez, ainda sem credenciais.
    var resp2 = UrlFetchApp.fetch(location, { method: 'get', followRedirects: true, muteHttpExceptions: true, headers: { 'User-Agent': 'SatoshiLedgerSharingProbe/1.0' } });
    var texto2 = String(resp2.getContentText() || '');
    return { ok: true, anonimo: texto2.indexOf('SATOSHI_LEDGER_PROBE_OK') >= 0, http: resp2.getResponseCode(), motivo: 'redirect-conteudo' };
  }
  var texto = String(resp.getContentText() || '');
  return { ok: true, anonimo: texto.indexOf('SATOSHI_LEDGER_PROBE_OK') >= 0, http: code, motivo: 'direto' };
}

function probeAnonimoDeployment_() {
  var req = probeRequest222_();
  if (!req) return { ok: false, anonimo: false, motivo: 'sem-url' };
  try {
    return classificarProbe222_(UrlFetchApp.fetch(req.url, req));
  } catch (eProbe) {
    return { ok: false, anonimo: false, motivo: 'probe-erro', detalhe: String(eProbe && eProbe.message || eProbe || '').slice(0, 160) };
  }
}

/**
 * 222: API do deployment + probe anônimo EM PARALELO (fetchAll). Antes
 * as duas leituras rodavam em sequência (API ~0,9s + probe ~3s); em
 * paralelo o tempo vira o da leitura mais lenta. A lista paginada só
 * entra se o GET direto não trouxer o access. Qualquer falha do
 * fetchAll cai para o caminho sequencial conhecido.
 */
function deploymentEProbeParalelo222_() {
  var scriptId = hostScriptId213_();
  var depId = hostDeploymentId213_();
  var probeReq = probeRequest222_();
  if (scriptId && depId && probeReq) {
    try {
      var apiReq = scriptApiRequest222_('GET', 'projects/' + encodeURIComponent(scriptId) + '/deployments/' + encodeURIComponent(depId), undefined, false);
      var resps = UrlFetchApp.fetchAll([apiReq, probeReq]);
      if (!resps || resps.length < 2 || !resps[0] || !resps[1]) throw new Error('fetchAll sem as duas respostas');
      var probe;
      try { probe = classificarProbe222_(resps[1]); }
      catch (eProbePar) { probe = { ok: false, anonimo: false, motivo: 'probe-erro', detalhe: String(eProbePar && eProbePar.message || eProbePar || '').slice(0, 160) }; }
      // 655 rota sem cota: o fetchAll tentou sem cabecalho; se a
      // API estiver desativada, a reserva com cota roda em seguida.
      var respApi655 = fetchApi655_('GET', 'projects/' + encodeURIComponent(scriptId) + '/deployments/' + encodeURIComponent(depId), undefined, resps[0]);
      var direto = deploymentDiretoDeResposta222_(respApi655);
      var api = direto.cfg
        ? resultadoApi219_(direto.cfg, depId)
        : deploymentAccessLista222_(scriptId, depId, hostServiceUrl213_(), direto.erroDireto || '', direto.meta);
      return { api: api, probe: probe, modo: 'paralelo' };
    } catch (eParalelo) { /* cai para o sequencial abaixo */ }
  }
  return { api: deploymentAccessApi_(), probe: probeAnonimoDeployment_(), modo: 'sequencial' };
}

/** Classificação pura do deployment a partir da API, do probe e da confirmação manual. */
function classificarDeployment_(api, probe) {
  if (api && api.ok && api.access) {
    var amplo = api.access !== 'MYSELF';
    // 568: probe anonimo positivo e evidencia dura de acesso sem
    // login — se a API disser MYSELF nesse estado (leitura
    // velha/divergente), o risco prevalece: nunca falso seguro.
    var risco568 = amplo || !!(probe && probe.anonimo);
    return {
      access: api.access, executeAs: api.executeAs || '', fonte: 'api',
      confirmado: true, risco: risco568,
      anonimo: api.access === 'ANYONE_ANONYMOUS' || !!(probe && probe.anonimo)
    };
  }
  if (probe && probe.anonimo) {
    return { access: 'ANYONE_ANONYMOUS', executeAs: '', fonte: 'probe', confirmado: true, risco: true, anonimo: true };
  }
  return { access: '', executeAs: '', fonte: 'indisponivel', confirmado: false, risco: false, anonimo: false };
}

var SHARING_CACHE_KEY_ = 'SATOSHI_SHARING_STATUS_V5'; // 219: sem confirmação manual; API prevalece
// 597 (D-N2): as três chaves acima são bases — o uso é sempre via
// chaveCache597_(base), com o escopo do usuário. Sem escopo, no
// SLCore o status confirmado de um usuário podia ser servido a
// outro por até 600s (falso "Somente eu").
var SHARING_DEP_CACHE_KEY_222 = 'SATOSHI_SHARING_DEP_V1'; // 222: cache da parte deployment
var SHARING_PLAN_CACHE_KEY_222 = 'SATOSHI_SHARING_PLAN_V1'; // 222: cache da parte planilha
var SHARING_MONITOR_PROP_ = 'SHARING_MONITOR_DISABLED';

/** Monitoramento de compartilhamento ativo? (preferência persistida do dono) */
function sharingMonitorAtivo_() {
  try { return props_().getProperty(SHARING_MONITOR_PROP_) !== '1'; } catch (e) { return true; }
}

/**
 * Liga/desliga o monitoramento de compartilhamento. Desativar exige a
 * confirmação explícita 'RISCO_POR_MINHA_CONTA' (o dono assume o risco
 * na tela) — nenhum outro caminho desativa, e nada desativa em
 * silêncio. Reativar limpa a preferência e já devolve a verificação.
 */
function setSharingMonitor(enabled, confirmacao) {
  exigirDonoWeb_();
  var props = props_();
  if (enabled === true) {
    props.deleteProperty(SHARING_MONITOR_PROP_);
    // 635: religar o monitoramento limpa o Adiar 24h — a faixa volta
    // na hora se o risco ainda existir.
    props.deleteProperty('sl_share_adiada_633');
    try { CacheService.getScriptCache().remove(chaveCache597_(SHARING_CACHE_KEY_)); } catch (eC) {}
    try { CacheService.getScriptCache().remove(chaveCache597_(SHARING_DEP_CACHE_KEY_222)); } catch (eC222) {}
    try { CacheService.getScriptCache().remove(chaveCache597_(SHARING_PLAN_CACHE_KEY_222)); } catch (eC222b) {}
    return { ok: true, monitorAtivo: true, status: getSharingStatus(true) };
  }
  if (String(confirmacao || '') !== 'RISCO_POR_MINHA_CONTA') {
    throw new Error('Para desativar o monitoramento, confirme explicitamente que o risco de exposição é por sua conta e risco.');
  }
  props.setProperty(SHARING_MONITOR_PROP_, '1');
  try { CacheService.getScriptCache().remove(chaveCache597_(SHARING_CACHE_KEY_)); } catch (eC2) {}
  try { CacheService.getScriptCache().remove(chaveCache597_(SHARING_DEP_CACHE_KEY_222)); } catch (eC222c) {}
  try { CacheService.getScriptCache().remove(chaveCache597_(SHARING_PLAN_CACHE_KEY_222)); } catch (eC222d) {}
  return { ok: true, monitorAtivo: false, message: 'Monitoramento de compartilhamento desativado por sua conta e risco. Você pode reativar em Configurações → Notificações.' };
}

/** 222: parte "deployment" da verificação (API+probe em paralelo), com cache próprio. */
function parteDeployment222_(force) {
  var cache = CacheService.getScriptCache();
  if (force === true) {
    try { cache.remove(chaveCache597_(SHARING_DEP_CACHE_KEY_222)); } catch (eForceDep) {}
  } else {
    try {
      var hitDep = cache.get(chaveCache597_(SHARING_DEP_CACHE_KEY_222));
      if (hitDep) { var hitDepObj = JSON.parse(hitDep); hitDepObj.adiar633 = lerAdiarCompartilhamento633_(); return hitDepObj; }
    } catch (eCacheDep) {}
  }
  var t0 = Date.now();
  var par = deploymentEProbeParalelo222_();
  var api = par.api, probe = par.probe;
  var dep = classificarDeployment_(api, probe);
  var scriptId = hostScriptId213_();
  var res = {
    ok: true, monitorAtivo: true, parte: 'deployment',
    adiar633: lerAdiarCompartilhamento633_(),
    checkedAt: new Date().toISOString(),
    problema: dep.risco
      ? (dep.anonimo
        ? 'O dashboard está publicado para qualquer pessoa, mesmo sem login no Google.'
        : 'O dashboard está publicado para outras contas além da sua (acesso ' + dep.access + ').')
      : null,
    deployment: {
      access: dep.access, executeAs: dep.executeAs, fonte: dep.fonte,
      confirmado: dep.confirmado, risco: dep.risco, anonimo: dep.anonimo,
      deploymentVersion: Number(api && api.versionNumber || 0) || 0,
      apiMotivo: api && !api.ok ? (api.motivo || '') : '',
      apiDetalhe: api && !api.ok ? (api.detalhe || '') : '',
      probeHttp: probe && probe.http ? probe.http : 0,
      scriptId: scriptId, deploymentId: hostDeploymentId213_(),
      versoesProjeto: (function () { var v502 = contarVersoesProjeto236_(); var dv502 = Number(api && api.versionNumber || 0) || 0; if (v502 && v502.ok && api && api.ok && !dv502) { v502.modoHead = true; v502.alerta = false; v502.critico = false; } return v502; })(),
      updaterUrl: (typeof UPGRADE_HOSTED_URL_ !== 'undefined' ? UPGRADE_HOSTED_URL_ : ''),
      url: hostServiceUrl213_(),
      editorUrl: scriptId ? ('https://script.google.com/home/projects/' + scriptId + '/edit') : ''
    },
    tempos222: { totalMs: Date.now() - t0, modo: par.modo }
  };
  // 578: estado NAO confirmado (fonte indisponivel, falha transitoria
  // da API na primeira carga) nunca entra no cache de 600s — cachear
  // o transitorio fazia a faixa "nao foi possivel confirmar" persistir
  // ate o "Verificar de novo", inconsistente com o "Somente eu" da
  // leitura seguinte. Sem cache, a proxima abertura rele a API.
  if (dep.confirmado) { try { cache.put(chaveCache597_(SHARING_DEP_CACHE_KEY_222), JSON.stringify(res), 600); } catch (ePutDep) {} }
  return res;
}

/** 222: parte "planilha" da verificação (Drive), com cache próprio. */
function partePlanilha222_(force) {
  var cache = CacheService.getScriptCache();
  if (force === true) {
    try { cache.remove(chaveCache597_(SHARING_PLAN_CACHE_KEY_222)); } catch (eForcePlan) {}
  } else {
    try {
      var hitPlan = cache.get(chaveCache597_(SHARING_PLAN_CACHE_KEY_222));
      if (hitPlan) { var hitPlanObj = JSON.parse(hitPlan); hitPlanObj.adiar633 = lerAdiarCompartilhamento633_(); return hitPlanObj; }
    } catch (eCachePlan) {}
  }
  var t0 = Date.now();
  // 213: só Dashboard + Planilha. O projeto vinculado à planilha tem o
  // mesmo acesso dela — o card "Projeto Apps Script" duplicava a
  // planilha e foi removido.
  var planilha = null;
  try { planilha = statusDriveItem_(DriveApp.getFileById(getSpreadsheet_().getId()), 'Planilha'); } catch (ePl) { planilha = { rotulo: 'Planilha', risco: false, confirmado: false, erro: String(ePl && ePl.message || ePl || '') }; }
  var res = {
    ok: true, monitorAtivo: true, parte: 'planilha',
    adiar633: lerAdiarCompartilhamento633_(),
    checkedAt: new Date().toISOString(),
    problema: (planilha && planilha.risco) ? 'A planilha está compartilhada além de você.' : null,
    planilha: planilha,
    tempos222: { totalMs: Date.now() - t0, modo: 'drive' }
  };
  // 578: mesmo cuidado da parte deployment — planilha sem confirmacao
  // (erro transitorio do Drive) nao fica 600s no cache.
  if (planilha && planilha.confirmado && !planilha.erro) { try { cache.put(chaveCache597_(SHARING_PLAN_CACHE_KEY_222), JSON.stringify(res), 600); } catch (ePutPlan) {} }
  return res;
}

/**
 * Status de compartilhamento para o banner e a aba Segurança.
 * Cache de 10 min; `force` ignora o cache (botão "Verificar de novo").
 * 222: `parte` ('deployment' | 'planilha') devolve só aquela leitura —
 * o cliente dispara as duas em paralelo e cada card da aba Segurança
 * atualiza assim que a leitura dele chega, sem esperar a outra.
 * Sem `parte`, devolve o status completo (caminho legado/reativação).
 */
function getSharingStatus(force, parte) {
  exigirDonoWeb_();
  if (!sharingMonitorAtivo_()) {
    var scriptIdDes = hostScriptId213_();
    return {
      ok: true, monitorAtivo: false, checkedAt: new Date().toISOString(),
      risco: false, nivel: 'desativado', problemas: [],
      deployment: { access: '', executeAs: '', fonte: 'desativado', confirmado: false, risco: false, anonimo: false, apiMotivo: '', probeHttp: 0, url: hostServiceUrl213_(), editorUrl: scriptIdDes ? ('https://script.google.com/home/projects/' + scriptIdDes + '/edit') : '' },
      planilha: { rotulo: 'Planilha', access: '', permission: '', editores: 0, leitores: 0, pessoas: 0, risco: false, herdadoDe: '', url: '', erro: '', confirmado: false, desativado: true, nomeArquivo: '', pastaUrl: 'https://drive.google.com/drive/my-drive', pastaNome: '' },
      projeto: null
    };
  }
  if (parte === 'deployment') return parteDeployment222_(force === true);
  if (parte === 'planilha') return partePlanilha222_(force === true);
  var cache = CacheService.getScriptCache();
  if (force === true) {
    // 219: "Verificar de novo" ignora TODOS os caches (cliente já
    // força; aqui removemos o do servidor antes de reler a API).
    try { cache.remove(chaveCache597_(SHARING_CACHE_KEY_)); } catch (eForce) {}
  } else {
    try {
      var hit = cache.get(chaveCache597_(SHARING_CACHE_KEY_));
      if (hit) { var hitObj = JSON.parse(hit); hitObj.adiar633 = lerAdiarCompartilhamento633_(); return hitObj; }
    } catch (eCache) {}
  }
  var depParte = parteDeployment222_(force === true);
  var planParte = partePlanilha222_(force === true);
  var dep = depParte.deployment || {};
  var planilha = planParte.planilha;
  var problemas = [];
  if (depParte.problema) problemas.push(depParte.problema);
  if (planParte.problema) problemas.push(planParte.problema);
  var risco = problemas.length > 0;
  var res = {
    ok: true,
    monitorAtivo: true,
    adiar633: lerAdiarCompartilhamento633_(),
    checkedAt: new Date().toISOString(),
    risco: risco,
    nivel: risco ? 'critico' : ((dep.confirmado && planilha && planilha.confirmado) ? 'ok' : 'desconhecido'),
    problemas: problemas,
    deployment: dep,
    planilha: planilha,
    projeto: null,
    tempos222: { deploymentMs: depParte.tempos222 ? depParte.tempos222.totalMs : 0, planilhaMs: planParte.tempos222 ? planParte.tempos222.totalMs : 0, modo: depParte.tempos222 ? depParte.tempos222.modo : '' }
  };
  // 578: o status completo so cacheia estado confirmado (ok ou risco
  // confirmado); "desconhecido" transitorio nao congela por 600s.
  if (res.nivel !== 'desconhecido') { try { cache.put(chaveCache597_(SHARING_CACHE_KEY_), JSON.stringify(res), 600); } catch (ePut) {} }
  return res;
}

/** Backup de segurança do upgrade: não mexe nos backups diários; tenta a pasta Backup e alternativas. */
function backupSegurancaUpgrade_() {
  var ss = getSpreadsheet_();
  var zip = zipDoDia_(ss);
  var check = validarConteudoBackup_(zip);
  if (!check.ok) return { ok: false, erro: 'conteúdo inválido: ' + check.erro };
  var carimbo = agoraBackup_().replace(/[ \/:]/g, '-');
  var nome = 'Backup · ' + carimbo + ' (antes do upgrade).zip';
  var pastas = [];
  function add(p) { if (p) { try { if (!pastas.some(function (x) { return x.getId() === p.getId(); })) pastas.push(p); } catch (e) {} } }
  try { add(pastaBackup_()); } catch (e) {}
  try { var pais = DriveApp.getFileById(ss.getId()).getParents(); if (pais.hasNext()) add(pais.next()); } catch (e2) {}
  try { add(DriveApp.getRootFolder()); } catch (e3) {}
  var erros = [];
  for (var i = 0; i < pastas.length; i++) {
    try {
      var nomeUnico = nomeBackupUnico_(pastas[i], nome.replace(/\.zip$/, ''));
      var f = pastas[i].createFile(zip.setName(nomeUnico));
      return { ok: true, arquivo: nomeUnico, id: f.getId(), pasta: pastas[i].getName() };
    } catch (eF) { erros.push(pastas[i].getName() + ': ' + eF.message); }
  }
  return { ok: false, erro: erros.join(' | ') || 'nenhuma pasta gravável' };
}

/** Baixa o público, faz backup e aplica no projeto; tenta publicar a implantação /exec. */
function aplicarUpgrade() {
  exigirDonoWeb_();
  // 586: no modelo SLCore quem troca o pin é o atualizador
  // hospedado — o caminho clássico (gravar arquivos completos no
  // projeto) destruiria o loader. Recusa explícita; o cliente
  // abre o atualizador.
  try {
    if (migrado562_().migrado) return { ok: false, hosted586: true, message: 'Este dashboard usa o modelo SLCore: a atualização é feita pelo atualizador, sem gravar arquivos no seu projeto.' };
  } catch (e586) {}
  var check = verificarUpgrade();
  // 577: verificacao degradada nao vira "ja esta na ultima versao"
  // nem tenta baixar do GitHub fora do ar — devolve o motivo.
  if (!check.ok) {
    return { ok: false, degradado577: true, current: check.current, latest: check.latest, message: check.message || 'Não consegui verificar agora. Tente de novo em instantes.' };
  }
  if (!check.updateAvailable) {
    return { ok: true, alreadyLatest: true, current: check.current, latest: check.latest, message: 'Você já está na última versão (' + check.current + ').' };
  }

  var fontes = {};
  UPGRADE_FILES.forEach(function (f) {
    var src = publicRaw_(UPGRADE.SRC + f.remote);
    if (!src || src.length < 50) throw new Error('Arquivo público vazio: ' + f.remote);
    fontes[f.name] = src;
  });
  var versaoPublica = versionDe_(fontes.Code);
  if (!versaoPublica || compararVersoes_(versaoPublica, check.latest) !== 0) throw new Error('O Code.gs público não confere com a versão anunciada (' + check.latest + ').');
  if (!/<html[\s>]/i.test(fontes.Dashboard) || !/settingsModal/.test(fontes.Dashboard)) throw new Error('Dashboard.html público inválido.');
  try { JSON.parse(fontes.appsscript); } catch (e) { throw new Error('appsscript.json público inválido.'); }

  // O upgrade NÃO cria backup automático; a tela avisa para o usuário fazer
  // um backup manual antes. O backup diário continua independente.

  var id = ScriptApp.getScriptId();
  var current = scriptApi_('GET', 'projects/' + id + '/content');
  var mapa = {};
  (current.files || []).forEach(function (f) { mapa[f.name] = f; });
  UPGRADE_FILES.forEach(function (f) {
    mapa[f.name] = { name: f.name, type: f.type, source: fontes[f.name] };
  });
  var files = Object.keys(mapa).map(function (k) { return mapa[k]; });
  scriptApi_('PUT', 'projects/' + id + '/content', { files: files });

  var versionNumber = null, deploymentUpdated = false, deploymentError = '';
  try {
    var v = scriptApi_('POST', 'projects/' + id + '/versions', {});
    versionNumber = v.versionNumber || null;
  } catch (eVer) {
    deploymentError = 'Versão: ' + eVer.message;
  }

  var depId = deploymentIdAtual_();
  if (!depId) {
    deploymentError = (deploymentError ? deploymentError + ' · ' : '') + 'Não identifiquei a implantação /exec.';
  } else if (versionNumber) {
    try {
      var dep = scriptApi_('GET', 'projects/' + id + '/deployments/' + depId);
      var cfg = dep.deploymentConfig || {};
      scriptApi_('PUT', 'projects/' + id + '/deployments/' + depId, {
        deploymentConfig: {
          scriptId: id,
          versionNumber: Number(versionNumber),
          manifestFileName: 'appsscript',
          description: cfg.description || 'Satoshi Ledger'
        }
      });
      deploymentUpdated = true;
    } catch (eDep) {
      deploymentError = (deploymentError ? deploymentError + ' · ' : '') + 'Deploy: ' + eDep.message;
    }
  }

  return {
    ok: true,
    current: check.current,
    latest: versaoPublica,
    contentUpdated: true,
    versionNumber: versionNumber,
    deploymentUpdated: deploymentUpdated,
    message: 'Código atualizado de ' + check.current + ' para ' + versaoPublica + '.' +
      (deploymentUpdated ? ' Implantação publicada; recarregue a página.' : ' Mas a publicação automática falhou: ' + (deploymentError || 'erro desconhecido') + '. Reabra o app; se o manifest mudou, autorize e tente atualizar de novo.')
  };
}

/** Busca pastas para o seletor do dashboard, sem varrer a raiz inteira. */
function buscarPastasBackup(query) {
  exigirDonoWeb_();
  var auto = pastaBackup_();
  var vistos = {}, arr = [];
  function add(f, kind) {
    if (!f) return;
    try {
      var id = f.getId();
      if (vistos[id]) return;
      vistos[id] = true;
      arr.push({ id: id, name: f.getName(), url: f.getUrl(), kind: kind || 'busca' });
    } catch (e) {}
  }
  pastasBackupDisponiveis_(auto).forEach(function (p) {
    try { add(DriveApp.getFolderById(p.id), p.kind); } catch (e) {}
  });
  var q = String(query || '').trim();
  if (q) {
    try {
      var it = DriveApp.getFoldersByName(q);
      while (it.hasNext() && arr.length < 20) add(it.next(), 'busca');
    } catch (e2) {}
    try {
      var esc = q.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      var it2 = DriveApp.searchFolders("title contains '" + esc + "' and trashed = false");
      while (it2.hasNext() && arr.length < 20) add(it2.next(), 'busca');
    } catch (e3) {}
  }
  return { ok: true, folders: arr, automatico: { id: auto.getId(), name: auto.getName() } };
}

/** Resolve uma pasta por link/ID/nome (usado no seletor de diretório). */
function resolverPastaBackupInfo(valor) {
  exigirDonoWeb_();
  var f = resolverPastaBackup_(valor);
  return { ok: true, id: f.getId(), name: f.getName(), url: f.getUrl() };
}

/** Janela de verificação/restauração. */
function abrirBackup() {
  var lista = backupsDisponiveis_();
  var corte = new Date();
  corte.setDate(corte.getDate() - BACKUP.DIAS);
  var corteIso = Utilities.formatDate(corte, getTimeZone_(), 'yyyy-MM-dd');
  var hoje = hojeBackup_();

  var linhas = lista.map(function (b) {
    var kb = Math.round((b.tamanho || 0) / 1024);
    return '<tr>'
      + '<td style="padding:8px 10px;border-bottom:1px solid #eef2f7;font-weight:600">' + b.dia
      + (b.dia === hoje ? ' <span style="font-size:9px;color:#0f9d6e">hoje</span>' : '')
      + (b.tipo === 'seguranca' ? ' <span style="font-size:9px;color:#6b7280">segurança</span>' : (b.temporario ? ' <span style="font-size:9px;color:#b45309">anterior</span>' : ''))
      + ' <span style="font-size:9px;color:#8b98ab">' + escapeHtml_(b.hora || '') + '</span></td>'
      + '<td style="padding:8px 10px;border-bottom:1px solid #eef2f7;color:#6b7280;text-align:right">' + kb + ' KB</td>'
      + '<td style="padding:8px 10px;border-bottom:1px solid #eef2f7;text-align:right;white-space:nowrap">'
      + '<button onclick="validar(\'' + b.dia + '\',\'' + b.id + '\')" style="border:1px solid #e5e7eb;background:#fff;border-radius:8px;padding:5px 10px;font:inherit;font-size:11px;cursor:pointer;margin-right:6px">Validar</button>'
      + '<button onclick="restaurar(\'' + b.dia + '\',\'' + b.id + '\')" style="border:1px solid #e5e7eb;background:#fff;border-radius:8px;padding:5px 10px;font:inherit;font-size:11px;cursor:pointer">Restaurar</button>'
      + '</td></tr>';
  }).join('');

  var html = '<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:12px;color:#0f1720;padding:4px">'
    + '<div style="font-size:14px;font-weight:800">Backup e restauração</div>'
    + '<div style="font-size:10px;color:#6b7280;margin:4px 0 12px">Pasta <b>' + BACKUP.PASTA + '</b> · guarda ' + BACKUP.DIAS + ' dias · corte em ' + corteIso + '</div>'
    + (linhas
        ? '<table style="width:100%;border-collapse:collapse;font-size:11px"><tr>'
          + '<th style="text-align:left;padding:6px 10px;font-size:8px;letter-spacing:.6px;text-transform:uppercase;color:#8b98ab">Dia</th>'
          + '<th style="text-align:right;padding:6px 10px;font-size:8px;letter-spacing:.6px;text-transform:uppercase;color:#8b98ab">Tamanho</th>'
          + '<th></th></tr>' + linhas + '</table>'
        : '<div style="padding:14px;background:#fef2f2;border:1px solid #fbd5d5;border-radius:10px;color:#b42318">Nenhum backup na pasta.</div>')
    + '<div id="msg" style="margin-top:12px;font-size:11px;color:#6b7280"></div>'
    + '<div style="margin-top:14px;padding:10px 12px;background:#fffbeb;border:1px solid #fde68a;border-radius:10px;color:#92400e;line-height:1.55">'
    + 'Restaurar substitui os dados atuais. O sistema faz um backup do estado atual antes de aplicar.</div>'
    + '</div>'
    + '<script>'
    + 'function alvo(){return document.getElementById("msg");}'
    + 'function validar(dia,id){alvo().innerHTML="Conferindo "+dia+"…";'
    + 'google.script.run.withSuccessHandler(function(r){alvo().innerHTML=r.html;})'
    + '.withFailureHandler(function(e){alvo().innerHTML="Erro: "+e.message;})'
    + '.validarBackup(dia,id);}'
    + 'function restaurar(dia,id){if(!confirm("Restaurar o backup de "+dia+"? Todas as movimentações atuais serão substituídas. O sistema salva um backup antes."))return;'
    + 'alvo().innerHTML="Restaurando "+dia+"…";'
    + 'google.script.run.withSuccessHandler(function(r){alvo().innerHTML=r.mensagem;})'
    + '.withFailureHandler(function(e){alvo().innerHTML="Erro: "+e.message;})'
    + '.restaurarBackup(dia,id);}'
    + '<\/script>';

  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(520).setHeight(470), 'Backup');
}

/**
 * Restaura um dia. Antes, salva o estado atual.
 * Devolve {ok, mensagem}.
 */
/** Abas que o restore pode tocar. O resto nunca é sobrescrito. */
var RESTORE_ABAS = Object.freeze(['Aportes', 'Histórico Diário', 'Histórico Mensal', 'Moedas', 'IRPF', 'Aave Histórico', 'Aave Dívida', 'Execuções']);

/**
 * 644: prepara uma data do backup para regravar na planilha.
 * O backup guarda o instante em ISO UTC ("2026-12-07T03:00:00.000Z",
 * vindo do JSON.stringify do Date de getValues). A conversão do
 * Apps Script é assimétrica (provado em 2026-12-17 e remedido em
 * 2026-12-20 na bateria 658, planilha America/Los_Angeles):
 * setValues grava o serial da hora de parede do fuso da planilha,
 * mas getValues devolve o serial como instante UTC — gravar 19:00Z
 * relê 11:00Z, e o serial 45671.4583 (11:00) relê 11:00Z. Sem
 * compensação cada restore desloca os instantes em -offset do fuso
 * da planilha, acumulando até atravessar o dia civil (defeito
 * fiscal). A compensação pelo offset (644) faz o serial gravado ser
 * a hora UTC do instante do backup; a releitura devolve o instante
 * exato, idempotente em qualquer fuso, com milissegundos. Vale
 * para backups antigos (ISO UTC no dados.json) e para o rollback
 * (Date vindo de dadosDaPlanilha_). Células que não são data ISO
 * passam intactas.
 */
function reidratarData_(v, tzPlanilha) {
  if (v === null || v === undefined) return v;
  var d = null;
  if (Object.prototype.toString.call(v) === '[object Date]') {
    d = v;
  } else {
    var str = String(v);
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(str)) return v;
    d = new Date(str);
    if (isNaN(d.getTime())) return v;
  }
  // 644 (restaurado na bateria 658): a conversão Date↔serial do Apps
  // Script é assimétrica — setValues grava o serial da hora de parede
  // do fuso da PLANILHA, mas getValues devolve o serial como instante
  // UTC (medido ao vivo em 2026-12-20, planilha America/Los_Angeles:
  // gravar 19:00Z e reler devolve 11:00Z; serial 45671.4583 relê
  // 11:00Z). Sem compensação, cada restore desloca os instantes em
  // -offset do fuso da planilha (-8h em Los Angeles), acumulando até
  // atravessar o dia civil — defeito fiscal. Compensar pelo offset
  // faz o serial gravado ser a hora UTC do instante do backup, e a
  // releitura devolve o instante exato (idempotente em qualquer
  // fuso, com milissegundos preservados).
  var tz = tzPlanilha || Session.getScriptTimeZone();
  var alvo = d.getTime();
  var corrigido = new Date(alvo - offset644_(d, tz));
  var paredeCorrigida = paredeUtc644_(corrigido, tz);
  if (paredeCorrigida !== alvo) {
    corrigido = new Date(corrigido.getTime() + (alvo - paredeCorrigida));
  }
  return corrigido;
}

function paredeUtc644_(d, tz) {
  var p = Utilities.formatDate(d, tz, 'yyyy-MM-dd HH:mm:ss').split(/[- :]/);
  return Date.UTC(+p[0], +p[1] - 1, +p[2], +p[3], +p[4], +p[5]) + d.getMilliseconds();
}

function offset644_(d, tz) {
  return paredeUtc644_(d, tz) - d.getTime();
}

/**
 * Restaura um dia. Valida o zip antes, regrava as datas exatamente como estavam (644/658),
 * reaplica o formato e reconstrói os históricos.
 */
function arquivoBackupValido_(arquivo, pasta) {
  if (!arquivo) return false;
  try {
    var nome = String(arquivo.getName() || '');
    // Aceita backup automático e pontual, em qualquer pasta que o dono escolher.
    if (!/^Backup/i.test(nome) || !/\.zip$/i.test(nome)) return false;
    return true;
  } catch (e) { return false; }
}

/** Aplica as abas do backup (whitelist). Usado no restore e no rollback. */
function aplicarRestoreAbas_(ss, dados) {
  var restauradas = [], ignoradas = [];
  Object.keys(dados || {}).forEach(function (nomeAba) {
    if (RESTORE_ABAS.indexOf(nomeAba) < 0) { ignoradas.push(nomeAba); return; }
    var valores = dados[nomeAba] || [];
    var aba = ss.getSheetByName(nomeAba);
    if (!valores.length) {
      if (aba) aba.clear();
      restauradas.push(nomeAba + ' (vazia)');
      return;
    }
    if (!aba) aba = ss.insertSheet(nomeAba);
    var linhas = valores.length;
    var colunas = Math.max.apply(null, valores.map(function (l) { return l.length; }));
    if (aba.getMaxRows() < linhas) aba.insertRowsAfter(aba.getMaxRows(), linhas - aba.getMaxRows());
    if (aba.getMaxColumns() < colunas) aba.insertColumnsAfter(aba.getMaxColumns(), colunas - aba.getMaxColumns());
    aba.clear();
    var tzPlanilha644 = ss.getSpreadsheetTimeZone();
    aba.getRange(1, 1, linhas, colunas).setValues(valores.map(function (l) {
      var linha = l.slice();
      while (linha.length < colunas) linha.push('');
      return linha.map(function (celula) { return reidratarData_(celula, tzPlanilha644); });
    }));
    restauradas.push(nomeAba);
  });
  return { restauradas: restauradas, ignoradas: ignoradas };
}

/** Substitui as propriedades do app pelas do backup (ou restaura o rollback). */
function substituirPropsRestore_(novas, manterCredenciais) {
  var props = props_();
  var atuais = props.getProperties();
  var protegidas = /^(EMAIL_DESTINO|TELEGRAM_TOKEN|TELEGRAM_CHAT_ID|SPREADSHEET_ID|BACKUP_)/;
  Object.keys(atuais).forEach(function (k) {
    if (manterCredenciais && protegidas.test(k)) return;
    if (!(k in (novas || {}))) { try { props.deleteProperty(k); } catch (e) {} }
  });
  var n = 0;
  Object.keys(novas || {}).forEach(function (k) {
    if (/TOKEN|SECRET|SENHA/i.test(k)) return;
    if (manterCredenciais && protegidas.test(k)) return;
    try { props.setProperty(k, String(novas[k])); n++; } catch (e2) {}
  });
  return n;
}

function sanitizarRestoreOpId_(opId) {
  var id = String(opId || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80);
  return id || '';
}

function chaveStatusRestore_(opId) {
  return 'BACKUP_RESTORE_STATUS_' + sanitizarRestoreOpId_(opId);
}

function gravarStatusRestore_(opId, status) {
  var id = sanitizarRestoreOpId_(opId);
  if (!id) return;
  try {
    var registro = Object.assign({}, status || {}, {
      opId: id,
      atualizadoEm: new Date().toISOString()
    });
    props_().setProperty(chaveStatusRestore_(id), JSON.stringify(registro));
  } catch (eStatus) {}
}

function lerStatusRestore_(opId) {
  var id = sanitizarRestoreOpId_(opId);
  if (!id) return null;
  try {
    var raw = props_().getProperty(chaveStatusRestore_(id));
    return raw ? JSON.parse(raw) : null;
  } catch (eStatus) {
    return null;
  }
}

// 198: status de operação do ledger (salvar/editar/excluir/ajuste), no
// mesmo padrão do restore (179). Quando a resposta se perde no
// transporte (NetworkError/HTTP 0/timeout), o cliente consulta este
// status em vez de repetir a gravação às cegas — repetir com opId novo
// duplicava a compra e, com a linha deslocada por um deleteRow, a
// edição escrevia sobre a linha errada (apagando o ajuste).
function chaveStatusLedgerOp_(opId) {
  return 'LEDGER_OP_STATUS_' + sanitizarRestoreOpId_(opId);
}

function gravarStatusLedgerOp_(opId, status) {
  var id = sanitizarRestoreOpId_(opId);
  if (!id) return;
  try {
    var registro = Object.assign({}, status || {}, {
      opId: id,
      atualizadoEm: new Date().toISOString()
    });
    props_().setProperty(chaveStatusLedgerOp_(id), JSON.stringify(registro));
  } catch (eStatus) {}
  // Poda: status concluídos antigos não acumulam nas propriedades.
  try {
    var props = props_();
    var todas = props.getProperties();
    var limite = Date.now() - 86400000;
    Object.keys(todas).forEach(function (k) {
      if (k.indexOf('LEDGER_OP_STATUS_') !== 0 || k === chaveStatusLedgerOp_(id)) return;
      try {
        var reg = JSON.parse(todas[k]);
        if (reg && reg.estado !== 'executando' && Date.parse(reg.atualizadoEm || '') < limite) props.deleteProperty(k);
      } catch (eReg) { props.deleteProperty(k); }
    });
  } catch (ePoda) {}
}

function lerStatusLedgerOp_(opId) {
  var id = sanitizarRestoreOpId_(opId);
  if (!id) return null;
  try {
    var raw = props_().getProperty(chaveStatusLedgerOp_(id));
    return raw ? JSON.parse(raw) : null;
  } catch (eStatus) {
    return null;
  }
}

// 200: aquisição do lock do ledger com espera pelo status da operação.
// O duplo envio (clique repetido/retry) da mesma operação encontrava o
// lock ocupado pela primeira execução: waitLock(30000) estourava com
// "tempo limite do bloqueio" e a tela mostrava falha, embora a
// primeira execução tivesse gravado uma única vez. Agora quem chega
// depois ESPERA conferindo o status por opId: se a primeira concluir,
// devolve jaConcluida sem reexecutar; se recusar, propaga o motivo
// registrado; só executa quem realmente adquirir o lock, e marca
// 'executando' ao adquirir para o duplicado enxergar a operação em
// curso. Lock que não libera no orçamento vira LEDGER_OCUPADO — o
// cliente trata como transporte e confere pelo status, sem tela de
// falha.
function aguardarLockLedger_(opId, hash, tipo, orcamentoMs) {
  var id = sanitizarRestoreOpId_(opId);
  var lock = LockService.getScriptLock();
  var orcamento = Number(orcamentoMs) > 0 ? Number(orcamentoMs) : 150000;
  var limite = Date.now() + orcamento;
  var conferirStatus_ = function () {
    if (!id) return null;
    var st = lerStatusLedgerOp_(id);
    if (!st) return null;
    if (st.estado === 'ok') return st;
    if (st.estado === 'falha') throw new Error(st.mensagem || 'O servidor recusou a operação.');
    return null;
  };
  var jaConcluida = conferirStatus_();
  if (jaConcluida) return { lock: lock, adquirido: false, jaConcluida: jaConcluida };
  while (Date.now() < limite) {
    if (lock.tryLock(3000)) {
      var jaAposLock = conferirStatus_();
      if (jaAposLock) {
        lock.releaseLock();
        return { lock: lock, adquirido: false, jaConcluida: jaAposLock };
      }
      if (id) gravarStatusLedgerOp_(id, { estado: 'executando', hash: hash || '', tipo: tipo || 'ledger' });
      return { lock: lock, adquirido: true, jaConcluida: null };
    }
    var jaEsperando = conferirStatus_();
    if (jaEsperando) return { lock: lock, adquirido: false, jaConcluida: jaEsperando };
    Utilities.sleep(500);
  }
  var jaFinal = conferirStatus_();
  if (jaFinal) return { lock: lock, adquirido: false, jaConcluida: jaFinal };
  throw new Error('LEDGER_OCUPADO: o ledger está ocupado com outra gravação. Nada foi gravado nesta tentativa; a operação será conferida pelo status.');
}

// 200: posição em satoshis INTEIROS somados do que está GRAVADO em
// cada linha (Math.round por linha), na mesma ordem cronológica do
// calculatePosition_. Somar as quantidades em float e arredondar no
// fim derivava 1 sat quando um artefato sub-sat legado (delta gravado
// em float cheio, ex.: -0.0010000100000000002) empurrava a soma para
// além da fronteira de meio sat — a prévia mostrava 100.002 sats para
// um ajuste gravado de 100.001. Parcial Aave e ajuste de caixa não
// movem a posição comum; venda/ajuste negativo clampa em zero, igual
// ao calculatePosition_.
function posicaoSatsLedger_(contributions) {
  var ordenados = (contributions || []).slice().sort(cmpCronologico_(contributions || []));
  var sats = 0;
  ordenados.forEach(function (item) {
    if ((item.isAdjustment && !item.isCoinAdjustment) ||
        item.origin === CONTRIBUTION_ORIGIN.ADJUSTMENT ||
        normalizeOrigin_(item.origin) === CONTRIBUTION_ORIGIN.AAVE_PARTIAL ||
        normalizeOrigin_(item.origin) === CONTRIBUTION_ORIGIN.SUPPLY_IN) return;
    var qSats = Math.round(cleanNumber_(item.quantity) * 1e8);
    if (qSats > 0) sats += qSats;
    else if (qSats < 0) sats = Math.max(0, sats - Math.min(-qSats, sats));
  });
  return sats;
}

/**
 * Confirma uma operação do ledger pelo opId registrado no servidor.
 * 'ok' devolve o resumo gravado (linha/quantidade/mensagem); o cliente
 * recarrega os dados em vez de repetir a operação.
 */
function statusOperacaoLedger(opId) {
  exigirDonoWeb_();
  var id = sanitizarRestoreOpId_(opId);
  var status = lerStatusLedgerOp_(id);
  if (!status) {
    return {
      ok: false,
      estado: 'desconhecido',
      opId: id,
      mensagem: 'Ainda não há confirmação desta operação no servidor.'
    };
  }
  return status;
}

// Investidores conhecidos do ledger (linhas que não são ajustes): um
// destino fora desta lista numa EDIÇÃO é erro de digitação/seleção e
// bloqueia antes de qualquer escrita — nunca apaga nem move a linha
// para um investidor fantasma (198).
function investidoresConhecidos_(ledger) {
  var mapa = {};
  (ledger || []).forEach(function (c) {
    if (c.isAdjustment || c.isCoinAdjustment) return;
    var nome = String(c.investor || 'Principal').trim();
    if (nome) mapa[investorKey_(nome)] = nome;
  });
  return mapa;
}

function exigirInvestidorConhecido_(investor, ledger, contexto) {
  var mapa = investidoresConhecidos_(ledger);
  if (!Object.keys(mapa).length) return;
  if (!mapa[investorKey_(investor)]) {
    throw new Error('Investidor "' + investor + '" não reconhecido' + (contexto ? ' (' + contexto + ')' : '') + '. Selecione um investidor existente; nada foi gravado.');
  }
}

// Identidade da linha editada (198): a tela manda o retrato da linha
// que abriu; se a linha na planilha não é mais essa (deleteRow de
// outra operação deslocou as linhas), bloqueia sem escrever — escrever
// pelo número velho sobrescrevia a linha errada.
function conferirIdentidadeLinha_(item, expected) {
  if (!expected) return;
  if (!item) throw new Error('A movimentação mudou desde que a tela foi carregada. Recarregue e tente de novo; nada foi gravado.');
  var mismatch = false;
  if (expected.date && String(expected.date).slice(0, 10) !== String(item.date || '')) mismatch = true;
  if (expected.amountUsd !== undefined && expected.amountUsd !== null &&
      Math.abs(cleanNumber_(item.amountUsd) - cleanNumber_(expected.amountUsd)) > 0.01) mismatch = true;
  if (expected.quantity !== undefined && expected.quantity !== null &&
      Math.abs(cleanNumber_(item.quantity) - cleanNumber_(expected.quantity)) > 1e-9) mismatch = true;
  if (expected.investor !== undefined && expected.investor !== null &&
      investorKey_(item.investor || 'Principal') !== investorKey_(expected.investor)) mismatch = true;
  if (expected.origin !== undefined && expected.origin !== null &&
      normalizeOrigin_(item.origin) !== normalizeOrigin_(expected.origin)) mismatch = true;
  if (mismatch) throw new Error('A movimentação mudou desde que a tela foi carregada. Recarregue e tente de novo; nada foi gravado.');
}

// Referências fiscais guardadas por número de linha acompanham o
// deslocamento de um deleteRow (mesma regra da exclusão comum).
function deslocarReferenciasLinhaExcluida_(row) {
  var mapa = lerIrpfOverrides_();
  var novoMapa = {};
  Object.keys(mapa).forEach(function (chave) {
    var n = Number(chave);
    if (n === row) return;
    novoMapa[String(n > row ? n - 1 : n)] = mapa[chave];
  });
  salvarIrpfOverrides_(novoMapa);
  var ocultas = lerIrpfHidden_().filter(function (n) { return Number(n) !== row; })
    .map(function (n) { return Number(n) > row ? Number(n) - 1 : Number(n); });
  salvarIrpfHidden_(ocultas);
  var hmap = lerIrpfHiddenMap_();
  Object.keys(hmap).forEach(function (inv) {
    hmap[inv] = (hmap[inv] || []).filter(function (n) { return Number(n) !== row; })
      .map(function (n) { return Number(n) > row ? Number(n) - 1 : Number(n); });
  });
  salvarIrpfHiddenMap_(hmap);
  var marcadas = lerIrpfFlag_().filter(function (n) { return n !== row; })
    .map(function (n) { return n > row ? n - 1 : n; });
  salvarIrpfFlag_(marcadas);
}

/**
 * Confirma uma restauração pela operação registrada no servidor. É a fonte
 * usada quando a resposta do restore se perde no transporte (NetworkError /
 * HTTP 0): o cliente consulta este status em vez de declarar erro ou repetir
 * uma operação destrutiva já concluída (179).
 */
function statusRestauracao(opId) {
  exigirDonoWeb_();
  var id = sanitizarRestoreOpId_(opId);
  var status = lerStatusRestore_(id);
  if (!status) {
    return {
      ok: false,
      estado: 'desconhecido',
      opId: id,
      mensagem: 'Ainda não há confirmação desta restauração no servidor.'
    };
  }
  if (status.estado === 'ok') {
    try {
      var aba = getSpreadsheet_().getSheetByName(APP.SHEETS.CONTRIBUTIONS);
      var linhasAgora = aba ? aba.getLastRow() : 0;
      status.linhasAportesAgora = linhasAgora;
      status.conferidoAgora = Number(status.linhasAportesEsperadas || 0) > 0 &&
        linhasAgora === Number(status.linhasAportesEsperadas);
    } catch (eConferencia) {
      status.conferidoAgora = false;
    }
  }
  return status;
}

function restaurarBackup(dia, fileId, opId) {
  exigirDonoWeb_();
  var idOperacao = sanitizarRestoreOpId_(opId);
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    gravarStatusRestore_(idOperacao, {
      estado: 'executando',
      ok: false,
      dia: String(dia || '').slice(0, 10),
      fileId: String(fileId || ''),
      mensagem: 'Restauração em andamento.'
    });
    var resultado = restaurarBackup_(dia, fileId);
    var statusFinal = {
      estado: resultado && resultado.ok ? 'ok' : 'falha',
      ok: !!(resultado && resultado.ok),
      dia: String(dia || '').slice(0, 10),
      fileId: String(fileId || ''),
      mensagem: (resultado && resultado.mensagem) || '',
      linhasAportes: Number(resultado && resultado.linhasAportes || 0),
      linhasAportesEsperadas: Number(resultado && resultado.linhasAportesEsperadas || 0),
      abasRestauradas: Number(resultado && resultado.abasRestauradas || 0),
      propsAplicadas: Number(resultado && resultado.propsAplicadas || 0)
    };
    gravarStatusRestore_(idOperacao, statusFinal);
    return Object.assign({}, resultado || {}, {
      opId: idOperacao,
      estado: statusFinal.estado,
      linhasAportes: statusFinal.linhasAportes,
      linhasAportesEsperadas: statusFinal.linhasAportesEsperadas,
      abasRestauradas: statusFinal.abasRestauradas,
      propsAplicadas: statusFinal.propsAplicadas
    });
  } catch (eRestore) {
    gravarStatusRestore_(idOperacao, {
      estado: 'falha',
      ok: false,
      dia: String(dia || '').slice(0, 10),
      fileId: String(fileId || ''),
      mensagem: eRestore && eRestore.message ? eRestore.message : String(eRestore || 'Falha ao restaurar.')
    });
    throw eRestore;
  } finally {
    lock.releaseLock();
  }
}

function restaurarBackup_(dia, fileId) {
  dia = String(dia || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return { ok: false, mensagem: 'Dia inválido.' };

  var pasta = pastaBackup_();
  var alvo = null;
  if (fileId) {
    try { alvo = DriveApp.getFileById(String(fileId)); } catch (e) { alvo = null; }
    if (!alvo) return { ok: false, mensagem: 'O arquivo de backup indicado não foi encontrado. Nada foi alterado.' };
  }
  if (!alvo) {
    // 186: com nomes duplicados legados, vale o arquivo atualizado
    // mais recentemente — nunca o primeiro que o Drive devolver.
    var it = pasta.getFilesByName(BACKUP.PREFIXO + dia + '.zip');
    while (it.hasNext()) { var fN = it.next(); if (!alvo || fN.getLastUpdated().getTime() > alvo.getLastUpdated().getTime()) alvo = fN; }
  }
  if (!alvo) {
    var todos = pasta.getFiles(), candidato = null, candidatoAnterior = false;
    while (todos.hasNext()) {
      var fBusca = todos.next(), nBusca = fBusca.getName();
      if (nBusca.indexOf(BACKUP.PREFIXO) !== 0 || nBusca.indexOf(dia) < 0 || /\(antes de restaurar\)/.test(nBusca)) continue;
      var ehAnterior = /\(anterior /.test(nBusca);
      if (!candidato || (ehAnterior && !candidatoAnterior)) { candidato = fBusca; candidatoAnterior = ehAnterior; }
    }
    alvo = candidato;
  }
  if (!alvo) return { ok: false, mensagem: 'Backup de ' + dia + ' não encontrado.' };
  if (!arquivoBackupValido_(alvo, pasta)) {
    return { ok: false, mensagem: 'O arquivo indicado não é um backup do sistema na pasta Backup.' };
  }

  // 1) valida ANTES de mexer em qualquer coisa
  var checagem = validarBackup(dia, alvo.getId());
  if (!checagem || !checagem.ok) {
    return { ok: false, mensagem: 'Backup reprovado na validação — nada foi alterado. Veja o motivo em Validar.' };
  }

  var ss = getSpreadsheet_();

  // 2) segurança: salva o estado atual. Se não conseguir/validar, NÃO restaura.
  try {
    var carimbo = agoraBackup_().replace(/[ /:]/g, '-');
    var zipSeguranca = zipDoDia_(ss);
    var checkSeguranca = validarConteudoBackup_(zipSeguranca);
    if (!checkSeguranca.ok) return { ok: false, mensagem: 'Backup de segurança inválido (' + checkSeguranca.erro + '); nada foi alterado.' };
    pasta.createFile(zipSeguranca.setName(nomeBackupUnico_(pasta, BACKUP.PREFIXO + carimbo + ' (antes de restaurar)')));
  } catch (e) {
    return { ok: false, mensagem: 'Não foi possível criar o backup de segurança; nada foi alterado. ' + e.message };
  }

  // 3) lê o zip
  var arquivos;
  try {
    arquivos = Utilities.unzip(alvo.getBlob());
  } catch (e) {
    return { ok: false, mensagem: 'Não consegui abrir o zip: ' + e.message };
  }

  var dados = null, props = null, propsErro = '';
  arquivos.forEach(function (b) {
    var n = b.getName();
    if (n === 'dados.json') { try { dados = JSON.parse(b.getDataAsString()); } catch (eDados) { propsErro = 'dados.json ilegível'; } }
    if (n === 'propriedades.json') { try { props = JSON.parse(b.getDataAsString()); } catch (eProps) { propsErro = 'propriedades.json ilegível'; } }
  });
  if (!dados) return { ok: false, mensagem: 'O zip não tem dados.json.' };
  if (propsErro) return { ok: false, mensagem: 'Backup inválido: ' + propsErro + '. Nada foi alterado.' };
  var propsCheck = validarPropriedadesBackup_(props);
  if (!propsCheck.ok) return { ok: false, mensagem: 'Backup inválido: ' + propsCheck.erro + '. Nada foi alterado.' };
  var aportesBackup = dados['Aportes'] || [];
  if (aportesBackup.length < 2) {
    return { ok: false, mensagem: 'Backup sem movimentações em Aportes — nada foi alterado.' };
  }

  // 4) snapshot do estado atual para rollback + aplica os dados
  var antes = dadosDaPlanilha_(ss);
  var antesProps = props_().getProperties();
  var rollbackRestore = function () {
    var rbAbas = '', rbProps = '', rbFmt = '', rbRebuild = '';
    try { aplicarRestoreAbas_(ss, antes); } catch (eRbAbas) { rbAbas = eRbAbas.message; }
    // Remove abas que o restore criou e não existiam no snapshot anterior.
    RESTORE_ABAS.forEach(function (nomeAba) {
      if (antes && Object.prototype.hasOwnProperty.call(antes, nomeAba)) return;
      try {
        var criada = ss.getSheetByName(nomeAba);
        if (criada) ss.deleteSheet(criada);
      } catch (eDelAba) { rbAbas = (rbAbas ? rbAbas + ' | ' : '') + nomeAba + ': ' + eDelAba.message; }
    });
    try { substituirPropsRestore_(antesProps, false); } catch (eRbProps) { rbProps = eRbProps.message; }
    try { formatSheets_(ss); } catch (eRbFmt) { rbFmt = eRbFmt.message; }
    try { rebuildHistoriesUnlocked_(ss); } catch (eRbRebuild) { rbRebuild = eRbRebuild.message; }
    return [rbAbas, rbProps, rbFmt, rbRebuild].filter(Boolean).join(' | ');
  };
  var restauradas = [], ignoradas = [], propsAplicadas = 0;
  try {
    var aplicado = aplicarRestoreAbas_(ss, dados);
    bumpDiarioVersao_();
    restauradas = aplicado.restauradas;
    ignoradas = aplicado.ignoradas;
    // 5) propriedades: substitui o estado do app, preservando credenciais/identidade
    propsAplicadas = substituirPropsRestore_(props || {}, true);
  } catch (eApply) {
    var rollbackAplicacao = rollbackRestore();
    return {
      ok: false,
      mensagem: 'Falha ao aplicar o backup: ' + eApply.message +
        (rollbackAplicacao
          ? '. ALERTA: rollback parcial (' + rollbackAplicacao + '). Use o zip de segurança da pasta Backup.'
          : '. Estado anterior restaurado; o zip de segurança está na pasta Backup.') +
        ' Confira o dashboard.'
    };
  }

  // 6) reaplica formato e reconstrói os históricos
  var formatoOk = false, rebuildOk = false;
  try { formatSheets_(ss); formatoOk = true; } catch (eFmt) { console.warn('Restore: formato falhou: ' + eFmt.message); }
  try { rebuildHistoriesUnlocked_(ss); rebuildOk = true; } catch (eRebuild) { console.warn('Restore: rebuild falhou: ' + eRebuild.message); }

  if (!formatoOk || !rebuildOk) {
    var rbPos = rollbackRestore();
    return {
      ok: false,
      mensagem: 'Backup aplicado, MAS ' + (!formatoOk ? 'o formato falhou' : 'o rebuild falhou') +
        '. ' + (rbPos ? 'Rollback parcial: ' + rbPos + '. Use o zip de segurança.' : 'Estado anterior restaurado; o zip de segurança também está na pasta.') +
        ' Formato: ' + (formatoOk ? 'ok' : 'falhou') + ' · rebuild: ' + (rebuildOk ? 'ok' : 'falhou') + '.'
    };
  }

  // 7) verificação final: Aportes restaurado com a mesma quantidade de linhas
  var abaAportes = ss.getSheetByName(APP.SHEETS.CONTRIBUTIONS);
  var linhasAportes = abaAportes ? abaAportes.getLastRow() : 0;
  if (linhasAportes !== aportesBackup.length) {
    var rbFinal = rollbackRestore();
    return {
      ok: false,
      mensagem: 'Backup aplicado, mas a verificação final falhou: Aportes tem ' + linhasAportes +
        ' ' + (linhasAportes === 1 ? 'linha' : 'linhas') + ', esperado ' + aportesBackup.length + '. ' + (rbFinal ? 'Rollback parcial: ' + rbFinal + '. Use o zip de segurança.' : 'Estado anterior restaurado; o zip de segurança também está na pasta.')
    };
  }

  // 224 (D2): a restauração troca o dataset inteiro — a versão dos
  // dados precisa avançar (as propriedades restauradas podem trazer
  // um DATA_VERSION antigo), para telas abertas detectarem a troca.
  bumpDadosVersao_();
  bumpDiarioVersao_();
  return {
    ok: true,
    linhasAportes: linhasAportes,
    linhasAportesEsperadas: aportesBackup.length,
    abasRestauradas: restauradas.length,
    propsAplicadas: propsAplicadas,
    mensagem: 'Restaurado de ' + dia + ': ' + plural_(restauradas.length, 'aba', 'abas') + ' e ' + plural_(propsAplicadas, 'propriedade aplicada', 'propriedades aplicadas') + (Object.keys(props || {}).length > propsAplicadas ? ' (+' + plural_(Object.keys(props || {}).length - propsAplicadas, 'preservada por identidade/credencial', 'preservadas por identidade/credencial') + ')' : '') + '. Formato reaplicado: sim · históricos reconstruídos: sim' +
      (ignoradas.length ? ' · abas preservadas: ' + ignoradas.join(', ') : '') +
      '. Confira o dashboard.'
  };
}

/** Confere um backup e devolve um relatório em HTML. */
function validarBackup(dia, fileId) {
  exigirDonoWeb_();
  dia = String(dia || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return { ok: false, html: 'Dia inválido.' };

  var arquivo = null;
  if (fileId) {
    try { arquivo = DriveApp.getFileById(String(fileId)); } catch (e) { arquivo = null; }
    if (!arquivo) return { ok: false, html: 'O arquivo de backup indicado não foi encontrado.' };
  }
  if (!arquivo) {
    var it = pastaBackup_().getFilesByName(BACKUP.PREFIXO + dia + '.zip');
    while (it.hasNext()) { var fNV = it.next(); if (!arquivo || fNV.getLastUpdated().getTime() > arquivo.getLastUpdated().getTime()) arquivo = fNV; }
    if (!arquivo) {
      var todosV = pastaBackup_().getFiles(), candV = null, antV = false;
      while (todosV.hasNext()) {
        var fV = todosV.next(), nV = fV.getName();
        if (nV.indexOf(BACKUP.PREFIXO) !== 0 || nV.indexOf(dia) < 0 || /\(antes de restaurar\)/.test(nV)) continue;
        var ehAntV = /\(anterior /.test(nV);
        if (!candV || (ehAntV && !antV)) { candV = fV; antV = ehAntV; }
      }
      arquivo = candV;
    }
    if (!arquivo) return { ok: false, html: 'Backup de ' + dia + ' não encontrado.' };
  }

  var kb = Math.round(arquivo.getSize() / 1024);
  var arquivos;
  try {
    arquivos = Utilities.unzip(arquivo.getBlob());
  } catch (e) {
    return { ok: false, html: '<b style="color:#b42318">O zip está corrompido</b><br>' + e.message };
  }
  var conteudoReal = validarConteudoBackup_(arquivo.getBlob());

  var temDados = false, temProps = false, temXlsx = false;
  var abas = 0, linhas = 0, chaves = 0, codigo = [];
  var dadosObj = null;
  var problemas = [];

  arquivos.forEach(function (b) {
    var n = b.getName();
    if (n === 'dados.json') {
      try {
        var d = JSON.parse(b.getDataAsString());
        dadosObj = d;
        temDados = true;
        Object.keys(d).forEach(function (k) {
          abas++;
          linhas += (d[k] || []).length;
        });
        if (!abas) problemas.push('dados.json sem abas');
      } catch (e) { problemas.push('dados.json ilegível'); }
    } else if (n === 'propriedades.json') {
      try {
        var p = JSON.parse(b.getDataAsString());
        temProps = true;
        chaves = Object.keys(p).length;
        if (!chaves) problemas.push('propriedades.json vazio');
      } catch (e) { problemas.push('propriedades.json ilegível'); }
    } else if (/\.xlsx$/i.test(n)) {
      temXlsx = true;
    } else if (/\.(js|html|json|gs)$/i.test(n) && n !== 'appsettings.json') {
      codigo.push(n);
    }
  });

  var avisos = [];
  if (!conteudoReal.ok) problemas.push('conteúdo: ' + conteudoReal.erro);
  if (!temDados) problemas.push('não tem dados.json');
  if (dadosObj) {
    var aportes = dadosObj['Aportes'] || [];
    if (!aportes.length || aportes.length < 2) {
      problemas.push('Aportes vazio no backup (nada para restaurar)');
    } else {
      var temMovimento = aportes.slice(1).some(function (r) {
        return r && r[0] && (cleanNumber_(r[2]) || cleanNumber_(r[5]));
      });
      if (!temMovimento) problemas.push('Aportes sem movimentações válidas');
    }
  }
  if (!temProps) problemas.push('não tem propriedades.json');
  // planilha.xlsx é opcional (só conveniência para abrir fora do Google);
  // não entra em avisos para a validação não parecer erro.
  if (!codigo.length) avisos.push('sem arquivos de código (o restore não precisa deles)');
  else if (codigo.length < 5) avisos.push('poucos arquivos de código (' + codigo.length + ')');

  var linha = function (ok, rotulo, detalhe) {
    return '<tr><td style="padding:6px 0;border-bottom:1px solid #eef2f7;font-size:11px">'
      + (ok ? '<span style="color:#0f9d6e">✅</span>' : '<span style="color:#b42318">❌</span>')
      + ' <b>' + rotulo + '</b></td>'
      + '<td style="padding:6px 0;border-bottom:1px solid #eef2f7;text-align:right;font-size:11px;color:#6b7280">' + detalhe + '</td></tr>';
  };
  var linhaOpcional = function (presente, rotulo, detalhe) {
    return '<tr><td style="padding:6px 0;border-bottom:1px solid #eef2f7;font-size:11px">'
      + (presente ? '<span style="color:#0f9d6e">✅</span>' : '<span style="color:#8b98ab">—</span>')
      + ' <b>' + rotulo + '</b></td>'
      + '<td style="padding:6px 0;border-bottom:1px solid #eef2f7;text-align:right;font-size:11px;color:#6b7280">' + detalhe + '</td></tr>';
  };

  var html = '<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:12px;color:#0f1720">'
    + '<div style="font-size:13px;font-weight:800;margin-bottom:2px">Backup de ' + dia + '</div>'
    + '<div style="font-size:10px;color:#6b7280;margin-bottom:10px">' + kb + ' KB · ' + plural_(arquivos.length, 'arquivo', 'arquivos') + ' no zip</div>'
    + '<table style="width:100%;border-collapse:collapse">'
    + linhaOpcional(temXlsx, 'Planilha', temXlsx ? 'planilha.xlsx presente' : 'não incluída (opcional; restore usa dados.json)')
    + linha(temDados, 'Dados', plural_(abas, 'aba', 'abas') + ' · ' + plural_(linhas, 'linha', 'linhas'))
    + linha(temProps, 'Propriedades', plural_(chaves, 'chave', 'chaves'))
    + linha(codigo.length > 0, 'Código', plural_(codigo.length, 'arquivo', 'arquivos'))
    + '</table>'
    + (problemas.length
        ? '<div style="margin-top:12px;padding:9px 11px;background:#fef2f2;border:1px solid #fbd5d5;border-radius:9px;color:#b42318;line-height:1.5">' + problemas.join('<br>') + '</div>'
        : '<div style="margin-top:12px;padding:9px 11px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:9px;color:#065f46">Backup íntegro — pode restaurar com segurança.</div>'
          + (avisos.length ? '<div style="margin-top:8px;padding:9px 11px;background:#fffbeb;border:1px solid #fde68a;border-radius:9px;color:#92400e;line-height:1.5">' + avisos.join('<br>') + '</div>' : ''))
    + '</div>';

  var report = {
    dia: dia, kb: kb, files: arquivos.length,
    checks: [
      { label: 'Planilha', ok: !!temXlsx, optional: true, detail: temXlsx ? 'planilha.xlsx presente' : 'não incluída (opcional; restore usa dados.json)' },
      { label: 'Dados', ok: !!temDados, optional: false, detail: plural_(abas, 'aba', 'abas') + ' · ' + plural_(linhas, 'linha', 'linhas') },
      { label: 'Propriedades', ok: !!temProps, optional: false, detail: plural_(chaves, 'chave', 'chaves') },
      { label: 'Código', ok: codigo.length > 0, optional: false, detail: plural_(codigo.length, 'arquivo', 'arquivos') }
    ],
    problems: problemas, warnings: avisos
  };
  return { ok: problemas.length === 0, html: html, report: report };
}

/* =====================================================================
 * BENCH: comparativo "e se os aportes tivessem ido
 * para CDI / Ibovespa / IPCA / IFIX / S&P 500".
 * Séries guardadas na aba oculta "Benchmarks" da própria planilha.
 * Fontes gratuitas verificadas ao vivo (2026-12-19):
 *  - CDI diário: Banco Central SGS série 12 (% a.d., dias úteis)
 *  - IPCA mensal: Banco Central SGS série 433 (% mês)
 *  - PTAX venda diária: Banco Central SGS série 1 (mesma PTAX do fiscal)
 *  - Ibovespa: Yahoo Finance ^BVSP (índice de retorno total, B3)
 *  - IFIX: Yahoo Finance XFIX11.SA (ETF que reinveste os rendimentos e
 *    acompanha o IFIX; o índice em si não tem histórico público gratuito)
 *  - S&P 500: Yahoo Finance ^GSPC (preço, sem dividendos)
 * Yahoo é fonte não oficial: coleta 1x/dia com cache durável na planilha;
 * em falha, serve a última série boa (nunca quebra o dashboard).
 * ===================================================================== */
var BENCH_SHEET_ = 'Benchmarks';
var BENCH_HEADERS_ = ['Data', 'CDI % a.d.', 'Ibovespa', 'IFIX (XFIX11)', 'S&P 500', 'PTAX venda'];
var BENCH_UA_ = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36';

function benchSheet_(ss) {
  var sh = ss.getSheetByName(BENCH_SHEET_);
  if (!sh) {
    sh = ss.insertSheet(BENCH_SHEET_);
    sh.getRange(1, 1, 1, BENCH_HEADERS_.length).setValues([BENCH_HEADERS_]);
    sh.getRange(1, 8, 1, 2).setValues([['Mês IPCA', 'IPCA % mês']]);
    sh.setFrozenRows(1);
    try { sh.hideSheet(); } catch (e) {}
  }
  return sh;
}

function benchFmtSgs_(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4); }

/** SGS do Banco Central em janelas de até 9 anos (limite diário: 10 anos). */
function benchSgs_(serie, iniIso, fimIso) {
  var out = {};
  // 658 (bateria): série mensal (IPCA 433) é datada no dia 1º — uma
  // janela começando no meio do mês excluía o mês inicial para
  // sempre e o lote nunca era dado como coberto (recoleta infinita).
  if (Number(serie) === 433) iniIso = String(iniIso).slice(0, 7) + '-01';
  var ini = fromIsoDate_(iniIso), fim = fromIsoDate_(fimIso);
  var cursor = new Date(ini.getTime());
  var voltas = 0;
  while (cursor.getTime() <= fim.getTime() && voltas < 6) {
    voltas++;
    var blocoFim = new Date(Math.min(fim.getTime(), cursor.getTime() + 9 * 365.25 * 86400000));
    var url = 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.' + serie + '/dados?formato=json'
      + '&dataInicial=' + benchFmtSgs_(toIsoDate_(cursor)) + '&dataFinal=' + benchFmtSgs_(toIsoDate_(blocoFim));
    var dados;
    try { dados = fetchJson_(url, { timeoutSeconds: 20 }); }
    catch (eSgs) {
      // SGS responde 404 quando a janela não tem nenhum ponto (ex.: IPCA
      // mensal numa janela curta de dezembro) — janela vazia, não erro.
      if (String(eSgs.message).indexOf('HTTP 404') >= 0) dados = [];
      else throw eSgs;
    }
    (dados || []).forEach(function (r) {
      var p = String(r.data || '').split('/');
      if (p.length !== 3) return;
      var iso = p[2] + '-' + p[1] + '-' + p[0];
      var v = Number(String(r.valor).replace(',', '.'));
      if (isFinite(v)) out[iso] = v;
    });
    cursor = new Date(blocoFim.getTime() + 86400000);
  }
  return out;
}

/** Yahoo Finance chart API (fechamentos diários). query2 como reserva. */
function benchYahoo_(ticker, iniIso, fimIso) {
  var p1 = Math.floor(fromIsoDate_(iniIso).getTime() / 1000) - 86400;
  var p2 = Math.floor(fromIsoDate_(fimIso).getTime() / 1000) + 172800;
  var hosts = ['query1', 'query2'];
  var ultimoErro = null;
  for (var h = 0; h < hosts.length; h++) {
    try {
      var url = 'https://' + hosts[h] + '.finance.yahoo.com/v8/finance/chart/' + ticker
        + '?period1=' + p1 + '&period2=' + p2 + '&interval=1d';
      var resp = UrlFetchApp.fetch(url, {
        muteHttpExceptions: true, followRedirects: true, timeoutSeconds: 20,
        headers: { 'User-Agent': BENCH_UA_, 'Accept': 'application/json' }
      });
      var status = resp.getResponseCode();
      if (status < 200 || status >= 300) throw new Error('HTTP ' + status);
      var json = JSON.parse(resp.getContentText());
      var res = json && json.chart && json.chart.result && json.chart.result[0];
      if (!res || !res.timestamp) throw new Error('sem série');
      var closes = (res.indicators && res.indicators.quote && res.indicators.quote[0] && res.indicators.quote[0].close) || [];
      var out = {};
      res.timestamp.forEach(function (ts, i) {
        var c = Number(closes[i]);
        if (c > 0) out[isoUtc_(Number(ts) * 1000)] = c;
      });
      if (!Object.keys(out).length) throw new Error('série vazia');
      return out;
    } catch (e) { ultimoErro = e; }
  }
  throw new Error('Yahoo ' + ticker + ': ' + (ultimoErro ? ultimoErro.message : 'falhou'));
}

/**
 * 658 (bateria): leitura de célula de data/mês da aba Benchmarks sem
 * deslocamento de fuso. Células de data legadas voltam como Date à
 * meia-noite do fuso do SCRIPT; formatar no fuso da planilha (como
 * faz toIsoDate_) desloca um dia quando os fusos diferem — o mês do
 * IPCA caía para o mês anterior, a completude nunca fechava e a
 * preparação girava para sempre. Formatar no fuso do script devolve
 * a data do serial; células novas são gravadas como texto ISO.
 */
function benchIsoCelula_(v) {
  // Célula de data legada: o instante volta à meia-noite do fuso de
  // quem gravou (script ou UTC); somar 12h e ler em UTC devolve o
  // dia do serial para qualquer fuso entre -12h e +12h.
  if (v instanceof Date) return Utilities.formatDate(new Date(v.getTime() + 12 * 3600000), 'UTC', 'yyyy-MM-dd');
  return toIsoDate_(v);
}
function benchYmCelula_(v) {
  if (v instanceof Date) return Utilities.formatDate(new Date(v.getTime() + 12 * 3600000), 'UTC', 'yyyy-MM');
  return String(v || '').slice(0, 7);
}

function benchLerMapa_(sh) {
  var mapa = {};
  if (sh.getLastRow() < 2) return mapa;
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues();
  vals.forEach(function (r) {
    if (!r[0]) return;
    mapa[benchIsoCelula_(r[0])] = {
      cdi: r[1] === '' ? null : Number(r[1]),
      ibov: r[2] === '' ? null : Number(r[2]),
      ifix: r[3] === '' ? null : Number(r[3]),
      spx: r[4] === '' ? null : Number(r[4]),
      ptax: r[5] === '' ? null : Number(r[5])
    };
  });
  return mapa;
}

/** Últimas datas por série (leitura leve das 8 colunas da aba). */
function benchUltimasDatas_(sh) {
  var out = { linhas: 0, primeira: null, ultima: null, porSerie: { cdi: null, ibov: null, ifix: null, spx: null, ptax: null }, ipcaUltimoMes: null, valores: 0, ipcaMeses: 0, legadas: 0 };
  if (!sh || sh.getLastRow() < 2) return out;
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues();
  var campos = ['cdi', 'ibov', 'ifix', 'spx', 'ptax'];
  vals.forEach(function (r) {
    if (!r[0]) return;
    if (r[0] instanceof Date) out.legadas++;
    var iso = benchIsoCelula_(r[0]);
    out.linhas++;
    if (!out.primeira || iso < out.primeira) out.primeira = iso;
    if (!out.ultima || iso > out.ultima) out.ultima = iso;
    campos.forEach(function (c, i) {
      var v = r[i + 1];
      if (v !== '' && v !== null && v !== undefined && isFinite(Number(v))) {
        out.valores++;
        if (!out.porSerie[c] || iso > out.porSerie[c]) out.porSerie[c] = iso;
      }
    });
    var ym = benchYmCelula_(r[7]);
    if (/^\d{4}-\d{2}$/.test(ym) && r[8] !== '' && r[8] !== null) {
      out.ipcaMeses++;
      if (!out.ipcaUltimoMes || ym > out.ipcaUltimoMes) out.ipcaUltimoMes = ym;
    }
  });
  return out;
}

function benchLinhaDe_(iso, m) {
  // 658 (bateria): data como texto ISO — célula de data sofria
  // deslocamento de fuso na leitura quando script ≠ planilha.
  return [iso,
    m.cdi === null || m.cdi === undefined ? '' : m.cdi,
    m.ibov === null || m.ibov === undefined ? '' : m.ibov,
    m.ifix === null || m.ifix === undefined ? '' : m.ifix,
    m.spx === null || m.spx === undefined ? '' : m.spx,
    m.ptax === null || m.ptax === undefined ? '' : m.ptax];
}

/**
 * Grava SOMENTE o bloco afetado pela janela [iniIso, fimIso]: lê as datas
 * existentes, funde os valores novos a partir da primeira linha da janela
 * e reescreve esse bloco final (na coleta diária são ~5-10 linhas; nunca a
 * aba inteira). Datas fora da janela não são tocadas.
 */
function benchGravarJanela_(sh, janela, iniIso, fimIso) {
  var datasJanela = Object.keys(janela).filter(function (iso) { return iso >= iniIso && iso <= fimIso; }).sort();
  if (!datasJanela.length) return { gravadas: 0, novas: 0 };
  var lastRow = sh.getLastRow();
  var existentes = [], temLegadas = false;
  if (lastRow >= 2) {
    sh.getRange(2, 1, lastRow - 1, 1).getValues().forEach(function (r) { if (r[0]) { if (r[0] instanceof Date) temLegadas = true; existentes.push(benchIsoCelula_(r[0])); } });
  }
  var idxInicio = existentes.length;
  for (var i = 0; i < existentes.length; i++) { if (existentes[i] >= iniIso) { idxInicio = i; break; } }
  // 658 (bateria): linhas duplicadas acumuladas (cauda antiga não
  // limpa em gravações anteriores) desalinham o bloco — reescreve a
  // série deduplicada inteira uma vez (autocura) e limpa a cauda.
  var unicas = {};
  existentes.forEach(function (iso) { unicas[iso] = true; });
  if (Object.keys(unicas).length !== existentes.length) idxInicio = 0;
  // 658 (bateria): célula legada (Date) — reescreve desde a primeira
  // linha para a série inteira virar texto ISO numa coleta só.
  if (temLegadas) {
    idxInicio = 0;
    // 658 (bateria): a reescrita para texto apaga o sinal "legadas",
    // mas os valores antigos podem estar deslocados de um dia (a
    // gravação pré-658 usava Date no fuso do script; com a planilha
    // em fuso a oeste, o serial caía no dia anterior). Persiste a
    // autocura na meta: as séries só voltam a "completas" depois de
    // o backfill recoletar todos os lotes com valores frescos.
    try { benchPrepMetaAtualizar_(sh.getParent(), { curaAtiva: true }); } catch (eCuraMeta) {}
  }
  // valores atuais do bloco (da primeira linha da janela até o fim)
  var blocoAtual = {};
  if (idxInicio < existentes.length) {
    var qtd = existentes.length - idxInicio;
    sh.getRange(idxInicio + 2, 1, qtd, 6).getValues().forEach(function (r) {
      if (!r[0]) return;
      blocoAtual[benchIsoCelula_(r[0])] = {
        cdi: r[1] === '' ? null : Number(r[1]), ibov: r[2] === '' ? null : Number(r[2]),
        ifix: r[3] === '' ? null : Number(r[3]), spx: r[4] === '' ? null : Number(r[4]),
        ptax: r[5] === '' ? null : Number(r[5])
      };
    });
  }
  var novas = 0;
  // 658 (bateria): sob autocura, a janela recoletada SUBSTITUI os
  // valores do lote (não funde) — fundir preservava resíduos dos
  // valores deslocados nas datas sem valor fresco (feriados).
  var sobCura = false;
  try { sobCura = !!benchPrepMetaLer_(sh.getParent()).curaAtiva; } catch (eCuraJ) {}
  datasJanela.forEach(function (iso) {
    if (!blocoAtual[iso]) { blocoAtual[iso] = { cdi: null, ibov: null, ifix: null, spx: null, ptax: null }; novas++; }
    var novo = janela[iso];
    if (sobCura) {
      blocoAtual[iso] = {
        cdi: novo.cdi === undefined ? null : novo.cdi, ibov: novo.ibov === undefined ? null : novo.ibov,
        ifix: novo.ifix === undefined ? null : novo.ifix, spx: novo.spx === undefined ? null : novo.spx,
        ptax: novo.ptax === undefined ? null : novo.ptax
      };
      return;
    }
    ['cdi', 'ibov', 'ifix', 'spx', 'ptax'].forEach(function (c) {
      if (novo[c] !== null && novo[c] !== undefined) blocoAtual[iso][c] = novo[c];
    });
  });
  var datasBloco = Object.keys(blocoAtual).sort();
  var linhas = datasBloco.map(function (iso) { return benchLinhaDe_(iso, blocoAtual[iso]); });
  var linhaInicial = idxInicio + 2;
  sh.getRange(linhaInicial, 1, linhas.length, 6).setValues(linhas);
  sh.getRange(linhaInicial, 1, linhas.length, 1).setNumberFormat('@');
  // 658 (bateria): limpa linhas antigas além do bloco gravado — sem
  // isso a cauda anterior sobrevivia como duplicatas a cada coleta.
  var fimGravado = linhaInicial + linhas.length - 1;
  if (lastRow > fimGravado) sh.getRange(fimGravado + 1, 1, lastRow - fimGravado, 6).clearContent();
  return { gravadas: linhas.length, novas: novas };
}

/** IPCA: grava só o bloco de meses afetado (colunas H:I). */
function benchGravarIpcaJanela_(sh, ipcaJanela) {
  var mesesJanela = Object.keys(ipcaJanela).sort();
  if (!mesesJanela.length) return { gravadas: 0, novas: 0 };
  var ini = mesesJanela[0];
  var lastRow = sh.getLastRow();
  var existentes = [];
  if (lastRow >= 2) {
    sh.getRange(2, 8, lastRow - 1, 2).getValues().forEach(function (r) {
      var ym = benchYmCelula_(r[0]);
      if (/^\d{4}-\d{2}$/.test(ym)) existentes.push({ ym: ym, v: r[1] === '' ? null : Number(r[1]) });
    });
  }
  existentes.sort(function (a, b) { return a.ym < b.ym ? -1 : 1; });
  var idxInicio = existentes.length;
  for (var i = 0; i < existentes.length; i++) { if (existentes[i].ym >= ini) { idxInicio = i; break; } }
  // 658 (bateria): meses duplicados acumulados desalinham o bloco —
  // reescreve deduplicado inteiro uma vez (autocura) e limpa a cauda.
  var mesesUnicos = {};
  existentes.forEach(function (e) { mesesUnicos[e.ym] = true; });
  if (Object.keys(mesesUnicos).length !== existentes.length) idxInicio = 0;
  var bloco = {};
  existentes.slice(idxInicio).forEach(function (e) { bloco[e.ym] = e.v; });
  var novas = 0;
  mesesJanela.forEach(function (ym) { if (!(ym in bloco)) novas++; bloco[ym] = ipcaJanela[ym]; });
  var meses = Object.keys(bloco).sort();
  var linhas = meses.map(function (ym) { return [ym, bloco[ym] === null || bloco[ym] === undefined ? '' : bloco[ym]]; });
  sh.getRange(idxInicio + 2, 8, linhas.length, 1).setNumberFormat('@');
  sh.getRange(idxInicio + 2, 8, linhas.length, 2).setValues(linhas);
  var fimGravadoIpca = idxInicio + 2 + linhas.length - 1;
  if (lastRow > fimGravadoIpca) sh.getRange(fimGravadoIpca + 1, 8, lastRow - fimGravadoIpca, 2).clearContent();
  return { gravadas: linhas.length, novas: novas };
}

/**
 * Coleta uma janela com isolamento por fonte: falha de uma fonte nunca
 * impede as outras nem apaga a última série boa. Grava só o bloco da
 * janela. Retorna o estado por fonte (ok/erro/última data).
 */
function benchSgsParse_(dados) {
  var out = {};
  (dados || []).forEach(function (r) {
    var p = String(r.data || '').split('/');
    if (p.length !== 3) return;
    var iso = p[2] + '-' + p[1] + '-' + p[0];
    var v = Number(String(r.valor).replace(',', '.'));
    if (isFinite(v)) out[iso] = v;
  });
  return out;
}

function benchYahooParse_(json) {
  var res = json && json.chart && json.chart.result && json.chart.result[0];
  if (!res || !res.timestamp) throw new Error('sem série');
  var closes = (res.indicators && res.indicators.quote && res.indicators.quote[0] && res.indicators.quote[0].close) || [];
  var out = {};
  res.timestamp.forEach(function (ts, i) {
    var c = Number(closes[i]);
    if (c > 0) out[isoUtc_(Number(ts) * 1000)] = c;
  });
  if (!Object.keys(out).length) throw new Error('série vazia');
  return out;
}

function benchColetar_(ss, iniIso, fimIso, semResumo658) {
  var sh = benchSheet_(ss);
  var janela = {};
  var fontes = {};
  var aplicar = function (serie, campo) {
    var n = 0, ultima = null;
    Object.keys(serie).forEach(function (iso) {
      if (iso < iniIso || iso > fimIso) return;
      if (!janela[iso]) janela[iso] = { cdi: null, ibov: null, ifix: null, spx: null, ptax: null };
      janela[iso][campo] = serie[iso]; n++;
      if (!ultima || iso > ultima) ultima = iso;
    });
    return { ok: true, n: n, ultima: ultima, erro: null };
  };
  var falhar = function (campo, e) { fontes[campo] = { ok: false, n: 0, ultima: null, erro: String((e && e.message) || e).slice(0, 160) }; };
  // Buscas em paralelo (fetchAll): a coleta diária não soma 6 esperas.
  var sgsUrl = function (serie) {
    // 658 (bateria): IPCA (433, mensal datado no dia 1º) busca desde
    // o início do mês da janela — senão o mês inicial nunca entra.
    var iniSgs = Number(serie) === 433 ? String(iniIso).slice(0, 7) + '-01' : iniIso;
    return 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.' + serie + '/dados?formato=json'
      + '&dataInicial=' + benchFmtSgs_(iniSgs) + '&dataFinal=' + benchFmtSgs_(fimIso);
  };
  var yahooUrl = function (ticker) {
    var p1 = Math.floor(fromIsoDate_(iniIso).getTime() / 1000) - 86400;
    var p2 = Math.floor(fromIsoDate_(fimIso).getTime() / 1000) + 172800;
    return 'https://query1.finance.yahoo.com/v8/finance/chart/' + ticker + '?period1=' + p1 + '&period2=' + p2 + '&interval=1d';
  };
  var pedidos = [
    { campo: 'cdi', url: sgsUrl(12), tipo: 'sgs' },
    { campo: 'ptax', url: sgsUrl(1), tipo: 'sgs' },
    { campo: 'ipca', url: sgsUrl(433), tipo: 'sgs' },
    { campo: 'ibov', url: yahooUrl('%5EBVSP'), tipo: 'yahoo', ticker: '%5EBVSP' },
    { campo: 'ifix', url: yahooUrl('XFIX11.SA'), tipo: 'yahoo', ticker: 'XFIX11.SA' },
    { campo: 'spx', url: yahooUrl('%5EGSPC'), tipo: 'yahoo', ticker: '%5EGSPC' }
  ];
  var ipcaJanela = {};
  var grav = { gravadas: 0, novas: 0 };
  var gravIpca = { gravadas: 0, novas: 0 };
  var novasTotal = 0;
  // 658 (bateria): coleta em duas fases com gravação parcial — BCB
  // (SGS) grava antes de buscar o Yahoo. Se a execução cair no teto
  // da plataforma com uma fonte pendurada, o que já foi coletado fica
  // na aba e o próximo passo só completa o que falta, em vez de
  // perder a coleta inteira e repetir o lote do zero.
  var processarGrupo = function (grupo, comIpca) {
    var respostas = null;
    try {
      respostas = UrlFetchApp.fetchAll(grupo.map(function (p) {
        return { url: p.url, muteHttpExceptions: true, followRedirects: true, timeoutSeconds: 20, headers: { 'User-Agent': BENCH_UA_, 'Accept': 'application/json' } };
      }));
    } catch (eAll) { respostas = null; }
    grupo.forEach(function (p, idx) {
    try {
      var serie;
      if (respostas) {
        var resp = respostas[idx];
        var status = resp.getResponseCode();
        // SGS responde 404 quando a janela não tem registros (ex.: IPCA
        // mensal numa janela de poucos dias): é vazio legítimo, não falha.
        if (status === 404 && p.tipo === 'sgs') serie = {};
        else if (status < 200 || status >= 300) throw new Error('HTTP ' + status);
        else serie = p.tipo === 'sgs' ? benchSgsParse_(JSON.parse(resp.getContentText())) : benchYahooParse_(JSON.parse(resp.getContentText()));
      } else if (p.tipo === 'sgs') {
        serie = benchSgs_(p.campo === 'cdi' ? 12 : (p.campo === 'ptax' ? 1 : 433), iniIso, fimIso);
      } else {
        serie = benchYahoo_(p.ticker, iniIso, fimIso);
      }
      if (p.campo === 'ipca') {
        Object.keys(serie).forEach(function (iso) { ipcaJanela[iso.slice(0, 7)] = serie[iso]; });
        var mesesIpca = Object.keys(ipcaJanela).sort();
        fontes.ipca = { ok: true, n: mesesIpca.length, ultima: mesesIpca.length ? mesesIpca[mesesIpca.length - 1] : null, erro: null };
      } else {
        fontes[p.campo] = aplicar(serie, p.campo);
      }
    } catch (e) {
      // SGS: segunda tentativa direta (fetchAll pode falhar com 502
      // transitório do BCB numa janela que a chamada direta atende).
      if (p.tipo === 'sgs') {
        try {
          var serieRetry = benchSgs_(p.campo === 'cdi' ? 12 : (p.campo === 'ptax' ? 1 : 433), iniIso, fimIso);
          if (p.campo === 'ipca') {
            Object.keys(serieRetry).forEach(function (isoR) { ipcaJanela[isoR.slice(0, 7)] = serieRetry[isoR]; });
            var mesesRetry = Object.keys(ipcaJanela).sort();
            fontes.ipca = { ok: true, n: mesesRetry.length, ultima: mesesRetry.length ? mesesRetry[mesesRetry.length - 1] : null, erro: null };
          } else {
            fontes[p.campo] = aplicar(serieRetry, p.campo);
          }
          return;
        } catch (eSgs2) { falhar(p.campo, eSgs2); return; }
      }
      // Yahoo: segunda tentativa no host reserva (query2) antes de desistir.
      if (p.tipo === 'yahoo') {
        try { fontes[p.campo] = aplicar(benchYahoo_(p.ticker, iniIso, fimIso), p.campo); return; }
        catch (e2) { falhar(p.campo, e2); return; }
      }
      falhar(p.campo, e);
    }
    });
    var g = benchGravarJanela_(sh, janela, iniIso, fimIso);
    if (g.gravadas) grav = g;
    novasTotal += g.novas || 0;
    if (comIpca) {
      var gi = benchGravarIpcaJanela_(sh, ipcaJanela);
      if (gi.gravadas) gravIpca = gi;
    }
  };
  processarGrupo(pedidos.filter(function (p) { return p.tipo === 'sgs'; }), true);
  processarGrupo(pedidos.filter(function (p) { return p.tipo === 'yahoo'; }), false);
  grav.novas = novasTotal;
  // estado persistido por fonte: última data boa nunca regride numa falha
  var anterior = {};
  try { anterior = JSON.parse(props_().getProperty('BENCH_FONTES') || '{}'); } catch (eP) {}
  var agora = new Date().toISOString();
  Object.keys(fontes).forEach(function (c) {
    var ant = anterior[c] || {};
    if (fontes[c].ok && fontes[c].ultima) {
      fontes[c].ultimaOk = (!ant.ultimaOk || fontes[c].ultima > ant.ultimaOk) ? fontes[c].ultima : ant.ultimaOk;
      fontes[c].okEm = agora;
    } else {
      fontes[c].ultimaOk = ant.ultimaOk || null;
      fontes[c].okEm = ant.okEm || null;
    }
  });
  try { props_().setProperty('BENCH_FONTES', JSON.stringify(fontes)); } catch (eS) {}
  if (grav.gravadas || gravIpca.gravadas) {
    try { props_().setProperty('BENCH_ATUALIZADO_EM', agora); } catch (eA) {}
    // Resumo p/ a chave de cache: evita reler a aba a cada abertura.
    // 658: no backfill o chamador funde a janela no estado em memória e
    // grava o resumo sem reler a aba (semResumo).
    if (!semResumo658) { try { props_().setProperty('BENCH_RESUMO', JSON.stringify(benchUltimasDatas_(sh))); } catch (eR) {} }
  }
  return { janela: [iniIso, fimIso], gravadas: grav.gravadas, novas: grav.novas, ipcaGravadas: gravIpca.gravadas, fontes: fontes, dadosJanela: janela, ipcaJanela: ipcaJanela };
}

function benchIniNecessario_(ss) {
  var contribs = readContributions_(ss);
  var hoje = benchHoje_();
  var ini = contribs.length ? contribs[0].date : toIsoDate_(new Date(Date.now() - 2 * 365 * 86400000));
  // margem de 45 dias antes do 1º aporte (PTAX/CDI do dia do aporte)
  ini = toIsoDate_(new Date(fromIsoDate_(ini).getTime() - 45 * 86400000));
  return { ini: ini, hoje: hoje, aportes: contribs.length };
}



/** Meses de IPCA guardados (colunas H:I) como mapa ym -> valor. */
function benchIpcaMeses_(sh) {
  var out = {};
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 8, sh.getLastRow() - 1, 2).getValues().forEach(function (r) {
    var ym = benchYmCelula_(r[0]);
    if (/^\d{4}-\d{2}$/.test(ym) && r[1] !== '' && r[1] !== null) out[ym] = Number(r[1]);
  });
  return out;
}

function benchYmAdd_(ym, delta) {
  var y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7)) + delta;
  while (m < 1) { m += 12; y--; }
  while (m > 12) { m -= 12; y++; }
  return y + '-' + (m < 10 ? '0' : '') + m;
}

/**
 * 656: meses de IPCA faltantes em [iniYm, fimYm]. A cobertura de um
 * lote só pelas datas deixava meses de IPCA de fora para sempre
 * (lote dado como coberto sem recoleta) e a curva IPCA ficava
 * subestimada em silêncio. O último mês esperado pode ainda não ter
 * sido divulgado no começo do mês seguinte (dia < 15): tolerado.
 */
function benchIpcaFaltantes_(meses, iniYm, fimYm, tolerarUltimo) {
  if (!iniYm || !fimYm || iniYm > fimYm) return 0;
  var faltam = 0, ym = iniYm;
  while (ym <= fimYm) {
    if (!(ym in meses)) {
      if (!(tolerarUltimo && ym === fimYm)) faltam++;
    }
    ym = benchYmAdd_(ym, 1);
  }
  return faltam;
}


/** Datas com valor por fonte (colunas A:F), para gap por fonte. */
function benchDatasPorFonte_(sh) {
  var out = { cdi: [], ibov: [], ifix: [], spx: [], ptax: [] };
  if (!sh || sh.getLastRow() < 2) return out;
  var campos = ['cdi', 'ibov', 'ifix', 'spx', 'ptax'];
  sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues().forEach(function (r) {
    if (!r[0]) return;
    var iso = benchIsoCelula_(r[0]);
    campos.forEach(function (c, i) {
      var v = r[i + 1];
      if (v !== '' && v !== null && v !== undefined && isFinite(Number(v))) out[c].push(iso);
    });
  });
  campos.forEach(function (c) { out[c].sort(); });
  return out;
}

/**
 * 656: maior gap por fonte em [iniIso, fimIso]. Fonte que falhou num
 * lote (ex.: SGS 502) gravava linhas das outras fontes com nulos na
 * dela; primeira/ultima e o gap de datas não percebiam, e a curva
 * ficava subestimada em silêncio. Feriados de cada calendário geram
 * no máximo ~10 dias entre valores da mesma fonte.
 */
function benchGapFonte_(datasFonte, iniIso, fimIso) {
  return benchGapMaximo_(datasFonte, iniIso, fimIso);
}

function benchFonteFaltante_(datasPorFonte, iniIso, ult) {
  var campos = ['cdi', 'ibov', 'ifix', 'spx', 'ptax'];
  for (var i = 0; i < campos.length; i++) {
    var c = campos[i];
    var fim = (ult && ult.porSerie && ult.porSerie[c]) || (ult && ult.ultima);
    if (fim && benchGapFonte_(datasPorFonte[c] || [], iniIso, fim) > 12) return c;
  }
  return null;
}

/** Datas guardadas na aba (coluna A), ordenadas. */
function benchDatasGuardadas_(sh) {
  if (!sh || sh.getLastRow() < 2) return [];
  var out = [];
  sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().forEach(function (r) { if (r[0]) out.push(benchIsoCelula_(r[0])); });
  return out.sort();
}

/**
 * Maior intervalo (dias) sem linha guardada dentro de [iniIso, fimIso].
 * 656: a cobertura de um lote não pode ser só primeira/ultima — no
 * backfill de cabeça com a cauda já presente, o lote do meio era dado
 * como coberto e ficava um buraco de meses (CDI/IPCA subestimados em
 * silêncio). Feriados/fins de semana geram no máximo ~10 dias na
 * união das fontes; buraco de verdade passa de 12.
 */
function benchGapMaximo_(datas, iniIso, fimIso) {
  var prev = null, maior = 0, i, d;
  for (i = 0; i < datas.length; i++) { if (datas[i] <= iniIso) prev = datas[i]; else break; }
  if (!prev) prev = iniIso;
  for (; i < datas.length; i++) {
    d = datas[i];
    // 658 (bateria): data além da janela conta só até fimIso — sem
    // isso um buraco DEPOIS do lote condenava o lote coberto (gap de
    // 322d medido até a próxima data fora da janela).
    if (d > fimIso) {
      var gapAteFim = Math.round((fromIsoDate_(fimIso).getTime() - fromIsoDate_(prev).getTime()) / 86400000);
      if (gapAteFim > maior) maior = gapAteFim;
      prev = fimIso;
      break;
    }
    var gap = Math.round((fromIsoDate_(d).getTime() - fromIsoDate_(prev).getTime()) / 86400000);
    if (gap > maior) maior = gap;
    prev = d;
  }
  if (prev < fimIso) {
    var gapFim = Math.round((fromIsoDate_(fimIso).getTime() - fromIsoDate_(prev).getTime()) / 86400000);
    if (gapFim > maior) maior = gapFim;
  }
  return maior;
}

/**
 * 658 — geração em segundo plano: o gráfico sempre é servido do cache
 * já pronto (gerado na rotina diária de madrugada e mantido quente);
 * a tela nunca espera coleta nem backfill. Movimento novo muda o
 * DATA_VERSION e recalcula na hora (nunca valor velho). Se só as
 * séries avançaram, serve o último payload pronto e agenda a
 * regeneração em segundo plano. Na primeira vez (sem séries), agenda
 * a preparação em segundo plano e a tela mostra o progresso.
 */
var BENCH_CACHE_SHEET_ = 'BenchCache';
var BENCH_JOB_HANDLER_ = 'benchJobSegundoPlano';
var BENCH_JOB_MAX_FALHAS_ = 12;

/** Estado das séries a partir de UMA leitura da aba (658: antes a
 * checagem de cobertura relia a aba 4x por lote). */
function benchEstadoDeSeries_(series) {
  var porFonte = { cdi: [], ibov: [], ifix: [], spx: [], ptax: [] };
  ['cdi', 'ibov', 'ifix', 'spx', 'ptax'].forEach(function (c) {
    (series[c] || []).forEach(function (v, i) {
      if (v !== null && v !== undefined && isFinite(v)) porFonte[c].push(series.datas[i]);
    });
  });
  var ipcaMeses = {};
  (series.ipca || []).forEach(function (pr) { ipcaMeses[pr[0]] = pr[1]; });
  return { series: series, ult: series.ult, datas: series.datas, porFonte: porFonte, ipcaMeses: ipcaMeses, legadas: Number(series.legadas) || 0 };
}

function benchLerEstado_(sh) {
  var estado = benchEstadoDeSeries_(benchSeriesBrutas_(sh));
  // 658 (bateria): estado da autocura persistido na aba (sobrevive ao
  // encerramento da execução; ver benchPrepMetaLer_).
  try {
    var meta = benchPrepMetaLer_(sh.getParent());
    estado.curaAtiva = !!meta.curaAtiva;
    estado.curaFeitosMeta = Array.isArray(meta.curaFeitos) ? meta.curaFeitos : [];
  } catch (eMeta) { estado.curaAtiva = false; estado.curaFeitosMeta = []; }
  return estado;
}

/** Funde a janela coletada no estado em memória (sem reler a aba). */
function benchFundirJanela_(estado, dadosJanela, ipcaJanela, substituir) {
  var mapa = {};
  estado.series.datas.forEach(function (iso, i) {
    mapa[iso] = {
      cdi: estado.series.cdi[i], ibov: estado.series.ibov[i], ifix: estado.series.ifix[i],
      spx: estado.series.spx[i], ptax: estado.series.ptax[i]
    };
  });
  Object.keys(dadosJanela || {}).forEach(function (iso) {
    if (!mapa[iso]) mapa[iso] = { cdi: null, ibov: null, ifix: null, spx: null, ptax: null };
    var novo = dadosJanela[iso];
    // 658 (bateria): sob autocura a janela substitui (não funde) —
    // resíduos deslocados em datas sem valor fresco não sobrevivem.
    if (substituir) {
      mapa[iso] = {
        cdi: novo.cdi === undefined ? null : novo.cdi, ibov: novo.ibov === undefined ? null : novo.ibov,
        ifix: novo.ifix === undefined ? null : novo.ifix, spx: novo.spx === undefined ? null : novo.spx,
        ptax: novo.ptax === undefined ? null : novo.ptax
      };
      return;
    }
    ['cdi', 'ibov', 'ifix', 'spx', 'ptax'].forEach(function (c) {
      if (novo[c] !== null && novo[c] !== undefined) mapa[iso][c] = novo[c];
    });
  });
  var ipcaMap = {};
  (estado.series.ipca || []).forEach(function (pr) { ipcaMap[pr[0]] = pr[1]; });
  Object.keys(ipcaJanela || {}).forEach(function (ym) { ipcaMap[ym] = ipcaJanela[ym]; });
  var datas = Object.keys(mapa).sort();
  var col = function (campo, casas) {
    return datas.map(function (iso) {
      var v = mapa[iso][campo];
      return v === null || v === undefined || !isFinite(v) ? null : Number(Number(v).toFixed(casas));
    });
  };
  var ipca = Object.keys(ipcaMap).sort().map(function (ym) { return [ym, ipcaMap[ym]]; });
  var ult = { linhas: datas.length, primeira: datas.length ? datas[0] : null, ultima: datas.length ? datas[datas.length - 1] : null, porSerie: { cdi: null, ibov: null, ifix: null, spx: null, ptax: null }, ipcaUltimoMes: ipca.length ? ipca[ipca.length - 1][0] : null, valores: 0, ipcaMeses: ipca.length, legadas: 0 };
  ['cdi', 'ibov', 'ifix', 'spx', 'ptax'].forEach(function (c) {
    datas.forEach(function (iso) {
      var v = mapa[iso][c];
      if (v !== null && v !== undefined && isFinite(Number(v))) { ult.valores++; ult.porSerie[c] = iso; }
    });
  });
  return benchEstadoDeSeries_({ datas: datas, cdi: col('cdi', 6), ibov: col('ibov', 2), ifix: col('ifix', 4), spx: col('spx', 2), ptax: col('ptax', 4), ipca: ipca, ult: ult });
}

/** Lote [cursor, fimLote] coberto? Mesmo predicado do 656, sobre o estado. */
function benchLoteCoberto_(estado, cursor, fimLote) {
  // 658 (bateria): com linhas legadas (Date) nenhum lote está coberto
  // — a autocura recoleta todos os lotes (valores deslocados podem
  // estar em qualquer lote) e reescreve a série em texto ISO.
  if (estado.legadas > 0) return false;
  if (estado.cura && estado.cura.feitos.indexOf(cursor) < 0) return false;
  try { if ((estado.curaAtiva || props_().getProperty('BENCH_CURA_LEGADAS') === '1') && !(estado.cura && estado.cura.feitos.indexOf(cursor) >= 0)) return false; } catch (eCura2) {}
  var ult = estado.ult;
  // 658: cabeca/cauda pelo gap (tolerancia de 12d cobre fim de semana
  // e feriado no limite do lote); exigir ultima >= fimLote travava o
  // backfill quando o fim do lote caia num sabado (lote repetido para
  // sempre, sem progresso).
  return !!(ult.ultima && ult.primeira
    && benchGapMaximo_(estado.datas, cursor, fimLote) <= 12
    && benchIpcaFaltantes_(estado.ipcaMeses, cursor.slice(0, 7), benchYmAdd_(fimLote.slice(0, 7), -1), false) === 0
    && !benchFonteFaltante_(estado.porFonte, cursor, { ultima: fimLote, porSerie: { cdi: fimLote, ibov: fimLote, ifix: fimLote, spx: fimLote, ptax: fimLote } }));
}

/** Guarda 656 sobre o estado: séries completas para simular sem erro? */
function benchHoje_() { return toIsoDate_(new Date()); }

function benchSeriesCompletas_(estado, iniNec) {
  var ult = estado.ult;
  if (!ult.ultima || !ult.linhas) return false;
  // 658 (bateria): linhas legadas (Date) podem ter valores deslocados
  // pelo fuso — incompletas até a autocura recoletar e reescrever.
  if (estado.legadas > 0) return false;
  try { if (estado.curaAtiva || props_().getProperty('BENCH_CURA_LEGADAS') === '1') return false; } catch (eCura) {}
  // 658: completude exige cobertura de iniNec ate HOJE (gap de cauda
  // incluido) — sem isso o job gerava payload com as series parando
  // no primeiro lote do backfill.
  var hoje = benchHoje_();
  if (benchGapMaximo_(estado.datas, iniNec, hoje) > 12) return false;
  if (benchFonteFaltante_(estado.porFonte, iniNec, ult)) return false;
  if (benchIpcaFaltantes_(estado.ipcaMeses, iniNec.slice(0, 7), benchYmAdd_(ult.ultima.slice(0, 7), -1), Number(ult.ultima.slice(8, 10)) < 15) > 0) return false;
  return true;
}

function benchIniNecDeContribs_(contribs) {
  return contribs.length
    ? toIsoDate_(new Date(fromIsoDate_(contribs[0].date).getTime() - 45 * 86400000))
    : toIsoDate_(new Date(Date.now() - (2 * 365 + 45) * 86400000));
}

/**
 * 658 (bateria): progresso da preparação e lotes da autocura vivem na
 * própria aba Benchmarks (célula K1). Propriedades gravadas no meio
 * de uma execução encerrada pelo teto da plataforma não chegam ao
 * projeto do usuário (o write-back do envelope só fecha no retorno),
 * e o job recomeçava do lote 1 sem rastro; a célula sobrevive ao
 * encerramento e a preparação retoma de onde parou.
 */
var BENCH_PREP_META_COL_ = 11;
function benchPrepMetaLer_(ss) {
  try {
    var sh = ss && ss.getSheetByName(BENCH_SHEET_);
    if (!sh) return {};
    var v = sh.getRange(1, BENCH_PREP_META_COL_).getValue();
    var m = v ? JSON.parse(String(v)) : {};
    return (m && typeof m === 'object') ? m : {};
  } catch (eM) { return {}; }
}
function benchPrepMetaGravar_(ss, meta) {
  try {
    var sh = benchSheet_(ss);
    sh.getRange(1, BENCH_PREP_META_COL_).setValue(JSON.stringify(meta || {}));
    SpreadsheetApp.flush();
  } catch (eM2) {}
}
function benchPrepMetaAtualizar_(ss, parcial) {
  var meta = benchPrepMetaLer_(ss);
  Object.keys(parcial || {}).forEach(function (k) {
    if (parcial[k] === null) delete meta[k]; else meta[k] = parcial[k];
  });
  benchPrepMetaGravar_(ss, meta);
  return meta;
}

/** Soma dias a uma data ISO em UTC puro (sem fuso de script/planilha). */
function benchAddDias_(iso, n) {
  var p = String(iso).slice(0, 10).split('-').map(Number);
  var d = new Date(Date.UTC(p[0], p[1] - 1, p[2]) + Number(n || 0) * 86400000);
  var mm = d.getUTCMonth() + 1, dd = d.getUTCDate();
  return d.getUTCFullYear() + '-' + (mm < 10 ? '0' : '') + mm + '-' + (dd < 10 ? '0' : '') + dd;
}

/** Progresso da preparação (para a tela), gravado pelo job. */
function benchProgresso_(ss) {
  if (ss) {
    var meta = benchPrepMetaLer_(ss);
    if (meta && meta.progresso) return meta.progresso;
  }
  try {
    var p = JSON.parse(props_().getProperty('BENCH_PREP') || 'null');
    if (p) return p;
  } catch (eP) {}
  return { lotesFeitos: 0, totalLotes: 0, ate: '', linhas: 0 };
}

function benchGravarProgresso_(ss, p) {
  try { props_().setProperty('BENCH_PREP', JSON.stringify(p)); } catch (eP) {}
  if (ss) benchPrepMetaAtualizar_(ss, { progresso: p });
}

/**
 * Um passo do backfill: coleta o primeiro lote anual ainda descoberto
 * e devolve o progresso. Estado lido uma vez; após a coleta o estado
 * é fundido em memória (sem reler a aba).
 */
function benchBackfillPasso_(ss, estado) {
  var sh = benchSheet_(ss);
  var alvo = benchIniNecessario_(ss);
  if (!estado) estado = benchLerEstado_(sh);
  // 658 (bateria): autocura de linhas legadas — marca a cura para
  // recoletar todos os lotes uma vez (a marca sobrevive entre
  // execuções; o estado em memória carrega os lotes já curados).
  try {
    if ((estado.legadas > 0 || estado.curaAtiva || props_().getProperty('BENCH_CURA_LEGADAS') === '1') && !estado.cura) {
      // 658 (bateria): retoma os lotes já curados da meta persistida —
      // uma execução encerrada no teto não faz a cura recomeçar do 1.
      estado.cura = { feitos: (estado.curaFeitosMeta || []).slice() };
      estado.curaAtiva = true;
      props_().setProperty('BENCH_CURA_LEGADAS', '1');
      benchPrepMetaAtualizar_(ss, { curaAtiva: true, curaFeitos: estado.cura.feitos });
    }
  } catch (eCura3) {}
  var cursor = alvo.ini, feitos = 0, total = 0, proximo = null, fimProximo = null, cursores = [];
  while (cursor <= alvo.hoje) {
    // 658 (bateria): aritmética de datas em UTC puro — fromIsoDate_ usa
    // o fuso do script e toIsoDate_ o da planilha; com fusos diferentes
    // (ex.: planilha em America/Los_Angeles), "fimLote + 1 dia" voltava
    // para o mesmo dia e o laço de lotes girava para sempre no último
    // lote, travando a preparação até o teto da plataforma.
    var fimLote = benchAddDias_(cursor, 364);
    if (fimLote > alvo.hoje) fimLote = alvo.hoje;
    total++; cursores.push(cursor);
    if (benchLoteCoberto_(estado, cursor, fimLote)) feitos++;
    else if (!proximo) { proximo = cursor; fimProximo = fimLote; }
    var proximoCursor = benchAddDias_(fimLote, 1);
    if (proximoCursor <= cursor) break; // defesa: cursor sempre avança
    cursor = proximoCursor;
  }
  if (!proximo) {
    try { props_().deleteProperty('BENCH_CURA_LEGADAS'); } catch (eCura4) {}
    benchPrepMetaAtualizar_(ss, { curaAtiva: null, curaFeitos: null });
    estado.cura = null;
    estado.curaAtiva = false;
    return { completo: true, estado: estado, avancou: true, progresso: { lotesFeitos: total, totalLotes: total, ate: estado.ult.ultima || '', linhas: estado.ult.linhas } };
  }
  var linhasAntes = estado.ult.linhas;
  var ipcaMesesAntes = estado.ult.ipcaMeses || 0;
  // 658 (bateria): grava o progresso ANTES da coleta — se a execução
  // for encerrada no teto da plataforma no meio da coleta, a tela
  // mostra o lote em andamento em vez de voltar a 0/0 sem rastro.
  benchGravarProgresso_(ss, { lotesFeitos: feitos, totalLotes: total, ate: proximo, linhas: estado.ult.linhas });
  var coleta = benchColetar_(ss, proximo, fimProximo, true);
  var curaAntes = estado.cura;
  estado = benchFundirJanela_(estado, coleta.dadosJanela, coleta.ipcaJanela, !!curaAntes);
  if (curaAntes) {
    estado.cura = curaAntes;
    if (estado.cura.feitos.indexOf(proximo) < 0) estado.cura.feitos.push(proximo);
    // 658 (bateria): persiste cada lote curado na hora — se a execução
    // cair no teto no lote seguinte, a cura retoma daqui.
    benchPrepMetaAtualizar_(ss, { curaAtiva: true, curaFeitos: estado.cura.feitos });
    if (cursores.every(function (c) { return estado.cura.feitos.indexOf(c) >= 0; })) {
      estado.cura = null;
      estado.curaAtiva = false;
      benchPrepMetaAtualizar_(ss, { curaAtiva: null, curaFeitos: null });
      try { props_().deleteProperty('BENCH_CURA_LEGADAS'); } catch (eCura5) {}
    }
  }
  try { props_().setProperty('BENCH_RESUMO', JSON.stringify(estado.ult)); } catch (eR) {}
  var completo = benchSeriesCompletas_(estado, alvo.ini);
  // 658: passo sem avanco (fonte fora do ar, lote impossivel) nao pode
  // girar ate o orcamento — quem chama para e reagenda.
  var avancou = estado.ult.linhas > linhasAntes || (estado.ult.ipcaMeses || 0) > ipcaMesesAntes || benchLoteCoberto_(estado, proximo, fimProximo);
  return {
    completo: completo, estado: estado, avancou: avancou,
    progresso: { lotesFeitos: feitos + 1, totalLotes: total, ate: fimProximo, linhas: estado.ult.linhas }
  };
}

/**
 * Backfill completo (rotina diária de madrugada pode gastar o
 * orçamento): passos seguidos com o estado em memória.
 */
function benchBackfill_() {
  var ss = getSpreadsheet_();
  var t0 = Date.now();
  var estado = null, passo = null, lotes = 0;
  while (Date.now() - t0 <= 240000) {
    passo = benchBackfillPasso_(ss, estado);
    estado = passo.estado; lotes++;
    benchGravarProgresso_(ss, passo.progresso);
    if (passo.completo || !passo.avancou) break;
  }
  var ult = estado ? estado.ult : benchUltimasDatas_(benchSheet_(ss));
  return { completo: !!(passo && passo.completo), parcial: !(passo && passo.completo), lotes: lotes, linhas: ult.linhas, primeira: ult.primeira, ultima: ult.ultima, porSerie: ult.porSerie };
}

/**
 * Agenda o job de segundo plano (one-shot, dedup por prop com prazo).
 * Nunca lança: falha de agendamento não pode quebrar a tela.
 */
function benchAgendarJob_(atrasoSeg) {
  try {
    var agora = Date.now();
    var ag = 0;
    try { ag = Number(props_().getProperty('BENCH_JOB_AGENDADO') || 0); } catch (eA) {}
    // 658 (bateria): carência de 10 min após o horário — o gatilho
    // one-shot pode disparar com latência de minutos; sem a carência,
    // os polls de 25s da tela apagavam e recriavam o gatilho antes de
    // ele disparar e a preparação nunca saía do lugar (2 min ainda
    // perdia para a latência real dos gatilhos).
    if (ag && ag > agora - 600000) return false; // já há um job a caminho
    apagarTriggersFn627_(BENCH_JOB_HANDLER_);
    var quando = agora + Math.max(30, Number(atrasoSeg) || 60) * 1000;
    ScriptApp.newTrigger(BENCH_JOB_HANDLER_).timeBased().at(new Date(quando)).create();
    try { props_().setProperty('BENCH_JOB_AGENDADO', String(quando)); } catch (eS) {}
    return true;
  } catch (e) { return false; }
}

/** Handler público do gatilho (652: stub no loader delega para cá). */
function benchJobSegundoPlano() { return benchJobSegundoPlano_(); }

function benchJobSegundoPlano_() {
  var lock = null;
  try {
    lock = LockService.getScriptLock();
    if (!lock.tryLock(1000)) {
      // 658 (bateria): gatilho consumido sem rodar — reagenda para a
      // preparação não depender do próximo poll da tela.
      try { props_().deleteProperty('BENCH_JOB_AGENDADO'); } catch (eOcup) {}
      benchAgendarJob_(120);
      return { ok: false, motivo: 'ocupado' };
    }
    try { props_().deleteProperty('BENCH_JOB_AGENDADO'); } catch (eD) {}
    var ss = getSpreadsheet_();
    var sh = ss.getSheetByName(BENCH_SHEET_);
    var t0 = Date.now();
    var estado = (sh && sh.getLastRow() >= 2) ? benchLerEstado_(sh) : null;
    var alvo = benchIniNecessario_(ss);
    // 1) séries incompletas: avança o backfill em passos até o orçamento
    if (!estado || !benchSeriesCompletas_(estado, alvo.ini)) {
      var passo = null;
      while (Date.now() - t0 <= 100000) {
        passo = benchBackfillPasso_(ss, estado);
        estado = passo.estado;
        benchGravarProgresso_(ss, passo.progresso);
        if (passo.completo) break;
        if (!passo.avancou) {
          var falhasSP = 0;
          try { falhasSP = Number(props_().getProperty('BENCH_JOB_FALHAS') || 0) + 1; props_().setProperty('BENCH_JOB_FALHAS', String(falhasSP)); } catch (eSP) {}
          if (falhasSP <= BENCH_JOB_MAX_FALHAS_) benchAgendarJob_(300);
          return { ok: true, etapa: 'sem-progresso', progresso: passo.progresso, falhas: falhasSP };
        }
      }
      if (!passo || !passo.completo) { benchAgendarJob_(60); return { ok: true, etapa: 'backfill', progresso: passo ? passo.progresso : benchProgresso_(ss) }; }
    }
    // 2) séries completas: gera os payloads (cache do dia)
    benchGerarPayloads_(ss);
    try { props_().deleteProperty('BENCH_PREP'); } catch (eP2) {}
    benchPrepMetaAtualizar_(ss, { progresso: null });
    try { props_().deleteProperty('BENCH_JOB_FALHAS'); } catch (eF2) {}
    return { ok: true, etapa: 'payloads', ms: Date.now() - t0 };
  } catch (e) {
    var falhas = 0;
    try { falhas = Number(props_().getProperty('BENCH_JOB_FALHAS') || 0) + 1; props_().setProperty('BENCH_JOB_FALHAS', String(falhas)); } catch (eF) {}
    if (falhas <= BENCH_JOB_MAX_FALHAS_) benchAgendarJob_(300);
    return { ok: false, motivo: String((e && e.message) || e), falhas: falhas };
  } finally {
    try { if (lock) lock.releaseLock(); } catch (eL) {}
  }
}

/**
 * Primeiro uso / chegada a usuário existente (658): NÃO bloqueia a
 * tela — agenda a preparação em segundo plano e devolve o progresso.
 * O job cria a aba oculta, faz o backfill e gera o cache do dia.
 */
function benchPreparar() {
  exigirDono_();
  benchAgendarJob_(30);
  var ss = getSpreadsheet_();
  var sh = ss.getSheetByName(BENCH_SHEET_);
  if (!sh || sh.getLastRow() < 2) return { completo: false, parcial: true, progresso: benchProgresso_(ss) };
  var estado = benchLerEstado_(sh);
  var alvo = benchIniNecessario_(ss);
  if (!benchSeriesCompletas_(estado, alvo.ini)) return { completo: false, parcial: true, progresso: benchProgresso_(ss) };
  return { completo: true, parcial: false, linhas: estado.ult.linhas, primeira: estado.ult.primeira, ultima: estado.ult.ultima, porSerie: estado.ult.porSerie };
}

/**
 * Aquecimento do cache (sem gatilho novo): chamado pelo
 * pré-aquecimento horário existente. Renova o TTL do CacheService a
 * partir do payload persistido e, se as séries avançaram, agenda a
 * regeneração em segundo plano. Nunca envia notificação.
 */
function benchAquecer_() {
  try {
    var ss = getSpreadsheet_();
    var sh = ss.getSheetByName(BENCH_SHEET_);
    if (!sh || sh.getLastRow() < 2) { benchAgendarJob_(60); return { ok: false, motivo: 'sem-series' }; }
    var t0 = Date.now();
    var sels = ['all'];
    try {
      var vistos = {};
      readContributions_(ss).forEach(function (t) {
        var inv = String(t.investor || 'Principal');
        if (!vistos[inv]) { vistos[inv] = true; sels.push(inv); }
      });
    } catch (eInv) {}
    sels.forEach(function (sel) {
      var r = getBenchmarkData(sel);
      if (r && r.benchJson) {
        var meta = benchMetaLer_(sel);
        if (meta && meta.chave) cachePutChunked_(meta.chave, r.benchJson, 21600); // renova o TTL
      }
    });
    return { ok: true, ms: Date.now() - t0 };
  } catch (eAq) { return { ok: false, motivo: String(eAq && eAq.message || eAq) }; }
}

/** Garante o gatilho da automação do comparativo (658: card próprio). */
function garantirTriggerBenchmarks_() { return garantirGatilhoJob627_('benchmarks'); }

/**
 * Handler público da automação “Comparativo de índices” (658): mesmo
 * ciclo das demais automações — registro em Execuções/Ver histórico,
 * retry 648 (3 tentativas ~15 min, alerta só após esgotar) e monitor.
 */
function benchAutomacaoDiaria() {
  return executarJob_('benchmarks', 'Comparativo de índices', benchExecutarAutomacao_);
}

function benchExecutarAutomacao_() {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var r = benchAtualizarDiario();
    var payloads = (r && r.payloads) || null;
    var fontesFalhas = [];
    try {
      var fontes = JSON.parse(props_().getProperty('BENCH_FONTES') || '{}');
      var nomesFontes = { cdi: 'CDI', ptax: 'PTAX', ipca: 'IPCA', ibov: 'Ibovespa', ifix: 'IFIX', spx: 'S&P 500' };
      Object.keys(nomesFontes).forEach(function (c) {
        if (fontes[c] && fontes[c].ok === false) fontesFalhas.push(nomesFontes[c]);
      });
    } catch (eFontes) {}
    if (!payloads || payloads.ok !== true) {
      benchAgendarJob_(300);
      throw new Error('Não consegui preparar o comparativo de índices agora. A preparação continua em segundo plano e esta automação tenta de novo automaticamente.');
    }
    var ultima = '';
    try {
      var resumo = JSON.parse(props_().getProperty('BENCH_RESUMO') || 'null');
      if (resumo && resumo.ultima) ultima = String(resumo.ultima);
    } catch (eResumo) {}
    var detalhe = 'Comparativo pronto' + (ultima ? ' (séries até ' + ultima + ')' : '') +
      ': ' + (Number(payloads.gerados) || 0) + ' resultado(s) gerado(s), ' +
      (Number(payloads.pulados) || 0) + ' já estava(m) pronto(s).';
    if (fontesFalhas.length) {
      return { success: true, partial: true, message: detalhe + ' Fonte(s) sem atualização hoje: ' + fontesFalhas.join(', ') + ' — o gráfico usa o último dado bom dessas fontes.' };
    }
    return { success: true, message: detalhe };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Rotina diária (madrugada, automação própria): coleta as
 * séries do dia, completa o backfill se faltar e gera os payloads —
 * o cache do dia fica pronto antes da manhã.
 */
function benchAtualizarDiario() {
  var t0d = Date.now();
  var ss = getSpreadsheet_();
  var sh = ss.getSheetByName(BENCH_SHEET_);
  if (!sh || sh.getLastRow() < 2) {
    var bf = benchBackfill_();
    var gp0 = bf.completo ? benchGerarPayloads_(ss) : null;
    return { backfill: bf, payloads: gp0, ms: Date.now() - t0d };
  }
  var estado = benchLerEstado_(sh);
  var alvo = benchIniNecessario_(ss);
  if (!benchSeriesCompletas_(estado, alvo.ini)) benchBackfill_();
  var ult = benchUltimasDatas_(sh);
  var ini = toIsoDate_(new Date(fromIsoDate_(ult.ultima).getTime() - 3 * 86400000));
  if (ini < alvo.ini) ini = alvo.ini;
  // Incremental: a coleta le so a janela que falta (ultimos 3 dias de
  // sobreposicao + dias novos); a geracao reprocessa so o trecho novo
  // (benchTentarIncremental_) ou pula se nada mudou.
  var resColeta = benchColetar_(ss, ini, alvo.hoje);
  var gp = benchGerarPayloads_(ss);
  return { coleta: resColeta, payloads: gp, ms: Date.now() - t0d };
}

/* ------------- payload persistido (último pronto) ------------- */

function benchCacheSheet_(ss) {
  var sh = ss.getSheetByName(BENCH_CACHE_SHEET_);
  if (!sh) {
    sh = ss.insertSheet(BENCH_CACHE_SHEET_);
    try { sh.hideSheet(); } catch (e) {}
  }
  return sh;
}

function benchMetaProp_(sel) { return 'BENCH_META_' + benchHash_(String(sel || 'all')); }

function benchMetaLer_(sel) {
  try {
    var m = JSON.parse(props_().getProperty(benchMetaProp_(sel)) || 'null');
    return m && m.chave ? m : null;
  } catch (e) { return null; }
}

function benchChave_(sel, dv, ult) {
  return 'bench_sim_v4_' + benchHash_(sel + '|' + dv + '|' + ult.ultima + '|' + ult.linhas + '|' + (ult.ipcaUltimoMes || '') + '|' + (ult.valores || 0) + '|' + (ult.ipcaMeses || 0) + '|' + (ult.legadas || 0));
}

/** Grava o payload pronto na aba oculta BenchCache (coluna por chave). */
function benchPayloadGravar_(ss, chave, meta, json) {
  var sh = benchCacheSheet_(ss);
  var TAM = 45000;
  var chunks = [];
  for (var i = 0; i < json.length; i += TAM) chunks.push(json.slice(i, i + TAM));
  meta.chunks = chunks.length;
  var lastCol = Math.max(1, sh.getLastColumn());
  var cab = sh.getRange(1, 1, 1, lastCol).getValues()[0];
  var col = 0, maisVelha = 1, geradoVelho = Infinity;
  for (var c = 0; c < cab.length; c++) {
    if (String(cab[c] || '') === chave) { col = c + 1; break; }
    if (!cab[c]) { col = c + 1; break; }
    try {
      var mAnt = JSON.parse(String(sh.getRange(2, c + 1).getValue() || '{}'));
      var g = Date.parse(mAnt.geradoEm || '') || 0;
      if (g < geradoVelho) { geradoVelho = g; maisVelha = c + 1; }
    } catch (eM) {}
  }
  if (!col) col = cab.length < 16 ? cab.length + 1 : maisVelha;
  var linhas = [[chave], [JSON.stringify(meta)]];
  chunks.forEach(function (ch) { linhas.push([ch]); });
  var maxRow = Math.max(sh.getLastRow(), linhas.length);
  sh.getRange(1, col, maxRow, 1).clearContent();
  sh.getRange(1, col, linhas.length, 1).setValues(linhas);
  try { props_().setProperty(benchMetaProp_(meta.sel), JSON.stringify(meta)); } catch (eP) {}
}

/** Lê o payload persistido (último pronto) pela chave. */
function benchPayloadLer_(ss, chave) {
  var sh = ss.getSheetByName(BENCH_CACHE_SHEET_);
  if (!sh || sh.getLastRow() < 3) return null;
  var lastCol = Math.max(1, sh.getLastColumn());
  var cab = sh.getRange(1, 1, 1, lastCol).getValues()[0];
  var col = 0;
  for (var c = 0; c < cab.length; c++) if (String(cab[c] || '') === chave) { col = c + 1; break; }
  if (!col) return null;
  var meta = null;
  try { meta = JSON.parse(String(sh.getRange(2, col).getValue() || 'null')); } catch (eM) {}
  if (!meta || !(meta.chunks >= 1)) return null;
  var partes = sh.getRange(3, col, meta.chunks, 1).getValues();
  var json = '';
  for (var i = 0; i < partes.length; i++) {
    var v = String(partes[i][0] || '');
    if (!v) return null;
    json += v;
  }
  return { meta: meta, json: json };
}

/* ------------- simulação no servidor (cacheada) ------------- */

function benchPrepServidor_(series) {
  var b = series;
  var N = b.datas.length;
  var carry = function (arr) { var out = [], last = null; for (var i = 0; i < N; i++) { var v = arr ? arr[i] : null; if (v !== null && v !== undefined && isFinite(v)) last = v; out.push(last); } return out; };
  var F = [1]; for (var i = 0; i < N; i++) F.push(F[i] * (1 + ((b.cdi && b.cdi[i]) || 0) / 100));
  var ipcaMap = {}; (b.ipca || []).forEach(function (p) { ipcaMap[p[0]] = Number(p[1]); });
  var ipcaMeses = Object.keys(ipcaMap).sort();
  var ipcaPref = {}; var acc = 1; ipcaMeses.forEach(function (ym) { acc *= 1 + ipcaMap[ym] / 100; ipcaPref[ym] = acc; });
  var ipcaAte = function (ym) { var best = 1; for (var j = 0; j < ipcaMeses.length; j++) { if (ipcaMeses[j] <= ym) best = ipcaPref[ipcaMeses[j]]; else break; } return best; };
  // Performance: fator IPCA de cada dia precomputado uma vez (a simulação
  // lia ipcaAte por lote e por dia, com varredura linear dos meses).
  var ipcaF = [];
  for (var iF = 0; iF < N; iF++) ipcaF.push(ipcaAte(b.datas[iF].slice(0, 7)));
  var idxAt = function (iso) { var lo = 0, hi = N - 1, ans = -1; while (lo <= hi) { var mid = (lo + hi) >> 1; if (b.datas[mid] <= iso) { ans = mid; lo = mid + 1; } else hi = mid - 1; } return ans; };
  var nextIdx = function (iso) { var lo = 0, hi = N - 1, ans = N - 1; while (lo <= hi) { var mid = (lo + hi) >> 1; if (b.datas[mid] >= iso) { ans = mid; hi = mid - 1; } else lo = mid + 1; } return ans; };
  return { b: b, N: N, F: F, ibov: carry(b.ibov), ifix: carry(b.ifix), spx: carry(b.spx), ptax: carry(b.ptax), ipcaAte: ipcaAte, ipcaF: ipcaF, idxAt: idxAt, nextIdx: nextIdx };
}

function benchFluxosServidor_(P, contribs, investor) {
  var principalInv = investidorPrincipal_(contribs) || 'Principal';
  var sel = String(investor || 'all');
  var tx = (contribs || []).filter(function (t) {
    return sel === 'all' || String(t.investor || 'Principal') === sel || (t.isAdjustment && sel === principalInv);
  }).slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)) || (Number(a.row) - Number(b.row)); });
  var evs = [], qty = 0, cash = 0;
  var ptaxEm = function (iso) { var i = P.idxAt(iso); return i >= 0 && P.ptax[i] > 0 ? P.ptax[i] : 5; };
  tx.forEach(function (t) {
    if (t.isCoinAdjustment || t.isSupplyOut || t.isSupplyIn || isAaveOriginServer_(t.origin)) return;
    var iso = String(t.date || '').slice(0, 10); if (!iso) return;
    var fx = Number(t.usdBrl) > 0 ? Number(t.usdBrl) : ptaxEm(iso);
    var brl = Number(t.amountUsd) * fx;
    if (t.isAdjustment) {
      cash += brl;
      evs.push({ date: iso, tipo: brl >= 0 ? 'deposito' : 'retirada', brl: brl });
      return;
    }
    if (Number(t.amountUsd) < 0) {
      var f = qty > 0 ? Math.min(1, Math.abs(Number(t.quantity)) / qty) : 0;
      cash += Math.abs(brl);
      evs.push({ date: iso, tipo: 'venda', brl: Math.abs(brl), f: f });
      qty += Number(t.quantity);
      return;
    }
    if (Number(t.amountUsd) > 0) {
      var org = normalizeOrigin_(t.origin);
      if (org === CONTRIBUTION_ORIGIN.CASH || org === CONTRIBUTION_ORIGIN.CASH_SPECIAL) {
        var g = cash > 0 ? Math.min(1, brl / cash) : 1;
        cash -= brl;
        evs.push({ date: iso, tipo: 'recompra', brl: brl, g: g });
      } else {
        evs.push({ date: iso, tipo: 'aporte', brl: brl });
      }
      qty += Number(t.quantity);
    }
  });
  return evs;
}

/**
 * Porta fiel da simulação (dois modos); arredonda só na saída.
 * 658: CDI/IPCA com somas correntes (Σ p/F[i0+1], Σ p/f) atualizadas
 * só em eventos — O(dias+eventos) em vez de O(dias×lotes), com a
 * mesma matemática (retirada escala a soma, como escalava cada lote).
 */
/** Eventos por indice da serie + assinatura dos eventos (658 incr.). */
function benchPorIdx_(P, evs) {
  var porIdx = {};
  var assinatura = evs.map(function (ev) {
    var i = (ev.tipo === 'retirada' || ev.tipo === 'deposito') ? P.idxAt(ev.date) : P.nextIdx(ev.date);
    if (i < 0) i = 0;
    (porIdx[i] = porIdx[i] || []).push(ev);
    return { d: ev.date, i: i, h: benchHash_(JSON.stringify([ev.date, ev.tipo, ev.brl, ev.f || 0, ev.g || 0])) };
  });
  return { porIdx: porIdx, assinatura: assinatura };
}

/**
 * Simulacao de um trecho [i0+1 .. N-1] a partir do estado ao fim do
 * dia i0 (658 incremental): mesma sequencia de operacoes da simulacao
 * completa, logo o trecho e identico ao calculo do zero. Devolve os
 * valores do trecho e checkpoints (estado a cada 21 dias e no fim).
 */
function benchSimularTrecho_(P, porIdx, modo, i0, ini) {
  var N = P.N;
  var somaCdi = ini ? ini.sc : 0, somaIpca = ini ? ini.si : 0;
  var mkIdx = function (u, p) { return { units: u || 0, parked: p || 0 }; };
  var S = {
    ibov: mkIdx(ini && ini.u[0], ini && ini.p[0]),
    ifix: mkIdx(ini && ini.u[1], ini && ini.p[1]),
    spx: mkIdx(ini && ini.u[2], ini && ini.p[2])
  };
  var out = { cdiBruto: [], ibov: [], ipca: [], ifix: [], spx: [] };
  var ckpts = [];
  var valorIdx = function (k, i) { var s = S[k]; if (k === 'spx') return s.units * (P.spx[i] || 0) * (P.ptax[i] || 0) + s.parked; var c = k === 'ibov' ? P.ibov[i] : P.ifix[i]; return s.units * (c || 0) + s.parked; };
  var compraIdx = function (k, i, brl) { var s = S[k]; if (!(brl > 0)) return; if (k === 'spx') { if (P.spx[i] > 0 && P.ptax[i] > 0) s.units += (brl / P.ptax[i]) / P.spx[i]; } else { var c = k === 'ibov' ? P.ibov[i] : P.ifix[i]; if (c > 0) s.units += brl / c; } };
  for (var i = i0 + 1; i < N; i++) {
    var diaF = 1 + (((P.b.cdi && P.b.cdi[i]) || 0) / 100);
    ['ibov', 'ifix', 'spx'].forEach(function (k) { S[k].parked *= diaF; });
    (porIdx[i] || []).forEach(function (ev) {
      if (ev.tipo === 'aporte' || ev.tipo === 'deposito') {
        somaCdi += ev.brl / P.F[i + 1];
        somaIpca += ev.brl / P.ipcaF[i];
        ['ibov', 'ifix', 'spx'].forEach(function (k) { compraIdx(k, i, ev.brl); });
      } else if (ev.tipo === 'retirada') {
        var W = Math.abs(ev.brl);
        var tb = somaCdi * P.F[i + 1]; if (tb > 0) somaCdi *= Math.max(0, 1 - W / tb);
        var ti = somaIpca * P.ipcaF[i]; if (ti > 0) somaIpca *= Math.max(0, 1 - W / ti);
        ['ibov', 'ifix', 'spx'].forEach(function (k) { var tot = valorIdx(k, i); if (tot > 0) { var s2 = Math.max(0, 1 - W / tot); S[k].units *= s2; S[k].parked *= s2; } });
      } else if (ev.tipo === 'venda' && modo === 'espelho') {
        ['ibov', 'ifix', 'spx'].forEach(function (k) {
          var s = S[k]; var vendido = s.units * ev.f; s.units -= vendido;
          if (k === 'spx') s.parked += vendido * (P.spx[i] || 0) * (P.ptax[i] || 0);
          else s.parked += vendido * ((k === 'ibov' ? P.ibov[i] : P.ifix[i]) || 0);
        });
      } else if (ev.tipo === 'recompra' && modo === 'espelho') {
        ['ibov', 'ifix', 'spx'].forEach(function (k) {
          var s = S[k]; var volta = s.parked * ev.g; s.parked -= volta; compraIdx(k, i, volta);
        });
      }
    });
    out.cdiBruto.push(somaCdi * P.F[i + 1]);
    out.ipca.push(somaIpca * P.ipcaF[i]);
    out.ibov.push(valorIdx('ibov', i)); out.ifix.push(valorIdx('ifix', i)); out.spx.push(valorIdx('spx', i));
    if ((i + 1) % 21 === 0 || i === N - 1) {
      ckpts.push({ i: i, d: P.b.datas[i], sc: somaCdi, si: somaIpca, u: [S.ibov.units, S.ifix.units, S.spx.units], p: [S.ibov.parked, S.ifix.parked, S.spx.parked] });
    }
  }
  return { out: out, ckpts: ckpts };
}

function benchSimularServidor_(P, evs, modo) {
  return benchSimularTrecho_(P, benchPorIdx_(P, evs).porIdx, modo, -1, null).out;
}

function benchHash_(texto) {
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, texto, Utilities.Charset.UTF_8);
  return digest.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('').slice(0, 16);
}

function benchSeriesBrutas_(sh) {
  // Leitura unica em bloco (colunas 1-9): series diarias, IPCA mensal e
  // ultimas datas saem da mesma leitura (antes eram duas leituras
  // completas da aba no caminho frio).
  var ult = { linhas: 0, primeira: null, ultima: null, porSerie: { cdi: null, ibov: null, ifix: null, spx: null, ptax: null }, ipcaUltimoMes: null, valores: 0, ipcaMeses: 0, legadas: 0 };
  var mapa = {}, ipca = [], legadas = 0;
  var nLin = sh.getLastRow() - 1;
  if (nLin > 0) {
    var vals = sh.getRange(2, 1, nLin, 9).getValues();
    var campos = ['cdi', 'ibov', 'ifix', 'spx', 'ptax'];
    vals.forEach(function (r) {
      var ym = benchYmCelula_(r[7]);
      if (/^\d{4}-\d{2}$/.test(ym) && r[8] !== '' && r[8] !== null) {
        ipca.push([ym, Number(r[8])]);
        ult.ipcaMeses++;
        if (!ult.ipcaUltimoMes || ym > ult.ipcaUltimoMes) ult.ipcaUltimoMes = ym;
      }
      if (!r[0]) return;
      // 658 (bateria): célula de data legada (Date, escrita antes da
      // correção de fuso) pode guardar valor deslocado de dia/mês —
      // conta para a autocura recoletar e reescrever em texto ISO.
      if (r[0] instanceof Date) legadas++;
      var iso = benchIsoCelula_(r[0]);
      mapa[iso] = {
        cdi: r[1] === '' ? null : Number(r[1]),
        ibov: r[2] === '' ? null : Number(r[2]),
        ifix: r[3] === '' ? null : Number(r[3]),
        spx: r[4] === '' ? null : Number(r[4]),
        ptax: r[5] === '' ? null : Number(r[5])
      };
      ult.linhas++;
      if (!ult.primeira || iso < ult.primeira) ult.primeira = iso;
      if (!ult.ultima || iso > ult.ultima) ult.ultima = iso;
      campos.forEach(function (c, i) {
        var v = r[i + 1];
        if (v !== '' && v !== null && v !== undefined && isFinite(Number(v))) {
          ult.valores++;
          if (!ult.porSerie[c] || iso > ult.porSerie[c]) ult.porSerie[c] = iso;
        }
      });
    });
    ipca.sort(function (a, b) { return a[0] < b[0] ? -1 : 1; });
    ult.legadas = legadas;
  }
  var datas = Object.keys(mapa).sort();
  var col = function (campo, casas) {
    return datas.map(function (iso) {
      var v = mapa[iso][campo];
      return v === null || v === undefined || !isFinite(v) ? null : Number(v.toFixed(casas));
    });
  };
  return {
    datas: datas,
    cdi: col('cdi', 6), ibov: col('ibov', 2), ifix: col('ifix', 4),
    spx: col('spx', 2), ptax: col('ptax', 4), ipca: ipca, ult: ult, legadas: legadas
  };
}

/**
 * Calcula o payload de um investidor a partir das séries completas,
 * grava no CacheService e no armazenamento persistido (último pronto)
 * e atualiza o meta. Devolve null se as séries estiverem incompletas
 * (guarda 656 — quem chama agenda o segundo plano).
 */
/** Monta o payload (mesmo formato da 4.6.43) a partir das simulacoes. */
function benchMontarPayload_(sel, estado, evs, simEsp, simSem, t0) {
  var arred = function (arr) { return arr.map(function (v) { return v === null || v === undefined || !isFinite(v) ? null : Math.round(v * 100) / 100; }); };
  var ult = estado.ult;
  return {
    success: true, vazio: false, preparando: false, investor: sel,
    datas: estado.series.datas,
    ptax: estado.series.ptax,
    sim: {
      espelho: { cdiBruto: arred(simEsp.cdiBruto), ibov: arred(simEsp.ibov), ipca: arred(simEsp.ipca), ifix: arred(simEsp.ifix), spx: arred(simEsp.spx) },
      sempre: { cdiBruto: arred(simSem.cdiBruto), ibov: arred(simSem.ibov), ipca: arred(simSem.ipca), ifix: arred(simSem.ifix), spx: arred(simSem.spx) }
    },
    fluxos: evs.map(function (ev) { return { date: ev.date, tipo: ev.tipo, brl: Math.round(ev.brl * 100) / 100 }; }),
    porSerie: ult.porSerie,
    ipcaUltimoMes: ult.ipcaUltimoMes,
    atualizadoEm: props_().getProperty('BENCH_ATUALIZADO_EM') || '',
    fontes: {
      cdi: 'Banco Central (SGS 12)', ipca: 'Banco Central (SGS 433)',
      ptax: 'Banco Central (PTAX venda, SGS 1)',
      ibov: 'Ibovespa via Yahoo Finance (retorno total)',
      ifix: 'IFIX via XFIX11 (reinveste rendimentos)',
      spx: 'S&P 500 via Yahoo Finance (preço)'
    },
    cacheHit: false,
    geradoMs: Date.now() - t0
  };
}

/** Grava payload + checkpoint (estado p/ reprocesso incremental). */
function benchGravarTudo_(ss, sel, ult, payload, ckpt) {
  var payloadJson = JSON.stringify(payload);
  var dv = dadosVersao_();
  var chave = benchChave_(sel, dv, ult);
  var meta = {
    chave: chave, sel: sel, dv: dv, ultima: ult.ultima, linhas: ult.linhas,
    valores: ult.valores, ipcaMeses: ult.ipcaMeses, ipcaUltimoMes: ult.ipcaUltimoMes,
    geradoEm: new Date().toISOString()
  };
  try {
    cachePutChunked_(chave, payloadJson, 21600);
    var chaves = [];
    try { chaves = JSON.parse(props_().getProperty('BENCH_CACHE_KEYS') || '[]'); } catch (eK) {}
    if (chaves.indexOf(chave) < 0) { chaves.push(chave); props_().setProperty('BENCH_CACHE_KEYS', JSON.stringify(chaves.slice(-8))); }
  } catch (eCache) {}
  try { benchPayloadGravar_(ss, chave, meta, payloadJson); } catch (eP) {
    try { props_().setProperty(benchMetaProp_(sel), JSON.stringify(meta)); } catch (eP2) {}
  }
  if (ckpt) {
    try {
      benchPayloadGravar_(ss, chave + '_ck', { chave: chave + '_ck', sel: sel + '#ck', geradoEm: meta.geradoEm }, JSON.stringify(ckpt));
    } catch (eCk) {}
  }
  return { chave: chave, payloadJson: payloadJson };
}

function benchCkptLer_(ss, chave) {
  try {
    var r = benchPayloadLer_(ss, chave + '_ck');
    if (!r) return null;
    var ck = JSON.parse(r.json);
    return (ck && ck.v === 1 && ck.checkpoints && ck.assinatura) ? ck : null;
  } catch (e) { return null; }
}

/** Junta checkpoints antigos (ate i0) com os novos dos dois modos. */
function benchMesclarCkpts_(antigos, i0, ckEsp, ckSem) {
  var porI = {};
  (antigos || []).forEach(function (c) { if (c.i <= i0) porI[c.i] = c; });
  ckEsp.forEach(function (c) { porI[c.i] = porI[c.i] || { i: c.i, d: c.d }; porI[c.i].e = { sc: c.sc, si: c.si, u: c.u, p: c.p }; });
  ckSem.forEach(function (c) { porI[c.i] = porI[c.i] || { i: c.i, d: c.d }; porI[c.i].s = { sc: c.sc, si: c.si, u: c.u, p: c.p }; });
  return Object.keys(porI).map(function (k) { return porI[k]; }).sort(function (a, b) { return a.i - b.i; });
}

/**
 * Reprocesso incremental (658): re-simula so a partir do checkpoint
 * anterior a primeira mudanca — movimento alterado (assinatura dos
 * eventos), janela de coleta da madrugada (ultimos 3 dias podem ser
 * revisados) ou mes novo de IPCA (muda o fator desde o dia 1 do mes).
 * Sem checkpoint valido devolve null e o calculo completo assume.
 */
function benchTentarIncremental_(ss, sel, estado, P, evs, por, t0) {
  var metaAnt = benchMetaLer_(sel);
  if (!metaAnt) return null;
  var ck = benchCkptLer_(ss, metaAnt.chave);
  if (!ck || ck.sel !== sel) return null;
  var ult = estado.ult;
  if (ck.primeira !== ult.primeira) return null; // cabeca mudou: indices nao valem
  var payloadAnt = null;
  try {
    var hit = cacheGetChunked_(metaAnt.chave);
    if (hit) payloadAnt = JSON.parse(hit);
  } catch (eH) {}
  if (!payloadAnt) {
    try { var pr = benchPayloadLer_(ss, metaAnt.chave); if (pr) payloadAnt = JSON.parse(pr.json); } catch (ePr) {}
  }
  if (!payloadAnt || !payloadAnt.sim || !payloadAnt.datas || payloadAnt.datas[0] !== P.b.datas[0]) return null;
  // primeira mudanca de movimento (assinatura dos eventos)
  var velha = ck.assinatura, nova = por.assinatura, k = 0;
  while (k < velha.length && k < nova.length && velha[k].h === nova[k].h && velha[k].i === nova[k].i) k++;
  var afetadoMov = Infinity;
  if (k < velha.length || k < nova.length) {
    afetadoMov = Math.min(k < velha.length ? velha[k].i : Infinity, k < nova.length ? nova[k].i : Infinity);
  }
  // mudanca de serie: retoma antes da janela revisavel da coleta e
  // antes do mes do IPCA novo (o fator muda desde o dia 1 do mes)
  var resumeSerie = Infinity;
  var contadoresIguais = ck.ultima === ult.ultima && ck.linhas === ult.linhas && ck.valores === ult.valores
    && ck.ipcaMeses === ult.ipcaMeses && ck.ipcaUltimoMes === ult.ipcaUltimoMes;
  if (!contadoresIguais) {
    var limite = toIsoDate_(new Date(fromIsoDate_(ck.ultima).getTime() - 4 * 86400000));
    resumeSerie = P.idxAt(limite);
    if (ult.ipcaUltimoMes !== ck.ipcaUltimoMes && ult.ipcaUltimoMes) {
      resumeSerie = Math.min(resumeSerie, P.idxAt(ult.ipcaUltimoMes + '-01') - 1);
    }
  }
  var resumeMax = Math.min(afetadoMov - 1, resumeSerie);
  if (resumeMax < 0) return null;
  var alvo = null;
  for (var j = 0; j < ck.checkpoints.length; j++) {
    var c = ck.checkpoints[j];
    if (c.i <= resumeMax && P.b.datas[c.i] === c.d && payloadAnt.datas[c.i] === c.d && c.e && c.s) alvo = c;
  }
  if (!alvo) return null;
  var i0 = alvo.i;
  var tEsp = benchSimularTrecho_(P, por.porIdx, 'espelho', i0, alvo.e);
  var tSem = benchSimularTrecho_(P, por.porIdx, 'sempre', i0, alvo.s);
  var emenda = function (velhoArr, trechoArr) {
    var base = (velhoArr || []).slice(0, i0 + 1);
    var novos = trechoArr.map(function (v) { return v === null || v === undefined || !isFinite(v) ? null : Math.round(v * 100) / 100; });
    return base.concat(novos);
  };
  var simEsp = {}, simSem = {};
  ['cdiBruto', 'ibov', 'ipca', 'ifix', 'spx'].forEach(function (campo) {
    simEsp[campo] = emenda(payloadAnt.sim.espelho[campo], tEsp.out[campo]);
    simSem[campo] = emenda(payloadAnt.sim.sempre[campo], tSem.out[campo]);
  });
  // sim ja vem arredondada/emendada: monta sem rearredondar de novo
  var payload = benchMontarPayload_(sel, estado, evs, simEsp, simSem, t0);
  var ckpt = {
    v: 1, sel: sel, primeira: ult.primeira, ultima: ult.ultima, linhas: ult.linhas,
    valores: ult.valores, ipcaMeses: ult.ipcaMeses, ipcaUltimoMes: ult.ipcaUltimoMes,
    assinatura: nova,
    checkpoints: benchMesclarCkpts_(ck.checkpoints, i0, tEsp.ckpts, tSem.ckpts)
  };
  var g = benchGravarTudo_(ss, sel, ult, payload, ckpt);
  return { benchJson: g.payloadJson, cacheHit: false, geradoMs: payload.geradoMs, incremental: true, desdeIdx: i0 + 1, diasReprocessados: P.N - (i0 + 1) };
}

/**
 * Calcula o payload de um investidor a partir das séries completas,
 * grava no CacheService e no armazenamento persistido (último pronto)
 * e atualiza o meta. Devolve null se as séries estiverem incompletas
 * (guarda 656 — quem chama agenda o segundo plano).
 */
function benchComputarPayload_(ss, sel, estado, contribs, t0) {
  var iniNec = benchIniNecDeContribs_(contribs);
  if (!benchSeriesCompletas_(estado, iniNec)) return null;
  var P = benchPrepServidor_(estado.series);
  var evs = benchFluxosServidor_(P, contribs, sel);
  var por = benchPorIdx_(P, evs);
  var inc = null;
  try { inc = benchTentarIncremental_(ss, sel, estado, P, evs, por, t0); } catch (eInc) { inc = null; }
  if (inc) return inc;
  var tEsp = benchSimularTrecho_(P, por.porIdx, 'espelho', -1, null);
  var tSem = benchSimularTrecho_(P, por.porIdx, 'sempre', -1, null);
  var payload = benchMontarPayload_(sel, estado, evs, tEsp.out, tSem.out, t0);
  var ult = estado.ult;
  var ckpt = {
    v: 1, sel: sel, primeira: ult.primeira, ultima: ult.ultima, linhas: ult.linhas,
    valores: ult.valores, ipcaMeses: ult.ipcaMeses, ipcaUltimoMes: ult.ipcaUltimoMes,
    assinatura: por.assinatura,
    checkpoints: benchMesclarCkpts_([], -1, tEsp.ckpts, tSem.ckpts)
  };
  var g = benchGravarTudo_(ss, sel, ult, payload, ckpt);
  return { benchJson: g.payloadJson, cacheHit: false, geradoMs: payload.geradoMs, incremental: false, desdeIdx: 0, diasReprocessados: P.N };
}

/** Gera os payloads de todos os investidores (job/rotina diária). */
function benchGerarPayloads_(ss) {
  var sh = ss.getSheetByName(BENCH_SHEET_);
  if (!sh || sh.getLastRow() < 2) return { ok: false, motivo: 'sem-series' };
  var estado = benchLerEstado_(sh);
  var contribs = readContributions_(ss);
  var sels = ['all'];
  var vistos = {};
  contribs.forEach(function (t) {
    var inv = String(t.investor || 'Principal');
    if (!vistos[inv]) { vistos[inv] = true; sels.push(inv); }
  });
  var t0 = Date.now(), gerados = 0, pulados = 0, dv = dadosVersao_();
  sels.forEach(function (sel) {
    // 658: cache do dia ja pronto e nada mudou -> nao reprocessa
    var meta = benchMetaLer_(sel);
    if (meta && meta.chave === benchChave_(sel, dv, estado.ult)) { pulados++; return; }
    if (benchComputarPayload_(ss, sel, estado, contribs, t0)) gerados++;
  });
  return { ok: gerados + pulados > 0, gerados: gerados, pulados: pulados, ms: Date.now() - t0 };
}

/**
 * Payload do gráfico (658 — segundo plano): serve sempre o cache já
 * pronto. Movimento novo (DATA_VERSION mudou) recalcula na hora —
 * nunca valor velho. Só séries avançaram: serve o último pronto e
 * agenda a regeneração. Sem séries completas: agenda a preparação e
 * devolve o progresso (a tela não espera geração).
 */
function getBenchmarkData(investor) {
  exigirDono_();
  var t0 = Date.now();
  var ss = getSpreadsheet_();
  var sh = ss.getSheetByName(BENCH_SHEET_);
  var sel = String(investor || 'all');
  if (!sh || sh.getLastRow() < 2) {
    benchAgendarJob_(30);
    return { success: true, vazio: true, preparando: true, datas: [], progresso: benchProgresso_(ss) };
  }
  var ult = null;
  try { ult = JSON.parse(props_().getProperty('BENCH_RESUMO') || 'null'); } catch (eU) {}
  if (!ult || !ult.linhas || ult.valores === undefined || ult.legadas === undefined) {
    ult = benchUltimasDatas_(sh);
    if (ult.linhas) { try { props_().setProperty('BENCH_RESUMO', JSON.stringify(ult)); } catch (eU2) {} }
  }
  if (!ult.linhas) {
    benchAgendarJob_(30);
    return { success: true, vazio: true, preparando: true, datas: [], progresso: benchProgresso_(ss) };
  }
  var dv = dadosVersao_();
  var chaveAtual = benchChave_(sel, dv, ult);
  var meta = benchMetaLer_(sel);
  if (meta && String(meta.dv) === String(dv)) {
    var hit = cacheGetChunked_(meta.chave);
    if (hit) {
      if (meta.chave === chaveAtual) return { benchJson: hit, cacheHit: true, geradoMs: Date.now() - t0 };
      benchAgendarJob_(60);
      return { benchJson: hit, cacheHit: true, atualizando: true, geradoMs: Date.now() - t0 };
    }
    var persistido = null;
    try { persistido = benchPayloadLer_(ss, meta.chave); } catch (ePL) {}
    if (persistido) {
      try { cachePutChunked_(meta.chave, persistido.json, 21600); } catch (eCP) {}
      if (meta.chave === chaveAtual) return { benchJson: persistido.json, cacheHit: true, geradoMs: Date.now() - t0 };
      benchAgendarJob_(60);
      return { benchJson: persistido.json, cacheHit: true, atualizando: true, geradoMs: Date.now() - t0 };
    }
  }
  // Movimento mudou (ou ainda não há payload): recalcula na hora se as
  // séries estiverem completas; senão, segundo plano + progresso.
  var estado = benchLerEstado_(sh);
  try { props_().setProperty('BENCH_RESUMO', JSON.stringify(estado.ult)); } catch (eU3) {}
  var contribs = readContributions_(ss);
  var r = benchComputarPayload_(ss, sel, estado, contribs, t0);
  if (!r) {
    benchAgendarJob_(30);
    return { success: true, vazio: true, preparando: true, datas: [], progresso: benchProgresso_(ss) };
  }
  return r;
}
