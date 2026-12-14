import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Loadable, LoadedRun } from '../../data/types'
import { joinUnits } from '../../domain/format'
import { rank } from '../../domain/summary/rank'
import { readSummary, resolveSummary, type SummaryScenario } from '../../domain/summary/state'
import { INDEX, SITE_FEATURED, sampleFile } from '../../domain/summary/summary.testing'
import { panelWords } from '../../domain/summary/words'
import { perBatchBody } from '../../domain/summary/page'
import { SummaryView } from './summary-page'

// RNGD vs GPU (slice 5 task 6), in layout B2: the column's two raised cards (Compare, Scenario), the result panel with
// Metric on its bar, the metric's title and the method note in its head, the caption under the result, D101's states,
// and the facts blob (D105). Task 7: Show on the bar beside Metric; the ranked bars for the three at-SLO metrics, with
// the "more" button under them; the server power fold is Explorer's folded card. Task 8: for a per-batch metric, the
// model tiles and the picked model's chart, then "more"; the fold titled "Server power".

const scenario = (settings: Record<string, string> = {}): SummaryScenario => resolveSummary(INDEX, SITE_FEATURED, readSummary(settings), settings)
const ready = (settings: Record<string, string> = {}): Loadable<SummaryScenario> => ({ state: 'ready', value: scenario(settings) })
const filesOf = (s: SummaryScenario): Loadable<ReadonlyMap<string, LoadedRun>> => ({ state: 'ready', value: new Map(s.toLoad.map((id) => [id, sampleFile(id)])) })
const draw = (settings: Record<string, string> = {}, runs?: Loadable<ReadonlyMap<string, LoadedRun>>, powerChoice?: boolean) => {
  const state = ready(settings)
  return renderToStaticMarkup(<SummaryView state={state} runs={runs ?? filesOf(scenario(settings))} settings={settings} powerChoice={powerChoice} />)
}
const unHtml = (x: string) => x.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const text = (html: string) => unHtml(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
const facts = (html: string) => JSON.parse(unHtml(/data-facts="([^"]*)"/.exec(html)?.[1] ?? 'null'))
const h2s = (html: string) => [...html.matchAll(/<h2\b[^>]*>(.*?)<\/h2>/g)].map((m) => text(m[1] ?? ''))
const labels = (html: string) => [...html.matchAll(/<label\b[^>]*>(.*?)<\/label>/g)].map((m) => text(m[1] ?? ''))
const main = (html: string) => /<div class="side-page-main">([\s\S]*)$/.exec(html)?.[1] ?? ''
const LOADING: Loadable<never> = { state: 'loading' }

describe('SummaryView: the page in layout B2', () => {
  const html = draw()
  const s = scenario()
  const ranking = rank(s, new Map(s.toLoad.map((id) => [id, sampleFile(id)])))
  const words = panelWords(s, ranking)

  it('one level-1 title, the column cards (Compare, Scenario, server power folded), then the panel titled by the metric', () => {
    expect([...html.matchAll(/<h1\b[^>]*>([^<]*)<\/h1>/g)].map((m) => m[1])).toEqual(['RNGD vs GPU'])
    expect(h2s(html)).toEqual(['Compare', 'Scenario', 'Server power', text(joinUnits(words.title))])
    // "≥ 20 tok/s" held together (portal-orch, task 7): a no-break space after the mark, the unit joined.
    expect(html).toContain('every user at ≥\u00A020\u202Ftok/s')
    // No rules inside a card (layout B2).
    expect(html).not.toContain('ui-separator')
  })
  it('the column holds what is compared: RNGD, Compare with, Devices; Task, Shape, the SLO; then server power', () => {
    const column = html.split('<div class="side-page-main">')[0] ?? ''
    // The last two are the server power fields, inside the closed fold (drawn inert until it opens).
    expect(labels(column)).toEqual(['RNGD', 'Compare with', 'Devices', 'Task', 'Shape · ISL / OSL', 'SLO · tok/s per user', 'RNGD', 'RTX PRO 6000'])
  })
  it('Metric and Show are on the panel\'s bar, a toolbar first in the panel', () => {
    const bar = /<div class="panel-bar">([\s\S]*?)<\/div><div[^>]*class="ui-card-header/.exec(main(html))?.[1] ?? ''
    expect(bar).toMatch(/role="toolbar"/)
    expect(bar).toMatch(/aria-label="View controls"/)
    expect(labels(bar)).toEqual(['Metric', 'Show'])
    expect(text(bar)).toContain('Featured models')
  })
  it('the head: the title and "How this is calculated", closed; the caption under the result, its numbers joined to their units', () => {
    expect(text(main(html))).toContain('How this is calculated')
    const caption = /<div class="panel-caption"[^>]*>([\s\S]*?)<\/div>/.exec(html)?.[1] ?? ''
    expect(text(caption)).toBe(text(joinUnits(words.caption)))
    expect(caption).toContain('3 kW')
  })
  it('the body is the ranked bars: a table named by the title, one row per row shown, then the "more" button', () => {
    const table = /<table\b[^>]*>[\s\S]*<\/table>/.exec(main(html))?.[0] ?? ''
    expect(table).toMatch(/aria-label="Throughput per kW, every user at ≥ 20 tok\/s"/)
    expect([...table.matchAll(/<tr\b/g)].length).toBe((ranking?.rows.length ?? 0) + 1)
    expect(text(main(html))).not.toContain('models ranked')
    expect(text(main(html))).toContain(ranking?.more?.text)
  })
  it('a per-batch metric (task 8): the model tiles, the picked model\'s chart, then "more"; no ranked table', () => {
    const settings = { metric: 'tps' }
    const tps = draw(settings)
    const s = scenario(settings)
    const loaded = new Map(s.toLoad.map((id) => [id, sampleFile(id)]))
    const r = rank(s, loaded)
    const body = perBatchBody(s, r, loaded)
    expect(main(tps)).not.toContain('<table')
    expect(text(main(tps))).not.toContain('models ranked')
    // The tiles: one button per row shown, the first pressed.
    const group = /<div [^>]*role="group"[^>]*aria-label="Models"[\s\S]*?<\/div><\/button><\/div>/.exec(main(tps))?.[0] ?? ''
    expect([...group.matchAll(/<button /g)].length).toBe(r?.rows.length)
    expect([...group.matchAll(/aria-pressed="true"/g)].length).toBe(1)
    // Then the picked model's chart under its level-3 heading, then "more".
    const at = (what: string) => main(tps).indexOf(what)
    expect(at('role="group"')).toBeLessThan(at('<h3'))
    expect(at('<h3')).toBeLessThan(at('data-slot="bar-chart"'))
    expect(at('data-slot="bar-chart"')).toBeLessThan(at('summary-more'))
    expect(text(main(tps))).toContain(`${body?.pick} ${body?.bars.heading.comparison}`)
    expect(text(main(tps))).toContain(r?.more?.text)
    // The blob says what the chart is given.
    expect(facts(tps).perBatch.groups).toEqual(JSON.parse(JSON.stringify(body?.bars.groups)))
    expect(facts(tps).perBatch.pick).toBe(body?.pick)
  })
  it('the blob: ready, with the controls, the words and the rows shown', () => {
    const f = facts(html)
    expect(f.state).toBe('ready')
    expect(f.total).toBe(ranking?.total)
    expect(f.rows.map((r: { model: string }) => r.model)).toEqual(ranking?.rows.map((r) => r.model))
    expect(f.words.title).toBe(words.title)
    expect(f.controls.metric.value).toBe('tpkw')
  })
})

describe('controls come and go with the metric (D99)', () => {
  it('rack: SLO and Rack power; server power', () => {
    const html = draw({ metric: 'rack' })
    expect(labels(html)).toContain('Rack power · kW')
    expect(labels(html)).toContain('SLO · tok/s per user')
    expect(text(html)).toContain('Server power')
  })
  it('Output TPS: neither SLO, nor Rack power, nor server power', () => {
    const html = draw({ metric: 'tps' })
    expect(labels(html)).not.toContain('SLO · tok/s per user')
    expect(labels(html)).not.toContain('Rack power · kW')
    expect(text(html)).not.toContain('Server power')
  })
})

describe('the server power fold: Explorer\'s folded card (portal-orch, task 7)', () => {
  const open = (html: string) => /<button [^>]*aria-expanded="(true|false)"[^>]*>Server power/.exec(html)?.[1]
  it('closed at first; open by itself when a figure differs from its default; the reader\'s choice wins', () => {
    expect(open(draw())).toBe('false')
    expect(open(draw({ kw_rtx: '8' }))).toBe('true')
    expect(text(draw({ kw_rtx: '8' }))).not.toContain('RNGD 3 kW · RTX PRO 6000 8 kW')
    expect(open(draw({ kw_rtx: '8' }, undefined, false))).toBe('false')
    expect(text(draw({ kw_rtx: '8' }, undefined, false))).toContain('RNGD 3 kW · RTX PRO 6000 8 kW')
    expect(open(draw({}, undefined, true))).toBe('true')
  })
  it('its own card after Scenario, the trigger the title row in a level-2 heading, as Explorer\'s Power and cost', () => {
    const html = draw()
    const card = /<div data-slot="card"[^>]*control-groups-fold[\s\S]*$/.exec(html.split('<div class="side-page-main">')[0] ?? '')?.[0] ?? ''
    expect(card).toMatch(/<h2\b[^>]*><button [^>]*class="[^"]*control-groups-trigger/)
    expect(card).not.toContain('server-power-fold')
  })
  it('closed: one line, "kW" on each item, each item kept whole, describing the trigger', () => {
    const html = draw()
    const items = [...html.matchAll(/<span class="power-line-item">([^<]*)<\/span>/g)].map((m) => m[1])
    expect(items).toEqual(['RNGD 3\u202FkW', 'RTX PRO 6000 6.5\u202FkW'])
    const described = /<button [^>]*aria-describedby="([^"]+)"[^>]*>Server power/.exec(html)?.[1]
    expect(described && new RegExp(`id="${described}"`).test(html)).toBe(true)
  })
  it('open: the two fields, named by the trigger, no second legend', () => {
    const html = draw({}, undefined, true)
    const trigger = /<button [^>]*id="([^"]+)"[^>]*aria-expanded="true"[^>]*>Server power/.exec(html)?.[1] ?? /<button [^>]*aria-expanded="true"[^>]*id="([^"]+)"[^>]*>Server power/.exec(html)?.[1]
    expect(trigger).toBeTruthy()
    expect(html).toMatch(new RegExp(`<fieldset [^>]*aria-labelledby="${trigger}"`))
    expect(html).not.toContain('<legend')
  })
})

