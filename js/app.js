(function () {
'use strict';
const CFG = window.CI_CONFIG;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem('ciKrupka:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('ciKrupka:' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  raw(k, v) { try { if (v === undefined) return localStorage.getItem('ciKrupka:' + k); if (v === null) localStorage.removeItem('ciKrupka:' + k); else localStorage.setItem('ciKrupka:' + k, v); return true; } catch (e) { return false; } }
};
let lang = store.get('lang', 'cs');
const L = (cs, en) => lang === 'en' ? en : cs;
const fmt = x => { if (x == null || isNaN(x)) return '–'; const v = (Math.round(x * 10) / 10).toFixed(1); return lang === 'en' ? v : v.replace('.', ','); };
const rng = a => a[0] == null ? '–' : (a[0] === a[1] ? fmt(a[0]) : fmt(a[0]) + '–' + fmt(a[1]));
const dateFmt = d => { if (!d) return '–'; const [y, m, dd] = d.split('-'); return lang === 'en' ? `${+dd} ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m - 1]} ${y}` : `${+dd}. ${+m}. ${y}`; };

let DATA = null, C = [], M = {}, byCode = {}, AN = null;
let RANGE = store.get('range', { p: 'all' });
function rangeObj() {
  const y = new Date().getFullYear(), iso = d => d.toISOString().slice(0, 10);
  if (RANGE.p === 'all') return null;
  if (/^\d{4}$/.test(RANGE.p)) return { from: RANGE.p + '-01-01', to: RANGE.p + '-12-31' };
  if (RANGE.p === '12m') { const t = new Date(); const f = new Date(t); f.setFullYear(t.getFullYear() - 1); f.setDate(f.getDate() + 1); return { from: iso(f), to: iso(t) }; }
  if (RANGE.p === '6m') { const t = new Date(); const f = new Date(t); f.setMonth(t.getMonth() - 6); return { from: iso(f), to: iso(t) }; }
  if (RANGE.p === 'custom') return (RANGE.from || RANGE.to) ? { from: RANGE.from || '', to: RANGE.to || '' } : null;
  return null;
}
function rangeLabel() {
  const r = rangeObj(); if (!r) return L('Celé období', 'All time');
  if (/^\d{4}$/.test(RANGE.p)) return L('Rok ', 'Year ') + RANGE.p;
  return `${r.from ? dateFmt(r.from) : '…'} – ${r.to ? dateFmt(r.to) : '…'}`;
}
const DIMN = () => lang === 'en' ? { 1: 'Vision & Goals', 2: 'Workplace Standards', 3: 'People', 4: 'Leadership', 5: 'Improvement Systems' } : { 1: 'Vize a cíle', 2: 'Standardy pracoviště', 3: 'Lidé', 4: 'Vedení', 5: 'Systémy zlepšování' };
const dc = d => `var(--d${d})`;
const cn = c => lang === 'en' ? c.nameEn : c.name;
const cl = (c, k) => lang === 'en' ? c.en[k] : c[k];
const qt = (c, i) => lang === 'en' ? c.en.q[i] : c.q[i].t;
const EV = { 'střední': 'medium', 'nízká': 'low', 'velmi nízká': 'very low', 'žádná': 'none' };
const ev = e => e == null ? '–' : (lang === 'en' ? EV[e] || e : e);
const lowEv = e => e === 'velmi nízká' || e === 'žádná' || e === 'nízká';
const AREA_SHORT = () => CFG.areas.map(a => lang === 'en' ? a.en : a.cs);
const MGMT = CFG.areas.findIndex(a => a.management);
const MATK = Object.keys(CFG.maturity).filter(k => CFG.maturity[k] > 0);
const ml = k => lang === 'en' ? (CFG.maturityEn[k] || k) : k;
const MATCOL = { 'Fáze učení': 'var(--orange)', 'Děláme to dobře': 'var(--cyan2)', 'Jsme pokročilí': 'var(--cyan)', 'Jsme v tom nejlepší v Knauf': 'var(--blue)' };
const hasHyp = c => c.M[0] != null;

let AS = store.get('assessor', {}), SQ = store.get('sqcdpe', null), CHK = store.get('checks', {});
const asM = c => AS[c] && AS[c].m != null && AS[c].m !== '' ? +AS[c].m : null;
const asD = c => AS[c] && AS[c].d != null && AS[c].d !== '' ? +AS[c].d : null;

/* ---------- theme, tooltip, language ---------- */
const root = document.documentElement;
let theme = store.get('theme', null); if (theme) root.dataset.theme = theme;
$('#theme').onclick = () => { const dark = theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; theme = dark ? 'light' : 'dark'; root.dataset.theme = theme; store.set('theme', theme); route(); };
const tip = $('#tip');
document.addEventListener('mousemove', e => { const t = e.target.closest('[data-tip]'); if (t) { tip.innerHTML = t.dataset.tip; tip.style.opacity = 1; tip.style.left = Math.min(e.clientX + 14, innerWidth - 280) + 'px'; tip.style.top = (e.clientY + 14) + 'px'; } else tip.style.opacity = 0; });
$('#langseg').onclick = e => { const b = e.target.closest('[data-lang]'); if (!b) return; lang = b.dataset.lang; store.set('lang', lang); chrome(); route(); };

function setData(d) {
  DATA = d; C = d.concepts; M = d.meta; AN = d.analysis; byCode = Object.fromEntries(C.map(c => [c.code, c]));
}

function chrome() {
  root.lang = lang;
  document.querySelectorAll('#langseg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  $('#dimlegend').innerHTML = Object.entries(DIMN()).map(([k, v]) => `<div><i class="sw" style="background:${dc(k)}"></i>${k} ${v}</div>`).join('');
  const VIEWS = DATA ? [['prehled', L('Přehled', 'Overview')], ['koncepty', L('Koncepty', 'Concepts'), C.length], ['oblasti', L('Oblasti závodu', 'Plant areas')], ['kvalita', L('Kvalita dat', 'Data quality')], ['zaznamy', L('Záznamy', 'Records'), M.valid], ['assessment', L('Hodnocení assessora', 'Assessor scoring')]] : [['nahrat', L('Nahrát data', 'Load data')]];
  $('#nav').innerHTML = VIEWS.map(([id, l, s]) => `<button type="button" data-v="${id}">${l}${s != null ? `<small>${s}</small>` : ''}</button>`).join('');
  $('#nav').setAttribute('aria-label', L('Hlavní navigace', 'Main navigation'));
  $('#theme').textContent = L('Přepnout motiv', 'Toggle theme');
  const yrs = DATA ? [...new Set([M.firstAll, M.lastAll].filter(Boolean).map(d => +d.slice(0, 4)))] : [];
  const yearOpts = []; if (yrs.length) for (let y = Math.max(...yrs); y >= Math.min(...yrs); y--) yearOpts.push(String(y));
  $('#datainfo').innerHTML = DATA ? `<div class="srcline">${DATA.source === 'preload' ? L(`Vestavěná data k ${dateFmt(window.CI_PRELOAD_DATE)}`, `Built-in data as of ${dateFmt(window.CI_PRELOAD_DATE)}`) : L('Nahraná data', 'Uploaded data')}</div>
    <label class="perlbl" for="period">${L('Období', 'Period')}</label>
    <select id="period" class="period">
      <option value="all" ${RANGE.p === 'all' ? 'selected' : ''}>${L('Celé období', 'All time')}</option>
      ${yearOpts.map(y => `<option value="${y}" ${RANGE.p === y ? 'selected' : ''}>${L('Rok', 'Year')} ${y}</option>`).join('')}
      <option value="12m" ${RANGE.p === '12m' ? 'selected' : ''}>${L('Posledních 12 měsíců', 'Last 12 months')}</option>
      <option value="6m" ${RANGE.p === '6m' ? 'selected' : ''}>${L('Posledních 6 měsíců', 'Last 6 months')}</option>
      <option value="custom" ${RANGE.p === 'custom' ? 'selected' : ''}>${L('Vlastní rozsah…', 'Custom range…')}</option>
    </select>
    ${RANGE.p === 'custom' ? `<div class="custrange"><label>${L('od', 'from')} <input type="date" id="rfrom" value="${RANGE.from || ''}" min="${M.firstAll}" max="${M.lastAll}"></label><label>${L('do', 'to')} <input type="date" id="rto" value="${RANGE.to || ''}" min="${M.firstAll}" max="${M.lastAll}"></label></div>` : ''}
    <div><b>${M.valid}</b> ${L('validních', 'valid')}${rangeObj() ? ` <span class="muted">${L('z', 'of')} ${M.validAll}</span>` : ''}</div><div class="muted">${M.valid ? dateFmt(M.first) + ' – ' + dateFmt(M.last) : '–'}</div>
    <div class="sidebtns"><button class="btn small" id="btnPptx" type="button" ${M.valid ? '' : 'disabled'}>${L('Export PPTX', 'Export PPTX')}</button><button class="btn ghost small" id="btnLoad" type="button">${L('Nahrát jiná data', 'Load other data')}</button>${DATA.source !== 'preload' && window.CI_PRELOAD ? `<button class="linkbtn" id="btnPre" type="button">${L('Vrátit vestavěná data', 'Back to built-in data')}</button>` : ''}${DATA.source !== 'preload' ? `<button class="linkbtn" id="btnForget" type="button">${L('Odstranit data z prohlížeče', 'Remove data from browser')}</button>` : ''}</div>` : '';
  if (DATA) {
    const setR = r => { RANGE = r; store.set('range', RANGE); rebuild(); chrome(); route(); };
    $('#period').onchange = e => setR(e.target.value === 'custom' ? { p: 'custom', from: RANGE.from || M.firstAll, to: RANGE.to || M.lastAll } : { p: e.target.value });
    if ($('#rfrom')) { const upd = () => setR({ p: 'custom', from: $('#rfrom').value, to: $('#rto').value }); $('#rfrom').onchange = upd; $('#rto').onchange = upd; }
    if ($('#btnPre')) $('#btnPre').onclick = () => { store.raw('data', null); loadPreload(); chrome(); route(); };
    $('#btnPptx').onclick = openExport;
    $('#btnLoad').onclick = () => { location.hash = 'nahrat'; };
    if ($('#btnForget')) $('#btnForget').onclick = () => { if (confirm(L('Odstranit načtená data z tohoto prohlížeče? Zadaná skóre assessora zůstanou.', 'Remove the loaded data from this browser? Assessor scores are kept.'))) { store.raw('data', null); DATA = null; if (window.CI_PRELOAD) loadPreload(); chrome(); location.hash = DATA ? 'prehled' : 'nahrat'; route(); } };
  }
  $('#srcnote').textContent = L('Data se zpracují jen v tomto prohlížeči a nikam se neodesílají. Hypotézy jsou pracovní odhad CI, ne výsledek assessmentu.', 'Data is processed in this browser only and never sent anywhere. Hypotheses are a working CI estimate, not an assessment result.');
}
$('#nav').onclick = e => { const b = e.target.closest('button'); if (b) location.hash = b.dataset.v; };

function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'prehled';
  let v = h, arg = null;
  if (!DATA || h === 'nahrat') v = 'nahrat';
  else if (/^[1-9][a-z]$/.test(h)) { v = 'koncepty'; arg = h; }
  document.querySelectorAll('#nav button').forEach(b => b.setAttribute('aria-current', b.dataset.v === v ? 'page' : 'false'));
  const m = $('#main'); m.innerHTML = '';
  const rb = $('#rangebar');
  if (DATA && rangeObj() && v !== 'nahrat') { rb.hidden = false; rb.innerHTML = `<span><b>${L('Období', 'Period')}:</b> ${rangeLabel()}</span><span class="muted">${M.valid} ${L('z', 'of')} ${M.validAll} ${L('validních záznamů', 'valid records')}${AN ? ' · ' + L('hypotézy a zjištění platí pro celé období', 'hypotheses and findings refer to the full period') : ''}</span><button class="linkbtn" id="rbAll" type="button">${L('Zobrazit celé období', 'Show all time')}</button>`; $('#rbAll').onclick = () => { RANGE = { p: 'all' }; store.set('range', RANGE); rebuild(); chrome(); route(); }; }
  else { rb.hidden = true; rb.innerHTML = ''; }
  if (DATA && !M.valid && v !== 'nahrat') { m.innerHTML = `<h1>${L('V tomto období nejsou žádné záznamy', 'No records in this period')}</h1><p class="lede">${L('Zvolte jiné období v levém panelu.', 'Choose another period in the left panel.')} ${L('Data jsou k dispozici', 'Data is available')} ${dateFmt(M.firstAll)} – ${dateFmt(M.lastAll)}.</p>`; return; }
  ({ nahrat: viewUpload, prehled: viewOverview, koncepty: mm => arg ? viewDetail(arg) : viewConcepts(mm), oblasti: viewAreas, kvalita: viewQuality, zaznamy: viewRecords, assessment: viewAssess }[v] || viewOverview)(m);
  window.scrollTo(0, 0);
}
addEventListener('hashchange', route);

/* ---------- upload ---------- */
function viewUpload(m) {
  m.innerHTML = `<div class="upload fadein">
    <h1>${L('Nahrajte exporty Pulse Checkingu z POKA', 'Load the Pulse Checking exports from POKA')}</h1>
    <p class="lede">${L('Vyberte najednou všechny soubory .xlsx (jeden export na šablonu nebo jeden společný). Aplikace je zpracuje přímo v prohlížeči – data neopustí váš počítač.', 'Select all .xlsx files at once (one export per template, or one combined export). The app processes them in your browser – the data never leaves your computer.')}</p>
    <label class="drop" id="drop" tabindex="0">
      <input type="file" id="files" multiple accept=".xlsx,.xls,.xlsm">
      <div class="dropicon" aria-hidden="true">
        <svg viewBox="0 0 48 48" width="48" height="48"><path d="M24 31V11m0 0-8 8m8-8 8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 29v6a4 4 0 0 0 4 4h22a4 4 0 0 0 4-4v-6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>
      </div>
      <b>${L('Přetáhněte soubory sem', 'Drop files here')}</b>
      <span>${L('nebo klikněte a vyberte', 'or click to choose')}</span>
    </label>
    <div id="upstatus" aria-live="polite"></div>
    <div class="two upinfo">
      <div class="flat"><h3>${L('Jak získat data', 'How to get the data')}</h3><ol class="steps">
        <li>${L('V POKA otevřete <b>Formuláře → Vyplněné formuláře</b> a vyfiltrujte šablony „Pulse Checking“.', 'In POKA open <b>Forms → Form completions</b> and filter the “Pulse Checking” templates.')}</li>
        <li>${L('Exportujte do Excelu (form completions list). Stačí jeden soubor na šablonu, nebo jeden pro všechny.', 'Export to Excel (form completions list) – one file per template, or one for all.')}</li>
        <li>${L('Šablona musí začínat kódem konceptu, např. „1a - Pulse Checking - Vize a mise“.', 'Template names must start with the concept code, e.g. “1a - Pulse Checking - …”.')}</li>
        <li>${L('Vyberte všechny soubory najednou. Duplicitní záznamy se sloučí podle Completion ID.', 'Select all files at once. Duplicates are merged by Completion ID.')}</li></ol></div>
      <div class="flat"><h3>${L('Co se s daty děje', 'What happens to the data')}</h3><ul class="list" style="--lc:var(--cyan)">
        <li>${L('Zpracují se jen v tomto prohlížeči. Nic se neodesílá na server ani na GitHub.', 'Processed in this browser only. Nothing is sent to a server or to GitHub.')}</li>
        <li>${L('Načtené řádky se uloží v prohlížeči, abyste je příště nemuseli nahrávat. Odstranit je můžete jedním tlačítkem.', 'Loaded rows are kept in the browser so you don’t have to reload them. One click removes them.')}</li>
        <li>${window.CI_ANALYSIS ? L(`Pracovní hypotézy a zjištění pocházejí z analýzy CI k ${dateFmt(window.CI_ANALYSIS.date)}. Při novějších datech se čísla přepočítají, texty zůstanou.`, `Working hypotheses and findings come from the CI analysis of ${dateFmt(window.CI_ANALYSIS.date)}. With newer data the numbers update, the texts stay.`) : L('Bez analytické vrstvy aplikace ukazuje jen vypočtená data – bez hypotéz a zjištění.', 'Without the analysis layer the app shows computed data only – no hypotheses or findings.')}</li></ul></div>
    </div>
    <div class="flat anbox">
      <h3>${L('Analytická vrstva CI (volitelné)', 'CI analysis layer (optional)')}</h3>
      <p class="small">${L('Soukromý soubor JSON s pracovními hypotézami, zjištěními a anglickými překlady. Není součástí veřejné aplikace – nahrajte ho jen na svém počítači. Uloží se v tomto prohlížeči.', 'A private JSON file with working hypotheses, findings and English translations. It is not part of the public app – load it only on your own computer. It is kept in this browser.')}</p>
      <div class="anrow"><span class="small">${window.CI_ANALYSIS ? `<b>${L('Načteno', 'Loaded')}:</b> ${L('analýza k', 'analysis of')} ${dateFmt(window.CI_ANALYSIS.date)} (${Object.keys(window.CI_ANALYSIS.concepts || {}).length} ${L('konceptů', 'concepts')})` : `<span class="muted">${L('Nenačteno', 'Not loaded')}</span>`}</span>
        <label class="btn ghost small" style="position:relative">${L('Nahrát JSON', 'Load JSON')}<input type="file" id="anfile" accept=".json" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label>
        ${store.raw('analysis') ? `<button class="linkbtn" id="anforget" type="button">${L('Odstranit z prohlížeče', 'Remove from browser')}</button>` : ''}</div>
      <p id="anstatus" class="small" aria-live="polite"></p>
    </div></div>`;
  $('#anfile').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (!j || typeof j !== 'object' || !j.concepts || !j.date) throw new Error(L('nejde o analytickou vrstvu této aplikace', 'not an analysis layer for this app'));
      window.CI_ANALYSIS = j;
      store.raw('analysis', JSON.stringify(j));
      rebuild(); chrome(); route();
    } catch (err) { $('#anstatus').textContent = L('Soubor se nepodařilo načíst: ', 'Could not load the file: ') + err.message; }
  };
  if ($('#anforget')) $('#anforget').onclick = () => { store.raw('analysis', null); window.CI_ANALYSIS = null; rebuild(); chrome(); route(); };
  const inp = $('#files'), drop = $('#drop');
  inp.onchange = () => handle(inp.files);
  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => handle(e.dataTransfer.files));
  drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } });
}
function rebuild() {
  if (!DATA || !DATA._parts) return;
  const parts = DATA._parts, names = DATA.meta.fileNames;
  const d = CIParse.build(parts, rangeObj()); d._parts = parts; d.meta.fileNames = names; d.source = DATA.source; d.saved = DATA.saved; setData(d);
}
async function handle(files) {
  const st = $('#upstatus');
  if (!files || !files.length) return;
  st.innerHTML = `<p class="muted">${L('Zpracovávám', 'Processing')} ${files.length} ${L('souborů…', 'files…')}</p>`;
  try {
    const d = await CIParse.loadFiles(files);
    if (!d.meta.totalAll) { st.innerHTML = `<div class="note">${L('V souborech jsem nenašel žádné záznamy Pulse Checkingu.', 'No Pulse Checking records found in the files.')}${warnList(d.meta.warn)}</div>`; return; }
    d.source = 'upload';
    const saved = store.raw('data', CIParse.serialize(d));
    setData(d); rebuild();
    chrome();
    const missing = C.filter(c => !c.stats.n).map(c => c.code);
    st.innerHTML = `<div class="okbox"><b>${L('Načteno', 'Loaded')}: ${M.total} ${L('záznamů', 'records')}, ${M.valid} ${L('validních', 'valid')}, ${M.covered}/${C.length} ${L('konceptů', 'concepts')}.</b>
      ${missing.length ? `<div>${L('Bez dat', 'No data')}: ${missing.join(', ')}</div>` : ''}${saved ? '' : `<div>${L('Data se nepodařilo uložit v prohlížeči – po zavření bude potřeba je nahrát znovu.', 'Could not save data in the browser – you will need to reload it next time.')}</div>`}${warnList(M.warn)}
      <button class="btn" type="button" onclick="location.hash='prehled'">${L('Zobrazit přehled →', 'Open overview →')}</button></div>`;
  } catch (e) { st.innerHTML = `<div class="note">${L('Chyba při zpracování', 'Processing error')}: ${esc(e.message)}</div>`; }
}
const warnList = w => w && w.length ? `<details class="small"><summary>${L('Upozornění', 'Warnings')} (${w.length})</summary><ul>${w.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : '';

function staleBanner() {
  if (!AN) return `<div class="note small">${L('Zobrazují se jen vypočtená data. Pracovní hypotézy a zjištění doplníte nahráním analytické vrstvy (JSON) v části', 'Computed data only. Add working hypotheses and findings by loading the analysis layer (JSON) under')} <a href="#nahrat">${L('Nahrát data', 'Load data')}</a>.</div>`;
  if (AN.basedOn === M.validAll) return '';
  return `<div class="note small">${L(`Hypotézy a zjištění vycházejí z analýzy CI k ${dateFmt(AN.date)} (${AN.basedOn} záznamů). Nahraná data mají ${M.validAll} validních záznamů – čísla a grafy jsou aktuální, texty a hypotézy mohou být zastaralé.`, `Hypotheses and findings come from the CI analysis of ${dateFmt(AN.date)} (${AN.basedOn} records). The loaded data has ${M.validAll} valid records – numbers and charts are current, texts and hypotheses may be outdated.`)}</div>`;
}

/* ---------- radar ---------- */
let radarState = { layers: { self: true, hyp: true, as: true }, metric: 'M' };
function radar() {
  const S = 620, cx = S / 2, cy = S / 2, R = 250, n = C.length;
  const ang = i => -Math.PI / 2 + i * 2 * Math.PI / n;
  const pt = (i, v) => [cx + Math.cos(ang(i)) * R * (v || 0) / 5, cy + Math.sin(ang(i)) * R * (v || 0) / 5];
  const poly = arr => arr.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ') + 'Z';
  let g = '';
  for (let r = 1; r <= 5; r++) g += `<circle cx="${cx}" cy="${cy}" r="${R * r / 5}" fill="none" stroke="var(--line)" stroke-width="${r === 5 ? 1.2 : .8}" ${r === 3 ? 'stroke-dasharray="3 3"' : ''}/>`;
  for (let r = 1; r <= 5; r++) g += `<text x="${cx + 3}" y="${cy - R * r / 5 + 11}" font-size="10" fill="var(--muted)">${r}</text>`;
  C.forEach((c, i) => { const [x, y] = pt(i, 5); g += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="var(--line)" stroke-width=".8"/>`; });
  [...new Set(C.map(c => c.dim))].forEach(d => {
    const idx = C.map((c, i) => c.dim === d ? i : -1).filter(i => i >= 0); const a0 = ang(idx[0]) - Math.PI / n * .85, a1 = ang(idx[idx.length - 1]) + Math.PI / n * .85; const rr = R + 14;
    const p0 = [cx + Math.cos(a0) * rr, cy + Math.sin(a0) * rr], p1 = [cx + Math.cos(a1) * rr, cy + Math.sin(a1) * rr];
    g += `<path d="M${p0[0]} ${p0[1]} A${rr} ${rr} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p1[0]} ${p1[1]}" fill="none" stroke="${dc(d)}" stroke-width="5" stroke-linecap="round"/>`;
  });
  const met = radarState.metric, Ly = radarState.layers;
  const sp = C.map((c, i) => pt(i, c.stats.self));
  if (Ly.self && met === 'M' && C.every(c => c.stats.self != null)) g += `<path d="${poly(sp)}" fill="var(--cyan)" fill-opacity=".10" stroke="none"/>`;
  if (Ly.hyp && C.some(hasHyp)) {
    const key = met === 'M' ? 'M' : 'D';
    const hi = C.map((c, i) => pt(i, c[key][1])), lo = C.map((c, i) => pt(i, c[key][0]));
    g += `<path d="${poly(hi)} ${poly(lo.slice().reverse())}" fill="var(--orange)" fill-opacity=".55" fill-rule="evenodd" stroke="var(--orange)" stroke-width="1.4"/>`;
  }
  if (Ly.self && met === 'M') {
    /* čára jen mezi koncepty, které v období mají data; mezery se nepřemosťují */
    const segs = []; let cur = [];
    C.forEach((c, i) => { if (c.stats.self != null) cur.push(sp[i]); else { if (cur.length) segs.push(cur); cur = []; } });
    if (cur.length) { if (C[0].stats.self != null && segs.length && C[C.length - 1].stats.self != null) segs[0] = cur.concat(segs[0]); else segs.push(cur); }
    if (C.every(c => c.stats.self != null)) g += `<path d="${poly(sp)}" fill="none" stroke="var(--cyan)" stroke-width="2.6" stroke-linejoin="round"/>`;
    else segs.forEach(sg => { if (sg.length > 1) g += `<path d="${sg.map((p, k) => (k ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="var(--cyan)" stroke-width="2.6" stroke-linejoin="round"/>`; });
    sp.forEach((p, i) => { if (C[i].stats.self != null) g += `<circle cx="${p[0]}" cy="${p[1]}" r="3.4" fill="var(--cyan)"/>`; });
  }
  const asv = C.map(c => met === 'M' ? asM(c.code) : asD(c.code));
  if (Ly.as && asv.some(v => v != null)) {
    const ap = C.map((c, i) => pt(i, asv[i]));
    g += `<path d="${poly(ap)}" fill="var(--green)" fill-opacity=".15" stroke="var(--green-d)" stroke-width="2.2" stroke-dasharray="${asv.every(v => v != null) ? '0' : '5 3'}"/>`;
    ap.forEach((p, i) => { if (asv[i] != null) g += `<circle cx="${p[0]}" cy="${p[1]}" r="3.2" fill="var(--green-d)"/>`; });
  }
  C.forEach((c, i) => {
    const a = ang(i), rl = R + 32, x = cx + Math.cos(a) * rl, y = cy + Math.sin(a) * rl;
    const none = !c.stats.n, noS = c.stats.self == null, weak = !noS && (lowEv(c.ev) || c.stats.n < CFG.minRecords);
    const t = `<b>${c.code} ${esc(cn(c))}</b><br>${L('Sebehodnocení', 'Self-assessment')}: ${c.stats.self != null ? fmt(c.stats.self) + ` (${L('kontrolní otázky', 'check questions')}, n=${c.stats.selfN})` : L('– bez číselného hodnocení', '– no numeric scores')}<br>${L('Hypotéza', 'Hypothesis')} M ${rng(c.M)} / D ${rng(c.D)}${asM(c.code) != null ? `<br>Assessor M ${fmt(asM(c.code))} / D ${fmt(asD(c.code))}` : ''}<br>n = ${c.stats.n}${none ? ' – ' + L('v období bez dat', 'no data in period') : ''}${c.ev ? `, ${L('důkaz', 'evidence')}: ${ev(c.ev)}` : ''}`;
    g += `<g data-tip="${esc(t)}" style="cursor:pointer" tabindex="0" role="link" aria-label="${c.code} ${esc(cn(c))}" data-go="${c.code}"><circle cx="${x}" cy="${y}" r="15" fill="${noS ? 'var(--surface2)' : 'var(--bg)'}" stroke="${weak ? 'var(--orange)' : 'var(--line)'}" ${weak ? 'stroke-dasharray="2 2"' : ''}/><text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="11.5" font-weight="700" fill="${noS ? 'var(--muted)' : 'var(--ink)'}" ${none ? 'text-decoration="line-through"' : ''}>${c.code}</text></g>`;
  });
  return `<svg viewBox="-10 -10 ${S + 20} ${S + 20}" role="img" aria-label="${L('Pavoučí graf zralosti konceptů', 'Radar chart of concept maturity')}">${g}</svg>`;
}
function radarBlock() {
  const Ly = radarState.layers;
  return `<div class="toggles" id="rtog">
   <button class="chip" data-l="self" aria-pressed="${Ly.self}" ${radarState.metric === 'D' ? `disabled title="${L('Sebehodnocení existuje jen pro zralost', 'Self-assessment exists for maturity only')}"` : ''}><i class="lg-dot" style="background:var(--cyan)"></i>${L('Sebehodnocení', 'Self-assessment')}</button>
   ${C.some(hasHyp) ? `<button class="chip" data-l="hyp" aria-pressed="${Ly.hyp}"><i class="lg-band"></i>${L('Pracovní hypotéza', 'Working hypothesis')}</button>` : ''}
   <button class="chip" data-l="as" aria-pressed="${Ly.as}"><i class="lg-dot" style="background:var(--green-d)"></i>Assessor</button>
   <span style="flex:1"></span>
   <span class="seg"><button data-m="M" aria-pressed="${radarState.metric === 'M'}">Maturity</button><button data-m="D" aria-pressed="${radarState.metric === 'D'}">Deployment</button></span>
  </div><div class="radarwrap" id="radar">${radar()}</div><div class="legend small" style="justify-content:center;margin-top:6px">${Object.entries(DIMN()).map(([k, v]) => `<span><i class="sw" style="background:${dc(k)}"></i>${v}</span>`).join('')}</div><p class="small muted" style="text-align:center;margin:6px 0 0">${L('Modrá = průměr kontrolních otázek 0–5. Šedý kód = bez číselného hodnocení (přeškrtnutý = bez záznamů vůbec); čárkovaný kroužek = slabý důkaz nebo málo záznamů. Klikněte na kód pro detail.', 'Blue = mean of check questions 0–5. Grey code = no numeric scores (struck through = no records at all); dashed circle = weak evidence or few records. Click a code for detail.')}</p>`;
}
function bindRadar(scope) {
  scope.querySelector('#rtog').onclick = e => {
    const b = e.target.closest('[data-l]'), m = e.target.closest('[data-m]');
    if (b && !b.disabled) radarState.layers[b.dataset.l] = !radarState.layers[b.dataset.l];
    if (m) radarState.metric = m.dataset.m;
    if (b || m) { scope.querySelector('#rblock').innerHTML = radarBlock(); bindRadar(scope); }
  };
  const r = scope.querySelector('#radar');
  r.onclick = e => { const g = e.target.closest('[data-go]'); if (g) location.hash = g.dataset.go; };
  r.onkeydown = e => { const g = e.target.closest('[data-go]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); location.hash = g.dataset.go; } };
}
function scaleHTML(c) {
  const p = v => (v / 5 * 100) + '%';
  let h = '<div class="scale"><div class="track"></div>';
  for (let i = 0; i <= 5; i++) h += `<div class="tick" style="left:${p(i)}"></div>`;
  if (hasHyp(c)) { const lo = c.M[0], hi = Math.max(c.M[1], lo + .12); h += `<div class="band" style="left:${p(lo)};width:calc(${p(hi)} - ${p(lo)})" data-tip="${L('Hypotéza Maturity', 'Maturity hypothesis')} ${rng(c.M)}"></div>`; }
  if (c.stats.self != null) h += `<div class="dot self" style="left:${p(c.stats.self)}" data-tip="${L('Sebehodnocení (kontrolní otázky)', 'Self-assessment (check questions)')} ${fmt(c.stats.self)} (n=${c.stats.selfN})"></div>`;
  if (asM(c.code) != null) h += `<div class="dot as" style="left:${p(asM(c.code))}" data-tip="Assessor ${fmt(asM(c.code))}"></div>`;
  return h + '</div>';
}
const axis = cols => `<div class="scaleaxis" aria-hidden="true" ${cols ? `style="grid-template-columns:${cols}"` : ''}><div></div><div class="ax">${[0, 1, 2, 3, 4, 5].map(i => `<span style="left:${i * 20}%">${i}</span>`).join('')}</div><div></div></div>`;
function ladder() {
  let h = axis() + '<div class="ladder">'; const D = DIMN();
  [...new Set(C.map(c => c.dim))].forEach(d => {
    h += `<div class="dim"><h3><i class="sw" style="background:${dc(d)}"></i>${d} ${D[d] || ''}</h3>`;
    C.filter(c => c.dim === d).forEach(c => { h += `<div class="lrow" role="link" tabindex="0" data-go="${c.code}"><div class="nm"><code>${c.code}</code>${esc(cn(c))}</div>${scaleHTML(c)}<div class="ev">${c.ev ? ev(c.ev) : 'n=' + c.stats.n}</div></div>`; });
    h += '</div>';
  });
  return h + '</div>';
}
function bindGo(scope) { scope.querySelectorAll('[data-go]').forEach(el => { if (el.closest('#radar')) return; el.onclick = () => location.hash = el.dataset.go; el.onkeydown = e => { if (e.key === 'Enter') location.hash = el.dataset.go; }; }); }
const hypAvg = k => { const h = C.filter(hasHyp); return h.length ? h.reduce((a, c) => a + (c[k][0] + c[k][1]) / 2, 0) / h.length : null; };
const legend3 = () => `<span><i class="lg-dot" style="background:var(--cyan)"></i>${L('Sebehodnocení', 'Self-assessment')}</span>${C.some(hasHyp) ? `<span><i class="lg-band"></i>${L('Hypotéza Maturity', 'Maturity hypothesis')}</span>` : ''}<span><i class="lg-dot" style="background:var(--green-d)"></i>Assessor</span>`;
function areaGap() {
  const mg = M.areaSelf[MGMT];
  const others = M.areaSelf.map((a, k) => ({ ...a, k })).filter(a => a.k !== MGMT && a.mean != null && a.n >= 5).sort((a, b) => a.mean - b.mean);
  return mg && mg.mean != null && others.length ? { mg: mg.mean, low: others[0].mean, lowName: AREA_SHORT()[others[0].k] } : null;
}
window.CIApp = { get: () => ({ rangeLabel, ranged: !!rangeObj(), DATA, C, M, AN, AS, SQ, CHK, asM, asD, hypAvg, areaGap, lang, L, fmt, rng, cn, cl, qt, ev, ml, dateFmt, DIMN, AREA_SHORT }) };

/* ---------- views ---------- */
function viewOverview(m) {
  const hm = hypAvg('M'), hd = hypAvg('D'), gap = areaGap();
  const facts = [];
  if (M.yes != null) facts.push([`${M.yes} %`, L(`odpovědí „Ano“ na binární škále; ${M.allyes} z ${M.nbin} záznamů nemá jediné „Ne“`, `“Yes” answers on the binary scale; ${M.allyes} of ${M.nbin} records contain no “No” at all`)]);
  if (M.noScore) facts.push([`${M.noScore} / ${C.length}`, L(`konceptů nemá žádné číselné hodnocení, dalších ${M.thinScore} jen 1–2 záznamy`, `concepts have no numeric scores at all, another ${M.thinScore} only 1–2 records`)]);
  facts.push([`${M.best}×`, L(`„Jsme v tom nejlepší v Knauf“, ${M.bestEmpty}× bez jediné konkrétní příležitosti`, `“Best in Knauf”, ${M.bestEmpty}× without a single concrete opportunity`)]);
  if (gap) facts.push([`${fmt(gap.mg)} / ${fmt(gap.low)}`, L(`sebehodnocení vedení vs. ${gap.lowName}`, `self-assessment of management vs. ${gap.lowName}`)]);
  facts.push([`${M.lowCount} / ${C.length}`, L(`konceptů má méně než ${CFG.minRecords} validních záznamů`, `concepts have fewer than ${CFG.minRecords} valid records`)]);
  facts.push([`${Math.round(M.top6 / M.valid * 100)} %`, L('záznamů od 6 autorů', 'of records from 6 authors')]);
  const sig = AN && AN.signals ? AN.signals[lang] : null;
  m.innerHTML = `<h1>${L('Kde skutečně stojíme v CI', 'Where we really stand in CI')}</h1>
  <p class="lede">${L(`${M.valid} Pulse Checků ${CFG.plantFrom || 'z ' + CFG.plant}, ${dateFmt(M.first)} – ${dateFmt(M.last)}, promítnutých do ${C.length} konceptů CI Assessment Frameworku. ${hm != null ? 'Modrá je to, jak se hodnotíme sami, oranžová je to, co podporují komentáře a důkazy.' : 'Modrá je to, jak se hodnotíme sami.'}`, `${M.valid} Pulse Checks from ${CFG.plant}, ${dateFmt(M.first)} – ${dateFmt(M.last)}, mapped to the ${C.length} concepts of the CI Assessment Framework. ${hm != null ? 'Blue is how we rate ourselves; orange is what the comments and evidence support.' : 'Blue is how we rate ourselves.'}`)}</p>
  ${staleBanner()}
  <div class="hero fadein">
    <div class="panel" id="rblock">${radarBlock()}</div>
    <div class="grid">
      <div class="flat gap">
        <h2>${hm != null ? L('Rozdíl mezi vnímáním a důkazy', 'Perception vs. evidence') : L('Sebehodnocení v číslech', 'Self-assessment in numbers')}</h2>
        <div class="gapnums"><div class="n self">${fmt(M.selfMean)}<span class="lbl">${L('sebehodnocení', 'self-assessment')}</span></div>${hm != null ? `<div class="arrow" aria-hidden="true">→</div><div class="n hyp">${fmt(hm)}<span class="lbl">${L('hypotéza zralosti', 'maturity hypothesis')}</span></div>` : ''}</div>
        ${hd != null ? `<p class="small muted" style="margin:10px 0 0">${L(`Deployment podle hypotézy ${fmt(hd)}.`, `Deployment hypothesis ${fmt(hd)}.`)}</p>` : ''}
        <p class="small muted" style="margin:8px 0 0">${M.selfMean != null ? L(`Sebehodnocení = průměr číselných odpovědí na kontrolní otázky (0–5) z ${M.selfN} záznamů od ${dateFmt(M.firstNum)}. Starší záznamy (Ano/Ne) do něj nevstupují. Pro srovnání: slovní popisek zralosti dává ${fmt(M.labelMean)}.`, `Self-assessment = mean of numeric check-question answers (0–5) from ${M.selfN} records since ${dateFmt(M.firstNum)}. Older Yes/No records are not included. For comparison, the verbal maturity label gives ${fmt(M.labelMean)}.`) : L(`V tomto období nejsou číselné odpovědi na kontrolní otázky (škála 0–5 se používá od 5/2026). Slovní popisek zralosti dává ${fmt(M.labelMean)}.`, `No numeric check-question answers in this period (the 0–5 scale is used since 5/2026). The verbal maturity label gives ${fmt(M.labelMean)}.`)}</p>
        <ul class="facts">${facts.map(f => `<li><b>${f[0]}</b><span>${f[1]}</span></li>`).join('')}</ul>
      </div>
      ${sig ? `<div class="panel"><h3>${L('Co z dat vyplývá nejsilněji', 'Strongest signals in the data')}</h3><p class="small muted" style="margin-top:-4px">${L('Analýza CI k', 'CI analysis of')} ${dateFmt(AN.date)}</p><ul class="list" style="--lc:var(--orange)">${sig.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
    </div>
  </div>
  <div class="panel" style="margin-top:24px">
    <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;align-items:baseline;margin-bottom:14px"><h2 style="margin:0">${L('Žebříček zralosti podle konceptů', 'Maturity ladder by concept')}</h2>
    <div class="legend">${legend3()}<span>${L('vpravo síla důkazu', 'right: evidence strength')}</span></div></div>
    ${ladder()}
  </div>`;
  bindRadar(m); bindGo(m);
}
function viewConcepts(m) {
  m.innerHTML = `<h1>${L('Koncepty', 'Concepts')}</h1><p class="lede">${L('Otevřete kartu pro výsledky kontrolních otázek, doložené silné stránky, slabiny a body k ověření.', 'Open a card for check-question results, evidenced strengths, weaknesses and points to verify.')}</p>
  <div class="filters"><input id="cq" type="search" placeholder="${L('Hledat koncept…', 'Search concepts…')}" aria-label="${L('Hledat koncept', 'Search concepts')}"><select id="cd" aria-label="${L('Dimenze', 'Dimension')}"><option value="">${L('Všechny dimenze', 'All dimensions')}</option>${Object.entries(DIMN()).map(([k, v]) => `<option value="${k}">${k} ${v}</option>`).join('')}</select>
  <select id="ce" aria-label="${L('Síla důkazu', 'Evidence strength')}"><option value="">${L('Jakákoli síla důkazu', 'Any evidence strength')}</option>${['střední', 'nízká', 'velmi nízká'].map(e => `<option value="${e}">${ev(e)}</option>`).join('')}</select></div>
  <div class="cgrid" id="cg"></div>`;
  const draw = () => {
    const q = $('#cq').value.toLowerCase(), d = $('#cd').value, e = $('#ce').value;
    $('#cg').innerHTML = C.filter(c => (!d || c.dim == d) && (!e || c.ev === e) && (!q || (c.code + ' ' + c.name + ' ' + c.nameEn).toLowerCase().includes(q))).map(c => `<button class="ccard" style="--dc:${dc(c.dim)}" data-go="${c.code}">
      <div class="t"><code>${c.code}</code>${esc(cn(c))}</div>${scaleHTML(c)}
      <div class="m"><span>n = ${c.stats.n} · ${c.stats.areas} ${L('oblastí', 'areas')}</span>${c.ev ? `<span class="ev-badge ${lowEv(c.ev) ? 'low' : ''}">${L('důkaz', 'evidence')}: ${ev(c.ev)}</span>` : ''}</div></button>`).join('') || `<p class="muted">${L('Filtru neodpovídá žádný koncept. Zkuste zrušit některé omezení.', 'No concept matches the filter. Try removing a condition.')}</p>`;
    bindGo($('#cg'));
  };
  ['cq', 'cd', 'ce'].forEach(id => $('#' + id).oninput = draw); draw();
}
function viewDetail(code) {
  const c = byCode[code], m = $('#main'); if (!c) { viewConcepts(m); return; } const s = c.stats;
  const i = C.indexOf(c), prev = C[(i + C.length - 1) % C.length], next = C[(i + 1) % C.length];
  const recs = DATA.records.filter(r => r.c === code);
  const qh = c.q.map((q, k) => `<div class="qrow"><p>${q.rev ? `<span class="rev">${L('Obrácená otázka – vysoká hodnota = špatně.', 'Reversed question – a high value is bad.')} </span>` : ''}${esc(qt(c, k))}</p>
    ${q.nb ? `<div class="bars"><span>${L('Ano', 'Yes')}</span><div class="bar"><i style="width:${q.yes / q.nb * 100}%;background:${q.yes / q.nb < .75 && !q.rev ? 'var(--orange)' : 'var(--cyan)'}"></i></div><span>${Math.round(q.yes / q.nb * 100)} % (${q.yes}/${q.nb})</span></div>` : ''}
    ${q.nn ? `<div class="bars"><span>Ø 0–5</span><div class="bar"><i style="width:${q.mean / 5 * 100}%;background:var(--blue)"></i></div><span>${fmt(q.mean)} (n=${q.nn})</span></div>` : ''}</div>`).join('') || `<p class="muted">${L('Bez dat.', 'No data.')}</p>`;
  const matTot = Object.values(c.mat).reduce((a, b) => a + b, 0) || 1;
  const matBar = `<div style="display:flex;height:14px;border-radius:7px;overflow:hidden;margin:8px 0;background:var(--surface2)">${Object.entries(c.mat).filter(([k, v]) => v).map(([k, v]) => `<i style="width:${v / matTot * 100}%;background:${MATCOL[k] || 'var(--muted)'}" data-tip="${ml(k)}: ${v}"></i>`).join('')}</div><div class="legend small">${Object.entries(c.mat).map(([k, v]) => `<span><i class="sw" style="background:${MATCOL[k] || 'var(--muted)'}"></i>${ml(k)} ${v}</span>`).join('')}</div>`;
  const lst = (t, a, col) => a && a.length ? `<div class="blk" style="--lc:${col}"><h3>${t}</h3><ul class="list">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';
  const D = DIMN(), AS_ = AREA_SHORT();
  const findings = lst(L('Doložené silné stránky', 'Evidenced strengths'), cl(c, 'plus'), 'var(--dgreen)') + lst(L('Slabiny, rozpory a rizika', 'Weaknesses, contradictions and risks'), cl(c, 'minus'), 'var(--orange)') + lst(L('Ověřit při assessmentu', 'Verify during the assessment'), cl(c, 'check'), 'var(--cyan)');
  m.innerHTML = `<button class="back" onclick="location.hash='koncepty'">← ${L('Všechny koncepty', 'All concepts')}</button>
  <div class="dhead"><div><span class="dcode" style="background:${dc(c.dim)}">${c.dim} ${D[c.dim] || ''}</span><h1>${c.code} ${esc(cn(c))}</h1></div>
   <div style="display:flex;gap:8px"><button class="btn ghost" onclick="location.hash='${prev.code}'" aria-label="${L('Předchozí koncept', 'Previous concept')}">← ${prev.code}</button><button class="btn ghost" onclick="location.hash='${next.code}'" aria-label="${L('Další koncept', 'Next concept')}">${next.code} →</button></div></div>
  <div class="metrics">
   <div><b>${s.n}</b><span>${L('validních záznamů', 'valid records')}</span></div><div><b>${s.locs}</b><span>${L(`pracovišť, ${s.areas} oblastí`, `workplaces, ${s.areas} areas`)}</span></div>
   <div><b>${s.yes != null ? s.yes + ' %' : '–'}</b><span>${L('„Ano“ (binární)', '“Yes” (binary)')}</span></div><div><b>${fmt(s.label)}</b><span>${L('popisek zralosti', 'maturity label')}</span></div>
   <div><b style="color:var(--cyan)">${fmt(s.self)}</b><span>${L(`sebehodnocení (n=${s.selfN})`, `self-assessment (n=${s.selfN})`)}</span></div><div><b style="color:var(--orange)">${rng(c.M)}</b><span>${L('hypotéza Maturity', 'maturity hypothesis')}</span></div>
   <div><b style="color:var(--orange)">${rng(c.D)}</b><span>${L('hypotéza Deployment', 'deployment hypothesis')}</span></div><div><b style="color:${lowEv(c.ev) ? 'var(--orange)' : 'var(--ink)'};font-size:17px">${ev(c.ev)}</b><span>${L('síla důkazu', 'evidence strength')}</span></div>
  </div>
  ${staleBanner()}
  <div class="panel" style="margin-bottom:20px"><div class="legend" style="margin-bottom:8px">${legend3()}</div>${axis('0 1fr 0')}<div id="dscale">${scaleHTML(c)}</div></div>
  <div class="two">
   <div class="grid">
    ${findings ? `<div class="panel">${findings}</div>` : ''}
    <div class="panel"><h3>${L('Hlas z Pulse Checků', 'Voices from the Pulse Checks')}</h3>${lang === 'en' ? '<p class="small muted" style="margin-top:0">Original comments, as entered in POKA.</p>' : ''}<div class="quotes">${recs.filter(r => r.st || r.op || r.dv).map(r => `<div class="quote"><div class="meta">${esc(r.d)} · ${esc(r.l)} · ${esc(ml(r.m))}</div>${r.st ? `<div><b>${L('Silné', 'Strength')}:</b> <q>${esc(r.st)}</q></div>` : ''}${r.op ? `<div><b>${L('Příležitost', 'Opportunity')}:</b> <q>${esc(r.op)}</q></div>` : ''}${r.dv ? `<div class="muted"><b>${L('Odchylky', 'Deviations')}:</b> ${esc(r.dv)}</div>` : ''}</div>`).join('') || `<p class="muted">${L('Bez komentářů.', 'No comments.')}</p>`}</div></div>
   </div>
   <div class="grid">
    <div class="panel"><h3>${L('Kontrolní otázky', 'Check questions')}</h3>${qh}</div>
    <div class="panel"><h3>${L('Slovní popisek zralosti', 'Verbal maturity label')}</h3><p class="small muted" style="margin:-2px 0 4px">${L('Do skóre nevstupuje, jen pro srovnání.', 'Not part of the score, for comparison only.')}</p>${matBar}</div>
    <div class="panel"><h3>${L('Pokrytí oblastí', 'Area coverage')}</h3>${AS_.map((a, k) => `<div class="hbar" style="grid-template-columns:150px 1fr 30px;margin:6px 0"><span class="small">${a}</span><div class="bar"><i style="width:${Math.min(c.areas[k] / Math.max(...c.areas, 1) * 100, 100)}%;background:${dc(c.dim)}"></i></div><span class="small">${c.areas[k] || '–'}</span></div>`).join('')}</div>
    <div class="panel"><h3>${L('Moje hodnocení (assessor)', 'My score (assessor)')}</h3>${asEditor(c)}<p class="small muted" style="margin:10px 0 0">${L('Ukládá se jen v tomto prohlížeči. Souhrn a export najdete v části Hodnocení assessora.', 'Saved in this browser only. Summary and export are under Assessor scoring.')}</p></div>
   </div>
  </div>`;
  bindAsEditors(m, () => { m.querySelector('#dscale').innerHTML = scaleHTML(c); });
}
const OPTS = ['', '0', '0.5', '1', '1.5', '2', '2.5', '3', '3.5', '4', '4.5', '5'];
function sel(code, k, v) { return `<select data-as="${code}" data-k="${k}" aria-label="${k === 'm' ? 'Maturity' : 'Deployment'} ${code}">${OPTS.map(o => `<option value="${o}" ${String(v ?? '') === o ? 'selected' : ''}>${o === '' ? '–' : (lang === 'en' ? o : o.replace('.', ','))}</option>`).join('')}</select>`; }
function asEditor(c) { return `<div class="asrow" style="grid-template-columns:1fr 1fr;border:0"><label>Maturity ${sel(c.code, 'm', AS[c.code]?.m)}</label><label>Deployment ${sel(c.code, 'd', AS[c.code]?.d)}</label></div>`; }
function bindAsEditors(scope, cb) { scope.querySelectorAll('select[data-as]').forEach(s => s.onchange = () => { const c = s.dataset.as; AS[c] = AS[c] || {}; AS[c][s.dataset.k] = s.value === '' ? null : s.value; store.set('assessor', AS); cb && cb(c); }); }
function heatColor(n) {
  if (!n) return ['transparent', 'var(--muted)']; const t = Math.min(n, 9) / 9;
  if (t < .25) return ['var(--cyan2)', 'var(--ink)']; if (t < .5) return ['color-mix(in srgb,var(--cyan) 55%,var(--bg))', 'var(--ink)']; if (t < .8) return ['var(--cyan)', '#fff']; return ['var(--blue)', 'var(--bg)'];
}
function viewAreas(m) {
  const AS_ = AREA_SHORT(), gap = areaGap();
  const tour = AN && AN.tour ? AN.tour[lang] : null;
  m.innerHTML = `<h1>${L('Oblasti závodu', 'Plant areas')}</h1><p class="lede">${L('Kde se Pulse Checky dělají a jak se jednotlivé oblasti hodnotí. Prázdná pole jsou místa, o kterých data nic neříkají.', 'Where Pulse Checks are done and how each area rates itself. Empty cells are places the data says nothing about.')}</p>
  <div class="two" style="grid-template-columns:1.5fr 1fr">
   <div class="panel"><h2>${L('Pokrytí: koncept × oblast', 'Coverage: concept × area')}</h2><div class="heat" style="grid-template-columns:minmax(250px,auto) repeat(${AS_.length},minmax(64px,1fr))">
    <div></div>${AS_.map(a => `<div class="h">${a}</div>`).join('')}
    ${C.map(c => `<div class="rl" data-go="${c.code}" tabindex="0" role="link"><i class="sw" style="background:${dc(c.dim)}"></i><b>${c.code}</b> ${esc(cn(c))}</div>${c.areas.map((n, k) => { const [bg, fg] = heatColor(n); return `<div class="c" style="background:${bg};color:${fg};${n ? '' : 'border:1px dashed var(--line)'}" data-tip="${c.code} · ${AS_[k]}: ${n} ${L('záznamů', 'records')}">${n || ''}</div>`; }).join('')}`).join('')}
   </div></div>
   <div class="grid" style="align-content:start">
    <div class="panel"><h2>${L('Sebehodnocení podle oblasti', 'Self-assessment by area')}</h2>
     ${M.areaSelf.map((a, k) => `<div class="hbar"><span>${AS_[k]}</span><div class="bar"><i style="width:${(a.mean || 0) / 5 * 100}%;background:${k === MGMT ? 'var(--blue)' : (a.mean || 0) < 2.8 ? 'var(--orange)' : 'var(--cyan)'}"></i></div><span><b>${fmt(a.mean)}</b> <span class="muted small">n=${a.n}${a.nAll !== a.n ? '/' + a.nAll : ''}</span></span></div>`).join('')}
     <p class="small muted">${L('Průměr kontrolních otázek 0–5; n = záznamy s číselným hodnocením / všechny záznamy oblasti. Oblasti s méně než 5 záznamy berte s rezervou.', 'Mean of check questions 0–5; n = records with numeric scores / all records in the area. Treat areas with fewer than 5 records with caution.')}</p></div>
    ${gap ? `<div class="note"><b>${L('Hypotéza pro assessment', 'Hypothesis for the assessment')}:</b> ${AN && AN.areaNote ? esc(AN.areaNote[lang]) : ''} ${L(`Vedení se hodnotí ${fmt(gap.mg)}, ${gap.lowName} ${fmt(gap.low)}.`, `Management rates itself ${fmt(gap.mg)}, ${gap.lowName} ${fmt(gap.low)}.`)}</div>` : ''}
    ${tour ? `<div class="panel"><h3>${L('Kam se shopfloor tour', 'Where to take the shopfloor tour')}</h3><ul class="list" style="--lc:var(--cyan)">${tour.slice(1, 5).map(t => `<li><b>${esc(t[0])}</b> – ${esc(t[1])}</li>`).join('')}</ul><p class="small muted">${L('Celý checklist je v Hodnocení assessora.', 'Full checklist under Assessor scoring.')}</p></div>` : ''}
   </div></div>`;
  bindGo(m);
}
function svgBars(items, { h = 180, col = 'var(--cyan)', max } = {}) {
  const W = 420, pad = 26, bw = (W - pad * 2) / items.length, mx = max || Math.max(1, ...items.map(i => i.v));
  return `<svg viewBox="0 -20 ${W} ${h + 54}" style="width:100%">${items.map((it, i) => { const bh = it.v / mx * h; const x = pad + i * bw + bw * .15; return `<rect x="${x}" y="${h - bh + 8}" width="${bw * .7}" height="${bh}" rx="4" fill="${it.c || col}" data-tip="${esc(it.l)}: ${it.v}"/><text x="${x + bw * .35}" y="${h - bh + 2}" text-anchor="middle" font-size="11" fill="var(--text)">${it.v}</text><text x="${x + bw * .35}" y="${h + 24}" text-anchor="middle" font-size="11" fill="var(--muted)">${esc(it.s || it.l)}</text>`; }).join('')}<line x1="${pad}" x2="${W - pad}" y1="${h + 8}" y2="${h + 8}" stroke="var(--line)"/></svg>`;
}
function viewQuality(m) {
  const nd = M.numdist, md = M.matdist, tr = M.trend;
  const W = 420, H = 170, lo = 2.5, hiV = 4.5;
  const xs = i => tr.length > 1 ? 40 + i * (W - 80) / (tr.length - 1) : W / 2, ys = v => H - ((Math.min(Math.max(v, lo), hiV) - lo) / (hiV - lo)) * H + 10;
  const pathOf = key => { let d = '', pen = false; tr.forEach((t, i) => { if (t[key] == null) { pen = false; return; } d += (pen ? 'L' : 'M') + xs(i) + ' ' + ys(t[key]); pen = true; }); return d; };
  const line = tr.length ? `<svg viewBox="0 0 ${W} ${H + 40}" style="width:100%">${[2.5, 3, 3.5, 4, 4.5].map(v => `<line x1="34" x2="${W - 20}" y1="${ys(v)}" y2="${ys(v)}" stroke="var(--line)" stroke-width=".7"/><text x="28" y="${ys(v) + 4}" text-anchor="end" font-size="10.5" fill="var(--muted)">${fmt(v)}</text>`).join('')}
   <path d="${pathOf('label')}" fill="none" stroke="var(--muted)" stroke-width="1.8" stroke-dasharray="5 4"/>
   ${tr.map((t, i) => t.label == null ? '' : `<circle cx="${xs(i)}" cy="${ys(t.label)}" r="3.5" fill="var(--muted)" data-tip="${t.h} – ${L('popisek', 'label')}: ${fmt(t.label)} (n=${t.nl})"/>`).join('')}
   <path d="${pathOf('mean')}" fill="none" stroke="var(--cyan)" stroke-width="2.8"/>
   ${tr.map((t, i) => (t.mean == null ? '' : `<circle cx="${xs(i)}" cy="${ys(t.mean)}" r="5" fill="var(--cyan)" data-tip="${t.h} – ${L('kontrolní otázky', 'check questions')}: ${fmt(t.mean)} (n=${t.n})"/><text x="${xs(i)}" y="${ys(t.mean) - 11}" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--ink)">${fmt(t.mean)}</text>`) + `<text x="${xs(i)}" y="${H + 32}" text-anchor="middle" font-size="11" fill="var(--muted)">${t.h}</text>`).join('')}
  </svg><div class="legend small"><span><i class="lg-dot" style="background:var(--cyan)"></i>${L('Kontrolní otázky 0–5 (skóre)', 'Check questions 0–5 (score)')}</span><span><i class="lg-dot" style="background:var(--muted)"></i>${L('Slovní popisek (pro srovnání)', 'Verbal label (for comparison)')}</span></div>` : '';
  const SH = lang === 'en' ? { 'Fáze učení': 'Learning', 'Děláme to dobře': 'Well', 'Jsme pokročilí': 'Advanced', 'Jsme v tom nejlepší v Knauf': 'Best' } : { 'Fáze učení': 'Učení', 'Děláme to dobře': 'Dobře', 'Jsme pokročilí': 'Pokročilí', 'Jsme v tom nejlepší v Knauf': 'Nejlepší' };
  const maxN = Math.max(10, ...C.map(c => c.stats.n)), bw = 380 / C.length, yLine = 176 - CFG.minRecords / maxN * 160;
  const share4 = M.nnumAns ? Math.round(M.num4 / M.nnumAns * 100) : 0;
  m.innerHTML = `<h1>${L('Kvalita dat', 'Data quality')}</h1><p class="lede">${L('Než se z čísel dělají závěry, je potřeba vědět, nakolik jsou spolehlivá. Sebehodnocení bývá optimistické – nejcennější jsou komentáře.', 'Before drawing conclusions from the numbers, we need to know how reliable they are. Self-assessment tends to be optimistic – the comments are the most valuable part.')}</p>
  <div class="metrics"><div><b>${M.valid}</b><span>${L(`validních z ${M.total}`, `valid of ${M.total}`)}</span></div><div><b>${M.drafts}</b><span>${L('nedokončených', 'unfinished')}</span></div><div><b>${M.yes != null ? M.yes + ' %' : '–'}</b><span>${L('„Ano“ (binární)', '“Yes” (binary)')}</span></div><div><b>${Math.round(M.empty / M.valid * 100)} %</b><span>${L('prázdných příležitostí', 'empty opportunity fields')}</span></div><div><b>${M.authors}</b><span>${L(`autorů, top 6 = ${Math.round(M.top6 / M.valid * 100)} %`, `authors, top 6 = ${Math.round(M.top6 / M.valid * 100)} %`)}</span></div></div>
  <div class="two">
   <div class="panel"><h2>${L('Stropový efekt na škále 0–5', 'Ceiling effect on the 0–5 scale')}</h2>${M.nnum ? svgBars(Object.entries(nd).map(([k, v]) => ({ l: L('Hodnota ', 'Value ') + k, s: k, v, c: +k >= 4 ? 'var(--cyan)' : 'var(--orange)' }))) + `<p class="small muted">${L(`${M.nnum} záznamů na škále 0–5 (od ${dateFmt(M.firstNum)}). ${share4} % odpovědí je „4“, pod 3 jen ${M.numBelow3}.`, `${M.nnum} records on the 0–5 scale (since ${dateFmt(M.firstNum)}). ${share4} % of answers are “4”, only ${M.numBelow3} below 3.`)}</p>` : `<p class="muted">${L('Žádné záznamy na škále 0–5.', 'No records on the 0–5 scale.')}</p>`}</div>
   <div class="panel"><h2>${L('Slovní popisek zralosti', 'Verbal maturity label')}</h2>${svgBars(Object.entries(md).map(([k, v]) => ({ l: ml(k), s: SH[k] || k, v, c: MATCOL[k] })))}<p class="small muted">${L(`Do skóre nevstupuje. Převedený průměr ${fmt(M.labelMean)} je nižší než kontrolní otázky (${fmt(M.selfMean)}) – na konkrétní otázky lidé odpovídají štědřeji než na celkovou úroveň.`, `Not part of the score. Its converted mean ${fmt(M.labelMean)} is lower than the check questions (${fmt(M.selfMean)}) – people answer specific questions more generously than the overall level.`)}</p></div>
   <div class="panel"><h2>${L('Trend sebehodnocení', 'Self-assessment trend')}</h2>${line}<p class="small muted">${L('Kontrolní otázky na škále 0–5 existují až od 5/2026, dřívější období mají jen slovní popisek. Pololetí se liší složením vzorku (koncepty, autoři, oblasti), takže rozdíl mezi nimi nemusí znamenat skutečnou změnu.', 'Check questions on the 0–5 scale exist only since 5/2026; earlier periods have only the verbal label. Half-years differ in sample composition (concepts, authors, areas), so a difference between them need not be a real change.')}</p></div>
   <div class="panel"><h2>${L('Počet validních Pulse Checků na koncept', 'Valid Pulse Checks per concept')}</h2><svg viewBox="0 0 420 210" style="width:100%">${C.map((c, i) => { const x = 24 + i * bw, bh = c.stats.n / maxN * 160; return `<rect x="${x + 1}" y="${176 - bh}" width="${Math.max(bw - 3, 1)}" height="${bh}" rx="2" fill="${dc(c.dim)}" data-tip="${c.code} ${esc(cn(c))}: ${c.stats.n}"/><text x="${x + bw / 2}" y="196" text-anchor="middle" font-size="8.5" fill="var(--muted)">${c.code}</text>`; }).join('')}<line x1="24" x2="404" y1="${yLine}" y2="${yLine}" stroke="var(--orange)" stroke-dasharray="4 3"/><text x="404" y="${yLine - 4}" text-anchor="end" font-size="10" fill="var(--orange)">${CFG.minRecords} ${L('záznamů', 'records')}</text></svg><p class="small muted">${L(`Pod čarou je ${M.lowCount} z ${C.length} konceptů.`, `${M.lowCount} of ${C.length} concepts are below the line.`)}</p></div>
  </div>${warnList(M.warn)}`;
}
function viewRecords(m) {
  const AS_ = AREA_SHORT();
  m.innerHTML = `<h1>${L('Záznamy', 'Records')}</h1><p class="lede">${L(`Všech ${M.valid} validních Pulse Checků s komentáři. Filtrujte podle konceptu, oblasti nebo úrovně a hledejte v textu.`, `All ${M.valid} valid Pulse Checks with comments. Filter by concept, area or level and search the text. Comments are shown as entered.`)}</p>
  <div class="filters"><input id="rq" type="search" placeholder="${L('Hledat v komentářích, pracovišti, autorovi…', 'Search comments, workplace, author…')}" aria-label="${L('Hledat', 'Search')}"><select id="rc" aria-label="${L('Koncept', 'Concept')}"><option value="">${L('Všechny koncepty', 'All concepts')}</option>${C.map(c => `<option value="${c.code}">${c.code} ${esc(cn(c))}</option>`).join('')}</select>
  <select id="ra" aria-label="${L('Oblast', 'Area')}"><option value="">${L('Všechny oblasti', 'All areas')}</option>${AS_.map((a, k) => `<option value="${k}">${a}</option>`).join('')}<option value="-1">${L('Ostatní', 'Other')}</option></select>
  <select id="rm" aria-label="${L('Úroveň', 'Level')}"><option value="">${L('Jakákoli úroveň', 'Any level')}</option>${MATK.map(k => `<option value="${k}">${ml(k)}</option>`).join('')}</select>
  <label class="small"><input type="checkbox" id="rx"> ${L('jen s „Ne“ nebo skóre ≤ 2', 'only with “No” or score ≤ 2')}</label></div>
  <p class="small muted" id="rn"></p><div class="panel tblwrap" style="padding:0"><table class="tbl"><thead><tr><th>${L('Datum', 'Date')}</th><th>${L('Koncept', 'Concept')}</th><th>${L('Pracoviště', 'Workplace')}</th><th>${L('Odpovědi', 'Answers')}</th><th>${L('Úroveň', 'Level')}</th><th>${L('Silné stránky', 'Strengths')}</th><th>${L('Příležitosti / odchylky', 'Opportunities / deviations')}</th></tr></thead><tbody id="rb"></tbody></table></div>
  <div style="text-align:center;margin-top:14px"><button class="btn ghost" id="rmore" type="button">${L('Zobrazit dalších 50', 'Show 50 more')}</button></div>`;
  let lim = 50;
  const cell = x => x == null ? '<span class="muted">·</span>' : x === 'Ano' ? `<span style="color:var(--cyan);font-weight:700">${L('A', 'Y')}</span>` : x === 'Ne' ? '<span style="color:var(--orange);font-weight:700">N</span>' : `<span style="font-weight:700;color:${x <= 2 ? 'var(--orange)' : 'var(--ink)'}">${x}</span>`;
  const draw = () => {
    const q = $('#rq').value.toLowerCase(), c = $('#rc').value, a = $('#ra').value, mm = $('#rm').value, x = $('#rx').checked;
    const f = DATA.records.filter(r => (!c || r.c === c) && (a === '' || r.a === +a) && (!mm || r.m === mm) && (!x || r.s.some(v => v === 'Ne' || (typeof v === 'number' && v <= 2))) && (!q || [r.st, r.op, r.dv, r.l, r.au].join(' ').toLowerCase().includes(q)));
    $('#rn').textContent = `${f.length} ${L('záznamů', 'records')}`;
    $('#rb').innerHTML = f.slice(0, lim).map(r => `<tr><td style="white-space:nowrap">${esc(r.d)}</td><td><a href="#${r.c}"><b>${r.c}</b></a></td><td>${esc(r.l)}<div class="small muted">${esc(r.au)}</div></td><td style="white-space:nowrap;letter-spacing:.12em">${r.s.map(cell).join(' ')}</td><td>${r.m ? `<span class="mtag" style="background:${MATCOL[r.m] || 'var(--surface2)'};color:${r.m === 'Děláme to dobře' || !MATCOL[r.m] ? 'var(--ink)' : '#fff'}">${esc(ml(r.m))}</span>` : ''}</td><td>${esc(r.st)}</td><td>${esc(r.op)}${r.dv ? `<div class="small muted" style="margin-top:4px">${esc(r.dv)}</div>` : ''}</td></tr>`).join('') || `<tr><td colspan="7" class="muted">${L('Filtru neodpovídá žádný záznam. Zkuste méně omezení.', 'No record matches the filter. Try fewer conditions.')}</td></tr>`;
    $('#rmore').style.display = f.length > lim ? '' : 'none';
  };
  ['rq', 'rc', 'ra', 'rm', 'rx'].forEach(id => $('#' + id).oninput = () => { lim = 50; draw(); }); $('#rmore').onclick = () => { lim += 50; draw(); }; draw();
}
function ciScore() {
  const filled = C.filter(c => asM(c.code) != null && asD(c.code) != null);
  const avgM = filled.length ? filled.reduce((a, c) => a + asM(c.code), 0) / filled.length : null, avgD = filled.length ? filled.reduce((a, c) => a + asD(c.code), 0) / filled.length : null;
  const ci = (avgM != null && SQ != null && SQ !== '') ? (.4 * avgM / 5 * 100 + .4 * avgD / 5 * 100 + .2 * (+SQ)) : null;
  return { filled, avgM, avgD, ci };
}
window.CIApp.ciScore = ciScore;
function viewAssess(m) {
  const tour = AN && AN.tour ? AN.tour[lang] : [];
  const { filled, avgM, avgD, ci } = ciScore();
  m.innerHTML = `<h1>${L('Hodnocení assessora', 'Assessor scoring')}</h1><p class="lede">${L('Zadejte vlastní skóre Maturity a Deployment po assessmentu. Pavoučí graf v Přehledu zobrazí vaše hodnocení zeleně vedle sebehodnocení a hypotézy. Skóre zůstávají jen v tomto prohlížeči – před zavřením je exportujte.', 'Enter your own Maturity and Deployment scores after the assessment. The radar chart in the Overview shows them in green next to the self-assessment and the hypothesis. Scores stay in this browser only – export them before closing.')}</p>
  <div class="two" style="grid-template-columns:1.4fr 1fr">
   <div class="panel"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:6px"><h2 style="margin:0">${L('Skóre po konceptech', 'Scores by concept')}</h2><span class="small muted">${L(`${filled.length} z ${C.length} vyplněno`, `${filled.length} of ${C.length} completed`)}</span></div>
    <div class="asrow small muted" style="border:0"><span>${L('Koncept', 'Concept')}</span><span class="hy">${L('Hypotéza', 'Hypothesis')} M / D</span><span>Maturity</span><span>Deployment</span></div>
    ${C.map(c => `<div class="asrow"><a href="#${c.code}" style="color:var(--text);text-decoration:none"><i class="sw" style="background:${dc(c.dim)}"></i> <b>${c.code}</b> ${esc(cn(c))}</a><span class="hy small muted">${rng(c.M)} / ${rng(c.D)}</span>${sel(c.code, 'm', AS[c.code]?.m)}${sel(c.code, 'd', AS[c.code]?.d)}</div>`).join('')}
   </div>
   <div class="grid" style="align-content:start">
    <div class="flat"><h2>${L('CI skóre', 'CI score')}</h2><div class="ciscore">${ci == null ? '–' : Math.round(ci) + ' %'}</div>
     <p class="formula">${L('40 % Maturity + 40 % Deployment + 20 % SQCDPE (dle Frameworku)', '40 % Maturity + 40 % Deployment + 20 % SQCDPE (per the Framework)')}</p>
     <div class="metrics" style="margin:12px 0"><div><b>${fmt(avgM)}</b><span>Ø Maturity</span></div><div><b>${fmt(avgD)}</b><span>Ø Deployment</span></div></div>
     <label class="small">${L('SQCDPE skóre (%)', 'SQCDPE score (%)')} <input id="sq" type="number" min="0" max="100" step="1" value="${SQ ?? ''}" class="numin"></label>
     <p class="small muted">${filled.length < C.length ? L(`Skóre se počítá z vyplněných konceptů; pro finální výsledek vyplňte všech ${C.length}.`, `The score uses completed concepts; complete all ${C.length} for the final result.`) : L('Všechny koncepty vyplněny.', 'All concepts completed.')}</p>
     <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn" id="expPptx" type="button">${L('Export PPTX', 'Export PPTX')}</button><button class="btn ghost" id="exp" type="button">CSV</button><button class="btn ghost" id="expj" type="button">${L('Uložit skóre (JSON)', 'Save scores (JSON)')}</button><label class="btn ghost" style="position:relative">${L('Načíst skóre', 'Load scores')}<input type="file" id="imp" accept=".json" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label><button class="btn ghost" id="rst" type="button">${L('Vymazat', 'Clear')}</button></div></div>
    ${tour.length ? `<div class="panel"><h2>Shopfloor tour</h2>${tour.map((t, i) => `<label class="check ${CHK[i] ? 'done' : ''}"><input type="checkbox" data-ck="${i}" ${CHK[i] ? 'checked' : ''}><span><b>${esc(t[0])}</b><br><span class="small">${esc(t[1])}</span> <span class="small muted">(${esc(t[2])})</span></span></label>`).join('')}</div>` : ''}
   </div></div>`;
  bindAsEditors(m, () => viewAssessRefresh());
  $('#sq').onchange = e => { SQ = e.target.value === '' ? null : Math.max(0, Math.min(100, +e.target.value)); store.set('sqcdpe', SQ); viewAssessRefresh(); };
  m.querySelectorAll('[data-ck]').forEach(c => c.onchange = () => { CHK[c.dataset.ck] = c.checked; store.set('checks', CHK); c.closest('.check').classList.toggle('done', c.checked); });
  $('#expPptx').onclick = openExport;
  $('#exp').onclick = () => {
    const rows = [[L('Kód', 'Code'), L('Koncept', 'Concept'), 'n', L('Sebehodnocení', 'Self-assessment'), L('Hypotéza M', 'Hypothesis M'), L('Hypotéza D', 'Hypothesis D'), 'Assessor M', 'Assessor D']].concat(C.map(c => [c.code, cn(c), c.stats.n, fmt(c.stats.self), rng(c.M), rng(c.D), fmt(asM(c.code)), fmt(asD(c.code))]));
    rows.push([], ['SQCDPE %', SQ ?? ''], [L('CI skóre %', 'CI score %'), ci == null ? '' : Math.round(ci)]);
    download('CI_assessment_' + CFG.plant + '.csv', '﻿' + rows.map(r => r.map(x => `"${String(x ?? '').replace(/"/g, '""')}"`).join(lang === 'en' ? ',' : ';')).join('\n'), 'text/csv');
  };
  $('#expj').onclick = () => download('CI_assessment_' + CFG.plant + '.json', JSON.stringify({ assessor: AS, sqcdpe: SQ, checks: CHK, exported: new Date().toISOString() }, null, 1), 'application/json');
  $('#imp').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { try { const j = JSON.parse(t); AS = j.assessor || {}; SQ = j.sqcdpe ?? null; CHK = j.checks || {}; store.set('assessor', AS); store.set('sqcdpe', SQ); store.set('checks', CHK); viewAssessRefresh(); } catch (err) { alert(L('Soubor se nepodařilo načíst: nejde o export skóre z této aplikace.', 'The file could not be loaded: it is not a score export from this app.')); } }); };
  $('#rst').onclick = () => { if (confirm(L('Vymazat všechna zadaná skóre a zaškrtnutí?', 'Clear all entered scores and checkmarks?'))) { AS = {}; SQ = null; CHK = {}; store.set('assessor', AS); store.set('sqcdpe', null); store.set('checks', CHK); viewAssessRefresh(); } };
}
function viewAssessRefresh() { const y = scrollY; const m = $('#main'); m.innerHTML = ''; viewAssess(m); scrollTo(0, y); }
function download(name, content, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 200); }

