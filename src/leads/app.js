// RAW is injected by scripts/build-leads.mjs:
// {years, hoy, desde, mesActual, sf, com, cola, pais:[[name, region, iso2]], src, st, stc, rat, camp, opp:[[stage, w|l|o, amount, closeDate]] | null,
//  campos:{act, leido, cola, rating, camp},
//  L:[[id, company, com, pais, src, st, class a|c|d, created, converted, lastActivity, unread, rating, campaign, opp]]}
// This file goes through the same {{placeholder}} substitution as head.html.
const YS = RAW.years, NY = [0, 1, 2];
const COLS = ['var(--c0)', 'var(--c1)', 'var(--c2)'];
const MD = RAW.hoy.slice(5);   // today's month-day: "same period" in earlier years
const L = RAW.L.map(r => {
  const p = RAW.pais[r[3]], o = RAW.opp && r[13] >= 0 ? RAW.opp[r[13]] : null;
  return {id: r[0], empresa: r[1], comercial: RAW.com[r[2]], cola: !!RAW.cola[r[2]], pais: p[0], region: p[1], code: p[2], origen: RAW.src[r[4]],
    estado: RAW.st[r[5]], estIdx: r[5], clase: r[6], creado: r[7], y: YS.indexOf(+r[7].slice(0, 4)), mes: +r[7].slice(5, 7), ytd: r[7].slice(5) <= MD,
    conv: r[8] || '', act: r[9] || '', unread: r[10], rating: r[11] >= 0 ? RAW.rat[r[11]] : '', camp: r[12] >= 0 ? RAW.camp[r[12]] : '', feria: RAW.feria && r[14] >= 0 ? RAW.feria[r[14]] : '',
    opp: o ? {etapa: o[0], est: o[1], importe: o[2], cierre: o[3]} : null};
}).filter(r => r.y >= 0);
const HASD = (RAW.stc || []).includes('d') || L.some(r => r.clase === 'd');   // at Inèdit no status means "closed without converting"
const HAS = k => (k === 'opp' ? !!RAW.opp : k === 'desc' ? HASD : !!(RAW.campos && RAW.campos[k]));

