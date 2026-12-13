import { describe, expect, it } from 'vitest'
import type { Point, RunSummary } from '../../data/types'
import { I_INDEX, IMAGE_LINKS, imageCtx, imageDrawn, imageFile, imageLink, imageLoaded, imagePoints, imageRun, imageScenario, type ImageLink } from '../explorer-image.testing'
import { findMetric, type AxisId, type MetricDef } from '../metrics'
import { curveOf } from '../slo'
import { generationRuns } from '../versions'
import { buildBatches } from './batches'
import { compareOf } from './compare'
import { buildRack } from './rack'
import { resolveShown, shownMultiple, shownPoints } from './shown'
import { readExplorer, type ExplorerScenario } from './state'
import {
  imageTokenMap,
  imageTokens,
  NO_TEXT_ONLY,
  textOnlyId,
  textOnlyNote,
  textOnlyRuns,
  textOnlyToLoad,
  textPool,
  textRunOf,
  textShapeOf,
} from './image-text'

// Image + text's rules (slice 4, plan task 8; D66-D69): every expected figure, run, shape, name and sentence is the
// old Explorer's for task 1's links (explorer-image.sample.json), read with the old code and checked against its chart.

const POOL = textPool(I_INDEX)
const scenarioOf = (l: ImageLink) => imageScenario(l.settings)
const overlaysOf = (l: ImageLink) => textOnlyRuns(I_INDEX, scenarioOf(l), imageDrawn(l), imageLoaded())
const metric = (id: string) => findMetric(id) as MetricDef
// The same scenario on Text, where the text-only run is 'off' (state.ts).
const onText = (s: ExplorerScenario): ExplorerScenario => ({ ...s, task: 'text', overlay: 'off' })

describe('the sample', () => {
  it('holds the 16 Image + text links of task 1, and each resolves to the old shape and model', () => {
    expect(IMAGE_LINKS).toHaveLength(16)
    for (const l of IMAGE_LINKS) {
      const s = scenarioOf(l)
      expect(s.task, l.name).toBe('image-text')
      expect(s.model, l.name).toBe(l.model)
      expect(s.shape, l.name).toBe(l.shape)
    }
  })
})

describe('imageTokens (D67; explorer.js:267-270)', () => {
  it('each listed run of every link: the old figure, the median of prompt tokens per request less the text length, rounded', () => {
    let n = 0
    for (const l of IMAGE_LINKS) {
      for (const t of l.imageTokens) {
        expect(imageTokens(imagePoints(t.run, l.shape)), `${l.name}: ${t.run}`).toBe(t.value)
        n++
      }
    }
    // The figures the fixtures were made for: 280 and 1000 for RNGD, 276 and 1101 for RTX PRO 6000, none for H100.
    const d = imageLink("s4-image's default")
    const big = imageLink('the larger image (1024²)')
    const of = (l: ImageLink, part: string) => l.imageTokens.find((t) => t.run.startsWith(part))?.value
    expect([of(d, 'RNGD_4_'), of(d, 'RTX-PRO-6000_4'), of(d, 'H100'), of(big, 'RNGD_4_'), of(big, 'RTX-PRO-6000_4')]).toEqual([280, 276, null, 1000, 1101])
    expect(n).toBeGreaterThan(80)
  })

  it('a run with no prompt-token counter has none; nor has a run with no measured batch, nor no point at all', () => {
    const h100 = imageLink('H100 ×1 recorded no prompt-token counter')
    const id = h100.shown[1] as string
    expect(imageRun(id).hw).toMatch(/^H100/)
    expect(imageTokens(imagePoints(id, h100.shape))).toBeNull()
    const rngd = imagePoints(h100.shown[0] as string, h100.shape)
    expect(imageTokens(rngd)).toBe(280)
    expect(imageTokens(rngd.map((p): Point => ({ ...p, ok: false })))).toBeNull()
    expect(imageTokens([])).toBeNull()
  })

  it('reads the counter as the old arithmetic did: a batch whose counter, time or count is not above zero is left out', () => {
    const pts = imagePoints(imageLink("s4-image's default").shown[0] as string, '768/1024@512x512')
    const zeroed = pts.map((p, i): Point => (i === 0 ? { ...p, raw: { ...p.raw, completed: 0 } } : p))
    const asText = pts.map((p): Point => ({ ...p, raw: { ...p.raw, server_prompt_tps: String(p.raw['server_prompt_tps']) } }))
    expect(imageTokens(zeroed)).toBe(imageTokens(pts.slice(1)))
    expect(imageTokens(asText)).toBe(imageTokens(pts))
  })

  it('imageTokenMap: the runs drawn that have a figure, on Image + text only', () => {
    const l = imageLink('H100 ×1 recorded no prompt-token counter')
    const s = scenarioOf(l)
    expect([...imageTokenMap(s, imageDrawn(l))]).toEqual([[l.shown[0], 280]])
    expect([...imageTokenMap({ ...s, task: 'text' }, imageDrawn(l))]).toEqual([])
  })
})

