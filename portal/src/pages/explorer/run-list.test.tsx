import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { pointsAt } from '../../data/shapes'
import type { RunSummary } from '../../data/types'
import { CTX, P_LOADED, R_FEATURED, R_INDEX, settingsOf, picksLink } from '../../domain/explorer-picks.testing'
import { compareOf } from '../../domain/explorer/compare'
import { goneTitle, resolveRunPick, rowNames, tickedNames, type RunPick } from '../../domain/explorer/run-list'
import { buildSeries, swatchColor, type SeriesIdentity } from '../../domain/explorer/series'
import { readExplorer, resolveScenario } from '../../domain/explorer/state'
import { findMetric } from '../../domain/metrics'
import { GoneRuns, RunList, type RunListProps } from './run-list'

// Pick runs… on the page (D40, D42, D43; task 7): the list under the chosen row, the reference select, "Copy link to
// these exact runs", and the warning above the chart. Drawn from a RunPick; clicks are made by calling the callbacks
// the kit's parts were given.

const kit = vi.hoisted(() => ({
  checks: new Map<string, (v: boolean) => void>(),
  switches: [] as ((v: boolean) => void)[],
  selects: [] as ((v: string) => void)[],
  folds: [] as ((v: boolean) => void)[],
  items: [] as { value: string; textValue?: string; disabled?: boolean }[],
}))
vi.mock('@furiosa-ai/ui-kit/components', async (importOriginal) => {
  const real = await importOriginal<typeof import('@furiosa-ai/ui-kit/components')>()
  return {
    ...real,
    Checkbox: (props: Parameters<typeof real.Checkbox>[0]) => {
      if (props.onCheckedChange && props.id) kit.checks.set(props.id, props.onCheckedChange)
      return createElement(real.Checkbox, props)
    },
    Switch: (props: Parameters<typeof real.Switch>[0]) => {
      if (props.onCheckedChange) kit.switches.push(props.onCheckedChange)
      return createElement(real.Switch, props)
    },
    Select: (props: Parameters<typeof real.Select>[0]) => {
      if (props.onValueChange) kit.selects.push(props.onValueChange)
      return createElement(real.Select, props)
    },
    SelectItem: (props: Parameters<typeof real.SelectItem>[0]) => {
      kit.items.push({ value: props.value, textValue: props.textValue, disabled: props.disabled })
      return createElement(real.SelectItem, props)
    },
    Collapsible: (props: Parameters<typeof real.Collapsible>[0]) => {
      if (props.onOpenChange) kit.folds.push(props.onOpenChange)
      return createElement(real.Collapsible, props)
    },
  }
})
beforeEach(() => {
  kit.checks = new Map()
  kit.switches = []
  kit.selects = []
  kit.folds = []
  kit.items = []
})

const S3 = (hw: string, ver: string, date: string, extra = '') => `${hw}_furiosa-llm_${ver}--baseline--text--s3-picks--${extra}${date}`
const RNGD4 = S3('RNGD_4', '2026.4.0', '202611240300')
const RNGD2 = S3('RNGD_2', '2026.3.0', '202609150300')
const RNGD4_LAYOUT = S3('RNGD_4-tp2-dp2', '2026.4.0', '202611240300')
const GPU = (hw: string) => `${hw}_vllm_0.12.0--baseline--text--s3-picks--202611250300`
const H100 = GPU('H100-80GB-HBM3_1')
const RTX2 = GPU('RTX-PRO-6000_2')
const STALE = 'RNGD_4_furiosa-llm_2026.1.0--baseline--text--s3-picks--202601010300'
const PICKS = { model: 's3-picks', scen: '1024/1024' }
const on = (...xs: string[]) => ({ ...PICKS, view: 'runs', on: xs.join('~') })

const pickOf = (settings: Record<string, string>): RunPick => {
  const asked = readExplorer(settings)
  const s = resolveScenario(R_INDEX, R_FEATURED, asked)
  const same = compareOf(R_INDEX, s, { counts: 'same' }, undefined, CTX)
  const runs = [same?.rngd, same?.rtx].filter((r): r is RunSummary => r !== undefined)
  return resolveRunPick(R_INDEX, s, asked, { runs, reference: same?.rtx })
}
// The identities the chart gives the ticked runs: its own series, as the page passes them.
const identitiesOf = (p: RunPick): ReadonlyMap<string, SeriesIdentity> => {
  const shown = p.ticked.map((run) => ({ run, points: pointsAt(P_LOADED.get(run.id)?.points ?? [], '1024/1024') }))
  return new Map(buildSeries(shown, 'tps_user', findMetric('tps_kw')!, CTX).map((s) => [s.id, s.identity]))
}
const NOOP = { onTick() {}, onReference() {}, onNewestOnly() {} }
const draw = (p: RunPick, extra: Partial<RunListProps> = {}) =>
  renderToStaticMarkup(<RunList pick={p} identities={identitiesOf(p)} exactHref="#explorer?x=1" {...NOOP} {...extra} />)

