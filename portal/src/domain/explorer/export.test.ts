import { describe, expect, it } from 'vitest'
import type { Point, RunSummary } from '../../data/types'
import formulaSample from '../../data/samples/explorer-formula.sample.json'
import { composePicture, PICTURE, type FontMeasure, type PictureStyle, type Placed } from '../../export/compose'
import { allElements, parseXml, textOf } from '../../export/xml.testing'
import { customMetric, parameterRows, readCustomY } from '../custom-y'
import { EXPORT_LINKS, exportLink, exportScenario, settingsOf } from '../explorer-export.testing'
import { formulaDrawn, formulaLink } from '../explorer-formula.testing'
import { I_INDEX, imageCtx, imageDrawn, imageLink, imageLoaded, imageScenario } from '../explorer-image.testing'
import { P_LOADED, picksLink } from '../explorer-picks.testing'
import { rackDrawn, rackLink, rackRun } from '../explorer-rack.testing'
import { R_INDEX, R_LOADED, releasesLink, resolveReleases } from '../explorer-releases.testing'
import { INDEX, link, points, run } from '../explorer-samples.testing'
import { findMetric, scaleOf, type MetricContext, type MetricDef } from '../metrics'
import { backendLabel } from '../platforms'
import { rackPower, serverPower } from '../server-power'
import { multipleAtSlo, multipleText } from '../slo'
import { TASKS } from '../scenario'
import { shapeLabel } from '../../data/shapes'
import { basisText, buildBasis, measuredDay, type Basis, type BasisCompare, type BasisInput } from './basis'
import { batchesFailureText, batchesSloText, buildBatches, copyName, type BatchesModel } from './batches'
import { batchesCsv, csvName, curveDrawn, exportReady, exportWhy, fileBase, pictureName, pictureText, type PictureText } from './export'
import { imageTokenMap, textOnlyNote, textOnlyRuns } from './image-text'
import { buildRack, type RackModel } from './rack'
import { buildSeries, colourNote, hardwareLabel } from './series'
import { shownChanges, shownMultiple, shownPoints, type ShownRuns } from './shown'
import type { ExplorerScenario } from './state'

// Export: what the files say (D72, D74, D76; plan task 10). File names against the old page's for every slice 4 link
// (task 1's EXPORTS); the CSV against the Batches table and, for its numbers, against the run files' own rows; the
// picture's words for each view and option; and the slice's own gate read off the composed file.

const metric = (id: string) => findMetric(id) as MetricDef
const ctxOf = (settings: Record<string, string> = {}, y = settings.y ?? 'tps_kw'): MetricContext => ({ serverPower: serverPower(settings), scale: scaleOf(y, settings.scale) })

describe('file names (D76; Codex 15): the old page’s, for every slice 4 link', () => {
  it('there are links, some with the rack chart drawn by the old page', () => {
    expect(EXPORT_LINKS.length).toBe(57)
    expect(EXPORT_LINKS.filter((l) => l.bothDrawn).length).toBeGreaterThanOrEqual(18)
  })

  it('the curve’s file: <model>_<ISL>-<OSL>[-<image>]_<Y key>_vs_<X key>, PNG and SVG', () => {
    for (const l of EXPORT_LINKS) {
      const s = exportScenario(l)
      expect(pictureName(s, undefined, 'png'), l.name).toBe(`${l.main}.png`)
      expect(pictureName(s, undefined, 'svg'), l.name).toBe(`${l.main}.svg`)
    }
  })

  it('with the rack chart, one file of both: <base>_<Y key>_and_rack_slo<SLO>_<rack kW>kW, the image kept in the base', () => {
    for (const l of EXPORT_LINKS) {
      const s = exportScenario(l)
      expect(pictureName(s, { rackKw: rackPower(settingsOf(l.new)) }, 'png'), l.name).toBe(`${l.both}.png`)
    }
    // Codex 15: two images of one model, shape, metric, SLO and rack power get two names.
    const small = exportLink('with the rack chart')
    const large = exportLink('with the rack chart at the larger image')
    const at = (l: typeof small) => pictureName(exportScenario(l), { rackKw: 15 }, 'png')
    expect(at(small)).toBe('s4-image_768-1024-512x512_tps_kw_and_rack_slo20_15kW.png')
    expect(at(large)).toBe('s4-image_768-1024-1024x1024_tps_kw_and_rack_slo20_15kW.png')
  })

  it('the CSV: <base>_<Batches metric key>_batches.csv, the base the curve’s', () => {
    for (const l of EXPORT_LINKS) {
      const s = exportScenario(l)
      const base = l.main.replace(/_(tps_kw|tpw|out|total|ttft50|ttft99|tpot50|tpot99|power|custom)_vs_(tps_user|conc)$/, '')
      expect(base, l.name).not.toBe(l.main)
      expect(fileBase(s), l.name).toBe(base)
      expect(csvName(s), l.name).toBe(`${base}_${l.batchesKey}_batches.csv`)
    }
  })

  it('every run of characters other than letters, digits, ".", "_" and "-" becomes one "-"', () => {
    const s = { ...exportScenario(exportLink('yscale=log on TPS per kW')), model: 'a b/c&&d·é' } as ExplorerScenario
    expect(pictureName(s, undefined, 'svg')).toBe('a-b-c-d-_1024-1024_tps_kw_vs_tps_user.svg')
    expect(pictureName({ ...s, model: undefined }, undefined, 'svg')).toBe('_1024-1024_tps_kw_vs_tps_user.svg')
  })
})