describe('textRunOf (D68; explorer.js:330)', () => {
  it('each text-only curve of every link: the old Text run', () => {
    let n = 0
    for (const l of IMAGE_LINKS) {
      for (const t of l.textOnly) {
        expect(textRunOf(POOL, imageRun(t.of))?.id, `${l.name}: ${t.of}`).toBe(t.textRun)
        n++
      }
    }
    expect(n).toBeGreaterThan(25)
  })

  it('none for a server with no Text run, a layout with none of its own, or a model with none at all', () => {
    const h200 = imageLink('H200 ×1 has no Text run').shown[1] as string
    const layout = imageLink('tp2-dp2 has no Text run').shown[0] as string
    expect(imageRun(layout).layout).toBe('tp2-dp2')
    expect(textRunOf(POOL, imageRun(h200))).toBeUndefined()
    // The plain ×4 Text run of that release exists; a layout must match.
    const plain = imageRun(imageLink('tp2-dp2 has no Text run').shown[1] as string)
    expect(plain.layout).toBe('')
    expect(textRunOf(POOL, plain)).toBeDefined()
    expect(textRunOf(POOL, imageRun(layout))).toBeUndefined()
    for (const id of imageLink('a model where no server has a Text run').shown) expect(textRunOf(POOL, imageRun(id))).toBeUndefined()
  })

  it('model, hardware, count, layout, backend and version must each match; the image run\'s changed option need not (Codex 2)', () => {
    const run = imageRun(imageLink("s4-image's default").shown[0] as string)
    const text = textRunOf(POOL, run) as RunSummary
    const textAs = (o: Partial<RunSummary>) => [{ ...text, ...o }]
    expect(textRunOf(textAs({}), run)).toBeDefined()
    for (const o of [{ model: 'other' }, { hw: 'RNGD-2' }, { n: 8 }, { layout: 'tp2-dp2' }, { backend: 'vllm' }, { ver: '2026.3.0' }, { task: 'image-text' }]) {
      expect(textRunOf(textAs(o), run), JSON.stringify(o)).toBeUndefined()
    }
    const variant = imageRun(imageLink('max_soft_tokens=1120').shown[1] as string)
    expect(variant.variant).not.toBe('')
    expect(textRunOf(POOL, variant)?.id).toBe(text.id)
  })

  it('the Text pool is the default pool: no run with a changed option, the newest of each measurement', () => {
    expect(POOL.every((r) => r.task === 'text' && r.variant === '' && r.kind === 'baseline')).toBe(true)
    expect(POOL).toEqual(generationRuns(I_INDEX).filter((r) => r.task === 'text'))
  })
})

