// Builds the leads report from Salesforce into site/<folder>/index.html.
// Unlike the sales report it has no login: anyone with the link can open it. The folder name comes from
// scripts/enlace-leads.mjs and is unguessable; the sales report (behind its login) links to it.
// To keep personal data out of a page that is shared by link, the contact's name, email and phone are
// never downloaded: the report shows the company, and each lead links to Salesforce for the rest.
//
// Environment: SF_DOMAIN, SF_CLIENT_ID, SF_CLIENT_SECRET (same as the sales report), LEADS_ENLACE (optional).
// Local test without Salesforce:  node scripts/build-leads.mjs --sample sample-leads.json --out /tmp/leads.html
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
const ANIO = 2026;   // first year of the report: it covers the leads created from 1 January of this year onwards
const VARIOS = NOW.y > ANIO, PERIODO = VARIOS ? `${ANIO}–${NOW.y}` : String(ANIO);
const ymd = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
const HOY = ymd(NOW.y, NOW.m, NOW.d);
const DESDE = ymd(NOW.y, NOW.m, NOW.d - 6);   // "this week": the last 7 days including today
const madridDate = iso => iso ? new Intl.DateTimeFormat('en-CA', {timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date(iso)) : '';

// 1 January in Madrid time (UTC+1)
const INICIO = `${ANIO - 1}-12-31T23:00:00Z`;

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
// Runs the first query variant that Salesforce accepts (orgs differ: country picklists, multi-currency, etc.).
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
    if (ok) { if (soql !== variants[0] && label !== 'leads' && label !== 'oportunidades') console.log(`Aviso (${label}): se ha usado una consulta reducida.`); return out; }
  }
  throw new Error(`Consulta a Salesforce fallida (${label}): ` + lastErr);
}
const chunks = (a, n) => { const out = []; for (let i = 0; i < a.length; i += n) out.push(a.slice(i, n + i)); return out; };

async function sfData(){
  const sf = await sfLogin();
  const base = 'Id, Company, Owner.Name, Status, LeadSource, CreatedDate, IsConverted, ConvertedDate, ConvertedOpportunityId';
  const where = `WHERE CreatedDate >= ${INICIO}`;
  // optional fields go from most to least; Exhibition__c is Inèdit's custom "trade show" text field
  const full = ['Owner.Type', 'CountryCode', 'Country', 'LastActivityDate', 'IsUnreadByOwner', 'Rating', 'Exhibition__c'];
  const drop = (...f) => full.filter(x => !f.includes(x)).join(', ');
  const leads = await sfQuery(sf, [
    `SELECT ${base}, ${drop()} FROM Lead ${where}`,
    `SELECT ${base}, ${drop('CountryCode')} FROM Lead ${where}`,
    `SELECT ${base}, ${drop('Exhibition__c')} FROM Lead ${where}`,
    `SELECT ${base}, ${drop('CountryCode', 'Exhibition__c')} FROM Lead ${where}`,
    `SELECT ${base}, Country, LastActivityDate, Rating FROM Lead ${where}`,
    `SELECT ${base}, Country FROM Lead ${where}`,
  ], 'leads');
  let statuses = [];
  try {
    statuses = await sfQuery(sf, ['SELECT ApiName, MasterLabel, SortOrder, IsConverted, IsDefault FROM LeadStatus ORDER BY SortOrder',
      'SELECT ApiName, MasterLabel, SortOrder, IsConverted FROM LeadStatus ORDER BY SortOrder',
      'SELECT MasterLabel, SortOrder, IsConverted FROM LeadStatus ORDER BY SortOrder'], 'estados');
  } catch (e) { console.log('Aviso: no se pudo leer el orden de los estados (LeadStatus).'); }
  // first Salesforce campaign each lead was added to
  let campaigns = null;
  try {
    campaigns = await sfQuery(sf, [`SELECT LeadId, Campaign.Name, CreatedDate FROM CampaignMember WHERE LeadId != null AND Lead.CreatedDate >= ${INICIO} ORDER BY CreatedDate`], 'campañas');
  } catch (e) { console.log('Aviso: no se pudieron leer las campañas (CampaignMember).'); }
  // the opportunity each converted lead became, with its current stage and amount
  let opps = null;
  try {
    const ids = [...new Set(leads.map(r => r.ConvertedOpportunityId).filter(Boolean))];
    opps = [];
    for (const part of chunks(ids, 150)) {
      const list = part.map(id => `'${id}'`).join(',');
      opps.push(...await sfQuery(sf, [
        `SELECT Id, StageName, IsWon, IsClosed, CloseDate, convertCurrency(Amount) FROM Opportunity WHERE Id IN (${list})`,
        `SELECT Id, StageName, IsWon, IsClosed, CloseDate, Amount FROM Opportunity WHERE Id IN (${list})`], 'oportunidades'));
    }
  } catch (e) { console.log('Aviso: no se pudieron leer las oportunidades de los leads convertidos.'); }
  return {sf: sf.base, leads, statuses, campaigns, opps};
}