const unescape = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'")
const textOf = (html: string, id: string) => unescape((new RegExp(`id="${id}"[^>]*>(.*?)</`).exec(html)?.[1] ?? '').replace(/<[^>]+>/g, ''))
// The checkboxes of the markup in order: their computed name (aria-labelledby), whether checked, their row's run.
function boxes(html: string) {
  return [...html.matchAll(/<input [^>]*type="checkbox"[^>]*>/g)].map((m) => ({
    id: /\sid="([^"]+)"/.exec(m[0])?.[1] ?? '',
    name: (/aria-labelledby="([^"]+)"/.exec(m[0])?.[1] ?? '').split(' ').map((id) => textOf(html, id)).join(' '),
    describedBy: (/aria-describedby="([^"]+)"/.exec(m[0])?.[1] ?? '').split(' ').filter(Boolean).map((id) => textOf(html, id)).join(' '),
    checked: /\schecked=""/.test(m[0]),
  }))
}
// Each row: its run, the swatch colour it shows (or none) and its visible words.
function rowsOf(html: string) {
  return [...html.matchAll(/<div [^>]*data-run="([^"]+)"[^>]*>(.*?)<\/label>/g)].map((m) => ({
    run: m[1],
    swatch: /class="series-swatch"[^>]*style="background-color:([^"]+)"|style="background-color:([^"]+)"[^>]*class="series-swatch"/.exec(m[2] ?? '')?.slice(1).find(Boolean),
    words: unescape((m[2] ?? '').replace(/<[^>]+>/g, '')),
  }))
}
const triggers = (html: string) =>
  [...html.matchAll(/<button [^>]*data-slot="collapsible-trigger"[^>]*>(.*?)<\/button>/g)].map((m) => ({
    open: /aria-expanded="true"/.test(m[0]),
    text: unescape((m[1] ?? '').replace(/<[^>]+>/g, '')),
  }))