describe('textShapeOf (D68; explorer.js:335-340)', () => {
  it('each text-only curve of every link: the old target, shape and "exact", in each mode and at each image size', () => {
    const modes = new Set<string>()
    for (const l of IMAGE_LINKS) {
      const mode = l.overlay === 'text' ? 'text' : 'total'
      for (const t of l.textOnly) {
        const got = textShapeOf(imageRun(t.textRun), l.shape, mode, t.imageTokens)
        expect(got, `${l.name}: ${t.of}`).toEqual({ shape: t.shape ?? undefined, target: t.target, exact: t.exact })
        modes.add(`${mode} ${l.shape} ${t.exact}`)
      }
    }
    expect([...modes].sort()).toEqual([
      'text 768/1024@1024x1024 false',
      'text 768/1024@512x512 false',
      'total 768/1024@1024x1024 false',
      'total 768/1024@1024x1024 true',
      'total 768/1024@512x512 false',
      'total 768/1024@512x512 true',
    ])
  })

  const fake = (...shapes: string[]) => ({ ...imageRun(imageLink("s4-image's default").shown[0] as string), shapes }) as RunSummary
  it('"exact" within 10 % of the target, the edge included', () => {
    // 768 text + 232 image tokens: the target is 1000.
    expect(textShapeOf(fake('1100/1024'), '768/1024@512x512', 'total', 232)).toEqual({ shape: '1100/1024', target: 1000, exact: true })
    expect(textShapeOf(fake('1101/1024'), '768/1024@512x512', 'total', 232).exact).toBe(false)
    expect(textShapeOf(fake('900/1024'), '768/1024@512x512', 'total', 232).exact).toBe(true)
    expect(textShapeOf(fake('899/1024'), '768/1024@512x512', 'total', 232).exact).toBe(false)
  })

  it('the same OSL and no image only; the nearest ISL, the first listed on a tie; none when no shape has the OSL', () => {
    expect(textShapeOf(fake('768/128', '768/1024@512x512', '2048/1024'), '768/1024@512x512', 'total', 280).shape).toBe('2048/1024')
    expect(textShapeOf(fake('512/1024', '1024/1024'), '768/1024@512x512', 'text', 280)).toEqual({ shape: '512/1024', target: 768, exact: false })
    expect(textShapeOf(fake('1024/1024', '512/1024'), '768/1024@512x512', 'text', 280).shape).toBe('1024/1024')
    expect(textShapeOf(fake('128/128'), '768/1024@512x512', 'total', 280)).toEqual({ shape: undefined, target: 1048, exact: false })
  })

  it('"Same total length" with no image tokens (no counter) and "Same text length" both aim at the text length', () => {
    expect(textShapeOf(fake('1024/1024'), '768/1024@512x512', 'total', null).target).toBe(768)
    expect(textShapeOf(fake('1024/1024'), '768/1024@512x512', 'text', 280).target).toBe(768)
    expect(textShapeOf(fake('1024/1024'), '768/1024@512x512', 'total', 280).target).toBe(1048)
  })
})

describe('textOnlyRuns (D68, D69)', () => {
  it('every link: one line per run drawn that has a Text run with a row at its OSL, in drawn order, as the old page drew them', () => {
    let lines = 0
    for (const l of IMAGE_LINKS) {
      const got = overlaysOf(l)
      expect(
        got.map((t) => ({ of: t.of.id, textRun: t.run.id, shape: t.shape, target: t.target, exact: t.exact, imageTokens: t.imageTokens })),
        l.name,
      ).toEqual(l.textOnly.map((t) => ({ of: t.of, textRun: t.textRun, shape: t.shape, target: t.target, exact: t.exact, imageTokens: t.imageTokens })))
      lines += got.length
    }
    expect(lines).toBeGreaterThan(25)
  })

  it('each line\'s name: "text only 1024/1024 ≈ 768 text + 280 image", as the old legend wrote it under the run', () => {
    for (const l of IMAGE_LINKS) expect(overlaysOf(l).map((t) => t.name), l.name).toEqual(l.legendTextOnly)
    expect(overlaysOf(imageLink('H100 ×1 recorded')).map((t) => t.name)).toEqual(['text only 1024/1024 ≈ 768 text + 280 image', 'text only 1024/1024'])
  })

  it('each line\'s points: every (batch, x, y) the old chart plotted for it, unrounded', () => {
    let n = 0
    for (const l of IMAGE_LINKS) {
      const ctx = imageCtx(l.settings)
      const got = overlaysOf(l)
      l.textOnly.forEach((t, i) => {
        const line = got[i]
        const curve = line ? curveOf(line.points, line.run, l.x as AxisId, metric(l.y), ctx).map((p) => [t.textRun, p.conc, p.x, p.y]) : []
        expect(curve, `${l.name}: ${t.of}`).toEqual(t.points)
        n += t.points.length
      })
    }
    expect(n).toBeGreaterThan(200)
  })

  it('none with "Hide", on Text, or while a Text run\'s file is not in', () => {
    const l = imageLink("s4-image's default")
    const s = scenarioOf(l)
    expect(textOnlyRuns(I_INDEX, imageScenario({ ...l.settings, overlay: 'off' }), imageDrawn(l), imageLoaded())).toEqual([])
    expect(textOnlyRuns(I_INDEX, onText(s), imageDrawn(l), imageLoaded())).toEqual([])
    const withoutRngdText = imageLoaded()
    withoutRngdText.delete(l.textOnly[0]?.textRun as string)
    expect(textOnlyRuns(I_INDEX, s, imageDrawn(l), withoutRngdText).map((t) => t.of.id)).toEqual([l.shown[1]])
  })

  it('two image runs that share one Text run each get their own line with its own ID, keyed by the image run (Codex 2)', () => {
    for (const part of ["gemma's plain run and its max_soft_tokens=560 run", 'max_soft_tokens=1120']) {
      const lines = overlaysOf(imageLink(part))
      const rngd = lines.filter((t) => t.of.hw === 'RNGD')
      expect(rngd).toHaveLength(2)
      expect(rngd[0]?.run.id).toBe(rngd[1]?.run.id)
      expect(new Set(lines.map((t) => t.id)).size).toBe(lines.length)
      expect(lines.map((t) => t.id)).toEqual(lines.map((t) => textOnlyId(t.of)))
      expect(lines.every((t) => t.id !== t.run.id && t.id !== t.of.id)).toBe(true)
    }
    // gemma's pair resolves to one shape; s4-image's to two.
    expect(overlaysOf(imageLink("gemma's plain run")).filter((t) => t.of.hw === 'RNGD').map((t) => t.shape)).toEqual(['1024/1024', '1024/1024'])
    expect(overlaysOf(imageLink('max_soft_tokens=1120')).filter((t) => t.of.hw === 'RNGD').map((t) => t.shape)).toEqual(['1024/1024', '2048/1024'])
  })
})