// ---- countries (same mapping as the sales report)
const CT = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/countries.json'), 'utf8'));
function country(code, raw){
  for (const s0 of [code, raw]) {
    const s = String(s0 || '').trim(); if (!s || s === '-') continue;
    const up = s.toUpperCase();
    const c = CT.codes[up] ? up : CT.alias[up];
    if (c && CT.codes[c]) return [...CT.codes[c], c];
  }
  const s = String(raw || code || '').trim();
  return !s || s === '-' ? ['Sin país en el lead', 'Sin país', ''] : [s, 'Otros', ''];
}

// ---- build
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const SF = arg('--sample') ? JSON.parse(fs.readFileSync(arg('--sample'), 'utf8')) : await sfData();
if (!SF.leads.length) throw new Error(`Salesforce no ha devuelto leads desde ${ANIO}; no publico un informe vacío.`);

const idx = () => { const m = new Map(), list = []; return {list, get(k){ if (!m.has(k)) { m.set(k, list.length); list.push(k); } return m.get(k); }}; };
const COM = idx(), PAIS = idx(), SRC = idx(), ST = idx(), RAT = idx(), CAMP = idx(), FERIA = idx(), COLA = [];
// trade show (free text): same name whatever the spacing or capitals; shown as first written
const feriaKey = {};
const feria = v => { const t = String(v || '').replace(/\s+/g, ' ').trim(); if (!t || t === '-') return -1;
  const k = t.toUpperCase(); if (!(k in feriaKey)) feriaKey[k] = FERIA.get(t); return feriaKey[k]; };

// statuses in Salesforce order; Lead.Status holds the API name, shown with its label
const label = {};
SF.statuses.forEach(s => { label[s.ApiName || s.MasterLabel] = s.MasterLabel; ST.get(s.MasterLabel); });
const convStatus = new Set(SF.statuses.filter(s => s.IsConverted).map(s => s.MasterLabel));
// the default status is where every new lead starts (at Inèdit it is "Unqualified" = not yet qualified), so it always counts as open
const defStatus = new Set(SF.statuses.filter(s => s.IsDefault).map(s => s.MasterLabel));
const isClosed = st => !defStatus.has(st) && CLOSED.test(st);
// leads that are neither converted nor still being worked: Salesforce has no flag for this, so it goes by the status name
const CLOSED = /unqualif|disqualif|not convert|no convert|closed|cerrad|descart|perdid|\blost\b|junk|spam|rechaz|reject|no interes|not interest|dead|archiv|duplica|invalid|no v[aá]lid/i;

const camp1 = {};
(SF.campaigns || []).forEach(c => { if (!camp1[c.LeadId] && c.Campaign?.Name) camp1[c.LeadId] = c.Campaign.Name; });
const OPP = [], oppIdx = {};
(SF.opps || []).forEach(o => { oppIdx[o.Id] = OPP.length;
  OPP.push([o.StageName || '—', o.IsWon ? 'w' : o.IsClosed ? 'l' : 'o', Math.round(Number(o.Amount ?? o.expr0) || 0), o.CloseDate || '']); });

const rows = SF.leads.map(r => {
  const st = label[r.Status] || r.Status || 'Sin estado';
  const clase = r.IsConverted ? 'c' : convStatus.has(st) ? 'c' : isClosed(st) ? 'd' : 'a';
  const owner = r.Owner?.Name || 'Sin propietario', oi = COM.get(owner);
  COLA[oi] = COLA[oi] || r.Owner?.Type === 'Queue';
  const [pn, reg, cc] = country(r.CountryCode, r.Country);
  const company = String(r.Company || '').trim();
  return [r.Id, /^\[?not provided\]?$/i.test(company) ? '' : company, oi, PAIS.get(pn + '\u0000' + reg + '\u0000' + cc), SRC.get(r.LeadSource || 'Sin origen'),
    ST.get(st), clase, madridDate(r.CreatedDate), r.ConvertedDate || '', r.LastActivityDate || '',
    r.IsUnreadByOwner == null ? null : (r.IsUnreadByOwner ? 1 : 0), r.Rating ? RAT.get(r.Rating) : -1,
    camp1[r.Id] ? CAMP.get(camp1[r.Id]) : -1, r.ConvertedOpportunityId && oppIdx[r.ConvertedOpportunityId] != null ? oppIdx[r.ConvertedOpportunityId] : -1, feria(r.Exhibition__c)];
});
// class of each status, for the status table: the most common class among its leads
const stc = ST.list.map((s, i) => { const n = {a: 0, c: 0, d: 0}; rows.forEach(r => { if (r[5] === i) n[r[6]]++; });
  return convStatus.has(s) ? 'c' : n.c > n.a && n.c > n.d ? 'c' : isClosed(s) ? 'd' : 'a'; });

