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
    if (pair.task !== 'text') return { task: pair.task, note: 'not built in slice 3' };
    const gen = await generationRuns();
    const rngdId = pair.rngd, run = rngdId ? gen.find((r) => r.id === rngdId) : null;
    const n = run ? run.n : null;
    const here = gen.filter((r) => r.task === 'text' && r.model === pair.model && family(r.hw) === 'rngd' && r.n === n && (r.shapes || []).indexOf(pair.shape) >= 0);
    const plainFirst = (a, b) => (a.layout ? 1 : 0) - (b.layout ? 1 : 0) || a.layout.localeCompare(b.layout) || a.id.localeCompare(b.id);
    const vers = [...new Set(here.map((r) => r.ver))].sort((a, b) => cmpVer(b, a));
    const runs = vers.map((v) => here.filter((r) => r.ver === v).sort(plainFirst)[0]);
    const taskVers = [...new Set(gen.filter((r) => r.task === 'text' && family(r.hw) === 'rngd').map((r) => r.ver))].sort((a, b) => cmpVer(b, a));
    return { task: 'text', model: pair.model, shape: pair.shape, shortcut: pair.shortcut, slo: pair.slo, count: n, runs: runs.map((r) => r.id), versions: vers, missing: taskVers.filter((v) => vers.indexOf(v) < 0) };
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
