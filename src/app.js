// RAW is injected by scripts/build.mjs:
// {years:[y0,y1,y2], com:[...], pais:[[name, region, iso2]...], cli:[...],
//  tipo:[account record types], v:[[com, pais, yearIdx, month, tipo, amount, ops, amountYtd, opsYtd]...],
//  prod:[product names; 0 = no product] | null, lin:[[com, pais, yearIdx, month, tipo, cli, inYtd, [[prod, amount]...]]...] | null,
//  c:[[cli, com, pais, yearIdx, tipo, amount, amountYtd]...], obj: {...} | null}
// This file goes through the same {{placeholder}} substitution as head.html.
const YS = RAW.years, NY = [0, 1, 2];
const COLS = ['var(--c0)', 'var(--c1)', 'var(--c2)'];
const V = RAW.v.map(r => ({comercial: RAW.com[r[0]], pais: RAW.pais[r[1]][0], region: RAW.pais[r[1]][1], code: RAW.pais[r[1]][2], y: r[2], mes: r[3], tipo: RAW.tipo[r[4]], importe: r[5], operaciones: r[6], ytd: r[7], ops_ytd: r[8]}));
const OPP = (RAW.open || []).map(r => ({nombre: r[0], cliente: RAW.cli[r[1]], comercial: RAW.com[r[2]], pais: RAW.pais[r[3]][0], region: RAW.pais[r[3]][1], code: RAW.pais[r[3]][2],
  tipo: RAW.tipo[r[4]], etapa: RAW.etapas[r[5]], etapaIdx: r[5], importe: r[6], prob: r[7], cierre: r[8] || '', lineas: r[9]}));
// last 7 days: [name, cli, com, pais, tipo, amount, date, ...extra]
const CAM = RAW.cambios || null;
const camRow = r => ({nombre: r[0], cliente: RAW.cli[r[1]], comercial: RAW.com[r[2]], pais: RAW.pais[r[3]][0], region: RAW.pais[r[3]][1], code: RAW.pais[r[3]][2],
  tipo: RAW.tipo[r[4]], importe: r[5], fecha: r[6], x1: r[7], x2: r[8], lineas: r[9]});
const CW = CAM ? CAM.won.map(camRow) : [], CN = CAM && CAM.nuevas ? CAM.nuevas.map(camRow) : null, CE = CAM && CAM.etapas ? CAM.etapas.map(camRow) : null;
const C = RAW.c.map(r => ({cliente: RAW.cli[r[0]], comercial: RAW.com[r[1]], pais: RAW.pais[r[2]][0], region: RAW.pais[r[2]][1], code: RAW.pais[r[2]][2], y: r[3], tipo: RAW.tipo[r[4]], importe: r[5], ytd: r[6]}));