const has = f => SF.leads.some(r => r[f] !== undefined);
const RAW = {
  anio: ANIO, periodo: PERIODO, hoy: HOY, desde: DESDE, sf: SF.sf || '',
  com: COM.list, cola: COM.list.map((c, i) => !!COLA[i]), pais: PAIS.list.map(k => k.split('\u0000')), src: SRC.list, feria: FERIA.list, st: ST.list, stc, rat: RAT.list, camp: CAMP.list, opp: SF.opps ? OPP : null,
  // which optional fields Salesforce returned, so the page can hide what it doesn't have
  campos: {act: has('LastActivityDate'), leido: has('IsUnreadByOwner'), cola: SF.leads.some(r => r.Owner && r.Owner.Type !== undefined), rating: has('Rating'), camp: !!SF.campaigns, feria: has('Exhibition__c')},
  L: rows,
};

const salesHead = fs.readFileSync(path.join(ROOT, 'src/head.html'), 'utf8');
const CSS = salesHead.slice(salesHead.indexOf('<style>') + 7, salesHead.indexOf('</style>')).replace('{{FONTFACES}}', '');   // same design as the sales report
const head = fs.readFileSync(path.join(ROOT, 'src/leads/head.html'), 'utf8');
const app = fs.readFileSync(path.join(ROOT, 'src/leads/app.js'), 'utf8');
// the Excel writer (const XL = …) is shared with the sales report
const salesApp = fs.readFileSync(path.join(ROOT, 'src/app.js'), 'utf8');
const xl0 = salesApp.indexOf('const XL = (() => {'), xl1 = salesApp.indexOf('\n})();\n', xl0);
if (xl0 < 0 || xl1 < 0) throw new Error('No encuentro el generador de Excel (const XL) en src/app.js.');
const XLSX = salesApp.slice(xl0, xl1 + 7);
const d3 = fs.readFileSync(path.join(ROOT, 'node_modules/d3/dist/d3.min.js'), 'utf8');
const asset = f => fs.readFileSync(path.join(ROOT, 'src/assets', f)).toString('base64');
const FONTFACES = [400, 500, 600, 700, 800].map(w => `@font-face{font-family:"Exo 2";font-style:normal;font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${asset(`Exo2-${w}.woff2`)}) format("woff2")}`).join('\n');
const ph = {
  CSS, FONTFACES, LOGO: 'data:image/png;base64,' + asset('fiery-inedit_logo.png'),
  Y0: ANIO, ANIO: PERIODO,   // the cut-off date carries its year once the report covers more than one
  CORTE: `${NOW.d} de ${MESES[NOW.m - 1]}${VARIOS ? ' de ' + NOW.y : ''}`, CORTE_C: `${NOW.d} ${MES_C[NOW.m - 1]}${VARIOS ? ' ' + NOW.y : ''}`, CORTE_Y: `${NOW.d} de ${MESES[NOW.m - 1]} de ${NOW.y}`,
  CORTE_EN: `${NOW.d} ${MONTHS[NOW.m - 1]}${VARIOS ? ' ' + NOW.y : ''}`, CORTE_C_EN: `${NOW.d} ${MONTHS[NOW.m - 1].slice(0, 3)}${VARIOS ? ' ' + NOW.y : ''}`, CORTE_Y_EN: `${NOW.d} ${MONTHS[NOW.m - 1]} ${NOW.y}`,
  ACTUALIZADO_EN: `${String(NOW.d).padStart(2, '0')}/${String(NOW.m).padStart(2, '0')}/${NOW.y} at ${NOW.hh}:${NOW.mm}`,
  ACTUALIZADO: `${String(NOW.d).padStart(2, '0')}/${String(NOW.m).padStart(2, '0')}/${NOW.y} a las ${NOW.hh}:${NOW.mm}`,
};
const fill = s => s.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in ph ? String(ph[k]) : m));
const html = fill(head)
  + '<script>' + d3 + '</script>\n<script>\nconst RAW = ' + JSON.stringify(RAW).replace(/<\//g, '<\\/') + ';\n' + XLSX + fill(app) + '</script>\n</body>\n</html>\n';

const ruta = rutaLeads();
const out = arg('--out') || (ruta ? path.join(ROOT, 'site', ruta, 'index.html') : null);
if (!out) throw new Error('No se puede calcular el enlace del informe de leads: falta el secret SF_CLIENT_SECRET (o LEADS_ENLACE).');
fs.mkdirSync(path.dirname(out), {recursive: true});
fs.writeFileSync(out, html);
console.log('Estados de lead:', ST.list.map((s, i) => `${s} (${({a: 'abierto', c: 'convertido', d: 'descartado'})[stc[i]]})`).join(', '));
console.log(`Campos opcionales: ${Object.entries(RAW.campos).filter(([, v]) => v).map(([k]) => k).join(', ') || 'ninguno'}; oportunidades de leads convertidos: ${SF.opps ? 'sí' : 'no'}.`);
console.log('OK: informe de leads generado.');
