// For tests only: the old viewer's own functions, loaded from its source in this repository, so that a case no
// reference link reaches (a pre-release version, an image shape, a text cell) is checked against what the old code
// does rather than against a hand calculation. The old scripts share one scope in the page; here common.js and
// explorer.js are run together in one function, and the few page globals they read (STATE, DATA, SCALE8) are set
// through the setters below (slice 5: DATA.points, which batchRatio and pointsAt read, and DATA.featured; task 3: the
// router's location and history, stood in for). Nothing of this reaches the app. When the old viewer leaves the
// repository, these comparisons go with it; the expected values taken from the old page (samples/*.sample.json) stay.
// Slice 5 task 4: summary.js joins them, and `summary(st)` runs the old RNGD vs GPU page on the index and points set.
// Slice 6 task 4: releases.js joins them too, and `releases(st)` runs the old Releases page likewise (builder question
// 4: it runs in Node beside common.js, and its markup is read here); `setMetrics` adds a made-up metric to its list.
import common from '../../../furiosa_perf/reporting/viewer/common.js?raw'
import explorer from '../../../furiosa_perf/reporting/viewer/explorer.js?raw'
import summary from '../../../furiosa_perf/reporting/viewer/summary.js?raw'
import releases from '../../../furiosa_perf/reporting/viewer/releases.js?raw'
import data from '../../../furiosa_perf/reporting/viewer/data.js?raw'
// Feedback round 1 task 6: embed.js only for embedRuns, which PAGES.explorer awaits first (explorer.js:239).
import embed from '../../../furiosa_perf/reporting/viewer/embed.js?raw'

type Fn = (...args: any[]) => any

