// @ts-nocheck -- runs inside the old viewer's page, against its own globals (STATE, HOVER, DATA, render, fmt…).
// Loaded by scripts/explorer-old.mjs with page.addInitScript, before the viewer's scripts; nothing here runs until
// the script calls it. Two parts:
//   facts()          what the old Explorer shows for the address it is on, read from its DOM and from what it plotted
//   expected(asked)  the pair the new default view must draw for a new-page address, worked out from the index and
//                    the designer's answers (decisions.md, "Slice 2 design calls"), not from what either page picks
//                    (Codex 2). It reuses only the old helpers that D19 adopts unchanged (the run pool, shape order and
//                    fallback, version order, the Summary reader for Best per side).
'use strict';

window.__explorerOld = {
  /** What the old Explorer shows. Every number is unformatted unless it was read as text from the page. */
  async facts() {
    await render(); // the router's own render, awaited, so the page is complete for the address it is on
    const app = document.getElementById('app');
    const select = (k) => app.querySelector('select[data-k="' + k + '"]');
    const options = (k) => (select(k) ? [...select(k).options].map((o) => o.value) : null);
    const value = (k) => (select(k) ? select(k).value : null);
    const input = (k) => { const i = app.querySelector('input[data-k="' + k + '"]:not([type="radio"])'); return i ? i.value : null; };
    const radios = (k) => [...app.querySelectorAll('input[type="radio"][data-k="' + k + '"]')];
    const f = { page: PAGE, address: location.hash };
    f.tasks = radios('task').map((i) => i.value);
    f.task = (radios('task').find((i) => i.checked) || {}).value || null;
    if (!app.querySelector('.explorer') || (f.task !== 'text' && f.task !== 'image-text')) {
      f.status = (app.querySelector('.status') || {}).textContent || null;
      return f; // Embedding and Rerank are embed.js's page, not this slice's
    }
    f.models = options('model');
    f.model = value('model');
    const scen = select('scen');
    f.shapes = scen ? [...scen.options].map((o) => ({ value: o.value, label: o.textContent })) : null;
    f.shape = value('scen');
    f.shapeLabel = scen ? scen.closest('label').firstChild.textContent : null;
    f.x = value('x');
    f.y = value('y');
    f.yLabel = select('y') ? select('y').selectedOptions[0].textContent : null;
    f.scale = value('scale');
    f.sloShown = input('slo'); // null when the old page hides the SLO (no multiple and no rack chart reads it)
    f.vs = value('vs'); // the "× RNGD vs" select; null when not shown
    f.vsOptions = options('vs');
    f.serverPower = Object.fromEntries([...app.querySelectorAll('input[data-k^="kw_"]')].map((i) => [i.dataset.k, i.value]));
    f.rackShown = input('rack'); // shown only with rackview=show
    f.candidates = [...app.querySelectorAll('input[data-toggle]')].map((i) => ({ id: i.dataset.toggle, ticked: i.checked }));
    f.shown = SHOWN.slice();
    const words = (el) => [...el.childNodes].map((c) => c.textContent.trim()).filter((t) => t && t !== '↗').join(' ');
    f.runLinks = [...app.querySelectorAll('a.run-link')].map((a) => ({ text: words(a), href: a.getAttribute('href') }));
    // The plotted points, as the chart and its hover read-out use them (Codex 1): run, batch, x, y, unformatted.
    const runOf = (p) => Object.keys(DATA.points).find((id) => DATA.points[id].indexOf(p) >= 0) || null;
    f.curves = (HOVER ? HOVER.curves : []).map((c) => ({ label: c.label, run: runOf(c.vals[0].p), points: c.vals.map((v) => [runOf(v.p), v.p.conc, v.x, v.y]) }));
    const arrow = app.querySelector('svg.chart[data-chart="main"] text.mult');
    f.multipleText = arrow ? arrow.textContent : null;
    const caption = (app.querySelector('.cap-note p.caption') || {}).textContent || '';
    f.caption = caption || null;
    // Feedback round 1 task 6 (F14): the folded description, "How this is calculated" (common.js note(), explorer.js:519),
    // as its text reads; null where the page drew none.
    f.folded = (app.querySelector('details.more-note[data-note="explorer"] p.caption') || {}).textContent || null;
    const missing = /No RNGD vs .*? TPS per user\./.exec(caption);
    f.notMeasured = missing ? missing[0] : null;
    const kwLine = /8-card server power: [^.]*(\.\d[^.]*)*\./.exec(caption);
    f.serverPowerSentence = kwLine ? kwLine[0] : null;
    // The multiple before rounding, read the way the old page reads it (yAtX on the plotted values), so the new
    // page's unrounded value can be compared; only where the old page drew an arrow.
    const index = await loadIndex();
    const hwOf = (id) => (index.find((r) => r.id === id) || { hw: '' }).hw;
    const slo = f.sloShown !== null ? +f.sloShown : null;
    if (arrow && slo !== null) {
      const vsCurve = HOVER.curves.find((c) => runOf(c.vals[0].p) === f.vs);
      const rCurve = HOVER.curves.find((c) => family(hwOf(runOf(c.vals[0].p))) === 'rngd');
      f.multiple = yAtX(rCurve.vals, slo) / yAtX(vsCurve.vals, slo);
      f.multipleRuns = [runOf(rCurve.vals[0].p), f.vs];
    }
    // Slice 3 (plan task 1): the run a multiple is read from and the run it is read against, as the old page picks
    // them (explorer.js:356-358): the first RNGD run drawn, in list order, whether or not it has a curve; and `vs` when
    // it names a drawn GPU run. And each drawn run's value at the SLO by the old page's own yAtX on what it plotted
    // (explorer.js:109-113), on the X axis of this address (for X as Concurrency see atSlo, Codex 6).
    f.lead = f.shown.find((id) => family(hwOf(id)) === 'rngd') || null;
    f.vsAsked = STATE.vs === undefined ? null : STATE.vs;
    f.against = f.shown.some((id) => id === STATE.vs && family(hwOf(id)) !== 'rngd') ? STATE.vs : null;
    f.atSlo = this.atSlo();
    // Summary's reader at the SLO for each run shown (common.js tpsPerKwAtSlo), for Best per side and Codex 6.
    const sloUsed = STATE.slo > 0 ? STATE.slo : 20;
    f.tpsPerKwAtSlo = Object.fromEntries(f.shown.map((id) => {
      const run = index.find((r) => r.id === id);
      return [id, run ? tpsPerKwAtSlo(pointsAt(run, f.shape), run, sloUsed) : null];
    }));
    f.tpsPerKwAtSloSlo = sloUsed;
    // Batches: one table per metric tile, each read as shown (text, greyed, its title).
    const tableWas = STATE.table;
    f.tableMetric = (radios('table').find((i) => i.checked) || {}).value || null;
    f.batches = {};
    for (const k of radios('table').map((i) => i.value)) {
      STATE.table = k;
      await render();
      const table = document.querySelector('#app .batches table');
      f.batches[k] = {
        title: document.querySelector('#app .batches .picked h3').textContent,
        columns: [...table.querySelectorAll('thead th')].slice(1).map(words),
        rows: [...table.querySelectorAll('tbody tr')].map((tr) => {
          const tds = [...tr.querySelectorAll('td')];
          return { batch: tds[0].textContent, cells: tds.slice(1).map((td) => (td.classList.contains('faint') ? { text: td.textContent, failed: td.title } : { text: td.textContent })) };
        }),
      };
    }
    if (tableWas === undefined) delete STATE.table; else STATE.table = tableWas;
    await render();
    return f;
  },

  /**
   * Slice 4's facts for the address the page is on (slice 4 plan, task 1), read beside facts(), never instead of it, so
   * slice 2's and slice 3's facts stay as they were. Where a figure is local to the old page's render (the rack bars,
   * the text-only curves, the image tokens), it is worked out again with the old page's own globals (usersPerRack,
   * pointsAt, shapeParts, generationRuns, median, compileFormula) or with its lines copied (explorer.js:267-270,
   * 328-342, 436-441, 447-449, 485-486), and then checked by explorer-old.mjs `selfCheck4` against what the page shows,
   * so a wrong reading fails rather than prints.
   */
  async facts4() {
    await render();
    const app = document.getElementById('app');
    const select = (k) => app.querySelector('select[data-k="' + k + '"]');
    const value = (k) => (select(k) ? select(k).value : null);
    const optionList = (k) => (select(k) ? [...select(k).options].map((o) => ({ value: o.value, label: o.textContent })) : null);
    const radios = (k) => [...app.querySelectorAll('input[type="radio"][data-k="' + k + '"]')];
    const index = await loadIndex();
    const gen = await generationRuns();
    const runById = (id) => index.find((r) => r.id === id);
    const runOf = (p) => Object.keys(DATA.points).find((id) => DATA.points[id].indexOf(p) >= 0) || null;
    const task = (radios('task').find((i) => i.checked) || {}).value || null;
    const scen = value('scen');
    const st = STATE;
    const f = {};

    // The options as the old controls show them, and what the address asked.
    f.asked = { yscale: st.yscale ?? null, scale: st.scale ?? null, rackview: st.rackview ?? null, rack: st.rack ?? null, overlay: st.overlay ?? null, fy: st.fy ?? null, fname: st.fname ?? null };
    f.controls = {
      yscale: value('yscale'), scale: value('scale'), rackview: value('rackview'), overlay: value('overlay'), rack: (app.querySelector('input[data-k="rack"]') || {}).value ?? null,
      scaleOptions: optionList('scale'), overlayOptions: optionList('overlay'),
    };

    // The curve's axes as drawn (Codex 8, 11): tick labels, the SLO guide and its label, log grid lines, the rings at the SLO.
    const svg = app.querySelector('svg.chart[data-chart="main"]');
    const texts = svg ? [...svg.querySelectorAll(':scope > text')] : [];
    f.axes = !svg ? null : {
      xTicks: texts.filter((t) => t.getAttribute('y') === '460' && !t.classList.contains('axis-title')).map((t) => t.textContent),
      yTicks: texts.filter((t) => t.getAttribute('x') === '62' && t.getAttribute('text-anchor') === 'end').map((t) => t.textContent),
      titles: [...svg.querySelectorAll('text.axis-title')].map((t) => t.textContent),
      logGrid: svg.querySelectorAll(':scope > line[stroke="var(--grid)"]').length,
      sloGuide: !!svg.querySelector(':scope > line[stroke-dasharray="2 4"]'),
      sloLabel: (texts.find((t) => /^SLO /.test(t.textContent)) || {}).textContent || null,
      rings: svg.querySelectorAll(':scope > circle[r="7"]').length,
    };

    // Image tokens of each run the old list offers (explorer.js:267-270, copied), and the label it shows them in.
    const imageTokens = (pts) => {
      const xs = pts.filter((p) => p.ok && p.raw.server_prompt_tps > 0 && p.raw.active_s > 0 && p.raw.completed > 0).map((p) => p.raw.server_prompt_tps * p.raw.active_s / p.raw.completed - p.isl);
      return xs.length ? Math.round(median(xs)) : null;
    };
    const tokOf = (r) => (task === 'image-text' ? imageTokens(pointsAt(r, scen)) : null);
    const labelOf = (r) => { const t = tokOf(r); return seriesLabel(r) + (r.variant ? ' · ' + variantShort(r.variant) : '') + (t !== null ? ' · ' + t + ' image tokens' : ''); };
    f.imageTokens = [...app.querySelectorAll('label.series')].map((l) => {
      const id = l.querySelector('input[data-toggle]').dataset.toggle, r = runById(id);
      return { run: id, value: r ? tokOf(r) : null, label: labelOf(r), shown: l.querySelector('span').textContent };
    });

    // The rack chart (explorer.js:453-486): the bars as usersPerRack gives them for the runs drawn, unrounded, in
    // drawn order; the old rack line (first RNGD bar ÷ the best GPU bar); the bars and line as the page shows them.
    const slo = st.slo > 0 ? st.slo : 20;
    const rackKw = +st.rack > 0 ? +st.rack : RACK_KW;
    const bars = SHOWN.map((id) => {
      const r = runById(id), x = usersPerRack(pointsAt(r, scen), r, slo, rackKw);
      return x ? { run: id, users: x.v, servers: x.servers, perServer: x.perServer, ge: !!x.ge, kw: x.kw } : { run: id, none: true };
    });
    const withBar = bars.filter((b) => !b.none);
    const rB = withBar.filter((b) => family(runById(b.run).hw) === 'rngd')[0];
    const gB = withBar.filter((b) => family(runById(b.run).hw) !== 'rngd').sort((a, b) => b.users - a.users)[0];
    const rackCol = app.querySelector('.rack');
    const rackSvg = app.querySelector('svg.rack-chart');
    f.rack = {
      shown: st.rackview === 'show' && !!rackCol, slo: slo, rackKw: rackKw, bars: bars,
      multiple: rB && gB && gB.users > 0 ? { value: rB.users / gB.users, of: rB.run, over: gB.run, overBound: gB.ge, text: (gB.ge ? '≤ ' : '') + (rB.users / gB.users).toFixed(2) + '×' } : null,
      texts: withBar.map((b) => ({ value: (b.ge ? '≥ ' : '') + fmt(b.users), servers: fmt(b.servers) + ' srv × ' + (b.ge ? '≥ ' : '') + fmt(b.perServer) })),
      page: !rackCol ? null : {
        heading: (rackCol.querySelector('h3') || {}).textContent || null,
        line: (rackCol.querySelector('.rack-mult') || {}).textContent || null,
        lineValue: (rackCol.querySelector('.rack-mult b') || {}).textContent || null,
        status: (rackCol.querySelector('.status') || {}).textContent || null,
        values: rackSvg ? [...rackSvg.querySelectorAll('text.rack-v')].map((t) => t.textContent) : [],
        names: rackSvg ? [...rackSvg.querySelectorAll('text.rack-n')].map((t) => t.textContent) : [],
        servers: rackSvg ? [...rackSvg.querySelectorAll('text.rack-s')].map((t) => t.textContent) : [],
      },
    };

    // The text-only runs (explorer.js:328-342, copied): for each run drawn, the Text run of the same model, hardware,
    // count, layout, backend and version, its shape, whether exact, its name; then its points as the chart plotted them.
    const { isl, osl } = shapeParts(scen);
    const overlayMode = ['total', 'text', 'off'].indexOf(st.overlay) >= 0 ? st.overlay : 'total';
    const overlay = task === 'image-text' && overlayMode !== 'off';
    const textRunOf = (r) => gen.filter((t) => t.task === 'text' && t.model === r.model && t.hw === r.hw && t.n === r.n && t.layout === r.layout && t.backend === r.backend && t.ver === r.ver)[0];
    const overlays = !overlay ? [] : SHOWN.map((id) => { const r = runById(id); return { of: id, label: labelOf(r), r: textRunOf(r), imgTok: tokOf(r) }; }).filter((x) => x.r);
    await loadPoints(overlays.map((x) => x.r));
    overlays.forEach((x) => {
      const target = overlayMode === 'total' && x.imgTok !== null ? isl + x.imgTok : isl;
      const cands = (x.r.shapes || []).map(shapeParts).filter((q) => q.osl === osl && !q.img);
      const best = cands.sort((a, b) => Math.abs(a.isl - target) - Math.abs(b.isl - target))[0];
      x.target = target;
      x.scen = best ? best.isl + '/' + best.osl : null;
      x.pts = x.scen ? pointsAt(x.r, x.scen) : [];
      x.exact = !!best && Math.abs(best.isl - target) <= target * 0.1;
      x.name = x.label + ' · text only ' + (x.scen || '') + (overlayMode === 'total' && x.imgTok !== null ? ' ≈ ' + isl + ' text + ' + x.imgTok + ' image' : '');
    });
    // The chart's text-only curves, in order, matched to their overlay by Text run and shape (two image runs can
    // share one Text run, Codex 2).
    const textCurves = (HOVER ? HOVER.curves : []).filter((c) => / · text only$/.test(c.label));
    let k = 0;
    f.textOnly = overlays.map((x) => {
      const c = textCurves[k];
      const mine = c && x.pts.length && runOf(c.vals[0].p) === x.r.id && c.vals[0].p.isl === shapeParts(x.scen).isl;
      if (mine) k++;
      return { of: x.of, textRun: x.r.id, shape: x.scen, target: x.target, exact: x.exact, imageTokens: x.imgTok, name: x.name, points: mine ? c.vals.map((v) => [runOf(v.p), v.p.conc, v.x, v.y]) : [] };
    });
    f.textOnlyUnmatched = textCurves.length - k;
    // The sentences about them (explorer.js:436-441, copied) and the page's own lines, as shown.
    const drawn = overlays.filter((x) => x.pts.length);
    f.textOnlyNote = !overlay ? '' : !drawn.length ? ' No text-only run of these servers to overlay.'
      : overlayMode === 'total'
        ? ' Dotted: the same server serving text only at the same total input length, text + image tokens (image tokens = the server\'s prompt tokens per request − the text ISL).'
          + (drawn.some((x) => !x.exact) ? ' Where the text preset has no row at that length, the nearest one is drawn: ' + drawn.filter((x) => !x.exact).map((x) => x.scen + ' for ' + (isl + x.imgTok)).join(', ') + '.' : '')
          + (drawn.some((x) => x.imgTok === null) ? ' A run without the server prompt-token counter falls back to the same text length.' : '')
        : ' Dotted: the same server serving the same text (' + isl + '/' + osl + ') without the image.' + (drawn.some((x) => shapeParts(x.scen).isl !== isl) ? ' The text preset has no ' + isl + '/' + osl + ' row, so the nearest is drawn: ' + [...new Set(drawn.map((x) => x.scen))].join(', ') + '.' : '');
    f.captionShort = (app.querySelector('.explorer .cap-note > p.caption') || {}).textContent || null;
    f.legendTextOnly = [...app.querySelectorAll('.chart-legend > span.faint')].map((s) => s.textContent);
    f.legendExpected = drawn.map((x) => x.name.replace(x.label + ' · ', ''));

    // The formula panel (explorer.js:488-500) as shown, and the formula compiled by the old page's own parser.
    const panel = app.querySelector('.custom-y');
    let compiled = { params: [], error: null };
    if (STATE.y === 'custom') { try { compiled = { params: compileFormula(st.fy || 'out / n * 8 / a').params, error: null }; } catch (e) { compiled = { params: [], error: e.message }; } }
    f.formula = !panel ? null : {
      name: panel.querySelector('input[data-k="fname"]').value,
      formula: panel.querySelector('input[data-k="fy"]').value,
      validity: (panel.querySelector('.custom-row > span.ok, .custom-row > span.fail') || {}).textContent || null,
      validityClass: (panel.querySelector('.custom-row > span.ok, .custom-row > span.fail') || {}).className || null,
      params: [...panel.querySelectorAll('code.param')].map((c) => c.textContent),
      pointValues: [...panel.querySelectorAll('.chips > code:not(.param)')].map((c) => c.textContent),
      rows: [...panel.querySelectorAll('tbody tr')].map((tr) => ({
        label: tr.querySelector('td').textContent.replace(/^●\s*/, ''),
        fields: [...tr.querySelectorAll('input[data-k]')].map((i) => ({ key: i.dataset.k, value: i.value })),
      })),
      caption: (panel.querySelector('p.caption') || {}).textContent || null,
      compiled: compiled,
    };

    // The Batches metric: its key, the label of its tile and of the table's heading; every tile offered.
    const tile = radios('table').find((i) => i.checked);
    f.batchesMetric = { key: tile ? tile.value : null, tile: tile ? tile.closest('label').querySelector('.name').textContent : null, heading: (app.querySelector('.batches .picked h3') || {}).textContent || null };
    f.batchesTiles = radios('table').map((i) => ({ key: i.value, label: i.closest('label').querySelector('.name').textContent, sub: i.closest('label').querySelector('.sub').textContent }));

    // What the old files would say (EXPORTS, explorer.js:447-451, 472-475, 485-486): the curve's file always; the rack
    // chart's and the combined file while the rack chart is shown. And the main file's name worked out again.
    const file = (e) => (e ? { title: e.title, subtitle: e.subtitle, legend: (e.legend || []).map((l) => ({ name: l.name, ver: l.ver })), file: e.file, w: e.w, h: e.h } : null);
    f.exports = { main: file(EXPORTS.main), rack: f.rack.shown ? file(EXPORTS.rack) : null, both: f.rack.shown ? file(EXPORTS.both) : null };
    const { img } = shapeParts(scen);
    const xKey = X_KEYS.indexOf(st.x) >= 0 ? st.x : 'tps_user', yKey = Y_KEYS.indexOf(st.y) >= 0 ? st.y : 'tps_kw';
    const base = [value('model'), isl + '-' + osl + (img ? '-' + img : '')].join('_');
    f.fileExpected = { main: (base + '_' + yKey + '_vs_' + xKey).replace(/[^\w.-]+/g, '-'), both: (base + '_' + yKey + '_and_rack_slo' + slo + '_' + rackKw + 'kW').replace(/[^\w.-]+/g, '-'), rack: (base + '_rack-users_slo' + slo + '_' + rackKw + 'kW').replace(/[^\w.-]+/g, '-') };
    return f;
  },

  /**
   * Each drawn run's value at the SLO, by the old page's own yAtX (explorer.js:109-113) on the points it plotted for the
   * address it is on (slice 3, plan task 1). A drawn run with no curve (no finite point on this Y, Codex 16) reads
   * null with `curve: false`. The value is read on the page's X axis: on X as Concurrency it is the curve at
   * concurrency = SLO, which is not what a header reads (Codex 6); the caller then opens the address again with
   * x=tps_user for that reading.
   */
  atSlo() {
    if (!HOVER) return null;
    const slo = STATE.slo > 0 ? STATE.slo : 20;
    const runOf = (p) => Object.keys(DATA.points).find((id) => DATA.points[id].indexOf(p) >= 0) || null;
    const curves = HOVER.curves.filter((c) => !/ · text only$/.test(c.label));
    const x = X_KEYS.indexOf(STATE.x) >= 0 ? STATE.x : 'tps_user';
    const y = Y_KEYS.indexOf(STATE.y) >= 0 ? STATE.y : 'tps_kw';
    return {
      slo: slo, x: x, y: y,
      values: SHOWN.map((id) => {
        const c = curves.find((k) => runOf(k.vals[0].p) === id);
        return c ? { run: id, curve: true, points: c.vals.length, value: yAtX(c.vals, slo) } : { run: id, curve: false, points: 0, value: null };
      }),
    };
  },

  /**
   * The old Releases page (#releases, releases.js) for one model at one RNGD count: the row as shown (each release's
   * cell and its step, the total and its "first → last"), and the same figures unrounded, worked out by the page's
   * own loop (releases.js:41-75, copied with its helpers, for TPS per kW at the SLO) with the run that fills each cell.
   * The page must be on #releases with dev=<count> and show=all. Codex 5: a cell holds the last eligible run of that
   * model, count and release (a layout run included), and a release whose value is 0 is left out before "previous".
   */
  async releases(asked) {
    await render();
    const app = document.getElementById('app');
    const value = (k) => { const el = app.querySelector('[data-k="' + k + '"]'); return el ? el.value : null; };
    const settings = { task: value('task'), dev: value('dev'), scen: value('scen'), metric: value('metric'), slo: value('slo'), show: value('show'), kw_rngd: value('kw_rngd') };
    // The shown row: the grid's cells in order, one row per model and count.
    const heat = app.querySelector('.heat');
    let shown = null;
    if (heat) {
      const cells = [...heat.children].map((d) => ({ cls: d.className, main: (d.children[0] || d).textContent, sub: d.children[1] ? d.children[1].textContent : '' }));
      const hdr = cells.filter((c) => /\bhdr\b/.test(c.cls)), cols = hdr.length, versions = hdr.slice(2, cols - 1).map((c) => c.main.replace(' ▼', ''));
      for (let i = cols; i + cols <= cells.length; i += cols) {
        const row = cells.slice(i, i + cols);
        if (row[0].main !== asked.model || row[1].main !== '×' + asked.n) continue;
        shown = { versions: versions, cells: row.slice(2, cols - 1).map((c, j) => ({ version: versions[j], text: c.main, step: c.sub })), total: row[cols - 1].main, span: row[cols - 1].sub };
      }
    }
    // The same row, unrounded, by the page's own loop.
    const gen = await generationRuns();
    const tasks = Object.keys(GEN_TASKS).filter((t) => gen.some((r) => r.task === t && family(r.hw) === 'rngd'));
    const task = tasks.indexOf(STATE.task) >= 0 ? STATE.task : tasks[0];
    const all = gen.filter((r) => family(r.hw) === 'rngd' && r.task === task);
    const devs = [...new Set(all.map((r) => r.n))].sort((a, b) => a - b);
    const dev = STATE.dev && devs.indexOf(+STATE.dev) >= 0 ? STATE.dev : 'all';
    const sel = all.filter((r) => dev === 'all' || r.n === +dev);
    const scen = pickShape(STATE.scen, shapeOptions(sel));
    const M = METRICS[STATE.metric] ? METRICS[STATE.metric] : METRICS.tpkw;
    const slo = STATE.slo > 0 ? STATE.slo : 20, rackKw = +STATE.rack > 0 ? +STATE.rack : RACK_KW;
    await loadPoints(sel);
    const vers = [], vals = {}, runOf = {}, dropped = [];
    sel.forEach((r) => {
      const pts = pointsAt(r, scen), m = pts.length ? M.f(pts, r, slo, rackKw) : null;
      const mine = r.model === asked.model && r.n === +asked.n;
      if (!m || !(m.v > 0)) { if (mine) dropped.push({ run: r.id, version: r.ver, value: m }); return; }
      if (vers.indexOf(r.ver) < 0) vers.push(r.ver);
      if (!mine) return;
      vals[r.ver] = m;
      runOf[r.ver] = r.id;
    });
    vers.sort(cmpVer);
    const steps = {};
    let prev = null, first = null;
    vers.forEach((v) => {
      if (!vals[v]) return;
      if (prev) steps[v] = { value: M.higher ? vals[v].v / vals[prev].v : vals[prev].v / vals[v].v, previous: prev };
      if (!first) first = v;
      prev = v;
    });
    const total = first && prev && first !== prev ? (M.higher ? vals[prev].v / vals[first].v : vals[first].v / vals[prev].v) : null;
    return {
      settings: settings, scen: scen, slo: slo, shown: shown,
      raw: {
        versions: vers.filter((v) => vals[v]),
        cells: vers.filter((v) => vals[v]).map((v) => ({ version: v, run: runOf[v], value: vals[v].v, bound: !!vals[v].ge, step: steps[v] ? steps[v].value : null, previous: steps[v] ? steps[v].previous : null })),
        dropped: dropped, first: first, last: prev, total: total,
        // As the page writes them (releases.js:104-108; common.js multText), to check the copy against the row shown.
        texts: { cells: vers.filter((v) => vals[v]).map((v) => (vals[v].ge ? '≥' : '') + fmt(vals[v].v)), steps: vers.filter((v) => vals[v]).map((v) => (steps[v] ? multText(steps[v].value, M.higher) : '')), total: total === null ? null : multText(total, M.higher) },
      },
    };
  },

  /**
   * What the old Run details page (#run, run.js) shows for its address (slice 3, plan task 1, for the drawer links):
   * the run line, the server command and its feature flags, the batch whose full command is shown (the asked one if it
   * has a command, else the first that has one: run.js:56-61, 71) and that command, the batches at the shape, the
   * environment as listed, and the command stored for the exact shape and asked batch (none when that batch recorded
   * none, Codex 7: the drawer compares with this, not with the command the page falls back to).
   */
  async run() {
    await render();
    const app = document.getElementById('app');
    const index = await loadIndex();
    const run = index.find((r) => r.id === STATE.id);
    if (!run) return { found: false, status: (app.querySelector('.status') || {}).textContent || null };
    const d = DATA.details[run.id] || {}, commands = d.commands || {};
    const shapes = run.shapes || [], scen = shapes.indexOf(STATE.scen) >= 0 ? STATE.scen : shapes.indexOf('1024/1024') >= 0 ? '1024/1024' : shapes[0];
    const panels = [...app.querySelectorAll('.run-page > section.panel')];
    const server = panels[0], client = panels[1], env = panels[2];
    const head = client.querySelector('.cmd-head .muted');
    const picked = head ? +/Full command of b(\d+)/.exec(head.textContent)[1] : null;
    const exactKey = scen + '/' + STATE.b;
    return {
      found: true, id: run.id, scen: scen, asked: STATE.b === undefined ? null : +STATE.b,
      title: app.querySelector('.run-page h1').textContent,
      line: app.querySelector('.run-page .sub').textContent.replace(/^●\s*/, ''),
      server: (server.querySelector('pre.cmd') || {}).textContent || null,
      serverCopy: (server.querySelector('[data-copy]') || { dataset: {} }).dataset.copy || null,
      serverMissing: (server.querySelector('.empty') || {}).textContent || null,
      flags: [...server.querySelectorAll('.chips code')].map((c) => c.textContent),
      batches: pointsAt(run, scen).map((p) => ({ conc: p.conc, ok: p.ok, command: !!commands[scen + '/' + p.conc] })),
      picked: picked,
      pickedCommand: picked === null ? null : (client.querySelector('.cmd-head [data-copy]') || { dataset: {} }).dataset.copy || null,
      notes: [...client.querySelectorAll('.note')].map((n) => n.textContent),
      exact: STATE.b === undefined ? null : { key: exactKey, command: commands[exactKey] ? portable(commands[exactKey]) : null },
      environment: [...env.querySelectorAll('dl.kv > dt')].map((dt) => ({ key: dt.textContent, value: dt.nextElementSibling.textContent })),
      environmentMissing: (env.querySelector('.empty') || {}).textContent || null,
    };
  },

  /**
   * The runs "Across releases" must draw for a new-page address (D36; slice 3 plan, task 1), from the index and the
   * designer's answers, not from what either page picks (as `expected` for the pair, Codex 2): the count is the RNGD
   * count `expected` gives for the address's shortcut (the count row offers the newest release's counts, answer 3);
   * the runs are this model's RNGD runs of the pool (baseline, no changed server options, the newest of each identical
   * measurement) at the shape and count, one per release, newest first, the plain run where a release has a plain and
   * a layout run (slice 2's answer 6), the first layout where it has only layout runs. `missing`: the task's RNGD
   * releases with no such run, newest first.
   */
  async expectedReleases(asked) {
    const pair = await this.expected(asked);
    // Slice 4 (asked.imageText): Image + text follows the rules Text already uses (D66).
    if (pair.task !== 'text' && !(asked.imageText && pair.task === 'image-text')) return { task: pair.task, note: 'not built in slice 3' };
    const gen = await generationRuns();
    const rngdId = pair.rngd, run = rngdId ? gen.find((r) => r.id === rngdId) : null;
    const n = run ? run.n : null;
    const here = gen.filter((r) => r.task === pair.task && r.model === pair.model && family(r.hw) === 'rngd' && r.n === n && (r.shapes || []).indexOf(pair.shape) >= 0);
    const plainFirst = (a, b) => (a.layout ? 1 : 0) - (b.layout ? 1 : 0) || a.layout.localeCompare(b.layout) || a.id.localeCompare(b.id);
    const vers = [...new Set(here.map((r) => r.ver))].sort((a, b) => cmpVer(b, a));
    const runs = vers.map((v) => here.filter((r) => r.ver === v).sort(plainFirst)[0]);
    const taskVers = [...new Set(gen.filter((r) => r.task === pair.task && family(r.hw) === 'rngd').map((r) => r.ver))].sort((a, b) => cmpVer(b, a));
    return { task: pair.task, model: pair.model, shape: pair.shape, shortcut: pair.shortcut, slo: pair.slo, count: n, runs: runs.map((r) => r.id), versions: vers, missing: taskVers.filter((v) => vers.indexOf(v) < 0) };
  },

  /**
   * What the old RNGD vs GPU page (#summary) shows, for Best per side (slice 2, task 4): the settings it applied, and
   * for each model row the "×n" it prints on each side (summary.js:104, 125). Also each model's candidate runs, worked
   * out as summary.js:15-20, 64-67 does with the old page's own helpers, so the caller compares counts only where
   * Explorer chooses from the same runs (Codex 4). A model with no row is one the page left out.
   */
  async summary() {
    await render();
    const app = document.getElementById('app');
    const value = (k) => { const el = app.querySelector('[data-k="' + k + '"]'); return el ? el.value : null; };
    const settings = { task: value('task'), scen: value('scen'), rngd: value('rngd'), gpu: value('gpu'), dev: value('dev'), metric: value('metric'), show: value('show'), slo: value('slo') };
    const count = (text) => { const m = /×(\d+)$/.exec(text.trim()); return m ? +m[1] : null; };
    const rows = [...app.querySelectorAll('.bar-row')].map((row) => {
      const vals = [...row.querySelectorAll('.bar-vals > span')].map((s) => s.textContent);
      return { model: row.querySelector('.name').firstChild.textContent, rngdText: vals[0], gpuText: vals[1], rngd: count(vals[0]), gpu: count(vals[1]) };
    });
    const tRuns = (await generationRuns()).concat(await poolingRuns()).filter((r) => r.task === settings.task);
    const gpuHw = settings.gpu && settings.gpu.indexOf('hw:') === 0 ? settings.gpu.slice(3) : null;
    const onGpu = (r) => (gpuHw ? r.hw === gpuHw && family(r.hw) !== 'rngd' && (r.shapes || []).indexOf(settings.scen) >= 0 : platformKey(r) === settings.gpu);
    const newestVer = {};
    tRuns.filter(onGpu).forEach((r) => { if (!newestVer[r.model] || cmpVer(r.ver, newestVer[r.model]) > 0) newestVer[r.model] = r.ver; });
    const pools = {};
    tRuns.filter((r) => platformKey(r) === settings.rngd || (onGpu(r) && r.ver === newestVer[r.model]))
      .forEach((r) => { (pools[r.model] = pools[r.model] || []).push(r.id); });
    return { settings: settings, rows: rows, pools: pools };
  },

  /** Numbers written by the old page's own fmt (common.js:258-267), for comparing a new page's raw values. */
  format(values) {
    return values.map((v) => fmt(v));
  },

  /**
   * The two runs the new default view must draw for a new-page address (Codex 2), from the index and the designer's
   * answers: Q1 (Same count with no count asked: RNGD at the smallest count of its newest release at this shape; the
   * RTX PRO 6000 count nearest by difference, ties to the smaller) and Q6 (two RNGD runs at one count: the plain run;
   * only layout runs: the first by layout, then id; Best per side scores every run, layouts included, by Summary's
   * rule summary.js:73-77). D19: each side is its hardware's newest version that has this model at this shape.
   * A hand-picked count the side lacks: the nearest it has, by the old Explorer's own rule (explorer.js:295-299,
   * nearest by difference, ties to the smaller; designer, 13 Dec). No count asked by hand: the side's default.
   */
  async expected(asked) {
    const gen = await generationRuns();
    const task = asked.task === 'text' || asked.task === undefined ? 'text' : asked.task;
    // Slice 4 (asked.imageText): Image + text by the same rules (D66); its pool is the Image + text runs.
    if (task !== 'text' && !(asked.imageText && task === 'image-text')) return { task: task, note: 'not built in slice 2' };
    const pool = gen.filter((r) => r.task === task);
    const models = [...new Set(pool.map((r) => r.model))].sort((a, b) => a.localeCompare(b));
    const model = models.indexOf(asked.model) >= 0 ? asked.model : featuredFor(null).filter((m) => models.indexOf(m) >= 0)[0] || models[0];
    const mine = pool.filter((r) => r.model === model);
    const shapes = shapeOptions(mine);
    const shape = pickShape(asked.scen, shapes);
    const at = mine.filter((r) => (r.shapes || []).indexOf(shape) >= 0);
    const side = (fam) => {
      const rs = at.filter((r) => family(r.hw) === fam);
      if (!rs.length) return { ver: null, runs: [] };
      const ver = rs.map((r) => r.ver).reduce((a, v) => (cmpVer(v, a) > 0 ? v : a));
      return { ver: ver, runs: rs.filter((r) => r.ver === ver) };
    };
    const R = side('rngd'), G = side('rtx');
    const counts = (s) => [...new Set(s.runs.map((r) => r.n))].sort((a, b) => a - b);
    const runAt = (s, n) => s.runs.filter((r) => r.n === n).sort((a, b) => (a.layout ? 1 : 0) - (b.layout ? 1 : 0) || a.layout.localeCompare(b.layout) || a.id.localeCompare(b.id))[0];
    const closest = (want, have) => have.slice().sort((a, b) => Math.abs(a - want) - Math.abs(b - want) || a - b)[0];
    const shortcut = ['same', 'best', 'hand'].indexOf(asked.counts) >= 0 ? asked.counts : 'same';
    const rCounts = counts(R), gCounts = counts(G);
    const rDefault = rCounts[0], gDefault = rDefault === undefined ? gCounts[0] : closest(rDefault, gCounts);
    const slo = asked.slo > 0 ? asked.slo : 20;
    let rngd, rtx, scores;
    if (shortcut === 'best') {
      await loadPoints(R.runs.concat(G.runs));
      const best = (s) => s.runs.map((r) => ({ r: r, v: (tpsPerKwAtSlo(pointsAt(r, shape), r, slo) || { v: -1 }).v }))
        .sort((a, b) => b.v - a.v || a.r.n - b.r.n)[0];
      scores = Object.fromEntries(R.runs.concat(G.runs).map((r) => [r.id, (tpsPerKwAtSlo(pointsAt(r, shape), r, slo) || { v: null }).v]));
      rngd = (best(R) || {}).r;
      rtx = (best(G) || {}).r;
    } else if (shortcut === 'hand') {
      const pick = (want, have, dflt) => (want === undefined || want === null ? dflt : have.indexOf(want) >= 0 ? want : closest(want, have));
      const rn = pick(asked.rn, rCounts, rDefault);
      const gn = pick(asked.gn, gCounts, gDefault);
      rngd = rn === undefined ? undefined : runAt(R, rn);
      rtx = gn === undefined ? undefined : runAt(G, gn);
    } else {
      rngd = rDefault === undefined ? undefined : runAt(R, rDefault);
      rtx = gDefault === undefined ? undefined : runAt(G, gDefault);
    }
    return {
      task: task, model: model, shape: shape, shortcut: shortcut, slo: slo,
      rngdVersion: R.ver, rngdCounts: rCounts, rtxVersion: G.ver, rtxCounts: gCounts,
      rngd: rngd ? rngd.id : null, rtx: rtx ? rtx.id : null, scores: scores,
    };
  },
};
