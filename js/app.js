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
{ const ib = store.get('inclBin', null); if (ib !== null) CFG.includeBinary = ib; }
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
  refreshTargets();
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
    <label class="bintog"><input type="checkbox" id="inclBin" ${CFG.includeBinary !== false ? 'checked' : ''}> ${L('Zahrnout převedené Ano/Ne', 'Include converted Yes/No')}</label>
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
    $('#inclBin').onchange = e => { CFG.includeBinary = e.target.checked; store.set('inclBin', CFG.includeBinary); rebuild(); chrome(); route(); };
    $('#period').onchange = e => setR(e.target.value === 'custom' ? { p: 'custom', from: RANGE.from || M.firstAll, to: RANGE.to || M.lastAll } : { p: e.target.value });
    if ($('#rfrom')) { const upd = () => setR({ p: 'custom', from: $('#rfrom').value, to: $('#rto').value }); $('#rfrom').onchange = upd; $('#rto').onchange = upd; }
    if ($('#btnPre')) $('#btnPre').onclick = () => { store.raw('data', null); loadPreload(); chrome(); route(); };
    $('#btnPptx').onclick = openExport;
    $('#btnLoad').onclick = () => { location.hash = 'nahrat'; };
    if ($('#btnForget')) $('#btnForget').onclick = () => { if (confirm(L('Odstranit načtená data z tohoto prohlížeče? Zadaná skóre assessora zůstanou.', 'Remove the loaded data from this browser? Assessor scores are kept.'))) { store.raw('data', null); DATA = null; if (window.CI_PRELOAD) loadPreload(); chrome(); location.hash = DATA ? 'prehled' : 'nahrat'; route(); } };
  }
  $('#srcnote').textContent = L('Data se zpracují jen v tomto prohlížeči a nikam se neodesílají. Cíle a skóre z Pulse Checkingu nejsou výsledkem CI Assessmentu.', 'Data is processed in this browser only and never sent anywhere. Targets and Pulse Checking scores are not a CI Assessment result.');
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
  if (DATA && rangeObj() && v !== 'nahrat') { rb.hidden = false; rb.innerHTML = `<span><b>${L('Období', 'Period')}:</b> ${rangeLabel()}</span><span class="muted">${M.valid} ${L('z', 'of')} ${M.validAll} ${L('validních záznamů', 'valid records')}${AN ? ' · ' + L('zjištění (texty) platí pro celé období', 'findings (texts) refer to the full period') : ''}</span><button class="linkbtn" id="rbAll" type="button">${L('Zobrazit celé období', 'Show all time')}</button>`; $('#rbAll').onclick = () => { RANGE = { p: 'all' }; store.set('range', RANGE); rebuild(); chrome(); route(); }; }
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
        <li>${window.CI_ANALYSIS ? L(`Zjištění ke konceptům pocházejí z analýzy CI k ${dateFmt(window.CI_ANALYSIS.date)}. Při novějších datech se čísla přepočítají, texty zůstanou.`, `Concept findings come from the CI analysis of ${dateFmt(window.CI_ANALYSIS.date)}. With newer data the numbers update, the texts stay.`) : L('Bez analytické vrstvy aplikace ukazuje jen vypočtená data – bez zjištění ke konceptům.', 'Without the analysis layer the app shows computed data only – no concept findings.')}</li></ul></div>
    </div>
    <div class="flat anbox">
      <h3>${L('Analytická vrstva CI (volitelné)', 'CI analysis layer (optional)')}</h3>
      <p class="small">${L('Soukromý soubor JSON se zjištěními ke konceptům, shopfloor tour a anglickými překlady. Není součástí veřejné aplikace – nahrajte ho jen na svém počítači. Uloží se v tomto prohlížeči.', 'A private JSON file with concept findings, the shopfloor tour and English translations. It is not part of the public app – load it only on your own computer. It is kept in this browser.')}</p>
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
  if (!AN) return `<div class="note small">${L('Zobrazují se jen vypočtená data. Zjištění ke konceptům doplníte nahráním analytické vrstvy (JSON) v části', 'Computed data only. Add concept findings by loading the analysis layer (JSON) under')} <a href="#nahrat">${L('Nahrát data', 'Load data')}</a>.</div>`;
  if (AN.basedOn === M.validAll) return '';
  return `<div class="note small">${L(`Zjištění (texty) vycházejí z analýzy CI k ${dateFmt(AN.date)} (${AN.basedOn} záznamů). Nahraná data mají ${M.validAll} validních záznamů – čísla, grafy a plnění cílů jsou aktuální, texty mohou být zastaralé.`, `Findings (texts) come from the CI analysis of ${dateFmt(AN.date)} (${AN.basedOn} records). The loaded data has ${M.validAll} valid records – numbers, charts and target attainment are current, texts may be outdated.`)}</div>`;
}