export interface OldViewer {
  cmpVer: (a: string, b: string) => number
  newestVersions: (runs: readonly object[]) => Record<string, string>
  latestRuns: (runs: readonly object[]) => any[]
  generationRuns: () => Promise<any[]>
  poolingRuns: () => Promise<any[]>
  shapeOptions: (runs: readonly object[]) => string[]
  pickShape: (want: string | undefined, options: readonly string[]) => string | undefined
  serverKw: (hw: string) => number | undefined
  toPoint: Fn
  tpsPerKwAtSlo: (pts: readonly object[], run: object, slo: number) => { v: number; ge?: boolean } | null
  // The rack chart's readers (common.js:171-185, :203-210).
  usersAtSlo: (pts: readonly object[], slo: number) => { v: number; ge: boolean } | null
  usersPerServer: (pts: readonly object[], run: object, slo: number) => { v: number; ge: boolean } | null
  usersPerRack: (
    pts: readonly object[],
    run: object,
    slo: number,
    rackKw: number,
  ) => { v: number; ge: boolean; servers: number; perServer: number; kw: number } | null
  yAtX: (vals: readonly { x: number; y: number }[], x: number) => number | null
  fmt: (v: unknown) => string
  // The custom Y formula's parser and names (explorer.js:37-84).
  compileFormula: (src: string) => { f: (vars: Record<string, unknown>) => unknown; params: string[] }
  POINT_VARS: Record<string, Fn>
  FUNCS: Record<string, Fn>
  paramKey: (name: string, run: object) => string
  AXES: Record<string, { f: Fn; label: () => string }>
  X_KEYS: string[]
  Y_KEYS: string[]
  HIGHER_IS_BETTER: Record<string, number>
  SERVER_KW: Record<string, number>
  FAMILY_NAME: Record<string, string>
  RACK_KW: number
  GEN_TASKS: Record<string, string>
  TASK_LABELS: Record<string, string>
  // Slice 5 (task 1; Codex #3): the per-batch ratio and what it reads, and the featured lists.
  pointsAt: (run: object, isl: string | number, osl?: number, img?: string) => any[]
  batchRatio: (M: object, scen: string, a: object, b: object) => number | null
  METRICS: Record<string, any>
  featuredFor: (ver: string | undefined) => string[]
  // Slice 5 (task 3): the run-level metric list, the multiple's text, the words, Show and "more" (common.js:215-247,
  // 332-335, 400-449).
  metricsFor: (task: string) => Record<string, any>
  isPooling: (task: string) => boolean
  multText: (k: number, higher: boolean) => string
  metricText: (metric: string, M: object, slo: number, rackKw: number) => [string, string]
  pointRead: (metric: string) => string
  showOf: (st: Record<string, unknown>, featured: readonly string[]) => 'featured' | 'all' | number
  showSelect: (show: unknown, featured: readonly string[]) => string
  applyShow: (list: { model: string }[], show: unknown, featured: readonly string[]) => void
  moreButton: (shown: number, total: number, show: unknown) => string
  // The old router (common.js:297-316), on a stand-in location and history: setHash sets what location.hash gives,
  // readHash reads it into STATE as the page does on arrival, writeState is the page's setState (a control's change)
  // without its render, and written() gives the addresses it passed to history.replaceState, oldest first.
  readHash: () => void
  getState: () => Record<string, unknown>
  setHash: (hash: string) => void
  writeState: (patch: Record<string, unknown>) => void
  written: () => string[]
  setState: (state: Record<string, unknown>) => void
  setIndex: (runs: readonly object[]) => void
  setScale8: (on: boolean) => void
  setPoints: (byRun: Record<string, readonly object[]>) => void
  setFeatured: (featured: Record<string, readonly string[]>) => void
  // Slice 5 task 4: the old RNGD vs GPU page (summary.js) run for a state, on the index, points and featured lists set
  // (every run's points must be set: nothing is fetched). What it worked out, captured as the page reader does
  // (scripts/summary-old.page.js): the runs it loaded (loadPoints), the ranked list before Show with each side's run,
  // count, value and bound (applyShow), and each select of its column as drawn (value and option values; a value with
  // no option leaves the first, as the browser shows it).
  summary: (st: Record<string, unknown>) => Promise<OldSummary>
  // Slice 6 task 4: the old Releases page (releases.js) run for a state, as summary above: the runs it loaded
  // (loadPoints), the ranked rows before Show and those Show kept (applyShow), each with its key, model and count as
  // the old page split them, each release's value and bound, each step and Total with its first and last; and what it
  // drew, read from its markup: the heads, the shown rows' cells, "more", the empty or status line and the selects.
  releases: (st: Record<string, unknown>) => Promise<OldReleases>
  // Made-up metrics added to the old list (METRICS), for cases no metric of the list reaches (a lower-is-better grid).
  setMetrics: (extra: Record<string, { label: string; higher: boolean; f: Fn; point?: unknown; slo?: boolean; rack?: boolean; kw?: boolean }>) => void
  // Feedback round 1 task 6 (F14): the run files as the reference site writes them ({ cols, rows }), read into
  // DATA.points by the old loader's own lines (common.js:46-48), so nothing is fetched.
  setFiles: (files: Readonly<Record<string, { cols: readonly string[]; rows: readonly unknown[][] }>>) => void
  // The old Explorer (explorer.js PAGES.explorer) run for a state, on the index and the files set: its folded
  // description, "How this is calculated" (explorer.js:444-446, :483-484, :519), as its text reads (null where it drew
  // none), and the runs it drew (SHOWN), in its order.
  explorer: (st: Record<string, unknown>) => Promise<OldExplorer>
}

export interface OldExplorer {
  folded: string | null
  shown: string[]
  // Each select of its column as drawn (model, scen, y, …): the value chosen, the first where none is.
  selects: Record<string, string>
  html: string
}

export interface OldReleasesRow {
  key: string
  model: string
  n: number
  vals: Record<string, { v: number; ge: boolean }>
  steps: Record<string, number>
  total: number
  first: string
  last: string
}
export interface OldReleasesHead {
  text: string
  sub: string
}
export interface OldReleases {
  loaded: string[] | null
  ranked: OldReleasesRow[] | null
  shown: OldReleasesRow[] | null
  /** The release heads as drawn: the name (with " ▼" on the sorted one) and the line under it. */
  heads: OldReleasesHead[]
  /** Each shown row's cells as drawn: the model, "×n", each release's value and step texts, Total and its span. */
  cells: { main: string; sub: string }[][]
  more: string | null
  empty: string | null
  status: string | null
  selects: Record<string, { value: string; options: string[] }>
  html: string
}