describe('RunList (D40)', () => {
  it('the heading and "Newest only", then one fold per hardware, in order, its trigger saying how many runs it shows', () => {
    const html = draw(pickOf(on(RNGD4, RTX2)))
    expect(html).toMatch(/<h3[^>]*>Runs for this model and shape<\/h3>/)
    expect(html.indexOf('Runs for this model and shape')).toBeLessThan(html.indexOf('Newest only'))
    expect(html.indexOf('Newest only')).toBeLessThan(html.indexOf('data-slot="collapsible-trigger"'))
    expect(triggers(html)).toEqual([
      { open: true, text: 'RNGD · 4 runs' },
      { open: false, text: 'H100 80GB HBM3 · 1 run' },
      { open: false, text: 'H200 · 1 run' },
      { open: true, text: 'RTX PRO 6000 · 2 runs' },
    ])
  })
  it('the list is one stack at the column\'s 24 px (L9): its fields, the hardware folds\' box and the copy button', () => {
    const html = draw(pickOf(on(RNGD4, RTX2)))
    // The list's own box is the column's stack (ControlStack), so its fields follow the card's 24 px.
    expect(html).toMatch(/^<div data-slot="field-group" class="ui-field-group control-groups-fields run-list">/)
    // The folds sit together in their own box, one per hardware (24 px apart: run-list.css, measured in the browser).
    const groups = /<div class="run-list-groups">/.exec(html)
    expect(groups).not.toBeNull()
    expect(html.slice(groups!.index).match(/class="ui-collapsible run-list-group"/g)?.length).toBe(4)
  })
  it('every checkbox is named by its hardware and its row, apart from every other, and checked when ticked (Codex 15, 19)', () => {
    for (const settings of [on(RNGD4, RTX2), { ...on(RNGD2, RNGD4, RNGD4_LAYOUT, H100, RTX2), newest: 'off' }, settingsOf(picksLink('six runs across four hardware').new)]) {
      const p = pickOf(settings)
      const names = rowNames(p)
      const html = draw(p)
      const b = boxes(html)
      const listed = p.groups.flatMap((g) => g.runs)
      expect(b.map((x) => x.name)).toEqual(listed.map((r) => names.get(r.run.id)))
      expect(new Set(b.map((x) => x.name)).size).toBe(b.length)
      expect(b.map((x) => x.checked)).toEqual(listed.map((r) => r.ticked))
    }
  })
  it('the visible words of each row are its own name; its label is for its checkbox, so a click on the words ticks it', () => {
    const p = pickOf(on(RNGD4, RTX2))
    const html = draw(p)
    const b = boxes(html)
    const labels = [...html.matchAll(/<label [^>]*for="([^"]+)"[^>]*>/g)].map((m) => m[1])
    for (const x of b) expect(labels).toContain(x.id)
    const words = rowsOf(html).map((r) => r.words.replace(/reference$/, ''))
    expect(words).toEqual(p.groups.flatMap((g) => g.runs.map((r) => r.label)))
  })
  it('the swatch of every ticked row is its line’s colour, from the chart’s series; an unticked row has none (D24, Codex 16)', () => {
    const p = pickOf(settingsOf(picksLink('six runs across four hardware').new))
    const ids = identitiesOf(p)
    const rows = rowsOf(draw(p))
    const ticked = new Set(p.ticked.map((r) => r.id))
    expect(rows.filter((r) => ticked.has(r.run ?? '')).length).toBe(p.ticked.length)
    for (const r of rows) expect([r.run, r.swatch], r.run).toEqual([r.run, ticked.has(r.run ?? '') ? swatchColor(ids.get(r.run ?? '')!) : undefined])
  })
  it('a ticked run the chart has not drawn yet (its file on its way) has no swatch yet', () => {
    const p = pickOf(on(RNGD4, RTX2))
    const rows = rowsOf(renderToStaticMarkup(<RunList pick={p} identities={new Map()} exactHref="#" {...NOOP} />))
    expect(rows.every((r) => r.swatch === undefined)).toBe(true)
  })
  it('"reference" as plain words on the reference run’s row only, describing its checkbox', () => {
    const p = pickOf({ ...on(RNGD4, H100, RTX2), vs: RTX2 })
    const html = draw(p)
    const rows = rowsOf(html)
    expect(rows.filter((r) => r.words.endsWith('reference')).map((r) => r.run)).toEqual([RTX2])
    expect(boxes(html).filter((x) => x.describedBy === 'reference').length).toBe(1)
    expect(html).not.toMatch(/data-slot="badge"/)
  })
  it('"Newest only" is the kit’s Switch, on unless the address says off, named by its label', () => {
    const onHtml = draw(pickOf(on(RNGD4, RTX2)))
    expect(onHtml).toMatch(/role="switch"[^>]*aria-checked="true"|aria-checked="true"[^>]*role="switch"/)
    const off = draw(pickOf({ ...on(RNGD4, RTX2), newest: 'off' }))
    expect(off).toMatch(/role="switch"[^>]*aria-checked="false"|aria-checked="false"[^>]*role="switch"/)
    const id = /<button [^>]*role="switch"[^>]*id="([^"]+)"|<button [^>]*id="([^"]+)"[^>]*role="switch"/.exec(off)?.slice(1).find(Boolean)
    expect(new RegExp(`<label [^>]*for="${id}"[^>]*>Newest only</label>`).test(off)).toBe(true)
  })
  it('the reference select: None and every ticked run but the lead, named as the chart’s lines, apart; the line under it', () => {
    const p = pickOf({ ...on(RNGD2, RNGD4, H100, RTX2), vs: RTX2 })
    const html = draw(p)
    const names = tickedNames(p)
    expect(kit.items.map((i) => [i.value, i.textValue])).toEqual([
      ['none', 'None'],
      ...p.referenceChoices.map((r) => [r.id, names.get(r.id)]),
    ])
    expect(p.referenceChoices.map((r) => r.id)).toEqual([RNGD4, H100, RTX2])
    expect(new Set(kit.items.map((i) => i.textValue)).size).toBe(kit.items.length)
    expect(html).toMatch(/<label [^>]*for="[^"]+"[^>]*>Reference run<\/label>/)
    expect(unescape(html)).toContain('The multiple is read from RNGD ×2 · 2026.3.0.')
  })
  it('with no RNGD run ticked the select is disabled and says why', () => {
    const html = draw(pickOf(on(H100, RTX2)))
    expect(html).toMatch(/<button [^>]*data-slot="select-trigger"[^>]*disabled=""|<button [^>]*disabled=""[^>]*data-slot="select-trigger"/)
    expect(html).toContain('No RNGD run is ticked, so there is no multiple.')
  })
  it('"Copy link to these exact runs" is an outline button under the list; off with nothing ticked', () => {
    const html = draw(pickOf(on(RNGD4, RTX2)))
    const button = /<button [^>]*>Copy link to these exact runs<\/button>/.exec(html)?.[0] ?? ''
    expect(button).toContain('data-variant="outline"')
    expect(button).not.toContain('disabled=""')
    expect(html.indexOf('Copy link to these exact runs')).toBeGreaterThan(html.lastIndexOf('data-run='))
    expect(/<button [^>]*>Copy link to these exact runs<\/button>/.exec(draw(pickOf(on())))?.[0]).toContain('disabled=""')
  })
  it('reports a tick and an untick with the run, a reference (None as ""), and "Newest only"', () => {
    const onTick = vi.fn()
    const onReference = vi.fn()
    const onNewestOnly = vi.fn()
    const p = pickOf({ ...on(RNGD4, H100, RTX2), vs: RTX2 })
    const html = draw(p, { onTick, onReference, onNewestOnly })
    const b = boxes(html)
    const names = rowNames(p)
    const idOf = (run: string) => b.find((x) => x.name === names.get(run))?.id ?? ''
    kit.checks.get(idOf(RTX2))!(false)
    kit.checks.get(idOf(RNGD4_LAYOUT))!(true)
    expect(onTick.mock.calls).toEqual([[RTX2, false], [RNGD4_LAYOUT, true]])
    // The choices are H100 then RTX PRO 6000: the second, not the first, is reported as picked (Codex 14).
    kit.selects[0]!(RTX2)
    kit.selects[0]!(H100)
    kit.selects[0]!('none')
    kit.selects[0]!(RNGD4)
    expect(onReference.mock.calls).toEqual([[RTX2], [H100], ['']])
    kit.switches[0]!(false)
    expect(onNewestOnly.mock.calls).toEqual([[false]])
  })
})

