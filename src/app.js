// RAW is injected by scripts/build.mjs:
// {years:[y0,y1,y2], com:[...], pais:[[name, region]...], cli:[...],
//  v:[[com, pais, yearIdx, month, amount, ops, amountYtd, opsYtd]...],
//  c:[[cli, com, pais, yearIdx, amount, amountYtd]...]}
const YS = RAW.years, NY = [0, 1, 2];
const COLS = ['var(--c0)', 'var(--c1)', 'var(--c2)'];
const V = RAW.v.map(r => ({comercial: RAW.com[r[0]], pais: RAW.pais[r[1]][0], region: RAW.pais[r[1]][1], code: RAW.pais[r[1]][2], y: r[2], mes: r[3], importe: r[4], operaciones: r[5], ytd: r[6], ops_ytd: r[7]}));
const C = RAW.c.map(r => ({cliente: RAW.cli[r[0]], comercial: RAW.com[r[1]], pais: RAW.pais[r[2]][0], region: RAW.pais[r[2]][1], y: r[3], importe: r[4], ytd: r[5]}));

const L = d3.formatLocale({decimal: ',', thousands: '.', grouping: [3], currency: ['', ' €']});
const n0 = L.format(',.0f'), n1 = L.format(',.1f'), n2 = L.format(',.2f');
const F = {
  eur: v => n0(v) + ' €',
  short: v => Math.abs(v) >= 1e6 ? n2(v / 1e6) + ' M€' : Math.abs(v) >= 1e3 ? n0(v / 1e3) + ' k€' : n0(v) + ' €',
  pct: v => (v > 0 ? '+' : '') + n1(v * 100) + ' %',
  share: v => n1(v * 100) + ' %',
  int: v => n0(v),
  diffint: v => (v > 0 ? '+' : '') + n0(v),
  pp: v => (v > 0 ? '+' : '') + n1(v * 100) + ' p.p.'
};
const sum = (a, f) => a.reduce((s, r) => s + f(r), 0);
const S = {comercial: '', region: '', pais: ''};
const match = (r, skip) => ['comercial', 'region', 'pais'].every(k => k === skip || !S[k] || r[k] === S[k]);
function setF(o){ Object.assign(S, o); render(); }
function toggle(k, v, extra){ setF(Object.assign({[k]: S[k] === v ? '' : v}, extra || {})); }
const q = (a, b) => b ? a / b - 1 : null;