/* ---------- PPTX export dialog ---------- */
function openExport() {
  const dlg = $('#exportdlg');
  const anyAs = C.some(c => asM(c.code) != null);
  dlg.innerHTML = `<form method="dialog" class="dlg">
    <h2>${L('Export prezentace PPTX', 'Export PPTX presentation')}</h2>
    <p class="small muted">${L('Prezentace v korporátním designu Knauf Insulation, s upravitelnými grafy. Jazyk podle aktuálního nastavení.', 'Presentation in Knauf Insulation corporate design, with editable charts. Language follows the current setting.')}</p>
    <fieldset><legend>${L('Jazyk', 'Language')}</legend><label><input type="radio" name="xl" value="cs" ${lang === 'cs' ? 'checked' : ''}> Čeština</label><label><input type="radio" name="xl" value="en" ${lang === 'en' ? 'checked' : ''}> English</label></fieldset>
    <fieldset><legend>${L('Obsah', 'Content')}</legend>
      <label><input type="checkbox" name="hyp" ${C.some(hasHyp) ? 'checked' : 'disabled'}> ${L('Pracovní hypotézy a zjištění', 'Working hypotheses and findings')}</label>
      <label><input type="checkbox" name="detail" checked> ${L('Příloha: jeden slide na každý koncept', 'Appendix: one slide per concept')}</label>
      <label><input type="checkbox" name="as" ${anyAs ? 'checked' : 'disabled'}> ${L('Skóre assessora a CI skóre', 'Assessor scores and CI score')}${anyAs ? '' : ` <span class="muted">(${L('nevyplněno', 'not entered')})</span>`}</label>
      <label><input type="checkbox" name="tour" ${AN && AN.tour ? 'checked' : 'disabled'}> Shopfloor tour</label>
    </fieldset>
    <p class="small muted">${L('Do prezentace nejdou jména autorů ani citace komentářů.', 'Author names and quoted comments are not included.')}</p>
    <div class="dlgbtns"><button class="btn ghost" value="cancel">${L('Zrušit', 'Cancel')}</button><button class="btn" value="ok" id="dogen">${L('Vytvořit PPTX', 'Create PPTX')}</button></div>
    <p id="genstatus" class="small" aria-live="polite"></p></form>`;
  dlg.showModal();
  $('#dogen').onclick = async e => {
    e.preventDefault();
    const f = dlg.querySelector('form');
    const opts = { lang: f.xl.value, hyp: f.hyp.checked, detail: f.detail.checked, assessor: f.as.checked, tour: f.tour.checked };
    $('#genstatus').textContent = L('Vytvářím prezentaci…', 'Building presentation…');
    try {
      const prev = lang; lang = opts.lang;
      const blob = await window.CIPptx.build(opts);
      lang = prev;
      download(`CI_Maturity_${CFG.plant}_${new Date().toISOString().slice(0, 10)}_${opts.lang.toUpperCase()}.pptx`, blob);
      dlg.close();
    } catch (err) { console.error(err); $('#genstatus').textContent = L('Export selhal: ', 'Export failed: ') + err.message; }
  };
}

/* ---------- start ---------- */
const savedAn = store.raw('analysis');
if (savedAn && !window.CI_ANALYSIS) { try { window.CI_ANALYSIS = JSON.parse(savedAn); } catch (e) { store.raw('analysis', null); } }
function loadPreload() {
  if (!window.CI_PRELOAD) return false;
  const d = CIParse.deserialize(JSON.stringify(window.CI_PRELOAD), rangeObj()); d.source = 'preload'; setData(d); return true;
}
const saved = store.raw('data');
let savedObj = null;
if (saved) { try { savedObj = CIParse.deserialize(saved, rangeObj()); savedObj.source = 'upload'; } catch (e) { store.raw('data', null); } }
if (window.CI_PRELOAD && (!savedObj || (savedObj.saved || '') < (window.CI_PRELOAD.saved || ''))) { if (savedObj) store.raw('data', null); loadPreload(); }
else if (savedObj) setData(savedObj);
chrome(); route();
})();