// ---------- language ----------
// Static page text is translated text node by text node (key = the Spanish text, trimmed).
const EN = {
  'Actualizar ahora': 'Update now',
  'Año fiscal': 'Fiscal year', 'Todos los años': 'All years', 'Top 15 clientes': 'Top 15 customers', 'Cuota': 'Share', 'Operaciones': 'Deals', 'Ticket medio': 'Average deal',
  'Semana': 'Week', 'Exportar a Excel': 'Export to Excel', 'Actualizado': 'Updated', 'Filtros': 'Filters', 'Comparación «mismo periodo»': '"Same period" comparison',
  'Años fiscales': 'Fiscal years', 'Del 1 de abril al 31 de marzo': '1 April to 31 March', 'Fuente': 'Source', 'Hojas de este archivo': 'Sheets in this file', 'Información': 'Information', 'Informe de ventas': 'Sales report',
  'Años fiscales: todo el informe va del 1 de abril al 31 de marzo. «{{Y2}}» es del 1 de abril de {{Y2_INI}} al 31 de marzo de {{Y2_FIN}}.':
    'Fiscal years: the whole report runs from 1 April to 31 March. "{{Y2}}" is 1 April {{Y2_INI}} to 31 March {{Y2_FIN}}.',
  'Cerrar sesión': 'Sign out', 'Informe de leads': 'Leads report',
  'Últimos 7 días': 'Last 7 days', 'Novedades de la semana': 'This week’s news',
  'Ventas cerradas, oportunidades creadas y oportunidades que han cambiado de etapa en Salesforce, con los filtros de comercial, tipo de cliente, región, país y producto.':
    'Closed sales, new opportunities and opportunities that changed stage in Salesforce, with the salesperson, customer type, region, country and product filters.',
  'Ventas cerradas': 'Closed sales', 'operaciones ganadas': 'deals won', 'Oportunidades nuevas': 'New opportunities', 'en importe': 'in value',
  'Cambios de etapa': 'Stage changes', 'avanzan ·': 'moved forward ·', 'retroceden ·': 'moved back ·', 'perdidas': 'lost',
  'Fecha de cierre': 'Close date', 'Creada': 'Created', 'Fecha': 'Date', 'Cambio': 'Change',
  'Avanza': 'Forward', 'Retrocede': 'Back', 'Perdida': 'Lost', 'Ganada': 'Won',
  'Ninguna venta cerrada en estos días con estos filtros.': 'No sales closed in these days with these filters.',
  'Ninguna oportunidad nueva en estos días con estos filtros.': 'No new opportunities in these days with these filters.',
  'Ningún cambio de etapa en estos días con estos filtros.': 'No stage changes in these days with these filters.',
  'No disponible: no se ha podido leer de Salesforce.': 'Not available: it could not be read from Salesforce.',
  'Actualizado el {{ACTUALIZADO}}': 'Updated {{ACTUALIZADO_EN}}',
  'Informe comercial · Uso interno': 'Sales report · Internal use',
  'Evolución de las ventas {{Y0}}–{{Y2}}': 'Sales performance {{Y0}}–{{Y2}}',
  'En {{Y2}} se llevan': 'So far in {{Y2}}, won sales total',
  'en ventas ganadas (': '(',
  'frente al mismo periodo de {{Y1}} y': 'versus the same period of {{Y1}} and',
  'frente al de {{Y0}}. El comercial que más sube en importe es': 'versus {{Y0}}. The salesperson growing most in value is',
  'y el país,': 'and the country,',
  'Comercial': 'Salesperson', 'Región': 'Region', 'País': 'Country', 'Tipo de cliente': 'Customer type', 'Tipo': 'Type',
  'Canal': 'Channel', 'Ventas por tipo de cliente': 'Sales by customer type', 'Resumen por tipo de cliente': 'Summary by customer type',
  'Tipo de cuenta en Salesforce (Record Type): Manufacturer, Distributor, Client u Other. Con los filtros de comercial, región y país. Haz clic en un tipo para ver solo sus ventas. La variación {{Y2S}} vs {{Y1S}} compara el mismo periodo (':
    'Account type in Salesforce (Record Type): Manufacturer, Distributor, Client or Other. With the salesperson, region and country filters. Click a type to see only its sales. The {{Y2S}} vs {{Y1S}} change compares the same period (',
  'Tipo de cliente: tipo de registro (Record Type) de la cuenta en Salesforce: Manufacturer, Distributor, Client u Other.':
    'Customer type: the account Record Type in Salesforce: Manufacturer, Distributor, Client or Other.',
  'Producto': 'Product', 'Todos · buscar…': 'All · search…', 'Sin producto': 'No product',
  'Producto: líneas de producto de cada oportunidad en Salesforce. Con un producto elegido, los importes suman solo sus líneas (los descuentos anotados como línea aparte no se restan), y las operaciones y los clientes, también los nuevos y los perdidos, se refieren solo a ese producto. Lo que no tiene producto en Salesforce aparece como «Sin producto».':
    'Product: product lines of each opportunity in Salesforce. With a product selected, values add up only its lines (discounts entered as a separate line are not subtracted), and deals and customers, including new and lost ones, refer to that product only. Anything with no product in Salesforce shows as "No product".',
  'Todos los tipos': 'All types', 'Sin tipo': 'No type', 'Ventas por tipo': 'Sales by customer type',
  'Quitar filtros': 'Clear filters',
  'Haz clic en un comercial, un tipo de cliente, una región o un país (en los gráficos o en las tablas) para filtrar todo el informe. Vuelve a hacer clic para quitarlo. Haz clic en la cabecera de una columna para ordenar la tabla.':
    'Click a salesperson, customer type, region or country (in the charts or tables) to filter the whole report. Click again to remove it. Click a column header to sort a table.',
  'Ventas ganadas {{Y2}} (': 'Won sales {{Y2}} (',
  'vs mismo periodo {{Y1}}': 'vs same period {{Y1}}',
  'Ventas ganadas {{Y1}}': 'Won sales {{Y1}}', 'Ventas ganadas {{Y0}}': 'Won sales {{Y0}}',
  'vs {{Y0}}': 'vs {{Y0}}', 'Año base': 'Base year',
  'Operaciones ganadas {{Y2}}': 'Deals won {{Y2}}', 'Ticket medio {{Y2}}': 'Average deal {{Y2}}',
  'Clientes con compra {{Y2}}': 'Customers buying in {{Y2}}', 'Países con venta {{Y2}}': 'Countries with sales {{Y2}}',
  'Objetivos {{OBJ_PERIODO}}': 'Targets {{OBJ_PERIODO_EN}}', 'Estado de los objetivos': 'Target status',
  'Ventas ganadas del año fiscal ({{OBJ_PERIODO}}) frente a la previsión por comercial y mercado. La marca roja indica dónde habría que estar hoy si las ventas se repartieran por igual a lo largo del año fiscal ({{RITMO}} transcurrido). Haz clic en un comercial para ver solo sus mercados.':
    'Won sales in the fiscal year ({{OBJ_PERIODO_EN}}) against the forecast by salesperson and market. The red mark shows where we should be today if sales were spread evenly over the fiscal year ({{RITMO}} elapsed). Click a salesperson to see only their markets.',
  'Los objetivos están definidos por comercial y mercado, así que este bloque no aplica el filtro de tipo de cliente, región, país o producto.':
    'Targets are set by salesperson and market, so this block does not apply the customer type, region, country or product filter.',
  'Objetivo del año fiscal': 'Fiscal-year target', 'Vendido desde el 1 de {{OBJ_MES_INI}}': 'Sold since 1 {{OBJ_MES_INI_EN}}',
  'del objetivo': 'of target', 'Falta para el objetivo': 'Left to target', 'Hasta el {{OBJ_FIN}}': 'Until {{OBJ_FIN_EN}}',
  'Frente al ritmo esperado ({{RITMO}})': 'Versus expected pace ({{RITMO}})', 'Diferencia en puntos de cumplimiento': 'Difference in percentage points',
  'Por comercial': 'By salesperson', 'Vendido': 'Sold', 'Ritmo esperado hoy': 'Expected pace today', 'Por mercado': 'By market',
  'Mercado': 'Market', 'Objetivo': 'Target', 'Cumplimiento': 'Achievement', 'Falta': 'Left', 'Estado': 'Status',
  'Ventas': 'Sales', 'Año a año y mes a mes': 'Year by year and month by month',
  'Importe de oportunidades ganadas (Closed Won) por fecha de cierre, con los filtros aplicados. {{Y2}} llega hasta el {{CORTE}}.':
    'Value of won opportunities (Closed Won) by close date, with the filters applied. {{Y2}} runs up to {{CORTE_EN}}.',
  'Ventas por año': 'Sales by year', 'Ventas por mes': 'Sales by month',
  'Equipo comercial': 'Sales team', 'Comerciales': 'Salespeople',
  'Ventas por propietario de la oportunidad, con los filtros de región y país. Haz clic en un comercial para ver solo sus ventas. La variación {{Y2S}} vs {{Y1S}} compara el mismo periodo (':
    'Sales by opportunity owner, with the region and country filters. Click a salesperson to see only their sales. The {{Y2S}} vs {{Y1S}} change compares the same period (',
  'Ventas por comercial y año': 'Sales by salesperson and year',
  'Var. {{Y1S}} vs {{Y0S}}': 'Change {{Y1S}} vs {{Y0S}}', 'Var. {{Y2S}} vs {{Y1S}} (mismo periodo)': 'Change {{Y2S}} vs {{Y1S}} (same period)',
  'Var. {{Y2S}} vs {{Y1S}}': 'Change {{Y2S}} vs {{Y1S}}',
  'Cuota {{Y2}}': 'Share {{Y2}}', 'Operaciones {{Y2}}': 'Deals {{Y2}}',
  'Mercados': 'Markets', 'Regiones y países': 'Regions and countries',
  'País de facturación de la cuenta, con el filtro de comercial. Haz clic en una región o un país para filtrar. La variación {{Y2S}} vs {{Y1S}} compara el mismo periodo (':
    "Account billing country, with the salesperson filter. Click a region or country to filter. The {{Y2S}} vs {{Y1S}} change compares the same period (",
  'Ventas por región': 'Sales by region', 'Resumen por región': 'Summary by region',
  'Cartera': 'Customer base', 'Clientes': 'Customers',
  'Con todos los filtros aplicados. Nuevos: cuentas que compran por primera vez desde {{Y0}}. Perdidos: cuentas que compraron el año anterior y no este (con lo que facturaron ese año anterior).':
    'With all filters applied. New: accounts buying for the first time since {{Y0}}. Lost: accounts that bought the previous year but not this one (with what they spent that previous year).',
  'Captación y retención': 'Acquisition and retention', 'Año': 'Year', 'Clientes nuevos': 'New customers', 'Ventas a nuevos': 'Sales to new',
  'Peso de nuevos': 'Share from new', 'Recurrentes': 'Returning', 'Ventas a recurrentes': 'Sales to returning', 'Perdidos': 'Lost',
  'Ventas perdidas (año anterior)': 'Lost sales (previous year)',
  'Top 15 clientes {{Y0}}–{{Y2}}': 'Top 15 customers {{Y0}}–{{Y2}}', 'Cliente': 'Customer',
  'Cómo se han calculado estos datos': 'How these figures are calculated',
  'Fuente: Salesforce, oportunidades ganadas (IsWon) con fecha de cierre entre el 1 de abril de {{Y0_INI}} y el 31 de marzo de {{Y2_FIN}}, de todos los comerciales y países. Se actualiza automáticamente desde Salesforce.':
    'Source: Salesforce, won opportunities (IsWon) with a close date between 1 April {{Y0_INI}} and 31 March {{Y2_FIN}}, for all salespeople and countries. Updated automatically from Salesforce.',
  'Mismo periodo: las mismas fechas en cada año fiscal, para comparar {{Y2}} con años anteriores de forma justa. Por defecto, del 1 de abril hasta hoy; se puede cambiar con «Comparar del … al …» en los filtros. Los clientes nuevos y perdidos y las ventas por año comparan años fiscales completos.':
    'Same period: the same dates in each fiscal year, so {{Y2}} is compared fairly with earlier years. By default, 1 April to today; it can be changed with "Compare from … to …" in the filters. New and lost customers and sales by year compare full fiscal years.',
  'Comparar del': 'Compare from', 'al': 'to', 'Comparar al': 'Compare to',
  'Las fechas de «Comparar» se aplican igual a cada año fiscal ({{Y2}}, {{Y1}} y {{Y0}}) en todas las comparativas «mismo periodo».':
    'The "Compare" dates apply equally to each fiscal year ({{Y2}}, {{Y1}} and {{Y0}}) in every "same period" comparison.',
  'Filtros: el filtro de comercial afecta a todo menos al gráfico y la tabla de comerciales, que muestran a todos (con el elegido resaltado). Lo mismo ocurre con región y país en sus propias tablas.':
    'Filters: the salesperson filter applies to everything except the salesperson chart and table, which show everyone (with the selected one highlighted). The same goes for region and country in their own tables.',
  'Comercial: propietario actual de la oportunidad.': 'Salesperson: current owner of the opportunity.',
  'País: país de facturación de la cuenta, con las variantes unificadas (por ejemplo España, ESPAÑA y Spain como España).':
    'Country: account billing country, with variants merged (for example España, ESPAÑA and Spain as Spain).',
  'Importes en euros tal como figuran en Salesforce, redondeados al euro. Las oportunidades con importe 0 € o negativo (abonos) cuentan en las ventas por comercial y país, pero no en las de clientes.':
    'Amounts in euros as recorded in Salesforce, rounded to the euro. Opportunities of 0 € or negative (credit notes) count in sales by salesperson and country, but not in customer figures.',
  'Objetivos: previsión de ventas del año fiscal {{OBJ_PERIODO}} por comercial y mercado; cuentan las ventas ganadas con fecha de cierre dentro de ese periodo. Cada venta cuenta para el mercado del comercial que la cierra; si ese comercial no tiene objetivo en ese país, cuenta en su línea «Otros». Las ventas de comerciales sin objetivo se indican aparte.':
    'Targets: sales forecast for the fiscal year {{OBJ_PERIODO_EN}} by salesperson and market; won sales with a close date in that period count. Each sale counts towards the market of the salesperson who closes it; if that salesperson has no target for that country, it counts in their "Other" line. Sales by salespeople without a target are shown separately.',
  'Clientes nuevos y perdidos solo miran desde {{Y0}}: un cliente que compró antes y vuelve cuenta como nuevo.':
    'New and lost customers only look back to {{Y0}}: a customer who bought before and comes back counts as new.',
  'Datos de Salesforce actualizados el {{ACTUALIZADO}} · Uso interno de Fiery Inèdit · Confidencial':
    'Salesforce data updated {{ACTUALIZADO_EN}} · Fiery Inèdit internal use · Confidential',
  // dynamic strings
  'Todos los comerciales': 'All salespeople', 'Todas las regiones': 'All regions', 'Todos los países': 'All countries',
  'Mostrando solo: ': 'Showing only: ', 'Mostrando todos los comerciales, regiones y países.': 'Showing all salespeople, regions and countries.',
  'Sin ventas con estos filtros.': 'No sales with these filters.', 'Clic para filtrar': 'Click to filter', 'operaciones': 'deals',
  'Todos los comerciales con objetivo': 'All salespeople with a target', '(sin objetivo)': '(no target)', 'de': 'of',
  'Conseguido': 'Achieved', 'En línea': 'On track', 'Algo por debajo': 'Slightly behind', 'Por debajo': 'Behind',
  'Ventas ganadas por año': 'Won sales by year', 'Ventas ganadas por mes': 'Won sales by month',
  'Ventas por comercial': 'Sales by salesperson', 'Otros': 'Other', 'Filtros': 'Filters', 'Ordenar': 'Sort',
  'Expandir todo': 'Expand all', 'Contraer todo': 'Collapse all',
  // pipeline
  'Pipeline': 'Pipeline', 'Oportunidades abiertas': 'Open opportunities',
  'Oportunidades que todavía no están cerradas (ni ganadas ni perdidas) y cuya fecha de cierre prevista no ha pasado, con los filtros de comercial, tipo de cliente, región, país y producto. El importe ponderado multiplica cada oportunidad por su probabilidad. Haz clic en una etapa para ver solo sus oportunidades en la lista.':
    'Opportunities that are not closed yet (neither won nor lost) and whose expected close date has not passed, with the salesperson, customer type, region, country and product filters. The weighted value multiplies each opportunity by its probability. Click a stage to see only its opportunities in the list.',
  'Cierre previsto en los próximos 90 días': 'Expected to close in the next 90 days', 'Próximos 90 días': 'Next 90 days',
  'Pipeline abierto': 'Open pipeline', 'oportunidades': 'opportunities', 'Pipeline ponderado': 'Weighted pipeline', 'Importe × probabilidad': 'Value × probability',
  'Cierre previsto antes de fin del año fiscal': 'Expected to close by fiscal year end', 'ponderado': 'weighted', 'Con fecha de cierre vencida': 'Past their close date',
  'oportunidades por actualizar': 'opportunities to update', 'Cierre previsto por mes': 'Expected close by month', 'Importe': 'Value', 'Ponderado': 'Weighted',
  'Por etapa': 'By stage', 'Etapa': 'Stage', 'Oportunidades': 'Opportunities', 'Prob. media': 'Avg. prob.', 'Cierre antes de fin del año fiscal': 'Closing by fiscal year end',
  'Vencidas': 'Overdue', 'Lista de oportunidades': 'Opportunity list', 'Ver todas': 'Show all', 'Ver menos': 'Show fewer', 'Oportunidad': 'Opportunity', 'Prob.': 'Prob.',
  'Cierre previsto': 'Expected close', 'Vencida': 'Overdue', 'Más tarde': 'Later', 'Antes': 'Earlier',
  'Oportunidades abiertas: oportunidades de Salesforce que no están cerradas, con su importe, probabilidad y fecha de cierre prevista. No se incluyen las que tienen la fecha de cierre prevista ya vencida.':
    'Open opportunities: Salesforce opportunities that are not closed, with their value, probability and expected close date. Those whose expected close date has already passed are not included.',
  // regions
  'Europa': 'Europe', 'Asia-Pacífico': 'Asia-Pacific', 'Latinoamérica': 'Latin America', 'Norteamérica': 'North America',
  'Oriente Medio y África': 'Middle East & Africa', 'Sin país': 'No country', 'Sin país en la cuenta': 'No country on account',
};
let LANG = 'es';
try { LANG = localStorage.getItem('informe-lang') === 'en' ? 'en' : 'es'; } catch (e) {}
const T = s => (LANG === 'en' && EN[s] != null ? EN[s] : s);
const MESES = {es: ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'], en: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']};
let DN = null; try { DN = new Intl.DisplayNames(['en'], {type: 'region'}); } catch (e) {}
const CODE_BY_NAME = {}; RAW.pais.forEach(p => { if (p[2]) CODE_BY_NAME[p[0]] = p[2]; });
const paisName = (name, code) => { if (LANG !== 'en') return name; code = code || CODE_BY_NAME[name]; if (code && DN) { try { return DN.of(code); } catch (e) {} } return T(name); };
const regionName = r => T(r);
const mercadoName = m => LANG === 'en' ? m.split(' / ').map(p => p === 'Otros' ? T('Otros') : paisName(p)).join(' / ') : m;

