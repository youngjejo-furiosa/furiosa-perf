// For tests only: the old viewer's own functions, loaded from its source in this repository, so that a case no
// reference link reaches (a pre-release version, an image shape, a text cell) is checked against what the old code
// does rather than against a hand calculation. The old scripts share one scope in the page; here common.js and
// explorer.js are run together in one function, and the few page globals they read (STATE, DATA, SCALE8) are set
// through the setters below. Nothing of this reaches the app. When the old viewer leaves the repository, these
// comparisons go with it; the expected values taken from the old page (samples/explorer-old.sample.json) stay.
import common from '../../../furiosa_perf/reporting/viewer/common.js?raw'
import explorer from '../../../furiosa_perf/reporting/viewer/explorer.js?raw'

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
  setState: (state: Record<string, unknown>) => void
  setIndex: (runs: readonly object[]) => void
  setScale8: (on: boolean) => void
}

export function oldViewer(): OldViewer {
  const names =
    'cmpVer, newestVersions, latestRuns, generationRuns, poolingRuns, shapeOptions, pickShape, serverKw, toPoint, ' +
    'tpsPerKwAtSlo, usersAtSlo, usersPerServer, usersPerRack, yAtX, fmt, compileFormula, POINT_VARS, FUNCS, paramKey, AXES, X_KEYS, Y_KEYS, HIGHER_IS_BETTER, SERVER_KW, FAMILY_NAME, RACK_KW, GEN_TASKS, ' +
    'TASK_LABELS'
  const setters =
    'setState: (s) => { STATE = s }, setIndex: (runs) => { DATA.index = runs }, setScale8: (on) => { SCALE8 = on }'
  return new Function(`${common}\n${explorer}\nreturn { ${names}, ${setters} }`)() as OldViewer
}