describe('textOnlyToLoad: the Text files the runs drawn need, known from the index alone (D29)', () => {
  it('the Text run of each run given, once each, in run order; none where a run has none', () => {
    const l = imageLink("gemma's plain run and its max_soft_tokens=560 run")
    const s = scenarioOf(l)
    const want = [...new Set(l.textOnly.map((t) => t.textRun))]
    expect(want).toHaveLength(2)
    expect(textOnlyToLoad(I_INDEX, s, l.shown.map(imageRun))).toEqual(want)
    const h200 = imageLink('H200 ×1 has no Text run')
    expect(textOnlyToLoad(I_INDEX, scenarioOf(h200), h200.shown.map(imageRun))).toEqual([h200.textOnly[0]?.textRun])
  })

  it('none with "Hide" or on Text', () => {
    const l = imageLink("s4-image's default")
    expect(textOnlyToLoad(I_INDEX, imageScenario({ ...l.settings, overlay: 'off' }), l.shown.map(imageRun))).toEqual([])
    expect(textOnlyToLoad(I_INDEX, onText(scenarioOf(l)), l.shown.map(imageRun))).toEqual([])
  })

  it('every Text file a link draws from is one it asks for', () => {
    for (const l of IMAGE_LINKS) {
      const ids = textOnlyToLoad(I_INDEX, scenarioOf(l), l.shown.map(imageRun))
      for (const t of l.textOnly) expect(ids, l.name).toContain(t.textRun)
      expect(() => ids.forEach(imageFile)).not.toThrow()
    }
  })
})

// The old sentences (explorer.js:436-441), reworded from "Dotted" to what is drawn (D69). For a run with no
// prompt-token counter, one sentence only, saying it falls back (portal-orch's call, task 1): the old page also named
// its text length as a nearest shape.
const reworded = (old: string) =>
  old
    .trim()
    .replace(/^Dotted: /, 'Paler lines: ')
    .replace('No text-only run of these servers to overlay.', 'No text-only run of these servers to draw.')

