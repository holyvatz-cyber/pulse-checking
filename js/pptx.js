/* Export prezentace PPTX v korporátním designu Knauf Insulation (PptxGenJS, nativní grafy). */
(function () {
  const CFG = window.CI_CONFIG;
  const COL = { cyan: '0099DE', blue: '003778', orange: 'F06E00', dgreen: '004B46', lgreen: '87C15F', yellow: 'FFD25C', grey: 'CFD7D9', grey2: 'EBEEF0', cyan20: 'CCEBF8', cyan40: '99D6F2', text: '1F2D3D', muted: '5B6B7B', white: 'FFFFFF', orange40: 'FAC69A' };
  const DIMC = { 1: COL.cyan, 2: COL.dgreen, 3: COL.lgreen, 4: COL.orange, 5: COL.blue };
  const F = 'Arial';
  const W = 13.333, H = 7.5, X0 = 0.55, CW = W - 2 * X0;

  async function build(o) {
    const S = window.CIApp.get(); const { C, M, AN, L, fmt, rng, cn, cl, ev, ml, dateFmt, DIMN, AREA_SHORT } = S;
    const { filled, avgM, avgD, ci } = window.CIApp.ciScore();
    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE';
    pptx.author = `${CFG.company} ${CFG.plant} – CI`; pptx.company = CFG.company;
    pptx.title = L('CI Maturity – Pulse Checking', 'CI Maturity – Pulse Checking');
    pptx.theme = { headFontFace: F, bodyFontFace: F };
    const hasFind = !!(o.hyp && AN);
    const { TG, TNEXT, TCUR, target, pc, fp, fpp, dpp, stc, stLabel } = S;
    const STX = { ok: '4F8A2C', mid: 'C48A00', low: COL.orange, none: COL.muted, na: COL.cyan };
    const showAs = o.assessor && C.some(c => S.asM(c.code) != null);
    const footer = L(`${CFG.company} | ${CFG.plant} · CI Maturity – Pulse Checking · interní`, `${CFG.company} | ${CFG.plant} · CI Maturity – Pulse Checking · internal`);
    let logoData = null;
    if (CFG.logo) { try { const r = await fetch(CFG.logo); if (r.ok) { const b = await r.blob(); logoData = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(b); }); } } catch (e) { logoData = null; } }

    pptx.defineSlideMaster({
      title: 'KI', background: { color: COL.white },
      objects: [
        { rect: { x: 0, y: 0, w: W, h: 0.09, fill: { color: COL.cyan } } },
        { line: { x: X0, y: H - 0.48, w: CW, h: 0, line: { color: COL.grey, width: 0.75 } } },
        { text: { text: footer, options: { x: X0, y: H - 0.44, w: 9, h: 0.3, fontFace: F, fontSize: 9, color: COL.muted } } },
        ...(logoData ? [{ image: { x: W - X0 - 1.5, y: 0.25, w: 1.5, h: 0.5, data: logoData, sizing: { type: 'contain', w: 1.5, h: 0.5 } } }] : [])
      ],
      slideNumber: { x: W - X0 - 0.6, y: H - 0.44, w: 0.6, h: 0.3, fontFace: F, fontSize: 9, color: COL.muted, align: 'right' }
    });
    const slide = (title, sub) => {
      const s = pptx.addSlide({ masterName: 'KI' });
      s.addText(title, { x: X0, y: 0.32, w: CW - (logoData ? 1.7 : 0), h: 0.6, fontFace: F, fontSize: 24, bold: true, color: COL.blue, margin: 0 });
      s.addShape(pptx.ShapeType.rect, { x: X0, y: 0.98, w: 0.9, h: 0.05, fill: { color: COL.cyan }, line: { color: COL.cyan } });
      if (sub) s.addText(sub, { x: X0, y: 1.08, w: CW, h: 0.4, fontFace: F, fontSize: 12, color: COL.muted, margin: 0 });
      return s;
    };
    const txt = (s, t, x, y, w, h, opt = {}) => s.addText(t, Object.assign({ x, y, w, h, fontFace: F, fontSize: 12, color: COL.text, margin: 0, valign: 'top' }, opt));
    const bullets = (arr, size = 11, color = COL.text, bulletColor = COL.cyan) => arr.map(t => ({ text: t, options: { bullet: { code: '25A0', color: bulletColor }, fontSize: size, color, paraSpaceAfter: 4, breakLine: true } }));
    const tile = (s, x, y, w, h, val, label, color) => {
      s.addShape(pptx.ShapeType.rect, { x, y, w, h, fill: { color: COL.grey2 }, line: { color: COL.grey2 } });
      txt(s, val, x + 0.2, y + 0.15, w - 0.4, h * 0.55, { fontSize: 40, bold: true, color, valign: 'middle' });
      txt(s, label, x + 0.2, y + h * 0.62, w - 0.4, h * 0.35, { fontSize: 11, color: COL.muted });
    };
    const AS_ = AREA_SHORT(), D = DIMN();
    const range = `${dateFmt(M.first)} – ${dateFmt(M.last)}`;

    /* 1 Title */
    {
      const s = pptx.addSlide();
      s.background = { color: COL.white };
      s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.45, h: H, fill: { color: COL.cyan }, line: { color: COL.cyan } });
      s.addShape(pptx.ShapeType.rect, { x: 0.45, y: 0, w: 0.12, h: H, fill: { color: COL.blue }, line: { color: COL.blue } });
      if (logoData) s.addImage({ data: logoData, x: W - 2.6, y: 0.5, w: 2, h: 0.7, sizing: { type: 'contain', w: 2, h: 0.7 } });
      txt(s, `${CFG.company.toUpperCase()}  |  ${L('ZÁVOD', 'PLANT')} ${CFG.plant.toUpperCase()}`, 1.2, 1.7, 10, 0.4, { fontSize: 14, bold: true, color: COL.cyan, charSpacing: 1 });
      txt(s, 'CI Maturity – Pulse Checking', 1.2, 2.2, 11, 1, { fontSize: 44, bold: true, color: COL.blue });
      txt(s, L('Podklad pro CI Assessment', 'Input for the CI Assessment'), 1.2, 3.25, 11, 0.6, { fontSize: 24, color: COL.blue });
      txt(s, L(`Data: ${M.valid} validních Pulse Checků (${range}), ${M.covered} z ${C.length} konceptů CI Assessment Frameworku 2024`, `Data: ${M.valid} valid Pulse Checks (${range}), ${M.covered} of ${C.length} concepts of the CI Assessment Framework 2024`), 1.2, 4.3, 11, 0.4, { fontSize: 13, color: COL.text });
      if (S.ranged) txt(s, `${L('Období', 'Period')}: ${S.rangeLabel()}`, 1.2, 3.85, 11, 0.4, { fontSize: 16, bold: true, color: COL.cyan });
      txt(s, `${L('Vytvořeno', 'Created')} ${dateFmt(new Date().toISOString().slice(0, 10))}`, 1.2, 4.75, 11, 0.4, { fontSize: 13, color: COL.muted });
      txt(s, L('Interní pracovní podklad – sebehodnocení z Pulse Checkingu proti cílům, nikoli výsledek CI Assessmentu.', 'Internal working document – Pulse Checking self-assessment against targets, not a CI Assessment result.'), 1.2, 6.5, 11, 0.4, { fontSize: 11, italic: true, color: COL.orange });
    }

    /* 2 Summary */
    {
      const s = slide(L('Shrnutí', 'Summary'), (S.ranged ? S.rangeLabel() + ' · ' : '') + L(`${M.valid} validních z ${M.total} záznamů · ${range}`, `${M.valid} valid of ${M.total} records · ${range}`));
      const sp = pc(M.selfMean), tw = 4.0;
      tile(s, X0, 1.65, tw, 1.65, fpp(sp), L(`Sebehodnocení – kontrolní otázky (${M.selfN} záznamů)`, `Self-assessment – check questions (${M.selfN} records)`), COL.cyan);
      [TCUR, TNEXT].filter(Boolean).forEach((y, i) => {
        const x = X0 + (i + 1) * (tw + 0.25), ok = sp != null && sp >= TG[y];
        tile(s, x, 1.65, tw, 1.65, fpp(TG[y]), L(`Cíl ${y}`, `Target ${y}`) + (sp != null ? `  ·  ${ok ? '✓ ' : ''}${dpp(sp - TG[y])}` : ''), i === 0 ? COL.muted : COL.blue);
      });
      const gap = S.areaGap();
      const facts = [];
      const sc = C.filter(c => c.stats.self != null), below = sc.filter(c => stc(c) !== 'ok');
      if (TNEXT && sc.length) facts.push(L(`${below.length} z ${sc.length} konceptů s daty je pod cílem ${TNEXT}${below.length ? ': ' + below.map(c => `${c.code} ${fp(c.stats.self)}`).join(', ') : ''}.`, `${below.length} of ${sc.length} concepts with data are below the ${TNEXT} target${below.length ? ': ' + below.map(c => `${c.code} ${fp(c.stats.self)}`).join(', ') : ''}.`));
      if (M.yes != null) facts.push(L(`${M.yes} % odpovědí „Ano“ na binární škále; ${M.allyes} z ${M.nbin} záznamů nemá jediné „Ne“ – stropový efekt.`, `${M.yes} % “Yes” on the binary scale; ${M.allyes} of ${M.nbin} records contain no “No” – ceiling effect.`));
      if (M.noScore) facts.push(L(`${M.noScore} z ${C.length} konceptů nemá žádné číselné hodnocení, dalších ${M.thinScore} jen 1–2 záznamy – skóre stojí na ${M.selfN} záznamech.`, `${M.noScore} of ${C.length} concepts have no numeric scores, another ${M.thinScore} only 1–2 records – the score rests on ${M.selfN} records.`));
      facts.push(L(`${M.best}× „Jsme v tom nejlepší v Knauf“, z toho ${M.bestEmpty}× bez konkrétní příležitosti ke zlepšení.`, `${M.best}× “Best in Knauf”, ${M.bestEmpty}× without a concrete improvement opportunity.`));
      if (gap) facts.push(L(`Vedení se hodnotí ${fp(gap.mg)}, ${gap.lowName} ${fp(gap.low)}.`, `Management rates itself ${fp(gap.mg)}, ${gap.lowName} ${fp(gap.low)}.`));
      facts.push(L(`${M.lowCount} z ${C.length} konceptů má méně než ${CFG.minRecords} validních záznamů; ${Math.round(M.top6 / M.valid * 100)} % záznamů pochází od 6 autorů.`, `${M.lowCount} of ${C.length} concepts have fewer than ${CFG.minRecords} valid records; ${Math.round(M.top6 / M.valid * 100)} % of records come from 6 authors.`));
      facts.push(L(`${Math.round(M.empty / M.valid * 100)} % polí „Příležitosti“ je prázdných nebo obecných.`, `${Math.round(M.empty / M.valid * 100)} % of “Opportunities” fields are empty or generic.`));
      const colW = hasFind && AN.signals ? CW / 2 - 0.2 : CW;
      txt(s, L('Plnění cíle a kvalita dat', 'Target attainment and data quality'), X0, 3.6, colW, 0.35, { fontSize: 14, bold: true, color: COL.blue });
      s.addText(bullets(facts, 12), { x: X0, y: 4.0, w: colW, h: 2.8, fontFace: F, valign: 'top', margin: 0 });
      if (hasFind && AN.signals) {
        txt(s, L('Nejsilnější signály', 'Strongest signals'), X0 + CW / 2 + 0.2, 3.6, colW, 0.35, { fontSize: 14, bold: true, color: COL.blue });
        s.addText(bullets(AN.signals[o.lang], 12, COL.text, COL.orange), { x: X0 + CW / 2 + 0.2, y: 4.0, w: colW, h: 2.5, fontFace: F, valign: 'top', margin: 0 });
        txt(s, L(`Analýza CI k ${dateFmt(AN.date)} (${AN.basedOn} záznamů, celé období)`, `CI analysis of ${dateFmt(AN.date)} (${AN.basedOn} records, full period)`), X0 + CW / 2 + 0.2, 6.6, colW, 0.3, { fontSize: 9, italic: true, color: COL.muted });
      }
    }

    /* 3 Radar */
    {
      const s = slide(L('Sebehodnocení proti cílům – 25 konceptů', 'Self-assessment against targets – 25 concepts'), L('Průměr kontrolních otázek 0–5 v %', 'Mean of check questions 0–5 in %'));
      const labels = C.map(c => c.stats.self != null ? c.code : c.code + ' (–)');
      const data = [{ name: L('Sebehodnocení', 'Self-assessment'), labels, values: C.map(c => c.stats.self != null ? pc(c.stats.self) : null) }];
      const colors = [COL.cyan];
      if (TNEXT) { data.push({ name: L(`Cíl ${TNEXT}`, `Target ${TNEXT}`), labels, values: C.map(c => target(TNEXT, c.code)) }); colors.push(COL.blue); }
      if (TCUR) { data.push({ name: L(`Cíl ${TCUR}`, `Target ${TCUR}`), labels, values: C.map(c => target(TCUR, c.code)) }); colors.push(COL.grey); }
      if (showAs) { data.push({ name: 'Assessor Maturity', labels, values: C.map(c => S.asM(c.code) != null ? pc(S.asM(c.code)) : null) }); colors.push(COL.lgreen); }
      s.addChart(pptx.ChartType.radar, data, { x: X0, y: 1.45, w: 7.6, h: 5.55, radarStyle: 'marker', displayBlanksAs: 'gap', chartColors: colors, lineSize: 2, lineDataSymbolSize: 5,
        valAxisMinVal: 0, valAxisMaxVal: 100, valAxisMajorUnit: 20, valAxisLabelFontSize: 8, valAxisLabelFontFace: F, catAxisLabelFontSize: 10, catAxisLabelFontFace: F, catAxisLabelColor: COL.blue,
        showLegend: true, legendPos: 'b', legendFontSize: 10, legendFontFace: F });
      const x2 = X0 + 7.9, w2 = CW - 7.9;
      txt(s, L('Jak číst graf', 'How to read the chart'), x2, 1.6, w2, 0.35, { fontSize: 14, bold: true, color: COL.blue });
      const notes = [L(`Sebehodnocení = průměr číselných odpovědí na kontrolní otázky (0–5) v % (5 = 100 %), ${M.selfN} záznamů od ${dateFmt(M.firstNum)}; starší záznamy Ano/Ne nevstupují.`, `Self-assessment = mean of numeric check-question answers (0–5) in % (5 = 100 %), ${M.selfN} records since ${dateFmt(M.firstNum)}; older Yes/No records not included.`)];
      if (TNEXT) notes.push(L(`Cíle: ${[TCUR, TNEXT].filter(Boolean).map(y => `${y} = ${TG[y]} %`).join(', ')}.`, `Targets: ${[TCUR, TNEXT].filter(Boolean).map(y => `${y} = ${TG[y]} %`).join(', ')}.`));
      if (showAs) notes.push(L('Assessor = Maturity zadaná po assessmentu, převedená na %.', 'Assessor = Maturity entered after the assessment, as %.'));
      if (C.some(c => c.stats.self == null)) notes.push(L('Kód s „(–)“ nemá žádné číselné hodnocení a čára jím nevede.', 'A code marked “(–)” has no numeric scores and is left out of the line.'));
      s.addText(bullets(notes, 11), { x: x2, y: 2.0, w: w2, h: 2.6, fontFace: F, valign: 'top', margin: 0 });
      txt(s, L('Dimenze', 'Dimensions'), x2, 4.8, w2, 0.3, { fontSize: 12, bold: true, color: COL.blue });
      Object.entries(D).forEach(([k, v], i) => { s.addShape(pptx.ShapeType.rect, { x: x2, y: 5.2 + i * 0.32, w: 0.18, h: 0.18, fill: { color: DIMC[k] }, line: { color: DIMC[k] } }); txt(s, `${k}  ${v}  (${C.filter(c => c.dim == k).map(c => c.code).join(', ')})`, x2 + 0.3, 5.15 + i * 0.32, w2 - 0.3, 0.3, { fontSize: 10 }); });
    }

    /* 4–5 Ladder tables */
    const head = [L('Kód', 'Code'), L('Koncept', 'Concept'), L('n / číselné', 'n / numeric'), L('Sebehodn.', 'Self'), ...(TNEXT ? [L(`Cíl ${TNEXT}`, `Target ${TNEXT}`), L('Rozdíl', 'Gap'), L('Stav', 'Status')] : []), ...(showAs ? ['Assessor M', 'Assessor D'] : [])];
    const th = t => ({ text: t, options: { bold: true, color: COL.white, fill: { color: COL.blue }, fontSize: 10, align: 'center' } });
    const groups = [[1, 2], [3, 4, 5]];
    groups.forEach((g, gi) => {
      const s = slide(L('Plnění cíle podle konceptů', 'Target attainment by concept') + ` (${gi + 1}/2)`, g.map(d => `${d} ${D[d]}`).join(' · '));
      const rows = [head.map(th)];
      C.filter(c => g.includes(c.dim)).forEach((c, ri) => {
        const fill = { color: ri % 2 ? COL.grey2 : COL.white };
        const low = c.stats.selfN < 3, stt = stc(c);
        const cell = (t, x = {}) => ({ text: String(t), options: Object.assign({ fill, fontSize: 10, align: 'center' }, x) });
        rows.push([
          cell(c.code, { bold: true, color: DIMC[c.dim] }), cell(cn(c), { align: 'left' }), cell(`${c.stats.n} / ${c.stats.selfN}`, low ? { color: COL.orange, bold: true } : {}), cell(fp(c.stats.self), { color: STX[stt], bold: true }),
          ...(TNEXT ? [cell(fpp(target(TNEXT, c.code))), cell(c.stats.self != null ? dpp(pc(c.stats.self) - target(TNEXT, c.code)) : '–', { color: STX[stt] }), cell(stLabel(stt), { color: STX[stt], fontSize: 9 })] : []),
          ...(showAs ? [cell(fmt(S.asM(c.code)), { color: COL.dgreen, bold: true }), cell(fmt(S.asD(c.code)), { color: COL.dgreen })] : [])
        ]);
      });
      const fixed = [0.6, 0, 1.0, 0.95, ...(TNEXT ? [0.95, 1.05, 2.1] : []), ...(showAs ? [1.0, 1.0] : [])];
      fixed[1] = CW - fixed.reduce((a, b) => a + b, 0);
      s.addTable(rows, { x: X0, y: 1.6, w: CW, colW: fixed, fontFace: F, fontSize: 10, color: COL.text, border: { type: 'solid', pt: 0.5, color: COL.grey }, rowH: 0.33, valign: 'middle', margin: 0.05 });
      txt(s, L('n = všechny záznamy / záznamy s číselným hodnocením. Oranžově = méně než 3 číselné záznamy, slabý základ pro závěr.', 'n = all records / records with numeric scores. Orange = fewer than 3 numeric records, weak basis for conclusions.'), X0, 6.66, CW, 0.25, { fontSize: 9, italic: true, color: COL.muted });
    });

    /* 6 Areas */
    {
      const s = slide(L('Oblasti závodu', 'Plant areas'), L(`Sebehodnocení v % (kontrolní otázky) a počet Pulse Checků podle oblasti${TNEXT ? ' · cíl ' + TNEXT + ' = ' + TG[TNEXT] + ' %' : ''}`, `Self-assessment in % (check questions) and number of Pulse Checks by area${TNEXT ? ' · ' + TNEXT + ' target = ' + TG[TNEXT] + ' %' : ''}`));
      s.addChart(pptx.ChartType.bar, [{ name: L('Sebehodnocení', 'Self-assessment'), labels: AS_, values: M.areaSelf.map(a => Math.round(pc(a.mean) ?? 0)) }], {
        x: X0, y: 1.55, w: 6.3, h: 5.0, barDir: 'bar', chartColors: [COL.cyan], valAxisMinVal: 0, valAxisMaxVal: 100, valAxisMajorUnit: 20, catAxisOrientation: 'maxMin',
        showValue: true, dataLabelFormatCode: '0" %"', dataLabelFontSize: 10, dataLabelFontFace: F, catAxisLabelFontSize: 11, catAxisLabelFontFace: F, valAxisLabelFontSize: 9, valAxisLabelFontFace: F,
        showTitle: true, title: L('Sebehodnocení v % (počet číselných záznamů viz aplikace)', 'Self-assessment in % (numeric record counts in the app)'), titleFontSize: 12, titleFontFace: F, titleColor: COL.blue, valGridLine: { color: COL.grey2, size: 0.5 }
      });
      s.addChart(pptx.ChartType.bar, [{ name: 'n', labels: AS_, values: M.areaSelf.map(a => a.nAll) }], {
        x: X0 + 6.6, y: 1.55, w: CW - 6.6, h: 5.0, barDir: 'bar', chartColors: [COL.blue], catAxisOrientation: 'maxMin', showValue: true, dataLabelFontSize: 10, dataLabelFontFace: F,
        catAxisLabelFontSize: 11, catAxisLabelFontFace: F, valAxisLabelFontSize: 9, valAxisLabelFontFace: F, showTitle: true, title: L('Počet validních Pulse Checků', 'Valid Pulse Checks'), titleFontSize: 12, titleFontFace: F, titleColor: COL.blue, valGridLine: { color: COL.grey2, size: 0.5 }
      });
      if (hasFind && AN.areaNote) txt(s, AN.areaNote[o.lang], X0, 6.65, CW, 0.3, { fontSize: 10, italic: true, color: COL.blue });
    }

    /* 7 Coverage heatmap */
    {
      const s = slide(L('Pokrytí: koncept × oblast', 'Coverage: concept × area'), L('Počet validních Pulse Checků; prázdné pole = o místě data nic neříkají', 'Number of valid Pulse Checks; empty cell = no data for that place'));
      const shade = n => !n ? COL.white : n <= 2 ? COL.cyan20 : n <= 4 ? COL.cyan40 : n <= 7 ? COL.cyan : COL.blue;
      const rows = [[th(''), ...AS_.map(a => ({ text: a, options: { bold: true, color: COL.white, fill: { color: COL.blue }, fontSize: 8, align: 'center' } }))]];
      C.forEach(c => rows.push([{ text: `${c.code}  ${cn(c)}`, options: { fontSize: 8, color: COL.text, fill: { color: COL.white } } }, ...c.areas.map(n => ({ text: n ? String(n) : '', options: { fontSize: 8, align: 'center', bold: true, fill: { color: shade(n) }, color: n > 4 ? COL.white : COL.blue } }))]));
      const first = 4.3; s.addTable(rows, { x: X0, y: 1.5, w: CW, colW: [first, ...AS_.map(() => (CW - first) / AS_.length)], fontFace: F, border: { type: 'solid', pt: 0.5, color: COL.grey }, rowH: 0.197, margin: 0.02, valign: 'middle' });
    }

    /* 8 Data quality */
    {
      const s = slide(L('Kvalita dat', 'Data quality'), L('Na čem skóre stojí', 'What the score rests on'));
      const tw = (CW - 3 * 0.2) / 4;
      [[`${M.valid}/${M.total}`, L('validních záznamů', 'valid records')], [M.yes != null ? `${M.yes} %` : '–', L('„Ano“ na binární škále', '“Yes” on the binary scale')], [`${Math.round(M.empty / M.valid * 100)} %`, L('prázdných příležitostí', 'empty opportunity fields')], [`${Math.round(M.top6 / M.valid * 100)} %`, L('záznamů od 6 autorů', 'records from 6 authors')]]
        .forEach((t, i) => { s.addShape(pptx.ShapeType.rect, { x: X0 + i * (tw + 0.2), y: 1.55, w: tw, h: 1.1, fill: { color: COL.grey2 }, line: { color: COL.grey2 } }); txt(s, t[0], X0 + i * (tw + 0.2) + 0.15, 1.6, tw - 0.3, 0.6, { fontSize: 26, bold: true, color: COL.blue, valign: 'middle' }); txt(s, t[1], X0 + i * (tw + 0.2) + 0.15, 2.2, tw - 0.3, 0.35, { fontSize: 10, color: COL.muted }); });
      const nd = Object.entries(M.numdist);
      if (M.nnum) s.addChart(pptx.ChartType.bar, [{ name: L('Odpovědi', 'Answers'), labels: nd.map(e => e[0]), values: nd.map(e => e[1]) }], {
        x: X0, y: 2.9, w: CW / 2 - 0.2, h: 3.6, chartColors: [COL.cyan], showValue: true, dataLabelFontSize: 10, dataLabelFontFace: F, catAxisLabelFontFace: F, valAxisLabelFontFace: F, catAxisLabelFontSize: 11, valAxisLabelFontSize: 9,
        showTitle: true, title: L(`Škála 0–5: rozložení odpovědí (${M.nnum} záznamů)`, `0–5 scale: answer distribution (${M.nnum} records)`), titleFontSize: 12, titleFontFace: F, titleColor: COL.blue, valGridLine: { color: COL.grey2, size: 0.5 } });
      const md = Object.entries(M.matdist);
      s.addChart(pptx.ChartType.bar, [{ name: L('Záznamy', 'Records'), labels: md.map(e => ml(e[0])), values: md.map(e => e[1]) }], {
        x: X0 + CW / 2 + 0.2, y: 2.9, w: CW / 2 - 0.2, h: 3.6, chartColors: [COL.blue], showValue: true, dataLabelFontSize: 10, dataLabelFontFace: F, catAxisLabelFontFace: F, valAxisLabelFontFace: F, catAxisLabelFontSize: 10, valAxisLabelFontSize: 9,
        showTitle: true, title: L(`Slovní popisek zralosti (průměr ${fp(M.labelMean)}, mimo skóre)`, `Verbal maturity label (mean ${fp(M.labelMean)}, not in score)`), titleFontSize: 12, titleFontFace: F, titleColor: COL.blue, valGridLine: { color: COL.grey2, size: 0.5 } });
      txt(s, L(`Skóre = průměr kontrolních otázek 0–5 (${M.selfN} záznamů od ${dateFmt(M.firstNum)}). ${M.noScore} z ${C.length} konceptů nemá žádné číselné hodnocení. Slovní popisek dává ${fp(M.labelMean)} a do skóre nevstupuje.`, `Score = mean of check questions 0–5 (${M.selfN} records since ${dateFmt(M.firstNum)}). ${M.noScore} of ${C.length} concepts have no numeric scores. The verbal label gives ${fp(M.labelMean)} and is not part of the score.`), X0, 6.6, CW, 0.3, { fontSize: 9.5, italic: true, color: COL.muted });
    }

    /* 9 Assessor */
    if (showAs) {
      const s = slide(L('Hodnocení assessora', 'Assessor scoring'), L(`${filled.length} z ${C.length} konceptů vyplněno`, `${filled.length} of ${C.length} concepts completed`));
      tile(s, X0, 1.7, 3.6, 2.0, ci == null ? '–' : `${Math.round(ci)} %`, L('CI skóre = 40 % Maturity + 40 % Deployment + 20 % SQCDPE', 'CI score = 40 % Maturity + 40 % Deployment + 20 % SQCDPE'), COL.blue);
      tile(s, X0 + 3.85, 1.7, 2.6, 2.0, fmt(avgM), 'Ø Maturity', COL.dgreen);
      tile(s, X0 + 6.7, 1.7, 2.6, 2.0, fmt(avgD), 'Ø Deployment', COL.dgreen);
      tile(s, X0 + 9.55, 1.7, CW - 9.55, 2.0, S.SQ != null ? `${S.SQ} %` : '–', 'SQCDPE', COL.cyan);
      const labels = C.map(c => c.code);
      s.addChart(pptx.ChartType.bar, [{ name: 'Maturity', labels, values: C.map(c => S.asM(c.code) ?? 0) }, { name: 'Deployment', labels, values: C.map(c => S.asD(c.code) ?? 0) }], {
        x: X0, y: 3.95, w: CW, h: 2.7, chartColors: [COL.dgreen, COL.lgreen], valAxisMinVal: 0, valAxisMaxVal: 5, valAxisMajorUnit: 1, catAxisLabelFontSize: 9, catAxisLabelFontFace: F, valAxisLabelFontSize: 9, valAxisLabelFontFace: F, showLegend: true, legendPos: 't', legendFontSize: 10, legendFontFace: F, valGridLine: { color: COL.grey2, size: 0.5 } });
      if (filled.length < C.length) txt(s, L('Neúplné hodnocení – skóre je předběžné.', 'Incomplete scoring – the score is preliminary.'), X0, 6.7, CW, 0.25, { fontSize: 9.5, italic: true, color: COL.orange });
    }

    /* 10 Shopfloor tour */
    if (o.tour && AN && AN.tour) {
      const s = slide(L('Shopfloor tour – kam se zaměřit', 'Shopfloor tour – where to focus'), L('Místa, kde komentáře ukazují největší slabiny', 'Places where the comments show the largest weaknesses'));
      const rows = [[th(L('Místo', 'Place')), th(L('Co ověřit', 'What to verify')), th(L('Koncepty', 'Concepts'))]];
      AN.tour[o.lang].forEach((t, i) => { const fill = { color: i % 2 ? COL.grey2 : COL.white }; rows.push([{ text: t[0], options: { bold: true, fill, color: COL.blue } }, { text: t[1], options: { fill } }, { text: t[2], options: { fill, align: 'center' } }]); });
      s.addTable(rows, { x: X0, y: 1.6, w: CW, colW: [3.4, CW - 5.2, 1.8], fontFace: F, fontSize: 11, color: COL.text, border: { type: 'solid', pt: 0.5, color: COL.grey }, rowH: 0.45, valign: 'middle', margin: 0.07 });
    }

    /* Appendix: concept slides */
    if (o.detail) {
      {
        const s = pptx.addSlide({ masterName: 'KI' });
        txt(s, L('Příloha', 'Appendix'), X0, 2.6, CW, 0.5, { fontSize: 16, bold: true, color: COL.cyan });
        txt(s, L('Detail konceptů', 'Concept details'), X0, 3.1, CW, 0.9, { fontSize: 40, bold: true, color: COL.blue });
        txt(s, L('Výsledky kontrolních otázek, doložené silné stránky, slabiny a body k ověření', 'Check-question results, evidenced strengths, weaknesses and points to verify'), X0, 4.1, CW, 0.5, { fontSize: 14, color: COL.muted });
      }
      C.forEach(c => {
        const st = c.stats;
        const s = slide(`${c.code}  ${cn(c)}`, `${c.dim} ${D[c.dim]}`);
        s.addShape(pptx.ShapeType.rect, { x: 0, y: 0.32, w: 0.22, h: 0.6, fill: { color: DIMC[c.dim] }, line: { color: DIMC[c.dim] } });
        const mets = [[st.n, L('záznamů', 'records')], [st.areas, L('oblastí', 'areas')], [st.yes != null ? `${st.yes} %` : '–', L('„Ano“', '“Yes”')], [fp(st.label), L('slovní popisek', 'verbal label')], [fp(st.self), L(`sebehodnocení (n=${st.selfN})`, `self-assessment (n=${st.selfN})`)]];
        const stt = stc(c);
        if (TNEXT) mets.push([fpp(target(TNEXT, c.code)), L(`cíl ${TNEXT}`, `target ${TNEXT}`)], [st.self != null ? dpp(pc(st.self) - target(TNEXT, c.code)) : '–', L('rozdíl k cíli', 'gap to target')]);
        if (showAs && S.asM(c.code) != null) mets.push([`${fmt(S.asM(c.code))} / ${fmt(S.asD(c.code))}`, 'Assessor M / D']);
        const mw = CW / mets.length;
        mets.forEach((mm, i) => {
          const col = (i === 4 || i === 6) ? STX[stt] : (mm[1] === 'Assessor M / D' ? COL.dgreen : COL.blue);
          s.addShape(pptx.ShapeType.rect, { x: X0 + i * mw, y: 1.55, w: mw - 0.08, h: 0.85, fill: { color: COL.grey2 }, line: { color: COL.grey2 } });
          txt(s, String(mm[0]), X0 + i * mw + 0.1, 1.58, mw - 0.25, 0.5, { fontSize: String(mm[0]).length > 8 ? 13 : 20, bold: true, color: col, valign: 'middle' });
          txt(s, mm[1], X0 + i * mw + 0.1, 2.08, mw - 0.25, 0.28, { fontSize: 9, color: COL.muted });
        });
        const lx = X0, lw = hasFind ? 7.0 : 0, rx = hasFind ? X0 + 7.3 : X0, rw = hasFind ? CW - 7.3 : CW;
        if (hasFind) {
          const parts = [];
          const totLen = ['plus', 'minus', 'check'].reduce((a, k) => a + (cl(c, k) || []).join(' ').length, 0);
          const fs = totLen > 1100 ? 9 : totLen > 850 ? 9.5 : totLen > 650 ? 10 : 11;
          const sec = (title, arr, color) => { if (!arr || !arr.length) return; parts.push({ text: title, options: { bold: true, color, fontSize: fs + 1.5, breakLine: true, paraSpaceBefore: parts.length ? 6 : 0, paraSpaceAfter: 2 } }); arr.forEach(t => parts.push({ text: t, options: { bullet: { code: '25A0', color }, fontSize: fs, color: COL.text, paraSpaceAfter: 2, breakLine: true } })); };
          sec(L('Doložené silné stránky', 'Evidenced strengths'), cl(c, 'plus'), COL.dgreen);
          sec(L('Slabiny, rozpory a rizika', 'Weaknesses, contradictions and risks'), cl(c, 'minus'), COL.orange);
          sec(L('Ověřit při assessmentu', 'Verify during the assessment'), cl(c, 'check'), COL.cyan);
          if (parts.length) s.addText(parts, { x: lx, y: 2.6, w: lw, h: 4.3, fontFace: F, valign: 'top', margin: 0 });
        }
        txt(s, L('Kontrolní otázky', 'Check questions'), rx, 2.6, rw, 0.3, { fontSize: 11.5, bold: true, color: COL.blue });
        const qn = c.q.length || 1, qh = Math.min(0.78, 3.95 / qn);
        c.q.forEach((q, k) => {
          const y = 2.95 + k * qh;
          let t = S.qt(c, k); if (t.length > 125) t = t.slice(0, 122).replace(/\s+\S*$/, '') + '…';
          txt(s, (q.rev ? L('[obrácená] ', '[reversed] ') : '') + t, rx, y, rw, qh * 0.55, { fontSize: 8.5, color: COL.text });
          const bw = rw - 1.3, by = y + qh * 0.58;
          const val = q.nb ? q.yes / q.nb : (q.nn ? q.mean / 5 : null);
          s.addShape(pptx.ShapeType.rect, { x: rx, y: by, w: bw, h: 0.11, fill: { color: COL.grey2 }, line: { color: COL.grey2 } });
          if (val) s.addShape(pptx.ShapeType.rect, { x: rx, y: by, w: Math.max(bw * val, 0.02), h: 0.11, fill: { color: q.nb && val < 0.75 && !q.rev ? COL.orange : COL.cyan }, line: { type: 'none' } });
          const lab = [q.nb ? `${Math.round(q.yes / q.nb * 100)} % ${L('Ano', 'Yes')}` : '', q.nn ? `Ø ${fmt(q.mean)}` : ''].filter(Boolean).join(' · ') || '–';
          txt(s, lab, rx + bw + 0.08, by - 0.07, 1.25, 0.25, { fontSize: 8.5, bold: true, color: COL.blue });
        });
      });
    }
    return await pptx.write({ outputType: 'blob' });
  }
  window.CIPptx = { build };
})();