export interface OldSummarySide {
  run: string
  n: number
  v: number | null
  ge: boolean
}
export interface OldSummary {
  loaded: string[] | null
  ranked: { model: string; ratio: number | null; rngd: OldSummarySide; gpu: OldSummarySide }[] | null
  selects: Record<string, { value: string; options: string[] }>
  html: string
}

export function oldViewer(): OldViewer {
  const names =
    'cmpVer, newestVersions, latestRuns, generationRuns, poolingRuns, shapeOptions, pickShape, serverKw, toPoint, ' +
    'tpsPerKwAtSlo, usersAtSlo, usersPerServer, usersPerRack, yAtX, fmt, compileFormula, POINT_VARS, FUNCS, paramKey, AXES, X_KEYS, Y_KEYS, HIGHER_IS_BETTER, SERVER_KW, FAMILY_NAME, RACK_KW, GEN_TASKS, ' +
    'TASK_LABELS, pointsAt, batchRatio, METRICS, featuredFor, metricsFor, isPooling, multText, metricText, pointRead, showOf, ' +
    'showSelect, applyShow, moreButton, readHash'
  const setters =
    'setState: (s) => { STATE = s }, setIndex: (runs) => { DATA.index = runs }, setScale8: (on) => { SCALE8 = on }, ' +
    'setPoints: (byRun) => { DATA.points = byRun }, setFeatured: (f) => { DATA.featured = f }, ' +
    'getState: () => STATE, setHash: (h) => { location.hash = h }, written: () => history.urls.slice(), ' +
    'writeState: (patch) => { const keep = render; render = () => {}; try { setState(patch) } finally { render = keep } }, ' +
    SUMMARY + ', ' + RELEASES + ', ' + EXPLORER + ', setMetrics: (extra) => { Object.assign(METRICS, extra) }'
  // The router's two globals, per viewer: location.hash as the test sets it, history keeping what was written.
  const location = { hash: '' }
  const history = {
    urls: [] as string[],
    replaceState(_state: unknown, _title: string, url: string) {
      history.urls.push(url)
    },
  }
  return new Function('location', 'history', `${common}\n${explorer}\n${embed}\n${summary}\n${releases}\nreturn { ${names}, ${setters} }`)(location, history) as OldViewer
}

// The old RNGD vs GPU page for a state, its helpers wrapped for one render and restored after (summary-old.page.js).
const SUMMARY = `summary: async (st) => {
  const cap = { loaded: null, ranked: null }
  const side = (x) => ({ run: x.run.id, n: x.n, v: x.v, ge: x.ge })
  const keep = { loadPoints, applyShow }
  loadPoints = (runs) => { cap.loaded = runs.map((r) => r.id); return keep.loadPoints(runs) }
  applyShow = (list, show, featured) => {
    cap.ranked = list.map((x) => ({ model: x.model, ratio: x.ratio, rngd: side(x.r), gpu: side(x.g) }))
    return keep.applyShow(list, show, featured)
  }
  STATE = st
  let html
  try { html = await PAGES.summary(st) } finally { loadPoints = keep.loadPoints; applyShow = keep.applyShow }
  const unesc = (t) => t.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  const selects = {}
  for (const m of html.matchAll(/<select data-k="([^"]+)"[^>]*>(.*?)<\\/select>/g)) {
    const opts = [...m[2].matchAll(/<option value="([^"]*)"( selected)?>/g)]
    const on = opts.find((o) => o[2]) || opts[0]
    selects[m[1]] = { value: on ? unesc(on[1]) : '', options: opts.map((o) => unesc(o[1])) }
  }
  return { loaded: cap.loaded, ranked: cap.ranked, selects, html }
}`