// ---------- language ----------
// Static page text is translated text node by text node (key = the Spanish text, trimmed).
const EN = {
  'Actualizado el {{ACTUALIZADO}}': 'Updated {{ACTUALIZADO_EN}}', 'Informe de ventas': 'Sales report',
  'Informe de leads · Uso interno': 'Leads report · Internal use',
  'En {{Y2}} han entrado': 'So far in {{Y2}},', 'leads (hasta el {{CORTE}}):': 'leads have come in (up to {{CORTE_EN}}):',
  'frente al mismo periodo de {{Y1}}. Se ha convertido en oportunidad el': 'versus the same period of {{Y1}}. Converted into an opportunity:',
  'de ellos, y el origen que más leads aporta es': 'of them. The source bringing in the most leads is',
  'Propietario': 'Owner', 'Origen': 'Source', 'Región': 'Region', 'País': 'Country', 'Quitar filtros': 'Clear filters', 'Filtros': 'Filters',
  'Expandir todo': 'Expand all', 'Contraer todo': 'Collapse all',
  'Haz clic en un propietario, un origen, una región o un país (en los gráficos o en las tablas) para filtrar todo el informe. Vuelve a hacer clic para quitarlo. Haz clic en la cabecera de una columna para ordenar la tabla.':
    'Click an owner, source, region or country (in the charts or tables) to filter the whole report. Click again to remove it. Click a column header to sort a table.',
  'Leads nuevos {{Y2}} (hasta {{CORTE_C}})': 'New leads {{Y2}} (to {{CORTE_C_EN}})', 'vs mismo periodo {{Y1}}': 'vs same period {{Y1}}',
  'Convertidos en oportunidad': 'Converted into opportunities', 'de los leads de {{Y2}}': 'of {{Y2}} leads',
  'Leads abiertos por atender': 'Open leads to follow up', 'sin actividad registrada': 'with no activity logged',
  // last 7 days
  'Últimos 7 días': 'Last 7 days', 'Novedades de la semana': 'This week’s news',
  'Leads creados y leads convertidos en oportunidad en Salesforce, con los filtros aplicados. Haz clic en una empresa para abrir el lead en Salesforce.':
    'Leads created and leads converted into opportunities in Salesforce, with the filters applied. Click a company to open the lead in Salesforce.',
  'Leads nuevos': 'New leads', 'todavía sin actividad': 'with no activity yet', 'en oportunidades': 'in opportunities',
  'Ventas ganadas que vienen de un lead': 'Won sales that came from a lead', 'operaciones cerradas esta semana': 'deals closed this week',
  'Creado': 'Created', 'Empresa': 'Company', 'Estado': 'Status', 'Leads convertidos': 'Converted leads', 'Convertido': 'Converted',
  'Etapa de la oportunidad': 'Opportunity stage', 'Importe': 'Value',
  'Ningún lead nuevo en estos días con estos filtros.': 'No new leads in these days with these filters.',
  'Ningún lead convertido en estos días con estos filtros.': 'No leads converted in these days with these filters.',
  // open leads
  'Seguimiento': 'Follow-up',
  'Leads que todavía no se han convertido ni descartado, con los filtros aplicados. Los días sin actividad cuentan desde la última tarea o evento registrado en Salesforce o, si no hay ninguno, desde que se creó el lead. Haz clic en una empresa para abrir el lead en Salesforce (hace falta tu usuario de Salesforce).':
    'Leads not yet converted or disqualified, with the filters applied. Days without activity count from the last task or event logged in Salesforce or, if there is none, from when the lead was created. Click a company to open the lead in Salesforce (you need your Salesforce login).',
  'Leads abiertos': 'Open leads', 'creados en los últimos 30 días': 'created in the last 30 days', 'Sin actividad registrada': 'No activity logged',
  'de los abiertos': 'of open leads', 'Más de 30 días sin actividad': 'Over 30 days without activity', 'Riesgo de que se enfríen': 'At risk of going cold',
  'Sin abrir por el propietario': 'Not yet opened by the owner', 'en una cola, sin comercial asignado': 'in a queue, with no salesperson assigned',
  'Lista de leads abiertos': 'Open lead list', 'Ver todos': 'Show all', 'Ver menos': 'Show fewer', 'Valoración': 'Rating', 'Días sin actividad': 'Days without activity',
  'Ningún lead abierto con estos filtros.': 'No open leads with these filters.',
  // intake
  'Captación': 'Lead intake', 'Año a año y mes a mes': 'Year by year and month by month',
  'Leads creados en Salesforce por fecha de creación, con los filtros aplicados. {{Y2}} llega hasta el {{CORTE}}. En la tabla, cada lead cuenta en el año en que se creó, con su situación de hoy.':
    'Leads created in Salesforce by creation date, with the filters applied. {{Y2}} runs up to {{CORTE_EN}}. In the table, each lead counts in the year it was created, with where it stands today.',
  'Leads por año': 'Leads by year', 'Leads por mes': 'Leads by month', 'Qué ha pasado con los leads de cada año': 'What happened to each year’s leads',
  'Año': 'Year', 'Convertidos': 'Converted', 'Tasa de conversión': 'Conversion rate', 'Descartados': 'Disqualified', 'Siguen abiertos': 'Still open',
  'Ventas ganadas': 'Won sales', 'Operaciones ganadas': 'Deals won',
  // sources
  'Origen de los leads': 'Lead sources',
  'Campo Origen del lead (Lead Source) en Salesforce, con los filtros de propietario, región y país. Haz clic en un origen para filtrar. La variación {{Y2S}}/{{Y1S}} compara el mismo periodo (1 ene – {{CORTE_C}}). La tasa de conversión y las ventas ganadas son de los tres años.':
    'The Lead Source field in Salesforce, with the owner, region and country filters. Click a source to filter. The {{Y2S}}/{{Y1S}} change compares the same period (1 Jan – {{CORTE_C_EN}}). Conversion rate and won sales cover all three years.',
  'Leads por origen': 'Leads by source', 'Resumen por origen': 'Summary by source', 'Var. {{Y2S}}/{{Y1S}}': 'Change {{Y2S}}/{{Y1S}}',
  'Campañas': 'Campaigns', 'Primera campaña de Salesforce a la que se añadió cada lead, con todos los filtros aplicados.': 'The first Salesforce campaign each lead was added to, with all filters applied.',
  'Campaña': 'Campaign', 'Último lead': 'Latest lead', 'Ningún lead en campañas con estos filtros.': 'No campaign leads with these filters.',
  // status
  'Embudo': 'Funnel', 'Estado de los leads': 'Lead status',
  'Estado actual en Salesforce de los leads creados cada año, en el orden del proceso, con todos los filtros aplicados.':
    'Current Salesforce status of the leads created each year, in process order, with all filters applied.',
  'Leads por estado': 'Leads by status', 'Resumen por estado': 'Summary by status', 'Cuenta como': 'Counts as',
  'Abierto': 'Open', 'Descartado': 'Disqualified',
  // owners
  'Equipo comercial': 'Sales team', 'Propietarios': 'Owners',
  'Leads por propietario actual en Salesforce, con los filtros de origen, región y país. Haz clic en un propietario para filtrar. Las colas (leads sin comercial asignado) aparecen marcadas. La variación {{Y2S}}/{{Y1S}} compara el mismo periodo (1 ene – {{CORTE_C}}).':
    'Leads by current owner in Salesforce, with the source, region and country filters. Click an owner to filter. Queues (leads with no salesperson assigned) are marked. The {{Y2S}}/{{Y1S}} change compares the same period (1 Jan – {{CORTE_C_EN}}).',
  'Leads por propietario y año': 'Leads by owner and year', 'Convertidos {{Y2}}': 'Converted {{Y2}}', 'Tasa de conversión {{Y2}}': 'Conversion rate {{Y2}}',
  'Abiertos': 'Open', 'Abiertos sin actividad': 'Open without activity', 'cola': 'queue',
  // markets
  'Mercados': 'Markets', 'Regiones y países': 'Regions and countries',
  'País del lead, con los filtros de propietario y origen. Haz clic en una región o un país para filtrar. La variación {{Y2S}}/{{Y1S}} compara el mismo periodo (1 ene – {{CORTE_C}}).':
    'Lead country, with the owner and source filters. Click a region or country to filter. The {{Y2S}}/{{Y1S}} change compares the same period (1 Jan – {{CORTE_C_EN}}).',
  'Leads por región': 'Leads by region', 'Resumen por región': 'Summary by region',
  // lead to sale
  'Resultados': 'Results', 'De lead a venta': 'From lead to sale',
  'Oportunidades que se crearon al convertir un lead creado desde {{Y0}}, con su etapa e importe actuales en Salesforce y con todos los filtros aplicados.':
    'Opportunities created by converting a lead created since {{Y0}}, with their current stage and value in Salesforce and all filters applied.',
  'Oportunidades creadas desde leads': 'Opportunities created from leads', 'siguen abiertas': 'still open', 'operaciones ·': 'deals ·', 'de las cerradas': 'of those closed',
  'Pipeline abierto desde leads': 'Open pipeline from leads', 'Importe de las oportunidades abiertas': 'Value of open opportunities',
  'Ventas ganadas que empezaron como lead': 'Won sales that started as a lead', 'Lead creado': 'Lead created', 'Venta cerrada': 'Sale closed', 'Días hasta la venta': 'Days to sale',
  'Ninguna venta ganada desde leads con estos filtros.': 'No won sales from leads with these filters.',
  // method
  'Cómo se han calculado estos datos': 'How these figures are calculated',
  'Fuente: Salesforce, leads creados entre el 1 de enero de {{Y0}} y hoy, de todos los propietarios y países. Se actualiza automáticamente desde Salesforce cada hora, junto con el informe de ventas.':
    'Source: Salesforce, leads created between 1 January {{Y0}} and today, for all owners and countries. Updated automatically from Salesforce every hour, together with the sales report.',
  'Privacidad: este informe se abre con el enlace, sin contraseña. Por eso no incluye el nombre, el email ni el teléfono de los contactos: solo la empresa. Cada empresa enlaza al lead en Salesforce, donde hace falta iniciar sesión. Comparte el enlace solo con personas de Inèdit.':
    'Privacy: this report opens with the link, without a password. That is why it does not include contacts’ names, emails or phone numbers: only the company. Each company links to the lead in Salesforce, which requires signing in. Share the link only with Inèdit people.',
  'Mismo periodo: del 1 de enero al {{CORTE}} de cada año, para comparar {{Y2}} con años anteriores de forma justa.':
    'Same period: 1 January to {{CORTE_EN}} of each year, so {{Y2}} is compared fairly with earlier years.',
  'Situación de cada lead: convertido si se ha convertido en Salesforce; descartado si su estado indica que se ha cerrado sin convertir (por ejemplo «Closed - Not Converted»); abierto en el resto de casos, incluido el estado con el que empiezan los leads nuevos («Unqualified» en el Salesforce de Inèdit, que significa «todavía sin calificar»). La tabla de estados muestra cómo cuenta cada estado.':
    'Where each lead stands: converted if it has been converted in Salesforce; disqualified if its status shows it was closed without converting (for example "Closed - Not Converted"); open otherwise, including the status new leads start with ("Unqualified" in Inèdit\'s Salesforce, meaning "not yet qualified"). The status table shows how each status counts.',
  'Ferias: campo «Exhibition» del lead, agrupando el mismo nombre aunque esté escrito con otras mayúsculas o espacios. Campañas: primera campaña de Salesforce a la que se añadió el lead.':
    'Trade shows: the lead\'s "Exhibition" field, grouping the same name even if written with different capitals or spaces. Campaigns: the first Salesforce campaign the lead was added to.',
  'Ferias': 'Trade shows', 'Feria': 'Trade show', 'Campo «Exhibition» del lead en Salesforce, con todos los filtros aplicados.': 'The lead\'s "Exhibition" field in Salesforce, with all filters applied.',
  'Ningún lead de ferias con estos filtros.': 'No trade-show leads with these filters.',
  'Venta cerrada': 'Sale closed', 'Ninguna venta ganada desde leads en estos días con estos filtros.': 'No sales won from leads in these days with these filters.',
  'Tasa de conversión: leads convertidos dividido entre los leads creados en el mismo periodo. Los leads de {{Y2}} han tenido menos tiempo para convertirse que los de años anteriores.':
    'Conversion rate: converted leads divided by the leads created in the same period. {{Y2}} leads have had less time to convert than those from earlier years.',
  'Propietario: propietario actual del lead (un comercial o una cola). Origen: campo Lead Source. País: país del lead, con las variantes unificadas igual que en el informe de ventas.':
    'Owner: current owner of the lead (a salesperson or a queue). Source: the Lead Source field. Country: lead country, with variants merged as in the sales report.',
  'Días sin actividad: desde la última tarea o evento registrado en el lead o, si no hay ninguno, desde que se creó. Un lead que se trabaja sin registrar actividades en Salesforce aparece aquí como sin actividad.':
    'Days without activity: since the last task or event logged on the lead or, if there is none, since it was created. A lead that is worked without logging activities in Salesforce shows here as having no activity.',
  'Ventas ganadas: importe de las oportunidades ganadas que se crearon al convertir un lead, en euros tal como figuran en Salesforce. Cuentan en el año en que se creó el lead.':
    'Won sales: value of the won opportunities created by converting a lead, in euros as recorded in Salesforce. They count in the year the lead was created.',
  'Datos de Salesforce actualizados el {{ACTUALIZADO}} · Uso interno de Fiery Inèdit · Confidencial':
    'Salesforce data updated {{ACTUALIZADO_EN}} · Fiery Inèdit internal use · Confidential',
  // dynamic
  'Todos los propietarios': 'All owners', 'Todos los orígenes': 'All sources', 'Todas las regiones': 'All regions', 'Todos los países': 'All countries',
  'Mostrando solo: ': 'Showing only: ', 'Mostrando todos los propietarios, orígenes, regiones y países.': 'Showing all owners, sources, regions and countries.',
  'Sin leads con estos filtros.': 'No leads with these filters.', 'Clic para filtrar': 'Click to filter', 'leads': 'leads', '(sin empresa)': '(no company)',
  'Sin origen': 'No source', 'Sin propietario': 'No owner', 'Sin estado': 'No status', 'Otros': 'Other',
  'Europa': 'Europe', 'Asia-Pacífico': 'Asia-Pacific', 'Latinoamérica': 'Latin America', 'Norteamérica': 'North America',
  'Oriente Medio y África': 'Middle East & Africa', 'Sin país': 'No country', 'Sin país en el lead': 'No country on lead',
  'Abrir en Salesforce': 'Open in Salesforce',
  // Excel export
  'Exportar a Excel': 'Export to Excel', 'Informe de leads': 'Leads report', 'Información': 'Information', 'Actualizado': 'Updated', 'Leads incluidos': 'Leads included',
  'Fuente': 'Source system', 'Hojas de este archivo': 'Sheets in this file', 'Todos los leads': 'All leads', 'Última actividad': 'Last activity', 'Mes': 'Month',
  'Semana - Nuevos': 'Week - New', 'Semana - Convertidos': 'Week - Converted', 'Semana - Ventas': 'Week - Sales', 'Por año': 'By year', 'Por mes': 'By month',
  'Por origen': 'By source', 'Por estado': 'By status', 'Por propietario': 'By owner', 'Por región': 'By region', 'Por país': 'By country',
};
let LANG = 'es';
try { LANG = localStorage.getItem('informe-lang') === 'en' ? 'en' : 'es'; } catch (e) {}
const T = s => (LANG === 'en' && EN[s] != null ? EN[s] : s);
const MESES = {es: ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'], en: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']};
let DN = null; try { DN = new Intl.DisplayNames(['en'], {type: 'region'}); } catch (e) {}
const CODE_BY_NAME = {}; RAW.pais.forEach(p => { if (p[2]) CODE_BY_NAME[p[0]] = p[2]; });
const paisName = (name, code) => { if (LANG !== 'en') return name; code = code || CODE_BY_NAME[name]; if (code && DN) { try { return DN.of(code); } catch (e) {} } return T(name); };
const regionName = r => T(r);
const ownerName = (c, cola) => T(c) + (cola ? ' (' + T('cola') + ')' : '');
const COLA = {}; L.forEach(r => { if (r.cola) COLA[r.comercial] = true; });
const CLASE = {a: 'Abierto', c: 'Convertido', d: 'Descartado'};

