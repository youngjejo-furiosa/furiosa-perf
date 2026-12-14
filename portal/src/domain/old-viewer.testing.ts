// For tests only: the old viewer's own functions, loaded from its source in this repository, so that a case no
// reference link reaches (a pre-release version, an image shape, a text cell) is checked against what the old code
// does rather than against a hand calculation. The old scripts share one scope in the page; here common.js and
// explorer.js are run together in one function, and the few page globals they read (STATE, DATA, SCALE8) are set
// through the setters below (slice 5: DATA.points, which batchRatio and pointsAt read, and DATA.featured; task 3: the
// router's location and history, stood in for). Nothing of this reaches the app. When the old viewer leaves the
// repository, these comparisons go with it; the expected values taken from the old page (samples/*.sample.json) stay.
// Slice 5 task 4: summary.js joins them, and `summary(st)` runs the old RNGD vs GPU page on the index and points set.
import common from '../../../furiosa_perf/reporting/viewer/common.js?raw'
import explorer from '../../../furiosa_perf/reporting/viewer/explorer.js?raw'
import summary from '../../../furiosa_perf/reporting/viewer/summary.js?raw'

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
    SUMMARY
  // The router's two globals, per viewer: location.hash as the test sets it, history keeping what was written.
  const location = { hash: '' }
  const history = {
    urls: [] as string[],
    replaceState(_state: unknown, _title: string, url: string) {
      history.urls.push(url)
    },
  }
  return new Function('location', 'history', `${common}\n${explorer}\n${summary}\nreturn { ${names}, ${setters} }`)(location, history) as OldViewer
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