// The old Explorer for a state (feedback round 1 task 6): its folded note (common.js note(), :386-389: the <details>
// after the short caption) read back from its markup, and SHOWN.
const EXPLORER = `setFiles: (files) => {
  DATA.points = {}
  DATA.details = {}
  for (const [id, d] of Object.entries(files)) {
    DATA.points[id] = d.rows.map((row) => toPoint(Object.fromEntries(d.cols.map((c, i) => [c, row[i]]))))
    DATA.details[id] = d.details || {}
  }
}, explorer: async (st) => {
  STATE = st
  const html = await PAGES.explorer(st)
  const unesc = (t) => t.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  const fold = /<details class="more-note" data-note="explorer"[^>]*><summary>[^<]*<\\/summary><p class="caption">(.*?)<\\/p><\\/details>/.exec(html)
  const selects = {}
  for (const m of html.matchAll(/<select data-k="([^"]+)"[^>]*>(.*?)<\\/select>/g)) {
    const opts = [...m[2].matchAll(/<option value="([^"]*)"( selected)?>/g)]
    const on = opts.find((o) => o[2]) || opts[0]
    selects[m[1]] = on ? unesc(on[1]) : ''
  }
  return { folded: fold ? unesc(fold[1]) : null, shown: SHOWN.slice(), selects, html }
}`

// The old Releases page for a state, its helpers wrapped for one render and restored after (releases-old.page.js).
const RELEASES = `releases: async (st) => {
  const cap = { loaded: null, ranked: null, shown: null }
  const row = (r) => ({ key: r.key, model: r.model, n: r.n, vals: Object.fromEntries(Object.entries(r.vals).map(([v, m]) => [v, { v: m.v, ge: !!m.ge }])), steps: { ...r.steps }, total: r.total, first: r.first, last: r.last })
  const keep = { loadPoints, applyShow }
  loadPoints = (runs) => { cap.loaded = runs.map((r) => r.id); return keep.loadPoints(runs) }
  applyShow = (list, show, featured) => {
    cap.ranked = list.map(row)
    const out = keep.applyShow(list, show, featured)
    cap.shown = list.map(row)
    return out
  }
  STATE = st
  let html
  try { html = await PAGES.releases(st) } finally { loadPoints = keep.loadPoints; applyShow = keep.applyShow }
  const unesc = (t) => t.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  const selects = {}
  for (const m of html.matchAll(/<select data-k="([^"]+)"[^>]*>(.*?)<\\/select>/g)) {
    const opts = [...m[2].matchAll(/<option value="([^"]*)"( selected)?>/g)]
    const on = opts.find((o) => o[2]) || opts[0]
    selects[m[1]] = { value: on ? unesc(on[1]) : '', options: opts.map((o) => unesc(o[1])) }
  }
  const cell = /<div class="([^"]*)" style="[^"]*"><span>(.*?)<\\/span>(?:<span class="sub" style="[^"]*">(.*?)<\\/span>)?<\\/div>/g
  const all = [...(/<div class="heat"[^>]*>(.*?)<\\/div><\\/div>/.exec(html) || [, ''])[1].matchAll(cell)].map((m) => ({ cls: m[1], main: unesc(m[2]), sub: unesc(m[3] || '') }))
  const hdr = all.filter((c) => c.cls.startsWith('hdr'))
  const heads = hdr.slice(2, -1).map((c) => ({ text: c.main, sub: c.sub }))
  const body = all.filter((c) => !c.cls.startsWith('hdr')).map(({ main, sub }) => ({ main, sub }))
  const width = hdr.length
  const cells = []
  for (let i = 0; width && i < body.length; i += width) cells.push(body.slice(i, i + width))
  const more = (/<button class="button show-more"[^>]*>(.*?)<\\/button>/.exec(html) || [])[1]
  const empty = (/<div class="empty">(.*?)<\\/div>/.exec(html) || [])[1]
  const status = (/<div class="status">(.*?)<\\/div>/.exec(html) || [])[1]
  return { loaded: cap.loaded, ranked: cap.ranked, shown: cap.shown, heads, cells, more: more ? unesc(more) : null, empty: empty ? unesc(empty) : null, status: status ? unesc(status) : null, selects, html }
}`