describe('GoneRuns (D43)', () => {
  it('nothing when every ticked run is drawn', () => {
    expect(renderToStaticMarkup(<GoneRuns asked={2} gone={[]} />)).toBe('')
  })
  it('a warning: how many are not drawn, then each ID as code with why', () => {
    const html = renderToStaticMarkup(<GoneRuns asked={3} gone={[{ id: STALE, why: 'not-on-site' }, { id: 'x--y', why: 'not-this-model-task-shape' }]} />)
    expect(html).toMatch(/data-variant="warning"/)
    expect(html).toContain(goneTitle(3, 2))
    expect(html).toMatch(new RegExp(`<code data-slot="code" class="ui-code[^"]*">${STALE}</code>`))
    expect(unescape(html.replace(/<[^>]+>/g, ''))).toContain(`${STALE}: not on this site`)
    expect(unescape(html.replace(/<[^>]+>/g, ''))).toContain('x--y: not a run of this model, task and shape')
  })
})

// Slice 8 task 2 (D154): without onReference (Embedding and Rerank) the Reference run field and its line are not
// drawn; the rest is as drawn with it.
describe('RunList with no Reference run', () => {
  it('no Reference run field, no line under it; the heading, Newest only, the groups and the copy button as with it', () => {
    const p = pickOf(PICKS)
    const { onReference: _, ...rest } = NOOP
    const html = renderToStaticMarkup(<RunList pick={p} identities={identitiesOf(p)} exactHref="#explorer?x=1" {...rest} />)
    expect(html).not.toContain('Reference run')
    expect(html).not.toContain('-ref-note')
    expect(boxes(html)).toEqual(boxes(draw(p)))
    expect(html).toContain('Newest only')
    expect(html).toContain('Copy link to these exact runs')
  })
})

// Embedding and Rerank, a chart that mixes runs sent at a set rate with runs sent without one (23 Dec).
describe('RunList with a run the chart leaves out', () => {
  it('its row says why under the name, described by it, with no swatch; one left out elsewhere keeps an empty line; the others have none', () => {
    const p = pickOf(PICKS)
    const [first, second, ...rest] = p.ticked.map((r) => r.id)
    const reason = 'Not drawn, tested differently'
    const html = draw(p, { undrawn: { reason, now: new Set([first as string]), ever: new Set([first as string, second as string]) } })
    const row = (id: string) => html.split('data-run="').find((x) => x.startsWith(`${id}"`)) ?? ''
    const line = (id: string) => /<span class="run-list-reason"[^>]*>(.*?)<\/span>/.exec(row(id))
    expect(line(first as string)?.[1]).toBe(reason)
    const reasonId = / id="([^"]+)"/.exec(line(first as string)?.[0] ?? '')?.[1]
    expect(/aria-describedby="([^"]*)"/.exec(row(first as string))?.[1]?.split(' ')).toContain(reasonId)
    expect(line(second as string)?.[1]).toMatch(/^(\u00a0|&nbsp;|&#xa0;)$/)
    for (const id of rest) expect(line(id)).toBeNull()
    const swatches = (s: string) => s.split('series-swatch').length
    const plain = draw(p).split('data-run="').find((x) => x.startsWith(`${first}"`)) ?? ''
    expect(swatches(row(first as string))).toBeLessThan(swatches(plain))
    expect(row(second as string)).not.toContain('data-undrawn')
  })
})
