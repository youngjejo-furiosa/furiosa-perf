// @ts-nocheck -- runs inside the old viewer's page, against its own globals (STATE, DATA, render, fmt, applyShow…).
// Loaded by scripts/releases-old.mjs with page.addInitScript, before the viewer's scripts; nothing here runs until the
// script calls it.
//
// facts() reads what the old Releases page (#releases, releases.js) shows for the address it is on, and what it worked
// out on the way (slice 6 plan, task 1; D148). Three sources, each checked against the others:
//   captured   the page's own intermediate results, taken while it renders: its shared helpers are wrapped for one
//              render, so the runs it loads (loadPoints), the rows before Show with every release's value and bound,
//              each step, Total, first and last (applyShow, before), the rows after Show (applyShow, after), each
//              per-batch ratio with the two runs it compared (batchRatio), the per-batch chart's series (batchChart),
//              the "more" step (moreButton), the words (metricText, note), the featured list and the version it was
//              asked for (featuredFor), Show (showOf), the pick and the tiles (pickedKey, pickTiles), the server power
//              families (serverKwInputs) and each cell's tint (tint) are what releases.js itself used.
//   worked     what releases.js does with them, worked out again here with the old helpers, its lines copied (cited):
//              the settings and option lists; every run of the selection evaluated at the shape, with its value; the
//              rows, each with the ordered list of releases that measured it and the run filling each cell (the last in
//              index order); **each step with the release it is taken against** (plan review Codex #2: the old page
//              keeps steps by the newer release only, so the previous release is worked out here and recorded, never
//              inferred later); Total with its first and last; the order before and after Show; the heads (short name,
//              month, flags added); every cell's texts and colours; each step's band class by D134 (up above 1.02,
//              down below 0.98, inside otherwise, on the unrounded step) beside the old tint (diagnostic only: the plan
//              review's call #1); the counts per release (D137, from the rows before Show); the tiles, the pick, the
//              chart's series, batches, values and multiples, the per-batch readings each ratio used (the last ok
//              reading per batch, both above zero; Codex #7) and the chart's (the first ok reading); the words.
//   shown      the page as drawn: every control's value and options, the panel's words and key, the grid's cells with
//              their texts and the colours written in their style, the tiles, the picked heading, the chart's labels,
//              multiples and hover text, the legend, the "more" button and the empty lines, or the failure line.
// `checks` lists every comparison of worked against captured and shown; a false one means this reader is wrong about
// the old page, and the script fails.
'use strict';