// A CSV read back as cells (RFC 4180), for the tests.
function readCsv(text: string): string[][] {
  expect(text.startsWith('\uFEFF')).toBe(true)
  const body = text.slice(1)
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < body.length; i += 1) {
    const c = body[i] as string
    if (quoted) {
      if (c === '"' && body[i + 1] === '"') {
        cell += '"'
        i += 1
      } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"' && cell === '') quoted = true
    else if (c === ',') {
      row.push(cell)
      cell = ''
    } else if (c === '\r' && body[i + 1] === '\n') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
      i += 1
    } else {
      expect(c, `a bare ${JSON.stringify(c)} outside quotes`).not.toMatch(/[\r\n"]/)
      cell += c
    }
  }
  if (cell !== '' || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows
}

const fakeBasis = (lines: [string, string, string]): Basis => ({
  shown: { items: lines[0].split(', ') },
  lines: [[{ kind: 'text', text: lines[0] }], [{ kind: 'text', text: lines[1] }], [{ kind: 'text', text: lines[2] }]],
  // The screen's caption (B2 task 7): no file reads it.
  caption: [[{ kind: 'text', text: 'not in any file' }], [{ kind: 'text', text: 'not in any file' }]],
  // The method note (feedback round 1 task 6, F14): on the screen only, so in no file either.
  method: ['not in any file'],
})
const BASIS = fakeBasis(['m, Text, 1024/1024', 'RNGD ×4 vs RTX PRO 6000 ×2', 'Runs measured 3 Nov 2026'])

// A run file's own rows, as the old viewer wrote them (site.py), with no portal code between: the oracle for the CSV's
// numbers (Codex 13).
type RawFile = { cols: string[]; rows: unknown[][] }
const RAW = formulaSample.files as unknown as Record<string, RawFile>
function rawAt(id: string, shape: string, col: string): Map<number, { ok: boolean; v: unknown }> {
  const f = RAW[id] as RawFile
  const [isl, osl] = shape.split('/').map(Number)
  const c = (name: string) => f.cols.indexOf(name)
  const out = new Map<number, { ok: boolean; v: unknown }>()
  for (const r of f.rows) {
    if (r[c('Input Tokens')] !== isl || r[c('Output Tokens')] !== osl) continue
    out.set(Number(r[c('Concurrent')]), { ok: r[c('ok')] !== false, v: c(col) < 0 ? undefined : r[c(col)] })
  }
  return out
}

describe('batchesCsv (D74; Codex 13): the Batches table as shown', () => {
  const PAIR = link('the default pair')
  const pairDrawn = () => PAIR.shown.map((id) => ({ run: run(id), points: points(id, PAIR.shape) }))
  type Drawn = { run: RunSummary; points: Point[] }
  const tableOf = (drawn: readonly { run: RunSummary; points: readonly Point[] }[], m: MetricDef, ctx: MetricContext = ctxOf()) => buildBatches(drawn, m, true, 20, ctx)

  it('UTF-8 with a byte-order mark, rows ended by CRLF: the basis lines, the metric, an empty row, the head, the batches', () => {
    const model = tableOf(pairDrawn(), metric('tps_kw'))
    const text = batchesCsv(BASIS, model)
    expect(text.startsWith('\uFEFF')).toBe(true)
    expect(text.slice(1).split('\r\n').every((l) => !l.includes('\n'))).toBe(true)
    const rows = readCsv(text)
    expect(rows.slice(0, 5)).toEqual([[...basisText(BASIS)].slice(0, 1), [basisText(BASIS)[1]], [basisText(BASIS)[2]], ['Batches: TPS per kW'], ['']])
    expect(rows[5]).toEqual(['Batch', 'RNGD ×4, furiosa-llm 2026.4.0', 'RTX PRO 6000 ×2, vLLM 0.12.0'])
    const batches = rows.slice(6, 6 + model.rows.length)
    expect(batches.map((r) => r[0])).toEqual(model.rows.map((r) => String(r.conc)))
    // Plain numbers, never "b32".
    for (const r of batches) expect(r[0]).toMatch(/^\d+$/)
  })

  it('neither the caption nor the method note is in the file or the picture\'s words (F14: exports don\'t change)', () => {
    const model = tableOf(pairDrawn(), metric('tps_kw'))
    expect(batchesCsv(BASIS, model)).not.toContain('not in any file')
    expect(JSON.stringify(pictureText(BASIS, undefined, []))).not.toContain('not in any file')
  })

  it('the values unrounded, as the table holds them; failed is "failed"; a batch a run did not measure is empty', () => {
    const model = tableOf(pairDrawn(), metric('tps_kw'))
    const rows = readCsv(batchesCsv(BASIS, model)).slice(6, 6 + model.rows.length)
    model.rows.forEach((r, i) => {
      r.cells.forEach((c, k) => {
        const got = rows[i]?.[k + 1]
        if (c.kind === 'value') expect(got).toBe(c.value === null ? '' : String(c.value))
        else expect(got).toBe(c.kind === 'failed' ? 'failed' : '')
      })
    })
    // Unrounded: at least one value has more digits than the table's formatter shows.
    const cells = model.rows.flatMap((r) => r.cells.flatMap((c) => (c.kind === 'value' && c.value !== null ? [c] : [])))
    expect(cells.some((c) => String(c.value) !== c.text && String(c.value).replace(/\D/g, '').length > c.text.replace(/\D/g, '').length)).toBe(true)
  })

  it('a batch one run lacks: an empty cell, its row kept for the run that has it', () => {
    const drawn = pairDrawn()
    const [a, b] = drawn as [(typeof drawn)[number], (typeof drawn)[number]]
    const last = b.points.at(-1) as Point
    const model = tableOf([a, { ...b, points: b.points.slice(0, -1) }], metric('out'))
    const rows = readCsv(batchesCsv(BASIS, model))
    const row = rows.find((r) => r[0] === String(last.conc))
    expect(row?.[2]).toBe('')
    expect(row?.[1]).not.toBe('')
  })

  it('a failed batch: "failed", and after an empty row the lines under the table, the SLO and the failures', () => {
    const l = rackLink('both figures are bounds')
    const model = tableOf(rackDrawn(l), metric('tps_kw'), ctxOf(l.settings))
    const rows = readCsv(batchesCsv(BASIS, model))
    expect(rows.flat()).toContain('failed')
    const tail = rows.slice(6 + model.rows.length)
    expect(tail).toEqual([[''], [batchesSloText(model)], [batchesFailureText(model) as string]])
    expect(batchesFailureText(model)).toMatch(/failed at b64/)
  })

  it('with no failure, only the SLO line follows', () => {
    const model = tableOf(pairDrawn(), metric('tps_kw'))
    expect(readCsv(batchesCsv(BASIS, model)).slice(6 + model.rows.length)).toEqual([[''], [batchesSloText(model)]])
  })

  it('five releases: one column per release, each by its full name, in the table’s order', () => {
    const { s, shown } = resolveReleases(settingsOf(releasesLink('five releases').new), R_LOADED)
    const model = buildBatches(shownPoints(shown, R_LOADED, s.shape as string), s.tableMetric, true, s.slo, ctxOf())
    const head = readCsv(batchesCsv(BASIS, model))[5] as string[]
    expect(head.length).toBe(6)
    expect(head.slice(1)).toEqual(model.columns.map((c) => `${c.title}, ${c.sub}`))
    expect(head.slice(1).every((h) => /^RNGD ×4, furiosa-llm \d{4}\.\d\.\d/.test(h))).toBe(true)
    expect(new Set(head.slice(1)).size).toBe(5)
  })

  it('the numbers against the run files’ own rows: Power as measured, and Output TPS per 8-card server (× 8 ÷ devices)', () => {
    const l = formulaLink('y=custom&table=power with the default parameter empty')
    const drawn = formulaDrawn(l)
    const check = (m: MetricDef, ctx: MetricContext, col: string, scale: (v: number, n: number) => number) => {
      const model = buildBatches(drawn, m, false, 20, ctx)
      const rows = readCsv(batchesCsv(BASIS, model))
      const head = rows[5] as string[]
      let compared = 0
      drawn.forEach((d, k) => {
        expect(head[k + 1]).toContain(hardwareLabel(d.run.hw))
        for (const [conc, raw] of rawAt(d.run.id, l.shape, col)) {
          const cell = rows.find((r, i) => i > 5 && r[0] === String(conc))?.[k + 1]
          if (!raw.ok) expect(cell).toBe('failed')
          else if (raw.v === null || raw.v === undefined || raw.v === '') expect(cell).toBe('')
          else expect(Number(cell)).toBe(scale(Number(raw.v), d.run.n))
          compared += 1
        }
      })
      expect(compared).toBeGreaterThan(10)
    }
    check(metric('power'), ctxOf(l.settings, 'power'), 'mean_power', (v) => v)
    check(metric('out'), { serverPower: serverPower({}), scale: '8card' }, 'Output Throughput(tok/s)', (v, n) => (v * 8) / n)
  })

  it('a custom metric: named by its name, each value the formula on the run file’s own row', () => {
    const l = formulaLink('fname names the metric')
    const custom = readCustomY(l.settings)
    expect(custom.formula).toBe('out * a')
    const drawn = formulaDrawn(l)
    const model = buildBatches(drawn, customMetric(custom), true, 20, ctxOf(l.settings, 'custom'))
    const rows = readCsv(batchesCsv(BASIS, model))
    expect(rows[3]).toEqual([`Batches: ${custom.name}`])
    let compared = 0
    drawn.forEach((d, k) => {
      const a = Number(l.settings[`p.a.${d.run.hw}.${d.run.n}`])
      for (const [conc, raw] of rawAt(d.run.id, l.shape, 'Output Throughput(tok/s)')) {
        if (!raw.ok) continue
        const cell = rows.find((r, i) => i > 5 && r[0] === String(conc))?.[k + 1]
        expect(Number(cell)).toBeCloseTo(Number(raw.v) * a, 9)
        compared += 1
      }
    })
    expect(compared).toBeGreaterThan(10)
  })

  it('a point value with no reading (power null, no power column) is empty; zero is 0 (Codex 4, 13)', () => {
    const l = formulaLink('fy=power: RNGD')
    const drawn = formulaDrawn(l)
    const model = buildBatches(drawn, customMetric(readCustomY(l.settings)), true, 20, ctxOf(l.settings, 'custom'))
    const rows = readCsv(batchesCsv(BASIS, model)).slice(6, 6 + model.rows.length)
    const col = (hw: string) => 1 + drawn.findIndex((d) => d.run.hw === hw)
    expect(rows.every((r) => r[col('RNGD')] === '' || r[col('RNGD')] === 'failed')).toBe(true)
    expect(rows.every((r) => r[col('H100-80GB-HBM3')] === '' || r[col('H100-80GB-HBM3')] === 'failed')).toBe(true)
    expect(rows.find((r) => r[0] === '1')?.[col('RTX-PRO-6000')]).toBe('0')
  })

  it('a name holding a comma and a quote is quoted, the quote doubled, and read back as it was', () => {
    const [a, b] = pairDrawn() as [Drawn, Drawn]
    const odd = { ...b, run: { ...b.run, ver: '0.12.0,"rc"' } }
    const basis = fakeBasis(['m,"x", Text, 1024/1024', 'a', 'b'])
    const text = batchesCsv(basis, tableOf([a, odd], metric('tps_kw')))
    expect(text).toContain('"m,""x"", Text, 1024/1024"')
    expect(text).toContain('"RTX PRO 6000 ×2, vLLM 0.12.0,""rc"""')
    const rows = readCsv(text)
    expect(rows[0]).toEqual(['m,"x", Text, 1024/1024'])
    expect(rows[5]?.[2]).toBe('RTX PRO 6000 ×2, vLLM 0.12.0,"rc"')
  })

  it('a text cell a spreadsheet would read as a formula starts with an apostrophe; a negative number stays a number', () => {
    const [a, b] = pairDrawn() as [Drawn, Drawn]
    const text = batchesCsv(fakeBasis(['=HYPERLINK("x")', '+1', '@a']), tableOf([a, b], metric('tps_kw')))
    const rows = readCsv(text)
    expect(rows.slice(0, 3)).toEqual([["'=HYPERLINK(\"x\")"], ["'+1"], ["'@a"]])
    const neg = { kind: 'value' as const, text: '-1', value: -1.5 }
    const model = tableOf([a, b], metric('tps_kw'))
    const one: BatchesModel = { ...model, rows: [{ conc: 1, cells: [neg, neg] }] }
    expect(readCsv(batchesCsv(BASIS, one))[6]).toEqual(['1', '-1.5', '-1.5'])
  })

  it('the metric as the table’s head names it, with its unit where the name has none, and per 8-card server when scaled', () => {
    const drawn = pairDrawn()
    expect(readCsv(batchesCsv(BASIS, tableOf(drawn, metric('ttft50'))))[3]).toEqual([`Batches: ${copyName(metric('ttft50'))}`])
    expect(readCsv(batchesCsv(BASIS, tableOf(drawn, metric('power'))))[3]).toEqual(['Batches: Power (W)'])
    const scaled = tableOf(drawn, metric('out'), { serverPower: serverPower({}), scale: '8card' })
    expect(readCsv(batchesCsv(BASIS, scaled))[3]).toEqual(['Batches: Output TPS per 8-card server'])
  })
})

describe('exportReady (D71; Codex 13, 14): when each file can be written', () => {
  const ready = { files: 'ready' as const, refreshing: false, waiting: false }
  const curve = [{ curve: [{}, {}] }]
  const table = { columns: [{}], rows: [{}] }

  it('the picture once something is drawn; the CSV once the table has a row', () => {
    expect(exportReady({ ...ready, series: curve, rackBars: 0, batches: table })).toEqual({ picture: true, csv: true })
    expect(exportReady({ ...ready, series: [], rackBars: 0, batches: table })).toEqual({ picture: false, csv: true })
    expect(exportReady({ ...ready, series: [{ curve: [] }], rackBars: 0, batches: undefined })).toEqual({ picture: false, csv: false })
    expect(exportReady({ ...ready, series: curve, rackBars: 0, batches: { columns: [{}], rows: [] } })).toEqual({ picture: true, csv: false })
  })

  it('on a log axis a point at zero or below is not drawn, so a curve of only such points is nothing to picture (slice 4 task 12)', () => {
    // #explorer?y=custom&fy=0+-+out&yscale=log: every value is below zero; the kit leaves each off a log axis (D57)
    // and draws no curve, so the picture could not be made though the item was offered.
    const below = [{ curve: [{ y: -3 }, { y: 0 }] }]
    expect(exportReady({ ...ready, series: below, rackBars: 0, batches: table, yScale: 'log' })).toEqual({ picture: false, csv: true })
    expect(exportWhy({ ...ready, series: below, rackBars: 0, batches: table, yScale: 'log' })).toBe('No measured point to draw.')
    expect(exportReady({ ...ready, series: [{ curve: [{ y: 0 }, { y: 2 }] }], rackBars: 0, batches: table, yScale: 'log' }).picture).toBe(true)
    expect(exportReady({ ...ready, series: below, rackBars: 0, batches: table, yScale: 'linear' }).picture).toBe(true)
    expect(exportReady({ ...ready, series: below, rackBars: 1, batches: table, yScale: 'log' }).picture).toBe(true)
  })

  // Task 13, the slice's code review (finding 3): with the rack chart on, a curve the kit leaves off a log axis has no
  // curve to copy, so the copy must not ask for one; the picture then holds the rack bars.
  it('curveDrawn: whether the kit draws a curve, by the same rule as the picture item', () => {
    const below = [{ curve: [{ y: -3 }, { y: 0 }] }]
    expect(curveDrawn(below, 'log')).toBe(false)
    expect(curveDrawn(below, 'linear')).toBe(true)
    expect(curveDrawn([{ curve: [{ y: 0 }, { y: 2 }] }], 'log')).toBe(true)
    expect(curveDrawn([{ curve: [] }], 'linear')).toBe(false)
    expect(curveDrawn([], 'linear')).toBe(false)
  })

  it('a rack chart with bars is something drawn, even when the curve has no point', () => {
    expect(exportReady({ ...ready, series: [{ curve: [] }], rackBars: 2, batches: table }).picture).toBe(true)
  })

  it('nothing while the files load, a file is still on its way (a tick, a Text file), Best per side waits, or a file failed', () => {
    const all = { series: curve, rackBars: 1, batches: table }
    expect(exportReady({ ...ready, ...all, files: 'loading' })).toEqual({ picture: false, csv: false })
    expect(exportReady({ ...ready, ...all, refreshing: true })).toEqual({ picture: false, csv: false })
    expect(exportReady({ ...ready, ...all, waiting: true })).toEqual({ picture: false, csv: false })
    expect(exportReady({ ...ready, ...all, files: 'failed' })).toEqual({ picture: false, csv: false })
  })

  it('y=custom&table=power with the parameter empty: no curve, so no picture; Batches has power readings, so the CSV (Codex 13)', () => {
    const l = formulaLink('y=custom&table=power with the default parameter empty')
    const drawn = formulaDrawn(l)
    const custom = readCustomY(l.settings)
    const series = buildSeries(drawn, 'tps_user', customMetric(custom), ctxOf(l.settings, 'custom'))
    expect(series.every((s) => s.curve.length === 0)).toBe(true)
    const batches = buildBatches(drawn, metric('power'), false, 20, ctxOf(l.settings, 'custom'))
    expect(batches.rows.some((r) => r.cells.some((c) => c.kind === 'value' && c.value !== null))).toBe(true)
    expect(exportReady({ ...ready, series, rackBars: 0, batches })).toEqual({ picture: false, csv: true })
  })
})

describe('exportWhy (D71; Codex 14; task 11): the one line the Export menu shows under items it cannot run', () => {
  const ready = { files: 'ready' as const, refreshing: false, waiting: false }
  const curve = [{ curve: [{}, {}] }]
  const table = { columns: [{}], rows: [{}] }

  it('says nothing when every file can be written', () => {
    expect(exportWhy({ ...ready, series: curve, rackBars: 0, batches: table })).toBeUndefined()
  })

  it('while a file is on its way, whatever is drawn: the run files are still coming', () => {
    const all = { series: curve, rackBars: 1, batches: table }
    for (const i of [{ ...ready, ...all, files: 'loading' as const }, { ...ready, ...all, refreshing: true }, { ...ready, ...all, waiting: true }])
      expect(exportWhy(i)).toBe('Waiting for the run files.')
  })

  it('a failed file: nothing can be written, and the reason is the failure, not a wait', () => {
    expect(exportWhy({ ...ready, files: 'failed', series: curve, rackBars: 0, batches: table })).toBe('The run files could not be loaded.')
  })

  it('nothing drawn and no row; no picture alone; no CSV alone', () => {
    expect(exportWhy({ ...ready, series: [], rackBars: 0, batches: undefined })).toBe('No run is drawn.')
    expect(exportWhy({ ...ready, series: [{ curve: [] }], rackBars: 0, batches: table })).toBe('No measured point to draw.')
    expect(exportWhy({ ...ready, series: curve, rackBars: 0, batches: { columns: [{}], rows: [] } })).toBe('Batches has no row.')
  })

  it('agrees with exportReady: a reason exactly when a file cannot be written', () => {
    const cases = [
      { ...ready, series: curve, rackBars: 0, batches: table },
      { ...ready, series: [], rackBars: 2, batches: table },
      { ...ready, series: [], rackBars: 0, batches: table },
      { ...ready, series: curve, rackBars: 0, batches: undefined },
      { ...ready, files: 'loading' as const, series: curve, rackBars: 0, batches: table },
    ]
    for (const c of cases) {
      const r = exportReady(c)
      expect(exportWhy(c) === undefined, JSON.stringify(c)).toBe(r.picture && r.csv)
    }
  })
})

// The picture's words for a basis, a rack chart and the lines under the chart.
describe('pictureText (D70, D72)', () => {
  const PAIR = link('the default pair')
  const vsInput = (o: Partial<BasisInput> = {}): BasisInput => {
    const [r, g] = PAIR.shown as [string, string]
    const y = metric('tps_kw')
    const ctx = ctxOf()
    const multiple = multipleAtSlo(points(r, PAIR.shape), points(g, PAIR.shape), [run(r), run(g)], y, 20, ctx)
    return { model: PAIR.model, task: 'text', shape: PAIR.shape, y, slo: 20, runs: [run(r), run(g)], compare: { view: 'vs', multiple, absent: [] }, generated: INDEX.generated, ctx, ...o }
  }

  it('the three lines are the basis lines as text, character for character, and as parts with names and the multiple kept whole', () => {
    const basis = buildBasis(vsInput())
    const t = pictureText(basis, undefined, [])
    expect(t.lines).toEqual(basisText(basis))
    t.parts.forEach((parts, i) => {
      expect(parts.map((p) => p.text).join('')).toBe(t.lines[i])
      parts.forEach((p, k) => expect(p.whole).toBe(basis.lines[i]?.[k]?.kind !== 'text'))
    })
    expect(t.parts[1].filter((p) => p.whole).map((p) => p.text)).toEqual(['RNGD ×4, furiosa-llm 2026.4.0', 'RTX PRO 6000 ×2, vLLM 0.12.0', '2.0×'])
    expect(t.rack).toBeUndefined()
  })

  it('the lines under the chart in the page’s order, those that are not there left out', () => {
    const t = pictureText(buildBasis(vsInput()), undefined, ['Paler lines: …', undefined, 'share a colour.'])
    expect(t.notes).toEqual(['Paler lines: …', 'share a colour.'])
  })

  it('with the rack chart: its heading, its lines, its note; the sentence in place of the bars when there are none', () => {
    const l = rackLink('rackview=show alone')
    const drawn = rackDrawn(l)
    const runs = drawn.map((d) => d.run)
    const shown: ShownRuns = { view: 'vs', runs, lead: rackRun(l.lead as string), against: rackRun(l.against as string), reference: undefined, toLoad: [], textOnly: [], pending: false }
    const rack = buildRack(shown, drawn, 20, 15, ctxOf(l.settings))
    const t = pictureText(buildBasis(vsInput({ rack: { rackKw: 15 } })), rack, [])
    expect(t.rack).toEqual({ heading: rack.heading, lines: rack.lines, empty: undefined, note: rack.note })
    const none = buildRack({ ...shown, runs: [] }, [], 20, 15, ctxOf())
    expect(pictureText(buildBasis(vsInput()), none, []).rack?.empty).toBe(none.empty)
    expect(none.empty).toMatch(/^No run here has both a server power/)
  })
})

// ---- The slice's own gate (section 6), on the composed file: a chart forwarded with no message still says what was
// compared, on which release and when. Eight addresses, the picture composed from their words and made-up drawings, and
// the words read back out of the SVG alone.

const measure: FontMeasure = (s, font) => ([...s].length * font.size) / 10 * 0.62
const STYLE: PictureStyle = {
  background: 'rgb(10, 10, 12)',
  foreground: 'rgb(240, 240, 240)',
  muted: 'rgb(160, 160, 170)',
  font: 'ui-sans-serif',
  title: { size: 18, weight: 400, lineHeight: 24 },
  body: { size: 13, weight: 400, lineHeight: 20 },
  caption: { size: 12, weight: 400, lineHeight: 16 },
  padding: 24,
  gap: 32,
  lineGap: 4,
}
const blank = (w: number): Placed => ({ svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="300"/>`, width: w, height: 300 })

interface Forwarded {
  name: string
  input: BasisInput
  rack?: RackModel
  notes?: (string | undefined)[]
  // What the figures depend on, when they do: words the file must hold.
  musts?: string[]
}

// Every text element of the file, joined: what a reader of the file alone has.
function fileWords(t: PictureText, rack: boolean): { all: string; lines: string[] } {
  const p = composePicture(t, { curve: blank(PICTURE.width), ...(rack ? { rack: blank(PICTURE.rackWidth) } : {}) }, STYLE, measure)
  const root = parseXml(p.svg)
  const texts = allElements(root).filter((e) => e.name === 'text')
  return { all: texts.map(textOf).join('\n'), lines: texts.filter((e) => e.attrs['data-line']).map(textOf) }
}

function gate(f: Forwarded): void {
  const basis = buildBasis(f.input)
  const t = pictureText(basis, f.rack, f.notes ?? [])
  const { all, lines } = fileWords(t, f.rack !== undefined)
  const i = f.input
  expect(i.runs.length, f.name).toBeGreaterThanOrEqual(2)
  // The three lines in the file equal the three on screen, character for character.
  expect(lines, f.name).toEqual(basisText(basis).filter((l) => l !== ''))
  // What: model, task, shape.
  expect(all, f.name).toContain(i.model as string)
  expect(all, f.name).toContain(TASKS.find((x) => x.id === i.task)?.label as string)
  expect(all, f.name).toContain(shapeLabel(i.shape as string, i.task as string))
  // Which runs: hardware and count, backend, version of every run.
  for (const r of i.runs) {
    expect(all, `${f.name}: ${r.id}`).toContain(`${hardwareLabel(r.hw)} ×${r.n}`)
    expect(all, `${f.name}: ${r.id}`).toContain(backendLabel(r.backend))
    expect(all, `${f.name}: ${r.id}`).toContain(r.ver)
  }
  // The multiple or change with the SLO it was read at, or why there is none.
  const c = i.compare
  const m = c.view === 'releases' ? undefined : c.multiple
  if (m?.state === 'value') {
    expect(all, f.name).toContain(multipleText(m.value))
    expect(all, f.name).toContain(`at ${i.slo} tok/s per user`)
  } else if (c.view === 'releases') {
    expect(all, f.name).toMatch(new RegExp(`(from|since) [^,]+, in .* at ${i.slo} tok/s per user|No change`))
  } else expect(all, f.name).toMatch(/No multiple|No run ticked/)
  // When: every run's day ("Runs measured 3 Nov and 10 Nov 2026"); Across releases says the span, its first and last
  // day (slice 3's line 3), and each release's day is its run's.
  const days = i.runs.flatMap((r) => {
    const d = measuredDay(r.date)
    return d ? [d] : []
  })
  const key = (d: (typeof days)[number]) => d.year * 10000 + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].indexOf(d.month) * 100 + d.day
  const sorted = [...days].sort((a, b) => key(a) - key(b))
  const named = c.view === 'releases' && new Set(days.map(key)).size > 2 ? [sorted[0], sorted.at(-1)] : days
  expect(named.length, f.name).toBeGreaterThan(0)
  for (const d of named) if (d) expect(all, f.name).toMatch(new RegExp(`measured [^.]*\\b${d.day} ${d.month}`))
  expect(all, f.name).toMatch(/Data as of \d+ \w{3} \d{4}\./)
  for (const w of f.musts ?? []) expect(all, f.name).toContain(w)
}

describe("the slice's gate on the file: what was compared, on which release and when", () => {
  const PAIR = link('the default pair')
  const pairInput = (y = metric('tps_kw'), ctx = ctxOf()): BasisInput => {
    const [r, g] = PAIR.shown as [string, string]
    const multiple = multipleAtSlo(points(r, PAIR.shape), points(g, PAIR.shape), [run(r), run(g)], y, 20, ctx)
    return { model: PAIR.model, task: 'text', shape: PAIR.shape, y, slo: 20, runs: [run(r), run(g)], compare: { view: 'vs', multiple, absent: [] }, generated: INDEX.generated, ctx }
  }

  it('1. the fresh default: the pair, the multiple, the server power', () => {
    gate({ name: 'default', input: pairInput(), musts: ['Server power: RNGD 3 kW, RTX PRO 6000 6.5 kW'] })
  })

  it('2. Best per side: the runs it picked, named in full', () => {
    // Best per side's pair is the page's own pick; the file names whichever runs were drawn, as line 2 does.
    const { s, shown } = resolveReleases({ counts: 'best' }, R_LOADED)
    const drawn = shownPoints(shown, R_LOADED, s.shape as string)
    const ctx = ctxOf()
    const multiple = shownMultiple(shown, drawn, s.y, s.slo, ctx)
    const compare: BasisCompare = { view: 'vs', multiple, absent: [] }
    gate({ name: 'best per side', input: { model: s.model, task: s.task, shape: s.shape, y: s.y, slo: s.slo, runs: shown.runs, compare, generated: R_INDEX.generated, ctx } })
  })

  it('3. Across releases with three releases: every version, the change figures, every day', () => {
    const { s, shown } = resolveReleases({ view: 'releases' }, R_LOADED)
    expect(shown.runs.length).toBe(3)
    const drawn = shownPoints(shown, R_LOADED, s.shape as string)
    const ctx = ctxOf()
    const changes = shownChanges(shown, drawn, s.y, s.slo, ctx)
    const compare: BasisCompare = { view: 'releases', count: shown.releases?.count, changes, missing: shown.releases?.missing ?? [], absent: [] }
    gate({ name: 'releases', input: { model: s.model, task: s.task, shape: s.shape, y: s.y, slo: s.slo, runs: shown.runs, compare, generated: R_INDEX.generated, ctx } })
  })

  it('4. Pick runs… with four runs and a reference', () => {
    const l = picksLink('six runs across four hardware')
    const { s, shown } = resolveReleases(settingsOf(l.new), P_LOADED)
    expect(shown.runs.length).toBeGreaterThanOrEqual(4)
    expect(shown.against).toBeDefined()
    const ctx = ctxOf(settingsOf(l.new))
    const multiple = shownMultiple(shown, shownPoints(shown, P_LOADED, s.shape as string), s.y, s.slo, ctx)
    const compare: BasisCompare = { view: 'runs', lead: shown.lead, against: shown.against, multiple }
    gate({ name: 'picks', input: { model: s.model, task: s.task, shape: s.shape, y: s.y, slo: s.slo, runs: shown.runs, compare, generated: R_INDEX.generated, ctx } })
  })

  it('5. the rack chart on: the rack power, the server power, the heading and the rack lines', () => {
    const l = rackLink('rackview=show with rack=13')
    const drawn = rackDrawn(l)
    const runs = drawn.map((d) => d.run)
    const ctx = ctxOf(l.settings)
    const shown: ShownRuns = { view: 'vs', runs, lead: rackRun(l.lead as string), against: rackRun(l.against as string), reference: undefined, toLoad: [], textOnly: [], pending: false }
    const rack = buildRack(shown, drawn, l.slo, l.rackKw, ctx)
    const y = metric('tps_kw')
    const multiple = shownMultiple(shown, drawn, y, l.slo, ctx)
    gate({
      name: 'rack',
      input: { model: runs[0]?.model, task: 'text', shape: l.shape, y, slo: l.slo, runs, compare: { view: 'vs', multiple, absent: [] }, generated: INDEX.generated, ctx, rack: { rackKw: l.rackKw } },
      rack,
      musts: ['Rack power: 13 kW.', 'Server power: RNGD 3 kW, RTX PRO 6000 6.5 kW', rack.heading, ...rack.lines, rack.note],
    })
  })

  it('5b. an exported rack figure names the power that produced it, kw_other included (Codex 16)', () => {
    const l = rackLink('MI300X with kw_other=4')
    const drawn = rackDrawn(l)
    const runs = drawn.map((d) => d.run)
    const ctx = ctxOf(l.settings)
    const shown: ShownRuns = { view: 'runs', runs, lead: l.lead ? rackRun(l.lead) : undefined, against: l.against ? rackRun(l.against) : undefined, reference: undefined, toLoad: [], textOnly: [], pending: false }
    const rack = buildRack(shown, drawn, l.slo, l.rackKw, ctx)
    const mi = runs.find((r) => r.hw === 'MI300X') as RunSummary
    expect(rack.bars.some((b) => b.run.id === mi.id && b.kw === 4)).toBe(true)
    const multiple = shownMultiple(shown, drawn, metric('tps_kw'), l.slo, ctx)
    gate({
      name: 'kw_other',
      input: { model: mi.model, task: 'text', shape: l.shape, y: metric('tps_kw'), slo: l.slo, runs, compare: { view: 'runs', lead: shown.lead, against: shown.against, multiple }, generated: INDEX.generated, ctx, rack: { rackKw: l.rackKw } },
      rack,
      musts: [`${hardwareLabel('MI300X')} 4 kW`, `Rack power: ${l.rackKw} kW.`],
    })
  })

  it('6. a custom formula with parameters: the formula, its name and each parameter of each run', () => {
    const l = formulaLink('fname names the metric')
    const drawn = formulaDrawn(l)
    const runs = drawn.map((d) => d.run)
    const custom = readCustomY(l.settings)
    const y = customMetric(custom)
    const ctx = ctxOf(l.settings, 'custom')
    const rows = parameterRows(runs, custom)
    const shown: ShownRuns = { view: 'vs', runs, lead: runs[0], against: runs[1], reference: undefined, toLoad: [], textOnly: [], pending: false }
    const multiple = shownMultiple(shown, drawn, y, 20, ctx)
    const params = runs.map((r) => `${hardwareLabel(r.hw)} ×${r.n} = ${l.settings[`p.a.${r.hw}.${r.n}`]}`)
    gate({
      name: 'custom',
      input: { model: runs[0]?.model, task: 'text', shape: l.shape, y, slo: 20, runs, compare: { view: 'vs', multiple, absent: [] }, generated: INDEX.generated, ctx, custom: { custom, rows } },
      musts: [`Formula: y = ${custom.formula}.`, `Parameter a: ${params.join(', ')}`, custom.name],
    })
  })

  it('7. Image + text with its text-only lines: the image size, the image tokens and the paler lines’ sentence', () => {
    const l = imageLink("s4-image's default")
    const s = imageScenario(l.settings)
    const drawn = imageDrawn(l)
    const runs = drawn.map((d) => d.run)
    const ctx = imageCtx(l.settings)
    const textOnly = textOnlyRuns(I_INDEX, s, drawn, imageLoaded())
    const series = buildSeries(drawn, s.x, s.y, ctx, { textOnly })
    const note = textOnlyNote(textOnly, s, drawn.length)
    expect(note).toBeDefined()
    const tokens = imageTokenMap(s, drawn)
    const shown: ShownRuns = { view: 'vs', runs, lead: runs[0], against: runs[1], reference: undefined, toLoad: [], textOnly: [], pending: false }
    const multiple = shownMultiple(shown, drawn, s.y, s.slo, ctx)
    gate({
      name: 'image',
      input: { model: l.model, task: 'image-text', shape: l.shape, y: s.y, slo: s.slo, runs, compare: { view: 'vs', multiple, absent: [] }, generated: I_INDEX.generated, ctx, imageTokens: tokens },
      notes: [note, colourNote(series)],
      musts: ['768/1024 with a 512² image', 'Image tokens per request: RNGD ×4: 280; RTX PRO 6000 ×4: 276', note as string],
    })
  })

  it('8. Output TPS per 8-card server: the scaled phrase and the scaling sentence', () => {
    const ctx: MetricContext = { serverPower: serverPower({}), scale: '8card' }
    gate({ name: 'scaled', input: pairInput(metric('out'), ctx), musts: ['the output tokens per second per 8-card server', 'Output TPS, Total TPS and Power are scaled to an 8-card server (× 8 ÷ devices).'] })
  })
})