describe("D101's states", () => {
  it('index loading or failed: the title and the shared line, no column', () => {
    const loading = renderToStaticMarkup(<SummaryView state={LOADING} runs={LOADING} settings={{}} />)
    expect(text(loading)).toContain('Loading…')
    expect(loading).not.toContain('Compare')
    const failed = renderToStaticMarkup(<SummaryView state={{ state: 'failed', message: 'nope' }} runs={LOADING} settings={{}} />)
    expect(text(failed)).toContain('Could not load the data: nope')
  })
  it('run files loading: the column, and the panel with its bar and the kit\'s spinner; no result drawn', () => {
    const html = draw({}, LOADING)
    expect(h2s(html).slice(0, 2)).toEqual(['Compare', 'Scenario'])
    expect(html).toContain('role="toolbar"')
    expect(text(main(html))).toContain('Loading…')
    expect(text(main(html))).not.toContain('models ranked')
    expect(facts(html).state).toBe('loading')
    expect(facts(html).rows).toEqual([])
  })
  it('a run file failed: the shared failure line in the panel', () => {
    const html = draw({}, { state: 'failed', message: 'gone' })
    expect(text(main(html))).toContain('Could not load the data: gone')
    expect(facts(html).state).toBe('failed')
  })
  it('no RNGD platform at the shape: the column stays; the panel keeps its bar (Metric and Show, as the old column kept them) and says so', () => {
    const settings = { task: 'embedding', scen: '256/0#4' }
    const html = draw(settings, LOADING)
    expect(h2s(html).slice(0, 2)).toEqual(['Compare', 'Scenario'])
    expect(labels(main(html))).toEqual(['Metric', 'Show'])
    expect(text(main(html))).toContain('No RNGD results for this task.')
    // Nothing is compared: no method note and no caption.
    expect(text(main(html))).not.toContain('How this is calculated')
    expect(main(html)).not.toContain('panel-caption')
    expect(facts(html).state).toBe('no-results')
    // RNGD has nothing to choose: the select reads "None", disabled.
    expect(text(html)).toContain('None')
  })
  it('nothing ranked: the panel says so', () => {
    const html = draw({ gpu: 'hw:MI300X' })
    expect(text(main(html))).toContain('No RNGD points for this task and ISL/OSL.')
    expect(text(main(html))).not.toContain('models ranked')
    expect(main(html)).not.toContain('<table')
  })
  it('featured, none of them ranked: the line, and the "more" button under it (D101; Codex #17)', () => {
    const html = draw({ gpu: 'hw:MI300X', metric: 'tps' })
    expect(text(main(html))).toContain('No RNGD points for this task and ISL/OSL.')
    expect(text(main(html))).toMatch(/Show all 1 · 1 more/)
  })
})
