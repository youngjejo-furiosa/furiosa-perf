// What `furiosa-perf report` writes into a site's data/ folder (furiosa_perf/reporting/site.py:263-276), and what
// the loader makes of it. Field names stay as the old viewer has them, so later slices port its number code as is.

// One run in data/index.json: what it measured, on what, and how many points (site.py:96-111, 272).
export interface RunSummary {
  id: string
  kind: string
  task: string
  model: string // the model ID's last part, by which runs of different organisations are compared
  model_id: string
  hw: string
  n: number
  layout: string
  backend: string
  ver: string
  date: string | null
  flags: string[]
  variant: string
  source: string
  // Runs of the results tree only (site.py:146-148); runs from before it have none of the three.
  client?: string | null
  status?: string | null
  capacity?: unknown
  num_points: number
  failed: number
  // '<isl>/<osl>', '<isl>/<osl>@<WxH>' or '<isl>/0#<request size>'; empty when the points name no ISL and OSL
  // (a real AIPerf run, which records Mean ISL and Mean OSL instead).
  shapes: string[]
}

// data/index.json. `generated` is when the site was written; the old viewer drops it, Explorer shows it (slice 2).
export interface SiteIndex {
  generated: string
  runs: RunSummary[]
}

// How a run was measured (site.py:140-145, 202-207).
export interface RunDetails {
  server_command?: string
  environment?: Record<string, unknown>
  // key "<shape>/<concurrency>"; data written before the shape was in the key: "<isl>/<osl>/<concurrency>"
  commands?: Record<string, string>
  params?: Record<string, Record<string, unknown>> // same key
}

// A value of a point as the files hold it: what the client recorded, a number read from a CSV, or text a CSV cell
// held that is not a number (site.py:70-75). A JSON null is a cell the point did not record although another point
// of the run did (site.py:227-232).
export type Value = string | number | boolean | null

// data/runs/<id>.json as written: the points as columns and rows, then the details (site.py:227-232, 273).
export interface RunFile {
  cols: string[]
  rows: Value[][]
  details?: RunDetails
}

// One recorded point, rebuilt from its row: column name to value. A column the run lacks is absent (undefined); a
// cell the point lacks is null. The old viewer tells the two apart for `ok` (common.js:37).
export type RawPoint = Record<string, Value | undefined>

// One point with the fields the pages use (common.js:23-40). Each field is the recorded value as it is, so it may be
// absent or null (a real AIPerf run has no 'Input Tokens', 'Output Tokens' or 'Concurrent').
export interface Point {
  isl: Value | undefined
  osl: Value | undefined
  conc: Value | undefined
  out: Value | undefined
  total: Value | undefined
  image: Exclude<Value, null | false> // the image sent with every request, e.g. '512x512'; '' when none
  batch: Exclude<Value, null | false> // texts per request (embedding), documents per query (rerank); else 1
  seq: Value | undefined
  tokText: number | null // tokens the server counted per text or pair
  reqps: Value | undefined
  e2el50: Value | undefined
  e2el99: Value | undefined
  duration: Value | undefined
  ttft50: Value | undefined
  ttft99: Value | undefined
  tpot50: Value | undefined
  tpot99: Value | undefined
  power: Value | undefined
  ok: boolean
  raw: RawPoint // every recorded value
}

export interface LoadedRun {
  points: Point[]
  details: RunDetails
}

// featured.json: { "default": [model, …], "<RNGD version>": [model, …] }.
export type Featured = Readonly<Record<string, readonly string[]>>

export type Loadable<T> = { state: 'loading' } | { state: 'ready'; value: T } | { state: 'failed'; message: string }