window.__releasesOld = {
  async facts() {
    // ---- capture one render ------------------------------------------------------------------------------------
    const cap = { loaded: null, preShow: null, postShow: null, batchRatios: [], chart: null, more: null, words: null, note: null, featured: null, show: null, pick: null, tiles: null, kwFamilies: null, tints: [] };
    const snapRow = (r) => ({
      key: r.key, model: r.model, n: r.n,
      vals: Object.fromEntries(Object.keys(r.vals).map((v) => [v, { v: r.vals[v].v, ge: !!r.vals[v].ge }])),
      steps: Object.assign({}, r.steps), total: r.total, first: r.first, last: r.last,
    });
    const originals = {};
    const wrap = (name, before, after) => {
      const orig = window[name];
      originals[name] = orig;
      window[name] = function (...a) {
        if (before) before(a);
        const r = orig.apply(this, a);
        if (after) after(a, r);
        return r;
      };
    };
    wrap('loadPoints', (a) => { cap.loaded = a[0].map((r) => r.id); });
    wrap('applyShow', (a) => { cap.preShow = a[0].map(snapRow); }, (a) => { cap.postShow = a[0].map(snapRow); });
    wrap('batchRatio', null, (a, r) => { cap.batchRatios.push({ scen: a[1], older: a[2].id, newer: a[3].id, value: r }); });
    wrap('batchChart', (a) => { cap.chart = { series: a[1].map((s) => ({ name: s.name, color: s.color, run: s.run.id })), ratio: a[2].slice(), scen: a[3] }; });
    wrap('moreButton', null, (a, r) => { cap.more = { shown: a[0], total: a[1], show: a[2], html: r }; });
    wrap('metricText', null, (a, r) => { cap.words = r.slice(); });
    wrap('note', (a) => { cap.note = { key: a[0], short: a[1], long: a[2] }; });
    wrap('featuredFor', null, (a, r) => { cap.featured = { version: a[0], list: r.slice() }; });
    wrap('showOf', null, (a, r) => { cap.show = r; });
    wrap('pickedKey', null, (a, r) => { cap.pick = r; });
    wrap('pickTiles', (a) => { cap.tiles = { items: a[1].map((x) => ({ key: x.key, name: x.name, sub: x.sub })), pick: a[2] }; });
    wrap('serverKwInputs', (a) => { cap.kwFamilies = a[0].slice(); });
    wrap('tint', null, (a, r) => { cap.tints.push({ step: a[0], colour: r }); });
    try {
      await render(); // the router's own render, awaited, so the page is complete for the address it is on
    } finally {
      for (const k of Object.keys(originals)) window[k] = originals[k];
    }

    const app = document.getElementById('app');
    const checks = [];
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const check = (fact, worked, other, ok) => checks.push({ fact, worked, other, ok: ok === undefined ? same(worked, other) : ok });
    const styleOf = (el, prop) => { const m = new RegExp('(?:^|;)\\s*' + prop + ':\\s*([^;]+)').exec((el && el.getAttribute('style')) || ''); return m ? m[1].trim() : null; };

    // ---- shown: the controls, or the line that stands for the page ----------------------------------------------
    const side = app.querySelector('aside.side');
    const groups = side ? [...side.querySelectorAll('.side-group')].map((g) => ({
      title: g.querySelector('.side-title').textContent,
      controls: [...g.querySelectorAll('label.ctl, details.kw-group')].filter((el) => !el.closest('details.kw-group') || el.matches('details.kw-group')).map((el) => {
        if (el.matches('details.kw-group')) {
          return {
            kind: 'server power',
            title: el.querySelector('.kw-title').textContent,
            line: el.querySelector('.kw-line').textContent,
            open: el.open,
            changed: [...el.querySelectorAll('.kw-line .changed')].map((s) => s.textContent),
            fields: [...el.querySelectorAll('label.ctl')].map((l) => ({ label: l.firstChild.textContent, key: l.querySelector('input').dataset.k, value: l.querySelector('input').value, changed: l.querySelector('input').classList.contains('changed') })),
          };
        }
        const s = el.querySelector('select'), i = el.querySelector('input');
        if (s) return { kind: 'select', label: el.firstChild.textContent, key: s.dataset.k, value: s.value, selected: s.selectedOptions[0] ? s.selectedOptions[0].textContent : null, options: [...s.options].map((o) => ({ value: o.value, label: o.textContent, selected: o.hasAttribute('selected') })) };
        return { kind: 'number', label: el.firstChild.textContent, key: i.dataset.k, value: i.value, min: i.getAttribute('min'), step: i.getAttribute('step') };
      }),
    })) : [];
    const control = (k) => groups.flatMap((g) => g.controls).find((c) => c.key === k) || null;
    const statusEl = app.querySelector('.side-main > .status, #app > .status');
    const status = statusEl ? statusEl.textContent : null;
    const heading = (app.querySelector(':scope > h1') || {}).textContent || null;
    const shown = { heading, status, groups };

    // ---- worked: the settings (releases.js:16-37) ---------------------------------------------------------------
    const st = STATE;
    const gen = await generationRuns();
    const tasks = Object.keys(GEN_TASKS).filter((t) => gen.some((r) => r.task === t && family(r.hw) === 'rngd'));
    const task = tasks.indexOf(st.task) >= 0 ? st.task : tasks[0];
    const all = gen.filter((r) => family(r.hw) === 'rngd' && r.task === task);
    const devs = [...new Set(all.map((r) => r.n))].sort((a, b) => a - b);
    const dev = st.dev && devs.indexOf(+st.dev) >= 0 ? st.dev : 'all';
    const sel = all.filter((r) => dev === 'all' || r.n === +dev);
    const scens = shapeOptions(sel);
    const scen = pickShape(st.scen, scens);
    // The old lookups match inherited names (constructor, toString): kept as written, and said (plan review Codex #12).
    const metric = METRICS[st.metric] ? st.metric : 'tpkw';
    const M = METRICS[metric];
    const metricOwn = Object.prototype.hasOwnProperty.call(METRICS, metric);
    const slo = st.slo > 0 ? st.slo : 20, rackKw = +st.rack > 0 ? +st.rack : RACK_KW;
    const newestVer = all.map((r) => r.ver).reduce((a, v) => (!a || cmpVer(v, a) > 0 ? v : a), null);
    const featured = featuredFor(newestVer);
    const show = showOf(st, featured);
    const SORTS = { total: 'Total', latest: 'Latest release', abs: 'Biggest change (±)' };
    const sort = SORTS[st.sort] ? st.sort : 'total';
    const sortOwn = Object.prototype.hasOwnProperty.call(SORTS, sort);
    const settings = {
      asked: Object.assign({}, st),
      tasks, task, devs, dev, devApplied: dev === 'all' ? 'all' : +dev, devShown: (control('dev') || {}).value || null, shapes: scens, shape: scen || null,
      metrics: Object.keys(METRICS), metric, metricOwn, higher: M ? M.higher !== false : null, point: !!(M && M.point),
      uses: { slo: !!(M && M.slo), rack: !!(M && M.rack), kw: !!(M && M.kw) }, slo, rackKw, serverKw: serverKw('RNGD'),
      newestVer, featured, show, sort, sortOwn, sortShown: (control('sort') || {}).value || null,
    };
    check('featured (captured)', { version: newestVer, list: featured }, cap.featured);
    check('show (captured)', show, cap.show);
    // An inherited metric name with a shape to read: M.f is not a function, the page throws at its first run
    // (releases.js:45) and the router shows its failure line in place of the page (common.js:324).
    if (scen && typeof M.f !== 'function') {
      check('the old page fails on an inherited metric name', 'Could not load the data: M.f is not a function', status);
      check('no column on the failure', 0, groups.length);
      return { address: location.hash, settings, shown, checks, failure: status };
    }
    // Each control as releases.js:34-37 builds it, against the page. A value with no option leaves the browser on the
    // first one (dev=04: "All device counts"; sort=toString: "Total").
    const wantControls = [
      ['dev', 'Devices', dev, [{ value: 'all', label: 'All device counts' }].concat(devs.map((n) => ({ value: String(n), label: 'RNGD ×' + n })))],
      ['task', 'Task', task, tasks.map((t) => ({ value: t, label: GEN_TASKS[t] }))],
      ['scen', shapeParts(scens[0] || '').batch ? 'ISL · request' : 'ISL / OSL', scen, scens.map((s) => ({ value: s, label: shapeLabel(s, task) }))],
      ['metric', 'Metric', metric, Object.keys(METRICS).map((k) => ({ value: k, label: METRICS[k].label }))],
      ['sort', 'Sort by', sort, Object.keys(SORTS).map((k) => ({ value: k, label: SORTS[k] }))],
      ['show', 'Show', String(show), (featured.length ? [{ value: 'featured', label: 'Featured models' }] : []).concat(SHOW_STEPS.map((n) => ({ value: String(n), label: 'Top ' + n }))).concat([{ value: 'all', label: 'All models' }])],
    ];
    for (const [k, label, value, options] of wantControls) {
      const c = control(k);
      check(`control ${k}: label and options`, { label, options }, c && { label: c.label, options: c.options.map((o) => ({ value: o.value, label: o.label })) });
      const optionValues = options.map((o) => o.value);
      check(`control ${k}: value`, optionValues.indexOf(String(value)) >= 0 ? String(value) : optionValues[0] || '', c && c.value);
    }
    check('control groups', ['RNGD', 'Scenario', 'View'], groups.map((g) => g.title));
    check('control slo shown', M && M.slo ? String(slo) : null, control('slo') && control('slo').value);
    check('control rack shown', M && M.rack ? String(rackKw) : null, control('rack') && control('rack').value);
    check('server power families (releases.js:36)', M && M.kw ? ['rngd'] : null, cap.kwFamilies);
    check('page heading', 'Releases', heading);

    if (!scen) {
      check('the page says there is no RNGD result (releases.js:39)', 'No RNGD results.', status);
      return { address: location.hash, settings, shown, checks, empty: status };
    }
    // ---- worked: values, rows, steps (releases.js:41-75) --------------------------------------------------------
    check('the runs loaded (releases.js:41)', sel.map((r) => r.id), cap.loaded);
    const vers = [], byRow = {}, runsOf = {}, flags = {}, dates = {}, evaluated = [];
    sel.forEach((r) => {
      const pts = pointsAt(r, scen), m = pts.length ? M.f(pts, r, slo, rackKw) : null;
      const kept = !!m && m.v > 0;
      evaluated.push({ run: r.id, model: r.model, n: r.n, version: r.ver, layout: r.layout, points: pts.length, value: m ? { v: m.v, ge: !!m.ge } : null, kept });
      if (!kept) return;
      if (vers.indexOf(r.ver) < 0) vers.push(r.ver);
      const k = r.model + '|' + r.n;
      (byRow[k] = byRow[k] || {})[r.ver] = m;
      (runsOf[k] = runsOf[k] || {})[r.ver] = r;
      flags[r.ver] = flags[r.ver] || {};
      (r.flags || []).forEach((f) => { flags[r.ver][f] = 1; });
      if (r.date && (!dates[r.ver] || r.date < dates[r.ver])) dates[r.ver] = r.date;
    });
    vers.sort(cmpVer);
    // Per-batch readings a ratio uses (common.js:442-447): the last ok reading per batch, pairs both above zero.
    const lastPerBatch = (run) => Object.fromEntries(pointsAt(run, scen).filter((p) => p.ok).map((p) => [p.conc, M.point.f(p, run)]));
    const better = (k, va, vb) => {
      const x = M.point ? batchRatio(M, scen, runsOf[k][va], runsOf[k][vb]) : null, a = byRow[k][va], b = byRow[k][vb];
      return x !== null ? x : M.higher ? b.v / a.v : a.v / b.v;
    };
    const ratioDetail = (k, va, vb) => {
      const a = byRow[k][va], b = byRow[k][vb];
      const single = M.higher ? b.v / a.v : a.v / b.v;
      if (!M.point) return { older: runsOf[k][va].id, newer: runsOf[k][vb].id, perBatch: null, single, batches: null };
      const xa = lastPerBatch(runsOf[k][va]), xb = lastPerBatch(runsOf[k][vb]);
      const batches = Object.keys(xa).map((c) => ({ conc: +c, older: xa[c], newer: c in xb ? xb[c] : null, shared: c in xb, used: xa[c] > 0 && xb[c] > 0 }));
      return { older: runsOf[k][va].id, newer: runsOf[k][vb].id, perBatch: batchRatio(M, scen, runsOf[k][va], runsOf[k][vb]), single, batches, newerOnly: Object.keys(xb).filter((c) => !(c in xa)).map(Number) };
    };
    // D134, on the unrounded step; the old tint (releases.js:8-12) beside it, as a diagnostic only.
    const classOf = (k) => (k > 1.02 ? 'up' : k < 0.98 ? 'down' : 'inside');
    const tintSide = (c) => (c === 'transparent' ? 'none' : /^rgba\(226,21,0,/.test(c) ? 'red' : /^rgba\(169,169,169,/.test(c) ? 'grey' : 'other');
    const ranked = [];
    const dropped = [];
    const calls = [];
    Object.keys(byRow).forEach((k) => {
      const measured = vers.filter((v) => byRow[k][v]); // the releases that measured this row, oldest first
      const run0 = runsOf[k][measured[0]];
      if (measured.length < 2) { dropped.push({ key: k, model: run0.model, n: run0.n, version: measured[0], run: run0.id }); return; }
      const steps = measured.slice(1).map((v, i) => {
        const previous = measured[i];
        const value = better(k, previous, v);
        if (M.point) calls.push({ older: runsOf[k][previous].id, newer: runsOf[k][v].id });
        return { version: v, previous, columnBefore: vers[vers.indexOf(v) - 1], value, detail: ratioDetail(k, previous, v) };
      });
      const first = measured[0], last = measured[measured.length - 1];
      const total = better(k, first, last);
      if (M.point) calls.push({ older: runsOf[k][first].id, newer: runsOf[k][last].id });
      const [model, n] = k.split('|'); // as releases.js:73 does, a "|" in the model included (plan review Codex #19)
      ranked.push({ key: k, model, n: +n, runModel: run0.model, runN: run0.n, measured, steps, total, totalDetail: ratioDetail(k, first, last), first, last });
    });
    const latest = vers[vers.length - 1];
    const stepAt = (r, v) => { const s = r.steps.find((x) => x.version === v); return s ? s.value : undefined; };
    const key = (r) => (sort === 'latest' ? (stepAt(r, latest) === undefined ? -Infinity : stepAt(r, latest)) : sort === 'abs' ? Math.abs(Math.log(r.total)) : r.total);
    ranked.sort((a, b) => key(b) - key(a) || a.model.localeCompare(b.model));
    const asOld = (r) => ({
      key: r.key, model: r.model, n: r.n,
      vals: Object.fromEntries(Object.keys(byRow[r.key]).map((v) => [v, { v: byRow[r.key][v].v, ge: !!byRow[r.key][v].ge }])),
      steps: Object.fromEntries(r.steps.map((s) => [s.version, s.value])), total: r.total, first: r.first, last: r.last,
    });
    // vals and steps compared as sets of releases (the page's own objects keep insertion order, which is index order).
    const sorted = (x) => x && x.map((r) => Object.assign({}, r, { vals: Object.fromEntries(Object.keys(r.vals).sort().map((v) => [v, r.vals[v]])), steps: Object.fromEntries(Object.keys(r.steps).sort().map((v) => [v, r.steps[v]])) }));
    check('the rows before Show: keys, values, bounds, steps, Total, first and last (captured at applyShow)', sorted(ranked.map(asOld)), sorted(cap.preShow));
    // Codex #2: each step's previous release, worked out above, is the one the page divided by. On a per-batch metric
    // the page's own calls say it (the two runs of each batchRatio); on the others the captured step must equal the
    // ratio to that release's value, which a step taken against another release fails wherever the values differ.
    if (M.point) {
      const byRuns = (xs) => xs.map((x) => x.older + ' → ' + x.newer).sort();
      check('per-batch ratios: the two runs of every step and Total (captured at batchRatio)', byRuns(calls), byRuns(cap.batchRatios));
    }
    check('each step against its previous release (captured steps)', ranked.map((r) => r.steps.map((s) => s.value)),
      ranked.map((r) => { const c = (cap.preShow || []).find((x) => x.key === r.key); return c ? r.steps.map((s) => c.steps[s.version]) : null; }));

    // Codex #2, from the captured rows alone: the previous release recorded for each step is the newest release before
    // it that has a value in the row the page ranked, and, on a metric with one value per run, the page's step is
    // exactly the ratio to that release's value. A fault in the recorded release alone fails here.
    const recorded = ranked.map((r) => ({ key: r.key, steps: r.steps.map((s) => ({ version: s.version, previous: s.previous })) }));
    const fromCaptured = recorded.map((r) => {
      const c = (cap.preShow || []).find((x) => x.key === r.key);
      if (!c) return null;
      const measuredThere = Object.keys(c.vals).sort(cmpVer);
      return { key: r.key, steps: r.steps.map((s) => ({ version: s.version, previous: measuredThere[measuredThere.indexOf(s.version) - 1] })) };
    });
    check('each step\'s recorded previous release: the newest before it with a value in the captured row (Codex #2)', recorded, fromCaptured);
    if (!M.point) {
      check('each captured step is the ratio to the recorded previous release\'s captured value (Codex #2)', recorded.map(() => true), recorded.map((r) => {
        const c = (cap.preShow || []).find((x) => x.key === r.key);
        return !!c && r.steps.every((s) => { const a = c.vals[s.previous], b = c.vals[s.version]; return !!a && !!b && c.steps[s.version] === (M.higher ? b.v / a.v : a.v / b.v); });
      }));
    }

    // ---- worked: Show, more (releases.js:81-83) -----------------------------------------------------------------
    const total = ranked.length;
    const list = ranked.slice();
    applyShow(list, show, featured);
    check('the rows after Show (captured at applyShow)', sorted(list.map(asOld)), sorted(cap.postShow));
    const moreHtml = moreButton(list.length, total, show);
    const next = shownMore(list.length, total, show);
    check('the "more" step (captured at moreButton)', { shown: list.length, total, show, html: moreHtml }, cap.more);
    const short = (v) => v.replace(/^\d{4}\./, '');

    // ---- worked: heads, cells, Total, counts (releases.js:84-109) ------------------------------------------------
    const heads = vers.map((v, j) => {
      const fl = Object.keys(flags[v] || {}).sort(), pf = j ? flags[vers[j - 1]] || {} : {};
      const added = fl.filter((f) => !pf[f]);
      const sub = day(dates[v]).slice(0, 7) + (added.length ? '  ' + added.map((f) => '+' + (FLAG_LABEL[f] || f)).join(' ') : '');
      return {
        version: v, short: short(v), mark: sort === 'latest' && v === latest ? ' ▼' : '', date: dates[v], month: day(dates[v]).slice(0, 7), flags: fl, added,
        addedLabels: added.map((f) => '+' + (FLAG_LABEL[f] || f)), text: short(v) + (sort === 'latest' && v === latest ? ' ▼' : ''), sub,
        colour: v === latest ? 'var(--title)' : 'var(--muted)', subColour: added.length ? 'var(--text)' : 'var(--faint)',
      };
    });
    const totalHead = 'Total' + (sort === 'latest' ? '' : ' ▼');
    const rows = list.map((r) => {
      const cells = vers.map((v) => {
        const x = byRow[r.key][v];
        if (!x) return { version: v, run: null, text: '—', colour: 'var(--faint)' };
        const s = r.steps.find((y) => y.version === v);
        const b = s ? s.value : undefined;
        return {
          version: v, run: runsOf[r.key][v].id, v: x.v, ge: !!x.ge, text: (x.ge ? '≥' : '') + fmt(x.v),
          step: s ? { value: b, previous: s.previous, previousShort: short(s.previous), columnBefore: s.columnBefore, gap: s.previous !== s.columnBefore, text: times(b, M.higher), class: classOf(b), tint: tint(b), tintSide: tintSide(tint(b)), subColour: b > 1.02 ? 'var(--title)' : 'var(--muted)', detail: s.detail } : null,
          tint: tint(b),
        };
      });
      return {
        key: r.key, model: r.model, n: r.n, runModel: r.runModel, runN: r.runN, nText: '×' + r.n, measured: r.measured, cells,
        total: { value: r.total, text: times(r.total, M.higher), class: classOf(r.total), first: r.first, last: r.last, span: short(r.first) + ' → ' + short(r.last), colour: r.total > 1.02 ? 'var(--accent)' : r.total < 0.98 ? 'var(--muted)' : 'var(--text)', detail: r.totalDetail },
      };
    });
    // D137: per release, every step in that column over every row before Show, each against its own previous release.
    const counts = vers.map((v) => {
      const steps = ranked.map((r) => r.steps.find((s) => s.version === v)).filter(Boolean);
      return { version: v, up: steps.filter((s) => classOf(s.value) === 'up').length, down: steps.filter((s) => classOf(s.value) === 'down').length, compared: steps.length };
    });
    if (!M.point) {
      // Every tint the page asked for, in the order it drew the cells (a cell with no step asks for undefined).
      const tintCalls = rows.flatMap((r) => r.cells.filter((c) => c.run).map((c) => ({ step: c.step ? c.step.value : undefined, colour: c.tint })));
      check('each cell\'s tint (captured at tint)', tintCalls, cap.tints);
    }

    // ---- shown: the panel ---------------------------------------------------------------------------------------
    const panel = app.querySelector('.side-main > section.panel');
    const head = panel && panel.querySelector('.panel-head');
    const capNote = panel && panel.querySelector('.panel-sub .cap-note');
    const panelShown = panel ? {
      title: head.querySelector('h2').textContent,
      caption: capNote ? (capNote.querySelector(':scope > p.caption') || {}).textContent || null : null,
      how: capNote ? (capNote.querySelector('details.more-note p.caption') || {}).textContent || null : null,
      howOpen: !!(capNote && (capNote.querySelector('details.more-note') || {}).open),
      key: head.querySelector('.heat-scale') ? head.querySelector('.heat-scale').textContent : null,
      empty: [...panel.querySelectorAll(':scope > .empty, .picked .empty')].map((e) => e.textContent),
      more: panel.querySelector('.more button') ? { text: panel.querySelector('.more button').textContent, value: panel.querySelector('.more button').dataset.v } : null,
    } : null;
    shown.panel = panelShown;

    // Words (releases.js:111-119, common.js:419-438).
    const HEAD = metricText(metric, M, slo, rackKw);
    check('title and how-line (captured at metricText)', HEAD, cap.words);
    const caption = GEN_TASKS[task] + ', ' + shapeLabel(scen, task) + ' ISL/OSL. ' + (dev === 'all' ? 'Every RNGD device count.' : 'RNGD ×' + dev + '.')
      + (M.kw ? ' 8-card server power: RNGD ' + serverKw('RNGD') + ' kW.' : '') + (M.slo ? ' ≥ = lower bound.' : '');
    const method = M.point ? ' Pick a model to see every batch, one bar per release; the multiple above each batch is the latest release over the first that measured the model.'
      : ' Each cell is the value on that release; the small figure is the multiple over the previous release that measured the model (' + (M.higher ? 'higher' : 'lower')
        + ' is better). Total = first measured → latest. The header marks server flags a release turned on (e.g. +overlap = --enable-overlap-scheduling).';
    const boundLine = M.slo ? ' ≥: still above ' + slo + ' tok/s per user at the largest batch measured.' : '';
    const words = {
      title: HEAD[0] + ' by furiosa-llm release', caption, how: HEAD[1] + method + boundLine,
      parts: { metricHow: HEAD[1], method, bound: boundLine }, key: M.point ? null : '0.80×1.20×vs previous release',
    };
    check('caption and how-line (captured at note)', { key: 'releases', short: caption, long: words.how }, cap.note);
    check('title', words.title, panelShown && panelShown.title);
    check('caption', words.caption, panelShown && panelShown.caption);
    check('how-line', words.how, panelShown && panelShown.how);
    check('the tint key', words.key, panelShown && panelShown.key);

    // ---- shown: the grid ----------------------------------------------------------------------------------------
    const heat = panel && panel.querySelector('.heat');
    let grid = null;
    if (heat) {
      const cells = [...heat.children].map((d) => ({
        cls: d.className, main: d.children[0] ? d.children[0].textContent : d.textContent, sub: d.children[1] ? d.children[1].textContent : null,
        bg: styleOf(d, 'background'), colour: styleOf(d, 'color'), weight: styleOf(d, 'font-weight'), subColour: d.children[1] ? styleOf(d.children[1], 'color') : null,
      }));
      const cols = cells.filter((c) => /\bhdr\b/.test(c.cls)).length;
      const columns = styleOf(heat, 'grid-template-columns');
      grid = {
        columns,
        head: cells.slice(0, cols).map((c) => ({ text: c.main, sub: c.sub, colour: c.colour, subColour: c.subColour, weight: c.weight })),
        rows: [],
      };
      for (let i = cols; i + cols <= cells.length; i += cols) {
        const row = cells.slice(i, i + cols);
        grid.rows.push({
          model: row[0].main, nText: row[1].main, nColour: row[1].colour,
          cells: row.slice(2, cols - 1).map((c) => ({ text: c.main, sub: c.sub, bg: c.bg, colour: c.colour, subColour: c.subColour })),
          total: { text: row[cols - 1].main, sub: row[cols - 1].sub, colour: row[cols - 1].colour, weight: row[cols - 1].weight, subColour: row[cols - 1].subColour },
        });
      }
      if (cells.length % cols) grid.rows.push({ broken: cells.length % cols });
    }
    shown.grid = grid;
    if (!M.point && rows.length) {
      check('grid: the head, in order', ['Model', 'RNGD'].concat(heads.map((h) => h.text)).concat([totalHead]), grid && grid.head.map((h) => h.text));
      check('grid: each release head\'s month and flags added', heads.map((h) => h.sub), grid && grid.head.slice(2, -1).map((h) => h.sub));
      check('grid: each release head\'s colours', heads.map((h) => [h.colour, h.subColour]), grid && grid.head.slice(2, -1).map((h) => [h.colour, h.subColour]));
      check('grid: the column widths', rows.length ? 'minmax(220px,1.6fr) 56px repeat(' + vers.length + ',minmax(110px,1fr)) 120px' : null, grid && grid.columns);
      check('grid: rows in order (model, count)', rows.map((r) => [r.model, r.nText]), grid ? grid.rows.map((r) => [r.model, r.nText]) : []);
      check('grid: each cell\'s value text', rows.map((r) => r.cells.map((c) => c.text)), grid ? grid.rows.map((r) => r.cells.map((c) => c.text)) : []);
      check('grid: each cell\'s step text', rows.map((r) => r.cells.map((c) => (c.step ? c.step.text : null))), grid ? grid.rows.map((r) => r.cells.map((c) => c.sub)) : []);
      check('grid: each cell\'s tint', rows.map((r) => r.cells.map((c) => (c.run ? c.tint : 'transparent'))), grid ? grid.rows.map((r) => r.cells.map((c) => c.bg)) : []);
      check('grid: each step\'s colour', rows.map((r) => r.cells.map((c) => (c.run ? (c.step ? c.step.subColour : null) : null))), grid ? grid.rows.map((r) => r.cells.map((c) => (c.sub ? c.subColour : null))) : []);
      check('grid: a missing release is a faint dash', rows.map((r) => r.cells.map((c) => (c.run ? null : 'var(--faint)'))), grid ? grid.rows.map((r) => r.cells.map((c) => (c.text === '—' ? c.colour : null))) : []);
      check('grid: Total\'s text, span and colour', rows.map((r) => [r.total.text, r.total.span, r.total.colour]), grid ? grid.rows.map((r) => [r.total.text, r.total.sub, r.total.colour]) : []);
    } else check(M.point ? 'no grid on a per-batch metric' : 'no grid when no row is shown', null, grid);

    // ---- worked and shown: tiles, the picked model, the per-batch chart (releases.js:120-132, common.js:336-368) ----
    let perBatch = null;
    if (M.point && list.length) {
      const relsOf = (r) => vers.filter((v) => runsOf[r.key][v]);
      const subOf = (r) => 'RNGD ×' + r.n + ' · ' + relsOf(r).map(short).join(', ');
      const items = list.map((r) => ({ key: r.key, name: r.model, sub: subOf(r) }));
      const pick = items.some((x) => x.key === st.pick) ? st.pick : items[0].key;
      check('tiles (captured at pickTiles)', { items, pick }, cap.tiles);
      check('pick (captured at pickedKey)', pick, cap.pick);
      const r0 = list.find((r) => r.key === pick), rv = relsOf(r0);
      const series = rv.map((v, j) => ({ version: v, name: short(v), color: 'var(--c-red-' + Math.min(3, rv.length - 1 - j) + ')', run: runsOf[r0.key][v] }));
      check('the chart\'s series (captured at batchChart)', { series: series.map((s) => ({ name: s.name, color: s.color, run: s.run.id })), ratio: [series.length - 1, 0], scen },
        cap.chart && { series: cap.chart.series, ratio: cap.chart.ratio, scen: cap.chart.scen });
      // The chart's cells: the first ok reading per batch (common.js:337-340).
      const firstPerBatch = (run, c) => { const p = pointsAt(run, scen).filter((q) => q.ok && q.conc === c)[0], v = p ? M.point.f(p, run) : null; return v === null || v === undefined || !isFinite(v) ? null : v; };
      const concs = [...new Set(series.flatMap((s) => pointsAt(s.run, scen).map((p) => p.conc)))].sort((a, b) => a - b);
      const groups = concs.map((c) => ({ conc: c, values: series.map((s) => firstPerBatch(s.run, c)) })).filter((g) => g.values.some((v) => v !== null)).map((g) => {
        const a = g.values[series.length - 1], b = g.values[0], k = a > 0 && b > 0 ? (M.higher ? a / b : b / a) : null;
        return Object.assign(g, { ratio: k, multiple: k === null ? null : multText(k, M.higher), colour: k === null ? null : k > 1.02 ? 'var(--accent)' : k < 0.98 ? 'var(--muted)' : 'var(--text)', texts: g.values.map((v) => (v === null ? null : fmt(v))) });
      });
      const tips = groups.map((g) => 'b' + g.conc + '\n' + series.map((s, j) => s.name + '  ' + (g.values[j] === null ? '—' : fmt(g.values[j]))).join('\n') + (g.ratio === null ? '' : '\n' + g.multiple));
      const legend = series.map((s) => s.name).concat(series.length > 1 ? ['× = ' + series[series.length - 1].name + ' vs ' + series[0].name] : []).concat(M.higher ? [] : ['lower is better']);
      const picked = panel.querySelector('.picked');
      const tilesShown = [...panel.querySelectorAll('.tiles label.tile')].map((t) => ({ name: t.querySelector('.name').textContent, sub: t.querySelector('.sub').textContent, on: t.classList.contains('on'), checked: t.querySelector('input').checked, value: t.querySelector('input').value }));
      const svg = picked && picked.querySelector('svg.chart');
      const chartShown = svg ? {
        batches: [...svg.querySelectorAll('text')].map((t) => t.textContent).filter((t) => /^b\d+$/.test(t)),
        multiples: [...svg.querySelectorAll('text.mult-s')].map((t) => ({ text: t.textContent, colour: styleOf(t, 'fill') })),
        tips: [...svg.querySelectorAll('g.bgrp')].map((g) => g.dataset.tip),
        bars: [...svg.querySelectorAll('g.bgrp')].map((g) => [...g.querySelectorAll('rect:not(.hit)')].map((b) => b.getAttribute('fill'))),
        axis: [...svg.querySelectorAll('text.axis-title')].map((t) => t.textContent),
      } : null;
      const legendShown = picked ? [...picked.querySelectorAll(':scope > .legend > span')].map((s) => s.textContent) : [];
      const swatches = picked ? [...picked.querySelectorAll(':scope > .legend .swatch')].map((s) => styleOf(s, 'background')) : [];
      const h3 = picked && picked.querySelector('h3');
      shown.tiles = tilesShown;
      shown.picked = h3 ? { name: h3.firstChild.textContent.replace(/ $/, ''), sub: (h3.querySelector('span') || {}).textContent || null } : null;
      shown.chart = chartShown;
      shown.chartLegend = legendShown;
      shown.chartEmpty = picked ? (picked.querySelector('.empty') || {}).textContent || null : null;
      // The tile's figure the page orders by and never shows (D142): its Total.
      perBatch = {
        tiles: list.map((r) => ({ key: r.key, model: r.model, n: r.n, line: subOf(r), total: r.total, totalText: multText(r.total, M.higher) })),
        pick, heading: { name: r0.model, sub: subOf(r0) },
        series: series.map((s) => ({ version: s.version, name: s.name, color: s.color, run: s.run.id })),
        groups: groups.map((g) => ({ conc: g.conc, values: g.values, texts: g.texts, ratio: g.ratio, multiple: g.multiple, colour: g.colour })),
        legend, swatches: series.map((s) => s.color), axis: [M.point.label.toUpperCase(), 'BATCH (CONCURRENCY)'], empty: groups.length ? null : 'No measured batches.',
      };
      check('tiles: keys, names, lines and which is picked', items.map((x) => ({ value: x.key, name: x.name, sub: x.sub, on: x.key === pick })), tilesShown.map((t) => ({ value: t.value, name: t.name, sub: t.sub, on: t.on && t.checked })));
      check('picked heading', perBatch.heading, shown.picked);
      if (groups.length) {
        check('chart: batches drawn', groups.map((g) => 'b' + g.conc), chartShown && chartShown.batches);
        check('chart: multiples and their colours', groups.filter((g) => g.multiple !== null).map((g) => ({ text: g.multiple, colour: g.colour })), chartShown && chartShown.multiples);
        check('chart: values per batch (hover text)', tips, chartShown && chartShown.tips);
        check('chart: a bar per value in its series\' colour, none for a gap', groups.map((g) => g.values.map((v, j) => (v === null ? null : series[j].color)).filter(Boolean)), chartShown && chartShown.bars);
        check('chart: axis titles', perBatch.axis, chartShown && chartShown.axis);
        check('chart: legend', legend, legendShown);
        check('chart: legend swatches', perBatch.swatches, swatches);
      } else check('chart: nothing to draw', 'No measured batches.', shown.chartEmpty);
    } else if (M.point) check('no tiles when nothing is ranked', 0, panel ? panel.querySelectorAll('.tiles label.tile').length : 0);

    const emptyLine = !list.length ? 'No RNGD model was measured on two or more releases for this selection.' : null;
    check('the empty line', emptyLine ? [emptyLine] : [], panelShown && panelShown.empty);
    check('the "more" button', next, panelShown && panelShown.more);

    return {
      address: location.hash, settings, shown, checks,
      loaded: sel.map((r) => r.id), evaluated, dropped, versions: vers,
      // Every ranked row before Show, in order, with each step's previous release (Codex #2) and its band class.
      ranked: ranked.map((r) => ({
        key: r.key, model: r.model, n: r.n, runModel: r.runModel, runN: r.runN, measured: r.measured,
        cells: Object.fromEntries(r.measured.map((v) => [v, { run: runsOf[r.key][v].id, v: byRow[r.key][v].v, ge: !!byRow[r.key][v].ge }])),
        steps: r.steps.map((s) => ({ version: s.version, previous: s.previous, columnBefore: s.columnBefore, value: s.value, class: classOf(s.value), tintSide: tintSide(tint(s.value)), text: times(s.value, M.higher), detail: s.detail })),
        total: { value: r.total, class: classOf(r.total), text: times(r.total, M.higher), first: r.first, last: r.last, detail: r.totalDetail },
      })),
      order: { before: ranked.map((r) => r.key), after: list.map((r) => r.key) },
      total, shownCount: list.length, more: next, heads, totalHead, rows, counts, words, perBatch, empty: emptyLine,
    };

    // The "more" button releases.js draws (common.js:413-417), as data.
    function shownMore(shownN, totalN, showV) {
      if (shownN >= totalN) return null;
      const nx = showV === 'featured' ? null : SHOW_STEPS.filter((n) => n > shownN && n < totalN)[0];
      return { text: 'Show ' + (nx ? 'top ' + nx : 'all ' + totalN) + ' · ' + (totalN - shownN) + ' more', value: String(nx || 'all') };
    }
  },
};
