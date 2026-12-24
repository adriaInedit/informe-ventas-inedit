// Builds the sales report from Salesforce into dist/report.html (not encrypted).
// The GitHub Action then encrypts it with staticrypt into dist/index.html.
//
// Environment:
//   SF_DOMAIN        e.g. https://inedit.my.salesforce.com  (default below)
//   SF_CLIENT_ID     consumer key of the External Client App (secret)
//   SF_CLIENT_SECRET consumer secret of the External Client App (secret)
// Local test without Salesforce:  node scripts/build.mjs --sample sample.json
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {rutaLeads} from './enlace-leads.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const API = 'v61.0';
const TZ = 'Europe/Madrid';
const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const MES_C = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];

// ---- today in Madrid
const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'})
  .formatToParts(new Date()).map(p => [p.type, p.value]));
const NOW = {y: +parts.year, m: +parts.month, d: +parts.day, hh: parts.hour, mm: parts.minute};
// Fiscal years run from 1 April to 31 March. A fiscal year is named by the year it starts in
// (2026 = 1 April 2026 – 31 March 2027) and shown as "2026/27".
const FS = 4;                                          // first month of the fiscal year
const FY = NOW.m >= FS ? NOW.y : NOW.y - 1;            // fiscal year we are in today
const YEARS = [FY - 2, FY - 1, FY];
const fyOf = (y, m) => (m >= FS ? y : y - 1);          // fiscal year of a calendar month
const fmOf = m => ((m - FS + 12) % 12) + 1;            // month within the fiscal year (1 = April)
const FM_NOW = fmOf(NOW.m);
const fyLabel = y => `${y}/${String(y + 1).slice(2)}`;
const FY_INI = y => `${y}-${String(FS).padStart(2, '0')}-01`;
const FY_FIN = y => new Date(Date.UTC(y + 1, FS - 1, 0)).toISOString().slice(0, 10);
// "what changed": the last 7 days including today, from 00:00 Madrid time
const ymd = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
const DESDE = ymd(NOW.y, NOW.m, NOW.d - 6);
const madridDate = iso => new Intl.DateTimeFormat('en-CA', {timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date(iso));
function madridMidnightUtc(day){
  const guess = Date.parse(day + 'T00:00:00Z');
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'})
    .formatToParts(new Date(guess)).map(x => [x.type, x.value]));
  const asMadrid = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
  return new Date(guess - (asMadrid - guess)).toISOString().replace(/\.\d+Z$/, 'Z');
}
const SINCE = madridMidnightUtc(DESDE);

// ---- Salesforce
async function sfLogin(){
  const domain = (process.env.SF_DOMAIN || 'https://inedit.my.salesforce.com').replace(/\/$/, '');
  const id = process.env.SF_CLIENT_ID, secret = process.env.SF_CLIENT_SECRET;
  if (!id || !secret) throw new Error('Faltan los secrets SF_CLIENT_ID / SF_CLIENT_SECRET');
  const tok = await fetch(domain + '/services/oauth2/token', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'},
    body: new URLSearchParams({grant_type: 'client_credentials', client_id: id, client_secret: secret})});
  const tj = await tok.json();
  if (!tok.ok) throw new Error('Login en Salesforce fallido: ' + (tj.error_description || tj.error || tok.status));
  return {base: tj.instance_url || domain, H: {Authorization: 'Bearer ' + tj.access_token}};
}
// Runs the first query variant that Salesforce accepts (some orgs lack multi-currency or record types).
async function sfQuery(sf, variants, label){
  let lastErr;
  for (const soql of variants) {
    let url = `${sf.base}/services/data/${API}/query?q=${encodeURIComponent(soql)}`;
    const out = []; let ok = true;
    while (url) {
      const r = await fetch(url, {headers: sf.H}); const j = await r.json();
      if (!r.ok) { lastErr = JSON.stringify(j).slice(0, 300); ok = false; break; }
      out.push(...j.records);
      url = j.nextRecordsUrl ? sf.base + j.nextRecordsUrl : null;
    }
    if (ok) {
      if (variants[0].includes('RecordType') && !soql.includes('RecordType')) console.log(`Aviso (${label}): no se pudo leer el tipo de cuenta (RecordType):`, lastErr);
      return out;
    }
  }
  throw new Error(`Consulta a Salesforce fallida (${label}): ` + lastErr);
}
const variants = (fields, where) => [
  `SELECT ${fields}, Account.RecordType.Name, convertCurrency(Amount) FROM Opportunity ${where}`,
  `SELECT ${fields}, Account.RecordType.Name, Amount FROM Opportunity ${where}`,
  `SELECT ${fields}, convertCurrency(Amount) FROM Opportunity ${where}`,
  `SELECT ${fields}, Amount FROM Opportunity ${where}`,
];
const common = r => ({id: r.Id || null, name: r.Name || '', owner: r.Owner?.Name || 'Sin propietario', account: r.Account?.Name || 'Sin cuenta', country: r.Account?.BillingCountry || '',
  type: r.Account?.RecordType?.Name || 'Sin tipo', closeDate: r.CloseDate, amount: r.Amount ?? r.expr0 ?? 0});
