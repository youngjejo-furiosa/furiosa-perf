// Embedding and Rerank's files (slice 8 task 6, D162): the picture's words, the CSV, their one name, and when each can be
// written, for Explorer's own Export menu (explorer/export.ts has Text's). Every word is the page's: the head and the
// caption (words.ts), the grid and its cells' sentences (grid.ts). No "·" (separator.ts). Pure: use-export.tsx draws
// the picture from these and saves the files.
import type { LoadedRun, RunSummary } from '../../data/types'
import { csvText, SHEET_CSV } from '../../export/csv'
import { exportReady, exportWhy, safeName, type PictureText, type TextPart } from '../explorer/export'
import { colourNote } from '../explorer/series'
import { taskName } from '../scenario'
import { POOL_SEPARATOR } from '../separator'
import { poolChart, poolLines, type PoolLimit } from './chart'
import { GRID_TITLE, poolGrid, sentencesOf, type PoolGrid } from './grid'
import { pointAt } from './points'
import { rateSent } from './rate'
import type { PoolingScenario } from './state'
import { LENGTH_LABEL, poolCaption, poolDates, poolHead, poolRunNames, requestOption } from './words'

type Loaded = ReadonlyMap<string, LoadedRun>

// "<model>_<task>_isl<length>_b<request>_<metric>_vs_conc" (D162), a character a file name can't hold written "-" as in
// Text's names. The old name left the length out, so two lengths' pictures had one name (embed.js:146-147).
export function poolFileName(s: PoolingScenario, kind: 'png' | 'svg' | 'csv'): string {
  return `${safeName([s.model ?? '', s.task, `isl${s.len ?? ''}`, `b${s.batch ?? ''}`, s.metric.id, 'vs_conc'].join('_'))}.${kind}`
}

// The picture's words, laid out as Text's three lines and notes: the head's title; its line; the conditions, which are the
// caption's runs and dates, with the E2EL limit where its line is drawn (the words beside the line are left out where
// they have no clear place, and a file has no field to name it). Under the chart the sentences on how the runs
// were sent (mix.ts), shared colours and overlapping lines, the colours' without the read-out, which a file does not have.
function pictureText(s: PoolingScenario, lines: ReturnType<typeof poolLines>, limit: PoolLimit | undefined, loaded: Loaded, generated: string): PictureText {
  const head = poolHead(s)
  const caption = poolCaption(s, lines, loaded, generated)
  const text = (t: string): TextPart => ({ text: t, whole: false })
  const conditions = [
    ...caption.runs.flatMap((r, i) => [...(i ? [text('; ')] : []), { text: r.text, whole: true }]),
    text(['.', caption.failed, caption.dates, limit && `${limit.name}.`].filter((x) => x).join(' ')),
  ]
  return {
    lines: [head.title, head.line, conditions.map((p) => p.text).join('')],
    parts: [[text(head.title)], [text(head.line)], conditions],
    rack: undefined,
    notes: [caption.sent, colourNote(lines, 'file', POOL_SEPARATOR), caption.overlap].filter((n) => n !== undefined),
  }
}

// The grid as shown (D159), for a spreadsheet: what it is (the model, task and request; its one run; the dates; the
// metric), then a row for each input length and a column for each concurrency, each value unrounded, "failed" for a
// failed point, empty where the run has none; then what the page says of a point beside its value, once for the
// concurrencies it holds for: the reason it failed, the load missed, the length the server cut each text to. The
// multiples are left out: they compare with a run the file does not hold.
function gridCsv(s: PoolingScenario, grid: PoolGrid, file: LoadedRun, name: string, generated: string): string {
  const { batch } = s
  const said = grid.rows.flatMap((row) => {
    const at = new Map<string, string[]>()
    row.cells.forEach((c, i) => {
      const point = c.kind === 'none' || batch === undefined ? undefined : pointAt(file.points, { len: row.len, batch, conc: c.conc })
      for (const sentence of point ? sentencesOf(s, point, rateSent(grid.run, file, point)) : []) at.set(sentence, [...(at.get(sentence) ?? []), grid.heads[i] as string])
    })
    return [...at].map(([sentence, heads]) => {
      const where = heads.length > 1 && heads.length === row.cells.length ? 'every concurrency' : [heads.slice(0, -1).join(', '), heads[heads.length - 1]].filter((x) => x).join(' and ')
      return [`ISL ${row.label} at ${where}. ${sentence}`]
    })
  })
  const rows: (string | number)[][] = [
    [[s.model, taskName(s.task), batch === undefined ? undefined : requestOption(s.task, batch)].filter((x) => x !== undefined).join(', ')],
    [name],
    [poolDates([{ date: grid.run.date, name }], generated)],
    [`${GRID_TITLE}: ${s.metric.label}`],
    [''],
    [LENGTH_LABEL, ...grid.heads],
    ...grid.rows.map((r) => [r.len, ...r.cells.map((c) => (c.kind === 'failed' ? 'failed' : c.kind === 'value' && c.v !== null ? c.v : ''))]),
    ...(said.length ? [[''], ...said] : []),
  ]
  return csvText(rows, SHEET_CSV)
}

export interface PoolFiles {
  picture: {
    text: PictureText
    // Whether a line has a point, and the limit whose line the picture must then hold (use-export.tsx).
    curveDrawn: boolean
    limit: PoolLimit | undefined
  }
  csv: { text(): string }
  // Which files can be written now, and why not (the Export menu's line), by Text's own rules.
  ready: { picture: boolean; csv: boolean }
  why: string | undefined
}

export function poolFiles(s: PoolingScenario, loaded: Loaded, generated: string, state: { files: 'loading' | 'ready' | 'failed'; refreshing: boolean }): PoolFiles {
  const lines = poolLines(s, loaded)
  const { limit } = poolChart(s, lines, loaded)
  const grid = poolGrid(s, loaded)
  const input = {
    ...state,
    waiting: false,
    series: lines.map((l) => ({ curve: l.points })),
    rackBars: 0,
    batches: grid && { columns: grid.concs, rows: grid.rows },
  }
  const ready = exportReady(input)
  const nameOf = (run: RunSummary) => poolRunNames(s)[s.drawn.findIndex((r) => r.id === run.id)] as string
  return {
    picture: { text: pictureText(s, lines, limit, loaded, generated), curveDrawn: lines.some((l) => l.points.length > 0), limit },
    csv: { text: () => (grid && !grid.unmeasured ? gridCsv(s, grid, loaded.get(grid.run.id) as LoadedRun, nameOf(grid.run), generated) : '') },
    ready,
    // Text's words but where the grid has a run and no table: they name Batches, or say that no run is drawn.
    why: grid?.unmeasured && state.files === 'ready' && !state.refreshing ? (ready.picture ? `The table's run wasn't measured at ${requestOption(s.task, s.batch as number)}.` : 'No measured point to draw.') : exportWhy(input),
  }
}