let F;
function setFormats(){
  const L = LANG === 'en' ? d3.formatLocale({decimal: '.', thousands: ',', grouping: [3], currency: ['€', '']}) : d3.formatLocale({decimal: ',', thousands: '.', grouping: [3], currency: ['', ' €']});
  const n0 = L.format(',.0f'), n1 = L.format(',.1f'), n2 = L.format(',.2f');
  const pc = LANG === 'en' ? '%' : ' %';
  F = {
    eur: v => LANG === 'en' ? (v < 0 ? '−€' + n0(-v) : '€' + n0(v)) : n0(v) + ' €',
    short: v => { const a = Math.abs(v), s = v < 0 ? '−' : ''; const b = a >= 1e6 ? n2(a / 1e6) + 'M' : a >= 1e3 ? n0(a / 1e3) + 'k' : n0(a);
      return LANG === 'en' ? s + '€' + b : s + b.replace(/M$/, ' M€').replace(/k$/, ' k€') + (/[Mk]$/.test(b) ? '' : ' €'); },
    pct: v => (v > 0 ? '+' : '') + n1(v * 100) + pc,
    share: v => n1(v * 100) + pc,
    int: v => n0(v),
    diffint: v => (v > 0 ? '+' : '') + n0(v),
    pp: v => (v > 0 ? '+' : '') + n1(v * 100) + (LANG === 'en' ? ' pp' : ' p.p.')
  };
}
const TEXT_NODES = [];
function collectText(){
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const n = w.currentNode, t = n.nodeValue;
    if (!t.trim() || n.parentElement.closest('script,style,[data-k],tbody,select,datalist,.chart,#obj-com,#activos,#prod-nota,#obj-who,#opp-title,#opp-count,#opp-more,#cam-rango,.per,.fo,#lede-fy,#sync-txt')) continue;
    TEXT_NODES.push([n, t]); }
}
function applyLang(){
  setFormats();
  document.documentElement.lang = LANG;
  TEXT_NODES.forEach(([n, es]) => { const k = es.trim(); n.nodeValue = LANG === 'en' && EN[k] != null ? es.replace(k, EN[k]) : es; });
  document.querySelectorAll('[data-aria]').forEach(el => el.setAttribute('aria-label', T(el.dataset.aria)));
  document.querySelectorAll('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
}

// ---------- data ----------
const sum = (a, f) => a.reduce((s, r) => s + f(r), 0);
const S = {comercial: '', tipo: '', region: '', pais: ''};
const match = (r, skip) => ['comercial', 'tipo', 'region', 'pais'].every(k => k === skip || !S[k] || r[k] === S[k]);
function setF(o){ Object.assign(S, o); render(); }
function toggle(k, v, extra){ setF(Object.assign({[k]: S[k] === v ? '' : v}, extra || {})); }
const q = (a, b) => b ? a / b - 1 : null;

// ---------- product filter ----------
// The box takes a product from the list (exact) or any words ("DTF"): then it adds up every product whose name has them all.
// With a product chosen, VS/CS are rebuilt from the product lines; without one they are the full data.
const PROD = RAW.prod || null, LIN = RAW.lin || [];
const prodName = i => i === 0 ? T('Sin producto') : PROD[i];
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const P_ = {set: null, exact: false, text: ''};   // set: chosen product indexes | null
let VS = V, CS = C;
const prodAmount = ls => { let hit = false, a = 0; (ls || []).forEach(l => { if (P_.set.has(l[0])) { hit = true; a += l[1]; } }); return hit ? a : null; };
// rows of opportunities with their amount limited to the chosen products; those without them are left out
function scope(rows){
  if (!P_.set) return rows;
  return rows.map(r => { const a = prodAmount(r.lineas); return a == null ? null : Object.assign({}, r, {importe: a}); }).filter(Boolean);
}
function findProd(text){
  const t = norm(text); if (!t) return {set: null, exact: false};
  const names = PROD.map((p, i) => norm(prodName(i)));
  const ex = names.indexOf(t); if (ex >= 0) return {set: new Set([ex]), exact: true};
  const words = t.split(' ');
  return {set: new Set(names.map((n, i) => words.every(w => n.includes(w)) ? i : -1).filter(i => i >= 0)), exact: false};
}
function setProd(text){
  if (!PROD) return;
  const f = findProd(text);
  if (P_.text === text.trim() && P_.exact === f.exact) return;
  Object.assign(P_, f, {text: text.trim()});
  buildProdSubset();
  render();
}
function buildProdSubset(){
  if (!P_.set) { VS = V; CS = C; }
  else {
    VS = []; CS = [];
    LIN.forEach(r => { const a = prodAmount(r[7]); if (a == null) return;
      const [pais, region, code] = RAW.pais[r[1]], o = {comercial: RAW.com[r[0]], pais, region, code, y: r[2], tipo: RAW.tipo[r[4]], importe: a, ytd: r[6] ? a : 0};
      VS.push(Object.assign({mes: r[3], operaciones: 1, ops_ytd: r[6]}, o));
      if (a > 0) CS.push(Object.assign({cliente: RAW.cli[r[5]]}, o)); });
  }
}
function prodLabel(){
  if (!P_.set) return '';
  if (P_.exact) return prodName([...P_.set][0]);
  const n = P_.set.size;
  return LANG === 'en' ? `products with “${P_.text}” (${n})` : `productos con «${P_.text}» (${n})`;
}
function renderProd(){
  const lab = document.getElementById('lab-prod'), inp = document.getElementById('sel-prod'), nota = document.getElementById('prod-nota');
  if (!PROD) { lab.hidden = true; nota.hidden = true; document.querySelectorAll('.solo-prod').forEach(e => { e.hidden = true; }); return; }
  inp.placeholder = T('Todos · buscar…');
  if (P_.exact && document.activeElement !== inp) inp.value = P_.text = prodName([...P_.set][0]);
  const dl = document.getElementById('dl-prod');
  if (dl.dataset.lang !== LANG) { dl.dataset.lang = LANG;
    dl.replaceChildren(...PROD.map((p, i) => i).filter(i => i || LIN.some(r => r[7].some(l => l[0] === 0))).sort((a, b) => (a ? 1 : 0) - (b ? 1 : 0) || prodName(a).localeCompare(prodName(b), LANG, {numeric: true})).map(i => new Option('', prodName(i)))); }
  nota.hidden = !P_.set; if (!P_.set) return;
  if (!P_.set.size) { nota.textContent = LANG === 'en' ? `No product contains “${P_.text}”.` : `Ningún producto contiene «${P_.text}».`; return; }
  let tot = 0, sin = 0; LIN.forEach(r => { if (r[2] === 2) r[7].forEach(l => { tot += l[1]; if (l[0] === 0) sin += l[1]; }); });
  const pc = tot > 0 && sin > 0 && !P_.set.has(0) ? F.share(sin / tot) : null;
  nota.textContent = LANG === 'en'
    ? 'Values count only the lines of the selected product.' + (pc ? ` ${pc} of ${YS[2]} sales (whole company) have no product in Salesforce, so they cannot show here.` : '')
    : 'Los importes cuentan solo las líneas del producto elegido.' + (pc ? ` El ${pc} de las ventas de ${YS[2]} (total de la empresa) no tiene producto en Salesforce y no puede aparecer aquí.` : '');
}

function resumen(){
  const v = VS.filter(r => match(r)), c = CS.filter(r => match(r));
  const o = NY.map(i => {
    const vy = v.filter(r => r.y === i), cy = c.filter(r => r.y === i);
    return {anio: i, importe: sum(vy, r => r.importe), operaciones: sum(vy, r => r.operaciones), imp_en: sum(vy, r => r.ytd), ops_en: sum(vy, r => r.ops_ytd),
      clientes: new Set(cy.filter(r => r.importe > 0).map(r => r.cliente)).size, cl_en: new Set(cy.filter(r => r.ytd > 0).map(r => r.cliente)).size,
      paises: new Set(vy.filter(r => r.importe > 0).map(r => r.pais)).size, pa_en: new Set(vy.filter(r => r.ytd > 0).map(r => r.pais)).size};
  });
  return o.map((d, i) => { const pr = o[i - 1], pp = o[i - 2]; return Object.assign({}, d, {
    crec_total: pr ? q(d.importe, pr.importe) : null, crec_en: pr ? q(d.imp_en, pr.imp_en) : null, crec_en_2a: pp ? q(d.imp_en, pp.imp_en) : null,
    ticket: d.operaciones ? d.importe / d.operaciones : null,
    var_ticket: pr && d.ops_en && pr.ops_en && pr.imp_en ? (d.imp_en / d.ops_en) / (pr.imp_en / pr.ops_en) - 1 : null,
    var_ops: pr ? q(d.ops_en, pr.ops_en) : null, var_clientes: pr ? q(d.cl_en, pr.cl_en) : null, var_paises: pr ? d.pa_en - pr.pa_en : null}); });
}
function mensual(){
  const FMESES = MESES[LANG].slice(RAW.fs - 1).concat(MESES[LANG].slice(0, RAW.fs - 1));   // fiscal year order, April first
  const rows = FMESES.map((n, i) => ({mes: i + 1, nombre_mes: n, v0: 0, v1: 0, v2: 0}));
  VS.forEach(r => { if (match(r)) rows[r.mes - 1]['v' + r.y] += r.importe; });
  return rows;
}
function group(key, extra){
  const m = {}, K = FOCUS == null ? 2 : FOCUS, vk = 'v' + K;   // share, deals and average deal are for the focused year (by default the current one)
  VS.forEach(r => { if (!match(r, key)) return;
    const o = m[r[key]] = m[r[key]] || Object.assign({[key]: r[key], v0: 0, v1: 0, v2: 0, e0: 0, e1: 0, e2: 0, ops2: 0}, extra ? extra(r) : {});
    o['v' + r.y] += r.importe; o['e' + r.y] += r.ytd; if (r.y === K) o.ops2 += r.operaciones; });
  const rows = Object.values(m).filter(o => FOCUS == null ? (o.v0 || o.v1 || o.v2) : (o[vk] || (K > 0 && o['v' + (K - 1)])));
  const tot = sum(rows, o => o[vk]);
  rows.forEach(o => { o.var_10 = o.v0 ? o.v1 / o.v0 - 1 : null; o.var_21 = o.e1 ? o.e2 / o.e1 - 1 : null; o.cuota = tot ? o[vk] / tot : null; o.ticket = o.ops2 ? o[vk] / o.ops2 : null;
    if (FOCUS != null) o.var_21 = varFocus(o); });
  return rows.sort((a, b) => b[vk] - a[vk] || (K > 0 ? b['v' + (K - 1)] - a['v' + (K - 1)] : 0));
}
function lider(rows, key){ const s = rows.map(o => ({c: o[key], code: o.code, inc: o.e2 - o.e1})).sort((a, b) => b.inc - a.inc); return s.length && s[0].inc > 0 ? s[0] : null; }
function topClientes(){
  const m = {};
  CS.forEach(r => { if (!match(r)) return; const o = m[r.cliente] = m[r.cliente] || {cliente: r.cliente, comercial: r.comercial, tipo: r.tipo, pais: r.pais, code: r.code, v0: 0, v1: 0, v2: 0, e1: 0, e2: 0}; o['v' + r.y] += r.importe; if (r.y > 0) o['e' + r.y] += r.ytd; });
  const rows = Object.values(m); rows.forEach(o => { o.total = FOCUS == null ? o.v0 + o.v1 + o.v2 : o['v' + FOCUS]; o.var_21 = FOCUS == null ? (o.e1 ? o.e2 / o.e1 - 1 : null) : varFocus(o); });
  return rows.filter(o => o.total > 0).sort((a, b) => b.total - a.total).slice(0, 15);
}
function dinamica(){
  const m = {};
  CS.forEach(r => { if (!match(r) || !(r.importe > 0)) return; const o = m[r.cliente] = m[r.cliente] || [0, 0, 0]; o[r.y] += r.importe; });
  const acc = Object.values(m);
  return [1, 2].filter(y => FOCUS == null || y === FOCUS).map(y => { let nN = 0, vN = 0, nR = 0, vR = 0, nL = 0, vL = 0;
    acc.forEach(v => { const prev = y === 1 ? v[0] > 0 : (v[0] > 0 || v[1] > 0);
      if (v[y] > 0) { if (prev) { nR++; vR += v[y]; } else { nN++; vN += v[y]; } }
      if (v[y - 1] > 0 && !(v[y] > 0)) { nL++; vL += v[y - 1]; } });
    return {anio: YS[y], nuevos: nN, importe_nuevos: vN, peso_nuevos: (vN + vR) ? vN / (vN + vR) : null, recurrentes: nR, importe_recurrentes: vR, perdidos: nL, importe_perdidos: vL}; });
}

// ---------- objetivos ----------
// Each target row is (mercado, countries, comercial, target). A sale of the current year counts for the
// comercial's row whose countries include it; anything else of that comercial counts as their "Otros".
function objetivos(){
  const O = RAW.obj; if (!O) return null;
  const rows = O.rows.map(r => Object.assign({}, r, {real: 0}));
  const byCom = {};
  rows.forEach(r => { (byCom[r.com] = byCom[r.com] || []).push(r); });
  const sinObj = {};
  // fiscal year: from month ini[1] of year ini[0] to the month before, one year later
  const inFY = v => v.y === 2;   // targets follow the report's fiscal year
  V.forEach(v => { if (!inFY(v)) return;
    const mine = byCom[v.comercial];
    if (!mine) { sinObj[v.comercial] = (sinObj[v.comercial] || 0) + v.importe; return; }
    const r = mine.find(x => x.c && x.c.includes(v.code)) || mine.find(x => !x.c);
    if (r) r.real += v.importe; else sinObj[v.comercial] = (sinObj[v.comercial] || 0) + v.importe;
  });
  const sel = rows.filter(r => !S.comercial || r.com === S.comercial);
  const t = sum(sel, r => r.t), real = sum(sel, r => r.real);
  const pct = t ? real / t : null;
  const coms = Object.keys(byCom).map(com => { const rs = byCom[com]; const tt = sum(rs, r => r.t), rr = sum(rs, r => r.real); return {com, t: tt, real: rr, pct: tt ? rr / tt : null}; }).sort((x, y) => y.t - x.t);
  const mer = {};
  sel.forEach(r => { const o = mer[r.m] = mer[r.m] || {m: r.m, coms: [], t: 0, real: 0}; o.coms.push(r.com); o.t += r.t; o.real += r.real; });
  const mercados = Object.values(mer).map(o => Object.assign(o, {pct: o.t ? o.real / o.t : null})).sort((x, y) => y.t - x.t);
  return {anio: O.anio, ritmo: O.ritmo, objetivo: t, real, pct, falta: Math.max(0, t - real), ritmo_dif: pct == null ? null : pct - O.ritmo,
    coms, mercados, sinObj: Object.entries(sinObj).filter(([, v]) => v).map(([com, v]) => ({com, real: v}))};
}
function estado(pct, ritmo){
  if (pct == null) return ['—', '', -1];
  if (pct >= 1) return [T('Conseguido'), 'st-ok', 3];
  if (pct >= ritmo - 0.05) return [T('En línea'), 'st-ok', 2];
  if (pct >= ritmo - 0.15) return [T('Algo por debajo'), 'st-warn', 1];
  return [T('Por debajo'), 'st-bad', 0];
}
function progressEl(pct, ritmo){
  const w = document.createElement('div'); w.className = 'prog';
  const bar = document.createElement('div'); bar.className = 'prog-track';
  const fill = document.createElement('span'); fill.className = 'prog-fill' + (pct != null && pct < ritmo - 0.15 ? ' low' : ''); fill.style.width = Math.min(100, (pct || 0) * 100) + '%';
  const mark = document.createElement('i'); mark.className = 'prog-mark'; mark.style.left = (ritmo * 100) + '%'; mark.title = T('Ritmo esperado hoy');
  bar.append(fill, mark);
  const lab = document.createElement('span'); lab.className = 'prog-lab'; lab.textContent = pct == null ? '—' : F.share(pct);
  w.append(bar, lab); return w;
}
function renderObjetivos(){
  const o = objetivos(); const sec = document.getElementById('obj-block');
  if (!o) { sec.hidden = true; return null; }
  sec.hidden = false;
  document.getElementById('obj-aviso').hidden = !(S.region || S.pais || S.tipo || P_.set);
  document.getElementById('obj-who').textContent = S.comercial ? (o.coms.some(c => c.com === S.comercial) ? S.comercial : S.comercial + ' ' + T('(sin objetivo)')) : T('Todos los comerciales con objetivo');
  const box = document.getElementById('obj-com'); box.replaceChildren();
  o.coms.forEach(c => {
    const row = document.createElement('div'); row.className = 'objrow hit' + (S.comercial && S.comercial !== c.com ? ' dim' : '') + (S.comercial === c.com ? ' on' : '');
    row.tabIndex = 0; row.onclick = () => toggle('comercial', c.com); row.onkeydown = e => { if (e.key === 'Enter') toggle('comercial', c.com); };
    const head = document.createElement('div'); head.className = 'objrow-h';
    const n = document.createElement('b'); n.textContent = c.com;
    const v = document.createElement('span'); v.textContent = F.short(c.real) + ' ' + T('de') + ' ' + F.short(c.t);
    const [st, cls] = estado(c.pct, o.ritmo); const s = document.createElement('span'); s.className = 'st ' + cls; s.textContent = st;
    head.append(n, v, s);
    row.append(head, progressEl(c.pct, o.ritmo)); box.append(row);
  });
  o.sinObj.filter(c => !S.comercial || c.com === S.comercial).forEach(c => {
    const p = document.createElement('p'); p.className = 'note';
    const has = o.coms.some(x => x.com === c.com);
    p.textContent = LANG === 'en'
      ? `${c.com}: ${F.eur(c.real)} sold in ${o.anio} ${has ? 'outside their target markets (not counted above).' : 'with no target assigned.'}`
      : `${c.com}: ${F.eur(c.real)} vendidos en ${o.anio} ${has ? 'fuera de sus mercados con objetivo (no cuentan arriba).' : 'sin objetivo asignado.'}`;
    box.append(p); });
  rowsInto(document.getElementById('t-obj'), o.mercados.map(m => { const [st, cls, rank] = estado(m.pct, o.ritmo); const left = Math.max(0, m.t - m.real); return {cells: [
    [mercadoName(m.m)], [[...new Set(m.coms)].join(', '), 'l'], N(m.t, 'eur'), N(m.real, 'eur'), [progressEl(m.pct, o.ritmo), 'pc', m.pct], N(left, 'eur'), [st, 'st ' + cls, rank]]}; }));
  return o;
}


// ---------- pipeline (open opportunities) ----------
const SP = {etapa: '', todas: false};
function pipeline(){
  if (!OPP.length) return null;
  const hoy = RAW.hoy, finAnio = RAW.fyFin;   // end of the current fiscal year
  const o = scope(OPP).filter(r => match(r) && (!r.cierre || r.cierre >= hoy));
  const pond = r => r.importe * (r.prob == null ? 0 : r.prob / 100);
  const d90 = new Date(Date.UTC(+hoy.slice(0, 4), +hoy.slice(5, 7) - 1, +hoy.slice(8, 10) + 90)).toISOString().slice(0, 10);
  const anio = o.filter(r => r.cierre && r.cierre <= finAnio), prox = o.filter(r => r.cierre && r.cierre <= d90);
  const res = {total: sum(o, r => r.importe), n: o.length, pond: sum(o, pond), anio: sum(anio, r => r.importe), anio_pond: sum(anio, pond),
    prox: sum(prox, r => r.importe), prox_n: prox.length, rows: o, pondF: pond};
  // by stage, in Salesforce stage order
  const st = {};
  o.forEach(r => { const s = st[r.etapa] = st[r.etapa] || {etapa: r.etapa, idx: r.etapaIdx, n: 0, importe: 0, pond: 0, probSum: 0, probN: 0};
    s.n++; s.importe += r.importe; s.pond += pond(r); if (r.prob != null) { s.probSum += r.prob; s.probN++; } });
  res.etapas = Object.values(st).map(s => Object.assign(s, {prob: s.probN ? s.probSum / s.probN / 100 : null})).sort((x, y) => x.idx - y.idx);
  // by salesperson
  const cm = {};
  o.forEach(r => { const c = cm[r.comercial] = cm[r.comercial] || {comercial: r.comercial, n: 0, importe: 0, pond: 0, anio: 0, prox: 0};
    c.n++; c.importe += r.importe; c.pond += pond(r); if (r.cierre && r.cierre <= finAnio) c.anio += r.importe; if (r.cierre && r.cierre <= d90) c.prox += r.importe; });
  res.coms = Object.values(cm).sort((x, y) => y.importe - x.importe);
  // by expected close month: the next 12 months, then later
  const [hy, hm] = hoy.split('-').map(Number);
  const months = [];
  for (let i = 0; i < 12; i++) { const d = new Date(Date.UTC(hy, hm - 1 + i, 1)); months.push(d.toISOString().slice(0, 7)); }
  const buckets = [].concat(months.map(m => ({k: m, label: MESES[LANG][+m.slice(5) - 1] + ' ' + m.slice(2, 4), importe: 0, pond: 0})), [{k: 'later', label: T('Más tarde'), importe: 0, pond: 0}]);
  const bi = Object.fromEntries(buckets.map((b, i) => [b.k, i]));
  o.forEach(r => { if (!r.cierre) return; const k = bi[r.cierre.slice(0, 7)] != null ? r.cierre.slice(0, 7) : 'later';
    const b = buckets[bi[k]]; b.importe += r.importe; b.pond += pond(r); });
  res.meses = buckets;
  return res;
}
const fmtDate = s => { if (!s) return '—'; const [y, m, d] = s.split('-'); return LANG === 'en' ? `${+d} ${MESES.en[+m - 1]} ${y}` : `${d}/${m}/${y}`; };
function drawPipe(el, rows){
  el.replaceChildren(); if (!rows.some(r => r.importe)) return emptyMsg(el);
  const tip = tipFor(el);
  const W = el.clientWidth || 400, H = 260, mb = 40;
  const svg = d3.select(el).insert('svg', '.tip').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', T('Cierre previsto por mes'));
  const max = d3.max(rows, r => r.importe) || 1;
  const y = d3.scaleLinear().domain([0, max]).nice().range([H - mb, 10]);
  const ticks = y.ticks(4); const ml = measure(svg, ticks.map(F.short)) + 8;
  const x = d3.scaleBand().domain(rows.map(r => r.k)).range([ml, W]).padding(0.2);
  ticks.forEach(t => { svg.append('line').attr('x1', ml).attr('x2', W).attr('y1', y(t)).attr('y2', y(t)).style('stroke', 'var(--grid)');
    svg.append('text').attr('x', ml - 6).attr('y', y(t)).attr('dy', '0.35em').attr('text-anchor', 'end').text(F.short(t)); });
  rows.forEach((r, i) => {
    const g = svg.append('g');
    g.append('rect').attr('x', x(r.k)).attr('width', x.bandwidth()).attr('y', y(r.importe)).attr('height', y(0) - y(r.importe)).style('fill', 'var(--c1)');
    g.append('rect').attr('x', x(r.k) + x.bandwidth() * 0.2).attr('width', x.bandwidth() * 0.6).attr('y', y(r.pond)).attr('height', y(0) - y(r.pond)).style('fill', 'var(--c2)');
    const step = W < 520 ? 2 : 1;
    if (i % step === 0 || i === rows.length - 1) svg.append('text').attr('x', x(r.k) + x.bandwidth() / 2).attr('y', H - mb + 16).attr('text-anchor', 'middle').text(r.label);
    g.append('rect').attr('x', x(r.k)).attr('width', x.bandwidth()).attr('y', 0).attr('height', H - mb).style('fill', 'transparent')
      .on('mousemove', ev => tip.show(ev, r.label + '\n' + T('Importe') + ': ' + F.eur(r.importe) + '\n' + T('Ponderado') + ': ' + F.eur(r.pond))).on('mouseleave', () => tip.hide());
  });
  svg.append('line').attr('x1', ml).attr('x2', W).attr('y1', y(0)).attr('y2', y(0)).style('stroke', 'var(--axis)');
}
function renderPipeline(){
  const p = pipeline(); const sec = document.getElementById('pipe-block');
  if (!p) { sec.hidden = true; return null; }
  sec.hidden = false;
  drawPipe(document.getElementById('ch-pipe'), p.meses);
  rowsInto(document.getElementById('t-etapa'), p.etapas.map(s => ({sel: SP.etapa === s.etapa, onClick: () => { SP.etapa = SP.etapa === s.etapa ? '' : s.etapa; render(); }, cells: [
    [s.etapa, '', s.idx], N(s.n, 'int'), N(s.importe, 'eur'), SH(s.prob), N(s.pond, 'eur')]})));
  rowsInto(document.getElementById('t-pcom'), p.coms.map(c => ({sel: S.comercial === c.comercial, onClick: () => toggle('comercial', c.comercial), cells: [
    [c.comercial], N(c.n, 'int'), N(c.importe, 'eur'), N(c.pond, 'eur'), N(c.prox, 'eur'), N(c.anio, 'eur')]})));
  let list = p.rows.filter(r => !SP.etapa || r.etapa === SP.etapa);
  const total = list.length;
  const tb = document.getElementById('t-opp');
  const all = list.map(r => { return {cells: [
    [r.nombre, 'oname'], [r.cliente, 'l'], [r.comercial, 'l'], [T(r.tipo), 'l'], [paisName(r.pais, r.code), 'l'], [r.etapa, 'l', r.etapaIdx],
    N(r.importe, 'eur'), [r.prob == null ? '—' : F.share(r.prob / 100), '', r.prob], N(p.pondF(r), 'eur'),
    [fmtDate(r.cierre), '', r.cierre || null]]}; });
  // default order: largest value first; the 50 first unless "show all"
  const sorted = SORT['t-opp'] ? sortRows('t-opp', all) : all.slice().sort((x, y) => (y.cells[6][2] || 0) - (x.cells[6][2] || 0));
  const shown = SP.todas ? sorted : sorted.slice(0, 50);
  tb._rows = all; tb._limit = SP.todas ? null : 50;
  rowsInto(tb, all);
  document.getElementById('opp-title').textContent = T('Lista de oportunidades') + (SP.etapa ? ' · ' + SP.etapa : '');
  document.getElementById('opp-count').textContent = (LANG === 'en' ? `Showing ${Math.min(shown.length, total)} of ${total}` : `Mostrando ${Math.min(shown.length, total)} de ${total}`);
  const more = document.getElementById('opp-more'); more.hidden = total <= 50; more.textContent = SP.todas ? T('Ver menos') : T('Ver todas');
  return p;
}

// ---------- what changed in the last 7 days ----------
function stageMove(from, to){
  const st = (CAM && CAM.st) || {}, a = st[from], b = st[to];
  if (b && b.won) return ['Ganada', 'up', 'won'];
  if (b && b.closed) return ['Perdida', 'down', 'lost'];
  if (a && b) return b.o > a.o ? ['Avanza', 'up', 'up'] : ['Retrocede', 'down', 'down'];
  return ['', '', ''];
}
function renderCambios(){
  const blk = document.getElementById('cambios-block');
  if (!CAM) { blk.hidden = true; return null; }
  const w = scope(CW).filter(r => match(r)), n = CN ? scope(CN).filter(r => match(r)) : [], e = CE ? scope(CE).filter(r => match(r)) : [];
  const moves = e.map(r => stageMove(r.x1, r.x2)[2]);
  const [dy, dm, dd] = CAM.desde.split('-').map(Number), [hy, hm, hd] = RAW.hoy.split('-').map(Number);
  document.getElementById('cam-rango').textContent = LANG === 'en'
    ? `From ${dd} ${MESES.en[dm - 1]} to ${hd} ${MESES.en[hm - 1]} ${hy}.`
    : `Del ${dd}/${String(dm).padStart(2, '0')} al ${hd}/${String(hm).padStart(2, '0')}/${hy}.`;
  const byDate = (a, b) => (b.cells[0][2] || '').localeCompare(a.cells[0][2] || '');
  const nameCells = r => [[r.nombre || '—', 'oname'], [r.cliente, 'l'], [r.comercial, 'l']];
  const sortDefault = (id, rows) => SORT[id] ? rows : rows.slice().sort(byDate);
  rowsInto(document.getElementById('t-cwon'), sortDefault('t-cwon', w.map(r => ({cells: [[fmtDate(r.fecha), '', r.fecha], ...nameCells(r), [paisName(r.pais, r.code), 'l'], N(r.importe, 'eur')]}))));
  const tn = document.getElementById('t-cnew');
  if (CN) rowsInto(tn, sortDefault('t-cnew', n.map(r => ({cells: [[fmtDate(r.fecha), '', r.fecha], ...nameCells(r), [r.x1, 'l'], N(r.importe, 'eur'), [fmtDate(r.x2), '', r.x2 || null]]}))));
  else { tn.dataset.empty = 'No disponible: no se ha podido leer de Salesforce.'; rowsInto(tn, []); }
  const te = document.getElementById('t-cstage');
  if (CE) rowsInto(te, sortDefault('t-cstage', e.map(r => {
    const [lab, cls] = stageMove(r.x1, r.x2);
    const cell = document.createElement('span');
    const from = document.createElement('span'); from.textContent = r.x1;
    const arr = document.createElement('span'); arr.className = 'arr'; arr.textContent = '→';
    const to = document.createElement('b'); to.textContent = r.x2;
    cell.append(from, arr, to);
    if (lab) { const t = document.createElement('span'); t.className = 'tag ' + cls; t.textContent = T(lab); cell.append(t); }
    return {cells: [[fmtDate(r.fecha), '', r.fecha], ...nameCells(r), [cell, 'chg', r.x1 + ' → ' + r.x2], N(r.importe, 'eur')]};
  })));
  else { te.dataset.empty = 'No disponible: no se ha podido leer de Salesforce.'; rowsInto(te, []); }
  return {won: sum(w, r => r.importe), won_n: w.length, nuevas: CN ? sum(n, r => r.importe) : null, nuevas_n: CN ? n.length : null,
    etapas_n: CE ? e.length : null, avanzan: CE ? moves.filter(m => m === 'up' || m === 'won').length : null,
    retroceden: CE ? moves.filter(m => m === 'down').length : null, perdidas: CE ? moves.filter(m => m === 'lost').length : null};
}

// ---------- one fiscal year at a time: that year's figures plus its change versus the year before ----------
let FOCUS = null;   // null = all three years; 0, 1 or 2 = that fiscal year only
const YK = () => FOCUS == null ? [0, 1, 2] : FOCUS === 0 ? [0] : [FOCUS - 1, FOCUS];   // years drawn in charts
// change of the focused year: the current year against the same period of the year before, a past year as full years
const varFocus = o => FOCUS === 2 ? (o.e1 ? o.e2 / o.e1 - 1 : null) : FOCUS === 1 ? (o.v0 ? o.v1 / o.v0 - 1 : null) : null;
function applyFocus(){
  const on = FOCUS != null;
  document.body.classList.toggle('focus', on);
  document.body.classList.toggle('focus-past', on && FOCUS < 2);
  document.querySelectorAll('th[data-yr]').forEach(th => { th.hidden = on && +th.dataset.yr !== FOCUS; });
  document.querySelectorAll('th[data-var="10"]').forEach(th => { th.hidden = on; });
  document.querySelectorAll('th[data-var="f"]').forEach(th => { th.hidden = on && FOCUS === 0;
    th.querySelector('.fo').textContent = on && FOCUS > 0 ? (LANG === 'en' ? 'Change vs ' : 'Var. vs ') + YS[FOCUS - 1] + (FOCUS === 2 ? (LANG === 'en' ? ' (same period)' : ' (mismo periodo)') : '') : ''; });
  document.querySelectorAll('th[data-cur]').forEach(th => { th.querySelector('.fo').textContent = on ? T(th.dataset.cur) + ' ' + YS[FOCUS] : ''; });
  document.querySelectorAll('.fo[data-fo="y"]').forEach(el => { el.textContent = on ? YS[FOCUS] : ''; });
  document.querySelectorAll('.card[data-yr], .legend [data-yr]').forEach(el => { el.hidden = on && !YK().includes(+el.dataset.yr); });
  document.querySelectorAll('.kpis .card[data-yr]').forEach(el => { el.hidden = on && +el.dataset.yr !== FOCUS; });
  const past = on && FOCUS < 2, lf = document.getElementById('lede-fy');
  document.getElementById('lede-main').hidden = past; lf.hidden = !past;
  if (past) {
    const r = resumen()[FOCUS], pr = FOCUS > 0 ? resumen()[FOCUS - 1] : null, ch = pr && pr.importe ? r.importe / pr.importe - 1 : null;
    const b = document.createElement('b'); b.textContent = F.short(r.importe);
    const c = document.createElement('b'); if (ch != null) { c.textContent = F.pct(ch); c.className = ch > 0 ? 'good' : ch < 0 ? 'bad' : ''; }
    lf.replaceChildren(LANG === 'en' ? `In ${YS[FOCUS]} (1 April – 31 March), won sales totalled ` : `En ${YS[FOCUS]} (del 1 de abril al 31 de marzo) se ganaron `, b,
      LANG === 'en' ? ` across ${F.int(r.operaciones)} deals` : ` en ventas con ${F.int(r.operaciones)} operaciones`,
      ...(ch != null ? [LANG === 'en' ? ': ' : ': ', c, LANG === 'en' ? ` versus ${YS[FOCUS - 1]}.` : ` frente a ${YS[FOCUS - 1]}.`] : ['.']));
  }
}

// ---------- comparison period: the same dates in each fiscal year ----------
// a date's position in the fiscal year is (month within the fiscal year) * 100 + day, e.g. 1 April = 101
const posOf = iso => { const m = +iso.slice(5, 7), d = +iso.slice(8, 10); return (((m - RAW.fs + 12) % 12) + 1) * 100 + d; };
const PER_DEF = {desde: document.getElementById('per-desde').min, hasta: RAW.hoy};
const PER = Object.assign({}, PER_DEF);
function applyPeriod(){
  const a = posOf(PER.desde), b = posOf(PER.hasta), inP = p => p >= a && p <= b;
  V.forEach(v => { v.ytd = 0; v.ops_ytd = 0; }); C.forEach(c => { c.ytd = 0; });
  (RAW.d || []).forEach(([vi, ci, p, amt]) => { if (!inP(p)) return; V[vi].ytd += amt; V[vi].ops_ytd += 1; if (ci >= 0) C[ci].ytd += amt; });
  V.forEach(v => { v.ytd = Math.round(v.ytd); }); C.forEach(c => { c.ytd = Math.round(c.ytd); });
  LIN.forEach(r => { if (r[8] != null) r[6] = inP(r[8]) ? 1 : 0; });
  buildProdSubset();
}
const perDefault = () => PER.desde === PER_DEF.desde && PER.hasta === PER_DEF.hasta;
function perText(kind){
  const [, m1, d1] = PER.desde.split('-').map(Number), [, m2, d2] = PER.hasta.split('-').map(Number);
  const longM = LANG === 'en' ? ['January','February','March','April','May','June','July','August','September','October','November','December']
    : ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const shortM = MESES[LANG].map(x => x.toLowerCase());
  const sh = (d, m) => LANG === 'en' ? `${d} ${MESES.en[m - 1]}` : `${d} ${shortM[m - 1]}`;
  const toToday = PER.desde === PER_DEF.desde && PER.hasta === RAW.hoy;
  if (kind === 'l') return toToday ? (LANG === 'en' ? `up to ${d2} ${longM[m2 - 1]}` : `hasta el ${d2} de ${longM[m2 - 1]}`)
    : (LANG === 'en' ? `${d1} ${longM[m1 - 1]} to ${d2} ${longM[m2 - 1]}` : `del ${d1} de ${longM[m1 - 1]} al ${d2} de ${longM[m2 - 1]}`);
  if (kind === 'c' && toToday) return LANG === 'en' ? `to today, ${sh(d2, m2)}` : `hasta hoy, ${sh(d2, m2)}`;
  return `${sh(d1, m1)} – ${sh(d2, m2)}`;
}
function setPeriod(){
  const i1 = document.getElementById('per-desde'), i2 = document.getElementById('per-hasta');
  const ok = v => v && v >= i1.min && v <= i1.max;
  let a = ok(i1.value) ? i1.value : PER_DEF.desde, b = ok(i2.value) ? i2.value : PER_DEF.hasta;
  if (a > b) [a, b] = [b, a];
  i1.value = a; i2.value = b;
  if (a === PER.desde && b === PER.hasta) return;
  Object.assign(PER, {desde: a, hasta: b});
  applyPeriod(); render();
}
['per-desde', 'per-hasta'].forEach(id => document.getElementById(id).addEventListener('change', setPeriod));

// ---------- export to Excel: one sheet per table, with the filters and dates in use ----------
// Styled with the Fiery Inèdit design system: Exo 2, dark blue #002578 headers, Fiery red #ef3344 accent,
// light gray #f2f3f4 bands, borders in dark blue at 18 % (#D1D8E7), notes in cool gray #646468.
const XL = (() => {
  const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files){   // minimal zip without compression; data is text or Uint8Array
    const enc = new TextEncoder(), parts = [], central = []; let off = 0;
    files.forEach(([name, data]) => {
      const nb = enc.encode(name), db = typeof data === 'string' ? enc.encode(data) : data, crc = crc32(db);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint32(14, crc, true);
      h.setUint32(18, db.length, true); h.setUint32(22, db.length, true); h.setUint16(26, nb.length, true);
      parts.push(h, nb, db);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint32(16, crc, true);
      c.setUint32(20, db.length, true); c.setUint32(24, db.length, true); c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
      central.push(c, nb); off += 30 + nb.length + db.length;
    });
    const size = central.reduce((a, x) => a + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...central, e], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  }
  const esc = t => String(t).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const col = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const serial = iso => (Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) - Date.UTC(1899, 11, 30)) / 864e5;
  // ---- styles (design system tokens)
  const FONT = 'Exo 2', INK = 'FF3F3F3F', BLUE = 'FF002578', RED = 'FFEF3344', GRAY = 'FF646468', BAND = 'FFF2F3F4', LINE = 'FFD1D8E7';
  const fonts = [`<font><sz val="10"/><color rgb="${INK}"/><name val="${FONT}"/></font>`,                 // 0 body
    `<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="${FONT}"/></font>`,                          // 1 header
    `<font><b/><sz val="18"/><color rgb="${BLUE}"/><name val="${FONT}"/></font>`,                           // 2 title
    `<font><b/><sz val="9"/><color rgb="${RED}"/><name val="${FONT}"/></font>`,                             // 3 eyebrow
    `<font><b/><sz val="10"/><color rgb="${BLUE}"/><name val="${FONT}"/></font>`,                           // 4 label
    `<font><i/><sz val="9"/><color rgb="${GRAY}"/><name val="${FONT}"/></font>`,                            // 5 note
    `<font><b/><sz val="13"/><color rgb="${BLUE}"/><name val="${FONT}"/></font>`];                          // 6 sheet title
  const fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>',
    `<fill><patternFill patternType="solid"><fgColor rgb="${BLUE}"/></patternFill></fill>`, `<fill><patternFill patternType="solid"><fgColor rgb="${BAND}"/></patternFill></fill>`];
  const borders = ['<border/>', `<border><bottom style="thin"><color rgb="${LINE}"/></bottom></border>`, `<border><bottom style="medium"><color rgb="${RED}"/></bottom></border>`];
  const numFmts = {eur: 164, pct: 165, date: 166, int: 3, dec: 4, txt: 0};
  const XF = [], xf = (font, fill, border, fmt, align) => { XF.push(`<xf numFmtId="${fmt}" fontId="${font}" fillId="${fill}" borderId="${border}" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"${align || ''}/></xf>`); return XF.length - 1; };
  xf(0, 0, 0, 0);
  const S = {header: xf(1, 2, 2, 0, ' horizontal="center" wrapText="1"'), title: xf(2, 0, 0, 0), eyebrow: xf(3, 0, 0, 0), label: xf(4, 0, 1, 0),
    note: xf(5, 0, 0, 0, ' wrapText="0"'), sheetTitle: xf(6, 0, 0, 0), value: xf(0, 0, 1, 0, ' wrapText="1"')};
  // data cells, plain and banded: S.cell[band][kind]; S.link[band] for cells with a link
  S.cell = [0, 3].map(fill => Object.fromEntries(Object.entries(numFmts).map(([k, f]) => [k, xf(0, fill, 1, f, k === 'txt' ? '' : ' horizontal="right"')])));
  S.link = [0, 3].map(fill => xf(4, fill, 1, 0));
  const STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    + '<numFmts count="3"><numFmt numFmtId="164" formatCode="#,##0 &quot;€&quot;"/><numFmt numFmtId="165" formatCode="0.0%"/><numFmt numFmtId="166" formatCode="dd/mm/yyyy"/></numFmts>'
    + `<fonts count="${fonts.length}">${fonts.join('')}</fonts><fills count="${fills.length}">${fills.join('')}</fills><borders count="${borders.length}">${borders.join('')}</borders>`
    + `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${XF.length}">${XF.join('')}</cellXfs>`
    + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  function sheet(sh){   // sh: {rows: [[{v, t, s, w}]], head: header row index | null, heights: {row: pt}, widths, drawing}
    const widths = sh.widths ? sh.widths.slice() : [];
    const body = sh.rows.map((r, ri) => {
      const ht = sh.heights && sh.heights[ri] ? ` ht="${sh.heights[ri]}" customHeight="1"` : '';
      return `<row r="${ri + 1}"${ht}>` + r.map((c, ci) => {
        if (c == null) return '';
        if (!sh.widths && c.v != null && c.t !== 'title') widths[ci] = Math.max(widths[ci] || 10, Math.min(55, String(c.w != null ? c.w : c.v).length * 1.15 + 3));
        const ref = col(ci) + (ri + 1), st = c.s ? ` s="${c.s}"` : '';
        if (c.v == null || c.v === '') return `<c r="${ref}"${st}/>`;
        if (c.url) return `<c r="${ref}"${st} t="str"><f>HYPERLINK(&quot;${esc(c.url)}&quot;,&quot;${esc(String(c.v).slice(0, 250).replace(/"/g, '""'))}&quot;)</f><v>${esc(c.v)}</v></c>`;
        return c.t === 'n' ? `<c r="${ref}"${st}><v>${c.v}</v></c>` : `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${esc(c.v)}</t></is></c>`;
      }).join('') + '</row>'; }).join('');
    const cols = widths.length ? '<cols>' + widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${(w || 10).toFixed(1)}" customWidth="1"/>`).join('') + '</cols>' : '';
    const pane = sh.head != null ? `<pane ySplit="${sh.head + 1}" topLeftCell="A${sh.head + 2}" activePane="bottomLeft" state="frozen"/>` : '';
    const ncol = sh.head != null ? sh.rows[sh.head].length : 0;
    const filter = sh.head != null && sh.rows.length > sh.head + 1 ? `<autoFilter ref="A${sh.head + 1}:${col(ncol - 1)}${sh.rows.length}"/>` : '';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
      + `<sheetPr><tabColor rgb="${sh.tab || BLUE}"/><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0">${pane}</sheetView></sheetViews>`
      + `<sheetFormatPr defaultRowHeight="18" customHeight="1"/>` + cols + '<sheetData>' + body + '</sheetData>' + filter
      + '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>'
      + (sh.drawing ? '<drawing r:id="rId1"/>' : '') + '</worksheet>';
  }
  function book(sheets, logo){   // logo: {png: Uint8Array, w, h} placed on the first sheet
    const ns = 'http://schemas.openxmlformats.org/', R = ns + 'officeDocument/2006/relationships';
    const files = [
      ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="' + ns + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
        + (logo ? '<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>' : '')
        + sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') + '</Types>'],
      ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="' + ns + 'package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="' + ns + 'spreadsheetml/2006/main" xmlns:r="' + R + '"><sheets>'
        + sheets.map((sh, i) => `<sheet name="${esc(sh.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') + '</sheets>'
        + '<definedNames>' + sheets.map((sh, i) => sh.head != null && sh.rows.length > sh.head + 1 ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${esc(sh.name).replace(/'/g, "''")}'!$A$${sh.head + 1}:$${col(sh.rows[sh.head].length - 1)}$${sh.rows.length}</definedName>` : '').join('') + '</definedNames></workbook>'],
      ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="' + ns + 'package/2006/relationships">'
        + sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')
        + `<Relationship Id="rId${sheets.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', STYLES],
      ...sheets.map((sh, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheet(Object.assign({drawing: !!(logo && i === 0)}, sh))])];
    if (logo) {
      const emu = px => Math.round(px * 9525);
      files.push(['xl/worksheets/_rels/sheet1.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="' + ns + 'package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/drawing" Target="../drawings/drawing1.xml"/></Relationships>'],
        ['xl/drawings/_rels/drawing1.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="' + ns + 'package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/image" Target="../media/logo.png"/></Relationships>'],
        ['xl/drawings/drawing1.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="' + ns + 'drawingml/2006/spreadsheetDrawing" xmlns:a="' + ns + 'drawingml/2006/main" xmlns:r="' + R + '">'
          + `<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>${emu(4)}</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>${emu(10)}</xdr:rowOff></xdr:from><xdr:ext cx="${emu(logo.w)}" cy="${emu(logo.h)}"/>`
          + `<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="Fiery Inèdit"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>`
          + `<xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${emu(logo.w)}" cy="${emu(logo.h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>`],
        ['xl/media/logo.png', logo.png]);
    }
    return zip(files);
  }
  return {book, serial, S};
})();

function exportExcel(){
  render();   // every table, including those in closed sections, with the current filters and dates
  const S_ = XL.S, used = new Set();
  const sheetName = base => { let n = String(base || 'Tabla').replace(/\//g, '-').replace(/[\[\]:*?\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 31) || 'Tabla', k = 2;
    while (used.has(n.toLowerCase())) { const suf = ' (' + k++ + ')'; n = n.slice(0, 31 - suf.length) + suf; } used.add(n.toLowerCase()); return n; };
  const visText = el => { const c = el.cloneNode(true); c.querySelectorAll(FOCUS != null ? '.nf' : '.fo').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
  const title = el => { const card = el.closest('.card'), h = card && card.querySelector('h3');
    if (h && h.textContent.trim()) return visText(h);
    const body = el.closest('.sec-body'), btn = body && document.querySelector(`[aria-controls="${body.id}"] span`); return btn ? btn.textContent.trim() : 'Tabla'; };
  const hiddenBlock = el => { for (let e = el; e && e !== document.body; e = e.parentElement) if (e.hidden && !e.classList.contains('sec-body')) return true; return false; };
  const cell = (c, band) => {
    const st = S_.cell[band], shown = c[0] instanceof Node ? c[0].textContent.trim() : String(c[0] == null ? '' : c[0]), raw = c.length > 2 ? c[2] : null;
    if (typeof raw === 'number' && isFinite(raw)) {
      if (/%/.test(shown) || c[1] === 'pc') return {v: raw, t: 'n', s: st.pct, w: shown};
      if (/€/.test(shown)) return {v: Math.round(raw * 100) / 100, t: 'n', s: st.eur, w: shown};
      return {v: raw, t: 'n', s: Number.isInteger(raw) ? st.int : st.dec, w: shown};
    }
    if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) return {v: XL.serial(raw), t: 'n', s: st.date, w: '00/00/0000'};
    return {v: shown === '—' ? '' : shown, t: 's', s: st.txt};
  };
  const ctx = (document.getElementById('activos').textContent.trim() + (perDefault() && !(FOCUS != null && FOCUS < 2) ? ' · ' + T('Comparación «mismo periodo»') + ': ' + perText('r') : '')).replace(/\s+/g, ' ');
  const sheets = [];
  // every closed sale, one row each: a sheet for the chosen fiscal year, or one per year (latest first) when none is chosen
  (FOCUS == null ? [2, 1, 0] : [FOCUS]).forEach(y => {
    const rows = [];
    (RAW.ven || []).forEach(([nombre, cli, fecha], i) => {
      const v = V[RAW.d[i][0]]; if (v.y !== y || !match(v)) return;
      const importe = P_.set ? prodAmount(LIN[i][7]) : RAW.d[i][3]; if (importe == null) return;
      rows.push({nombre, cliente: RAW.cli[cli], fecha, importe, v});
    });
    if (!rows.length) return;
    rows.sort((a, b) => b.fecha.localeCompare(a.fecha));
    const name = T('Ventas cerradas') + ' ' + YS[y], total = sum(rows, r => r.importe);
    const txt = (v, b) => ({v, t: 's', s: S_.cell[b].txt});
    sheets.push({name: sheetName(name), head: 2, heights: {0: 26, 2: 30},
      rows: [[{v: name, t: 'title', s: S_.sheetTitle}], [{v: `${F.int(rows.length)} ${T('operaciones')} · ${F.eur(total)} · ${document.getElementById('activos').textContent.trim()}`, t: 'title', s: S_.note}],
        ['Fecha de cierre', 'Oportunidad', 'Cliente', 'Comercial', 'Tipo de cliente', 'País', 'Región', 'Importe'].map(h => ({v: T(h), t: 's', s: S_.header})),
        ...rows.map((r, i) => { const b = i % 2; return [{v: XL.serial(r.fecha), t: 'n', s: S_.cell[b].date, w: '00/00/0000'}, txt(r.nombre, b), txt(r.cliente, b), txt(r.v.comercial, b),
          txt(T(r.v.tipo), b), txt(paisName(r.v.pais, r.v.code), b), txt(regionName(r.v.region), b), {v: Math.round(r.importe * 100) / 100, t: 'n', s: S_.cell[b].eur, w: F.eur(r.importe)}]; })]});
  });
  document.querySelectorAll('tbody').forEach(tb => {
    if (!tb._rows || !tb._rows.length || hiddenBlock(tb)) return;
    if (document.body.classList.contains('focus-past') && tb.closest('#cambios-block,#pipe-block,#obj-block')) return;
    const table = tb.closest('table'), ths = table.tHead ? [...table.tHead.rows[table.tHead.rows.length - 1].cells] : [], keep = ths.map(th => !th.hidden), head = ths.filter(th => !th.hidden);
    let rows = sortRows(tb.id, tb._rows);
    if (tb.id === 't-opp' && !SORT['t-opp']) rows = rows.slice().sort((x, y) => (y.cells[6][2] || 0) - (x.cells[6][2] || 0));
    const name = (tb.closest('#cambios-block') ? T('Semana') + ' - ' : '') + title(tb);   // last 7 days only
    sheets.push({name: sheetName(name), head: 2, heights: {0: 26, 2: 30},
      rows: [[{v: name, t: 'title', s: S_.sheetTitle}], [{v: ctx, t: 'title', s: S_.note}],
        head.map(th => ({v: (th.querySelector('.fo') && FOCUS != null && th.querySelector('.fo').textContent ? th.querySelector('.fo') : th.querySelector('.nf') || th).textContent.trim(), t: 's', s: S_.header})),
        ...rows.map((r, i) => r.cells.filter((c, ci) => keep[ci] !== false).map(c => cell(c, i % 2)))]});
  });
  const L = (k, v) => [{v: T(k), t: 's', s: S_.label}, {v, t: 's', s: S_.value}];
  const info = [[], [], [], [{v: T('Informe comercial · Uso interno').toUpperCase(), t: 's', s: S_.eyebrow}],
    [{v: document.querySelector('h1').textContent.trim(), t: 's', s: S_.title}], [],
    L('Actualizado', document.querySelector('.topbar .meta').textContent.trim().replace(/^(Actualizado el|Updated on|Updated)\s*/i, '')),
    L('Filtros', document.getElementById('activos').textContent.trim()),
    L('Comparación «mismo periodo»', perText('r') + ' · ' + RAW.years.join(', ')),
    L('Años fiscales', T('Del 1 de abril al 31 de marzo')),
    L('Fuente', 'Salesforce'), [],
    [{v: T('Hojas de este archivo'), t: 's', s: S_.label}], ...sheets.map(sh => [{v: sh.name, t: 's', s: S_.value}])];
  // logo from the page header (PNG data URL)
  let logo = null;
  try { const img = document.querySelector('.topbar img'), b64 = img.src.split(',')[1];
    if (b64) { const h = 44, w = Math.round(h * img.naturalWidth / img.naturalHeight); logo = {png: Uint8Array.from(atob(b64), ch => ch.charCodeAt(0)), w, h}; } } catch (e) {}
  const blob = XL.book([{name: sheetName(T('Información')), rows: info, widths: [32, 70], heights: {0: 20, 1: 20, 2: 14, 4: 30}, tab: 'FFEF3344'}, ...sheets], logo);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `${T('Informe de ventas')} Inèdit ${RAW.hoy}.xlsx`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
document.getElementById('btn-excel').addEventListener('click', exportExcel);

// ---------- "Update now": starts the GitHub workflow that reads Salesforce and republishes this page ----------
const SYNC = {{SYNC}};
(() => {
  const btn = document.getElementById('btn-sync'), txt = document.getElementById('sync-txt');
  if (!SYNC || !btn) return;
  btn.hidden = false;
  const API = `https://api.github.com/repos/${SYNC.r}/actions`, H = {Authorization: 'Bearer ' + SYNC.t, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28'};
  const msg = {es: {idle: 'Actualizar ahora', run: 'Actualizando con Salesforce… (unos 2 min)', pub: 'Publicando…', ok: 'Listo, recargando…', err: 'No se ha podido actualizar. Reintentar'},
    en: {idle: 'Update now', run: 'Updating from Salesforce… (about 2 min)', pub: 'Publishing…', ok: 'Done, reloading…', err: 'Could not update. Retry'}};
  const say = (k, busy) => { txt.textContent = msg[LANG][k]; btn.disabled = !!busy; btn.classList.toggle('busy', !!busy); btn.classList.toggle('err', k === 'err'); };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const latest = async q => { const r = await fetch(`${API}/workflows/${SYNC.w}/runs?per_page=1${q || ''}`, {headers: H, cache: 'no-store'}); if (!r.ok) throw r.status; return (await r.json()).workflow_runs[0]; };
  btn.addEventListener('click', async () => {
    say('run', true);
    try {
      const t0 = Date.now() - 5000;
      // a run already going (the scheduled one, or someone else's click) is followed instead of starting another
      let run = (await latest('&status=in_progress')) || (await latest('&status=queued'));
      if (!run) {
        const r = await fetch(`${API}/workflows/${SYNC.w}/dispatches`, {method: 'POST', headers: H, body: JSON.stringify({ref: 'main'})});
        if (!r.ok) throw r.status;
        for (let i = 0; i < 20 && !run; i++) { await sleep(3000); const x = await latest('&event=workflow_dispatch'); if (x && Date.parse(x.created_at) >= t0) run = x; }
        if (!run) throw 'no-run';
      }
      for (let i = 0; i < 80; i++) {   // up to about 8 minutes
        await sleep(6000);
        const r = await fetch(`${API}/runs/${run.id}`, {headers: H, cache: 'no-store'}); if (!r.ok) continue;
        run = await r.json();
        if (run.status !== 'completed') { if (Date.now() - Date.parse(run.created_at) > 60000) say('pub', true); continue; }
        if (run.conclusion !== 'success') throw run.conclusion;
        say('ok', true);
        await sleep(8000);   // let GitHub Pages serve the new version
        try { await fetch(location.href, {cache: 'reload'}); } catch (e) {}
        location.reload();
        return;
      }
      throw 'timeout';
    } catch (e) { say('err', false); }
  });
  say('idle', false);
  // keep the button text in the chosen language
  document.querySelectorAll('.lang button').forEach(b => b.addEventListener('click', () => { if (!btn.disabled) say(btn.classList.contains('err') ? 'err' : 'idle', false); }));
})();

// ---------- drawing helpers ----------
function tipFor(el){
  const t = document.createElement('div'); t.className = 'tip'; t.hidden = true; el.appendChild(t);
  return {show(ev, txt){ t.textContent = txt; t.hidden = false; const b = el.getBoundingClientRect(); let x = ev.clientX - b.left + 12; let y = ev.clientY - b.top + 12;
      if (x + t.offsetWidth > el.clientWidth) x = Math.max(0, ev.clientX - b.left - t.offsetWidth - 12);
      if (y + t.offsetHeight > el.clientHeight) y = Math.max(0, ev.clientY - b.top - t.offsetHeight - 12);   // keep the tooltip inside the chart
      t.style.left = x + 'px'; t.style.top = y + 'px'; }, hide(){ t.hidden = true; }};
}
function measure(svg, texts){ const g = svg.append('g'); let w = 0; texts.forEach(s => { w = Math.max(w, g.append('text').text(s).node().getComputedTextLength()); }); g.remove(); return w; }
function emptyMsg(el){ const p = document.createElement('p'); p.className = 'empty'; p.textContent = T('Sin ventas con estos filtros.'); el.appendChild(p); }
function hbars(el, rows, lab, label, aria, sel, onClick){
  el.replaceChildren(); if (!rows.length) return emptyMsg(el);
  const keys = YK().map(y => 'v' + y);
  const tip = tipFor(el);
  const W = el.clientWidth || 500, bh = 10, gh = keys.length * bh + 14, H = rows.length * gh + 6;
  const svg = d3.select(el).insert('svg', '.tip').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', aria);
  const ml = measure(svg, rows.map(label)) + 10;
  const max = d3.max(rows, r => d3.max(keys, k => r[k])) || 1;
  const mr = measure(svg, [F.short(max)]) + 8;
  const x = d3.scaleLinear().domain([0, max]).range([0, Math.max(10, W - ml - mr)]);
  rows.forEach((r, i) => {
    const g = svg.append('g').attr('transform', `translate(0,${i * gh + 3})`).attr('class', 'hit').style('opacity', sel && r[lab] !== sel ? 0.3 : 1);
    const txt = label(r) + '\n' + keys.map(k => YS[+k[1]] + ': ' + F.eur(r[k])).join('\n') + '\n' + T('Clic para filtrar');
    g.append('rect').attr('y', -3).attr('width', W).attr('height', gh).style('fill', 'transparent');
    g.append('text').attr('x', ml - 8).attr('y', keys.length * bh / 2).attr('dy', '0.35em').attr('text-anchor', 'end').text(label(r));
    keys.forEach((k, j) => { const v = Math.max(0, r[k]);
      g.append('rect').attr('x', ml).attr('y', j * bh).attr('height', bh - 2).attr('width', x(v)).style('fill', COLS[+k[1]]);
      if (j === 2) g.append('text').attr('x', ml + x(v) + 4).attr('y', j * bh + bh / 2 - 1).attr('dy', '0.35em').text(F.short(r[k])); });
    g.on('mousemove', ev => tip.show(ev, txt)).on('mouseleave', () => tip.hide()).on('click', () => { tip.hide(); onClick(r[lab]); });
  });
}
function drawAnual(el, rows){
  el.replaceChildren(); const tip = tipFor(el);
  const W = el.clientWidth || 400, H = 260, mt = 24, mb = 28;
  const svg = d3.select(el).insert('svg', '.tip').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', T('Ventas ganadas por año'));
  const x = d3.scaleBand().domain(rows.map(r => String(YS[r.anio]))).range([0, W]).padding(0.35);
  const y = d3.scaleLinear().domain([0, d3.max(rows, r => r.importe) || 1]).nice().range([H - mb, mt]);
  rows.forEach((r, i) => { const a = String(YS[r.anio]), v = Math.max(0, r.importe);
    svg.append('rect').attr('x', x(a)).attr('width', x.bandwidth()).attr('y', y(v)).attr('height', y(0) - y(v)).style('fill', COLS[i])
      .on('mousemove', ev => tip.show(ev, a + '\n' + F.eur(r.importe) + '\n' + F.int(r.operaciones) + ' ' + T('operaciones'))).on('mouseleave', () => tip.hide());
    svg.append('text').attr('x', x(a) + x.bandwidth() / 2).attr('y', y(v) - 6).attr('text-anchor', 'middle').text(F.short(r.importe));
    svg.append('text').attr('x', x(a) + x.bandwidth() / 2).attr('y', H - 8).attr('text-anchor', 'middle').text(a); });
  svg.append('line').attr('x1', 0).attr('x2', W).attr('y1', y(0)).attr('y2', y(0)).style('stroke', 'var(--axis)');
}
function drawMensual(el, rows){
  const keys = YK().map(y => 'v' + y);
  el.replaceChildren(); const tip = tipFor(el);
  const W = el.clientWidth || 400, H = 260;
  const svg = d3.select(el).insert('svg', '.tip').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', T('Ventas ganadas por mes'));
  const max = d3.max(rows, r => d3.max(keys, k => r[k])) || 1, min = Math.min(0, d3.min(rows, r => d3.min(keys, k => r[k])));
  const y = d3.scaleLinear().domain([min, max]).nice().range([H - 24, 10]);
  const ticks = y.ticks(5); const ml = measure(svg, ticks.map(F.short)) + 8;
  const x = d3.scalePoint().domain(rows.map(r => r.nombre_mes)).range([ml + 10, W - 10]);
  ticks.forEach(t => { svg.append('line').attr('x1', ml).attr('x2', W).attr('y1', y(t)).attr('y2', y(t)).style('stroke', 'var(--grid)');
    svg.append('text').attr('x', ml - 6).attr('y', y(t)).attr('dy', '0.35em').attr('text-anchor', 'end').text(F.short(t)); });
  const step = W < 420 ? 2 : 1;
  rows.forEach((r, i) => { if (i % step === 0) svg.append('text').attr('x', x(r.nombre_mes)).attr('y', H - 6).attr('text-anchor', 'middle').text(r.nombre_mes); });
  keys.forEach((k, j) => {
    // the current year is drawn only up to the current month
    const pts = j === 2 ? rows.filter(r => r.mes <= RAW.mesActual) : rows;
    svg.append('path').datum(pts).attr('d', d3.line().x(r => x(r.nombre_mes)).y(r => y(r[k]))).style('fill', 'none').style('stroke', COLS[+k[1]]).style('stroke-width', 2);
    pts.forEach(r => svg.append('circle').attr('cx', x(r.nombre_mes)).attr('cy', y(r[k])).attr('r', 3).style('fill', COLS[+k[1]])); });
  const bw = (W - ml) / rows.length;
  rows.forEach(r => svg.append('rect').attr('x', x(r.nombre_mes) - bw / 2).attr('width', bw).attr('y', 0).attr('height', H).style('fill', 'transparent')
    .on('mousemove', ev => tip.show(ev, r.nombre_mes + '\n' + keys.map(k => YS[+k[1]] + ': ' + F.eur(r[k])).join('\n'))).on('mouseleave', () => tip.hide()));
}
// a cell is [shown, class, sortValue]; sortValue defaults to the shown text
const N = (v, fmt, cls) => [v == null || !isFinite(v) ? '—' : F[fmt](v), cls, v];
const P = v => (v == null || !isFinite(v)) ? ['—', '', null] : [F.pct(v), v > 0 ? 'good' : v < 0 ? 'bad' : '', v];
const SH = v => [v == null ? '—' : F.share(v), '', v];

// ---------- sortable tables ----------
const SORT = {}; // tbody id -> {col, dir}
function sortRows(id, rows){
  const s = SORT[id]; if (!s) return rows;
  const val = r => { const c = r.cells[s.col]; return c.length > 2 ? c[2] : (c[0] instanceof Node ? null : c[0]); };
  return rows.slice().sort((a, b) => {
    const x = val(a), y = val(b);
    if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1;   // empty values always last
    const d = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), LANG, {sensitivity: 'base', numeric: true});
    return s.dir === 'asc' ? d : -d;
  });
}
function initSort(){
  document.querySelectorAll('table').forEach(tb => {
    const body = tb.querySelector('tbody'); if (!body || !body.id) return;
    tb.querySelectorAll('thead th').forEach((th, col) => {
      th.classList.add('sortable'); th.tabIndex = 0; th.setAttribute('aria-sort', 'none');
      const go = () => {
        const cur = SORT[body.id];
        let dir;
        if (cur && cur.col === col) dir = cur.dir === 'asc' ? 'desc' : 'asc';
        else { // first click: numbers from high to low, text A to Z
          const firstVal = (body._rows || []).map(r => { const c = r.cells[col]; return c && c.length > 2 ? c[2] : c && c[0]; }).find(v => v != null && v !== '—');
          dir = typeof firstVal === 'number' ? 'desc' : 'asc';
        }
        SORT[body.id] = {col, dir};
        tb.querySelectorAll('thead th').forEach((h, i) => { h.dataset.sort = i === col ? dir : ''; h.setAttribute('aria-sort', i === col ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'); });
        rowsInto(body, body._rows || []);
      };
      th.addEventListener('click', go);
      th.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  });
}
function rowsInto(tb, rows){
  tb._rows = rows;
  if (!rows.length) { tb.replaceChildren(); const tr = tb.insertRow(); const td = tr.insertCell(); td.colSpan = 9; td.className = 'empty'; td.textContent = T(tb.dataset.empty || 'Sin ventas con estos filtros.'); return; }
  let ordered = sortRows(tb.id, rows);
  if (tb.id === 't-opp' && !SORT['t-opp']) ordered = rows.slice().sort((x, y) => (y.cells[6][2] || 0) - (x.cells[6][2] || 0));
  if (tb._limit) ordered = ordered.slice(0, tb._limit);
  const th = tb.closest('table').tHead, hid = th ? [...th.rows[th.rows.length - 1].cells].map(c => c.hidden) : [];
  tb.replaceChildren(...ordered.map(r => { const tr = document.createElement('tr');
    if (r.onClick) { tr.className = 'click'; tr.tabIndex = 0; tr.onclick = r.onClick; tr.onkeydown = e => { if (e.key === 'Enter') r.onClick(); }; }
    if (r.sel) tr.classList.add('sel');
    r.cells.forEach((c, i) => { const td = document.createElement('td'); if (c[0] instanceof Node) td.append(c[0]); else td.textContent = c[0]; if (c[1]) td.className = c[1]; if (hid[i]) td.hidden = true; tr.appendChild(td); });
    return tr; }));
}
function fillSelect(sel, list, cur, all, onPick, label){
  sel.replaceChildren(new Option(all, ''), ...list.map(v => new Option(label ? label(v) : v, v)));
  sel.value = list.includes(cur) ? cur : ''; sel.onchange = () => onPick(sel.value);
}
const uniqBy = (a, label) => [...new Set(a)].sort((x, y) => (label ? label(x) : x).localeCompare(label ? label(y) : y, LANG));

function render(){
  applyFocus();
  const res = resumen(), pc = group('comercial'), pr = group('region'), pp = group('pais', r => ({region: r.region, code: r.code}));
  const obj = renderObjetivos();
  const pipe = renderPipeline();
  const cam = renderCambios();
  const lc = lider(pc, 'comercial'), lp = lider(pp, 'pais');
  const calcs = {resumen: res, lider_com: lc ? lc.c : null, lider_pais: lp ? paisName(lp.c, lp.code) : null, obj, pipe, cam};
  document.querySelectorAll('[data-k]').forEach(el => {
    const p = el.dataset.k.split(':'); const src = p[0], field = p[1];
    let v = calcs[src], fmt;
    if (Array.isArray(v)) { const row = v[+p[2]]; v = row ? row[field] : null; fmt = p[3]; }
    else if (field) { v = v ? v[field] : null; fmt = p[2]; }
    el.classList.remove('good', 'bad');
    if (v == null || (fmt && !isFinite(v))) { el.textContent = '—'; return; }
    el.textContent = fmt ? F[fmt](v) : v;
    if (fmt === 'pct' || fmt === 'diffint' || fmt === 'pp') { el.classList.toggle('good', v > 0); el.classList.toggle('bad', v < 0); }
  });
  const regs = uniqBy(V.map(r => r.region), regionName), paises = uniqBy(V.filter(r => !S.region || r.region === S.region).map(r => r.pais), x => paisName(x));
  fillSelect(document.getElementById('sel-com'), uniqBy(V.map(r => r.comercial).concat(OPP.map(r => r.comercial))), S.comercial, T('Todos los comerciales'), v => setF({comercial: v}));
  fillSelect(document.getElementById('sel-tipo'), uniqBy(V.map(r => r.tipo), T), S.tipo, T('Todos los tipos'), v => setF({tipo: v}), T);
  fillSelect(document.getElementById('sel-reg'), regs, S.region, T('Todas las regiones'), v => setF({region: v, pais: ''}), regionName);
  fillSelect(document.getElementById('sel-pais'), paises, S.pais, T('Todos los países'), v => setF({pais: v}), x => paisName(x));
  document.querySelectorAll('.per').forEach(el => { el.textContent = perText(el.dataset.per); });
  fillSelect(document.getElementById('sel-fy'), ['2', '1', '0'], FOCUS == null ? '' : String(FOCUS), T('Todos los años'), v => { FOCUS = v === '' ? null : +v; render(); }, v => YS[+v]);
  const act = document.getElementById('activos');
  const parts = [S.comercial, S.tipo && T(S.tipo), S.region && regionName(S.region), S.pais && paisName(S.pais), prodLabel()].filter(Boolean);
  renderProd();
  if (FOCUS != null) parts.unshift((LANG === 'en' ? 'fiscal year ' : 'año fiscal ') + YS[FOCUS]);
  if (!perDefault()) parts.push((LANG === 'en' ? 'comparing ' : 'comparando ') + perText('r'));
  act.replaceChildren(); if (parts.length) { const b = document.createElement('b'); b.textContent = parts.join(' · '); act.append(T('Mostrando solo: '), b); } else act.append(T('Mostrando todos los comerciales, regiones y países.'));
  drawAnual(document.getElementById('ch-anual'), res.filter(r => YK().includes(r.anio)));
  drawMensual(document.getElementById('ch-mensual'), mensual());
  hbars(document.getElementById('ch-com'), pc, 'comercial', r => r.comercial, T('Ventas por comercial'), S.comercial, v => toggle('comercial', v));
  const pt = group('tipo');
  hbars(document.getElementById('ch-tipo'), pt, 'tipo', r => T(r.tipo), T('Ventas por tipo'), S.tipo, v => toggle('tipo', v));
  rowsInto(document.getElementById('t-tipo'), pt.map(r => ({sel: S.tipo === r.tipo, onClick: () => toggle('tipo', r.tipo), cells: [
    [T(r.tipo)], N(r.v0, 'eur'), N(r.v1, 'eur'), N(r.v2, 'eur'), P(r.var_21), SH(r.cuota), N(r.ops2, 'int'), N(r.ticket, 'eur')]})));
  hbars(document.getElementById('ch-reg'), pr, 'region', r => regionName(r.region), T('Ventas por región'), S.region, v => toggle('region', v, {pais: ''}));
  rowsInto(document.getElementById('t-com'), pc.map(r => ({sel: S.comercial === r.comercial, onClick: () => toggle('comercial', r.comercial), cells: [
    [r.comercial], N(r.v0, 'eur'), N(r.v1, 'eur'), N(r.v2, 'eur'), P(r.var_10), P(r.var_21), SH(r.cuota), N(r.ops2, 'int'), N(r.ticket, 'eur')]})));
  rowsInto(document.getElementById('t-reg'), pr.map(r => ({sel: S.region === r.region, onClick: () => toggle('region', r.region, {pais: ''}), cells: [
    [regionName(r.region)], N(r.v0, 'short'), N(r.v1, 'short'), N(r.v2, 'short'), P(r.var_21), SH(r.cuota)]})));
  rowsInto(document.getElementById('t-pais'), pp.map(r => ({sel: S.pais === r.pais, onClick: () => toggle('pais', r.pais), cells: [
    [paisName(r.pais, r.code)], [regionName(r.region), 'l'], N(r.v0, 'eur'), N(r.v1, 'eur'), N(r.v2, 'eur'), P(r.var_21), SH(r.cuota)]})));
  rowsInto(document.getElementById('t-din'), dinamica().map(r => ({cells: [
    [String(r.anio), '', r.anio], N(r.nuevos, 'int'), N(r.importe_nuevos, 'eur'), SH(r.peso_nuevos), N(r.recurrentes, 'int'), N(r.importe_recurrentes, 'eur'), N(r.perdidos, 'int'), N(r.importe_perdidos, 'eur')]})));
  rowsInto(document.getElementById('t-top'), topClientes().map(r => ({cells: [
    [r.cliente], [r.comercial, 'l'], [T(r.tipo), 'l'], [paisName(r.pais, r.code), 'l'], N(r.v0, 'eur'), N(r.v1, 'eur'), N(r.v2, 'eur'), P(r.var_21)]})));
}
function setLang(l){
  LANG = l; try { localStorage.setItem('informe-lang', l); } catch (e) {}
  applyLang(); render();
}
document.getElementById('opp-more').addEventListener('click', () => { SP.todas = !SP.todas; render(); });
document.getElementById('btn-salir').addEventListener('click', () => { try { localStorage.removeItem('informe-acceso'); } catch (e) {} location.reload(); });
document.getElementById('btn-limpiar').addEventListener('click', () => { document.getElementById('sel-prod').value = ''; Object.assign(S, {comercial: '', tipo: '', region: '', pais: ''}); FOCUS = null; document.getElementById('per-desde').value = PER_DEF.desde; document.getElementById('per-hasta').value = PER_DEF.hasta; if (!perDefault()) { Object.assign(PER, PER_DEF); applyPeriod(); } if (P_.set) setProd(''); else render(); });
// picking from the list (or emptying the box) filters at once; free text filters on Enter or when leaving the box
const inpProd = document.getElementById('sel-prod');
inpProd.addEventListener('input', () => { if (!inpProd.value.trim() || (PROD && PROD.some((p, i) => prodName(i) === inpProd.value))) setProd(inpProd.value); });
inpProd.addEventListener('change', () => setProd(inpProd.value));
inpProd.addEventListener('keydown', e => { if (e.key === 'Enter') setProd(inpProd.value); });
document.querySelectorAll('.lang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
// on touch screens there is no "mouse leave": hide any tooltip when the page scrolls or is touched elsewhere
const hideTips = () => document.querySelectorAll('.tip').forEach(t => { t.hidden = true; });
window.addEventListener('scroll', hideTips, {passive: true});
document.addEventListener('touchstart', e => { if (!e.target.closest('.chart')) hideTips(); }, {passive: true});
// ---------- collapsible sections: every visit starts with all of them closed ----------
function setSection(btn, open){
  btn.setAttribute('aria-expanded', String(open));
  const body = document.getElementById(btn.getAttribute('aria-controls')); if (body) body.hidden = !open;
}
document.querySelectorAll('.sec-btn').forEach(btn => {
  setSection(btn, false);
  btn.addEventListener('click', () => { const open = btn.getAttribute('aria-expanded') !== 'true'; setSection(btn, open); if (open) render(); });   // charts need a redraw at their real width
});
try { localStorage.removeItem('informe-cerradas'); } catch (e) {}
const allSections = open => { document.querySelectorAll('.sec-btn').forEach(b => setSection(b, open)); if (open) render(); };
document.getElementById('btn-expand').addEventListener('click', () => allSections(true));
document.getElementById('btn-collapse').addEventListener('click', () => allSections(false));
let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(render, 150); });
collectText(); initSort(); applyLang(); render();
