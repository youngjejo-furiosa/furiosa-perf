// @ts-nocheck -- runs inside the old viewer's page, against its own globals (STATE, DATA, filteredRuns, csvOf, modelCsv…).
// Loaded by scripts/data-old.mjs with page.addInitScript, before the viewer's scripts; nothing here runs until the
// script calls it.
//
// facts() reads what the old Data page (#data, data.js) shows for the address it is on (slice 7 plan, task 1):
//   shown    the page as drawn: the title; each select's label, value, the option it shows and its options; the search
//            field's label, value and placeholder; the button; the four totals with the colour of each value; each
//            panel's title and line with its tiles (kind, raw key, name, line) in order; the table's heads; each row's
//            run id, cells, the colour of its Failed cell and its two links; the caption.
//   worked   what data.js does, worked out again here with the page's own functions and its lines copied (cited): the
//            filtered runs in index order (filteredRuns, as the CSVs use them) and in the table's order (data.js:39-40),
//            the totals, both tile lists, every cell, the selects' values and options.
// `checks` lists every comparison of worked against shown; a false one means this reader is wrong about the old page,
// and the script fails. expected(kind, key) gives the text and name a CSV button saves, from the page's own csvOf and
// modelCsv as its click handler calls them (data.js:76-87), so the saved file can be held to it.
'use strict';