let F;
function setFormats(){
  const Lc = LANG === 'en' ? d3.formatLocale({decimal: '.', thousands: ',', grouping: [3], currency: ['€', '']}) : d3.formatLocale({decimal: ',', thousands: '.', grouping: [3], currency: ['', ' €']});
  const n0 = Lc.format(',.0f'), n1 = Lc.format(',.1f'), n2 = Lc.format(',.2f');
  const pc = LANG === 'en' ? '%' : ' %';
  F = {
    eur: v => LANG === 'en' ? (v < 0 ? '−€' + n0(-v) : '€' + n0(v)) : n0(v) + ' €',
    short: v => { const a = Math.abs(v), s = v < 0 ? '−' : ''; const b = a >= 1e6 ? n2(a / 1e6) + 'M' : a >= 1e3 ? n0(a / 1e3) + 'k' : n0(a);
      return LANG === 'en' ? s + '€' + b : s + b.replace(/M$/, ' M€').replace(/k$/, ' k€') + (/[Mk]$/.test(b) ? '' : ' €'); },
    pct: v => (v > 0 ? '+' : '') + n1(v * 100) + pc,
    share: v => n1(v * 100) + pc,
    int: v => n0(v),
  };
}
const TEXT_NODES = [];
function collectText(){
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const n = w.currentNode, t = n.nodeValue;
    if (!t.trim() || n.parentElement.closest('script,style,[data-k],tbody,select,.chart,#activos,#ab-count,#ab-more,#cam-rango')) continue;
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
const S = {comercial: '', origen: '', region: '', pais: ''};
const match = (r, skip) => ['comercial', 'origen', 'region', 'pais'].every(k => k === skip || !S[k] || r[k] === S[k]);
function setF(o){ Object.assign(S, o); render(); }
function toggle(k, v, extra){ setF(Object.assign({[k]: S[k] === v ? '' : v}, extra || {})); }
const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const diasSin = r => Math.max(0, days(r.act && r.act > r.creado ? r.act : r.creado, RAW.hoy));
const plusDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const won = r => r.opp && r.opp.est === 'w';

function resumen(){
  const l = L.filter(r => match(r));
  const o = NY.map(i => { const ly = l.filter(r => r.y === i), w = ly.filter(won);
    const n = ly.length, conv = ly.filter(r => r.clase === 'c').length;
    return {anio: i, n, n_en: ly.filter(r => r.ytd).length, conv, tasa: n ? conv / n : null, desc: ly.filter(r => r.clase === 'd').length,
      ab: ly.filter(r => r.clase === 'a').length, won: sum(w, r => r.opp.importe), won_n: w.length}; });
  return o.map((d, i) => Object.assign(d, {crec_en: i && o[i - 1].n_en ? d.n_en / o[i - 1].n_en - 1 : null}));
}
function group(key, extra, rows0){
  const m = {};
  (rows0 || L).forEach(r => { if (!match(r, key)) return;
    const o = m[r[key]] = m[r[key]] || Object.assign({[key]: r[key], v0: 0, v1: 0, v2: 0, e1: 0, e2: 0, c2: 0, n: 0, c: 0, a: 0, sa: 0, won: 0, wonN: 0, ultimo: ''}, extra ? extra(r) : {});
    o['v' + r.y]++; if (r.ytd && r.y) o['e' + r.y]++; o.n++;
    if (r.clase === 'c') { o.c++; if (r.y === 2) o.c2++; }
    if (r.clase === 'a') { o.a++; if (!r.act) o.sa++; }
    if (won(r)) { o.won += r.opp.importe; o.wonN++; }
    if (r.creado > o.ultimo) o.ultimo = r.creado; });
  const rows = Object.values(m);
  rows.forEach(o => { o.var_21 = o.e1 ? o.e2 / o.e1 - 1 : null; o.tasa = o.n ? o.c / o.n : null; o.tasa2 = o.v2 ? o.c2 / o.v2 : null; });
  return rows.sort((a, b) => b.v2 - a.v2 || b.v1 - a.v1 || b.v0 - a.v0);
}
function abiertos(){
  const o = L.filter(r => match(r) && r.clase === 'a'), d30 = plusDays(RAW.hoy, -29);
  const sinAct = o.filter(r => !r.act).length;
  return {rows: o, n: o.length, nuevos30: o.filter(r => r.creado >= d30).length, sin_act: sinAct, sin_act_pct: o.length ? sinAct / o.length : null,
    frios: o.filter(r => diasSin(r) > 30).length, sin_leer: o.filter(r => r.unread === 1).length, cola: o.filter(r => r.cola).length};
}

// ---------- drawing helpers ----------
function tipFor(el){
  const t = document.createElement('div'); t.className = 'tip'; t.hidden = true; el.appendChild(t);
  return {show(ev, txt){ t.textContent = txt; t.hidden = false; const b = el.getBoundingClientRect(); let x = ev.clientX - b.left + 12; let y = ev.clientY - b.top + 12;
      if (x + t.offsetWidth > el.clientWidth) x = Math.max(0, ev.clientX - b.left - t.offsetWidth - 12);
      if (y + t.offsetHeight > el.clientHeight) y = Math.max(0, ev.clientY - b.top - t.offsetHeight - 12);
      t.style.left = x + 'px'; t.style.top = y + 'px'; }, hide(){ t.hidden = true; }};
}
function measure(svg, texts){ const g = svg.append('g'); let w = 0; texts.forEach(s => { w = Math.max(w, g.append('text').text(s).node().getComputedTextLength()); }); g.remove(); return w; }
function emptyMsg(el){ const p = document.createElement('p'); p.className = 'empty'; p.textContent = T('Sin leads con estos filtros.'); el.appendChild(p); }
const nLeads = v => F.int(v) + ' ' + T('leads');
// horizontal bars, one group per row with the three years; onClick is optional
function hbars(el, rows, lab, label, aria, sel, onClick){
  el.replaceChildren(); if (!rows.length) return emptyMsg(el);
  const keys = ['v0', 'v1', 'v2'];
  const tip = tipFor(el);
  const W = el.clientWidth || 500, bh = 10, gh = keys.length * bh + 14, H = rows.length * gh + 6;
  const svg = d3.select(el).insert('svg', '.tip').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', aria);
  const ml = Math.min(measure(svg, rows.map(label)), W * 0.45) + 10;
  const max = d3.max(rows, r => d3.max(keys, k => r[k])) || 1;
  const mr = measure(svg, [F.int(max)]) + 8;
  const x = d3.scaleLinear().domain([0, max]).range([0, Math.max(10, W - ml - mr)]);
  rows.forEach((r, i) => {
    const g = svg.append('g').attr('transform', `translate(0,${i * gh + 3})`).attr('class', onClick ? 'hit' : null).style('opacity', sel && r[lab] !== sel ? 0.3 : 1);
    const txt = label(r) + '\n' + keys.map((k, j) => YS[j] + ': ' + nLeads(r[k])).join('\n') + (onClick ? '\n' + T('Clic para filtrar') : '');
    g.append('rect').attr('y', -3).attr('width', W).attr('height', gh).style('fill', 'transparent');
    let name = label(r);
    const t = g.append('text').attr('x', ml - 8).attr('y', keys.length * bh / 2).attr('dy', '0.35em').attr('text-anchor', 'end').text(name);
    while (t.node().getComputedTextLength() > ml - 10 && name.length > 4) { name = name.slice(0, -2); t.text(name + '…'); }
    keys.forEach((k, j) => {
      g.append('rect').attr('x', ml).attr('y', j * bh).attr('height', bh - 2).attr('width', x(r[k])).style('fill', COLS[j]);
      if (j === 2) g.append('text').attr('x', ml + x(r[k]) + 4).attr('y', j * bh + bh / 2 - 1).attr('dy', '0.35em').text(F.int(r[k])); });
    g.on('mousemove', ev => tip.show(ev, txt)).on('mouseleave', () => tip.hide());
    if (onClick) g.on('click', () => { tip.hide(); onClick(r[lab]); });
  });
}
function drawAnual(el, rows){
  el.replaceChildren(); const tip = tipFor(el);
  const W = el.clientWidth || 400, H = 260, mt = 24, mb = 28;
  const svg = d3.select(el).insert('svg', '.tip').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', T('Leads por año'));
  const x = d3.scaleBand().domain(rows.map(r => String(YS[r.anio]))).range([0, W]).padding(0.35);
  const y = d3.scaleLinear().domain([0, d3.max(rows, r => r.n) || 1]).nice().range([H - mb, mt]);
  rows.forEach((r, i) => { const a = String(YS[r.anio]);
    svg.append('rect').attr('x', x(a)).attr('width', x.bandwidth()).attr('y', y(r.n)).attr('height', y(0) - y(r.n)).style('fill', COLS[i])
      .on('mousemove', ev => tip.show(ev, a + '\n' + nLeads(r.n) + '\n' + T('Convertidos') + ': ' + F.int(r.conv))).on('mouseleave', () => tip.hide());
    svg.append('text').attr('x', x(a) + x.bandwidth() / 2).attr('y', y(r.n) - 6).attr('text-anchor', 'middle').text(F.int(r.n));
    svg.append('text').attr('x', x(a) + x.bandwidth() / 2).attr('y', H - 8).attr('text-anchor', 'middle').text(a); });
  svg.append('line').attr('x1', 0).attr('x2', W).attr('y1', y(0)).attr('y2', y(0)).style('stroke', 'var(--axis)');
}
function drawMensual(el){
  const keys = ['v0', 'v1', 'v2'];
  const rows = MESES[LANG].map((n, i) => ({mes: i + 1, nombre_mes: n, v0: 0, v1: 0, v2: 0}));
  L.forEach(r => { if (match(r)) rows[r.mes - 1]['v' + r.y]++; });
  el.replaceChildren(); const tip = tipFor(el);
  const W = el.clientWidth || 400, H = 260;
  const svg = d3.select(el).insert('svg', '.tip').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', T('Leads por mes'));
  const max = d3.max(rows, r => d3.max(keys, k => r[k])) || 1;
  const y = d3.scaleLinear().domain([0, max]).nice().range([H - 24, 10]);
  const ticks = y.ticks(5).filter(t => Number.isInteger(t)); const ml = measure(svg, ticks.map(F.int)) + 8;
  const x = d3.scalePoint().domain(rows.map(r => r.nombre_mes)).range([ml + 10, W - 10]);
  ticks.forEach(t => { svg.append('line').attr('x1', ml).attr('x2', W).attr('y1', y(t)).attr('y2', y(t)).style('stroke', 'var(--grid)');
    svg.append('text').attr('x', ml - 6).attr('y', y(t)).attr('dy', '0.35em').attr('text-anchor', 'end').text(F.int(t)); });
  const step = W < 420 ? 2 : 1;
  rows.forEach((r, i) => { if (i % step === 0) svg.append('text').attr('x', x(r.nombre_mes)).attr('y', H - 6).attr('text-anchor', 'middle').text(r.nombre_mes); });
  keys.forEach((k, j) => {
    const pts = j === 2 ? rows.filter(r => r.mes <= RAW.mesActual) : rows;   // the current year only up to this month
    svg.append('path').datum(pts).attr('d', d3.line().x(r => x(r.nombre_mes)).y(r => y(r[k]))).style('fill', 'none').style('stroke', COLS[j]).style('stroke-width', 2);
    pts.forEach(r => svg.append('circle').attr('cx', x(r.nombre_mes)).attr('cy', y(r[k])).attr('r', 3).style('fill', COLS[j])); });
  const bw = (W - ml) / rows.length;
  rows.forEach(r => svg.append('rect').attr('x', x(r.nombre_mes) - bw / 2).attr('width', bw).attr('y', 0).attr('height', H).style('fill', 'transparent')
    .on('mousemove', ev => tip.show(ev, r.nombre_mes + '\n' + keys.map((k, j) => YS[j] + ': ' + nLeads(r[k])).join('\n'))).on('mouseleave', () => tip.hide()));
}

// ---------- table helpers ----------
// a cell is [shown, class, sortValue]; sortValue defaults to the shown text
const N = (v, fmt, cls) => [v == null || !isFinite(v) ? '—' : F[fmt](v), cls, v];
const P = v => (v == null || !isFinite(v)) ? ['—', '', null] : [F.pct(v), v > 0 ? 'good' : v < 0 ? 'bad' : '', v];
const SH = v => [v == null ? '—' : F.share(v), '', v];
const fmtDate = s => { if (!s) return '—'; const [y, m, d] = s.split('-'); return LANG === 'en' ? `${+d} ${MESES.en[+m - 1]} ${y}` : `${d}/${m}/${y}`; };
const D = s => [fmtDate(s), '', s || null];
function empresaCell(r){
  const a = document.createElement('a'); a.className = 'sf'; a.textContent = r.empresa || T('(sin empresa)');
  if (RAW.sf && r.id) { a.href = RAW.sf + '/' + r.id; a.target = '_blank'; a.rel = 'noreferrer noopener'; a.title = T('Abrir en Salesforce'); }
  return [a, 'emp', (r.empresa || '').toLowerCase()];
}
function ownerCell(r){
  const s = document.createElement('span'); s.textContent = T(r.comercial);
  if (r.cola) { const t = document.createElement('span'); t.className = 'cola'; t.textContent = T('cola'); s.append(t); }
  return [s, 'l', r.comercial];
}
function estadoCell(r){ const s = document.createElement('span'); s.className = 'est est-' + r.clase; s.textContent = r.estado; return [s, 'l', r.estIdx]; }

const SORT = {}; // tbody id -> {col, dir}
function sortRows(id, rows){
  const s = SORT[id]; if (!s) return rows;
  const val = r => { const c = r.cells[s.col]; return c.length > 2 ? c[2] : (c[0] instanceof Node ? null : c[0]); };
  return rows.slice().sort((a, b) => {
    const x = val(a), y = val(b);
    if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1;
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
        else { const firstVal = (body._rows || []).map(r => { const c = r.cells[col]; return c && c.length > 2 ? c[2] : c && c[0]; }).find(v => v != null && v !== '—');
          dir = typeof firstVal === 'number' || /^\d{4}-\d\d-\d\d$/.test(firstVal || '') ? 'desc' : 'asc'; }
        SORT[body.id] = {col, dir};
        tb.querySelectorAll('thead th').forEach((h, i) => { h.dataset.sort = i === col ? dir : ''; h.setAttribute('aria-sort', i === col ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'); });
        rowsInto(body, body._rows || []);
      };
      th.addEventListener('click', go);
      th.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  });
}
// rows are given in their default order; a column the user clicked overrides it
function rowsInto(tb, rows){
  tb._rows = rows;
  if (!rows.length) { tb.replaceChildren(); const tr = tb.insertRow(); const td = tr.insertCell(); td.colSpan = 9; td.className = 'empty'; td.textContent = T(tb.dataset.empty || 'Sin leads con estos filtros.'); return; }
  let ordered = sortRows(tb.id, rows);
  if (tb._limit) ordered = ordered.slice(0, tb._limit);
  tb.replaceChildren(...ordered.map(r => { const tr = document.createElement('tr');
    if (r.onClick) { tr.className = 'click'; tr.tabIndex = 0; tr.onclick = e => { if (!e.target.closest('a')) r.onClick(); }; tr.onkeydown = e => { if (e.key === 'Enter' && !e.target.closest('a')) r.onClick(); }; }
    if (r.sel) tr.classList.add('sel');
    r.cells.forEach(c => { const td = document.createElement('td'); if (c[0] instanceof Node) td.append(c[0]); else td.textContent = c[0]; if (c[1]) td.className = c[1]; tr.appendChild(td); });
    return tr; }));
}
function fillSelect(sel, list, cur, all, onPick, label){
  sel.replaceChildren(new Option(all, ''), ...list.map(v => new Option(label ? label(v) : v, v)));
  sel.value = list.includes(cur) ? cur : ''; sel.onchange = () => onPick(sel.value);
}
const uniqBy = (a, label) => [...new Set(a)].sort((x, y) => (label ? label(x) : x).localeCompare(label ? label(y) : y, LANG));
const byDesc = i => (a, b) => String(b.cells[i][2] || '').localeCompare(String(a.cells[i][2] || ''));

// ---------- sections ----------
function renderCambios(){
  const n = L.filter(r => match(r) && r.creado >= RAW.desde), c = L.filter(r => match(r) && r.conv && r.conv >= RAW.desde);
  const w = L.filter(r => match(r) && won(r) && r.opp.cierre >= RAW.desde && r.opp.cierre <= RAW.hoy);
  const [dy, dm, dd] = RAW.desde.split('-').map(Number), [hy, hm, hd] = RAW.hoy.split('-').map(Number);
  document.getElementById('cam-rango').textContent = LANG === 'en' ? `From ${dd} ${MESES.en[dm - 1]} to ${hd} ${MESES.en[hm - 1]} ${hy}.` : `Del ${dd}/${String(dm).padStart(2, '0')} al ${hd}/${String(hm).padStart(2, '0')}/${hy}.`;
  rowsInto(document.getElementById('t-cnew'), n.map(r => ({cells: [D(r.creado), empresaCell(r), ownerCell(r), [paisName(r.pais, r.code), 'l'], [T(r.origen), 'l'], estadoCell(r)]})).sort(byDesc(0)));
  rowsInto(document.getElementById('t-cconv'), c.map(r => ({cells: [D(r.conv), empresaCell(r), ownerCell(r), [T(r.origen), 'l'], [r.opp ? r.opp.etapa : '—', 'l'], r.opp ? N(r.opp.importe, 'eur') : ['—', '', null]]})).sort(byDesc(0)));
  document.getElementById('cam-won-card').hidden = !RAW.opp;
  if (RAW.opp) rowsInto(document.getElementById('t-cwon'), w.map(r => ({cells: [D(r.opp.cierre), empresaCell(r), ownerCell(r), [T(r.origen), 'l'], D(r.creado), N(r.opp.importe, 'eur')]})).sort(byDesc(0)));
  return {nuevos: n.length, nuevos_sin: HAS('act') ? n.filter(r => !r.act).length : null, conv: c.length, conv_imp: RAW.opp ? sum(c, r => r.opp ? r.opp.importe : 0) : null,
    won: RAW.opp ? sum(w, r => r.opp.importe) : null, won_n: RAW.opp ? w.length : null};
}
const AB = {todos: false};
function renderAbiertos(ab){
  const tb = document.getElementById('t-ab');
  const all = ab.rows.map(r => { const ds = diasSin(r); return {cells: [empresaCell(r), ownerCell(r), [paisName(r.pais, r.code), 'l'], [T(r.origen), 'l'], estadoCell(r),
    [r.rating || '—', 'l' + (r.rating === 'Hot' ? ' hot' : ''), r.rating || null], D(r.creado), [F.int(ds), ds > 30 ? 'over' : '', ds]]}; }).sort(byDesc(6));
  tb._limit = AB.todos ? null : 50;
  rowsInto(tb, all);
  const shown = AB.todos ? all.length : Math.min(50, all.length);
  document.getElementById('ab-count').textContent = LANG === 'en' ? `Showing ${shown} of ${all.length}, newest first` : `Mostrando ${shown} de ${all.length}, los más recientes primero`;
  const more = document.getElementById('ab-more'); more.hidden = all.length <= 50; more.textContent = AB.todos ? T('Ver menos') : T('Ver todos');
}
function renderVenta(){
  const blk = document.getElementById('venta-block');
  if (!RAW.opp) { blk.hidden = true; return null; }
  const o = L.filter(r => match(r) && r.opp), w = o.filter(won), lost = o.filter(r => r.opp.est === 'l'), ab = o.filter(r => r.opp.est === 'o');
  rowsInto(document.getElementById('t-won'), w.map(r => ({cells: [empresaCell(r), [T(r.origen), 'l'], [r.camp || '—', 'l', r.camp || null], ownerCell(r), D(r.creado), D(r.opp.cierre),
    N(r.opp.cierre ? Math.max(0, days(r.creado, r.opp.cierre)) : null, 'int'), N(r.opp.importe, 'eur')]})).sort(byDesc(5)));
  return {n: o.length, abiertas: ab.length, won: sum(w, r => r.opp.importe), won_n: w.length, win: (w.length + lost.length) ? w.length / (w.length + lost.length) : null, pipe: sum(ab, r => r.opp.importe)};
}

function render(){
  const res = resumen(), ab = abiertos();
  const pc = group('comercial'), ps = group('origen'), pr = group('region'), pp = group('pais', r => ({region: r.region, code: r.code}));
  const cam = renderCambios(), venta = renderVenta();
  const top = ps.filter(o => o.origen !== 'Sin origen' && o.v2 > 0)[0];
  const calcs = {res, ab, cam, venta, lider_src: top ? T(top.origen) : null};
  document.querySelectorAll('[data-k]').forEach(el => {
    const p = el.dataset.k.split(':'); const src = p[0], field = p[1];
    let v = calcs[src], fmt;
    if (Array.isArray(v)) { const row = v[+p[2]]; v = row ? row[field] : null; fmt = p[3]; }
    else if (field) { v = v ? v[field] : null; fmt = p[2]; }
    el.classList.remove('good', 'bad');
    if (v == null || (fmt && !isFinite(v))) { el.textContent = '—'; return; }
    el.textContent = fmt ? F[fmt](v) : v;
    if (fmt === 'pct') { el.classList.toggle('good', v > 0); el.classList.toggle('bad', v < 0); }
  });
  // filters
  const regs = uniqBy(L.map(r => r.region), regionName), paises = uniqBy(L.filter(r => !S.region || r.region === S.region).map(r => r.pais), x => paisName(x));
  fillSelect(document.getElementById('sel-com'), uniqBy(L.map(r => r.comercial), T), S.comercial, T('Todos los propietarios'), v => setF({comercial: v}), c => ownerName(c, COLA[c]));
  fillSelect(document.getElementById('sel-src'), uniqBy(L.map(r => r.origen), T), S.origen, T('Todos los orígenes'), v => setF({origen: v}), T);
  fillSelect(document.getElementById('sel-reg'), regs, S.region, T('Todas las regiones'), v => setF({region: v, pais: ''}), regionName);
  fillSelect(document.getElementById('sel-pais'), paises, S.pais, T('Todos los países'), v => setF({pais: v}), x => paisName(x));
  const act = document.getElementById('activos');
  const parts = [S.comercial && T(S.comercial), S.origen && T(S.origen), S.region && regionName(S.region), S.pais && paisName(S.pais)].filter(Boolean);
  act.replaceChildren(); if (parts.length) { const b = document.createElement('b'); b.textContent = parts.join(' · '); act.append(T('Mostrando solo: '), b); } else act.append(T('Mostrando todos los propietarios, orígenes, regiones y países.'));
  // sections
  renderAbiertos(ab);
  drawAnual(document.getElementById('ch-anual'), res);
  drawMensual(document.getElementById('ch-mensual'));
  rowsInto(document.getElementById('t-anio'), res.map(r => ({cells: [[String(YS[r.anio]), '', r.anio], N(r.n, 'int'), N(r.conv, 'int'), SH(r.tasa), ...(HASD ? [N(r.desc, 'int')] : []), N(r.ab, 'int'),
    RAW.opp ? N(r.won, 'eur') : ['—', '', null], RAW.opp ? N(r.won_n, 'int') : ['—', '', null]]})));
  hbars(document.getElementById('ch-src'), ps, 'origen', r => T(r.origen), T('Leads por origen'), S.origen, v => toggle('origen', v));
  rowsInto(document.getElementById('t-src'), ps.map(r => ({sel: S.origen === r.origen, onClick: () => toggle('origen', r.origen), cells: [
    [T(r.origen)], N(r.v0, 'int'), N(r.v1, 'int'), N(r.v2, 'int'), P(r.var_21), SH(r.tasa), RAW.opp ? N(r.won, 'eur') : ['—', '', null]]})));
  const campCard = document.getElementById('camp-card');
  campCard.hidden = !HAS('camp') || !RAW.camp.length;
  if (!campCard.hidden) {
    const pcamp = group('camp', null, L.filter(r => r.camp && match(r))).sort((a, b) => b.n - a.n);
    rowsInto(document.getElementById('t-camp'), pcamp.map(r => ({cells: [[r.camp, 'l'], N(r.n, 'int'), N(r.c, 'int'), SH(r.tasa), RAW.opp ? N(r.won, 'eur') : ['—', '', null], D(r.ultimo)]})));
  }
  const feriaCard = document.getElementById('feria-card');
  feriaCard.hidden = !HAS('feria') || !(RAW.feria || []).length;
  if (!feriaCard.hidden) {
    const pf = group('feria', null, L.filter(r => r.feria && match(r))).sort((a, b) => b.n - a.n);
    rowsInto(document.getElementById('t-feria'), pf.map(r => ({cells: [[r.feria, 'l'], N(r.n, 'int'), N(r.c, 'int'), SH(r.tasa), RAW.opp ? N(r.won, 'eur') : ['—', '', null], D(r.ultimo)]})));
  }
  // status, in Salesforce order
  const est = RAW.st.map((s, i) => ({estado: s, i, v0: 0, v1: 0, v2: 0}));
  L.forEach(r => { if (match(r)) est[r.estIdx]['v' + r.y]++; });
  const estRows = est.filter(r => r.v0 || r.v1 || r.v2);
  hbars(document.getElementById('ch-est'), estRows, 'estado', r => r.estado, T('Leads por estado'), '', null);
  rowsInto(document.getElementById('t-est'), estRows.map(r => { const s = document.createElement('span'); s.className = 'est est-' + RAW.stc[r.i]; s.textContent = T(CLASE[RAW.stc[r.i]]);
    return {cells: [[r.estado, '', r.i], [s, 'l', RAW.stc[r.i]], N(r.v0, 'int'), N(r.v1, 'int'), N(r.v2, 'int')]}; }));
  // owners
  hbars(document.getElementById('ch-com'), pc, 'comercial', r => ownerName(r.comercial, COLA[r.comercial]), T('Leads por propietario y año'), S.comercial, v => toggle('comercial', v));
  rowsInto(document.getElementById('t-com'), pc.map(r => ({sel: S.comercial === r.comercial, onClick: () => toggle('comercial', r.comercial), cells: [
    [ownerName(r.comercial, COLA[r.comercial])], N(r.v0, 'int'), N(r.v1, 'int'), N(r.v2, 'int'), P(r.var_21), N(r.c2, 'int'), SH(r.tasa2), N(r.a, 'int'), HAS('act') ? N(r.sa, 'int') : ['—', '', null]]})));
  // markets
  hbars(document.getElementById('ch-reg'), pr, 'region', r => regionName(r.region), T('Leads por región'), S.region, v => toggle('region', v, {pais: ''}));
  rowsInto(document.getElementById('t-reg'), pr.map(r => ({sel: S.region === r.region, onClick: () => toggle('region', r.region, {pais: ''}), cells: [
    [regionName(r.region)], N(r.v0, 'int'), N(r.v1, 'int'), N(r.v2, 'int'), P(r.var_21), SH(r.tasa)]})));
  rowsInto(document.getElementById('t-pais'), pp.map(r => ({sel: S.pais === r.pais, onClick: () => toggle('pais', r.pais), cells: [
    [paisName(r.pais, r.code)], [regionName(r.region), 'l'], N(r.v0, 'int'), N(r.v1, 'int'), N(r.v2, 'int'), P(r.var_21), SH(r.tasa), N(r.a, 'int')]})));
}
function setLang(l){
  LANG = l; try { localStorage.setItem('informe-lang', l); } catch (e) {}
  applyLang(); render();
}
// cards that depend on a Salesforce field this org doesn't return are hidden
if (!HASD) document.getElementById('th-desc').remove();
document.querySelectorAll('[data-campo]').forEach(el => { if (el.tagName !== 'TH' && !HAS(el.dataset.campo)) el.hidden = true; });
if (!HAS('act')) document.getElementById('kpi-ab-d').hidden = true;
document.getElementById('ab-more').addEventListener('click', () => { AB.todos = !AB.todos; render(); });
document.getElementById('btn-limpiar').addEventListener('click', () => setF({comercial: '', origen: '', region: '', pais: ''}));
document.querySelectorAll('.lang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
const hideTips = () => document.querySelectorAll('.tip').forEach(t => { t.hidden = true; });
window.addEventListener('scroll', hideTips, {passive: true});
document.addEventListener('touchstart', e => { if (!e.target.closest('.chart')) hideTips(); }, {passive: true});
// ---------- export to Excel: every table plus the full lead list, with the filters in use ----------
// XL (the .xlsx writer) comes from src/app.js, so both reports produce files with the same design.
const XL_NAMES = {'t-cnew': 'Semana - Nuevos', 't-cconv': 'Semana - Convertidos', 't-cwon': 'Semana - Ventas', 't-ab': 'Leads abiertos', 't-anio': 'Por año',
  't-src': 'Por origen', 't-camp': 'Campañas', 't-feria': 'Ferias', 't-est': 'Por estado', 't-com': 'Por propietario', 't-reg': 'Por región', 't-pais': 'Por país', 't-won': 'Ventas ganadas'};
function exportExcel(){
  render();   // every table, including those in closed sections, with the current filters
  const X = XL.S, activos = document.getElementById('activos').textContent.trim();
  const txt = (v, b) => ({v: v == null || v === '—' ? '' : v, t: 's', s: X.cell[b].txt});
  const num = (v, kind, b, w) => v == null || !isFinite(v) ? txt('', b) : {v, t: 'n', s: X.cell[b][kind], w};
  const date = (iso, b) => iso ? {v: XL.serial(iso), t: 'n', s: X.cell[b].date, w: '00/00/0000'} : txt('', b);
  const link = (v, url, b) => url ? {v, t: 's', s: X.link[b], url} : txt(v, b);
  // table cell [shown, class, sortValue] -> Excel cell; sortValue is only the number shown when its format matches
  const cell = (c, b) => {
    const el = c[0] instanceof Node ? c[0] : null, raw = c[2];
    if (el) {
      if (el.tagName === 'A') return link(el.textContent, el.getAttribute('href'), b);
      const q = el.querySelector('.cola'); return txt(q ? el.firstChild.textContent + ' (' + q.textContent + ')' : el.textContent, b);
    }
    const shown = String(c[0] == null ? '' : c[0]);
    if (typeof raw === 'number' && isFinite(raw)) {
      if (shown === F.eur(raw)) return num(Math.round(raw * 100) / 100, 'eur', b, shown);
      if (shown === F.share(raw) || shown === F.pct(raw)) return num(raw, 'pct', b, shown);
      if (shown === F.int(raw)) return num(raw, 'int', b, shown);
    }
    if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) return date(raw, b);
    return /^20\d\d$/.test(shown) ? num(+shown, 'txt', b, shown) : txt(shown, b);
  };
  const mk = (name, title, note, head, rows) => ({name: T(name), head: 2, heights: {0: 26, 2: 30},
    rows: [[{v: title, t: 'title', s: X.sheetTitle}], [{v: note, t: 'title', s: X.note}], head.map(h => ({v: h, t: 's', s: X.header})), ...rows]});
  const sheets = [];
  // full lead list, one row per lead
  const cols = [
    ['Creado', (r, b) => date(r.creado, b)],
    ['Empresa', (r, b) => link(r.empresa || T('(sin empresa)'), RAW.sf && r.id ? RAW.sf + '/' + r.id : '', b)],
    ['Propietario', (r, b) => txt(ownerName(r.comercial, r.cola), b)],
    ['País', (r, b) => txt(paisName(r.pais, r.code), b)],
    ['Región', (r, b) => txt(regionName(r.region), b)],
    ['Origen', (r, b) => txt(T(r.origen), b)],
    ['Estado', (r, b) => txt(r.estado, b)],
    ['Cuenta como', (r, b) => txt(T(CLASE[r.clase]), b)],
    ['Valoración', (r, b) => txt(r.rating, b), 'rating'],
    ['Campaña', (r, b) => txt(r.camp, b), 'camp'],
    ['Feria', (r, b) => txt(r.feria, b), 'feria'],
    ['Última actividad', (r, b) => date(r.act, b), 'act'],
    ['Días sin actividad', (r, b) => r.clase === 'a' ? num(diasSin(r), 'int', b) : txt('', b), 'act'],
    ['Convertido', (r, b) => date(r.conv, b)],
    ['Etapa de la oportunidad', (r, b) => txt(r.opp ? r.opp.etapa : '', b), 'opp'],
    ['Importe', (r, b) => num(r.opp ? r.opp.importe : null, 'eur', b), 'opp'],
    ['Venta cerrada', (r, b) => date(won(r) ? r.opp.cierre : '', b), 'opp'],
  ].filter(c => !c[2] || HAS(c[2]));
  const leads = L.filter(r => match(r)).sort((a, b) => b.creado.localeCompare(a.creado));
  if (leads.length) sheets.push(mk('Todos los leads', T('Todos los leads'), activos, cols.map(c => T(c[0])), leads.map((r, i) => cols.map(c => c[1](r, i % 2)))));
  // the report's tables, complete and in the order shown
  document.querySelectorAll('tbody[id]').forEach(tb => {
    if (!tb._rows || !tb._rows.length || (tb.closest('.card') || {}).hidden || (tb.closest('#venta-block') || {}).hidden) return;
    const ths = [...tb.closest('table').tHead.rows[0].cells], keep = ths.map(th => !th.dataset.campo || HAS(th.dataset.campo));
    const h3 = tb.closest('.card').querySelector('h3'), sec = document.querySelector(`[aria-controls="${tb.closest('.sec-body').id}"] span`);
    const note = tb.closest('#cambios-block') ? document.getElementById('cam-rango').textContent + ' ' + activos : activos;
    sheets.push(mk(XL_NAMES[tb.id] || tb.id, (h3 || sec).textContent.trim(), note, ths.filter((_, i) => keep[i]).map(th => th.textContent.trim()),
      sortRows(tb.id, tb._rows).map((r, i) => r.cells.filter((_, ci) => keep[ci]).map(c => cell(c, i % 2)))));
    if (tb.id === 't-anio') {   // the monthly chart has no table on the page
      const m = MESES[LANG].map(() => [0, 0, 0]); L.forEach(r => { if (match(r)) m[r.mes - 1][r.y]++; });
      sheets.push(mk('Por mes', T('Leads por mes'), activos, [T('Mes'), ...YS.map(String)],
        m.map((v, i) => [txt(MESES[LANG][i], i % 2), ...v.map((n, y) => y === 2 && i + 1 > RAW.mesActual ? txt('', i % 2) : num(n, 'int', i % 2))])));
    }
  });
  const kv = (k, v) => [{v: T(k), t: 's', s: X.label}, {v, t: 's', s: X.value}];
  const info = [[], [], [], [{v: T('Informe de leads · Uso interno').toUpperCase(), t: 's', s: X.eyebrow}],
    [{v: document.querySelector('h1').textContent.trim(), t: 's', s: X.title}], [],
    kv('Actualizado', document.querySelector('.topbar .meta').textContent.trim().replace(/^(Actualizado el|Updated)\s*/i, '')),
    kv('Filtros', activos), kv('Leads incluidos', F.int(leads.length)), kv('Fuente', 'Salesforce'), [],
    [{v: T('Hojas de este archivo'), t: 's', s: X.label}], ...sheets.map(sh => [{v: sh.name, t: 's', s: X.value}])];
  let logo = null;
  try { const img = document.querySelector('.topbar img'), h = 44;
    logo = {png: Uint8Array.from(atob(img.src.split(',')[1]), ch => ch.charCodeAt(0)), w: Math.round(h * img.naturalWidth / img.naturalHeight), h}; } catch (e) {}
  const blob = XL.book([{name: T('Información'), rows: info, widths: [32, 70], heights: {0: 20, 1: 20, 2: 14, 4: 30}, tab: 'FFEF3344'}, ...sheets], logo);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `${T('Informe de leads')} Inèdit ${RAW.hoy}.xlsx`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
document.getElementById('btn-excel').addEventListener('click', exportExcel);
// ---------- collapsible sections: every visit starts with all of them closed ----------
function setSection(btn, open){
  btn.setAttribute('aria-expanded', String(open));
  const body = document.getElementById(btn.getAttribute('aria-controls')); if (body) body.hidden = !open;
}
document.querySelectorAll('.sec-btn').forEach(btn => {
  setSection(btn, false);
  btn.addEventListener('click', () => { const open = btn.getAttribute('aria-expanded') !== 'true'; setSection(btn, open); if (open) render(); });   // charts need a redraw at their real width
});
const allSections = open => { document.querySelectorAll('.sec-btn').forEach(b => setSection(b, open)); if (open) render(); };
document.getElementById('btn-expand').addEventListener('click', () => allSections(true));
document.getElementById('btn-collapse').addEventListener('click', () => allSections(false));
let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(render, 150); });
collectText(); initSort(); applyLang(); render();
