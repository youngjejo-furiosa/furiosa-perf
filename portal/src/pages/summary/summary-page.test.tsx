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

// RNGD vs GPU in its layout of 24 Dec (layout plan, task 4): the band under the title (Scenario, Compare), then one card:
// its bar (Metric, the SLO, server power, the method note), the model search, and the ranked bars for the three at-SLO
// metrics, or for a per-batch metric the list beside the picked model's chart; one footer. D101's states, and the facts
// blob (D105).

const scenario = (settings: Record<string, string> = {}): SummaryScenario => resolveSummary(INDEX, SITE_FEATURED, readSummary(settings), settings)
const ready = (settings: Record<string, string> = {}): Loadable<SummaryScenario> => ({ state: 'ready', value: scenario(settings) })
const filesOf = (s: SummaryScenario): Loadable<ReadonlyMap<string, LoadedRun>> => ({ state: 'ready', value: new Map(s.toLoad.map((id) => [id, sampleFile(id)])) })
const draw = (settings: Record<string, string> = {}, runs?: Loadable<ReadonlyMap<string, LoadedRun>>) => {
  const state = ready(settings)
  return renderToStaticMarkup(<SummaryView state={state} runs={runs ?? filesOf(scenario(settings))} settings={settings} />)
}
const unHtml = (x: string) => x.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const text = (html: string) => unHtml(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
const facts = (html: string) => JSON.parse(unHtml(/data-facts="([^"]*)"/.exec(html)?.[1] ?? 'null'))
const h2s = (html: string) => [...html.matchAll(/<h2\b[^>]*>(.*?)<\/h2>/g)].map((m) => text(m[1] ?? ''))
const labels = (html: string) => [...html.matchAll(/<label\b[^>]*>(.*?)<\/label>/g)].map((m) => text(m[1] ?? ''))
const main = (html: string) => /<div class="portal-main-body">([\s\S]*)$/.exec(html)?.[1] ?? ''
// The search row and the line under it, and what the panel draws after them.
const searchOf = (html: string) => /<div class="model-search" data-model-search[\s\S]*?<\/p><\/div>/.exec(main(html))?.[0] ?? ''
const under = (html: string) => main(html).split('data-model-count')[1] ?? ''
const line = (html: string) => text(/<p class="model-search-count"[^>]*>([\s\S]*?)<\/p>/.exec(html)?.[1] ?? 'none')
const LOADING: Loadable<never> = { state: 'loading' }
const barOf = (html: string) => /<div class="panel-bar">([\s\S]*?)<div[^>]*class="ui-card-content/.exec(main(html))?.[1] ?? ''
// The chips drawn in a bar, each with its words and whether it is pressed.
// The selects drawn in a part of the page: their spoken names, and the places kept for those not drawn.
const selects = (html: string) => [...html.matchAll(/<button\b[^>]*role="combobox"[^>]*>/g)].map((m) => unHtml(/aria-label="([^"]*)"/.exec(m[0])?.[1] ?? 'unnamed'))
const notDrawn = (html: string) => [...html.matchAll(/data-not-drawn="([^"]*)"/g)].map((m) => m[1])
const bandOf = (html: string) => html.split('portal-main-body')[0] ?? ''
const chips = (bar: string) => [...bar.matchAll(/<button\b([^>]*)>([^<]*)<\/button>/g)].filter((m) => /data-state="(on|off)"/.test(m[1] ?? '')).map((m) => [m[2], /data-state="on"/.test(m[1] ?? '') ? 'on' : 'off'])

describe('SummaryView: the band, and one card', () => {
  const html = draw()
  const s = scenario()
  const ranking = rank(s, new Map(s.toLoad.map((id) => [id, sampleFile(id)])))
  const words = panelWords(s, ranking)

  it('one level-1 title; the card\'s heading is the metric\'s title, not drawn, and names what is in it', () => {
    expect([...html.matchAll(/<h1\b[^>]*>([^<]*)<\/h1>/g)].map((m) => m[1])).toEqual(['RNGD vs GPU'])
    expect(h2s(html)).toEqual([text(joinUnits(words.title))])
    expect(html).toMatch(/<h2\b[^>]*class="[^"]*hidden-text/)
    // "≥ 20 tok/s" held together (portal-orch, task 7): a no-break space after the mark, the unit joined.
    expect(html).toContain('every user at ≥\u00A020\u202Ftok/s')
    // No rules inside a card (layout B2).
    expect(html).not.toContain('ui-separator')
  })
  it('the band: Scenario (Task, Shape), then Compare (furiosa-llm, GPU, vLLM, Devices), each label inside its select and its name said once', () => {
    const band = bandOf(html)
    expect([...band.matchAll(/class="setup-band-title"[^>]*>([^<]*)</g)].map((m) => m[1])).toEqual(['Scenario', 'Compare'])
    expect(selects(band)).toEqual(['Task', 'Shape (ISL / OSL)', 'furiosa-llm', 'GPU', 'vLLM', 'Devices'])
    expect([...band.matchAll(/<span aria-hidden="true" class="labelled-select-label">([^<]*)</g)].map((m) => m[1])).toEqual(['Task', 'Shape', 'furiosa-llm', 'GPU', 'vLLM', 'Devices'])
    expect(notDrawn(band)).toEqual([])
  })
  it('the bar, a toolbar first in the card: Metric, the SLO, server power, and "How this is calculated" at its end', () => {
    const bar = barOf(html)
    expect(bar).toMatch(/role="toolbar"/)
    expect(bar).toMatch(/aria-label="View controls"/)
    expect(selects(bar)).toEqual(['Metric'])
    // The rest are the fields of server power's closed panel, by the hardware's name.
    expect(labels(bar)).toEqual(['SLO', 'RNGD', 'RTX PRO 6000'])
    expect(bar).toContain('data-control="power"')
    expect(text(bar).replaceAll('\u202F', ' ')).toMatch(/tok\/s per user Server power .*RNGD 3 kW, GPU 6.5 kW .*How this is calculated /)
    expect(notDrawn(bar)).toEqual([])
  })
  it('the search, Featured or All beside it and the count under them, after the bar and before the result; an old Top N link is on Featured', () => {
    expect(main(html).indexOf('How this is calculated')).toBeLessThan(main(html).indexOf('data-model-search'))
    expect(main(html).indexOf('data-model-count')).toBeLessThan(main(html).indexOf('<table'))
    expect(searchOf(html)).toContain('aria-label="Search models"')
    expect(chips(searchOf(html))).toEqual([['Featured', 'on'], ['All', 'off']])
    // Of every row All shows, the two with no multiple included.
    expect(line(html)).toBe(`${ranking?.rows.length} of ${ranking?.total} models`)
    for (const show of ['10', '010', '1e1', '20', '50', 'nope']) {
      expect(chips(searchOf(draw({ show }))), show).toEqual([['Featured', 'on'], ['All', 'off']])
      expect(line(draw({ show })), show).toBe(line(html))
    }
    const all = draw({ show: 'all' })
    expect(chips(searchOf(all))).toEqual([['Featured', 'off'], ['All', 'on']])
    expect(line(all)).toBe(`${ranking?.total} models, 2 unranked`)
    for (const h of [html, all]) expect(main(h)).not.toContain('card-description')
  })
  it('with no featured list (Embedding): the search without the switch', () => {
    const embedding = draw({ task: 'embedding' })
    expect(searchOf(embedding)).toContain('aria-label="Search models"')
    expect(chips(searchOf(embedding))).toEqual([])
    expect(line(embedding)).toMatch(/^\d+ models?$/)
  })
  it('what the list is ordered by, in words, under the count on both views', () => {
    for (const h of [html, draw({ metric: 'tps' })]) expect(text(/data-model-order[^>]*>([^<]*)</.exec(h)?.[0]?.replace(/^[^>]*>/, '') ?? '')).toContain("Ranked by RNGD's multiple")
  })
  it('a search: the rows that match, "more in All", and nothing under the line where none does', () => {
    const names = (h: string) => facts(h).rows.map((r: { model: string }) => r.model)
    const word = (ranking?.rows[0]?.model ?? '').toUpperCase()
    const one = draw({ q: word })
    expect(names(one)).toContain(ranking?.rows[0]?.model)
    expect(names(one).length).toBeLessThan(ranking?.rows.length ?? 0)
    // A ranked model that isn't featured.
    const other = ranking?.ranked.find((r) => r.ratio !== null && !ranking.rows.some((x) => x.model === r.model))?.model ?? ''
    expect(line(draw({ q: other }))).toBe('No featured model matches, 1 more in All')
    expect(names(draw({ q: other, show: 'all' }))).toContain(other)
    for (const settings of [{ q: 'zzz' }, { q: 'zzz', show: 'all' }, { q: 'zzz', metric: 'tps' }] as Record<string, string>[]) {
      const none = draw(settings)
      expect(line(none)).toBe('No model matches')
      expect(searchOf(none)).toContain('value="zzz"')
      expect(under(none)).not.toMatch(/<table|data-slot="bar-chart"|data-summary-empty|ui-spinner/)
    }
  })
  it('the footer under the result: the scenario in a sentence, its numbers joined to their units', () => {
    const caption = /<div class="panel-caption"[^>]*>([\s\S]*?)<\/div>/.exec(html)?.[1] ?? ''
    expect(text(caption)).toBe(text(joinUnits(words.caption)))
    expect(caption).toContain('3 kW')
  })
  it('the body is the ranked bars: a table named by the title, one row per row shown', () => {
    const table = /<table\b[^>]*>[\s\S]*<\/table>/.exec(main(html))?.[0] ?? ''
    expect(table).toMatch(/aria-label="Throughput per kW, every user at ≥ 20 tok\/s"/)
    expect([...table.matchAll(/<tr\b/g)].length).toBe((ranking?.rows.length ?? 0) + 1)
    expect(text(main(html))).not.toContain('models ranked')
    expect((ranking?.rows.length ?? 0) < (ranking?.total ?? 0)).toBe(true)
    expect(text(main(html))).not.toMatch(/Show all|\bmore\b/)
  })
  it('a per-batch metric: the list, best first, then the picked model\'s chart; no ranked table', () => {
    const settings = { metric: 'tps', show: 'all' }
    const tps = draw(settings)
    const s = scenario(settings)
    const loaded = new Map(s.toLoad.map((id) => [id, sampleFile(id)]))
    const r = rank(s, loaded)
    const body = perBatchBody(s, r, loaded)
    expect(main(tps)).not.toContain('<table')
    expect(text(main(tps))).not.toContain('models ranked')
    // One button per row shown, the first pressed and the list's one tab stop; the list and the switch have two names.
    const list = /<div role="group" aria-label="Ranked models"[\s\S]*?<section/.exec(main(tps))?.[0] ?? ''
    const rows = [...list.matchAll(/<button\b[^>]*>/g)].map((m) => m[0])
    expect(rows.length).toBe(r?.rows.length)
    expect(rows.filter((b) => b.includes('aria-pressed="true"'))).toEqual([rows[0]])
    expect(rows.filter((b) => b.includes('tabindex="0"'))).toEqual([rows[0]])
    expect(tps).toMatch(/aria-label="Models"/)
    // A row's spoken name parts the model from its multiple; a model with none says so.
    expect(rows.map((b) => unHtml(/aria-label="([^"]*)"/.exec(b)?.[1] ?? ''))).toEqual(r?.rows.map((x) => `${x.model}: ${x.figure ?? 'no multiple'}`))
    // Then the picked model's chart under its level-3 heading, with no comparison line: the legend has it.
    const at = (what: string) => main(tps).indexOf(what)
    expect(at('Ranked models')).toBeLessThan(at('<h3'))
    expect(at('<h3')).toBeLessThan(at('data-slot="bar-chart"'))
    expect(main(tps)).not.toContain('batch-bars-comparison')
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

describe('a setting that does nothing is not drawn, and its place is kept (A3; Codex on the plan, #3 and #16)', () => {
  const drawn = (settings: Record<string, string>) => {
    const bar = barOf(draw(settings))
    return { slo: labels(bar).includes('SLO'), power: bar.includes('data-control="power"'), rack: /rack/.test(/class="power-control-face">([^<]*)</.exec(bar)?.[1] ?? ''), kept: notDrawn(bar) }
  }
  it('each kind of metric, with the counts as RNGD\'s and at each side\'s best', () => {
    expect(drawn({ metric: 'tpkw' })).toEqual({ slo: true, power: true, rack: false, kept: [] })
    expect(drawn({ metric: 'rack' })).toEqual({ slo: true, power: true, rack: true, kept: [] })
    expect(drawn({ metric: 'users' })).toEqual({ slo: true, power: false, rack: false, kept: ['power'] })
    expect(drawn({ metric: 'tps' })).toEqual({ slo: false, power: false, rack: false, kept: ['slo', 'power'] })
    expect(drawn({ metric: 'tps', dev: 'best' })).toEqual({ slo: true, power: false, rack: false, kept: ['power'] })
  })
  it('server power is said with the GPU\'s name, and a changed figure shows on it', () => {
    const said = unHtml(/aria-label="(Server power[^"]*)"/.exec(draw({ kw_rtx: '8' }))?.[1] ?? '').replaceAll('\u202F', ' ')
    expect(said).toBe('Server power, RNGD: 3 kW, RTX PRO 6000: 8 kW')
  })
})

describe('the lines under a picked model\'s chart, in one order', () => {
  const foot = (html: string) => [...(/data-summary-caption="">([\s\S]*?)<\/div>/.exec(html)?.[1] ?? '').matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) => text(m[1] ?? ''))
  it('the count the GPU lacks, then the scenario', () => {
    const settings = { metric: 'tps', show: 'all' }
    const s = scenario(settings)
    const loaded = new Map(s.toLoad.map((id) => [id, sampleFile(id)]))
    const rows = rank(s, loaded)?.rows ?? []
    const [lacks, has] = [rows.find((r) => r.rngd.n !== r.gpu.n), rows.find((r) => r.rngd.n === r.gpu.n)]
    const of = (pick: string | undefined) => foot(draw({ ...settings, pick: pick ?? '' }))
    expect(of(lacks?.model)).toEqual([`RTX PRO 6000 has no ×${lacks?.rngd.n} run for this model with these settings; ×${lacks?.gpu.n} is shown.`, expect.stringMatching(/^Text, 1024 input and 1024 output tokens\./)])
    expect(of(has?.model)).toEqual([expect.stringMatching(/^Text, 1024 input/)])
    expect(facts(draw({ ...settings, pick: lacks?.model ?? '' })).perBatch.notes.missing).toMatch(/^RTX PRO 6000 has no/)
  })
})

describe("D101's states", () => {
  it('index loading or failed: the title and the shared line, no band', () => {
    const loading = renderToStaticMarkup(<SummaryView state={LOADING} runs={LOADING} settings={{}} />)
    expect(text(loading)).toContain('Loading…')
    expect(loading).not.toContain('Compare')
    const failed = renderToStaticMarkup(<SummaryView state={{ state: 'failed', message: 'nope' }} runs={LOADING} settings={{}} />)
    expect(text(failed)).toContain('Could not load the data: nope')
  })
  it('run files loading: the band, and the card with its bar and the kit\'s spinner; no result drawn', () => {
    const html = draw({}, LOADING)
    expect(selects(bandOf(html))).toHaveLength(6)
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
    // Nothing is ranked: the line that says by what keeps its place and says nothing; it is said while the runs load.
    expect(html).toMatch(/data-model-order=""><\/div>/)
    expect(draw({}, LOADING)).toMatch(/data-model-order="">Ranked by RNGD&#x27;s multiple</)
  })
  it('no RNGD platform at the shape: the band stays, with the place of the select that has nothing to choose; the card keeps its bar and says so, with nothing to search', () => {
    const settings = { task: 'embedding', scen: '256/0#4' }
    const html = draw(settings, LOADING)
    expect(selects(bandOf(html))).toEqual(['Task', 'Shape (ISL, texts per request)', 'GPU', 'vLLM', 'Devices'])
    expect(notDrawn(bandOf(html))).toEqual(['rngd'])
    expect(selects(main(html))).toEqual(['Metric'])
    expect(notDrawn(main(html))).toEqual(['slo', 'power', 'note', 'q show'])
    expect(searchOf(html)).toBe('')
    expect(text(main(html))).toContain('No RNGD results for this task and shape.')
    // Nothing is compared: no method note and no caption.
    expect(main(html)).not.toContain('data-method-note')
    expect(main(html)).not.toContain('panel-caption')
    expect(facts(html).state).toBe('no-results')
  })
  it('nothing ranked: the card says so, with nothing to search or switch, whose place is kept (Codex on task 3, #5)', () => {
    const html = draw({ gpu: 'hw:MI300X' })
    expect(searchOf(html)).toBe('')
    expect(notDrawn(main(html))).toEqual(['q show'])
    // While its files load the page can't tell yet, so both are there.
    expect(searchOf(draw({ gpu: 'hw:MI300X' }, LOADING))).toContain('Search models')
    expect(text(main(html))).toContain('no model has a result for both RNGD and MI300X at 20 tok/s per user.')
    expect(text(main(html))).not.toContain('models ranked')
    expect(main(html)).not.toContain('<table')
  })
  it('featured, none of them ranked: the count, the way to All in it, and the line that says why (Codex #14)', () => {
    const html = draw({ gpu: 'hw:MI300X', metric: 'tps' })
    expect(text(under(html))).toContain('no featured model has a result for both RNGD and MI300X.')
    expect(line(html)).toBe('0 of 1 model, 1 more in All')
    expect(facts(html).list).toEqual({ q: '', count: '0 of 1 model', inAll: { count: 1, text: '1 more in All' }, empty: 'no-featured' })
  })
  it('run files loading: the search row as it will be, what was typed in it, and the count\'s line kept, blank', () => {
    const html = draw({ q: 'qwen' }, LOADING)
    expect(searchOf(html)).toContain('value="qwen"')
    expect(chips(searchOf(html))).toEqual([['Featured', 'on'], ['All', 'off']])
    expect(line(html)).toBe('')
    expect(facts(html).list).toBeNull()
  })
})