window.__dataOld = {
  // data.js:39-40, the table's order.
  order(a, b) {
    return famOrder(a.hw) - famOrder(b.hw) || a.hw.localeCompare(b.hw) || a.n - b.n
      || cmpVer(b.ver, a.ver) || a.task.localeCompare(b.task) || a.model.localeCompare(b.model);
  },

  facts() {
    const app = document.getElementById('app');
    const text = (e) => (e ? e.textContent : null);
    const status = app.querySelector(':scope > .status');
    if (status) return { address: location.hash, state: { ...STATE }, status: status.textContent, checks: [] };

    // ---- shown ------------------------------------------------------------------------------------------------
    const controls = [...app.querySelectorAll('.head .controls label.ctl')].map((l) => {
      const el = l.querySelector('select, input');
      const label = l.firstChild && l.firstChild.nodeType === 3 ? l.firstChild.textContent : '';
      if (el.tagName === 'SELECT') {
        return {
          kind: 'select', label, key: el.dataset.k, value: el.value,
          shown: el.selectedOptions[0] ? el.selectedOptions[0].textContent : null,
          options: [...el.options].map((o) => ({ value: o.value, label: o.textContent })),
        };
      }
      return { kind: 'search', label, key: el.dataset.k, type: el.type, value: el.value, placeholder: el.placeholder };
    });
    const totals = [...app.querySelectorAll('.kpis .kpi')].map((k) => {
      const v = k.querySelector('.value');
      return { label: text(k.querySelector('.label')), labelCase: getComputedStyle(k.querySelector('.label')).textTransform, value: text(v), color: v.style.color || null, computed: getComputedStyle(v).color };
    });
    const panels = [...app.querySelectorAll(':scope > section.panel')].filter((s) => s.querySelector('.tiles')).map((s) => ({
      title: text(s.querySelector('.panel-head h2')),
      line: text(s.querySelector('.panel-head .muted')),
      tiles: [...s.querySelectorAll('.tiles button.tile')].map((b) => ({
        kind: b.hasAttribute('data-platform-csv') ? 'platform' : b.hasAttribute('data-model-csv') ? 'model' : null,
        key: b.getAttribute('data-platform-csv') ?? b.getAttribute('data-model-csv'),
        name: text(b.querySelector('.name')),
        line: text(b.querySelector('.sub')),
      })),
    }));
    const table = app.querySelector('table.list');
    const rows = table ? [...table.querySelectorAll('tbody tr')].map((tr) => {
      const links = [...tr.cells[10].querySelectorAll('a')];
      const details = links.find((a) => a.textContent === 'Details');
      const id = details ? decodeURIComponent(details.getAttribute('href').replace(/^#run\?id=/, '')) : null;
      return {
        id,
        cells: [...tr.cells].slice(0, 10).map((td) => td.textContent),
        failedColor: tr.cells[7].style.color || null,
        links: links.map((a) => ({ text: a.textContent, href: a.getAttribute('href'), download: a.hasAttribute('download') ? a.getAttribute('download') : null })),
        lastCell: tr.cells[10].textContent,
      };
    }) : null;
    const shown = {
      title: text(app.querySelector('.head h1')),
      controls,
      button: text(app.querySelector('#csv')),
      totals,
      panels,
      heads: table ? [...table.querySelectorAll('thead th')].map((th) => th.textContent) : null,
      headCase: table ? [...table.querySelectorAll('thead th')].map((th) => getComputedStyle(th).textTransform) : null,
      rows,
      caption: text(app.querySelector('p.caption')),
    };

    // ---- worked, from the page's own functions ----------------------------------------------------------------
    const runs = DATA.index;
    const st = STATE;
    const filtered = filteredRuns(runs, st);           // data.js:78, the CSVs' order
    const sorted = filtered.slice().sort(this.order);  // data.js:38-40, the table's order
    const sum = (rs, k) => rs.reduce((s, r) => s + r[k], 0);
    const uniq = (key) => [...new Set(runs.map((r) => r[key]))].sort();  // data.js:38
    const platKeys = [...new Set(sorted.map(platformKey))].map((k) => sorted.filter((r) => platformKey(r) === k)[0])
      .sort((a, b) => famOrder(a.hw) - famOrder(b.hw) || a.hw.localeCompare(b.hw) || cmpVer(b.ver, a.ver)).map(platformKey);  // data.js:44-45
    const modelKeys = [...new Set(sorted.map((r) => r.model))].sort((a, b) => a.localeCompare(b));  // data.js:46
    const tileLine = (rs) => rs.length + ' runs · ' + sum(rs, 'num_points').toLocaleString('en-US') + ' points · CSV';  // data.js:42-43
    const worked = {
      filtered: filtered.map((r) => r.id),
      sorted: sorted.map((r) => r.id),
      totals: [
        { label: 'Runs', value: sorted.length.toLocaleString('en-US') },
        { label: 'Points', value: sum(sorted, 'num_points').toLocaleString('en-US') },
        { label: 'Models', value: String(new Set(sorted.map((r) => r.model)).size) },
        { label: 'Failed points', value: sum(sorted, 'failed').toLocaleString('en-US') },
      ],
      panels: [
        ...(platKeys.length ? [{ title: 'Download by platform', tiles: platKeys.map((k) => ({ kind: 'platform', key: k, name: platformLabel(k), line: tileLine(sorted.filter((r) => platformKey(r) === k)) })) }] : []),
        ...(modelKeys.length ? [{ title: 'Download by model', tiles: modelKeys.map((m) => ({ kind: 'model', key: m, name: m, line: tileLine(sorted.filter((r) => r.model === m)) })) }] : []),
      ],
      cells: sorted.map((r) => [r.kind, r.task, r.model_id, r.hw + ' ×' + r.n + (r.layout ? ' ' + r.layout : ''), backendLabel(r.backend) + ' ' + r.ver,
        day(r.date), String(r.num_points), String(r.failed), (r.flags || []).join(' '), r.variant || '']),  // data.js:51-55
      failedColors: sorted.map((r) => (r.failed ? 'var(--fail)' : 'var(--faint)')),
      links: sorted.map((r) => [
        { text: 'Details', href: '#run?id=' + encodeURIComponent(r.id), download: null },
        { text: 'JSON', href: 'data/runs/' + encodeURIComponent(r.id) + '.json', download: '' },
      ]),
      // An asked value no option has leaves the select on its first option, "All", whose value is '' (D110).
      controls: [['Kind', 'kind', 'kind'], ['Task', 'dtask', 'task'], ['Hardware', 'hw', 'hw']].map(([label, key, field]) => {
        const options = [{ value: '', label: 'All' }].concat(uniq(field).map((v) => ({ value: v, label: v })));
        return { label, key, value: options.some((o) => o.value === (st[key] || '')) ? st[key] || '' : '', options };
      }),
      search: st.q || '',
    };

    // ---- checks -----------------------------------------------------------------------------------------------
    const checks = [];
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const check = (fact, w, s) => checks.push({ fact, worked: w, other: s, ok: same(w, s) });
    check('row ids in the table order', worked.sorted, rows && rows.map((r) => r.id));
    check('totals', worked.totals, totals.map((t) => ({ label: t.label, value: t.value })));
    check('panels: titles and tiles', worked.panels, panels.map((p) => ({ title: p.title, tiles: p.tiles })));
    check('cells', worked.cells, rows && rows.map((r) => r.cells));
    check('Failed cell colours', worked.failedColors, rows && rows.map((r) => r.failedColor));
    check('row links', worked.links, rows && rows.map((r) => r.links));
    check('selects: label, key, value, options', worked.controls, controls.filter((c) => c.kind === 'select').map((c) => ({ label: c.label, key: c.key, value: c.value, options: c.options })));
    check('selects: the option shown', worked.controls.map((c) => c.options.find((o) => o.value === c.value).label), controls.filter((c) => c.kind === 'select').map((c) => c.shown));
    check('search value', worked.search, (controls.find((c) => c.kind === 'search') || {}).value);
    check('every row has its two links, "Details · JSON"', sorted.map(() => 'Details · JSON'), rows && rows.map((r) => r.lastCell));

    return { address: location.hash, state: { ...st }, shown, worked, checks };
  },

  // The file a CSV button saves, as data.js's click handler builds it (data.js:76-87): its text and its name.
  async expected(kind, key) {
    const runs = filteredRuns(await loadIndex(), STATE);
    if (kind === 'runs') return { name: 'furiosa-perf-runs.csv', text: csvOf(runs) };
    if (kind === 'model') return { name: 'furiosa-perf_' + key.replace(/[^\w.-]+/g, '-') + '.csv', text: await modelCsv(runs.filter((r) => r.model === key)) };
    if (kind === 'platform') return { name: 'furiosa-perf_' + key.replace(/[^\w.-]+/g, '_') + '.csv', text: await modelCsv(runs.filter((r) => platformKey(r) === key)) };
    throw new Error('no such kind: ' + kind);
  },
};