// Slice 7 tasks 3 and 4: the old Data page (data.js) beside common.js, in a scope of its own (the slice 7 plan's Codex
// review, #12). data.js adds a click listener to `document` when it is loaded (data.js:76), which the shared scope above
// has no document for, so it is kept apart, with a stand-in document that keeps the listener, a stand-in fetch that
// serves the index and run files the test sets (so the old loadIndex and loadPoints run as they are, and record what
// they asked for), and its `save` replaced to keep each file it would save. Nothing of the page is drawn: `page(st)`
// is PAGES.data's HTML for a state, read back into what it shows, and `click(st, target)` runs the old click handler
// itself on STATE = st, as a click on "Download CSV" or on a tile does.
export type OldDataTarget = { csv: true } | { model: string } | { platform: string }
export interface OldDataTile {
  kind: 'platform' | 'model'
  key: string
  name: string
  line: string
}
export interface OldDataRow {
  id: string
  cells: string[]
  failedColor: string
  details: string
  json: string
}
export interface OldDataPage {
  selects: { key: string; label: string; value: string; options: { value: string; label: string }[] }[]
  search: string
  totals: { label: string; value: string; color: string | null }[]
  panels: { title: string; line: string; tiles: OldDataTile[] }[]
  heads: string[]
  rows: OldDataRow[]
  caption: string
}
export interface OldData {
  RUN_COLUMNS: string[]
  POINT_RUN_COLUMNS: string[]
  csvCell: (v: unknown) => string
  filteredRuns: (runs: readonly object[], st: Record<string, unknown>) => any[]
  csvOf: (runs: readonly object[]) => string
  modelCsv: (runs: readonly object[]) => Promise<string>
  setIndex: (runs: readonly object[]) => void
  /** The run files fetch serves, as written: { cols, rows }. A run not set answers HTTP 404. */
  setFiles: (files: Readonly<Record<string, { cols: readonly string[]; rows: readonly unknown[][] }>>) => void
  /** The run files asked for, in order. */
  fetched: () => string[]
  page: (st: Record<string, unknown>) => Promise<OldDataPage>
  /** The files the old click handler saves for a click on the target at STATE = st: name and text. */
  click: (st: Record<string, unknown>, target: OldDataTarget) => Promise<{ name: string; text: string }[]>
}

const unescHtml = (t: string) =>
  t.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

