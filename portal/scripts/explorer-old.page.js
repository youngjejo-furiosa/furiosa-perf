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
    if (task !== 'text') return { task: task, note: 'not built in slice 2' };
    const pool = gen.filter((r) => r.task === 'text');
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
