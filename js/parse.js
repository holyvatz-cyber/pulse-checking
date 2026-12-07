/* Načtení POKA exportů (form completions list) a výpočet všech ukazatelů.
   Vše běží v prohlížeči, data se nikam neodesílají. */
(function () {
  const CFG = window.CI_CONFIG;
  const META = ['Completion ID', 'Title', 'Template Name', 'Template ID', 'Template Category', 'Template Version Completed', 'Author', 'Contributors', 'status', 'Created Date', 'Created Time', 'Submitted Date', 'Submitted Time', 'Location Type', 'Location Name', 'Location ID', 'Location Plant', 'Location Plant ID'];
  const DONE = ['dokončeno', 'completed', 'done'];
  const YES = ['ano', 'yes'], NO = ['ne', 'no'];
  const EMPTY = /^\s*(nevím|nevim|nic|není|neni|nevíme|to nevíme|není nám známo|\.\.\.|asi nic|myslíme, že není|ve všem jsme dobří|vše je skvělé|v tuto chvílí.*|momentálně.*|teď mě nic.*|vždy je co zlepšovat|vždy je co zlepšit|je vždy|ta je vždy|ta je pořád|je neustále co zlepšovat|stále se zlepšovat|určitě máme|neni moc co zlepšovat.*|pořád je co zlepšovat.*|-|n\/a)\s*[.!]?\s*$/i;

  const clean = s => String(s ?? '').replace(/\s+/g, ' ').trim();
  const qClean = s => clean(s).replace(/\s*\(ID \d+\)\s*$/, '');
  const isBlank = v => v === null || v === undefined || (typeof v === 'string' && v.trim() === '');

  function toDate(v) {
    if (isBlank(v)) return null;
    if (v instanceof Date && !isNaN(v)) return v;
    if (typeof v === 'number') { const d = XLSX.SSF.parse_date_code(v); return d ? new Date(d.y, d.m - 1, d.d) : null; }
    const s = String(v).trim();
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return new Date(+m[1], m[2] - 1, +m[3]);
    m = s.match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/); if (m) return new Date(+m[3], m[2] - 1, +m[1]);
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) return new Date(+m[3], m[1] - 1, +m[2]);
    const d = new Date(s); return isNaN(d) ? null : d;
  }
  const iso = d => d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '';

  function score(v) {
    if (isBlank(v)) return null;
    if (typeof v === 'number') return v;
    const s = String(v).trim().toLowerCase();
    if (YES.includes(s)) return 'Ano';
    if (NO.includes(s)) return 'Ne';
    if (/^\d+([.,]\d+)?$/.test(s)) return +s.replace(',', '.');
    return null;
  }
  function areaOf(loc) {
    const l = String(loc || '');
    const i = CFG.areas.findIndex(a => a.keys.some(k => l.includes(k)));
    return i; // -1 = ostatní
  }
  const locLabel = l => { const s = String(l || ''); return s.includes('|') ? s.replace(/^.*?\|/, '').replace(/\|+$/, '').trim() : s.trim(); };

  /* Přečte jeden sešit, vrátí {rows:[...], questions:{code:[texts]}, names:{code:name}, warn:[...]} */
  function readWorkbook(buf, fileName) {
    const wb = XLSX.read(buf, { type: 'array', cellDates: true });
    const out = { file: fileName, rows: [], questions: {}, names: {}, warn: [] };
    wb.SheetNames.forEach(sn => {
      const aoa = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: null });
      if (!aoa.length) return;
      const head = aoa[0].map(h => clean(h));
      const ix = n => head.indexOf(n);
      if (ix('Template Name') < 0 || ix('Completion ID') < 0) { out.warn.push(`${fileName} / ${sn}: chybí sloupce Template Name nebo Completion ID – nejde o POKA export form completions.`); return; }
      const role = head.map(h => {
        if (META.includes(h)) return 'meta';
        if (/^Deviation Comment/i.test(h)) return 'dev';
        if (/^Silné/i.test(h)) return 'str';
        if (/^Příležitosti/i.test(h)) return 'opp';
        if (/^Úroveň/i.test(h)) return 'mat';
        if (/^(Doplň )?jména/i.test(h) || /^Jména/i.test(h)) return 'part';
        if (/^Datum/i.test(h)) return 'date';
        if (/^Podpis/i.test(h)) return 'skip';
        if (/^Doplň/i.test(h)) return 'skip';
        if (!h) return 'skip';
        return 'q';
      });
      const qIdx = role.map((r, i) => r === 'q' ? i : -1).filter(i => i >= 0);
      const first = k => role.indexOf(k);
      for (let r = 1; r < aoa.length; r++) {
        const row = aoa[r]; if (!row || row.every(isBlank)) continue;
        const tn = clean(row[ix('Template Name')]);
        const m = tn.match(/^(\d[a-z])\b/i);
        if (!m) { if (tn) out.warn.push(`${fileName}: šablona „${tn}“ nemá kód konceptu (např. „1a - …“) – přeskočeno.`); continue; }
        const code = m[1].toLowerCase();
        if (!out.questions[code]) { out.questions[code] = qIdx.map(i => qClean(head[i])); out.names[code] = tn.split(/\s+-\s+/).slice(2).join(' - ') || tn; }
        const get = k => first(k) >= 0 ? row[first(k)] : null;
        const dateRaw = toDate(get('date')) || toDate(row[ix('Created Date')]);
        const scores = qIdx.map(i => score(row[i]));
        const str = clean(get('str')), opp = clean(get('opp'));
        const loc = clean(row[ix('Location Name')]);
        const matLbl = clean(get('mat'));
        out.rows.push({
          id: String(row[ix('Completion ID')]), c: code, date: dateRaw, d: iso(dateRaw),
          au: clean(row[ix('Author')]), status: clean(row[ix('status')]),
          loc, l: locLabel(loc), ai: areaOf(loc),
          part: clean(get('part')), s: scores,
          st: str, op: opp,
          dv: role.map((x, i) => x === 'dev' && !isBlank(row[i]) ? clean(row[i]) : null).filter(Boolean).join(' | '),
          m: matLbl, mn: matLbl in CFG.maturity ? CFG.maturity[matLbl] : null
        });
      }
    });
    return out;
  }

  const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const round = (x, n = 2) => x == null ? null : Math.round(x * 10 ** n) / 10 ** n;

  /* Spojí výsledky sešitů a spočítá vše, co aplikace zobrazuje. */
  function build(parts, range) {
    const A = window.CI_ANALYSIS || null;
    const REV = CFG.reversed || (A && A.reversed) || {};
    const isRev = (code, i) => (REV[code] || []).includes(i);
    const BM = CFG.binaryMap || {}, incB = CFG.includeBinary !== false;
    const val = x => typeof x === 'number' ? x : (incB && (x === 'Ano' || x === 'Ne') && BM[x] != null ? BM[x] : null);
    const scored = r => r.s.map((x, i) => { const v = val(x); return v === null ? null : (isRev(r.c, i) ? 5 - v : v); }).filter(x => x !== null);
    const hasScore = r => r.scale === 'num' || (incB && r.scale === 'bin');
    const byId = new Map(); const questions = {}, tnames = {}; const warn = [];
    parts.forEach(p => { warn.push(...p.warn); Object.assign(tnames, p.names); Object.entries(p.questions).forEach(([c, q]) => { if (!questions[c] || q.length > questions[c].length) questions[c] = q; }); p.rows.forEach(r => byId.set(r.id, r)); });
    const full = [...byId.values()];
    full.forEach(r => {
      r.answered = r.s.filter(v => v !== null).length;
      r.test = ['test', '...'].includes(r.st.toLowerCase()) && ['test', '...'].includes(r.op.toLowerCase());
      r.done = DONE.includes(r.status.toLowerCase());
      r.valid = r.done && r.answered > 0 && !r.test;
      r.scale = r.s.some(v => typeof v === 'number') ? 'num' : (r.s.some(v => v === 'Ano' || v === 'Ne') ? 'bin' : 'none');
      r.empty = !r.op || EMPTY.test(r.op);
    });
    const rg = range && (range.from || range.to) ? range : null;
    const inR = r => !rg || (r.d && (!rg.from || r.d >= rg.from) && (!rg.to || r.d <= rg.to));
    const all = full.filter(inR);
    const vFull = full.filter(r => r.valid);
    const dFull = vFull.map(r => r.d).filter(Boolean).sort();
    const v = all.filter(r => r.valid);
    const codes = Object.keys(CFG.concepts);
    Object.keys(questions).forEach(c => { if (!codes.includes(c)) codes.push(c); });
    const nA = CFG.areas.length;

    const concepts = codes.map(code => {
      const rs = v.filter(r => r.c === code), ds = all.filter(r => r.c === code && !r.done);
      const bin = rs.filter(r => r.scale === 'bin'), num = rs.filter(r => r.scale === 'num');
      const bv = bin.flatMap(r => r.s.filter(x => x === 'Ano' || x === 'Ne'));
      const nv = num.flatMap(r => r.s.filter(x => typeof x === 'number'));
      const mats = rs.map(r => r.mn).filter(x => x != null);
      const scR = rs.filter(hasScore), sv = scR.flatMap(scored);
      const qs = (questions[code] || []).map((t, i) => {
        const vals = rs.map(r => r.s[i]);
        const b = vals.filter(x => x === 'Ano' || x === 'Ne'), n = vals.filter(x => typeof x === 'number');
        return { t, yes: b.filter(x => x === 'Ano').length, nb: b.length, mean: round(mean(n)), nn: n.length, rev: isRev(code, i) };
      });
      const an = A && A.concepts[code];
      const nm = CFG.concepts[code] || [tnames[code] || code, tnames[code] || code];
      const mat = {}; Object.keys(CFG.maturity).filter(k => CFG.maturity[k] > 0).forEach(k => mat[k] = rs.filter(r => r.m === k).length);
      const dates = rs.map(r => r.date).filter(Boolean).sort((a, b) => a - b);
      return {
        code, dim: +code[0], name: nm[0], nameEn: nm[1],
        M: an ? an.M : [null, null], D: an ? an.D : [null, null], ev: an ? an.ev : null,
        plus: an ? an.cs.plus : [], minus: an ? an.cs.minus : [], check: an ? an.cs.check : [],
        en: { plus: an ? an.en.plus : [], minus: an ? an.en.minus : [], check: an ? an.en.check : [], q: an && an.en.q && an.en.q.length === qs.length ? an.en.q : qs.map(q => q.t) },
        q: qs,
        areas: Array.from({ length: nA }, (_, k) => rs.filter(r => r.ai === k).length),
        mat,
        stats: {
          n: rs.length, locs: new Set(rs.map(r => r.loc)).size, areas: new Set(rs.map(r => r.ai)).size,
          yes: bv.length ? Math.round(bv.filter(x => x === 'Ano').length / bv.length * 100) : null,
          mean: round(mean(nv)), self: round(mean(sv)), selfN: scR.length, selfNnum: num.length, selfNbin: scR.length - num.length, label: round(mean(mats), 1),
          best: rs.filter(r => (CFG.maturity[r.m] || 0) === 5).length, drafts: ds.length,
          empty: rs.filter(r => r.empty).length, mgmt: rs.filter(r => CFG.areas[r.ai] && CFG.areas[r.ai].management).length,
          first: iso(dates[0]), last: iso(dates[dates.length - 1])
        }
      };
    });

    const bin = v.filter(r => r.scale === 'bin'), num = v.filter(r => r.scale === 'num');
    const bvals = bin.flatMap(r => r.s.filter(x => x === 'Ano' || x === 'Ne'));
    const nvals = num.flatMap(r => r.s.filter(x => typeof x === 'number'));
    const numdist = {}; [0, 1, 2, 3, 4, 5].forEach(k => { const c = nvals.filter(x => Math.round(x) === k).length; if (c || k >= 1) numdist[k] = c; });
    const matdist = {}; Object.keys(CFG.maturity).filter(k => CFG.maturity[k] > 0).forEach(k => matdist[k] = v.filter(r => r.m === k).length);
    const half = d => d ? `${d.getFullYear()} H${d.getMonth() < 6 ? 1 : 2}` : null;
    const halves = [...new Set(v.map(r => half(r.date)).filter(Boolean))].sort();
    const scV = v.filter(hasScore);
    const trend = halves.map(h => { const g = scV.filter(r => half(r.date) === h); const gl = v.filter(r => half(r.date) === h && r.mn != null); return { h, mean: round(mean(g.flatMap(scored))), n: g.length, nNum: g.filter(r => r.scale === 'num').length, label: round(mean(gl.map(r => r.mn))), nl: gl.length, num: g.some(r => r.scale === 'num') }; });
    const auth = {}; v.forEach(r => auth[r.au] = (auth[r.au] || 0) + 1);
    const top6 = Object.values(auth).sort((a, b) => b - a).slice(0, 6).reduce((a, b) => a + b, 0);
    const areaSelf = CFG.areas.map((a, k) => { const g = scV.filter(r => r.ai === k); const gl = v.filter(r => r.ai === k && r.mn != null); return { a: a.cs, mean: round(mean(g.flatMap(scored))), n: g.length, nAll: v.filter(r => r.ai === k).length, label: round(mean(gl.map(r => r.mn))) }; });
    const dts = v.map(r => r.date).filter(Boolean).sort((a, b) => a - b);
    const firstNum = num.map(r => r.date).filter(Boolean).sort((a, b) => a - b)[0];
    const lastBin = bin.map(r => r.date).filter(Boolean).sort((a, b) => b - a)[0];

    const nSorted = nvals.slice().sort((a, b) => a - b);
    const pYes = bvals.length ? bvals.filter(x => x === 'Ano').length / bvals.length : null;
    let calib = null;
    if (pYes != null && nSorted.length >= 30) { const k = Math.round(nSorted.length * (1 - pYes)); const lo = nSorted.slice(0, k), hi = nSorted.slice(k); calib = { ne: round(mean(lo)), ano: round(mean(hi)), pNe: round(1 - pYes, 3), nNum: nSorted.length, nBin: bvals.length }; }
    const meta = {
      calib,
      totalAll: full.length, validAll: vFull.length, firstAll: dFull[0] || '', lastAll: dFull[dFull.length - 1] || '', range: rg,
      total: all.length, valid: v.length, drafts: all.filter(r => !r.done).length, tests: all.filter(r => r.test).length,
      files: parts.length,
      yes: bvals.length ? Math.round(bvals.filter(x => x === 'Ano').length / bvals.length * 100) : null,
      allyes: bin.filter(r => r.s.every(x => x === null || x === 'Ano')).length, nbin: bin.length, nnum: num.length, nnumAns: nvals.length,
      num4: nvals.filter(x => x === 4).length, numBelow3: nvals.filter(x => x < 3).length,
      numdist, matdist,
      best: v.filter(r => (CFG.maturity[r.m] || 0) === 5).length,
      bestEmpty: v.filter(r => (CFG.maturity[r.m] || 0) === 5 && r.empty).length,
      empty: v.filter(r => r.empty).length,
      selfMean: round(mean(scV.flatMap(scored))), selfN: scV.length, selfNnum: num.length, selfNbin: scV.length - num.length, includeBinary: incB, binaryMap: BM, labelMean: round(mean(v.map(r => r.mn).filter(x => x != null))),
      noScore: concepts.filter(c => c.stats.self == null).length, thinScore: concepts.filter(c => c.stats.selfN > 0 && c.stats.selfN < 3).length,
      areaSelf, trend, top6, authors: Object.keys(auth).length,
      first: iso(dts[0]), last: iso(dts[dts.length - 1]),
      firstNum: iso(firstNum), lastBin: iso(lastBin),
      lowCount: concepts.filter(c => c.stats.n < CFG.minRecords).length,
      covered: concepts.filter(c => c.stats.n > 0).length,
      warn
    };
    const records = v.slice().sort((a, b) => (b.d || '').localeCompare(a.d || '')).map(r => ({ c: r.c, d: r.d, a: r.ai, l: r.l, au: r.au, m: r.m, mn: r.mn, sc: r.scale, s: r.s, st: r.st, op: r.op, dv: r.dv }));
    return { meta, concepts, records, analysis: A };
  }

  async function loadFiles(fileList) {
    const files = [...fileList].filter(f => /\.(xlsx|xls|xlsm|csv)$/i.test(f.name));
    const parts = [];
    for (const f of files) {
      try { parts.push(readWorkbook(new Uint8Array(await f.arrayBuffer()), f.name)); }
      catch (e) { parts.push({ file: f.name, rows: [], questions: {}, names: {}, warn: [`${f.name}: soubor se nepodařilo přečíst (${e.message}).`] }); }
    }
    const skipped = [...fileList].length - files.length;
    const data = build(parts);
    if (skipped) data.meta.warn.unshift(`${skipped} soubor(ů) přeskočeno – nejde o Excel.`);
    data.meta.fileNames = files.map(f => f.name);
    data._parts = parts;
    return data;
  }

  /* Uložení načtených řádků (ne výsledků) – po otevření se vše přepočítá s aktuální konfigurací a analýzou */
  function serialize(data) {
    const parts = data._parts.map(p => ({ file: p.file, questions: p.questions, names: p.names, warn: p.warn, rows: p.rows.map(r => { const o = Object.assign({}, r); delete o.date; return o; }) }));
    return JSON.stringify({ v: 2, saved: new Date().toISOString(), fileNames: data.meta.fileNames, parts });
  }
  function deserialize(s, range) {
    const j = JSON.parse(s); if (j.v !== 2) throw new Error('verze');
    j.parts.forEach(p => p.rows.forEach(r => { r.date = r.d ? new Date(r.d + 'T00:00:00') : null; r.ai = areaOf(r.loc); r.mn = r.m in CFG.maturity ? CFG.maturity[r.m] : null; }));
    const data = build(j.parts, range); data._parts = j.parts; data.meta.fileNames = j.fileNames; data.saved = j.saved; return data;
  }

  window.CIParse = { loadFiles, build, readWorkbook, serialize, deserialize };
})();