const chunks = (a, n) => { const out = []; for (let i = 0; i < a.length; i += n) out.push(a.slice(i, n + i)); return out; };
async function sfData(){
  const sf = await sfLogin();
  // account type comes from the Account record type (Client, Distributor, Manufacturer, Other)
  const won = await sfQuery(sf, variants('Id, Name, Owner.Name, Account.Name, Account.BillingCountry, CloseDate',
    `WHERE IsWon = true AND CloseDate >= ${FY_INI(YEARS[0])} AND CloseDate <= ${FY_FIN(YEARS[2])}`), 'ganadas');
  const open = await sfQuery(sf, variants('Id, Name, Owner.Name, Account.Name, Account.BillingCountry, StageName, Probability, CloseDate',
    'WHERE IsClosed = false'), 'abiertas');
  let stages = [], stageInfo = {};
  try {
    const st = await sfQuery(sf, ['SELECT MasterLabel, SortOrder, IsWon, IsClosed FROM OpportunityStage WHERE IsActive = true ORDER BY SortOrder'], 'etapas');
    stages = st.map(s => s.MasterLabel);
    st.forEach((s, i) => { stageInfo[s.MasterLabel] = {o: i, won: !!s.IsWon, closed: !!s.IsClosed}; });
  } catch (e) { console.log('Aviso: no se pudo leer el orden de las etapas.'); }
  const opp = r => Object.assign(common(r), {stage: r.StageName || '—'});
  // ---- what changed in the last 7 days
  let nuevas = null;
  try {
    nuevas = (await sfQuery(sf, variants('Id, Name, Owner.Name, Account.Name, Account.BillingCountry, StageName, CloseDate, CreatedDate',
      `WHERE CreatedDate >= ${SINCE}`), 'nuevas')).map(r => Object.assign(opp(r), {created: madridDate(r.CreatedDate)}));
  } catch (e) { console.log('Aviso: no se pudieron leer las oportunidades nuevas.'); }
  let etapas = null;
  try {
    // OpportunityHistory keeps a row each time stage, amount, probability or close date change; a stage change is a row whose stage differs from the previous row
    const ids = [...new Set((await sfQuery(sf, [`SELECT OpportunityId FROM OpportunityHistory WHERE CreatedDate >= ${SINCE}`], 'historial')).map(r => r.OpportunityId))];
    const hist = [], info = {};
    for (const part of chunks(ids, 150)) {
      const list = part.map(id => `'${id}'`).join(',');
      hist.push(...await sfQuery(sf, [`SELECT OpportunityId, StageName, CreatedDate FROM OpportunityHistory WHERE OpportunityId IN (${list}) ORDER BY OpportunityId, CreatedDate`], 'historial'));
      (await sfQuery(sf, variants('Id, Name, Owner.Name, Account.Name, Account.BillingCountry, StageName, CloseDate', `WHERE Id IN (${list})`), 'historial'))
        .forEach(r => { info[r.Id] = opp(r); });
    }
    etapas = []; let prev = null;
    for (const h of hist) {
      if (prev && prev.OpportunityId === h.OpportunityId && prev.StageName !== h.StageName && h.CreatedDate >= SINCE.slice(0, 19) && info[h.OpportunityId])
        etapas.push(Object.assign({}, info[h.OpportunityId], {from: prev.StageName, to: h.StageName, date: madridDate(h.CreatedDate)}));
      prev = h;
    }
  } catch (e) { console.log('Aviso: no se pudo leer el historial de etapas (OpportunityHistory).'); }
  const out = {won: won.map(common), open: open.map(r => Object.assign(opp(r), {prob: r.Probability ?? null})), stages, stageInfo, nuevas, etapas, productos: false};
  // ---- product lines of each opportunity (OpportunityLineItem), for the product filter. Without them the report is published without that filter.
  try {
    const all = [...out.won, ...out.open, ...(nuevas || []), ...(etapas || [])];
    const lines = new Map();
    const read = async where => (await sfQuery(sf, ['convertCurrency(TotalPrice)', 'TotalPrice'].map(f =>
      `SELECT Id, OpportunityId, Product2.Name, ${f} FROM OpportunityLineItem WHERE ${where}`), 'productos')).forEach(l => {
        if (!lines.has(l.OpportunityId)) lines.set(l.OpportunityId, new Map());
        lines.get(l.OpportunityId).set(l.Id, [l.Product2?.Name || '', l.TotalPrice ?? l.expr0 ?? 0]); });
    await read(`Opportunity.IsWon = true AND Opportunity.CloseDate >= ${FY_INI(YEARS[0])} AND Opportunity.CloseDate <= ${FY_FIN(YEARS[2])}`);
    await read('Opportunity.IsClosed = false');
    // the week's news can also hold lost opportunities, not covered by the two queries above
    const main = new Set([...out.won, ...out.open].map(r => r.id));
    const rest = [...new Set(all.map(r => r.id).filter(id => id && !main.has(id)))];
    for (const part of chunks(rest, 150)) await read(`OpportunityId IN (${part.map(id => `'${id}'`).join(',')})`);
    if (!lines.size) throw new Error('Salesforce no ha devuelto ninguna línea de producto');
    all.forEach(r => { r.lines = [...(lines.get(r.id) || new Map()).values()]; });
    out.productos = true;
  } catch (e) { console.log('Aviso: no se pudieron leer los productos; el informe se publica sin el filtro por producto.', e.message); }
  return out;
}