function readDataHtml(html: string): OldDataPage {
  const selects = [...html.matchAll(/<label class="ctl">([^<]*)<select data-k="([^"]+)"[^>]*>(.*?)<\/select><\/label>/g)].map((m) => {
    const opts = [...(m[3] as string).matchAll(/<option value="([^"]*)"( selected)?>([^<]*)<\/option>/g)]
    const on = opts.find((o) => o[2]) ?? opts[0]
    return {
      key: m[2] as string,
      label: unescHtml(m[1] as string),
      value: on ? unescHtml(on[1] as string) : '',
      options: opts.map((o) => ({ value: unescHtml(o[1] as string), label: unescHtml(o[3] as string) })),
    }
  })
  const search = unescHtml(/<input type="search" data-k="q" value="([^"]*)"/.exec(html)?.[1] ?? '')
  const totals = [...html.matchAll(/<div class="kpi"><div class="label">([^<]*)<\/div><div class="value"(?: style="color:([^"]*)")?>([^<]*)<\/div><\/div>/g)].map(
    (m) => ({ label: unescHtml(m[1] as string), value: m[3] as string, color: m[2] ?? null }),
  )
  const panels = [...html.matchAll(/<section class="panel"><div class="panel-head"><h2>([^<]*)<\/h2><span class="muted">([^<]*)<\/span><\/div><div class="tiles">(.*?)<\/div><\/section>/g)].map((m) => ({
    title: unescHtml(m[1] as string),
    line: unescHtml(m[2] as string),
    tiles: [...(m[3] as string).matchAll(/<button class="tile" data-(platform|model)-csv="([^"]*)"><span class="name">([^<]*)<\/span><span class="sub">([^<]*)<\/span><\/button>/g)].map((t) => ({
      kind: t[1] as 'platform' | 'model',
      key: unescHtml(t[2] as string),
      name: unescHtml(t[3] as string),
      line: unescHtml(t[4] as string),
    })),
  }))
  const heads = [...(/<thead><tr>(.*?)<\/tr><\/thead>/.exec(html)?.[1] ?? '').matchAll(/<th[^>]*>([^<]*)<\/th>/g)].map((m) => unescHtml(m[1] as string))
  const body = /<tbody>(.*?)<\/tbody>/.exec(html)?.[1] ?? ''
  const rows = [...body.matchAll(/<tr>(.*?)<\/tr>/g)].map((m) => {
    const tds = [...(m[1] as string).matchAll(/<td([^>]*)>(.*?)<\/td>/g)]
    const last = tds[tds.length - 1]?.[2] ?? ''
    const [details = '', json = ''] = [...last.matchAll(/href="([^"]*)"/g)].map((h) => unescHtml(h[1] as string))
    return {
      id: decodeURIComponent(details.replace(/^#run\?id=/, '')),
      cells: tds.slice(0, 10).map((t) => unescHtml(t[2] as string)),
      failedColor: /color:([^"]*)/.exec(tds[7]?.[1] ?? '')?.[1] ?? '',
      details,
      json,
    }
  })
  const caption = unescHtml(/<p class="caption">(.*?)<\/p>/.exec(html)?.[1] ?? '')
  return { selects, search, totals, panels, heads, rows, caption }
}

export function oldData(): OldData {
  const listeners: ((e: unknown) => unknown)[] = []
  const document = { addEventListener: (_type: string, fn: (e: unknown) => unknown) => void listeners.push(fn) }
  const served: { index: readonly object[] | null; files: Record<string, { cols: readonly string[]; rows: readonly unknown[][] }>; fetched: string[] } = {
    index: null,
    files: {},
    fetched: [],
  }
  const reply = (status: number, body?: unknown) => Promise.resolve({ ok: status === 200, status, json: () => Promise.resolve(body) })
  const fetch = (url: string) => {
    if (url === 'data/index.json') return served.index ? reply(200, { runs: served.index }) : reply(404)
    if (url === 'featured.json') return reply(404)
    const id = decodeURIComponent(/^data\/runs\/(.*)\.json$/.exec(url)?.[1] ?? '')
    served.fetched.push(id)
    const file = served.files[id]
    return file ? reply(200, JSON.parse(JSON.stringify(file))) : reply(404)
  }
  const saved: { name: string; text: string }[] = []
  const scope = new Function(
    'document',
    'fetch',
    'saved',
    `${common}\n${data}\n
    save = (text, name) => { saved.push({ name, text }) }
    return {
      RUN_COLUMNS, POINT_RUN_COLUMNS, csvCell, filteredRuns, csvOf, modelCsv,
      reset: (runs) => { DATA.index = runs; DATA.points = {}; DATA.details = {} },
      setState: (st) => { STATE = st },
      render: (st) => PAGES.data(st),
    }`,
  )(document, fetch, saved) as Omit<OldData, 'setIndex' | 'setFiles' | 'fetched' | 'page' | 'click'> & {
    reset: (runs: readonly object[] | null) => void
    setState: (st: Record<string, unknown>) => void
    render: (st: Record<string, unknown>) => Promise<string>
  }
  return {
    RUN_COLUMNS: scope.RUN_COLUMNS,
    POINT_RUN_COLUMNS: scope.POINT_RUN_COLUMNS,
    csvCell: scope.csvCell,
    filteredRuns: scope.filteredRuns,
    csvOf: scope.csvOf,
    modelCsv: scope.modelCsv,
    setIndex(runs) {
      served.index = runs
      scope.reset(null)
    },
    setFiles(files) {
      served.files = { ...files }
      scope.reset(null)
    },
    fetched: () => served.fetched.slice(),
    page: async (st) => readDataHtml(await scope.render(st)),
    async click(st, target) {
      scope.setState(st)
      saved.length = 0
      const el = 'csv' in target ? { id: 'csv' } : { id: '', dataset: 'model' in target ? { modelCsv: target.model } : { platformCsv: target.platform } }
      const node = {
        id: el.id,
        closest: (sel: string) =>
          sel === '[data-model-csv]' && 'model' in target ? el : sel === '[data-platform-csv]' && 'platform' in target ? el : null,
      }
      for (const fn of listeners) await fn({ target: node })
      return saved.slice()
    },
  }
}