function resumen(){
  const v = V.filter(r => match(r)), c = C.filter(r => match(r));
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
  const rows = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'].map((n, i) => ({mes: i + 1, nombre_mes: n, v0: 0, v1: 0, v2: 0}));
  V.forEach(r => { if (match(r)) rows[r.mes - 1]['v' + r.y] += r.importe; });
  return rows;
}
function group(key, extra){
  const m = {};
  V.forEach(r => { if (!match(r, key)) return;
    const o = m[r[key]] = m[r[key]] || Object.assign({[key]: r[key], v0: 0, v1: 0, v2: 0, e0: 0, e1: 0, e2: 0, ops2: 0}, extra ? extra(r) : {});
    o['v' + r.y] += r.importe; o['e' + r.y] += r.ytd; if (r.y === 2) o.ops2 += r.operaciones; });
  const rows = Object.values(m).filter(o => o.v0 || o.v1 || o.v2);
  const tot = sum(rows, o => o.v2);
  rows.forEach(o => { o.var_10 = o.v0 ? o.v1 / o.v0 - 1 : null; o.var_21 = o.e1 ? o.e2 / o.e1 - 1 : null; o.cuota = tot ? o.v2 / tot : null; o.ticket = o.ops2 ? o.v2 / o.ops2 : null; });
  return rows.sort((a, b) => b.v2 - a.v2 || b.v1 - a.v1);
}
function lider(rows, key){ const s = rows.map(o => ({c: o[key], inc: o.e2 - o.e1})).sort((a, b) => b.inc - a.inc); return s.length && s[0].inc > 0 ? s[0].c : null; }
function topClientes(){
  const m = {};
  C.forEach(r => { if (!match(r)) return; const o = m[r.cliente] = m[r.cliente] || {cliente: r.cliente, comercial: r.comercial, pais: r.pais, v0: 0, v1: 0, v2: 0, e1: 0, e2: 0}; o['v' + r.y] += r.importe; if (r.y > 0) o['e' + r.y] += r.ytd; });
  const rows = Object.values(m); rows.forEach(o => { o.total = o.v0 + o.v1 + o.v2; o.var_21 = o.e1 ? o.e2 / o.e1 - 1 : null; });
  return rows.sort((a, b) => b.total - a.total).slice(0, 15);
}
function dinamica(){
  const m = {};
  C.forEach(r => { if (!match(r) || !(r.importe > 0)) return; const o = m[r.cliente] = m[r.cliente] || [0, 0, 0]; o[r.y] += r.importe; });
  const acc = Object.values(m);
  return [1, 2].map(y => { let nN = 0, vN = 0, nR = 0, vR = 0, nL = 0, vL = 0;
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
  V.forEach(v => { if (v.y !== 2) return;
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
  if (pct == null) return ['—', ''];
  if (pct >= 1) return ['Conseguido', 'st-ok'];
  if (pct >= ritmo - 0.05) return ['En línea', 'st-ok'];
  if (pct >= ritmo - 0.15) return ['Algo por debajo', 'st-warn'];
  return ['Por debajo', 'st-bad'];
}
function progressEl(pct, ritmo){
  const w = document.createElement('div'); w.className = 'prog';
  const bar = document.createElement('div'); bar.className = 'prog-track';
  const fill = document.createElement('span'); fill.className = 'prog-fill' + (pct != null && pct < ritmo - 0.15 ? ' low' : ''); fill.style.width = Math.min(100, (pct || 0) * 100) + '%';
  const mark = document.createElement('i'); mark.className = 'prog-mark'; mark.style.left = (ritmo * 100) + '%'; mark.title = 'Ritmo esperado hoy';
  bar.append(fill, mark);
  const lab = document.createElement('span'); lab.className = 'prog-lab'; lab.textContent = pct == null ? '—' : F.share(pct);
  w.append(bar, lab); return w;
}
function renderObjetivos(){
  const o = objetivos(); const sec = document.getElementById('obj-block');
  if (!o) { sec.hidden = true; return null; }
  sec.hidden = false;
  document.getElementById('obj-aviso').hidden = !(S.region || S.pais);
  document.getElementById('obj-who').textContent = S.comercial ? (o.coms.some(c => c.com === S.comercial) ? S.comercial : S.comercial + ' (sin objetivo)') : 'Todos los comerciales con objetivo';
  // per comercial
  const box = document.getElementById('obj-com'); box.replaceChildren();
  o.coms.forEach(c => {
    const row = document.createElement('div'); row.className = 'objrow hit' + (S.comercial && S.comercial !== c.com ? ' dim' : '') + (S.comercial === c.com ? ' on' : '');
    row.tabIndex = 0; row.onclick = () => toggle('comercial', c.com); row.onkeydown = e => { if (e.key === 'Enter') toggle('comercial', c.com); };
    const head = document.createElement('div'); head.className = 'objrow-h';
    const n = document.createElement('b'); n.textContent = c.com;
    const v = document.createElement('span'); v.textContent = F.short(c.real) + ' de ' + F.short(c.t);
    const [st, cls] = estado(c.pct, o.ritmo); const s = document.createElement('span'); s.className = 'st ' + cls; s.textContent = st;
    head.append(n, v, s);
    row.append(head, progressEl(c.pct, o.ritmo)); box.append(row);
  });
  o.sinObj.filter(c => !S.comercial || c.com === S.comercial).forEach(c => { const p = document.createElement('p'); p.className = 'note'; p.textContent = c.com + ': ' + F.eur(c.real) + (o.coms.some(x => x.com === c.com) ? ' vendidos en ' + o.anio + ' fuera de sus mercados con objetivo (no cuentan arriba).' : ' vendidos en ' + o.anio + ' sin objetivo asignado.'); box.append(p); });
  // per market
  rowsInto(document.getElementById('t-obj'), o.mercados.map(m => { const [st, cls] = estado(m.pct, o.ritmo); return {cells: [[m.m], [[...new Set(m.coms)].join(', '), 'l'], [F.eur(m.t)], [F.eur(m.real)], [progressEl(m.pct, o.ritmo), 'pc'], [F.eur(Math.max(0, m.t - m.real))], [st, 'st ' + cls]]}; }));
  return o;
}

// ---------- drawing helpers ----------
function tipFor(el){
  const t = document.createElement('div'); t.className = 'tip'; t.hidden = true; el.appendChild(t);
  return {show(ev, txt){ t.textContent = txt; t.hidden = false; const b = el.getBoundingClientRect(); let x = ev.clientX - b.left + 12; const y = ev.clientY - b.top + 12; if (x + t.offsetWidth > el.clientWidth) x = Math.max(0, ev.clientX - b.left - t.offsetWidth - 12); t.style.left = x + 'px'; t.style.top = y + 'px'; }, hide(){ t.hidden = true; }};
}
function measure(svg, texts){ const g = svg.append('g'); let w = 0; texts.forEach(s => { w = Math.max(w, g.append('text').text(s).node().getComputedTextLength()); }); g.remove(); return w; }
function emptyMsg(el){ const p = document.createElement('p'); p.className = 'empty'; p.textContent = 'Sin ventas con estos filtros.'; el.appendChild(p); }
function hbars(el, rows, lab, aria, sel, onClick){
  el.replaceChildren(); if (!rows.length) return emptyMsg(el);
  const keys = ['v0', 'v1', 'v2'];
  const tip = tipFor(el);
  const W = el.clientWidth || 500, bh = 10, gh = keys.length * bh + 14, H = rows.length * gh + 6;
  const svg = d3.select(el).insert('svg', '.tip').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', aria);
  const ml = measure(svg, rows.map(r => r[lab])) + 10;
  const max = d3.max(rows, r => d3.max(keys, k => r[k])) || 1;
  const mr = measure(svg, [F.short(max)]) + 8;
  const x = d3.scaleLinear().domain([0, max]).range([0, Math.max(10, W - ml - mr)]);
  rows.forEach((r, i) => {
    const g = svg.append('g').attr('transform', `translate(0,${i * gh + 3})`).attr('class', 'hit').style('opacity', sel && r[lab] !== sel ? 0.3 : 1);
    const txt = r[lab] + '\n' + keys.map((k, j) => YS[j] + ': ' + F.eur(r[k])).join('\n') + '\nClic para filtrar';
    g.append('rect').attr('y', -3).attr('width', W).attr('height', gh).style('fill', 'transparent');
    g.append('text').attr('x', ml - 8).attr('y', keys.length * bh / 2).attr('dy', '0.35em').attr('text-anchor', 'end').text(r[lab]);
    keys.forEach((k, j) => { const v = Math.max(0, r[k]);
      g.append('rect').attr('x', ml).attr('y', j * bh).attr('height', bh - 2).attr('width', x(v)).style('fill', COLS[j]);
      if (j === 2) g.append('text').attr('x', ml + x(v) + 4).attr('y', j * bh + bh / 2 - 1).attr('dy', '0.35em').text(F.short(r[k])); });
    g.on('mousemove', ev => tip.show(ev, txt)).on('mouseleave', () => tip.hide()).on('click', () => { tip.hide(); onClick(r[lab]); });
  });
}
function drawAnual(el, rows){
  el.replaceChildren(); const tip = tipFor(el);
  const W = el.clientWidth || 400, H = 260, mt = 24, mb = 28;
  const svg = d3.select(el).insert('svg', '.tip').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Ventas ganadas por año');
  const x = d3.scaleBand().domain(rows.map(r => String(YS[r.anio]))).range([0, W]).padding(0.35);
  const y = d3.scaleLinear().domain([0, d3.max(rows, r => r.importe) || 1]).nice().range([H - mb, mt]);
  rows.forEach((r, i) => { const a = String(YS[r.anio]), v = Math.max(0, r.importe);
    svg.append('rect').attr('x', x(a)).attr('width', x.bandwidth()).attr('y', y(v)).attr('height', y(0) - y(v)).style('fill', COLS[i])
      .on('mousemove', ev => tip.show(ev, a + '\n' + F.eur(r.importe) + '\n' + F.int(r.operaciones) + ' operaciones')).on('mouseleave', () => tip.hide());
    svg.append('text').attr('x', x(a) + x.bandwidth() / 2).attr('y', y(v) - 6).attr('text-anchor', 'middle').text(F.short(r.importe));
    svg.append('text').attr('x', x(a) + x.bandwidth() / 2).attr('y', H - 8).attr('text-anchor', 'middle').text(a); });
  svg.append('line').attr('x1', 0).attr('x2', W).attr('y1', y(0)).attr('y2', y(0)).style('stroke', 'var(--axis)');
}
function drawMensual(el, rows){
  const keys = ['v0', 'v1', 'v2'];
  el.replaceChildren(); const tip = tipFor(el);
  const W = el.clientWidth || 400, H = 260;
  const svg = d3.select(el).insert('svg', '.tip').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Ventas ganadas por mes');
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
    svg.append('path').datum(pts).attr('d', d3.line().x(r => x(r.nombre_mes)).y(r => y(r[k]))).style('fill', 'none').style('stroke', COLS[j]).style('stroke-width', 2);
    pts.forEach(r => svg.append('circle').attr('cx', x(r.nombre_mes)).attr('cy', y(r[k])).attr('r', 3).style('fill', COLS[j])); });
  const bw = (W - ml) / rows.length;
  rows.forEach(r => svg.append('rect').attr('x', x(r.nombre_mes) - bw / 2).attr('width', bw).attr('y', 0).attr('height', H).style('fill', 'transparent')
    .on('mousemove', ev => tip.show(ev, r.nombre_mes + '\n' + keys.map((k, j) => YS[j] + ': ' + F.eur(r[k])).join('\n'))).on('mouseleave', () => tip.hide()));
}
const P = v => (v == null || !isFinite(v)) ? ['—'] : [F.pct(v), v > 0 ? 'good' : v < 0 ? 'bad' : ''];
const SH = v => v == null ? '—' : F.share(v);
function rowsInto(tb, rows){
  if (!rows.length) { tb.replaceChildren(); const tr = tb.insertRow(); const td = tr.insertCell(); td.colSpan = 9; td.className = 'empty'; td.textContent = 'Sin ventas con estos filtros.'; return; }
  tb.replaceChildren(...rows.map(r => { const tr = document.createElement('tr');
    if (r.onClick) { tr.className = 'click'; tr.tabIndex = 0; tr.onclick = r.onClick; tr.onkeydown = e => { if (e.key === 'Enter') r.onClick(); }; }
    if (r.sel) tr.classList.add('sel');
    r.cells.forEach(c => { const td = document.createElement('td'); if (c[0] instanceof Node) td.append(c[0]); else td.textContent = c[0]; if (c[1]) td.className = c[1]; tr.appendChild(td); });
    return tr; }));
}
function fillSelect(sel, list, cur, all, onPick){
  sel.replaceChildren(new Option(all, ''), ...list.map(v => new Option(v, v)));
  sel.value = list.includes(cur) ? cur : ''; sel.onchange = () => onPick(sel.value);
}
const uniq = a => [...new Set(a)].sort((x, y) => x.localeCompare(y, 'es'));

function render(){
  const res = resumen(), pc = group('comercial'), pr = group('region'), pp = group('pais', r => ({region: r.region}));
  const obj = renderObjetivos();
  const calcs = {resumen: res, lider_com: lider(pc, 'comercial'), lider_pais: lider(pp, 'pais'), obj};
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
  fillSelect(document.getElementById('sel-com'), uniq(V.map(r => r.comercial)), S.comercial, 'Todos los comerciales', v => setF({comercial: v}));
  fillSelect(document.getElementById('sel-reg'), uniq(V.map(r => r.region)), S.region, 'Todas las regiones', v => setF({region: v, pais: ''}));
  fillSelect(document.getElementById('sel-pais'), uniq(V.filter(r => !S.region || r.region === S.region).map(r => r.pais)), S.pais, 'Todos los países', v => setF({pais: v}));
  const act = document.getElementById('activos'); const parts = [S.comercial, S.region, S.pais].filter(Boolean);
  act.replaceChildren(); if (parts.length) { const b = document.createElement('b'); b.textContent = parts.join(' · '); act.append('Mostrando solo: ', b); } else act.append('Mostrando todos los comerciales, regiones y países.');
  drawAnual(document.getElementById('ch-anual'), res);
  drawMensual(document.getElementById('ch-mensual'), mensual());
  hbars(document.getElementById('ch-com'), pc, 'comercial', 'Ventas por comercial', S.comercial, v => toggle('comercial', v));
  hbars(document.getElementById('ch-reg'), pr, 'region', 'Ventas por región', S.region, v => toggle('region', v, {pais: ''}));
  rowsInto(document.getElementById('t-com'), pc.map(r => ({sel: S.comercial === r.comercial, onClick: () => toggle('comercial', r.comercial), cells: [[r.comercial], [F.eur(r.v0)], [F.eur(r.v1)], [F.eur(r.v2)], P(r.var_10), P(r.var_21), [SH(r.cuota)], [F.int(r.ops2)], [r.ticket == null ? '—' : F.eur(r.ticket)]]})));
  rowsInto(document.getElementById('t-reg'), pr.map(r => ({sel: S.region === r.region, onClick: () => toggle('region', r.region, {pais: ''}), cells: [[r.region], [F.short(r.v0)], [F.short(r.v1)], [F.short(r.v2)], P(r.var_21), [SH(r.cuota)]]})));
  rowsInto(document.getElementById('t-pais'), pp.map(r => ({sel: S.pais === r.pais, onClick: () => toggle('pais', r.pais), cells: [[r.pais], [r.region, 'l'], [F.eur(r.v0)], [F.eur(r.v1)], [F.eur(r.v2)], P(r.var_21), [SH(r.cuota)]]})));
  rowsInto(document.getElementById('t-din'), dinamica().map(r => ({cells: [[String(r.anio)], [F.int(r.nuevos)], [F.eur(r.importe_nuevos)], [SH(r.peso_nuevos)], [F.int(r.recurrentes)], [F.eur(r.importe_recurrentes)], [F.int(r.perdidos)], [F.eur(r.importe_perdidos)]]})));
  rowsInto(document.getElementById('t-top'), topClientes().map(r => ({cells: [[r.cliente], [r.comercial, 'l'], [r.pais, 'l'], [F.eur(r.v0)], [F.eur(r.v1)], [F.eur(r.v2)], P(r.var_21)]})));
}
document.getElementById('btn-limpiar').addEventListener('click', () => setF({comercial: '', region: '', pais: ''}));
let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(render, 150); });
render();
