/* Export prezentace PPTX podle šablony Knauf (Insulation) PPT Master a Brand Portalu.
   Plátno 1920 × 1080 px = 13,333 × 7,5 in (144 px/in). Nativní, upravitelné grafy (PptxGenJS). */
(function () {
  const CFG = window.CI_CONFIG;
  const COL = {
    cyan: '0099DE', blue: '003778', black: '000000', white: 'FFFFFF',
    grey: 'CFD7D9', grey40: 'EBEEF0', rowGrey: 'F2F2F2', cyan20: 'CCEBF8', cyan40: '99D6F2', cyan60: '66C2EB',
    orange: 'F06E00', yellow: 'FFD25C', lgreen: '87C15F', dgreen: '004B46', muted: '5F6B75'
  };
  const DIMC = { 1: COL.cyan, 2: COL.dgreen, 3: COL.lgreen, 4: COL.orange, 5: COL.blue };
  const STM = { ok: COL.lgreen, mid: COL.yellow, low: COL.orange, none: COL.grey, na: COL.cyan };   /* stavové značky (ne text) */
  const W = 13.333, H = 7.5, PX = v => v / 144;
  const X0 = PX(72), CW = W - 2 * X0, TOP = PX(205), BOTTOM = PX(960);
  const SLANT = Math.tan(8 * Math.PI / 180);

  /* ---------- obrázky: logo (bílá/azurová varianta) a zkosená fotka ---------- */
  function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
  async function logoVariants(dataUrl) {
    const img = await loadImg(dataUrl);
    const w = Math.min(900, img.naturalWidth), h = Math.round(img.naturalHeight * w / img.naturalWidth);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d');
    cx.drawImage(img, 0, 0, w, h);
    const d = cx.getImageData(0, 0, w, h), px = d.data;
    let transparent = false; for (let i = 3; i < px.length; i += 16) if (px[i] < 250) { transparent = true; break; }
    const alpha = new Uint8ClampedArray(w * h);
    for (let i = 0, j = 0; i < px.length; i += 4, j++) {
      if (transparent) alpha[j] = px[i + 3];
      else { const lum = (px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114); alpha[j] = Math.max(0, Math.min(255, 255 - lum)); }
    }
    const make = (r, g, b) => { const o = cx.createImageData(w, h); for (let j = 0; j < alpha.length; j++) { o.data[j * 4] = r; o.data[j * 4 + 1] = g; o.data[j * 4 + 2] = b; o.data[j * 4 + 3] = alpha[j]; } cx.putImageData(o, 0, 0); return cv.toDataURL('image/png'); };
    return { white: make(255, 255, 255), cyan: make(0, 153, 222), ratio: w / h };
  }
  /* fotka do rovnoběžníku: pravá hrana zkosená 8° jako kurzíva (nahoře dál vpravo) */
  async function slantPhoto(dataUrl, wPx, hPx) {
    const img = await loadImg(dataUrl);
    const cv = document.createElement('canvas'); cv.width = wPx; cv.height = hPx; const cx = cv.getContext('2d');
    const s = Math.round(hPx * SLANT);
    cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(wPx, 0); cx.lineTo(wPx - s, hPx); cx.lineTo(0, hPx); cx.closePath(); cx.clip();
    const sc = Math.max(wPx / img.naturalWidth, hPx / img.naturalHeight), dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
    cx.drawImage(img, (wPx - dw) / 2, (hPx - dh) / 2, dw, dh);
    return cv.toDataURL('image/png');
  }

  async function build(o) {
    const S = window.CIApp.get();
    const { C, M, AN, L, fmt, cn, cl, ml, dateFmt, DIMN, AREA_SHORT, TG, TNEXT, TCUR, target, pc, fp, fpp, dpp, stc, stLabel } = S;
    const { filled, avgM, avgD, ci } = window.CIApp.ciScore();
    const FH = o.fonts === 'arial' ? 'Arial' : 'Knauf Office Head';
    const FB = o.fonts === 'arial' ? 'Arial' : 'Knauf Office';
    const hasFind = !!(o.findings && AN);
    const showAs = o.assessor && C.some(c => S.asM(c.code) != null);
    const showTour = !!(o.tour && AN && AN.tour);
    const logo = o.logo ? await logoVariants(o.logo) : null;
    const photo = o.photo ? await slantPhoto(o.photo, 1112, 1080) : null;
    const AS_ = AREA_SHORT(), D = DIMN();
    const range = `${dateFmt(M.first)} – ${dateFmt(M.last)}`;
    const sp = pc(M.selfMean);

    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE';
    pptx.author = `${CFG.company} ${CFG.plant} – CI`; pptx.company = CFG.company;
    pptx.title = 'CI Maturity – Pulse Checking';
    pptx.theme = { headFontFace: FH, bodyFontFace: FB };

    const poly = (pts) => pts.map(([x, y]) => ({ x: PX(x), y: PX(y) })).concat([{ close: true }]);
    const para = (s, ptsPx, x, y, w, h, color) => s.addShape(pptx.ShapeType.custGeom, { x: PX(x), y: PX(y), w: PX(w), h: PX(h), points: poly(ptsPx), fill: { color }, line: { color, width: 0 } });
    const confidential = L(`Interní · ${CFG.company} ${CFG.plant} · CI Maturity – Pulse Checking`, `Internal · ${CFG.company} ${CFG.plant} · CI Maturity – Pulse Checking`);

    /* master obsahového slidu: bílé pozadí, vpravo dole azurový zkosený roh s číslem stránky, vedle logo */
    pptx.defineSlideMaster({
      title: 'KI_CONTENT', background: { color: COL.white },
      objects: [
        { text: { text: confidential, options: { x: X0, y: PX(1022), w: 8, h: PX(40), fontFace: FB, fontSize: 8, color: COL.muted, valign: 'middle', margin: 0 } } },
        ...(logo ? [{ image: { data: logo.cyan, x: PX(1590), y: PX(1022), w: PX(40) * logo.ratio, h: PX(40) } }] : [])
      ],
      slideNumber: { x: PX(1831), y: PX(1000), w: PX(89), h: PX(80), fontFace: FH, fontSize: 12, color: COL.white, align: 'center', valign: 'middle', margin: 0 }
    });
    const corner = s => para(s, [[11, 0], [89, 0], [89, 80], [0, 80]], 1831, 1000, 89, 80, COL.cyan);

    const txt = (s, t, x, y, w, h, opt = {}) => s.addText(t, Object.assign({ x, y, w, h, fontFace: FB, fontSize: 14, color: COL.black, margin: 0, valign: 'top' }, opt));
    const slide = (title, sub) => {
      const s = pptx.addSlide({ masterName: 'KI_CONTENT' });
      corner(s);
      txt(s, title, X0, PX(48), CW - 0.2, PX(100), { fontFace: FH, fontSize: 32, color: COL.cyan, valign: 'middle', fit: 'shrink' });
      if (sub) txt(s, sub, X0, PX(150), CW, PX(44), { fontFace: FB, fontSize: 14, italic: true, color: COL.blue, valign: 'middle' });
      return s;
    };
    const bullets = (arr, size = 14, color = COL.black, bulletColor = COL.cyan) => arr.map(t => ({ text: t, options: { bullet: { code: '25A0', color: bulletColor, indent: 16 }, fontSize: size, color, paraSpaceAfter: 6, breakLine: true } }));
    const kpi = (s, x, y, w, h, val, label, style = 'grey') => {
      const bg = style === 'cyan' ? COL.cyan : style === 'blue' ? COL.blue : COL.grey40;
      const fg = style === 'grey' ? COL.blue : COL.white, lf = style === 'grey' ? COL.black : COL.white;
      s.addShape(pptx.ShapeType.rect, { x, y, w, h, fill: { color: bg }, line: { color: bg, width: 0 } });
      txt(s, val, x + 0.22, y + 0.12, w - 0.44, h * 0.56, { fontFace: FH, fontSize: h > 1.4 ? 44 : 30, color: fg, valign: 'middle', fit: 'shrink' });
      txt(s, label, x + 0.22, y + h * 0.64, w - 0.44, h * 0.32, { fontSize: w < 2.2 ? 9.5 : 11, color: lf, fit: 'shrink' });
    };
    const marker = (s, x, y, st, size = 0.16) => s.addShape(pptx.ShapeType.rect, { x, y, w: size, h: size, fill: { color: STM[st] }, line: { color: STM[st] === COL.yellow ? 'D9A400' : STM[st], width: 0.5 } });
    const th = t => ({ text: t, options: { bold: true, color: COL.white, fill: { color: COL.cyan }, fontSize: 10, align: 'center', fontFace: FB } });

    /* ---------- titul („Title, Picture left“) ---------- */
    {
      const s = pptx.addSlide(); s.background = { color: COL.cyan };
      if (photo) s.addImage({ data: photo, x: 0, y: 0, w: PX(1112), h: PX(1080) });
      else {
        para(s, [[0, 0], [1112, 0], [1112 - 152, 1080], [0, 1080]], 0, 0, 1112, 1080, COL.blue);
        txt(s, sp != null ? fpp(sp) : '–', PX(110), PX(300), PX(760), PX(300), { fontFace: FH, fontSize: 150, color: COL.white, valign: 'bottom' });
        txt(s, L('sebehodnocení CI z Pulse Checkingu', 'CI self-assessment (Pulse Checking)'), PX(118), PX(610), PX(780), PX(56), { fontSize: 20, color: COL.white, fit: 'shrink' });
        if (TNEXT) txt(s, [TCUR, TNEXT].filter(Boolean).map(y => `${L('cíl', 'target')} ${y}: ${fpp(TG[y])}`).join('   ·   '), PX(118), PX(700), PX(780), PX(50), { fontSize: 16, color: COL.cyan40 });
      }
      if (logo) s.addImage({ data: logo.white, x: PX(1568), y: PX(66), w: PX(55) * logo.ratio, h: PX(55) });
      txt(s, 'CI Maturity\nPulse Checking', PX(1171), PX(217), PX(700), PX(260), { fontFace: FH, fontSize: 44, color: COL.white, valign: 'top' });
      txt(s, L('Podklad pro CI Assessment', 'Input for the CI Assessment'), PX(1171), PX(500), PX(700), PX(70), { fontSize: 24, italic: true, color: COL.white });
      const det = [`${CFG.company} · ${L('závod', 'plant')} ${CFG.plant}`, S.ranged ? `${L('Období', 'Period')}: ${S.rangeLabel()}` : `${L('Data', 'Data')}: ${range}`, L(`${M.valid} Pulse Checků · ${M.covered} z ${C.length} konceptů`, `${M.valid} Pulse Checks · ${M.covered} of ${C.length} concepts`), `${L('Vytvořeno', 'Created')} ${dateFmt(new Date().toISOString().slice(0, 10))}`];
      txt(s, det.join('\n'), PX(1171), PX(620), PX(700), PX(220), { fontSize: 14, color: COL.white, paraSpaceAfter: 4 });
      txt(s, L('Interní pracovní podklad – sebehodnocení z Pulse Checkingu, nikoli výsledek CI Assessmentu.', 'Internal working document – Pulse Checking self-assessment, not a CI Assessment result.'), PX(1171), PX(960), PX(700), PX(60), { fontSize: 10, italic: true, color: COL.white });
    }

    /* ---------- sekce a agenda ---------- */
    const sections = [
      { key: 'res', t: L('Plnění cíle', 'Target attainment'), d: L('Sebehodnocení proti cílům, profil konceptů, oblasti závodu', 'Self-assessment against targets, concept profile, plant areas') },
      { key: 'q', t: L('Kvalita dat', 'Data quality'), d: L('Na čem skóre stojí, trend, převod Ano/Ne', 'What the score rests on, trend, Yes/No conversion') }
    ];
    if (showAs || showTour) sections.push({ key: 'as', t: L('Assessment', 'Assessment'), d: [showAs ? L('Hodnocení assessora a CI skóre', 'Assessor scoring and CI score') : '', showTour ? L('Shopfloor tour', 'Shopfloor tour') : ''].filter(Boolean).join(' · ') });
    if (o.detail) sections.push({ key: 'app', t: L('Příloha', 'Appendix'), d: L('Detail všech konceptů', 'Detail of all concepts') });
    {
      const s = slide(L('Agenda', 'Agenda'));
      const rh = PX(104), gap = PX(18);
      sections.forEach((sec, i) => {
        const y = TOP + 0.1 + i * (rh + gap);
        s.addShape(pptx.ShapeType.rect, { x: X0, y, w: CW, h: rh, fill: { color: COL.rowGrey }, line: { color: COL.rowGrey, width: 0 } });
        s.addShape(pptx.ShapeType.rect, { x: X0, y, w: PX(120), h: rh, fill: { color: COL.cyan20 }, line: { color: COL.cyan20, width: 0 } });
        txt(s, String(i + 1), X0, y, PX(120), rh, { fontFace: FH, fontSize: 30, color: COL.cyan, align: 'center', valign: 'middle' });
        txt(s, sec.t, X0 + PX(150), y + PX(14), CW - PX(180), PX(44), { fontSize: 18, bold: true, color: COL.blue, valign: 'middle' });
        txt(s, sec.d, X0 + PX(150), y + PX(56), CW - PX(180), PX(36), { fontSize: 13, color: COL.black, valign: 'middle' });
      });
    }
    const divider = (num, title, sub) => {
      const s = pptx.addSlide({ masterName: 'KI_CONTENT' }); corner(s);
      para(s, [[0, 0], [857, 0], [857 - 139, 988], [0, 988]], 0, 0, 857, 988, COL.cyan);
      txt(s, String(num), PX(40), PX(80), PX(700), PX(840), { fontFace: FH, fontSize: 300, color: COL.white, valign: 'middle', align: 'center' });
      txt(s, title, PX(926), PX(217), PX(900), PX(260), { fontFace: FH, fontSize: 54, color: COL.cyan, valign: 'top' });
      if (sub) txt(s, sub, PX(926), PX(490), PX(900), PX(160), { fontSize: 22, italic: true, color: COL.cyan, valign: 'top' });
    };
    const secNum = key => sections.findIndex(x => x.key === key) + 1;

    /* ---------- 1 Plnění cíle ---------- */
    divider(secNum('res'), sections[0].t, sections[0].d);
    {
      const s = slide(L('Plnění cíle', 'Target attainment'), (S.ranged ? S.rangeLabel() + ' · ' : '') + L(`${M.valid} validních Pulse Checků · ${range}`, `${M.valid} valid Pulse Checks · ${range}`));
      const kw = (CW - 2 * 0.25) / 3, kh = 1.55, ky = TOP;
      kpi(s, X0, ky, kw, kh, fpp(sp), L('sebehodnocení CI (kontrolní otázky)', 'CI self-assessment (check questions)'), 'cyan');
      [TCUR, TNEXT].filter(Boolean).forEach((y, i) => {
        const x = X0 + (i + 1) * (kw + 0.25), ok = sp != null && sp >= TG[y];
        kpi(s, x, ky, kw, kh, fpp(TG[y]), `${L('cíl', 'target')} ${y}` + (sp != null ? `  ·  ${ok ? L('splněno', 'met') : L('nesplněno', 'not met')} ${dpp(sp - TG[y])}` : ''), 'grey');
        if (sp != null) marker(s, x + kw - 0.42, ky + 0.2, ok ? 'ok' : 'low', 0.2);
      });
      const sc = C.filter(c => c.stats.self != null), below = sc.filter(c => stc(c) !== 'ok' && stc(c) !== 'na');
      const facts = [];
      if (TNEXT && sc.length) facts.push(L(`${below.length} z ${sc.length} konceptů je pod cílem ${TNEXT}${below.length ? ': ' + below.map(c => `${c.code} (${fp(c.stats.self)})`).join(', ') : ''}.`, `${below.length} of ${sc.length} concepts are below the ${TNEXT} target${below.length ? ': ' + below.map(c => `${c.code} (${fp(c.stats.self)})`).join(', ') : ''}.`));
      if (M.noScore) facts.push(L(`${M.noScore} konceptů nemá žádné skóre.`, `${M.noScore} concepts have no score.`));
      if (M.thinScore) facts.push(L(`${M.thinScore} konceptů stojí jen na 1–2 záznamech.`, `${M.thinScore} concepts rest on only 1–2 records.`));
      const gap = S.areaGap(); if (gap) facts.push(L(`Vedení se hodnotí ${fp(gap.mg)}, ${gap.lowName} ${fp(gap.low)}.`, `Management rates itself ${fp(gap.mg)}, ${gap.lowName} ${fp(gap.low)}.`));
      facts.push(L(`${M.best}× „Jsme v tom nejlepší v Knauf“, z toho ${M.bestEmpty}× bez konkrétní příležitosti ke zlepšení.`, `${M.best}× “Best in Knauf”, ${M.bestEmpty}× without a concrete improvement opportunity.`));
      const twoCol = hasFind && AN.signals, cw2 = twoCol ? CW / 2 - 0.25 : CW, yy = ky + kh + 0.4;
      txt(s, L('Co čísla říkají', 'What the numbers say'), X0, yy, cw2, 0.4, { fontSize: 16, bold: true, color: COL.blue });
      s.addText(bullets(facts, 13), { x: X0, y: yy + 0.45, w: cw2, h: BOTTOM - yy - 0.75, fontFace: FB, valign: 'top', margin: 0 });
      if (twoCol) {
        txt(s, L('Nejsilnější signály z komentářů', 'Strongest signals from the comments'), X0 + CW / 2 + 0.25, yy, cw2, 0.4, { fontSize: 16, bold: true, color: COL.blue });
        s.addText(bullets(AN.signals[o.lang], 13), { x: X0 + CW / 2 + 0.25, y: yy + 0.45, w: cw2, h: BOTTOM - yy - 0.75, fontFace: FB, valign: 'top', margin: 0 });
      }
      txt(s, S.scoreBasis(), X0, BOTTOM - 0.28, CW, 0.36, { fontSize: 9, italic: true, color: COL.muted, valign: 'bottom' });
    }
    {
      const s = slide(L('Profil konceptů proti cílům', 'Concept profile against targets'), L('Sebehodnocení v % · 25 konceptů CI Assessment Frameworku', 'Self-assessment in % · 25 concepts of the CI Assessment Framework'));
      const labels = C.map(c => c.stats.self != null ? c.code : c.code + ' (–)');
      const data = [{ name: L('Sebehodnocení', 'Self-assessment'), labels, values: C.map(c => c.stats.self != null ? pc(c.stats.self) : null) }];
      const colors = [COL.cyan];
      if (TNEXT) { data.push({ name: `${L('Cíl', 'Target')} ${TNEXT}`, labels, values: C.map(c => target(TNEXT, c.code)) }); colors.push(COL.blue); }
      if (TCUR) { data.push({ name: `${L('Cíl', 'Target')} ${TCUR}`, labels, values: C.map(c => target(TCUR, c.code)) }); colors.push(COL.grey); }
      if (showAs) { data.push({ name: 'Assessor Maturity', labels, values: C.map(c => S.asM(c.code) != null ? pc(S.asM(c.code)) : null) }); colors.push(COL.lgreen); }
      s.addChart(pptx.ChartType.radar, data, { x: X0 - 0.1, y: TOP - 0.15, w: 7.4, h: BOTTOM - TOP + 0.2, radarStyle: 'marker', displayBlanksAs: 'gap', chartColors: colors, lineSize: 2, lineDataSymbolSize: 5,
        valAxisMinVal: 0, valAxisMaxVal: 100, valAxisMajorUnit: 20, valAxisLabelFontSize: 8, valAxisLabelFontFace: FB, valAxisLabelColor: COL.muted, catAxisLabelFontSize: 11, catAxisLabelFontFace: FB, catAxisLabelColor: COL.blue,
        showLegend: true, legendPos: 'b', legendFontSize: 11, legendFontFace: FB });
      const x2 = X0 + 7.6, w2 = CW - 7.6;
      txt(s, L('Jak číst graf', 'How to read the chart'), x2, TOP, w2, 0.4, { fontSize: 16, bold: true, color: COL.blue });
      const notes = [S.scoreBasis()];
      if (TNEXT) notes.push(L(`Cíle: ${[TCUR, TNEXT].filter(Boolean).map(y => `${y} = ${TG[y]} %`).join(', ')}.`, `Targets: ${[TCUR, TNEXT].filter(Boolean).map(y => `${y} = ${TG[y]} %`).join(', ')}.`));
      if (showAs) notes.push(L('Assessor = Maturity po assessmentu v %.', 'Assessor = Maturity after the assessment in %.'));
      if (C.some(c => c.stats.self == null)) notes.push(L('Kód s „(–)“ nemá skóre a čára jím nevede.', 'A code marked “(–)” has no score and is left out of the line.'));
      s.addText(bullets(notes, 12), { x: x2, y: TOP + 0.45, w: w2, h: 2.9, fontFace: FB, valign: 'top', margin: 0 });
      txt(s, L('Dimenze', 'Dimensions'), x2, TOP + 3.45, w2, 0.35, { fontSize: 14, bold: true, color: COL.blue });
      Object.entries(D).forEach(([k, v], i) => { s.addShape(pptx.ShapeType.rect, { x: x2, y: TOP + 3.9 + i * 0.34 + 0.04, w: 0.16, h: 0.16, fill: { color: DIMC[k] }, line: { color: DIMC[k], width: 0 } }); txt(s, `${k}  ${v}  ·  ${C.filter(c => c.dim == k).map(c => c.code).join(', ')}`, x2 + 0.28, TOP + 3.9 + i * 0.34, w2 - 0.28, 0.28, { fontSize: 11 }); });
    }
    /* tabulky po dimenzích */
    const head = [L('Kód', 'Code'), L('Koncept', 'Concept'), L('Záznamy', 'Records'), L('Sebehodnocení', 'Self-assessment'), ...(TNEXT ? [`${L('Cíl', 'Target')} ${TNEXT}`, L('Rozdíl', 'Gap'), L('Stav', 'Status')] : []), ...(showAs ? ['Assessor M', 'Assessor D'] : [])];
    [[1, 2], [3, 4, 5]].forEach((g, gi) => {
      const s = slide(L('Plnění cíle podle konceptů', 'Target attainment by concept') + ` (${gi + 1}/2)`, g.map(d => `${d} ${D[d]}`).join(' · ') + L('   |   Záznamy = ve skóre (číselné + převedené Ano/Ne); tučně = méně než 3', '   |   Records = in the score (numeric + converted Y/N); bold = fewer than 3'));
      const rows = [head.map(th)];
      C.filter(c => g.includes(c.dim)).forEach((c, ri) => {
        const fill = { color: ri % 2 ? COL.rowGrey : COL.white }, st = stc(c), thin = c.stats.selfN < 3;
        const cell = (t, x = {}) => ({ text: String(t), options: Object.assign({ fill, fontSize: 10.5, align: 'center', color: COL.black, fontFace: FB }, x) });
        const stTxt = [{ text: '■ ', options: { color: STM[st], fontSize: 12 } }, { text: stLabel(st), options: { color: COL.black, fontSize: 10 } }];
        rows.push([
          cell(c.code, { bold: true, color: COL.blue }), cell(cn(c), { align: 'left' }),
          cell(c.stats.selfNbin ? `${c.stats.selfN} (${c.stats.selfNnum}+${c.stats.selfNbin})` : String(c.stats.selfN), thin ? { bold: true } : {}),
          cell(fp(c.stats.self), { bold: true, color: COL.blue }),
          ...(TNEXT ? [cell(fpp(target(TNEXT, c.code))), cell(c.stats.self != null ? dpp(pc(c.stats.self) - target(TNEXT, c.code)) : '–'), { text: stTxt, options: { fill, align: 'left', fontFace: FB } }] : []),
          ...(showAs ? [cell(fmt(S.asM(c.code))), cell(fmt(S.asD(c.code)))] : [])
        ]);
      });
      const fixed = [0.6, 0, 1.25, 1.35, ...(TNEXT ? [1.0, 0.95, 2.35] : []), ...(showAs ? [1.0, 1.0] : [])];
      fixed[1] = CW - fixed.reduce((a, b) => a + b, 0);
      s.addTable(rows, { x: X0, y: TOP, w: CW, colW: fixed, fontFace: FB, border: { type: 'solid', pt: 0.5, color: 'FFFFFF' }, rowH: 0.34, valign: 'middle', margin: [0.02, 0.06, 0.02, 0.06] });
    });
    /* oblasti */
    {
      const s = slide(L('Oblasti závodu', 'Plant areas'), L(`Sebehodnocení v % a počet Pulse Checků${TNEXT ? ' · cíl ' + TNEXT + ' = ' + TG[TNEXT] + ' %' : ''}`, `Self-assessment in % and number of Pulse Checks${TNEXT ? ' · ' + TNEXT + ' target = ' + TG[TNEXT] + ' %' : ''}`));
      const chartOpts = (title, max, unit) => ({ barDir: 'bar', catAxisOrientation: 'maxMin', showValue: true, dataLabelFontSize: 11, dataLabelFontFace: FB, dataLabelColor: COL.black, catAxisLabelFontSize: 12, catAxisLabelFontFace: FB, catAxisLabelColor: COL.black, valAxisLabelFontSize: 9, valAxisLabelFontFace: FB, valAxisLabelColor: COL.muted, valGridLine: { color: COL.grey40, size: 0.5 }, showTitle: true, title, titleFontSize: 14, titleFontFace: FB, titleColor: COL.blue, barGapWidthPct: 45, ...(max ? { valAxisMinVal: 0, valAxisMaxVal: max, valAxisMajorUnit: 20 } : {}), ...(unit ? { dataLabelFormatCode: unit } : {}) });
      s.addChart(pptx.ChartType.bar, [{ name: L('Sebehodnocení', 'Self-assessment'), labels: AS_, values: M.areaSelf.map(a => pc(a.mean) ?? 0) }], Object.assign({ x: X0, y: TOP, w: CW * 0.56, h: BOTTOM - TOP - 0.45, chartColors: [COL.cyan] }, chartOpts(L('Sebehodnocení (%)', 'Self-assessment (%)'), 100, '0" %"')));
      s.addChart(pptx.ChartType.bar, [{ name: 'n', labels: AS_, values: M.areaSelf.map(a => a.nAll) }], Object.assign({ x: X0 + CW * 0.6, y: TOP, w: CW * 0.4, h: BOTTOM - TOP - 0.45, chartColors: [COL.blue] }, chartOpts(L('Počet validních Pulse Checků', 'Valid Pulse Checks'))));
      if (hasFind && AN.areaNote) txt(s, AN.areaNote[o.lang], X0, BOTTOM - 0.35, CW, 0.4, { fontSize: 12, italic: true, color: COL.blue, valign: 'bottom' });
    }
    /* pokrytí */
    {
      const s = slide(L('Pokrytí: koncept × oblast', 'Coverage: concept × area'), L('Počet validních Pulse Checků; prázdné pole = o místě data nic neříkají', 'Number of valid Pulse Checks; empty cell = no data for that place'));
      const shade = n => !n ? COL.white : n <= 2 ? COL.cyan20 : n <= 4 ? COL.cyan40 : n <= 7 ? COL.cyan : COL.blue;
      const rows = [[th(''), ...AS_.map(a => ({ text: a, options: { bold: true, color: COL.white, fill: { color: COL.cyan }, fontSize: 9, align: 'center', fontFace: FB } }))]];
      C.forEach((c, ri) => rows.push([{ text: `${c.code}  ${cn(c)}`, options: { fontSize: 8.5, color: COL.black, fill: { color: ri % 2 ? COL.rowGrey : COL.white }, fontFace: FB } }, ...c.areas.map(n => ({ text: n ? String(n) : '', options: { fontSize: 8.5, align: 'center', bold: true, fill: { color: shade(n) }, color: n > 4 ? COL.white : COL.blue, fontFace: FB } }))]));
      const first = 4.1; s.addTable(rows, { x: X0, y: TOP - 0.05, w: CW, colW: [first, ...AS_.map(() => (CW - first) / AS_.length)], border: { type: 'solid', pt: 0.5, color: 'FFFFFF' }, rowH: 0.188, margin: 0.02, valign: 'middle' });
    }

    /* ---------- 2 Kvalita dat ---------- */
    divider(secNum('q'), sections[1].t, sections[1].d);
    {
      const s = slide(L('Na čem skóre stojí', 'What the score rests on'), L('Kvalita a reprezentativnost dat z Pulse Checkingu', 'Quality and representativeness of the Pulse Checking data'));
      const tw = (CW - 3 * 0.25) / 4;
      [[`${M.valid}`, L(`validních z ${M.total} záznamů`, `valid of ${M.total} records`)], [M.yes != null ? `${M.yes} %` : '–', L('odpovědí „Ano“ u starších záznamů', '“Yes” answers in older records')], [`${Math.round(M.empty / M.valid * 100)} %`, L('prázdných nebo obecných příležitostí', 'empty or generic opportunities')], [`${Math.round(M.top6 / M.valid * 100)} %`, L('záznamů od 6 autorů', 'records from 6 authors')]]
        .forEach((t, i) => kpi(s, X0 + i * (tw + 0.25), TOP, tw, 1.15, t[0], t[1], 'grey'));
      const cy = TOP + 1.45, ch = BOTTOM - cy - 0.5;
      const nd = Object.entries(M.numdist);
      const bo = (title) => ({ chartColors: [COL.cyan], showValue: true, dataLabelFontSize: 10, dataLabelFontFace: FB, catAxisLabelFontFace: FB, valAxisLabelFontFace: FB, catAxisLabelFontSize: 11, valAxisLabelFontSize: 9, valAxisLabelColor: COL.muted, showTitle: true, title, titleFontSize: 13, titleFontFace: FB, titleColor: COL.blue, valGridLine: { color: COL.grey40, size: 0.5 }, barGapWidthPct: 50 });
      if (M.nnum) s.addChart(pptx.ChartType.bar, [{ name: L('Odpovědi', 'Answers'), labels: nd.map(e => e[0]), values: nd.map(e => e[1]) }], Object.assign({ x: X0, y: cy, w: CW / 2 - 0.2, h: ch }, bo(L(`Číselná škála 0–5: rozložení odpovědí (${M.nnum} záznamů)`, `0–5 scale: answer distribution (${M.nnum} records)`))));
      const md = Object.entries(M.matdist);
      s.addChart(pptx.ChartType.bar, [{ name: L('Záznamy', 'Records'), labels: md.map(e => ml(e[0])), values: md.map(e => e[1]) }], Object.assign({ x: X0 + CW / 2 + 0.2, y: cy, w: CW / 2 - 0.2, h: ch }, bo(L(`Slovní popisek zralosti (průměr ${fp(M.labelMean)}, mimo skóre)`, `Verbal maturity label (mean ${fp(M.labelMean)}, not in score)`)), { chartColors: [COL.blue] }));
      txt(s, S.scoreBasis(), X0, BOTTOM - 0.4, CW, 0.45, { fontSize: 9, italic: true, color: COL.muted, valign: 'bottom' });
    }
    {
      const tr = M.trend.filter(t => t.mean != null || t.label != null);
      if (tr.length > 1) {
        const s = slide(L('Trend sebehodnocení', 'Self-assessment trend'), L('Pololetí · skóre v % proti cílům', 'Half-years · score in % against targets'));
        const labels = tr.map(t => t.h);
        const data = [{ name: L('Skóre (kontrolní otázky)', 'Score (check questions)'), labels, values: tr.map(t => t.mean != null ? pc(t.mean) : null) }];
        const colors = [COL.cyan];
        if (TNEXT) { data.push({ name: `${L('Cíl', 'Target')} ${TNEXT}`, labels, values: tr.map(() => TG[TNEXT]) }); colors.push(COL.blue); }
        if (TCUR) { data.push({ name: `${L('Cíl', 'Target')} ${TCUR}`, labels, values: tr.map(() => TG[TCUR]) }); colors.push(COL.grey); }
        data.push({ name: L('Slovní popisek (srovnání)', 'Verbal label (comparison)'), labels, values: tr.map(t => t.label != null ? pc(t.label) : null) }); colors.push(COL.cyan40);
        s.addChart(pptx.ChartType.line, data, { x: X0, y: TOP, w: CW * 0.66, h: BOTTOM - TOP - 0.1, chartColors: colors, lineSize: 2.5, lineDataSymbol: 'circle', lineDataSymbolSize: 7, displayBlanksAs: 'gap',
          valAxisMinVal: 50, valAxisMaxVal: 90, valAxisMajorUnit: 10, valAxisLabelFormatCode: '0" %"', valAxisLabelFontFace: FB, valAxisLabelFontSize: 10, valAxisLabelColor: COL.muted, catAxisLabelFontFace: FB, catAxisLabelFontSize: 12,
          showValue: false, showLegend: true, legendPos: 'b', legendFontSize: 11, legendFontFace: FB, valGridLine: { color: COL.grey40, size: 0.5 } });
        const x2 = X0 + CW * 0.7, w2 = CW * 0.3;
        txt(s, L('Hodnoty', 'Values'), x2, TOP, w2, 0.4, { fontSize: 16, bold: true, color: COL.blue });
        const rows = [[th(L('Pololetí', 'Half-year')), th(L('Skóre', 'Score')), th('n')]];
        tr.forEach((t, i) => { const fill = { color: i % 2 ? COL.rowGrey : COL.white }; rows.push([{ text: t.h, options: { fill, fontFace: FB, fontSize: 11 } }, { text: fp(t.mean), options: { fill, fontFace: FB, fontSize: 11, bold: true, color: COL.blue, align: 'center' } }, { text: `${t.n}${t.n - t.nNum ? ` (${t.n - t.nNum} ${L('převed.', 'conv.')})` : ''}`, options: { fill, fontFace: FB, fontSize: 10, align: 'center' } }]); });
        s.addTable(rows, { x: x2, y: TOP + 0.5, w: w2, colW: [w2 * 0.32, w2 * 0.25, w2 * 0.43], border: { type: 'solid', pt: 0.5, color: 'FFFFFF' }, rowH: 0.36, valign: 'middle', margin: 0.05 });
        const bm = M.binaryMap || {};
        txt(s, M.includeBinary && M.selfNbin ? L(`Pololetí bez číselných záznamů stojí na převedených Ano/Ne (Ano = ${fmt(bm['Ano'])}, Ne = ${fmt(bm['Ne'])}). Pololetí se liší složením vzorku, rozdíl nemusí znamenat skutečnou změnu.`, `Half-years without numeric records rest on converted Yes/No (Yes = ${fmt(bm['Ano'])}, No = ${fmt(bm['Ne'])}). Half-years differ in sample mix; a difference need not be a real change.`) : L('Pololetí se liší složením vzorku, rozdíl nemusí znamenat skutečnou změnu.', 'Half-years differ in sample mix; a difference need not be a real change.'), x2, TOP + 0.6 + 0.36 * (tr.length + 1), w2, 1.6, { fontSize: 11, italic: true, color: COL.muted });
      }
    }

    /* ---------- 3 Assessment ---------- */
    if (showAs || showTour) {
      const sec = sections.find(x => x.key === 'as'); divider(secNum('as'), sec.t, sec.d);
      if (showAs) {
        const s = slide(L('Hodnocení assessora', 'Assessor scoring'), L(`${filled.length} z ${C.length} konceptů vyplněno`, `${filled.length} of ${C.length} concepts completed`));
        const kw = (CW - 3 * 0.25) / 4;
        kpi(s, X0, TOP, kw, 1.45, ci == null ? '–' : `${Math.round(ci)} %`, L('CI skóre = 40 % M + 40 % D + 20 % SQCDPE', 'CI score = 40 % M + 40 % D + 20 % SQCDPE'), 'cyan');
        kpi(s, X0 + (kw + 0.25), TOP, kw, 1.45, fmt(avgM), L('Ø Maturity (0–5)', 'Ø Maturity (0–5)'), 'grey');
        kpi(s, X0 + 2 * (kw + 0.25), TOP, kw, 1.45, fmt(avgD), L('Ø Deployment (0–5)', 'Ø Deployment (0–5)'), 'grey');
        kpi(s, X0 + 3 * (kw + 0.25), TOP, kw, 1.45, S.SQ != null ? `${S.SQ} %` : '–', 'SQCDPE', 'grey');
        const labels = C.map(c => c.code);
        s.addChart(pptx.ChartType.bar, [{ name: 'Maturity', labels, values: C.map(c => S.asM(c.code) ?? 0) }, { name: 'Deployment', labels, values: C.map(c => S.asD(c.code) ?? 0) }], {
          x: X0, y: TOP + 1.7, w: CW, h: BOTTOM - TOP - 2.0, chartColors: [COL.cyan, COL.blue], valAxisMinVal: 0, valAxisMaxVal: 5, valAxisMajorUnit: 1, catAxisLabelFontSize: 10, catAxisLabelFontFace: FB, valAxisLabelFontSize: 9, valAxisLabelFontFace: FB, showLegend: true, legendPos: 't', legendFontSize: 11, legendFontFace: FB, valGridLine: { color: COL.grey40, size: 0.5 } });
        if (filled.length < C.length) txt(s, L('Neúplné hodnocení – skóre je předběžné.', 'Incomplete scoring – the score is preliminary.'), X0, BOTTOM - 0.25, CW, 0.3, { fontSize: 10, italic: true, color: COL.muted, valign: 'bottom' });
      }
      if (showTour) {
        const s = slide(L('Shopfloor tour – kam se zaměřit', 'Shopfloor tour – where to focus'), L('Místa, kde komentáře ukazují největší slabiny', 'Places where the comments show the largest weaknesses'));
        const rows = [[th(L('Místo', 'Place')), th(L('Co ověřit', 'What to verify')), th(L('Koncepty', 'Concepts'))]];
        AN.tour[o.lang].forEach((t, i) => { const fill = { color: i % 2 ? COL.rowGrey : COL.white }; rows.push([{ text: t[0], options: { bold: true, fill, color: COL.blue, fontFace: FB } }, { text: t[1], options: { fill, fontFace: FB, color: COL.black } }, { text: t[2], options: { fill, align: 'center', fontFace: FB, color: COL.black } }]); });
        s.addTable(rows, { x: X0, y: TOP, w: CW, colW: [3.5, CW - 5.3, 1.8], fontSize: 12, border: { type: 'solid', pt: 0.5, color: 'FFFFFF' }, rowH: 0.44, valign: 'middle', margin: [0.04, 0.1, 0.04, 0.1] });
      }
    }

    /* ---------- 4 Příloha: koncepty ---------- */
    if (o.detail) {
      const sec = sections.find(x => x.key === 'app'); divider(secNum('app'), sec.t, sec.d);
      C.forEach(c => {
        const st = c.stats, stt = stc(c);
        const s = slide(`${c.code}  ${cn(c)}`, `${c.dim} ${D[c.dim]}`);
        const mets = [[fp(st.self), L(`sebehodnocení · n = ${st.selfN}`, `self-assessment · n = ${st.selfN}`), 'cyan']];
        if (TNEXT) mets.push([fpp(target(TNEXT, c.code)), `${L('cíl', 'target')} ${TNEXT}`, 'grey'], [st.self != null ? dpp(pc(st.self) - target(TNEXT, c.code)) : '–', L('rozdíl k cíli', 'gap to target'), 'grey']);
        mets.push([String(st.n), L(`záznamů · ${st.areas} oblastí`, `records · ${st.areas} areas`), 'grey'], [fp(st.label), L('slovní popisek', 'verbal label'), 'grey']);
        if (showAs && S.asM(c.code) != null) mets.push([`${fmt(S.asM(c.code))} / ${fmt(S.asD(c.code))}`, 'Assessor M / D', 'grey']);
        const gapW = 0.18, mw = (CW - gapW * (mets.length - 1)) / mets.length;
        mets.forEach((mm, i) => kpi(s, X0 + i * (mw + gapW), TOP - 0.05, mw, 1.0, mm[0], mm[1], mm[2]));
        if (TNEXT && st.self != null) { marker(s, X0 + mw - 0.34, TOP + 0.08, stt, 0.18); }
        const yb = TOP + 1.2;
        const lw = hasFind ? 7.0 : 0, rx = hasFind ? X0 + 7.3 : X0, rw = hasFind ? CW - 7.3 : CW;
        if (hasFind) {
          const totLen = ['plus', 'minus', 'check'].reduce((a, k) => a + (cl(c, k) || []).join(' ').length, 0);
          const fs = totLen > 1100 ? 9 : totLen > 850 ? 9.5 : totLen > 650 ? 10 : 11;
          const parts = [];
          const secT = (title, arr, bcol) => { if (!arr || !arr.length) return; parts.push({ text: title, options: { bold: true, color: COL.blue, fontSize: fs + 1.5, breakLine: true, paraSpaceBefore: parts.length ? 6 : 0, paraSpaceAfter: 2 } }); arr.forEach(t => parts.push({ text: t, options: { bullet: { code: '25A0', color: bcol, indent: 14 }, fontSize: fs, color: COL.black, paraSpaceAfter: 2, breakLine: true } })); };
          secT(L('Doložené silné stránky', 'Evidenced strengths'), cl(c, 'plus'), COL.cyan);
          secT(L('Slabiny, rozpory a rizika', 'Weaknesses, contradictions and risks'), cl(c, 'minus'), COL.orange);
          secT(L('Ověřit při assessmentu', 'Verify during the assessment'), cl(c, 'check'), COL.blue);
          if (parts.length) s.addText(parts, { x: X0, y: yb, w: lw, h: BOTTOM - yb, fontFace: FB, valign: 'top', margin: 0 });
        }
        txt(s, L('Kontrolní otázky', 'Check questions'), rx, yb, rw, 0.32, { fontSize: 12.5, bold: true, color: COL.blue });
        const qn = c.q.length || 1, qh = Math.min(0.82, (BOTTOM - yb - 0.4) / qn);
        c.q.forEach((q, k) => {
          const y = yb + 0.38 + k * qh;
          let t = S.qt(c, k); if (t.length > 125) t = t.slice(0, 122).replace(/\s+\S*$/, '') + '…';
          txt(s, (q.rev ? L('[obrácená] ', '[reversed] ') : '') + t, rx, y, rw, qh * 0.55, { fontSize: 9, color: COL.black });
          const bw = rw - 1.35, by = y + qh * 0.58;
          const val = q.nn ? q.mean / 5 : (q.nb ? q.yes / q.nb : null);
          s.addShape(pptx.ShapeType.rect, { x: rx, y: by, w: bw, h: 0.12, fill: { color: COL.grey40 }, line: { color: COL.grey40, width: 0 } });
          if (val) s.addShape(pptx.ShapeType.rect, { x: rx, y: by, w: Math.max(bw * val, 0.02), h: 0.12, fill: { color: q.nb && !q.nn && val < 0.75 && !q.rev ? COL.orange : COL.cyan }, line: { type: 'none' } });
          const lab = [q.nn ? `Ø ${fmt(q.mean)}` : '', q.nb ? `${Math.round(q.yes / q.nb * 100)} % ${L('Ano', 'Yes')}` : ''].filter(Boolean).join(' · ') || '–';
          txt(s, lab, rx + bw + 0.08, by - 0.08, 1.3, 0.28, { fontSize: 9, bold: true, color: COL.blue });
        });
      });
    }

    /* ---------- závěr („End Slide“) ---------- */
    {
      const s = pptx.addSlide(); s.background = { color: COL.white };
      if (logo) s.addImage({ data: logo.cyan, x: PX(123), y: PX(110), w: PX(70) * logo.ratio, h: PX(70) });
      else txt(s, `${CFG.company}\n${L('závod', 'plant')} ${CFG.plant}`, PX(123), PX(110), PX(400), PX(140), { fontFace: FH, fontSize: 22, color: COL.cyan });
      para(s, [[152, 0], [1360, 0], [1360, 1080], [0, 1080]], 560, 0, 1360, 1080, COL.cyan);
      txt(s, L('Děkujeme', 'Thank you'), PX(864), PX(380), PX(980), PX(200), { fontFace: FH, fontSize: 88, color: COL.white, valign: 'middle' });
      txt(s, `CI ${CFG.plant} · ${dateFmt(new Date().toISOString().slice(0, 10))}`, PX(870), PX(590), PX(900), PX(60), { fontSize: 20, italic: true, color: COL.white });
    }
    return await pptx.write({ outputType: 'blob' });
  }
  window.CIPptx = { build };
})();
