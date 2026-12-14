// @ts-nocheck -- runs inside the old viewer's page, against its own globals (STATE, DATA, render, fmt, applyShow…).
// Loaded by scripts/summary-old.mjs with page.addInitScript, before the viewer's scripts; nothing here runs until the
// script calls it.
//
// facts() reads what the old RNGD vs GPU page (#summary, summary.js) shows for the address it is on, and what it worked
// out on the way (slice 5 plan, task 1; Codex #2: later tasks need the run IDs and unrounded values, not only the text).
// Three sources, each checked against the others:
//   captured   the page's own intermediate results, taken while it renders: its shared helpers (common.js) are wrapped
//              for one render, so the runs it loads (loadPoints), the ranked list before Show with every side's value,
//              bound, count and run (applyShow), the list after Show, each per-batch ratio (batchRatio), the series the
//              per-batch chart is drawn from (batchChart), the "more" step (moreButton), the words (metricText), the
//              featured list, Show, the pick, the tiles and the server power families are what summary.js itself used.
//   worked     what summary.js does with them, worked out again here with the old helpers, its lines copied (cited):
//              the settings and option lists, the count per model and side (also for models the page dropped), every
//              run evaluated at that count and its value, the winning run per side (the last non-null in the pool,
//              Codex #1), the bar lengths, the notes, the value and multiple texts, the tile lines, the per-batch cells
//              (the first ok point per batch, as the chart reads them) and the per-batch readings the ranking uses (the
//              last ok point per batch, Codex #4), the title, caption and how-line.
//   shown      the page as drawn: every control's value and options, the panel's words, each row's text and its bars'
//              widths as written in their style, the tiles, the picked heading, the chart's labels, multiples and
//              hover text, the "more" button and the empty lines.
// `checks` lists every comparison of worked against captured and shown; a false one means this reader is wrong about
// the old page, and the script fails.
'use strict';