// ---- countries
const CT = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/countries.json'), 'utf8'));
function country(raw){
  const s = String(raw || '').trim();
  if (!s || s === '-') return ['Sin país en la cuenta', 'Sin país', ''];
  const up = s.toUpperCase();
  const code = CT.codes[up] ? up : CT.alias[up];
  if (code && CT.codes[code]) return [...CT.codes[code], code];
  return [s, 'Otros', ''];
}

// ---- build
const sampleIdx = process.argv.indexOf('--sample');
const SF = sampleIdx > 0 ? JSON.parse(fs.readFileSync(process.argv[sampleIdx + 1], 'utf8')) : await sfData();
// a sample file can be the old plain list of won opportunities
const recs = Array.isArray(SF) ? SF : SF.won;
const OPEN = Array.isArray(SF) ? [] : (SF.open || []), STAGES = Array.isArray(SF) ? [] : (SF.stages || []);
if (!recs.length) throw new Error('Salesforce no ha devuelto oportunidades; no publico un informe vacío.');

const idx = () => { const m = new Map(), list = []; return {list, get(k){ if (!m.has(k)) { m.set(k, list.length); list.push(k); } return m.get(k); }}; };
const COM = idx(), PAIS = idx(), CLI = idx(), TIPO = idx();
// ---- products. Each opportunity becomes a list of [product index, amount]; index 0 is "no product".
// Whatever part of the opportunity amount is not explained by its lines goes to "no product", so the lines always add up to the amount.
const PRODUCTOS = !Array.isArray(SF) && !!SF.productos;
const PROD = [''], prodIdx = new Map();
function lineas(r){
  const m = new Map(); let left = Number(r.amount) || 0;
  for (const [raw, a] of r.lines || []) {
    const name = String(raw || '').trim().replace(/\s+/g, ' '), k = name.toLowerCase(), amt = Number(a) || 0;
    if (!name) continue;
    if (!prodIdx.has(k)) { prodIdx.set(k, PROD.length); PROD.push(name); }
    const i = prodIdx.get(k); m.set(i, (m.get(i) || 0) + amt); left -= amt;
  }
  if (!m.size || Math.abs(left) >= 1) m.set(0, left);
  return [...m].map(([i, a]) => [i, Math.round(a * 100) / 100]);
}
// won opportunities one by one, only used when a product is chosen: [com, pais, yearIdx, month, tipo, cli, inYtd, lines]
const LIN = [];
const vAgg = new Map(), cAgg = new Map();
// every won sale with its position in the fiscal year, so the page can recompute the comparison for any date range:
// [index in RAW.v, index in RAW.c or -1, month within fiscal year * 100 + day, amount]
const DET = [];
// name, customer and close date of each of those sales (same order as DET and LIN), for the full list in the Excel export
const VEN = [];
for (const r of recs) {
  const [y, m, d] = r.closeDate.split('-').map(Number);
  const yi = YEARS.indexOf(fyOf(y, m)); if (yi < 0) continue;
  const mo = fmOf(m);                                  // month within the fiscal year (1 = April)
  const amt = Number(r.amount) || 0;
  const inYtd = mo < FM_NOW || (mo === FM_NOW && d <= NOW.d);   // same point of each fiscal year
  const [pn, reg, cc] = country(r.country);
  const ci = COM.get(r.owner), pi = PAIS.get(pn + '\u0000' + reg + '\u0000' + cc);
  const ti = TIPO.get(r.type || 'Sin tipo');
  const vk = [ci, pi, yi, mo, ti].join('|');
  if (!vAgg.has(vk)) vAgg.set(vk, Object.assign([ci, pi, yi, mo, ti, 0, 0, 0, 0], {i: vAgg.size}));
  const v = vAgg.get(vk);
  v[5] += amt; v[6] += 1; if (inYtd) { v[7] += amt; v[8] += 1; }
  const pos = mo * 100 + d;
  if (PRODUCTOS) LIN.push([ci, pi, yi, mo, ti, CLI.get(r.account), inYtd ? 1 : 0, lineas(r), pos]);
  let cIdx = -1;
  if (amt > 0) {
    const li = CLI.get(r.account), ck = [li, ci, pi, yi, ti].join('|');
    if (!cAgg.has(ck)) cAgg.set(ck, Object.assign([li, ci, pi, yi, ti, 0, 0], {i: cAgg.size}));
    const c = cAgg.get(ck);
    c[5] += amt; if (inYtd) c[6] += amt;
    cIdx = c.i;
  }
  DET.push([v.i, cIdx, pos, Math.round(amt * 100) / 100]);
  VEN.push([r.name || '', CLI.get(r.account), r.closeDate]);
}
const round = a => a.map((x, i) => (i >= 5 ? Math.round(x) : x));
// open opportunities, one row each: [name, cli, com, pais, tipo, stageIdx, amount, prob, closeDate, lines]
const STG = idx(); STAGES.forEach(s => STG.get(s));
// overdue opportunities (expected close date already past) are left out
const HOY = `${NOW.y}-${String(NOW.m).padStart(2, '0')}-${String(NOW.d).padStart(2, '0')}`;
const openRows = OPEN.filter(r => !r.closeDate || r.closeDate >= HOY).map(r => {
  const [pn, reg, cc] = country(r.country);
  return [r.name, CLI.get(r.account), COM.get(r.owner), PAIS.get(pn + '\u0000' + reg + '\u0000' + cc), TIPO.get(r.type || 'Sin tipo'),
    STG.get(r.stage), Math.round(Number(r.amount) || 0), r.prob == null ? null : Number(r.prob), r.closeDate, PRODUCTOS ? lineas(r) : null];
});
// ---- sales targets (secret OBJETIVOS, or --objetivos file locally)
// Targets follow the fiscal year (1 April – 31 March): "anio": 2026 means April 2026 – March 2027.
let OBJ = null;
const objIdx = process.argv.indexOf('--objetivos');
const objTxt = objIdx > 0 ? fs.readFileSync(process.argv[objIdx + 1], 'utf8') : process.env.OBJETIVOS;
if (objTxt && objTxt.trim()) {
  const o = JSON.parse(objTxt);
  const m0 = FS;                                    // targets follow the same fiscal year as the report
  const fy = NOW.m >= m0 ? NOW.y : NOW.y - 1;              // fiscal year we are in today
  if (o.anio === fy) {
    const start = Date.UTC(fy, m0 - 1, 1), end = Date.UTC(fy + 1, m0 - 1, 1);
    const elapsed = (Date.UTC(NOW.y, NOW.m - 1, NOW.d) - start) / 864e5 + 1;
    const last = new Date(end - 864e5);
    OBJ = {anio: o.anio, ini: [fy, m0], ritmo: elapsed / ((end - start) / 864e5),
      lastDay: [last.getUTCFullYear(), last.getUTCMonth() + 1, last.getUTCDate()],
      rows: o.objetivos.map(x => ({m: x.mercado, c: x.paises, com: x.comercial, t: x.objetivo}))};
  } else console.log(`Objetivos de ${o.anio} ignorados: el año fiscal actual es ${fy} (desde ${MESES[m0 - 1]}).`);
}
const objPeriodo = l => `${l[OBJ.ini[1] - 1]} ${OBJ.ini[0]} – ${l[OBJ.lastDay[1] - 1]} ${OBJ.lastDay[0]}`;
// ---- what changed in the last 7 days. Rows: [name, cli, com, pais, tipo, amount, date, extra1, extra2, lines]
const base = r => { const [pn, reg, cc] = country(r.country);
  return [r.name || '', CLI.get(r.account), COM.get(r.owner), PAIS.get(pn + '\u0000' + reg + '\u0000' + cc), TIPO.get(r.type || 'Sin tipo'), Math.round(Number(r.amount) || 0)]; };