/* ---------- cíle a procenta ---------- */
/* Cíle: z analytické vrstvy (soukromý JSON), jinak z config.js */
let TG = {}, TNEXT = null, TCUR = null, CTG = {};
function refreshTargets() {
  const A = window.CI_ANALYSIS;
  TG = (A && A.targets) || CFG.targets || {}; CTG = (A && A.conceptTargets) || CFG.conceptTargets || {};
  const TY = Object.keys(TG).sort(); TNEXT = TY[TY.length - 1] || null; TCUR = TY.length > 1 ? TY[TY.length - 2] : null;
}
const target = (y, code) => { if (!y) return null; const o = CTG[code]; return o && o[y] != null ? o[y] : TG[y]; };
/* procenta se zaokrouhlují na celé číslo; stav i rozdíl k cíli se počítají ze zobrazené hodnoty */
const pc = v => v == null || isNaN(v) ? null : Math.round(v / 5 * 100);
const fp = v => v == null || isNaN(v) ? '–' : Math.round(pc(v)) + ' %';
const fpp = p => p == null ? '–' : Math.round(p) + ' %';
const dpp = d => { if (d == null || isNaN(d)) return '–'; return (d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(Math.round(d)) + L(' p. b.', ' pp'); };
const stOf = (v, code) => v == null ? 'none' : !TNEXT ? 'na' : pc(v) >= target(TNEXT, code) ? 'ok' : (TCUR && pc(v) >= target(TCUR, code)) ? 'mid' : 'low';
const stc = c => stOf(c.stats.self, c.code);
const STC = { ok: 'var(--green-d)', mid: 'var(--yellow-d)', low: 'var(--orange)', none: 'var(--muted)', na: 'var(--cyan)' };
const stLabel = st => ({ ok: L(`splňuje cíl ${TNEXT}`, `meets ${TNEXT} target`), mid: L(`splňuje cíl ${TCUR}, ne ${TNEXT}`, `meets ${TCUR}, not ${TNEXT}`), low: L(`pod cílem ${TCUR || TNEXT}`, `below ${TCUR || TNEXT} target`), none: L('bez číselného hodnocení', 'no numeric scores'), na: L('cíl není nastaven', 'no target set') }[st]);

/* ---------- radar ---------- */
let radarState = { layers: { self: true, tgt: true, as: true } };
function radar() {
  const S = 620, cx = S / 2, cy = S / 2, R = 250, n = C.length;
  const ang = i => -Math.PI / 2 + i * 2 * Math.PI / n;
  const pt = (i, p) => [cx + Math.cos(ang(i)) * R * (p || 0) / 100, cy + Math.sin(ang(i)) * R * (p || 0) / 100];
  const poly = arr => arr.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ') + 'Z';
  let g = '';
  for (let r = 20; r <= 100; r += 20) g += `<circle cx="${cx}" cy="${cy}" r="${R * r / 100}" fill="none" stroke="var(--line)" stroke-width="${r === 100 ? 1.2 : .8}"/><text x="${cx + 3}" y="${cy - R * r / 100 + 11}" font-size="10" fill="var(--muted)">${r} %</text>`;
  C.forEach((c, i) => { const [x, y] = pt(i, 100); g += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="var(--line)" stroke-width=".8"/>`; });
  [...new Set(C.map(c => c.dim))].forEach(d => {
    const idx = C.map((c, i) => c.dim === d ? i : -1).filter(i => i >= 0); const a0 = ang(idx[0]) - Math.PI / n * .85, a1 = ang(idx[idx.length - 1]) + Math.PI / n * .85; const rr = R + 14;
    const p0 = [cx + Math.cos(a0) * rr, cy + Math.sin(a0) * rr], p1 = [cx + Math.cos(a1) * rr, cy + Math.sin(a1) * rr];
    g += `<path d="M${p0[0]} ${p0[1]} A${rr} ${rr} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p1[0]} ${p1[1]}" fill="none" stroke="${dc(d)}" stroke-width="5" stroke-linecap="round"/>`;
  });
  const Ly = radarState.layers;
  const sp = C.map((c, i) => pt(i, pc(c.stats.self)));
  if (Ly.self && C.every(c => c.stats.self != null)) g += `<path d="${poly(sp)}" fill="var(--cyan)" fill-opacity=".10" stroke="none"/>`;
  if (Ly.tgt) {
    if (TCUR) g += `<path d="${poly(C.map((c, i) => pt(i, target(TCUR, c.code))))}" fill="none" stroke="var(--muted)" stroke-width="1.4" stroke-dasharray="2 4"/>`;
    if (TNEXT) g += `<path d="${poly(C.map((c, i) => pt(i, target(TNEXT, c.code))))}" fill="none" stroke="var(--ink)" stroke-width="1.8" stroke-dasharray="7 5"/>`;
  }
  if (Ly.self) {
    const segs = []; let cur = [];
    C.forEach((c, i) => { if (c.stats.self != null) cur.push(sp[i]); else { if (cur.length) segs.push(cur); cur = []; } });
    if (cur.length) { if (C[0].stats.self != null && segs.length && C[C.length - 1].stats.self != null) segs[0] = cur.concat(segs[0]); else segs.push(cur); }
    if (C.every(c => c.stats.self != null)) g += `<path d="${poly(sp)}" fill="none" stroke="var(--cyan)" stroke-width="2.6" stroke-linejoin="round"/>`;
    else segs.forEach(sg => { if (sg.length > 1) g += `<path d="${sg.map((p, k) => (k ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="var(--cyan)" stroke-width="2.6" stroke-linejoin="round"/>`; });
    sp.forEach((p, i) => { if (C[i].stats.self != null) g += `<circle cx="${p[0]}" cy="${p[1]}" r="4.2" fill="${STC[stc(C[i])]}" stroke="var(--bg)" stroke-width="1.2"/>`; });
  }
  const asv = C.map(c => pc(asM(c.code)));
  if (Ly.as && asv.some(v => v != null)) {
    const ap = C.map((c, i) => pt(i, asv[i]));
    g += `<path d="${poly(ap)}" fill="var(--green)" fill-opacity=".15" stroke="var(--green-d)" stroke-width="2.2" stroke-dasharray="${asv.every(v => v != null) ? '0' : '5 3'}"/>`;
    ap.forEach((p, i) => { if (asv[i] != null) g += `<circle cx="${p[0]}" cy="${p[1]}" r="3.2" fill="var(--green-d)"/>`; });
  }
  C.forEach((c, i) => {
    const a = ang(i), rl = R + 32, x = cx + Math.cos(a) * rl, y = cy + Math.sin(a) * rl;
    const none = !c.stats.n, st = stc(c), noS = st === 'none';
    const t = `<b>${c.code} ${esc(cn(c))}</b><br>${L('Sebehodnocení', 'Self-assessment')}: ${noS ? L('bez číselného hodnocení', 'no numeric scores') : `<b>${fp(c.stats.self)}</b> (${nTxt(c.stats)})`}${TNEXT ? `<br>${L('Cíl', 'Target')} ${TNEXT}: ${fpp(target(TNEXT, c.code))}${noS ? '' : ' · ' + dpp(pc(c.stats.self) - target(TNEXT, c.code))}` : ''}${TCUR ? `<br>${L('Cíl', 'Target')} ${TCUR}: ${fpp(target(TCUR, c.code))}` : ''}${asM(c.code) != null ? `<br>Assessor M ${fmt(asM(c.code))} / D ${fmt(asD(c.code))}` : ''}<br>n = ${c.stats.n}${none ? ' – ' + L('v období bez dat', 'no data in period') : ''}`;
    const strk = st === 'low' ? 'var(--orange)' : st === 'mid' ? 'var(--yellow-d)' : 'var(--line)';
    g += `<g data-tip="${esc(t)}" style="cursor:pointer" tabindex="0" role="link" aria-label="${c.code} ${esc(cn(c))}" data-go="${c.code}"><circle cx="${x}" cy="${y}" r="15" fill="${noS ? 'var(--surface2)' : 'var(--bg)'}" stroke="${strk}" stroke-width="${st === 'low' || st === 'mid' ? 2 : 1}"/><text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="11.5" font-weight="700" fill="${noS ? 'var(--muted)' : 'var(--ink)'}" ${none ? 'text-decoration="line-through"' : ''}>${c.code}</text></g>`;
  });
  return `<svg viewBox="-10 -10 ${S + 20} ${S + 20}" role="img" aria-label="${L('Pavoučí graf sebehodnocení konceptů proti cílům', 'Radar chart of concept self-assessment against targets')}">${g}</svg>`;
}
function radarBlock() {
  const Ly = radarState.layers;
  return `<div class="toggles" id="rtog">
   <button class="chip" data-l="self" aria-pressed="${Ly.self}"><i class="lg-dot" style="background:var(--cyan)"></i>${L('Sebehodnocení', 'Self-assessment')}</button>
   ${TNEXT ? `<button class="chip" data-l="tgt" aria-pressed="${Ly.tgt}"><i class="lg-line"></i>${L('Cíle', 'Targets')} ${[TCUR, TNEXT].filter(Boolean).join(' / ')}</button>` : ''}
   <button class="chip" data-l="as" aria-pressed="${Ly.as}"><i class="lg-dot" style="background:var(--green-d)"></i>Assessor</button>
  </div><div class="radarwrap" id="radar">${radar()}</div>
  <div class="legend small" style="justify-content:center;margin-top:6px">${TNEXT ? `<span><i class="lg-line"></i>${L('cíl', 'target')} ${TNEXT} (${fpp(TG[TNEXT])})</span>` : ''}${TCUR ? `<span><i class="lg-line cur"></i>${L('cíl', 'target')} ${TCUR} (${fpp(TG[TCUR])})</span>` : ''}${TNEXT ? `<span><i class="lg-dot" style="background:var(--green-d)"></i>${L('splňuje', 'meets')} ${TNEXT}</span>${TCUR ? `<span><i class="lg-dot" style="background:var(--yellow-d)"></i>${L('splňuje jen', 'meets only')} ${TCUR}</span>` : ''}<span><i class="lg-dot" style="background:var(--orange)"></i>${L('pod cílem', 'below target')}</span>` : `<span class="muted">${L('Cíle nejsou nastavené – doplní je analytická vrstva (JSON) nebo config.js.', 'No targets set – add them via the analysis layer (JSON) or config.js.')}</span>`}</div>
  <div class="legend small" style="justify-content:center;margin-top:4px">${Object.entries(DIMN()).map(([k, v]) => `<span><i class="sw" style="background:${dc(k)}"></i>${v}</span>`).join('')}</div>
  <p class="small muted" style="text-align:center;margin:6px 0 0">${L(`Sebehodnocení = průměr kontrolních otázek 0–5 v %${M.includeBinary && M.selfNbin ? '; starší Ano/Ne převedeno (' + bmTxt() + ')' : ''}. Šedý kód = bez skóre (přeškrtnutý = bez záznamů). Klikněte na kód pro detail.`, `Self-assessment = mean of check questions 0–5 as %${M.includeBinary && M.selfNbin ? '; older Yes/No converted (' + bmTxt() + ')' : ''}. Grey code = no score (struck through = no records). Click a code for detail.`)}</p>`;
}
function bindRadar(scope) {
  scope.querySelector('#rtog').onclick = e => {
    const b = e.target.closest('[data-l]');
    if (b) { radarState.layers[b.dataset.l] = !radarState.layers[b.dataset.l]; scope.querySelector('#rblock').innerHTML = radarBlock(); bindRadar(scope); }
  };
  const r = scope.querySelector('#radar');
  r.onclick = e => { const g = e.target.closest('[data-go]'); if (g) location.hash = g.dataset.go; };
  r.onkeydown = e => { const g = e.target.closest('[data-go]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); location.hash = g.dataset.go; } };
}
function scaleHTML(c) {
  let h = '<div class="scale"><div class="track"></div>';
  for (let i = 0; i <= 100; i += 20) h += `<div class="tick" style="left:${i}%"></div>`;
  if (TCUR) h += `<div class="tmark cur" style="left:${target(TCUR, c.code)}%" data-tip="${L('Cíl', 'Target')} ${TCUR}: ${fpp(target(TCUR, c.code))}"></div>`;
  if (TNEXT) h += `<div class="tmark" style="left:${target(TNEXT, c.code)}%" data-tip="${L('Cíl', 'Target')} ${TNEXT}: ${fpp(target(TNEXT, c.code))}"></div>`;
  if (c.stats.self != null) h += `<div class="dot self" style="left:${pc(c.stats.self)}%;background:${STC[stc(c)]}" data-tip="${L('Sebehodnocení', 'Self-assessment')} ${fp(c.stats.self)} (${nTxt(c.stats)}) – ${stLabel(stc(c))}"></div>`;
  if (asM(c.code) != null) h += `<div class="dot as" style="left:${pc(asM(c.code))}%" data-tip="Assessor M ${fmt(asM(c.code))} (${fp(asM(c.code))})"></div>`;
  return h + '</div>';
}
const axis = cols => `<div class="scaleaxis" aria-hidden="true" ${cols ? `style="grid-template-columns:${cols}"` : ''}><div></div><div class="ax">${[0, 20, 40, 60, 80, 100].map(i => `<span style="left:${i}%">${i} %</span>`).join('')}</div><div></div></div>`;
function ladder() {
  let h = axis() + '<div class="ladder">'; const D = DIMN();
  [...new Set(C.map(c => c.dim))].forEach(d => {
    h += `<div class="dim"><h3><i class="sw" style="background:${dc(d)}"></i>${d} ${D[d] || ''}</h3>`;
    C.filter(c => c.dim === d).forEach(c => { const st = stc(c); h += `<div class="lrow" role="link" tabindex="0" data-go="${c.code}"><div class="nm"><code>${c.code}</code>${esc(cn(c))}</div>${scaleHTML(c)}<div class="ev" style="color:${STC[st]};font-weight:${st === 'none' ? 400 : 700}">${st === 'none' ? '–' : fp(c.stats.self)}<span class="muted" style="font-weight:400"> n=${c.stats.selfN}</span></div></div>`; });
    h += '</div>';
  });
  return h + '</div>';
}
function bindGo(scope) { scope.querySelectorAll('[data-go]').forEach(el => { if (el.closest('#radar')) return; el.onclick = () => location.hash = el.dataset.go; el.onkeydown = e => { if (e.key === 'Enter') location.hash = el.dataset.go; }; }); }
const legend3 = () => `<span><i class="lg-dot" style="background:var(--cyan)"></i>${L('Sebehodnocení', 'Self-assessment')}</span>${TNEXT ? `<span><i class="lg-tick"></i>${L('cíl', 'target')} ${TNEXT}</span>` : ''}${TCUR ? `<span><i class="lg-tick cur"></i>${L('cíl', 'target')} ${TCUR}</span>` : ''}<span><i class="lg-dot" style="background:var(--green-d)"></i>Assessor</span>`;
function areaGap() {
  const mg = M.areaSelf[MGMT];
  const others = M.areaSelf.map((a, k) => ({ ...a, k })).filter(a => a.k !== MGMT && a.mean != null && a.n >= 5).sort((a, b) => a.mean - b.mean);
  return mg && mg.mean != null && others.length ? { mg: mg.mean, low: others[0].mean, lowName: AREA_SHORT()[others[0].k] } : null;
}
const scored = () => C.filter(c => c.stats.self != null);
const bmTxt = () => { const b = M.binaryMap || CFG.binaryMap || {}; return `${L('Ano', 'Yes')} = ${fmt(b['Ano'])}, ${L('Ne', 'No')} = ${fmt(b['Ne'])}`; };
function scoreBasis() {
  if (M.selfMean == null) return L(`V tomto období nejsou záznamy, ze kterých by šlo skóre spočítat. Slovní popisek zralosti: ${fp(M.labelMean)}.`, `No records in this period to calculate the score from. Verbal maturity label: ${fp(M.labelMean)}.`);
  const base = L(`Skóre = průměr kontrolních otázek na škále 0–5 v % (5 = 100 %) z ${M.selfN} záznamů`, `Score = mean of check questions on the 0–5 scale as % (5 = 100 %) from ${M.selfN} records`);
  if (M.includeBinary && M.selfNbin) return base + L(`: ${M.selfNnum} s číselným hodnocením a ${M.selfNbin} starších Ano/Ne převedených na škálu (${bmTxt()}, kalibrace podle číselných odpovědí). Slovní popisek zralosti pro srovnání: ${fp(M.labelMean)}.`, `: ${M.selfNnum} with numeric scores and ${M.selfNbin} older Yes/No converted to the scale (${bmTxt()}, calibrated on numeric answers). Verbal maturity label for comparison: ${fp(M.labelMean)}.`);
  return base + L(` s číselným hodnocením${M.firstNum ? ' od ' + dateFmt(M.firstNum) : ''}; starší záznamy Ano/Ne nejsou zahrnuté. Slovní popisek zralosti pro srovnání: ${fp(M.labelMean)}.`, ` with numeric scores${M.firstNum ? ' since ' + dateFmt(M.firstNum) : ''}; older Yes/No records not included. Verbal maturity label for comparison: ${fp(M.labelMean)}.`);
}
const nTxt = st => st.selfNbin ? `n=${st.selfN}: ${st.selfNnum} ${L('číselně', 'numeric')} + ${st.selfNbin} ${L('z Ano/Ne', 'from Y/N')}` : `n=${st.selfN}`;
window.CIApp = { get: () => ({ scoreBasis, nTxt, rangeLabel, ranged: !!rangeObj(), DATA, C, M, AN, AS, SQ, CHK, asM, asD, areaGap, lang, L, fmt, rng, cn, cl, qt, ev, ml, dateFmt, DIMN, AREA_SHORT, TG, TNEXT, TCUR, target, pc, fp, fpp, dpp, stc, stLabel }) };

/* ---------- views ---------- */
function viewOverview(m) {
  const gap = areaGap(), sc = scored();
  const sp = pc(M.selfMean);
  const below = sc.filter(c => stc(c) !== 'ok');
  const facts = [];
  if (TNEXT && sc.length) facts.push([`${below.length} / ${sc.length}`, L(`konceptů s daty je pod cílem ${TNEXT}${below.length ? ': ' + below.map(c => c.code).join(', ') : ''}`, `concepts with data are below the ${TNEXT} target${below.length ? ': ' + below.map(c => c.code).join(', ') : ''}`)]);
  if (M.noScore) facts.push([`${M.noScore} / ${C.length}`, L(`konceptů nemá žádné číselné hodnocení, dalších ${M.thinScore} jen 1–2 záznamy`, `concepts have no numeric scores at all, another ${M.thinScore} only 1–2 records`)]);
  if (M.yes != null) facts.push([`${M.yes} %`, (M.includeBinary ? L(`odpovědí „Ano“ u starších záznamů Ano/Ne (převedeno do skóre) – stropový efekt`, `“Yes” answers in older Yes/No records (converted into the score) – ceiling effect`) : L(`odpovědí „Ano“ u starších záznamů Ano/Ne (mimo skóre)`, `“Yes” answers in older Yes/No records (not in score)`))]);
  facts.push([`${M.best}×`, L(`„Jsme v tom nejlepší v Knauf“, ${M.bestEmpty}× bez jediné konkrétní příležitosti`, `“Best in Knauf”, ${M.bestEmpty}× without a single concrete opportunity`)]);
  if (gap) facts.push([`${fp(gap.mg)} / ${fp(gap.low)}`, L(`sebehodnocení vedení vs. ${gap.lowName}`, `self-assessment of management vs. ${gap.lowName}`)]);
  facts.push([`${Math.round(M.top6 / M.valid * 100)} %`, L('záznamů od 6 autorů', 'of records from 6 authors')]);
  const sig = AN && AN.signals ? AN.signals[lang] : null;
  const tbox = (y, cls) => { const t = TG[y]; const ok = sp != null && sp >= t; return `<div class="tbox ${cls}"><span>${L('Cíl', 'Target')} ${y}</span><b>${fpp(t)}</b>${sp != null ? `<em style="color:${ok ? 'var(--green-d)' : 'var(--orange)'}">${ok ? '✓ ' : ''}${dpp(sp - t)}</em>` : ''}</div>`; };
  m.innerHTML = `<h1>${L('Kde stojíme proti cílům CI', 'Where we stand against CI targets')}</h1>
  <p class="lede">${L(`${M.valid} Pulse Checků ${CFG.plantFrom || 'z ' + CFG.plant}, ${dateFmt(M.first)} – ${dateFmt(M.last)}, promítnutých do ${C.length} konceptů CI Assessment Frameworku. Sebehodnocení z kontrolních otázek v % proti cílům ${[TCUR, TNEXT].filter(Boolean).join(' a ')}.`, `${M.valid} Pulse Checks from ${CFG.plant}, ${dateFmt(M.first)} – ${dateFmt(M.last)}, mapped to the ${C.length} concepts of the CI Assessment Framework. Self-assessment from check questions in % against the ${[TCUR, TNEXT].filter(Boolean).join(' and ')} targets.`)}</p>
  ${staleBanner()}
  <div class="hero fadein">
    <div class="panel" id="rblock">${radarBlock()}</div>
    <div class="grid">
      <div class="flat gap">
        <h2>${L('Plnění cíle', 'Target attainment')}</h2>
        <div class="gapnums"><div class="n self">${fpp(sp)}<span class="lbl">${L('sebehodnocení (kontrolní otázky)', 'self-assessment (check questions)')}</span></div></div>
        <div class="tboxes">${TCUR ? tbox(TCUR, 'cur') : ''}${TNEXT ? tbox(TNEXT, '') : ''}</div>
        <p class="small muted" style="margin:10px 0 0">${scoreBasis()}</p>
        <ul class="facts">${facts.map(f => `<li><b>${f[0]}</b><span>${f[1]}</span></li>`).join('')}</ul>
      </div>
      ${sig ? `<div class="panel"><h3>${L('Co z dat vyplývá nejsilněji', 'Strongest signals in the data')}</h3><p class="small muted" style="margin-top:-4px">${L('Analýza CI k', 'CI analysis of')} ${dateFmt(AN.date)}</p><ul class="list" style="--lc:var(--orange)">${sig.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
    </div>
  </div>
  <div class="panel" style="margin-top:24px">
    <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;align-items:baseline;margin-bottom:14px"><h2 style="margin:0">${L('Plnění cíle podle konceptů', 'Target attainment by concept')}</h2>
    <div class="legend">${legend3()}<span>${L('vpravo skóre a počet číselných záznamů', 'right: score and number of numeric records')}</span></div></div>
    ${ladder()}
  </div>`;
  bindRadar(m); bindGo(m);
}
function viewConcepts(m) {
  m.innerHTML = `<h1>${L('Koncepty', 'Concepts')}</h1><p class="lede">${L('Otevřete kartu pro výsledky kontrolních otázek, zjištění a body k ověření.', 'Open a card for check-question results, findings and points to verify.')}</p>
  <div class="filters"><input id="cq" type="search" placeholder="${L('Hledat koncept…', 'Search concepts…')}" aria-label="${L('Hledat koncept', 'Search concepts')}"><select id="cd" aria-label="${L('Dimenze', 'Dimension')}"><option value="">${L('Všechny dimenze', 'All dimensions')}</option>${Object.entries(DIMN()).map(([k, v]) => `<option value="${k}">${k} ${v}</option>`).join('')}</select>
  <select id="ce" aria-label="${L('Plnění cíle', 'Target status')}"><option value="">${L('Jakékoli plnění cíle', 'Any target status')}</option>${['ok', 'mid', 'low', 'none'].map(s => `<option value="${s}">${stLabel(s)}</option>`).join('')}</select></div>
  <div class="cgrid" id="cg"></div>`;
  const draw = () => {
    const q = $('#cq').value.toLowerCase(), d = $('#cd').value, e = $('#ce').value;
    $('#cg').innerHTML = C.filter(c => (!d || c.dim == d) && (!e || stc(c) === e) && (!q || (c.code + ' ' + c.name + ' ' + c.nameEn).toLowerCase().includes(q))).map(c => { const st = stc(c); return `<button class="ccard" style="--dc:${dc(c.dim)}" data-go="${c.code}">
      <div class="t"><code>${c.code}</code>${esc(cn(c))}</div>${scaleHTML(c)}
      <div class="m"><span>${st === 'none' ? '' : `<b style="color:${STC[st]};font-size:14px">${fp(c.stats.self)}</b> · `}n = ${c.stats.selfN}/${c.stats.n}</span><span class="ev-badge ${st === 'low' || st === 'mid' ? 'low' : ''}">${stLabel(st)}</span></div></button>`; }).join('') || `<p class="muted">${L('Filtru neodpovídá žádný koncept. Zkuste zrušit některé omezení.', 'No concept matches the filter. Try removing a condition.')}</p>`;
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
   <div><b>${s.yes != null ? s.yes + ' %' : '–'}</b><span>${L('„Ano“ (binární)', '“Yes” (binary)')}</span></div><div><b>${fp(s.label)}</b><span>${L('slovní popisek', 'verbal label')}</span></div>
   <div><b style="color:${STC[stc(c)]}">${fp(s.self)}</b><span>${L('sebehodnocení', 'self-assessment')} (${nTxt(s)})</span></div>
   ${TNEXT ? `<div><b>${fpp(target(TNEXT, c.code))}</b><span>${L('cíl', 'target')} ${TNEXT}</span></div><div><b style="color:${STC[stc(c)]}">${s.self != null ? dpp(pc(s.self) - target(TNEXT, c.code)) : '–'}</b><span>${L('rozdíl k cíli', 'gap to target')} ${TNEXT}</span></div>` : ''}
   <div><b style="color:${STC[stc(c)]};font-size:15px">${stLabel(stc(c))}</b><span>${L('stav', 'status')}</span></div>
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
     ${M.areaSelf.map((a, k) => { const st = stOf(a.mean, ''); return `<div class="hbar"><span>${AS_[k]}</span><div class="bar">${TNEXT ? `<em class="tline" style="left:${TG[TNEXT]}%"></em>` : ''}<i style="width:${pc(a.mean) || 0}%;background:${STC[st]}"></i></div><span><b>${fp(a.mean)}</b> <span class="muted small">n=${a.n}${a.nAll !== a.n ? '/' + a.nAll : ''}</span></span></div>`; }).join('')}
     <p class="small muted">${L(`Sebehodnocení z kontrolních otázek v %; svislá čára = cíl ${TNEXT}. n = záznamy ve skóre / všechny záznamy oblasti. Oblasti s méně než 5 záznamy berte s rezervou.`, `Self-assessment from check questions in %; vertical line = ${TNEXT} target. n = records in the score / all records in the area. Treat areas with fewer than 5 records with caution.`)}</p></div>
    ${gap ? `<div class="note"><b>${L('Zjištění', 'Finding')}:</b> ${AN && AN.areaNote ? esc(AN.areaNote[lang]) : ''} ${L(`Vedení se hodnotí ${fp(gap.mg)}, ${gap.lowName} ${fp(gap.low)}.`, `Management rates itself ${fp(gap.mg)}, ${gap.lowName} ${fp(gap.low)}.`)}</div>` : ''}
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
  const W = 420, H = 170, lo = 50, hiV = 90;
  const xs = i => tr.length > 1 ? 40 + i * (W - 80) / (tr.length - 1) : W / 2, ys = v => H - ((Math.min(Math.max(v, lo), hiV) - lo) / (hiV - lo)) * H + 10;
  const pathOf = key => { let d = '', pen = false; tr.forEach((t, i) => { if (t[key] == null) { pen = false; return; } d += (pen ? 'L' : 'M') + xs(i) + ' ' + ys(pc(t[key])); pen = true; }); return d; };
  const line = tr.length ? `<svg viewBox="0 0 ${W} ${H + 40}" style="width:100%">${[50, 60, 70, 80, 90].map(v => `<line x1="34" x2="${W - 20}" y1="${ys(v)}" y2="${ys(v)}" stroke="var(--line)" stroke-width=".7"/><text x="28" y="${ys(v) + 4}" text-anchor="end" font-size="10.5" fill="var(--muted)">${v} %</text>`).join('')}
   ${[[TCUR, 'var(--muted)', '2 4'], [TNEXT, 'var(--ink)', '7 5']].filter(x => x[0]).map(([y, col, da]) => `<line x1="34" x2="${W - 20}" y1="${ys(TG[y])}" y2="${ys(TG[y])}" stroke="${col}" stroke-width="1.4" stroke-dasharray="${da}"/>`).join('')}
   <path d="${pathOf('label')}" fill="none" stroke="var(--muted)" stroke-width="1.8" stroke-dasharray="5 4"/>
   ${tr.map((t, i) => t.label == null ? '' : `<circle cx="${xs(i)}" cy="${ys(pc(t.label))}" r="3.5" fill="var(--muted)" data-tip="${t.h} – ${L('popisek', 'label')}: ${fp(t.label)} (n=${t.nl})"/>`).join('')}
   <path d="${pathOf('mean')}" fill="none" stroke="var(--cyan)" stroke-width="2.8"/>
   ${tr.map((t, i) => (t.mean == null ? '' : `<circle cx="${xs(i)}" cy="${ys(pc(t.mean))}" r="5" fill="${t.nNum ? 'var(--cyan)' : 'var(--bg)'}" stroke="var(--cyan)" stroke-width="2" data-tip="${t.h} – ${L('skóre', 'score')}: ${fp(t.mean)} (n=${t.n}${t.n - t.nNum ? ', ' + (t.n - t.nNum) + ' ' + L('převedeno z Ano/Ne', 'converted from Y/N') : ''})"/><text x="${xs(i)}" y="${ys(pc(t.mean)) - 11}" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--ink)">${fp(t.mean)}</text>`) + `<text x="${xs(i)}" y="${H + 32}" text-anchor="middle" font-size="11" fill="var(--muted)">${t.h}</text>`).join('')}
  </svg><div class="legend small"><span><i class="lg-dot" style="background:var(--cyan)"></i>${L('Skóre v % (číselné odpovědi)', 'Score in % (numeric answers)')}</span>${M.includeBinary && M.selfNbin ? `<span><i class="lg-dot" style="background:var(--bg);border:2px solid var(--cyan);box-sizing:border-box"></i>${L('jen převedené Ano/Ne', 'converted Yes/No only')}</span>` : ''}<span><i class="lg-dot" style="background:var(--muted)"></i>${L('Slovní popisek (pro srovnání)', 'Verbal label (for comparison)')}</span>${TNEXT ? `<span><i class="lg-line"></i>${L('cíl', 'target')} ${TNEXT} (${TG[TNEXT]} %)</span>` : ''}${TCUR ? `<span><i class="lg-line cur"></i>${L('cíl', 'target')} ${TCUR} (${TG[TCUR]} %)</span>` : ''}</div>` : '';
  const SH = lang === 'en' ? { 'Fáze učení': 'Learning', 'Děláme to dobře': 'Well', 'Jsme pokročilí': 'Advanced', 'Jsme v tom nejlepší v Knauf': 'Best' } : { 'Fáze učení': 'Učení', 'Děláme to dobře': 'Dobře', 'Jsme pokročilí': 'Pokročilí', 'Jsme v tom nejlepší v Knauf': 'Nejlepší' };
  const maxN = Math.max(10, ...C.map(c => c.stats.n)), bw = 380 / C.length, yLine = 176 - CFG.minRecords / maxN * 160;
  const share4 = M.nnumAns ? Math.round(M.num4 / M.nnumAns * 100) : 0;
  m.innerHTML = `<h1>${L('Kvalita dat', 'Data quality')}</h1><p class="lede">${L('Než se z čísel dělají závěry, je potřeba vědět, nakolik jsou spolehlivá. Sebehodnocení bývá optimistické – nejcennější jsou komentáře.', 'Before drawing conclusions from the numbers, we need to know how reliable they are. Self-assessment tends to be optimistic – the comments are the most valuable part.')}</p>
  <div class="metrics"><div><b>${M.valid}</b><span>${L(`validních z ${M.total}`, `valid of ${M.total}`)}</span></div><div><b>${M.drafts}</b><span>${L('nedokončených', 'unfinished')}</span></div><div><b>${M.yes != null ? M.yes + ' %' : '–'}</b><span>${L('„Ano“ (binární)', '“Yes” (binary)')}</span></div><div><b>${Math.round(M.empty / M.valid * 100)} %</b><span>${L('prázdných příležitostí', 'empty opportunity fields')}</span></div><div><b>${M.authors}</b><span>${L(`autorů, top 6 = ${Math.round(M.top6 / M.valid * 100)} %`, `authors, top 6 = ${Math.round(M.top6 / M.valid * 100)} %`)}</span></div></div>
  <div class="two">
   <div class="panel"><h2>${L('Stropový efekt na škále 0–5', 'Ceiling effect on the 0–5 scale')}</h2>${M.nnum ? svgBars(Object.entries(nd).map(([k, v]) => ({ l: L('Hodnota ', 'Value ') + k, s: k, v, c: +k >= 4 ? 'var(--cyan)' : 'var(--orange)' }))) + `<p class="small muted">${L(`${M.nnum} záznamů na škále 0–5 (od ${dateFmt(M.firstNum)}). ${share4} % odpovědí je „4“, pod 3 jen ${M.numBelow3}.`, `${M.nnum} records on the 0–5 scale (since ${dateFmt(M.firstNum)}). ${share4} % of answers are “4”, only ${M.numBelow3} below 3.`)}</p>` : `<p class="muted">${L('Žádné záznamy na škále 0–5.', 'No records on the 0–5 scale.')}</p>`}</div>
   <div class="panel"><h2>${L('Slovní popisek zralosti', 'Verbal maturity label')}</h2>${svgBars(Object.entries(md).map(([k, v]) => ({ l: ml(k), s: SH[k] || k, v, c: MATCOL[k] })))}<p class="small muted">${L(`Do skóre nevstupuje. Převedený průměr ${fp(M.labelMean)} je nižší než kontrolní otázky (${fp(M.selfMean)}) – na konkrétní otázky lidé odpovídají štědřeji než na celkovou úroveň.`, `Not part of the score. Its converted mean ${fp(M.labelMean)} is lower than the check questions (${fp(M.selfMean)}) – people answer specific questions more generously than the overall level.`)}</p></div>
   <div class="panel"><h2>${L('Trend sebehodnocení', 'Self-assessment trend')}</h2>${line}<p class="small muted">${L(`Číselná škála 0–5 se používá od 5/2026; dřívější pololetí stojí na převedených Ano/Ne (${bmTxt()}). Pololetí se liší složením vzorku (koncepty, autoři, oblasti), takže rozdíl mezi nimi nemusí znamenat skutečnou změnu.`, `The 0–5 scale is used since 5/2026; earlier half-years rest on converted Yes/No (${bmTxt()}). Half-years differ in sample composition (concepts, authors, areas), so a difference between them need not be a real change.`)}</p></div>
   <div class="panel"><h2>${L('Převod Ano/Ne na škálu 0–5', 'Converting Yes/No to the 0–5 scale')}</h2>
     <p class="small" style="margin-top:0">${L('Starší Pulse Checky měly kontrolní otázky jen Ano/Ne. Aby skóre pokrylo celou historii, převádí se odpovědi na škálu 0–5 hodnotami kalibrovanými na číselných odpovědích:', 'Older Pulse Checks had Yes/No check questions only. To cover the full history, answers are converted to the 0–5 scale using values calibrated on numeric answers:')}</p>
     <div class="metrics" style="margin:10px 0"><div><b>${fmt((M.binaryMap || {})['Ano'])}</b><span>${L('Ano → ', 'Yes → ')}${fp((M.binaryMap || {})['Ano'])}</span></div><div><b>${fmt((M.binaryMap || {})['Ne'])}</b><span>${L('Ne → ', 'No → ')}${fp((M.binaryMap || {})['Ne'])}</span></div>${M.calib ? `<div><b>${fmt(M.calib.ano)} / ${fmt(M.calib.ne)}</b><span>${L('kalibrace z aktuálních dat', 'calibration from current data')}</span></div>` : ''}</div>
     <p class="small muted">${M.calib ? L(`Metoda: „Ne“ tvoří ${Math.round(M.calib.pNe * 100)} % odpovědí Ano/Ne (${M.calib.nBin}). Stejně velký nejnižší podíl číselných odpovědí (${M.calib.nNum}) má průměr ${fmt(M.calib.ne)}, zbytek ${fmt(M.calib.ano)}. Převod předpokládá, že lidé hodnotí stejně přísně jako na číselné škále; v rámci slovních popisků sedí na ±0,3 bodu.`, `Method: “No” makes up ${Math.round(M.calib.pNe * 100)} % of Yes/No answers (${M.calib.nBin}). The same lowest share of numeric answers (${M.calib.nNum}) averages ${fmt(M.calib.ne)}, the rest ${fmt(M.calib.ano)}. The conversion assumes people rate as strictly as on the numeric scale; within verbal labels it matches to ±0.3 points.`) : L('Kalibraci nelze z vybraného období spočítat (málo číselných odpovědí); používají se hodnoty z config.js.', 'Calibration cannot be computed for this period (too few numeric answers); values from config.js are used.')} ${L('Vypnout lze v levém panelu.', 'Can be switched off in the left panel.')}</p></div>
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
  m.innerHTML = `<h1>${L('Hodnocení assessora', 'Assessor scoring')}</h1><p class="lede">${L('Zadejte vlastní skóre Maturity a Deployment po assessmentu. Pavoučí graf v Přehledu zobrazí vaše hodnocení zeleně vedle sebehodnocení a cílů. Skóre zůstávají jen v tomto prohlížeči – před zavřením je exportujte.', 'Enter your own Maturity and Deployment scores after the assessment. The radar chart in the Overview shows them in green next to the self-assessment and the targets. Scores stay in this browser only – export them before closing.')}</p>
  <div class="two" style="grid-template-columns:1.4fr 1fr">
   <div class="panel"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:6px"><h2 style="margin:0">${L('Skóre po konceptech', 'Scores by concept')}</h2><span class="small muted">${L(`${filled.length} z ${C.length} vyplněno`, `${filled.length} of ${C.length} completed`)}</span></div>
    <div class="asrow small muted" style="border:0"><span>${L('Koncept', 'Concept')}</span><span class="hy">${L('Sebehodn. / cíl', 'Self / target')} ${TNEXT || ''}</span><span>Maturity</span><span>Deployment</span></div>
    ${C.map(c => `<div class="asrow"><a href="#${c.code}" style="color:var(--text);text-decoration:none"><i class="sw" style="background:${dc(c.dim)}"></i> <b>${c.code}</b> ${esc(cn(c))}</a><span class="hy small" style="color:${STC[stc(c)]}">${fp(c.stats.self)} <span class="muted">/ ${fpp(target(TNEXT, c.code))}</span></span>${sel(c.code, 'm', AS[c.code]?.m)}${sel(c.code, 'd', AS[c.code]?.d)}</div>`).join('')}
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
    const rows = [[L('Kód', 'Code'), L('Koncept', 'Concept'), 'n', L('n číselných', 'n numeric'), L('Sebehodnocení %', 'Self-assessment %'), `${L('Cíl', 'Target')} ${TCUR} %`, `${L('Cíl', 'Target')} ${TNEXT} %`, L('Stav', 'Status'), 'Assessor M', 'Assessor D']].concat(C.map(c => [c.code, cn(c), c.stats.n, c.stats.selfN, c.stats.self != null ? Math.round(pc(c.stats.self)) : '', target(TCUR, c.code) ?? '', target(TNEXT, c.code) ?? '', stLabel(stc(c)), fmt(asM(c.code)), fmt(asD(c.code))]));
    rows.push([], [L('Sebehodnocení celkem %', 'Overall self-assessment %'), M.selfMean != null ? Math.round(pc(M.selfMean)) : ''], [`${L('Cíl', 'Target')} ${TCUR} %`, TG[TCUR] ?? ''], [`${L('Cíl', 'Target')} ${TNEXT} %`, TG[TNEXT] ?? ''], ['SQCDPE %', SQ ?? ''], [L('CI skóre assessmentu %', 'CI assessment score %'), ci == null ? '' : Math.round(ci)]);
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
  const inFrame = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
  const prefs = store.get('pptPrefs', { fonts: 'knauf' });
  let logo = store.raw('pptLogo'), photo = store.raw('pptPhoto');
  const imgRow = (id, label, val, hint) => `<div class="imgrow"><span>${label}</span>${val ? `<img src="${val}" alt="" class="thumb ${id}">` : `<span class="muted small">${L('nenahráno', 'not loaded')}</span>`}
      <label class="btn ghost small" style="position:relative">${val ? L('Změnit', 'Change') : L('Nahrát', 'Load')}<input type="file" accept="image/png,image/jpeg,image/webp" data-img="${id}" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label>
      ${val ? `<button type="button" class="linkbtn" data-rm="${id}">${L('Odebrat', 'Remove')}</button>` : ''}<div class="small muted" style="flex-basis:100%">${hint}</div></div>`;
  const render = () => {
    dlg.innerHTML = `<form method="dialog" class="dlg">
    <h2>${L('Export prezentace PPTX', 'Export PPTX presentation')}</h2>
    <p class="small muted" style="margin-top:-6px">${L('Podle šablony Knauf (Insulation) PPT Master: titul se zkoseným panelem, agenda, předěly, upravitelné grafy.', 'Based on the Knauf (Insulation) PPT Master: title with slanted panel, agenda, dividers, editable charts.')}</p>
    ${inFrame ? `<div class="note small">${L('Aplikace běží v náhledu (např. v aplikaci Claude), který může stahování blokovat. Pokud se soubor nestáhne, otevřete HTML přímo v prohlížeči (Chrome/Edge).', 'The app is running inside a preview (e.g. the Claude app) that may block downloads. If the file does not download, open the HTML directly in a browser (Chrome/Edge).')}</div>` : ''}
    <fieldset><legend>${L('Jazyk', 'Language')}</legend><label><input type="radio" name="xl" value="cs" ${lang === 'cs' ? 'checked' : ''}> Čeština</label><label><input type="radio" name="xl" value="en" ${lang === 'en' ? 'checked' : ''}> English</label></fieldset>
    <fieldset><legend>${L('Obsah', 'Content')}</legend>
      <label><input type="checkbox" name="findings" ${AN ? 'checked' : 'disabled'}> ${L('Zjištění ke konceptům a nejsilnější signály', 'Concept findings and strongest signals')}</label>
      <label><input type="checkbox" name="detail" checked> ${L('Příloha: jeden slide na každý koncept', 'Appendix: one slide per concept')}</label>
      <label><input type="checkbox" name="as" ${anyAs ? 'checked' : 'disabled'}> ${L('Skóre assessora a CI skóre', 'Assessor scores and CI score')}${anyAs ? '' : ` <span class="muted">(${L('nevyplněno', 'not entered')})</span>`}</label>
      <label><input type="checkbox" name="tour" ${AN && AN.tour ? 'checked' : 'disabled'}> Shopfloor tour</label>
    </fieldset>
    <fieldset><legend>${L('Písmo', 'Typeface')}</legend>
      <label><input type="radio" name="fonts" value="knauf" ${prefs.fonts !== 'arial' ? 'checked' : ''}> Knauf Office / Knauf Office Head <span class="muted small">(${L('firemní PC', 'company PC')})</span></label>
      <label><input type="radio" name="fonts" value="arial" ${prefs.fonts === 'arial' ? 'checked' : ''}> Arial <span class="muted small">(${L('PC bez firemních písem, externí příjemci', 'PCs without company fonts, external recipients')})</span></label>
    </fieldset>
    <fieldset><legend>${L('Brand prvky (volitelné, pamatují se)', 'Brand elements (optional, remembered)')}</legend>
      ${imgRow('logo', L('Logo KI', 'KI logo'), logo, L('PNG z Media Library (např. KI_Logo 2024_White_RGB). Aplikace z něj udělá bílou a azurovou verzi.', 'PNG from the Media Library (e.g. KI_Logo 2024_White_RGB). The app makes white and cyan versions.'))}
      ${imgRow('photo', L('Titulní fotka', 'Title photo'), photo, L('Fotka z Knauf Media Library; ořízne se do zkoseného panelu 8°. Bez fotky je panel modrý s hlavním číslem.', 'Photo from the Knauf Media Library; cropped into an 8° slanted panel. Without a photo the panel is blue with the headline number.'))}
    </fieldset>
    <div class="dlgbtns"><button class="btn ghost" value="cancel">${L('Zavřít', 'Close')}</button><button class="btn" value="ok" id="dogen">${L('Vytvořit PPTX', 'Create PPTX')}</button></div>
    <div id="genstatus" class="small" aria-live="polite"></div></form>`;
    dlg.querySelectorAll('[data-img]').forEach(inp => inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return;
      try {
        const url = await shrinkImage(f, inp.dataset.img === 'photo' ? 1600 : 1200, inp.dataset.img === 'photo' ? 'image/jpeg' : 'image/png');
        if (inp.dataset.img === 'logo') { logo = url; store.raw('pptLogo', url); } else { photo = url; if (!store.raw('pptPhoto', url)) alert(L('Fotka je příliš velká na uložení v prohlížeči; použije se jen pro tento export.', 'The photo is too large to keep in the browser; it is used for this export only.')); }
        render();
      } catch (err) { alert(L('Obrázek se nepodařilo načíst.', 'Could not load the image.')); }
    });
    dlg.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { if (b.dataset.rm === 'logo') { logo = null; store.raw('pptLogo', null); } else { photo = null; store.raw('pptPhoto', null); } render(); });
    $('#dogen').onclick = async e => {
      e.preventDefault();
      const f = dlg.querySelector('form');
      const opts = { lang: f.xl.value, findings: f.findings.checked, detail: f.detail.checked, assessor: f.as.checked, tour: f.tour.checked, fonts: f.fonts.value, logo, photo };
      store.set('pptPrefs', { fonts: opts.fonts });
      const st = $('#genstatus'); st.innerHTML = `<p>${L('Vytvářím prezentaci…', 'Building presentation…')}</p>`; $('#dogen').disabled = true;
      const prev = lang; lang = opts.lang;
      let blob;
      try { blob = await window.CIPptx.build(opts); }
      catch (err) { console.error(err); lang = prev; $('#dogen').disabled = false; st.innerHTML = `<div class="note">${L('Export selhal: ', 'Export failed: ')}${esc(err && err.message || err)}</div>`; return; }
      lang = prev; $('#dogen').disabled = false;
      const name = `CI_Maturity_${CFG.plant}_${new Date().toISOString().slice(0, 10)}_${opts.lang.toUpperCase()}.pptx`;
      const url = URL.createObjectURL(blob);
      st.innerHTML = `<div class="okbox"><b>${L('Prezentace je připravena', 'The presentation is ready')} (${Math.round(blob.size / 1024)} kB).</b>
        <span>${L('Stahování se spouští automaticky. Pokud se nic nestáhlo, klikněte na tlačítko:', 'The download starts automatically. If nothing was downloaded, click the button:')}</span>
        <a class="btn" href="${url}" download="${name}">${L('Stáhnout', 'Download')} ${esc(name)}</a></div>`;
      try { const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); } catch (err) { /* tlačítko zůstává */ }
    };
  };
  render();
  dlg.showModal();
}
function shrinkImage(file, maxSide, type) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onerror = rej;
    fr.onload = () => { const img = new Image(); img.onerror = rej; img.onload = () => {
      const sc = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const cv = document.createElement('canvas'); cv.width = Math.round(img.naturalWidth * sc); cv.height = Math.round(img.naturalHeight * sc);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      res(cv.toDataURL(type, 0.88));
    }; img.src = fr.result; };
    fr.readAsDataURL(file);
  });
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
