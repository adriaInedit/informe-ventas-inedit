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
const YEARS = [NOW.y - 2, NOW.y - 1, NOW.y];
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
      if (variants.length > 1 && !soql.includes('RecordType')) console.log(`Aviso (${label}): no se pudo leer el tipo de cuenta (RecordType):`, lastErr);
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
const common = r => ({name: r.Name || '', owner: r.Owner?.Name || 'Sin propietario', account: r.Account?.Name || 'Sin cuenta', country: r.Account?.BillingCountry || '',
  type: r.Account?.RecordType?.Name || 'Sin tipo', closeDate: r.CloseDate, amount: r.Amount ?? r.expr0 ?? 0});
const chunks = (a, n) => { const out = []; for (let i = 0; i < a.length; i += n) out.push(a.slice(i, n + i)); return out; };
async function sfData(){
  const sf = await sfLogin();
  // account type comes from the Account record type (Client, Distributor, Manufacturer, Other)
  const won = await sfQuery(sf, variants('Name, Owner.Name, Account.Name, Account.BillingCountry, CloseDate',
    `WHERE IsWon = true AND CloseDate >= ${YEARS[0]}-01-01 AND CloseDate <= ${YEARS[2]}-12-31`), 'ganadas');
  const open = await sfQuery(sf, variants('Name, Owner.Name, Account.Name, Account.BillingCountry, StageName, Probability, CloseDate',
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
    nuevas = (await sfQuery(sf, variants('Name, Owner.Name, Account.Name, Account.BillingCountry, StageName, CloseDate, CreatedDate',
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
  return {won: won.map(common), open: open.map(r => Object.assign(opp(r), {prob: r.Probability ?? null})), stages, stageInfo, nuevas, etapas};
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
const vAgg = new Map(), cAgg = new Map();
for (const r of recs) {
  const [y, mo, d] = r.closeDate.split('-').map(Number);
  const yi = YEARS.indexOf(y); if (yi < 0) continue;
  const amt = Number(r.amount) || 0;
  const inYtd = mo < NOW.m || (mo === NOW.m && d <= NOW.d);
  const [pn, reg, cc] = country(r.country);
  const ci = COM.get(r.owner), pi = PAIS.get(pn + '\u0000' + reg + '\u0000' + cc);
  const ti = TIPO.get(r.type || 'Sin tipo');
  const vk = [ci, pi, yi, mo, ti].join('|');
  const v = vAgg.get(vk) || [ci, pi, yi, mo, ti, 0, 0, 0, 0];
  v[5] += amt; v[6] += 1; if (inYtd) { v[7] += amt; v[8] += 1; }
  vAgg.set(vk, v);
  if (amt > 0) {
    const li = CLI.get(r.account), ck = [li, ci, pi, yi, ti].join('|');
    const c = cAgg.get(ck) || [li, ci, pi, yi, ti, 0, 0];
    c[5] += amt; if (inYtd) c[6] += amt;
    cAgg.set(ck, c);
  }
}
const round = a => a.map((x, i) => (i >= 5 ? Math.round(x) : x));
// open opportunities, one row each: [name, cli, com, pais, tipo, stageIdx, amount, prob, closeDate]
const STG = idx(); STAGES.forEach(s => STG.get(s));
// overdue opportunities (expected close date already past) are left out
const HOY = `${NOW.y}-${String(NOW.m).padStart(2, '0')}-${String(NOW.d).padStart(2, '0')}`;
const openRows = OPEN.filter(r => !r.closeDate || r.closeDate >= HOY).map(r => {
  const [pn, reg, cc] = country(r.country);
  return [r.name, CLI.get(r.account), COM.get(r.owner), PAIS.get(pn + '\u0000' + reg + '\u0000' + cc), TIPO.get(r.type || 'Sin tipo'),
    STG.get(r.stage), Math.round(Number(r.amount) || 0), r.prob == null ? null : Number(r.prob), r.closeDate];
});
// ---- sales targets (secret OBJETIVOS, or --objetivos file locally); only for the current year
let OBJ = null;
const objIdx = process.argv.indexOf('--objetivos');
const objTxt = objIdx > 0 ? fs.readFileSync(process.argv[objIdx + 1], 'utf8') : process.env.OBJETIVOS;
if (objTxt && objTxt.trim()) {
  const o = JSON.parse(objTxt);
  if (o.anio === YEARS[2]) {
    const start = Date.UTC(NOW.y, 0, 1), days = (Date.UTC(NOW.y + 1, 0, 1) - start) / 864e5;
    const doy = (Date.UTC(NOW.y, NOW.m - 1, NOW.d) - start) / 864e5 + 1;
    OBJ = {anio: o.anio, ritmo: doy / days, rows: o.objetivos.map(x => ({m: x.mercado, c: x.paises, com: x.comercial, t: x.objetivo}))};
  } else console.log(`Objetivos de ${o.anio} ignorados: el año actual es ${YEARS[2]}.`);
}
// ---- what changed in the last 7 days. Rows: [name, cli, com, pais, tipo, amount, date, ...]
const base = r => { const [pn, reg, cc] = country(r.country);
  return [r.name || '', CLI.get(r.account), COM.get(r.owner), PAIS.get(pn + '\u0000' + reg + '\u0000' + cc), TIPO.get(r.type || 'Sin tipo'), Math.round(Number(r.amount) || 0)]; };
const SI = Array.isArray(SF) ? {} : (SF.stageInfo || {});
const wonWeek = recs.filter(r => r.closeDate >= DESDE && r.closeDate <= HOY);
const wonNames = new Set(wonWeek.map(r => r.name + '|' + r.account));
const CAMBIOS = {
  desde: DESDE,
  // stage names with their Salesforce order and whether they are won / lost
  st: SI,
  won: wonWeek.map(r => [...base(r), r.closeDate]),
  nuevas: Array.isArray(SF) || !SF.nuevas ? null : SF.nuevas.map(r => [...base(r), r.created, r.stage, r.closeDate || '']),
  // a deal moved to a won stage already shows under sales closed, unless its close date is outside the 7 days
  etapas: Array.isArray(SF) || !SF.etapas ? null : SF.etapas.filter(r => !(SI[r.to]?.won && wonNames.has(r.name + '|' + r.account)))
    .map(r => [...base(r), r.date, r.from, r.to]),
};
const RAW = {
  years: YEARS, mesActual: NOW.m,
  com: COM.list, pais: PAIS.list.map(k => k.split('\u0000')), cli: CLI.list, tipo: TIPO.list, etapas: STG.list, open: openRows, hoy: `${NOW.y}-${String(NOW.m).padStart(2, '0')}-${String(NOW.d).padStart(2, '0')}`,
  v: [...vAgg.values()].map(round), c: [...cAgg.values()].map(round), obj: OBJ, cambios: CAMBIOS,
  // build time (ms since epoch): the page warns when the data is more than a day old
  generado: Date.now(),
};

const head = fs.readFileSync(path.join(ROOT, 'src/head.html'), 'utf8');
const app = fs.readFileSync(path.join(ROOT, 'src/app.js'), 'utf8');
const d3 = fs.readFileSync(path.join(ROOT, 'node_modules/d3/dist/d3.min.js'), 'utf8');
const asset = f => fs.readFileSync(path.join(ROOT, 'src/assets', f)).toString('base64');
const FONTFACES = [400, 500, 600, 700, 800].map(w => `@font-face{font-family:"Exo 2";font-style:normal;font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${asset(`Exo2-${w}.woff2`)}) format("woff2")}`).join('\n');
const ph = {
  OBJ_ANIO: OBJ ? OBJ.anio : '', RITMO: OBJ ? Math.round(OBJ.ritmo * 100) + ' %' : '',
  FONTFACES, LOGO: 'data:image/png;base64,' + asset('fiery-inedit_logo.png'),
  Y0: YEARS[0], Y1: YEARS[1], Y2: YEARS[2],
  Y0S: String(YEARS[0]).slice(2), Y1S: String(YEARS[1]).slice(2), Y2S: String(YEARS[2]).slice(2),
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
console.log('Tipos de cuenta:', TIPO.list.join(', '));
console.log(`Abiertas: ${openRows.length} oportunidades (${OPEN.length - openRows.length} vencidas excluidas); etapas: ${STG.list.join(', ')}`);
console.log(`Últimos 7 días (desde ${DESDE}): ${CAMBIOS.won.length} ventas cerradas, ${CAMBIOS.nuevas ? CAMBIOS.nuevas.length : 'sin datos de'} oportunidades nuevas, ${CAMBIOS.etapas ? CAMBIOS.etapas.length : 'sin datos de'} cambios de etapa.`);
console.log(`OK: ${recs.length} oportunidades, ${RAW.v.length} filas de ventas, ${RAW.c.length} filas de clientes. Corte: ${ph.CORTE} ${NOW.y}.`);

// ---- login page: staticrypt's template with the Fiery Inèdit logo and type
const tpl = fs.readFileSync(path.join(ROOT, 'node_modules/staticrypt/lib/password_template.html'), 'utf8');
const loginCss = [400, 700].map(w => `@font-face{font-family:"Exo 2";font-style:normal;font-weight:${w};src:url(data:font/woff2;base64,${asset(`Exo2-${w}.woff2`)}) format("woff2")}`).join('\n') + `
.staticrypt-content,.staticrypt-form,.staticrypt-form input{font-family:"Exo 2","Segoe UI",sans-serif!important}
.staticrypt-form{box-shadow:none!important;border:1px solid rgba(0,37,120,.18);border-radius:16px}
.staticrypt-logo{display:block;height:44px;width:auto;margin:0 auto 28px}
.staticrypt-title{color:#002578!important;font-weight:700!important}
.staticrypt-instructions p{color:#3f3f3f}
.staticrypt-decrypt-button{border-radius:8px!important;font-weight:700!important;text-transform:none!important;letter-spacing:0!important;font-size:16px!important}
.staticrypt-form input[type=password],.staticrypt-form input[type=text]{border-radius:4px}
.staticrypt-form input:focus-visible{outline:2px solid #0076cb;outline-offset:2px}
`;
let login = tpl.replace('</style>', loginCss + '</style>')
  .replace('<p class="staticrypt-title">', `<img class="staticrypt-logo" src="data:image/png;base64,${asset('fiery-inedit_logo.png')}" alt="Fiery Inèdit">\n<p class="staticrypt-title">`);
if (!login.includes('staticrypt-logo')) throw new Error('No se pudo añadir el logo a la pantalla de acceso');
fs.writeFileSync(path.join(ROOT, 'dist/login.html'), login);