describe('textOnlyNote (D69)', () => {
  it('every link but the one with no counter: the old sentences, reworded', () => {
    for (const l of IMAGE_LINKS) {
      if (l.name.includes('no prompt-token counter')) continue
      const s = scenarioOf(l)
      const want = l.textOnlyNote === '' ? undefined : reworded(l.textOnlyNote)
      expect(textOnlyNote(overlaysOf(l), s, l.shown.length), l.name).toBe(want)
    }
  })

  it('the exact words of each case', () => {
    const note = (part: string) => {
      const l = imageLink(part)
      return textOnlyNote(overlaysOf(l), scenarioOf(l), l.shown.length)
    }
    const TOTAL =
      "Paler lines: the same server serving text only at the same total input length, text + image tokens (image tokens = the server's prompt tokens per request − the text ISL)."
    expect(note("s4-image's default")).toBe(TOTAL)
    expect(note('the larger image (1024²)')).toBe(`${TOTAL} Where the text preset has no row at that length, the nearest one is drawn: 2048/1024 for 1768.`)
    expect(note("gemma's plain run and its max_soft_tokens=560 run")).toBe(`${TOTAL} Where the text preset has no row at that length, the nearest one is drawn: 1024/1024 for 1328.`)
    expect(note('overlay=text')).toBe(
      'Paler lines: the same server serving the same text (768/1024) without the image. The text preset has no 768/1024 row, so the nearest is drawn: 1024/1024.',
    )
    expect(note('a model where no server has a Text run')).toBe('No text-only run of these servers to draw.')
    expect(note('overlay=off')).toBeUndefined()
  })

  it('a run with no prompt-token counter: one sentence saying it falls back, not also a nearest shape for its text length', () => {
    const l = imageLink('H100 ×1 recorded no prompt-token counter')
    expect(l.textOnlyNote).toContain('the nearest one is drawn: 1024/1024 for 768.')
    expect(textOnlyNote(overlaysOf(l), scenarioOf(l), l.shown.length)).toBe(
      "Paler lines: the same server serving text only at the same total input length, text + image tokens (image tokens = the server's prompt tokens per request − the text ISL). A run without the server prompt-token counter falls back to the same text length.",
    )
  })

  it('a nearest shape of a run with a counter is still named beside a run with none', () => {
    const l = imageLink('H100 ×1 recorded no prompt-token counter')
    const s = scenarioOf(l)
    const lines = overlaysOf(l).map((t) => (t.imageTokens === null ? t : { ...t, exact: false }))
    expect(textOnlyNote(lines, s, 2)).toContain('the nearest one is drawn: 1024/1024 for 1048. A run without')
  })

  it('nothing while no run is drawn, and nothing on Text', () => {
    const l = imageLink("s4-image's default")
    expect(textOnlyNote([], scenarioOf(l), 0)).toBeUndefined()
    expect(textOnlyNote(overlaysOf(l), onText(scenarioOf(l)), 2)).toBeUndefined()
    expect(NO_TEXT_ONLY).toBe('No text-only run of these servers to draw.')
  })
})

// D69; explorer.js:357, :408, :430, :454: a text-only line is drawn and in the read-out, and nowhere else. With every
// Text file in, as the page holds them once they are loaded.
describe('what a text-only line is left out of (D69)', () => {
  const at = (part: string) => {
    const l = imageLink(part)
    const settings = l.settings
    const asked = readExplorer(settings)
    const s = scenarioOf(l)
    const ctx = imageCtx(settings)
    const shown = resolveShown(I_INDEX, s, asked, compareOf(I_INDEX, s, asked, undefined, ctx))
    const all = imageLoaded()
    const runsOnly = imageLoaded(shown.toLoad)
    return { l, s, ctx, shown, all, runsOnly, drawn: shownPoints(shown, all, s.shape as string) }
  }
  const PARTS = ["s4-image's default", 'max_soft_tokens=1120', 'every release ticked', 'with the rack chart at the larger image']

  it('the runs drawn, Batches\' columns and rows, and the multiple are as with no Text file loaded', () => {
    for (const part of PARTS) {
      const { l, s, ctx, shown, all, runsOnly, drawn } = at(part)
      expect(textOnlyRuns(I_INDEX, s, drawn, all).length, part).toBeGreaterThan(0)
      expect(drawn.map((d) => d.run.id), part).toEqual(l.shown)
      const batches = buildBatches(drawn, s.tableMetric, s.tableFollows, s.slo, ctx)
      expect(batches.columns.map((c) => c.runId), part).toEqual(l.shown)
      expect(batches, part).toEqual(buildBatches(shownPoints(shown, runsOnly, s.shape as string), s.tableMetric, s.tableFollows, s.slo, ctx))
      expect(shownMultiple(shown, drawn, s.y, s.slo, ctx), part).toEqual(shownMultiple(shown, shownPoints(shown, runsOnly, s.shape as string), s.y, s.slo, ctx))
    }
  })

  it('the rack chart: one bar per run drawn with a result, none for a text-only line', () => {
    for (const part of PARTS) {
      const { l, ctx, shown, drawn } = at(part)
      const bars = buildRack(shown, drawn, 20, 15, ctx).bars
      expect(bars.length, part).toBeGreaterThan(0)
      for (const b of bars) expect(l.shown, part).toContain(b.run.id)
      expect(bars.some((b) => b.run.task === 'text'), part).toBe(false)
    }
  })
})