window.__summaryOld = {
  async facts() {
    // ---- capture one render ------------------------------------------------------------------------------------
    const cap = { loaded: null, preShow: null, postShow: null, batchRatios: [], chart: null, more: null, words: null, featured: null, show: null, pick: null, tiles: null, kwFamilies: null }
    const snapSide = (s) => (s ? { run: s.run.id, n: s.n, v: s.v, ge: s.ge } : null)
    const snapList = (list) => list.map((x) => ({ model: x.model, ratio: x.ratio, r: snapSide(x.r), g: snapSide(x.g) }))
    const originals = {}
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
    wrap('applyShow', (a) => { cap.preShow = snapList(a[0]); }, (a) => { cap.postShow = snapList(a[0]); });
    wrap('batchRatio', null, (a, r) => { cap.batchRatios.push({ scen: a[1], gpu: a[2].id, rngd: a[3].id, value: r }); });
    wrap('batchChart', (a) => { cap.chart = { metric: a[0], series: a[1].map((s) => ({ name: s.name, run: s.run.id })), ratio: a[2].slice(), scen: a[3] }; });
    wrap('moreButton', null, (a, r) => { cap.more = { shown: a[0], total: a[1], show: a[2], html: r }; });
    wrap('metricText', null, (a, r) => { cap.words = r.slice(); });
    wrap('featuredFor', null, (a, r) => { cap.featured = r.slice(); });
    wrap('showOf', null, (a, r) => { cap.show = r; });
    wrap('pickedKey', null, (a, r) => { cap.pick = r; });
    wrap('pickTiles', (a) => { cap.tiles = { items: a[1].map((x) => ({ key: x.key, name: x.name, sub: x.sub })), pick: a[2] }; });
    wrap('serverKwInputs', (a) => { cap.kwFamilies = a[0].slice(); });
    try {
      await render(); // the router's own render, awaited, so the page is complete for the address it is on
    } finally {
      for (const k of Object.keys(originals)) window[k] = originals[k];
    }

    const app = document.getElementById('app');
    const checks = [];
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const check = (fact, worked, other, ok) => checks.push({ fact, worked, other, ok: ok === undefined ? same(worked, other) : ok });
    const near = (a, b) => (a === null || b === null ? a === b : Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a)));

    // ---- shown: the controls ------------------------------------------------------------------------------------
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
    const status = (app.querySelector('.side-main > .status, #app > .status') || {}).textContent || null;

    // ---- worked: the settings (summary.js:5-39) -----------------------------------------------------------------
    const st = STATE;
    const all = (await generationRuns()).concat(await poolingRuns());
    const TASKS = Object.assign({}, GEN_TASKS, POOL_TASKS);
    const tasks = Object.keys(TASKS).filter((t) => all.some((r) => r.task === t));
    const task = tasks.indexOf(st.task) >= 0 ? st.task : tasks[0];
    const tRuns = all.filter((r) => r.task === task);
    const METRICS = metricsFor(task);
    const scens = shapeOptions(tRuns);
    const scen = pickShape(st.scen, scens);
    const slo = st.slo > 0 ? st.slo : 20, rackKw = +st.rack > 0 ? +st.rack : RACK_KW;
    const plats = {};
    tRuns.forEach((r) => { if ((r.shapes || []).indexOf(scen) >= 0) plats[platformKey(r)] = r; });
    const keys = Object.keys(plats);
    const rngdKeys = keys.filter((k) => family(plats[k].hw) === 'rngd').sort((a, b) => cmpVer(plats[b].ver, plats[a].ver));
    const gpuKeys = keys.filter((k) => family(plats[k].hw) !== 'rngd').sort((a, b) => famOrder(plats[a].hw) - famOrder(plats[b].hw) || cmpVer(plats[b].ver, plats[a].ver));
    const rngd = rngdKeys.indexOf(st.rngd) >= 0 ? st.rngd : rngdKeys[0];
    const gpuHws = [...new Set(gpuKeys.map((k) => plats[k].hw))];
    const gpuOpts = gpuHws.map((h) => 'hw:' + h).concat(gpuKeys);
    const gpu = gpuOpts.indexOf(st.gpu) >= 0 ? st.gpu : 'hw:' + (gpuHws.filter((h) => family(h) === 'rtx')[0] || gpuHws[0]);
    const gpuHw = gpu && gpu.indexOf('hw:') === 0 ? gpu.slice(3) : null;
    const gpuLabel = !gpu ? '—' : gpuHw ? gpuHw + ' · newest version per model' : platformLabel(gpu);
    const counts = [...new Set(tRuns.map((r) => r.n))].sort((a, b) => a - b);
    const dev = counts.indexOf(+st.dev) >= 0 ? +st.dev : st.dev === 'best' ? 'best' : 'match';
    const featured = isPooling(task) ? [] : featuredFor((plats[rngd] || {}).ver);
    const show = showOf(st, featured);
    const metric = METRICS[st.metric] ? st.metric : isPooling(task) ? (task === 'rerank' ? 'epairs' : 'etps') : 'tpkw';
    const M = METRICS[metric];
    const powerFamilies = M.kw ? ['rngd', family(gpuHw || (plats[gpu] || {}).hw || '')].filter((f) => SERVER_KW[f]) : [];
    const settings = {
      asked: Object.assign({}, st),
      tasks, task, shapes: scens, shape: scen, slo, rackKw, rngdOptions: rngdKeys, rngd: rngd || null, gpuOptions: gpuOpts, gpu: gpu || null, gpuHw, gpuLabel,
      counts, dev, devShown: (control('dev') || {}).value || null, metrics: Object.keys(METRICS), metric, higher: M.higher, point: !!M.point,
      uses: { slo: !!M.slo, rack: !!M.rack, kw: !!M.kw }, featured, show, powerFamilies,
      serverKw: { rngd: serverKw('RNGD'), gpu: serverKw(gpuHw || (plats[gpu] || {}).hw || '') || null },
    };
    // Each control as summary.js:43-51 builds it, against the page.
    const opt = (k) => ({ value: k, label: platformLabel(k) });
    const wantControls = [
      ['rngd', 'RNGD', rngd, rngdKeys.map(opt)],
      ['gpu', 'Compare with', gpu, gpuOpts.map((k) => (k.indexOf('hw:') === 0 ? { value: k, label: k.slice(3) + ' · newest per model' } : opt(k)))],
      ['dev', 'Devices', String(dev), [{ value: 'match', label: 'Same as RNGD' }].concat(isPooling(task) ? [] : [{ value: 'best', label: 'Best per side · TPS/kW' }]).concat(counts.map((n) => ({ value: String(n), label: '×' + n + ' both sides' })))],
      ['task', 'Task', task, tasks.map((t) => ({ value: t, label: TASKS[t] }))],
      ['scen', shapeParts(scens[0] || '').batch ? 'ISL · request' : 'ISL / OSL', scen, scens.map((s) => ({ value: s, label: shapeLabel(s, task) }))],
      ['metric', 'Metric', metric, Object.keys(METRICS).map((k) => ({ value: k, label: METRICS[k].label }))],
      ['show', 'Show', String(show), (featured.length ? [{ value: 'featured', label: 'Featured models' }] : []).concat(SHOW_STEPS.map((n) => ({ value: String(n), label: 'Top ' + n }))).concat([{ value: 'all', label: 'All models' }])],
    ];
    for (const [k, label, value, options] of wantControls) {
      const c = control(k);
      check(`control ${k}: label and options`, { label, options }, c && { label: c.label, options: c.options.map((o) => ({ value: o.value, label: o.label })) });
      // A value with no option (dev=best on Embedding and Rerank) leaves the browser on the first option (D90).
      const optionValues = options.map((o) => o.value);
      check(`control ${k}: value`, optionValues.indexOf(value) >= 0 ? value : optionValues[0] || '', c && c.value);
    }
    check('control slo shown', M.slo ? String(slo) : null, control('slo') && control('slo').value);
    check('control rack shown', M.rack ? String(rackKw) : null, control('rack') && control('rack').value);
    check('server power families (summary.js:49)', powerFamilies, (cap.kwFamilies || []).filter((f) => SERVER_KW[f]));
    check('featured (captured)', featured, isPooling(task) ? featured : cap.featured);
    check('show (captured)', show, cap.show);

    const panel = app.querySelector('.side-main > section.panel');
    const shown = { status, groups };
    if (!rngd || !scen) {
      check('the page says there is no RNGD result', 'No RNGD results for this task.', status);
      return { address: location.hash, settings, shown, checks, empty: status };
    }

    // ---- worked: the runs compared (summary.js:55-86) -----------------------------------------------------------
    const onGpu = (r) => (gpuHw ? r.hw === gpuHw && family(r.hw) !== 'rngd' && (r.shapes || []).indexOf(scen) >= 0 : platformKey(r) === gpu);
    const newestVer = {};
    tRuns.filter(onGpu).forEach((r) => { if (!newestVer[r.model] || cmpVer(r.ver, newestVer[r.model]) > 0) newestVer[r.model] = r.ver; });
    const hwNewest = Object.values(newestVer).reduce((a, v) => (!a || cmpVer(v, a) > 0 ? v : a), null);
    const sel = tRuns.filter((r) => (platformKey(r) === rngd || (onGpu(r) && r.ver === newestVer[r.model])) && (typeof dev !== 'number' || r.n === dev));
    check('the runs loaded (summary.js:59-60)', sel.map((r) => r.id), cap.loaded);
    const sideOf = (r) => (platformKey(r) === rngd ? 'r' : 'g');
    const ns = {};
    sel.forEach((r) => { const s = (ns[r.model] = ns[r.model] || { r: [], g: [] }); if (s[sideOf(r)].indexOf(r.n) < 0) s[sideOf(r)].push(r.n); });
    const pickN = {};
    const bestScores = {};
    Object.keys(ns).forEach((m) => {
      const rs = ns[m].r.slice().sort((a, b) => b - a), gs = ns[m].g;
      if (dev === 'match') {
        const rn = rs.filter((n) => gs.indexOf(n) >= 0)[0] || rs[0];
        const gn = gs.slice().sort((a, b) => Math.abs(Math.log(a / rn)) - Math.abs(Math.log(b / rn)) || b - a)[0];
        pickN[m] = { r: rn, g: gn };
      } else if (dev === 'best') {
        const scored = (side) => sel.filter((r) => r.model === m && sideOf(r) === side)
          .map((r) => ({ run: r.id, n: r.n, v: ((METRICS.tpkw || M).f(pointsAt(r, scen), r, slo) || { v: -1 }).v }));
        const by = (side) => scored(side).slice().sort((a, b) => b.v - a.v || a.n - b.n)[0];
        bestScores[m] = { r: scored('r'), g: scored('g'), by: METRICS.tpkw ? 'tpkw' : metric };
        pickN[m] = { r: (by('r') || {}).n, g: (by('g') || {}).n };
      } else pickN[m] = { r: dev, g: dev };
    });
    // Every run at its side's count, in pool order, with its value; the last non-null one of a side is the one ranked.
    const evaluated = [];
    const best = {};
    sel.forEach((r) => {
      const s = sideOf(r);
      if (!pickN[r.model] || r.n !== pickN[r.model][s]) return;
      const m = M.f(pointsAt(r, scen), r, slo, rackKw);
      evaluated.push({ model: r.model, side: s === 'r' ? 'rngd' : 'gpu', run: r.id, n: r.n, layout: r.layout, value: m ? { v: m.v, ge: !!m.ge } : null });
      if (m) (best[r.model] = best[r.model] || {})[s] = { v: m.v, n: r.n, ge: !!m.ge, run: r };
    });
    const ranked = Object.keys(best).filter((m) => best[m].r && best[m].g).map((m) => {
      const r = best[m].r, g = best[m].g;
      const perBatch = M.point ? batchRatio(M, scen, g.run, r.run) : null;
      const single = !g || !(g.v > 0) || !(r.v > 0) ? null : M.higher ? r.v / g.v : g.v / r.v;
      return { model: m, r, g, perBatch, single, ratio: perBatch !== null ? perBatch : single };
    });
    ranked.sort((a, b) => (b.ratio === null ? -1 : b.ratio) - (a.ratio === null ? -1 : a.ratio) || a.model.localeCompare(b.model));
    check('the ranked list before Show: models, runs, values, bounds, counts and ratios (captured at applyShow)', snapList(ranked), cap.preShow);
    const dropped = Object.keys(ns).filter((m) => !(best[m] && best[m].r && best[m].g)).sort().map((m) => ({
      model: m, counts: pickN[m], rngd: !!(best[m] && best[m].r), gpu: !!(best[m] && best[m].g),
    }));
    // Per-batch readings (M.point): the ones the ranking uses, the last ok point per batch (common.js:443), and the
    // pairs it keeps (both above zero, common.js:445); and the first ok point per batch, as the chart reads them.
    const lastPerBatch = (run) => Object.fromEntries(pointsAt(run, scen).filter((p) => p.ok).map((p) => [p.conc, M.point.f(p, run)]));
    const firstPerBatch = (run, c) => { const p = pointsAt(run, scen).filter((q) => q.ok && q.conc === c)[0], v = p ? M.point.f(p, run) : null; return v === null || v === undefined || !isFinite(v) ? null : v; };
    const pairs = M.point ? ranked.map((x) => {
      const vg = lastPerBatch(x.g.run), vr = lastPerBatch(x.r.run);
      const batches = Object.keys(vg).map((c) => ({ conc: +c, gpu: vg[c], rngd: vr[c] === undefined ? null : vr[c], shared: c in vr, used: vg[c] > 0 && vr[c] > 0 }));
      const rngdOnly = Object.keys(vr).filter((c) => vg[c] === undefined).map((c) => ({ conc: +c, rngd: vr[c] }));
      return { model: x.model, gpu: x.g.run.id, rngd: x.r.run.id, perBatch: x.perBatch, single: x.single, ratio: x.ratio, batches, rngdOnly };
    }) : [];
    // Called once per model in the page's order before the sort (summary.js:89-92); compared in the order of the runs.
    const byRuns = (xs) => xs.slice().sort((a, b) => (a.rngd + a.gpu < b.rngd + b.gpu ? -1 : 1))
    if (M.point) check('per-batch ratios (captured at batchRatio)', byRuns(ranked.map((x) => ({ scen, gpu: x.g.run.id, rngd: x.r.run.id, value: x.perBatch }))), byRuns(cap.batchRatios));

    // ---- worked: Show, more, bars, rows (summary.js:97-128) -----------------------------------------------------
    const total = ranked.length;
    const list = ranked.slice();
    applyShow(list, show, featured);
    check('the ranked list after Show (captured at applyShow)', snapList(list), cap.postShow);
    const moreHtml = moreButton(list.length, total, show);
    const next = shownMore(list.length, total, show);
    check('the "more" step (captured at moreButton)', { shown: list.length, total, show, html: moreHtml }, cap.more);
    const maxRatio = Math.max(1, ...list.map((x) => x.ratio || 0));
    const gpuLen = Math.min(60, Math.max(25, 85 / maxRatio));
    const label = (x) => (x ? (x.ge ? '≥' : '') + fmt(x.v) + '  ×' + x.n : '—');
    const sub = (x) => 'RNGD ×' + x.r.n + ' · ' + x.g.run.hw + ' ×' + x.g.n + (dev === 'match' && x.g.n !== x.r.n ? ' (×' + x.r.n + ' not measured)' : '')
      + (gpuHw ? ' · ' + backendLabel(x.g.run.backend) + ' ' + x.g.run.ver : '');
    const rows = list.map((x) => {
      const gp = x.ratio === null ? 0 : gpuLen, rp = x.ratio === null ? 0 : Math.max(0.2, Math.min(88, gpuLen * x.ratio));
      const bound = x.ratio === null ? null : x.g.ge && !x.r.ge ? '≤' : x.r.ge && !x.g.ge ? '≥' : '';
      const notes = [];
      if (gpuHw && x.g.run.ver !== hwNewest) notes.push({ text: '· ' + backendLabel(x.g.run.backend) + ' ' + x.g.run.ver, hint: 'not measured on the newest version' });
      if (x.g.n !== x.r.n && dev === 'match') notes.push({ text: '· GPU ×' + x.r.n + ' not measured', hint: 'the GPU was not measured at RNGD\'s device count' });
      return {
        model: x.model,
        rngd: { run: x.r.run.id, n: x.r.n, v: x.r.v, ge: x.r.ge, text: label(x.r) },
        gpu: { run: x.g.run.id, n: x.g.n, v: x.g.v, ge: x.g.ge, text: label(x.g), ver: x.g.run.ver },
        ratio: x.ratio, perBatch: x.perBatch, single: x.single, bound,
        multiple: x.ratio === null ? null : bound + multText(x.ratio, M.higher),
        accent: x.ratio === null ? null : x.ratio >= 1,
        notes, bars: { rngd: rp, gpu: gp }, capped: x.ratio !== null && gpuLen * x.ratio > 88,
        tile: sub(x) + (x.ratio === null ? '' : ' · ' + multText(x.ratio, M.higher)),
      };
    });

    // ---- shown: the panel ---------------------------------------------------------------------------------------
    const head = panel && panel.querySelector('.panel-head');
    const capNote = panel && panel.querySelector('.panel-sub .cap-note');
    const panelShown = panel ? {
      title: head.querySelector('h2').textContent,
      caption: (capNote.querySelector(':scope > p.caption') || {}).textContent || null,
      how: (capNote.querySelector('details.more-note p.caption') || {}).textContent || null,
      howOpen: !!(capNote.querySelector('details.more-note') || {}).open,
      key: [...head.querySelectorAll(':scope > .legend > span')].map((s) => ({ text: s.textContent, colour: s.querySelector('.swatch').style.background })),
      empty: [...panel.querySelectorAll(':scope > .empty')].map((e) => e.textContent),
      more: panel.querySelector('.more button') ? { text: panel.querySelector('.more button').textContent, value: panel.querySelector('.more button').dataset.v } : null,
    } : null;
    shown.panel = panelShown;

    // Words (summary.js:131-138, common.js:419-438).
    const gHw = gpuHw || (plats[gpu] || {}).hw || '';
    const servers = M.kw ? ' 8-card server power: RNGD ' + serverKw('RNGD') + ' kW' + (SERVER_KW[family(gHw)] ? ', ' + FAMILY_NAME[family(gHw)] + ' ' + serverKw(gHw) + ' kW' : '') + '.' : '';
    const devices = dev === 'match' ? ' Both sides at RNGD\'s device count (the GPU at its nearest measured count where it lacks it, marked).'
      : dev === 'best' ? ' Each side at its best device count by TPS per kW at the SLO, the same for every metric.' : ' ×' + dev + ' on both sides.';
    const boundLine = M.slo ? ' ≥: still above ' + slo + ' tok/s per user at the largest batch measured.' : '';
    const HEAD = metricText(metric, M, slo, rackKw);
    check('title and how-line (captured at metricText)', HEAD, cap.words);
    const ranking = M.point ? ' Ranked at ' + pointRead(metric) + '; pick a model to see every batch.' : '';
    const words = {
      title: HEAD[0],
      caption: TASKS[task] + ', ' + shapeLabel(scen, task) + (isPooling(task) ? '.' : ' ISL/OSL.') + servers + devices + (M.slo ? ' ≥ = lower bound.' : ''),
      how: HEAD[1] + ranking + boundLine,
      parts: { metricHow: HEAD[1], ranking, bound: boundLine, servers, devices },
      key: [platformLabel(rngd), gpuLabel],
    };
    check('title', words.title, panelShown && panelShown.title);
    check('caption', words.caption, panelShown && panelShown.caption);
    check('how-line', words.how, panelShown && panelShown.how);
    check('key', words.key, panelShown && panelShown.key.map((k) => k.text));

    // ---- shown: the ranked bars ---------------------------------------------------------------------------------
    const widthOf = (el) => { const m = /width:\s*([-\d.e]+)%/.exec(el.getAttribute('style') || ''); return m ? +m[1] : null; };
    const rowsShown = panel ? [...panel.querySelectorAll('.bar-row')].map((row) => {
      const name = row.querySelector('.name');
      const ratio = row.querySelector('.ratio');
      const vals = [...row.querySelectorAll('.bar-vals > span')];
      return {
        model: name.firstChild.textContent.replace(/ $/, ''), // a note follows the name after a space
        notes: [...name.querySelectorAll('span.faint.mono')].map((s) => ({ text: s.textContent, hint: s.getAttribute('title') })),
        bars: { rngd: widthOf(row.querySelector('.bar.r')), gpu: widthOf(row.querySelector('.bar.g')) },
        multiple: ratio ? ratio.textContent : null,
        accent: ratio ? /accent/.test(ratio.style.color) : null,
        rngd: vals[0] ? vals[0].textContent : null,
        gpu: vals[1] ? vals[1].textContent : null,
      };
    }) : [];
    shown.rows = rowsShown;
    if (!M.point) {
      check('rows: models in order', rows.map((x) => x.model), rowsShown.map((x) => x.model));
      check('rows: notes', rows.map((x) => x.notes), rowsShown.map((x) => x.notes));
      check('rows: value texts', rows.map((x) => [x.rngd.text, x.gpu.text]), rowsShown.map((x) => [x.rngd, x.gpu]));
      check('rows: multiples with their mark', rows.map((x) => x.multiple), rowsShown.map((x) => x.multiple));
      check('rows: multiple in the accent colour from 1×', rows.map((x) => x.accent), rowsShown.map((x) => x.accent));
      check('rows: bar widths as written', rows.map((x) => [x.bars.rngd, x.bars.gpu]), rowsShown.map((x) => [x.bars.rngd, x.bars.gpu]),
        rows.length === rowsShown.length && rows.every((x, i) => near(x.bars.rngd, rowsShown[i].bars.rngd) && near(x.bars.gpu, rowsShown[i].bars.gpu)));
    } else check('no ranked bars on a per-batch metric', 0, rowsShown.length);

    // ---- worked and shown: tiles, the picked model, the per-batch chart (summary.js:106-112, common.js:336-368) ----
    let perBatch = null;
    if (M.point && list.length) {
      const items = rows.map((x) => ({ key: x.model, name: x.model, sub: x.tile }));
      const pick = items.some((x) => x.key === st.pick) ? st.pick : items[0].key;
      check('tiles (captured at pickTiles)', { items, pick }, cap.tiles);
      check('pick (captured at pickedKey)', pick, cap.pick);
      const x0 = list.find((x) => x.model === pick);
      const series = [{ name: 'RNGD ×' + x0.r.n, run: x0.r.run }, { name: x0.g.run.hw + ' ×' + x0.g.n + ' · ' + x0.g.run.ver, run: x0.g.run }];
      check('the chart\'s series (captured at batchChart)', series.map((s) => ({ name: s.name, run: s.run.id })), cap.chart && cap.chart.series);
      const concs = [...new Set(series.flatMap((s) => pointsAt(s.run, scen).map((p) => p.conc)))].sort((a, b) => a - b);
      const groups = concs.map((c) => ({ conc: c, rngd: firstPerBatch(x0.r.run, c), gpu: firstPerBatch(x0.g.run, c) })).filter((g) => g.rngd !== null || g.gpu !== null)
        .map((g) => { const k = g.rngd > 0 && g.gpu > 0 ? (M.higher ? g.rngd / g.gpu : g.gpu / g.rngd) : null; return Object.assign(g, { ratio: k, multiple: k === null ? null : multText(k, M.higher), text: [g.rngd === null ? null : fmt(g.rngd), g.gpu === null ? null : fmt(g.gpu)] }); });
      // Task 10 (Codex code review 9): `text` is each value in the old page's own fmt, so parity holds the new chart's
      // values to the old format, not to the portal's formatNumber.
      const picked = panel.querySelector('.picked');
      const tilesShown = [...panel.querySelectorAll('.tiles label.tile')].map((t) => ({ name: t.querySelector('.name').textContent, sub: t.querySelector('.sub').textContent, on: t.classList.contains('on'), checked: t.querySelector('input').checked, value: t.querySelector('input').value }));
      const svg = picked && picked.querySelector('svg.chart');
      const chartShown = svg ? {
        batches: [...svg.querySelectorAll('text')].map((t) => t.textContent).filter((t) => /^b\d+$/.test(t)),
        multiples: [...svg.querySelectorAll('text.mult-s')].map((t) => t.textContent),
        tips: [...svg.querySelectorAll('g.bgrp')].map((g) => g.dataset.tip),
        bars: [...svg.querySelectorAll('g.bgrp')].map((g) => g.querySelectorAll('rect:not(.hit)').length),
        axis: [...svg.querySelectorAll('text.axis-title')].map((t) => t.textContent),
      } : null;
      const legendShown = picked ? [...picked.querySelectorAll(':scope > .legend > span')].map((s) => s.textContent) : [];
      const h3 = picked && picked.querySelector('h3');
      shown.tiles = tilesShown;
      shown.picked = h3 ? { heading: h3.textContent, name: h3.firstChild.textContent.replace(/ $/, ''), sub: (h3.querySelector('span') || {}).textContent || null } : null;
      shown.chart = chartShown;
      shown.chartLegend = legendShown;
      shown.chartEmpty = picked ? (picked.querySelector('.empty') || {}).textContent || null : null;
      const legend = series.map((s) => s.name).concat(['× = ' + series[0].name + ' vs ' + series[1].name]).concat(M.higher ? [] : ['lower is better']);
      const tips = groups.map((g) => 'b' + g.conc + '\n' + series.map((s, j) => s.name + '  ' + ((j ? g.gpu : g.rngd) === null ? '—' : fmt(j ? g.gpu : g.rngd))).join('\n') + (g.ratio === null ? '' : '\n' + g.multiple));
      perBatch = {
        pick, heading: { name: x0.model, sub: sub(x0) }, series: series.map((s) => ({ name: s.name, run: s.run.id })), groups, legend,
        axis: [M.point.label.toUpperCase(), 'BATCH (CONCURRENCY)'], empty: groups.length ? null : 'No measured batches.',
      };
      check('tiles: names, lines and which is picked', items.map((x) => ({ name: x.name, sub: x.sub, on: x.key === pick })), tilesShown.map((t) => ({ name: t.name, sub: t.sub, on: t.on && t.checked })));
      check('picked heading', perBatch.heading, shown.picked && { name: shown.picked.name, sub: shown.picked.sub });
      if (groups.length) {
        check('chart: batches drawn', groups.map((g) => 'b' + g.conc), chartShown && chartShown.batches);
        check('chart: multiples', groups.filter((g) => g.multiple !== null).map((g) => g.multiple), chartShown && chartShown.multiples);
        check('chart: values per batch (hover text)', tips, chartShown && chartShown.tips);
        check('chart: a bar per value, none for a gap', groups.map((g) => (g.rngd === null ? 0 : 1) + (g.gpu === null ? 0 : 1)), chartShown && chartShown.bars);
        check('chart: axis titles', perBatch.axis, chartShown && chartShown.axis);
        check('chart: legend', legend, legendShown);
      } else check('chart: nothing to draw', 'No measured batches.', shown.chartEmpty);
    } else if (M.point) check('no tiles when nothing is ranked', 0, panel ? panel.querySelectorAll('.tiles label.tile').length : 0);

    const emptyLine = (M.point ? !list.length : !rows.length) ? 'No RNGD points for this task and ISL/OSL.' : null;
    check('the empty line', emptyLine ? [emptyLine] : [], panelShown && panelShown.empty);
    check('the "more" button', next, panelShown && panelShown.more);

    return {
      address: location.hash, settings, shown, checks,
      loaded: sel.map((r) => r.id),
      pools: Object.fromEntries(Object.keys(ns).map((m) => [m, { rngd: sel.filter((r) => r.model === m && sideOf(r) === 'r').map((r) => r.id), gpu: sel.filter((r) => r.model === m && sideOf(r) === 'g').map((r) => r.id) }])),
      newestVer, hwNewest, counts: pickN, bestScores, evaluated, dropped,
      ranked: ranked.map((x) => ({ model: x.model, rngd: snapSide(x.r), gpu: snapSide(x.g), perBatch: x.perBatch, single: x.single, ratio: x.ratio })),
      pairs, total, shownCount: list.length, more: next, scale: { maxRatio, gpuLen }, rows, words, perBatch, empty: emptyLine,
    };

    // The "more" button summary.js draws (common.js:413-417), as data.
    function shownMore(shownN, totalN, showV) {
      if (shownN >= totalN) return null;
      const nx = showV === 'featured' ? null : SHOW_STEPS.filter((n) => n > shownN && n < totalN)[0];
      return { text: 'Show ' + (nx ? 'top ' + nx : 'all ' + totalN) + ' · ' + (totalN - shownN) + ' more', value: String(nx || 'all') };
    }
  },
};