const ln = r => (PRODUCTOS ? lineas(r) : null);
const SI = Array.isArray(SF) ? {} : (SF.stageInfo || {});
const wonWeek = recs.filter(r => r.closeDate >= DESDE && r.closeDate <= HOY);
const wonNames = new Set(wonWeek.map(r => r.name + '|' + r.account));
const CAMBIOS = {
  desde: DESDE,
  // stage names with their Salesforce order and whether they are won / lost
  st: SI,
  won: wonWeek.map(r => [...base(r), r.closeDate, null, null, ln(r)]),
  nuevas: Array.isArray(SF) || !SF.nuevas ? null : SF.nuevas.map(r => [...base(r), r.created, r.stage, r.closeDate || '', ln(r)]),
  // a deal moved to a won stage already shows under sales closed, unless its close date is outside the 7 days
  etapas: Array.isArray(SF) || !SF.etapas ? null : SF.etapas.filter(r => !(SI[r.to]?.won && wonNames.has(r.name + '|' + r.account)))
    .map(r => [...base(r), r.date, r.from, r.to, ln(r)]),
};
const RAW = {
  years: YEARS.map(fyLabel), fy: YEARS, fs: FS, fyFin: FY_FIN(YEARS[2]), mesActual: FM_NOW,
  com: COM.list, pais: PAIS.list.map(k => k.split('\u0000')), cli: CLI.list, tipo: TIPO.list, etapas: STG.list, open: openRows, hoy: `${NOW.y}-${String(NOW.m).padStart(2, '0')}-${String(NOW.d).padStart(2, '0')}`,
  v: [...vAgg.values()].map(x => round([...x])), c: [...cAgg.values()].map(x => round([...x])), d: DET, ven: VEN, obj: OBJ, cambios: CAMBIOS,
  prod: PRODUCTOS ? PROD : null, lin: PRODUCTOS ? LIN : null,
};

const head = fs.readFileSync(path.join(ROOT, 'src/head.html'), 'utf8');
const app = fs.readFileSync(path.join(ROOT, 'src/app.js'), 'utf8');
const d3 = fs.readFileSync(path.join(ROOT, 'node_modules/d3/dist/d3.min.js'), 'utf8');
const asset = f => fs.readFileSync(path.join(ROOT, 'src/assets', f)).toString('base64');
const FONTFACES = [400, 500, 600, 700, 800].map(w => `@font-face{font-family:"Exo 2";font-style:normal;font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${asset(`Exo2-${w}.woff2`)}) format("woff2")}`).join('\n');
// button to the leads report (no login, unguessable link); only if it was published in this same run
const RUTA_LEADS = process.env.LEADS_OK === 'true' ? rutaLeads() : null;
const ph = {
  ENLACE_LEADS: RUTA_LEADS ? `<a class="linkbtn" href="${RUTA_LEADS}/">Informe de leads</a>` : '',
  OBJ_ANIO: OBJ ? OBJ.anio : '',
  OBJ_PERIODO: OBJ ? objPeriodo(MESES) : '', OBJ_PERIODO_EN: OBJ ? objPeriodo(MONTHS) : '',
  OBJ_MES_INI: OBJ ? MESES[OBJ.ini[1] - 1] : '', OBJ_MES_INI_EN: OBJ ? MONTHS[OBJ.ini[1] - 1] : '',
  OBJ_FIN: OBJ ? `${OBJ.lastDay[2]} de ${MESES[OBJ.lastDay[1] - 1]} de ${OBJ.lastDay[0]}` : '',
  OBJ_FIN_EN: OBJ ? `${OBJ.lastDay[2]} ${MONTHS[OBJ.lastDay[1] - 1]} ${OBJ.lastDay[0]}` : '',
  RITMO: OBJ ? Math.round(OBJ.ritmo * 100) + ' %' : '',
  FONTFACES, LOGO: 'data:image/png;base64,' + asset('fiery-inedit_logo.png'),
  Y0: fyLabel(YEARS[0]), Y1: fyLabel(YEARS[1]), Y2: fyLabel(YEARS[2]),
  Y0S: fyLabel(YEARS[0]).slice(2), Y1S: fyLabel(YEARS[1]).slice(2), Y2S: fyLabel(YEARS[2]).slice(2),
  // "Update now" button: a GitHub token that can only start this repository's workflow. It goes only into the
  // encrypted page (never into the repository or the logs); without it the button is not shown.
  SYNC: JSON.stringify(process.env.DISPATCH_TOKEN ? {t: process.env.DISPATCH_TOKEN, r: process.env.GITHUB_REPOSITORY || 'adriaInedit/informe-ventas-inedit', w: 'actualizar.yml'} : null),
  FY_DESDE: FY_INI(YEARS[2]), FY_HASTA: FY_FIN(YEARS[2]), HOY_ISO: HOY,
  Y0_INI: YEARS[0], Y2_INI: YEARS[2], Y2_FIN: YEARS[2] + 1,
  CORTE: `${NOW.d} de ${MESES[NOW.m - 1]}`, CORTE_C: `${NOW.d} ${MES_C[NOW.m - 1]}`,
  CORTE_EN: `${NOW.d} ${MONTHS[NOW.m - 1]}`, CORTE_C_EN: `${NOW.d} ${MONTHS[NOW.m - 1].slice(0, 3)}`,
  ACTUALIZADO_EN: `${String(NOW.d).padStart(2, '0')}/${String(NOW.m).padStart(2, '0')}/${NOW.y} at ${NOW.hh}:${NOW.mm}`,
  ACTUALIZADO: `${String(NOW.d).padStart(2, '0')}/${String(NOW.m).padStart(2, '0')}/${NOW.y} a las ${NOW.hh}:${NOW.mm}`,
};
const fill = s => s.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in ph ? String(ph[k]) : m));
const html = fill(head)
  + '<script>' + d3 + '</script>\n<script>\nconst RAW = ' + JSON.stringify(RAW).replace(/<\//g, '<\\/') + ';\n' + fill(app) + '</script>\n</body>\n</html>\n';
fs.mkdirSync(path.join(ROOT, 'dist'), {recursive: true});
fs.writeFileSync(path.join(ROOT, 'dist/report.html'), html);
console.log(PRODUCTOS ? `Productos: ${PROD.length - 1} distintos; ${LIN.filter(r => r[7].some(l => l[0])).length} de ${LIN.length} ventas ganadas tienen productos.` : 'Productos: sin datos, filtro oculto.');
console.log('Tipos de cuenta:', TIPO.list.join(', '));
console.log(`Abiertas: ${openRows.length} oportunidades (${OPEN.length - openRows.length} vencidas excluidas); etapas: ${STG.list.join(', ')}`);
console.log(`Últimos 7 días (desde ${DESDE}): ${CAMBIOS.won.length} ventas cerradas, ${CAMBIOS.nuevas ? CAMBIOS.nuevas.length : 'sin datos de'} oportunidades nuevas, ${CAMBIOS.etapas ? CAMBIOS.etapas.length : 'sin datos de'} cambios de etapa.`);
console.log(`OK: ${recs.length} oportunidades, ${RAW.v.length} filas de ventas, ${RAW.c.length} filas de clientes. Corte: ${ph.CORTE} ${NOW.y}.`);
