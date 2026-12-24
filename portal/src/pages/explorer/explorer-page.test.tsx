import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Featured, Loadable, LoadedRun, SiteIndex } from '../../data/types'
import sample from '../../data/samples/explorer-scenario.sample.json'
import { compareOf, countPatch, withSwaps, type CompareModel } from '../../domain/explorer/compare'
import { resolveShown } from '../../domain/explorer/shown'
import { readExplorer, resolveScenario, type ExplorerScenario } from '../../domain/explorer/state'
import { poolingView, readPooling, resolvePooling } from '../../domain/pooling/state'
import { powerFigures, serverPower } from '../../domain/server-power'
import { decodeRunFile } from '../../data/point'
import type { RunFile } from '../../data/types'
import POOL_INDEX from '../../data/samples/pooling-index.sample.json'
import POOL_FILES from '../../data/samples/pooling-runs.sample.json'
import runsSample from '../../data/samples/explorer-runs.sample.json'
import { createFakeWindow } from '../../settings/fake-window'
import { createSettingsStore } from '../../settings/store'
import { SettingsProvider } from '../../settings'
import { AppShell } from '../../shell/app-shell'
import { SidePage } from '../../shell/side-page'
import { CHANGES, DRAWER, DRAWER_MARK, drawerFocusTarget, drawerOf, explorerLoads, ExplorerView, GROUPS, isPlainClick, metricContext, runsToLoad, shownCopyText, swapNoteKey, withTextOnly } from './explorer-page'
import { createDataSource } from '../../data/source'
import { I_INDEX, IMAGE_LINKS, imageCtx, imageLink, imageLoaded, imageRun, imageRunFile, imageScenario } from '../../domain/explorer-image.testing'
import { textOnlyRuns, textOnlyToLoad } from '../../domain/explorer/image-text'
import { R_FEATURED, R_INDEX, R_LINKS, R_LOADED, releasesLink, settingsOf, CTX as R_CTX } from '../../domain/explorer-releases.testing'
import { P_LINKS, P_LOADED, picksLink } from '../../domain/explorer-picks.testing'
import { goneTitle, rowNames } from '../../domain/explorer/run-list'
import { shownChanges, shownPoints } from '../../domain/explorer/shown'
import { barRows } from '../../domain/explorer/metric-bar'
import { textOnlyRow } from './text-only-run'

const INDEX = sample.index as unknown as SiteIndex
const FEATURED = sample.featured as Featured
const scenario = (settings: Record<string, string>): Loadable<ExplorerScenario> => ({
  state: 'ready',
  value: resolveScenario(INDEX, FEATURED, readExplorer(settings), settings),
})
const NOOP = {
  onTask() {}, onModel() {}, onShape() {}, onSlo() {}, onView() {}, onShortcut() {}, onCount() {}, onY() {}, onX() {}, onPower() {}, onTable() {}, onSelect() {},
}
const NO_RUNS: Loadable<ReadonlyMap<string, LoadedRun>> = { state: 'ready', value: new Map() }
const CTX = { serverPower: serverPower({}), scale: 'measured' as const }
// What ExplorerPage hands the view besides the scenario: the Compare model, the runs drawn (D33) and the power
// figures of the address. `compare` given: that model (Best per side once scored), with the runs it draws.
const extras = (state: Loadable<ExplorerScenario>, settings: Record<string, string> = {}, given?: CompareModel) => {
  const compare = given ?? (state.state === 'ready' ? compareOf(INDEX, state.value, readExplorer(settings), undefined, CTX) : undefined)
  return {
    compare,
    shown: state.state === 'ready' ? resolveShown(INDEX, state.value, readExplorer(settings), compare) : undefined,
    power: powerFigures(settings),
    ctx: metricContext(settings, state.state === 'ready' ? state.value : undefined),
  }
}
const draw = (state: Loadable<ExplorerScenario>, runs: Loadable<ReadonlyMap<string, LoadedRun>> = NO_RUNS, settings: Record<string, string> = {}) =>
  renderToStaticMarkup(<ExplorerView state={state} runs={runs} {...extras(state, settings)} {...NOOP} />)
const ids = (xs: readonly { id: string }[]) => xs.map((x) => x.id)
// Embedding and Rerank (slice 8 task 2): what ExplorerPage hands the view, its pooling view and no Compare model.
const pooledOf = (settings: Record<string, string>) => {
  const p = resolvePooling(INDEX, readPooling(settings))
  if (p === undefined) throw new Error(`no pooling view for ${JSON.stringify(settings)}`)
  return poolingView(p, new Map())
}
const drawPooled = (settings: Record<string, string>, runs: Loadable<ReadonlyMap<string, LoadedRun>> = { state: 'loading' }) =>
  renderToStaticMarkup(
    <ExplorerView state={scenario(settings)} runs={runs} compare={undefined} shown={undefined} power={powerFigures(settings)} ctx={CTX} pooling={pooledOf(settings)} {...NOOP} />,
  )
// The words a line draws, with the narrow no-break space each number and its unit are joined by read as a space (B2
// task 6): these tests are about the words; 'a number and its unit are joined on the page' is about the space.
const words = (t: string) => t.replace(/\u202F/g, ' ')
// B2 task 7 (L10-L13): the basis lines as every export writes them, from the blob on the chart's host (line 2 with its
// multiple); and what the screen draws of them: line 1 under the chart's title ('1'), and under the chart the caption's
// two lines, what was compared ('compared') and line 3 ('3'). Read as words, or as markup (`drawnHtml`).
const unHtml = (x: string) => x.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const basisLine = (html: string, n: number) => {
  const raw = /data-basis-lines="([^"]*)"/.exec(html)?.[1]
  if (raw === undefined) return ''
  const lines = JSON.parse(unHtml(raw)) as { text: string }[][]
  return (lines[n - 1] ?? []).map((p) => p.text).join('')
}
const drawnHtml = (html: string, which: '1' | 'compared' | '3') =>
  (which === '1'
    ? /<span data-basis="1">(.*?)<\/span><\/div>/.exec(html)
    : which === 'compared'
      ? /<span data-caption="compared">(.*?)<\/span><\/p>/.exec(html)
      : /<span data-basis="3">(.*?)<\/span><\/p>/.exec(html))?.[1] ?? ''
const drawn = (html: string, which: '1' | 'compared' | '3') => words(unHtml(drawnHtml(html, which).replace(/<[^>]+>/g, '')))
const headings = (html: string) => html.match(/<h1\b/g)?.length ?? 0
const resolved = (html: string) => {
  const m = /data-resolved="([^"]*)"/.exec(html)
  return m ? JSON.parse((m[1] ?? '').replace(/&quot;/g, '"').replace(/&amp;/g, '&')) : null
}

describe('ExplorerView', () => {
  it('writes what it resolved as one blob for the comparison with the old page', () => {
    const html = draw(scenario({}))
    expect(html).toContain('>Explorer</h1>')
    expect(headings(html)).toBe(1)
    expect(resolved(html)).toMatchObject({
      task: 'text',
      model: 'gemma-4-31B-it-FP8-block',
      shape: '1024/1024',
      view: 'vs',
      x: 'tps_user',
      y: 'tps_kw',
      table: 'tps_kw',
      tableFollows: true,
      slo: 20,
      scale: 'measured',
    })
  })

  it('a Text model with no fixed-length shape: the old page\'s words in the main column, nothing left loading (Codex, task 11)', () => {
    // explorer.js:261: with no shape the old page says "No fixed-length generation results." for that model.
    const s = scenario({})
    if (s.state !== 'ready') throw new Error('not ready')
    const noShape: Loadable<ExplorerScenario> = { state: 'ready', value: { ...s.value, shape: undefined, shapes: [] } }
    const html = draw(noShape)
    const main = html.slice(html.indexOf('side-page-main'))
    expect(main).toContain('No fixed-length generation results.')
    expect(main).not.toMatch(/Loading/)
  })

  // Chart controls placement, option A (designer, 14 Dec): the Chart group left the column for the chart bar.
  it('the control column holds the two groups, always, in order; Model and scenario holds its controls', () => {
    for (const settings of [{}, { rackview: 'show' }, { y: 'ttft50' }] as Record<string, string>[]) {
      const html = draw(scenario(settings), NO_RUNS, settings)
      const column = html.slice(html.indexOf('side-page-column'), html.indexOf('side-page-main'))
      const titles = [...column.matchAll(/<h2\b[^>]*>(.*?)<\/h2>/g)].map((m) => (m[1] ?? '').replace(/<[^>]+>/g, ''))
      expect(titles).toEqual(['Model and scenario', 'Compare'])
      expect(GROUPS.map((g) => g.title)).toEqual(titles)
      for (const label of ['>Task<', '>Model<', '>Shape (ISL / OSL)<', '>SLO (tok/s per user)<']) expect(column).toContain(label)
    }
  })

  it('Compare holds its controls; no chart control and no power is left in the column', () => {
    const html = draw(scenario({ rackview: 'show' }), NO_RUNS, { rackview: 'show' })
    const column = html.slice(html.indexOf('side-page-column'), html.indexOf('side-page-main'))
    for (const label of ['vs RTX PRO 6000', 'Across releases', 'Pick runs…', '>Device counts<', '>RNGD<', '>RTX PRO 6000<']) expect(column, label).toContain(label)
    for (const label of ['>Metric<', '>X axis<', '>Y scale<', '>Rack chart<', 'Chart options', '>Scale<', 'Text-only run', '>Export<', 'Power and cost', 'Server power', 'Rack power', '>H100<'])
      expect(column, label).not.toContain(label)
  })

  it('the chart bar: first in the chart card, in its own box above its title, no rule under it; Metric, X axis, Y scale, Rack chart, then Server power (where it is used) and Export at the end (B2 L10; layout plan, task 1)', () => {
    for (const [y, second] of [['tps_kw', ['Server power', 'Export']], ['out', ['Export']]] as const) {
      const html = draw(scenario({ y }), NO_RUNS, { y })
      const main = html.slice(html.indexOf('side-page-main'))
      const from = main.indexOf('data-slot="card"')
      // The chart's card alone, up to the next card (Batches).
      const card = main.slice(from, main.indexOf('data-slot="card"', from + 1))
      // The bar's box is the card's first child and holds only the toolbar; the head follows it straight away.
      expect(card).toMatch(/^data-slot="card" class="ui-card" [^>]*><div class="panel-bar"><div [^>]*role="toolbar"/)
      const head = card.indexOf('<div data-slot="card-header"')
      expect(head).toBeGreaterThan(0)
      expect(card.slice(0, head)).toMatch(/<\/div><\/div>$/)
      const bar = card.slice(0, head)
      expect(bar).toMatch(/aria-label="Chart controls"/)
      expect(bar.match(/role="toolbar"/g)).toHaveLength(1)
      // No rule in the bar, between the bar and the head, or in the head (the menus' own separators, inside their
      // closed lists, are not rules on the card).
      expect(card.slice(0, card.indexOf('data-slot="card-content"'))).not.toMatch(/data-slot="separator"|role="separator"(?![^>]*dropdown-menu-separator)|<hr\b/)
      expect(head).toBeLessThan(card.indexOf('<h2'))
      // The closed popover's own fields are not on the bar.
      const face = bar.replace(/<div [^>]*data-slot="popover-content"[\s\S]*?(?=<div class="view-bar-end")/, '')
      const along = [...face.matchAll(/<label [^>]*>([^<]+)<\/label>|data-slot="dropdown-menu-trigger"[^>]*>([^<]+)<|<span class="power-control-label">([^<]+)</g)].map((m) => m[1] ?? m[2] ?? m[3])
      expect(along, y).toEqual(['Metric', 'X axis', 'Y scale', 'Rack chart', ...second])
      // Export is no longer at the right of the title's head.
      expect(card).not.toContain('card-action')
    }
  })

  it('every card in the main column is raised, the kit’s default Card, with a 16 px title, in every state (B2 L2, L4)', () => {
    const LOADED: Loadable<ReadonlyMap<string, LoadedRun>> = {
      state: 'ready',
      value: new Map(Object.entries(runsSample as unknown as Record<string, RunFile>).map(([id, f]) => [id, decodeRunFile(f)])),
    }
    const states: [string, string][] = [
      ['drawn', draw(scenario({}), LOADED)],
      ['run files loading', draw(scenario({}), { state: 'loading' })],
      ['a run file failed', draw(scenario({}), { state: 'failed', message: 'x: HTTP 503' })],
      ['custom Y, with the formula panel', draw(scenario({ y: 'custom' }), LOADED, { y: 'custom' })],
    ]
    for (const [name, html] of states) {
      const main = html.slice(html.indexOf('side-page-main'))
      const cards = [...main.matchAll(/data-slot="card" class="ui-card"[^>]*>/g)].map((m) => m[0])
      // The chart and Batches, and the formula panel while Y is custom.
      expect(cards.length, name).toBe(name.startsWith('custom') ? 3 : 2)
      for (const c of cards) expect(c, name).toContain('data-variant="default"')
      const titles = [...main.matchAll(/<h2 data-slot="heading" class="([^"]*)"/g)].map((m) => m[1])
      expect(titles.length, name).toBe(cards.length)
      for (const t of titles) expect(t, name).toBe('ui-heading ui-text-subhead')
    }
  })

  it('the text-only run: in Compare after the views on Image + text, its value shown; on Text not drawn at all', () => {
    const settings = { task: 'image-text', overlay: 'off' }
    const html = draw(scenario(settings), NO_RUNS, settings)
    const column = html.slice(html.indexOf('side-page-column'), html.indexOf('side-page-main'))
    const at = (s: string) => column.indexOf(s)
    expect(at('>Text-only run<')).toBeGreaterThan(at('Pick runs…'))
    expect(column).toMatch(/role="option"[^>]*aria-selected="true"[^>]*>(?:<[^>]+>)*Hide</)
    expect(html.match(/>Text-only run</g)).toHaveLength(1)
    expect(draw(scenario({}))).not.toContain('Text-only run')
  })

  // Layout plan, task 1: Server power is a button on the bar whose popover holds the figures the page uses.
  const barOf = (settings: Record<string, string>) => {
    const html = draw(scenario(settings), NO_RUNS, settings)
    const main = html.slice(html.indexOf('side-page-main'))
    return main.slice(main.indexOf('role="toolbar"'), main.indexOf('data-slot="card-header"'))
  }
  const said = (bar: string) => /aria-label="(Server power, [^"]*)"/.exec(bar)?.[1]
  it('Server power: the hardware drawn with the address\'s figures; the rack while its chart is on', () => {
    expect(said(barOf({ kw_rngd: '4', kw_h100: '9', rack: '20' }))).toBe('Server power, RNGD: 4\u202FkW, RTX PRO 6000: 6.5\u202FkW')
    const bar = barOf({ kw_rngd: '4', rack: '20', rackview: 'show' })
    expect(said(bar)).toBe('Server power, RNGD: 4\u202FkW, RTX PRO 6000: 6.5\u202FkW, rack: 20\u202FkW')
    const panel = bar.slice(bar.indexOf('data-slot="popover-content"'))
    expect([...panel.matchAll(/<label [^>]*>([^<]+)<\/label>/g)].map((m) => m[1])).toEqual(['RNGD', 'RTX PRO 6000', 'Rack power'])
    expect(panel).not.toContain('placeholder')
  })
  it('Server power is drawn only where the metric, the Batches metric or the rack chart uses it; Best per side and a custom Y do not', () => {
    for (const settings of [{}, { y: 'ttft50', table: 'tps_kw' }, { y: 'ttft50', rackview: 'show' }, { counts: 'best' }] as Record<string, string>[]) expect(said(barOf(settings)), JSON.stringify(settings)).toMatch(/^Server power, RNGD: 3\u202FkW/)
    for (const settings of [{ y: 'ttft50' }, { y: 'power', scale: '8card' }, { y: 'custom' }, { y: 'ttft50', counts: 'best' }, { y: 'out', kw_rngd: '9', rack: '20' }] as Record<string, string>[]) {
      expect(barOf(settings), JSON.stringify(settings)).not.toMatch(/Server power|Rack power/)
    }
  })
  it('Across releases lists RNGD alone; Pick runs… with nothing ticked draws no Server power', () => {
    expect(said(barOf({ view: 'releases' }))).toBe('Server power, RNGD: 3\u202FkW')
    expect(barOf({ view: 'runs', on: '' })).not.toContain('Server power')
  })

  it('the main column: the chart under its Y metric, with basis line 1 (what is shown) under the title (B2 L10), then Batches', () => {
    const main = draw(scenario({})).split('side-page-main')[1] ?? ''
    const titles = [...main.matchAll(/<h2 [^>]*>([^<]+)<\/h2>/g)].map((m) => m[1])
    expect(titles).toEqual(['Tokens per second (TPS) per kW', 'Batches'])
    expect(drawn(main, '1')).toBe('gemma-4-31B-it-FP8-block, Text, 1024/1024')
  })

  it('offers the tasks with runs as one row of chips, the shown one pressed, beside the not-rebuilt line', () => {
    const html = draw(scenario({ task: 'image-text' }))
    // The Task row: the chip group named by the "Task" label (Compare and Chart have chip rows of their own).
    const taskId = /<label [^>]*id="([^"]+)"[^>]*>Task<\/label>/.exec(html)?.[1]
    const row = new RegExp(`<div data-slot="toggle-group" role="radiogroup"[^>]*aria-labelledby="${taskId}"[^>]*>(.*?)</div>`).exec(html)?.[1] ?? ''
    expect(row.match(/role="radio"/g)?.length).toBe(4)
    expect(html).toMatch(/aria-checked="true"[^>]*>Image \+ text|>Image \+ text<\/button>/)
  })

  // Codex 21: the deferred-view message is one line in the page, not a second page head. Slice 8 task 2 builds the
  // last two tasks: no task says it is not rebuilt. Rewritten from "says a task not rebuilt yet in one line".
  it('no task says it is not rebuilt: Text, Pick runs…, Image + text, Embedding and Rerank are each drawn, under one title', () => {
    expect(draw(scenario({ view: 'runs' }))).not.toContain('is not rebuilt yet')
    const image = draw(scenario({ task: 'image-text' }))
    expect(image).not.toContain('is not rebuilt yet')
    expect(image.split('side-page-main')[1] ?? '').toMatch(/data-facts=/)
    for (const task of ['embedding', 'rerank']) {
      const html = drawPooled({ task })
      expect(html).not.toContain('is not rebuilt yet')
      expect(headings(html)).toBe(1)
      const [column = '', main = ''] = html.split('side-page-main')
      expect(main).toMatch(/data-pool-chart="(loading|ready)"/)
      expect(main).not.toMatch(/>Batches<\/h2>/)
      expect(column).toContain('>Model and scenario<')
    }
  })

  // Slice 8 task 2 (D151-D154, D168): Embedding and Rerank in Explorer's frame. Rewritten from "after the Task row's
  // lift, Embedding and Rerank still say they are not rebuilt and load nothing": they now load the runs ticked.
  it('Embedding and Rerank: their chip pressed, Request and Input length, the run list; no SLO, no view switch, no Power and cost; Text loads nothing', () => {
    for (const task of ['embedding', 'rerank'] as const) {
      const html = drawPooled({ task })
      const [column = ''] = html.split('side-page-main')
      expect(html.match(/role="radio"[^>]*aria-checked="true"[^>]*>[^<]*</g)?.some((m) => m.includes(task === 'embedding' ? '>Embedding<' : '>Rerank<'))).toBe(true)
      expect(column).toMatch(/data-control="batch"/)
      expect(column).toMatch(/data-control="len"/)
      expect(column).toContain('Runs for this model and shape')
      for (const gone of ['SLO', 'Shape (ISL / OSL)', 'vs RTX PRO 6000', 'Reference run', 'data-group="power"', 'Power and cost', 'Server power', 'Rack power']) expect(column).not.toContain(gone)
      for (const gone of ['>X axis<', '>Y scale<', '>Rack chart<']) expect(html).not.toContain(gone)
      const p = pooledOf({ task })
      expect(resolved(html)).toMatchObject({ task, drawn: ids(p.drawn), toLoad: p.toLoad, view: 'runs' })
      expect(p.toLoad.length).toBeGreaterThan(0)
    }
  })

  it('Embedding and Rerank: the head is the metric over "model, task, ISL, request"; nothing ticked says "No run ticked."', () => {
    const html = drawPooled({ task: 'embedding', len: '2048', batch: '16' })
    expect(html).toMatch(/<h2 [^>]*>Total TPS<\/h2>/)
    expect(drawnHtml(html, '1')).toBe('bge-m3, Embedding, ISL 2048, 16 texts / request')
    const none = drawPooled({ task: 'rerank', view: 'runs', on: '' })
    expect(none).toMatch(/data-pool-chart="none"/)
    expect(none.split('side-page-main')[1] ?? '').toContain('No run ticked.')
  })

  // Slice 8 task 3 (D156-D158): the chart, on the run files the site serves (pooling-runs.sample.json).
  describe('Embedding and Rerank’s chart', () => {
    const files = new Map(Object.entries(POOL_FILES.main as unknown as Record<string, RunFile>).map(([id, f]) => [id, decodeRunFile(f)]))
    const pool = (settings: Record<string, string>) => {
      const p = resolvePooling(POOL_INDEX.main as unknown as SiteIndex, readPooling(settings))
      if (!p) throw new Error('no pooling view')
      const v = poolingView(p, files)
      return { v, html: renderToStaticMarkup(<ExplorerView state={scenario(settings)} runs={{ state: 'ready', value: files }} compare={undefined} shown={undefined} power={powerFigures(settings)} ctx={CTX} pooling={v} {...NOOP} />) }
    }
    it('its blob, its note of three lines, its caption with a name for each run drawn', () => {
      const { v, html } = pool({ task: 'embedding', y: 'e2el50', eslo: '0.02' })
      const f = JSON.parse((/data-pool-chart="ready"[^>]*data-pool-facts="([^"]*)"/.exec(html)?.[1] ?? 'null').replace(/&quot;/g, '"'))
      expect(f.series.map((x: { run: string }) => x.run)).toEqual(ids(v.drawn))
      expect(f.limit).toMatchObject({ name: 'E2EL limit 0.02 s', value: 0.02 })
      expect(/<div class="method-note-body">(.*?)<\/div>/.exec(html)?.[1]?.match(/<span>/g)).toHaveLength(3)
      expect([...html.matchAll(/data-pool-run="([^"]*)"/g)].map((m) => m[1])).toEqual(ids(v.drawn))
      expect(html).toContain('Failed points are left off the lines.')
    })
    it('each ticked run’s swatch in the list has its line’s colour', () => {
      const { v, html } = pool({ task: 'embedding', model: 's5-embed' })
      const f = JSON.parse((/data-pool-chart="ready"[^>]*data-pool-facts="([^"]*)"/.exec(html)?.[1] ?? 'null').replace(/&quot;/g, '"'))
      const column = html.split('side-page-main')[0] ?? ''
      const keys = [...column.matchAll(/class="series-swatch"[^>]*style="background-color:([^"]*)"/g)].map((m) => m[1])
      expect(v.drawn.length).toBeGreaterThan(1)
      expect([...keys].sort()).toEqual(f.series.map((x: { color: string }) => x.color).sort())
    })
    // Slice 8 task 4 (D159): the card under it, in every state one card with its bar.
    const gridCard = (html: string) => html.split('data-second-card')[1] ?? ''
    it('the grid under it: the Run select naming the drawn runs by their swatches, the grid of the run `table` names, what its multiples compare', () => {
      const first = pool({ task: 'embedding' })
      const last = first.v.drawn[first.v.drawn.length - 1]?.id ?? ''
      const { v, html } = pool({ task: 'embedding', table: last, y: 'tok' })
      const f = JSON.parse((/data-grid-facts="([^"]*)"/.exec(html)?.[1] ?? 'null').replace(/&quot;/g, '"'))
      expect([f.run, f.y, f.rows.length]).toEqual([last, 'tok', v.lens.length])
      const bar = /aria-label="Grid controls".*?data-pool-grid/s.exec(html)?.[0] ?? ''
      expect([...bar.matchAll(/role="option"/g)]).toHaveLength(v.drawn.length)
      // Each option's swatch, and the closed select's own.
      expect([...bar.matchAll(/class="series-swatch"/g)]).toHaveLength(v.drawn.length + 1)
      expect(gridCard(html)).toMatch(/data-grid-note=""[^>]*>(?:<p>)?Each multiple is .+? over .+?\.</)
    })
    // Slice 8 task 8: a run that has no point at the request; a file still on its way.
    const SIX = new Map(Object.entries(POOL_FILES.six as unknown as Record<string, RunFile>).map(([id, f]) => [id, decodeRunFile(f)]))
    const six = (settings: Record<string, string>, only?: string) => {
      const p = resolvePooling(POOL_INDEX.six as unknown as SiteIndex, readPooling(settings))
      if (!p) throw new Error('no pooling view')
      const have = new Map([...SIX].filter(([id]) => only === undefined || id === only))
      return renderToStaticMarkup(<ExplorerView state={scenario(settings)} runs={{ state: 'ready', value: have }} refreshing={only !== undefined} compare={undefined} shown={undefined} power={powerFigures(settings)} ctx={CTX} pooling={poolingView(p, have)} {...NOOP} />)
    }
    it('a run never measured at the request: words in the grid’s place, no table, "Export CSV" off; the card’s bar as ever', () => {
      const run = (POOL_INDEX.six as unknown as SiteIndex).runs.find((r) => r.model === 's8-embed' && r.hw === 'RNGD' && r.n === 8)?.id ?? ''
      const html = six({ task: 'embedding', model: 's8-embed', batch: '16', view: 'runs', on: run })
      const card = gridCard(html)
      expect(card).toMatch(/data-pool-grid="unmeasured"[^>]*><p [^>]*>This run wasn(?:&#x27;|')t measured at 16 texts \/ request\.<\/p><\/div>/)
      expect(card).not.toContain('<table')
      expect(/<button[^>]*data-control="csv"[^>]*>/.exec(html)?.[0]).toContain('disabled=""')
      expect(html).toContain('>Open this run</a>')
    })
    it('while a ticked run’s file is on its way and no line can be drawn, the chart is loading: it says nothing of a failure', () => {
      const runs = (POOL_INDEX.six as unknown as SiteIndex).runs.filter((r) => r.model === 's8-rerank')
      const settings = { task: 'rerank', model: 's8-rerank', len: '4096', view: 'runs', on: runs.map((r) => r.id).join('~') }
      const failed = runs.find((r) => r.hw === 'RNGD')?.id ?? ''
      expect(six(settings)).toContain('Only RNGD ×4 was measured at this input length, and it failed.')
      const html = six(settings, failed)
      expect(html).toContain('data-pool-chart="loading"')
      expect(html).not.toMatch(/failed at this input length|was measured at this input length/)
    })
    // Slice 8 task 5 (D161): the run links and the drawer.
    const drawn = (settings: Record<string, string>, runs: Loadable<ReadonlyMap<string, LoadedRun>> = { state: 'ready', value: files }) =>
      renderToStaticMarkup(
        <ExplorerView state={scenario(settings)} runs={runs} compare={undefined} shown={undefined} power={powerFigures(settings)} ctx={CTX} pooling={pool(settings).v} drawer={settings.drawer} selected={settings.b === undefined ? undefined : Number(settings.b)} runHref={(id) => `#explorer?drawer=${id}`} {...NOOP} />,
      )
    it('each run’s name in the caption, and "Open this run" on the grid’s bar, is a link to this view with the drawer on that run; no run ticked or files that failed: no "Open this run"', () => {
      const first = pool({ task: 'embedding' }).v.drawn
      const last = first[first.length - 1]?.id ?? ''
      const html = drawn({ task: 'embedding', table: last })
      for (const r of first) expect(html).toMatch(new RegExp(`data-pool-run="${r.id}"><a [^>]*data-run-link=""[^>]*href="#explorer\\?drawer=${r.id}"`))
      const open = (h: string) => /data-control="drawer"><a [^>]*href="([^"]*)"[^>]*>Open this run</.exec(h)?.[1]
      expect(open(html)).toBe(`#explorer?drawer=${last}`)
      expect(html.indexOf('data-control="table"')).toBeLessThan(html.indexOf('data-control="drawer"'))
      expect(html.indexOf('data-control="drawer"')).toBeLessThan(html.indexOf('data-cell='))
      expect(open(drawn({ task: 'rerank', view: 'runs', on: '' }))).toBeUndefined()
      expect(open(drawn({ task: 'embedding' }, { state: 'failed', message: 'x' }))).toBeUndefined()
    })
    // Slice 8 task 6 (D162): the downloads.
    it('Export at the end of the chart’s bar and "Export CSV" on the grid’s, after "Open this run" and before the grid; both off with no run ticked, "Export CSV" while files load; neither where a run file failed', () => {
      const items = (h: string) => [...h.matchAll(/<div[^>]*role="menuitem"[^>]*>([^<]*)<\/div>/g)].map((m) => `${m[1]}${/aria-disabled="true"/.test(m[0]) ? ' (off)' : ''}`)
      const csv = (h: string) => /<button[^>]*data-control="csv"[^>]*>Export CSV</.exec(h)?.[0]
      const html = drawn({ task: 'embedding' })
      expect(items(html)).toEqual(['Chart as PNG', 'Chart as SVG', 'Table as CSV', 'Copy link'])
      expect(csv(html)).not.toContain('disabled')
      const order = ['aria-label="Chart controls"', 'aria-label="Export"', 'data-pool-chart', 'data-control="table"', 'data-control="drawer"', 'data-control="csv"', 'data-cell='].map((x) => html.indexOf(x))
      expect(order).toEqual([...order].sort((a, b) => a - b))
      const none = drawn({ task: 'rerank', view: 'runs', on: '' })
      expect(items(none)).toEqual(['Chart as PNG (off)', 'Chart as SVG (off)', 'Table as CSV (off)', 'Copy link'])
      expect(none).toContain('No run is drawn.')
      expect(csv(none)).toContain('disabled=""')
      expect(csv(drawn({ task: 'embedding' }, { state: 'loading' }))).toContain('disabled=""')
      const failed = drawn({ task: 'embedding' }, { state: 'failed', message: 'x' })
      expect([items(failed), csv(failed)]).toEqual([[], undefined])
    })
    it('the drawer on a drawn run, at the chart’s length and request; its switcher names every run drawn, with commas; none for a run not drawn', () => {
      const { v } = pool({ task: 'embedding', len: '8192', batch: '16' })
      const run = v.drawn[1]?.id ?? ''
      const html = drawn({ task: 'embedding', len: '8192', batch: '16', drawer: run, b: '4' })
      const dialog = html.slice(html.indexOf('<dialog'))
      expect(JSON.parse((/data-drawer="([^"]*)"/.exec(dialog)?.[1] ?? 'null').replace(/&quot;/g, '"'))).toEqual({ run, shape: '8192/0#16', batch: 4 })
      expect([...dialog.matchAll(/role="option"/g)]).toHaveLength(v.drawn.length)
      expect(dialog).toContain('aria-label="Next concurrency, b8"')
      expect(dialog.toLowerCase()).not.toContain('batch,')
      expect(dialog).not.toContain('·')
      expect(drawn({ task: 'embedding', drawer: 'nope' })).not.toContain('<dialog')
      expect(drawn({ task: 'embedding', drawer: run }, { state: 'loading' })).not.toContain('<dialog')
    })
    it('no run ticked: the select is off and the card says so; run files that failed: the bar and nothing under it', () => {
      const none = pool({ task: 'rerank', view: 'runs', on: '' }).html
      expect(/<button[^>]*data-control="table"[^>]*>/.exec(none)?.[0]).toMatch(/ disabled=""/)
      expect(gridCard(none)).toContain('No run ticked.')
      const settings = { task: 'embedding' }
      const failed = renderToStaticMarkup(<ExplorerView state={scenario(settings)} runs={{ state: 'failed', message: 'x' }} compare={undefined} shown={undefined} power={powerFigures(settings)} ctx={CTX} pooling={pooledOf(settings)} {...NOOP} />)
      expect(failed).toContain('aria-label="Grid controls"')
      expect(failed).toMatch(/data-pool-grid="none"><\/div>/)
    })
  })

  it('says so when the site has no task, as the old page does (explorer.js:261)', () => {
    const html = draw({ state: 'ready', value: resolveScenario({ generated: '', runs: [] }, {}, {}) })
    expect(html).toContain('No fixed-length generation results.')
    expect(headings(html)).toBe(1)
    expect(resolved(html)).toBeNull()
  })

  it('shows loading and a failed load under the one title', () => {
    expect(headings(draw({ state: 'loading' }))).toBe(1)
    expect(draw({ state: 'loading' })).toContain('Loading')
    const failed = draw({ state: 'failed', message: 'data/index.json: HTTP 404' })
    expect(failed).toContain('Could not load the data: data/index.json: HTTP 404')
    expect(headings(failed)).toBe(1)
  })

  it('shows a failed run file without losing what it resolved', () => {
    const html = draw(scenario({}), { state: 'failed', message: 'x: HTTP 503' })
    expect(html).toContain('Could not load the data: x: HTTP 503')
    expect(resolved(html)).toMatchObject({ model: 'gemma-4-31B-it-FP8-block' })
  })
})

describe('the chart of the pair (plan task 7)', () => {
  const LOADED: Loadable<ReadonlyMap<string, LoadedRun>> = {
    state: 'ready',
    value: new Map(Object.entries(runsSample as unknown as Record<string, RunFile>).map(([id, f]) => [id, decodeRunFile(f)])),
  }
  const facts = (html: string) => {
    const m = /data-facts="([^"]*)"/.exec(html)
    return m ? JSON.parse((m[1] ?? '').replace(/&quot;/g, '"').replace(/&amp;/g, '&')) : null
  }
  it('loads the pair Compare resolved, or every candidate for Best per side; Across releases its releases; nothing for a view not rebuilt (D29)', () => {
    const s = scenario({})
    const pair = extras(s).compare!
    expect(runsToLoad(s.state === 'ready' ? s.value : undefined, extras(s).shown)).toEqual([pair.rngd!.id, pair.rtx!.id])
    const best = scenario({ counts: 'best' })
    const pending = extras(best, { counts: 'best' }).compare!
    expect(runsToLoad(best.state === 'ready' ? best.value : undefined, extras(best, { counts: 'best' }).shown)).toEqual(pending.toLoad)
    expect(pending.toLoad.length).toBeGreaterThan(2)
    // Across releases loads the releases it draws (slice 3, task 4; the view itself is drawn from task 5).
    const releases = scenario({ view: 'releases' })
    const drawn = extras(releases, { view: 'releases' }).shown!
    expect(drawn.runs.length).toBeGreaterThan(1)
    expect(runsToLoad(releases.state === 'ready' ? releases.value : undefined, drawn)).toEqual(drawn.runs.map((r) => r.id))
    // Across releases still shows the RNGD count row: under Best per side its count needs the scores, so the
    // candidates load there too; without them the row lost its count (Codex, task 11). Beside them, every release
    // run at each count the newest release has, so the winner's releases are in with the scores (Codex 8).
    const bestReleases = scenario({ view: 'releases', counts: 'best' })
    const waiting = extras(bestReleases, { view: 'releases', counts: 'best' })
    expect(waiting.compare!.pending).toBe(true)
    const loads = runsToLoad(bestReleases.state === 'ready' ? bestReleases.value : undefined, waiting.shown)
    expect(loads.slice(0, waiting.compare!.toLoad.length)).toEqual(waiting.compare!.toLoad)
    for (const r of drawn.runs) expect(loads).toContain(r.id)
    // A task not rebuilt loads nothing, whatever its runs; Image + text, rebuilt in slice 4 task 9, loads its pair. Slice 8
    // task 2 builds Embedding and Rerank, whose files the page asks for by their own rule (pooling/state.ts toLoad), so
    // the rule is read here with a task marked not rebuilt.
    const embedding = scenario({ task: 'embedding' })
    expect(runsToLoad(embedding.state === 'ready' ? embedding.value : undefined, extras(embedding, { task: 'embedding' }).shown, (t) => t !== 'embedding')).toEqual([])
    const image = scenario({ task: 'image-text' })
    const imageShown = extras(image, { task: 'image-text' }).shown!
    expect(imageShown.runs.length).toBe(2)
    expect(runsToLoad(image.state === 'ready' ? image.value : undefined, imageShown)).toEqual(imageShown.runs.map((r) => r.id))
  })
  it('draws the pair: its two series and task 2’s multiple, in the chart’s blob', () => {
    const s = scenario({})
    const pair = extras(s).compare!
    const f = facts(draw(s, LOADED))
    expect(f.series.map((x: { run: string }) => x.run)).toEqual([pair.rngd!.id, pair.rtx!.id])
    expect(f.multiple).toBeCloseTo(1.9675694266185395, 12)
    expect(f.callout).toMatchObject({ at: 20, against: pair.rtx!.id })
  })
  const line = (html: string, n: number) =>
    basisLine(html, n)
  // The run names' links, in the caption under the chart (B2 L11).
  const hrefs = (html: string) => [...drawnHtml(html, 'compared').matchAll(/href="([^"]*)"/g)].map((m) => (m[1] ?? '').replace(/&amp;/g, '&'))
  it('the basis lines of the pair: the runs as links through runHref, the multiple, the dates and the data’s date (D25)', () => {
    const s = scenario({})
    const pair = extras(s).compare!
    const html = renderToStaticMarkup(
      <ExplorerView state={s} runs={LOADED} {...extras(s)} generated={INDEX.generated} runHref={(id, shape) => `#run?id=${id}&scen=${shape}`} {...NOOP} />,
    )
    expect(line(html, 2)).toBe('RNGD ×4, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2, vLLM 0.12.0 → 2.0× the tokens per second per kW at 20 tok/s per user')
    expect(line(html, 3)).toBe('Runs measured 3 Nov and 10 Nov 2026. Data as of 11 Dec 2026. Server power: RNGD 3 kW, RTX PRO 6000 6.5 kW.')
    expect(hrefs(html)).toEqual([`#run?id=${pair.rngd!.id}&scen=1024/1024`, `#run?id=${pair.rtx!.id}&scen=1024/1024`])
    // On the screen (B2 L10, L11): the head is the Y metric over line 1; the caption gives the runs, the chart the 2.0×.
    expect(/<h2\b[^>]*>([^<]*)<\/h2>/.exec(html.slice(html.indexOf('side-page-main')))?.[1]).toBe('Tokens per second (TPS) per kW')
    expect(drawn(html, '1')).toBe('gemma-4-31B-it-FP8-block, Text, 1024/1024')
    expect(drawn(html, 'compared')).toBe('RNGD ×4, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2, vLLM 0.12.0')
    expect(drawn(html, '3')).toBe(line(html, 3))
  })
  it('a model with no RTX PRO 6000 run says so; Best per side names no missing side while it waits for its files', () => {
    const none = scenario({ model: 'no-client-command' })
    const html = renderToStaticMarkup(<ExplorerView state={none} runs={LOADED} {...extras(none, { model: 'no-client-command' })} generated={INDEX.generated} {...NOOP} />)
    expect(line(html, 2)).toBe('RNGD ×4, furiosa-llm 2026.4.0. No RTX PRO 6000 run for this model and shape.')
    const settings = { model: 'explorer-best-layout', counts: 'best' }
    const best = scenario(settings)
    const waiting = renderToStaticMarkup(<ExplorerView state={best} runs={NO_RUNS} {...extras(best, settings)} {...NOOP} />)
    expect(drawn(waiting, 'compared')).toBe('')
    expect(waiting).not.toMatch(/No RNGD|No RTX/)
    // Once scored: the winning runs, the layout run named with its layout (answer 6), with their multiple.
    const scored = compareOf(INDEX, (best as { value: ExplorerScenario }).value, readExplorer(settings), LOADED.state === 'ready' ? LOADED.value : undefined, CTX)
    const done = renderToStaticMarkup(<ExplorerView state={best} runs={LOADED} {...extras(best, settings, scored)} {...NOOP} />)
    expect(line(done, 2)).toBe(
      'RNGD ×4 tp2-dp2, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×1, vLLM 0.12.0 → 2.4× the tokens per second per kW at 20 tok/s per user',
    )
  })
  it('line 2’s multiple is the arrow’s, on the page (Codex 23); the caption leaves it to the chart, and keeps it on Concurrency (B2 L11)', () => {
    const s = scenario({})
    const html = draw(s, LOADED)
    expect(/"kind":"multiple","text":"([^"]*)"/.exec(unHtml(/data-basis-lines="([^"]*)"/.exec(html)?.[1] ?? ''))?.[1]).toBe('2.0×')
    expect([...html.matchAll(/class="ui-pareto-chart-multiplier"[^>]*>([^<]*)</g)].map((m) => m[1])).toEqual(['2.0×'])
    expect(html).not.toContain('data-basis-multiple')
    const conc = draw(scenario({ x: 'conc' }), LOADED, { x: 'conc' })
    expect(conc).not.toContain('ui-pareto-chart-multiplier')
    expect(/data-basis-multiple[^>]*>([^<]*)</.exec(drawnHtml(conc, 'compared'))?.[1]).toBe('2.0×')
    expect(drawn(conc, 'compared')).toBe(basisLine(conc, 2))
  })
  // B2 L11 and the plan's Codex review #6, on the page: the page works out whether the chart shows the number from the
  // callout it hands the chart, and the kit's own drawing must agree on every address here, the short-arrow SLOs too.
  it('the caption writes line 2’s figure exactly where the page’s chart shows no number (SLO 76, 81.4, Concurrency, rack, Across releases)', () => {
    const cases: Record<string, string>[] = [
      {}, { slo: '76' }, { counts: 'hand', rn: '8', gn: '2', slo: '81.4' }, { x: 'conc' }, { x: 'conc', y: 'out' }, { y: 'ttft50' }, { rackview: 'show' },
      { y: 'out', scale: '8card' }, { slo: '500' }, { view: 'releases' }, { view: 'releases', x: 'conc' }, { model: 'no-client-command' },
    ]
    let numbers = 0
    let kept = 0
    for (const settings of cases) {
      const html = draw(scenario(settings), LOADED, settings)
      const name = JSON.stringify(settings)
      const onChart = [...html.matchAll(/class="ui-pareto-chart-multiplier"[^>]*>([^<]*)</g)].map((m) => m[1])
      const lineFigures = [...unHtml(/data-basis-lines="([^"]*)"/.exec(html)?.[1] ?? '').matchAll(/"kind":"multiple","text":"([^"]*)"/g)].map((m) => m[1])
      const inCaption = [...drawnHtml(html, 'compared').matchAll(/data-basis-multiple="[^"]*"[^>]*>([^<]*)</g)].map((m) => m[1])
      expect(inCaption, name).toEqual(onChart.length ? [] : lineFigures)
      if (onChart.length) {
        expect(onChart, name).toEqual(lineFigures)
        numbers++
      } else if (lineFigures.length) kept++
    }
    expect([numbers, kept]).toEqual([5, 4])
  })
  it('the kit’s placeholder while the run files arrive, and while Best per side waits for its files', () => {
    expect(draw(scenario({}), { state: 'loading' })).toContain('aria-busy="true"')
    const best = scenario({ counts: 'best' })
    expect(draw(best, NO_RUNS, { counts: 'best' })).toContain('aria-busy="true"')
  })
})

describe('Batches of the pair (plan task 9)', () => {
  const LOADED: Loadable<ReadonlyMap<string, LoadedRun>> = {
    state: 'ready',
    value: new Map(Object.entries(runsSample as unknown as Record<string, RunFile>).map(([id, f]) => [id, decodeRunFile(f)])),
  }
  const batches = (html: string) => html.slice(html.indexOf('>Batches</h2>'))
  it('the pair’s table: a column per run in the chart’s order, its name a link through runHref, the table metric', () => {
    const settings = { y: 'out', table: 'tpot99' }
    const s = scenario(settings)
    const pair = extras(s, settings).compare!
    const html = batches(
      renderToStaticMarkup(<ExplorerView state={s} runs={LOADED} {...extras(s, settings)} runHref={(id, shape) => `#run?id=${id}&scen=${shape}`} {...NOOP} />),
    )
    expect([...html.matchAll(/data-run="([^"]+)"/g)].map((m) => m[1])).toEqual([pair.rngd!.id, pair.rtx!.id])
    expect([...html.matchAll(/<th\b[^>]*data-run[^>]*>.*?href="([^"]*)"/g)].map((m) => (m[1] ?? '').replace(/&amp;/g, '&'))).toEqual([
      `#run?id=${pair.rngd!.id}&scen=1024/1024`,
      `#run?id=${pair.rtx!.id}&scen=1024/1024`,
    ])
    expect(html).toMatch(/<table [^>]*aria-label="Batches for TPOT p99"/)
    expect(html).toMatch(/data-batches-slo[^>]*>.*SLO 20\u202Ftok\/s per user: RNGD ×4 between b\d+ and b\d+; RTX PRO 6000 ×2 between b\d+ and b\d+</)
  })
  it('no table while the run files arrive', () => {
    expect(batches(draw(scenario({}), { state: 'loading' }))).not.toContain('<table')
  })
  // Layout B2, L15, and Codex #20: the cards shown before Batches has a model (the files on their way, or one failed)
  // keep the drawn card's bar, read from the scenario: the table's metric pressed, the follow line as it will be.
  it('while the run files arrive and when one failed, the Batches card keeps its bar: the table\'s metric pressed, Export CSV disabled (none on a failure) (Codex #20)', () => {
    const card = (html: string) => {
      const main = html.slice(html.indexOf('side-page-main'))
      const starts = [...main.matchAll(/data-slot="card" class="ui-card"/g)].map((m) => m.index)
      const at = starts.find((i, k) => main.slice(i, starts[k + 1]).includes('>Batches</h2>')) ?? -1
      const next = starts.find((i) => i > at)
      return at < 0 ? '' : main.slice(at, next)
    }
    const bar = (c: string) => c.slice(0, c.indexOf('data-slot="card-header"'))
    const pressed = (c: string) => [...bar(c).matchAll(/data-slot="toggle-group-item"[^>]*aria-checked="true"[^>]*>([^<]*)</g)].map((m) => m[1])
    const more = (c: string) => (/<button [^>]*batches-more[^>]*>(.*?)<\/button>/.exec(bar(c))?.[1] ?? '').replace(/<[^>]+>/g, '')
    const csv = (c: string) => /<button[^>]*>Export CSV<\/button>/.exec(bar(c))?.[0]
    for (const [name, settings, pick, follows] of [
      ['following Y', {}, ['TPS per kW'], true],
      ['a chip picked', { table: 'out' }, ['Output TPS'], false],
      ['a "more" metric picked', { table: 'ttft99' }, [], false],
    ] as const) {
      for (const [state, runs] of [['loading', { state: 'loading' }], ['failed', { state: 'failed', message: 'x: HTTP 503' }]] as const) {
        const c = card(draw(scenario(settings), runs, settings))
        const what = `${name}, ${state}`
        expect(c, what).toMatch(/^data-slot="card" class="ui-card" [^>]*data-variant="default"[^>]*><div class="panel-bar"><div [^>]*role="toolbar"/)
        expect(bar(c), what).toMatch(/aria-label="Batches controls"/)
        expect(pressed(c), what).toEqual(pick)
        expect(more(c), what).toBe(pick.length ? 'More' : 'TTFT p99')
        expect(c.includes('Follows the chart’s Y axis until you pick a metric.'), what).toBe(follows)
        expect(c, what).not.toContain('<table')
        if (state === 'loading') expect(csv(c), what).toMatch(/disabled=""/)
        else expect(c, what).not.toContain('Export CSV')
      }
    }
  })
  it('the table follows Y while no metric is picked, and stays on a picked one when Y changes (D26)', () => {
    const table = (settings: Record<string, string>) =>
      /<table [^>]*aria-label="Batches for ([^"]+)"/.exec(batches(renderToStaticMarkup(<ExplorerView state={scenario(settings)} runs={LOADED} {...extras(scenario(settings), settings)} {...NOOP} />)))?.[1]
    expect(table({})).toBe('TPS per kW')
    expect(table({ y: 'out' })).toBe('Output TPS')
    expect(table({ y: 'out', table: 'tpot99' })).toBe('TPOT p99')
    expect(table({ y: 'ttft50', table: 'tpot99' })).toBe('TPOT p99')
  })
  // The Batches card from its bar ("Copy all metrics" is on the bar since F16).
  const batchesCard = (html: string) => html.slice(html.lastIndexOf('data-slot="card"', html.indexOf('aria-label="Batches controls"')))
  const copyButton = (html: string) => /<button[^>]*data-copy-all[^>]*>/.exec(batchesCard(html))?.[0]
  it('the selected batch is the page’s: its row selected, and "copy all metrics" on the bar can be pressed; its text is copyRowText', () => {
    const s = scenario({})
    const full = renderToStaticMarkup(<ExplorerView state={s} runs={LOADED} {...extras(s)} selected={32} {...NOOP} />)
    const html = batches(full)
    expect(/<tr[^>]*data-batch="32"[^>]*>/.exec(html)?.[0]).toMatch(/aria-selected="true"/)
    expect(copyButton(full)).toBeDefined()
    expect(copyButton(full)).not.toMatch(/\sdisabled=""/)
    expect(batchesCopy(s, 32)).toMatch(/^gemma-4-31B-it-FP8-block, Text, 1024\/1024\n.*\n.*\nMetric at b32\tRNGD ×4, furiosa-llm 2026.4.0\tRTX PRO 6000 ×2, vLLM 0.12.0\nTPS per kW\t/)
  })
  it('a selected batch the table lacks selects nothing (b=512 on the default pair)', () => {
    const s = scenario({ b: '512' })
    if (s.state !== 'ready') throw new Error('not ready')
    const full = renderToStaticMarkup(<ExplorerView state={s} runs={LOADED} {...extras(s)} selected={readExplorer({ b: '512' }).b} {...NOOP} />)
    expect(batches(full)).not.toContain('aria-selected="true"')
    expect(copyButton(full)).toMatch(/\sdisabled=""/)
  })
  // Slice 3, task 2: `b` (a row selected) and `drawer` are in the address now, and changing either does not end the
  // swap note; any other key does.
  it('the swap note\'s address key leaves out b and drawer, and only those', () => {
    const written = { model: 'gemma-4-31B-it-FP8-block', counts: 'hand', rn: '8', gn: '2' }
    expect(swapNoteKey({ ...written, b: '32' })).toBe(swapNoteKey(written))
    expect(swapNoteKey({ ...written, b: '64', drawer: 'some-run' })).toBe(swapNoteKey(written))
    expect(swapNoteKey({ b: '64', ...written })).toBe(swapNoteKey(written))
    const others: Record<string, string>[] = [{ slo: '25' }, { on: 'x' }, { vs: 'x' }, { newest: 'off' }, { kw_rngd: '3' }, { rn: '4' }]
    for (const other of others)
      expect(swapNoteKey({ ...written, ...other })).not.toBe(swapNoteKey(written))
  })
  it('the swap note stays when the count shown is pressed: the address then names both counts, as drawn', () => {
    const key = (settings: Record<string, string>) => {
      const s = scenario(settings)
      if (s.state !== 'ready') throw new Error('not ready')
      return swapNoteKey(settings, extras(s, settings).compare)
    }
    const G = { model: 'gemma-4-31B-it-FP8-block', counts: 'hand' }
    // ×16 asked on RNGD alone, rewritten to ×8; then ×2, shown on RTX PRO 6000, is pressed. And the other way round.
    expect(key({ ...G, rn: '8' })).toBe(key({ ...G, rn: '8', gn: '2' }))
    expect(key({ ...G, gn: '2' })).toBe(key({ ...G, rn: '4', gn: '2' }))
    // Another count is another address.
    expect(key({ ...G, rn: '8' })).not.toBe(key({ ...G, rn: '8', gn: '1' }))
    expect(key({ ...G, rn: '8' })).not.toBe(key({ ...G, rn: '4', gn: '2' }))
  })
  it('the swap note stays when the count shown is pressed beside a side with no run, whose count the address keeps', () => {
    const key = (index: SiteIndex, settings: Record<string, string>) => {
      const s = resolveScenario(index, FEATURED, readExplorer(settings), settings)
      return swapNoteKey(settings, compareOf(index, s, readExplorer(settings), undefined, CTX))
    }
    const pressed = (index: SiteIndex, settings: Record<string, string>, side: 'rngd' | 'rtx', n: string) => {
      const s = resolveScenario(index, FEATURED, readExplorer(settings), settings)
      const patch = countPatch(compareOf(index, s, readExplorer(settings), undefined, CTX) as CompareModel, side, n)
      return { ...settings, ...Object.fromEntries(Object.entries(patch ?? {}).map(([k, v]) => [k, String(v)])) }
    }
    // ×8 asked, rewritten to ×4, the one RNGD has; ×4 pressed: RTX PRO 6000 has no run, and gn stays as it was.
    const N = { model: 'no-client-command', counts: 'hand', rn: '4', gn: '2' }
    expect(pressed(INDEX, N, 'rngd', '4')).toEqual(N)
    expect(key(INDEX, pressed(INDEX, N, 'rngd', '4'))).toBe(key(INDEX, N))
    // The other way round: a model with no RNGD run.
    const noRngd: SiteIndex = { ...INDEX, runs: INDEX.runs.filter((r) => !(r.model === 'gemma-4-31B-it-FP8-block' && r.hw === 'RNGD')) }
    const G = { model: 'gemma-4-31B-it-FP8-block', counts: 'hand', rn: '8', gn: '2' }
    expect(pressed(noRngd, G, 'rtx', '2')).toEqual(G)
    // Another count is another address, on either side.
    expect(key(noRngd, G)).not.toBe(key(noRngd, { ...G, gn: '1' }))
    expect(key(noRngd, G)).not.toBe(key(noRngd, { ...G, rn: '4' }))
  })
  it('a swapped count is said in line 2 and in the column; after the rewrite, from the swaps the page keeps; "copy all metrics" carries it (13 Dec)', () => {
    const asked = { model: 'gemma-4-31B-it-FP8-block', counts: 'hand', rn: '16', gn: '2' }
    const written = { ...asked, rn: '8' }
    const column = (html: string) => html.slice(html.indexOf('side-page-column'), html.indexOf('side-page-main'))
    const line = (html: string, n: number) =>
      basisLine(html, n)
    const want = /^RNGD ×8 \(×16 not measured\), furiosa-llm 2026\.4\.0 vs RTX PRO 6000 ×2, vLLM 0\.12\.0/
    // Before the rewrite: the address still asks for ×16.
    const before = renderToStaticMarkup(<ExplorerView state={scenario(asked)} runs={LOADED} {...extras(scenario(asked), asked)} {...NOOP} />)
    expect(line(before, 2)).toMatch(want)
    expect(column(before)).toContain('No run at ×16; ×8 is shown')
    // After it: the address says ×8; the page hands back the swap it keeps.
    const kept = renderToStaticMarkup(<ExplorerView state={scenario(written)} runs={LOADED} {...extras(scenario(written), written)} swapped={{ rngd: 16 }} {...NOOP} />)
    expect(line(kept, 2)).toMatch(want)
    expect(column(kept)).toContain('No run at ×16; ×8 is shown')
    // Reloading the rewritten link: nothing swapped, no note.
    const reloaded = renderToStaticMarkup(<ExplorerView state={scenario(written)} runs={LOADED} {...extras(scenario(written), written)} {...NOOP} />)
    expect(line(reloaded, 2)).not.toContain('not measured)')
    expect(column(reloaded)).not.toContain('×16')
    // Copy all metrics: its basis lines are the chart's, note included.
    const s = scenario(written)
    if (s.state !== 'ready' || LOADED.state !== 'ready') throw new Error('not ready')
    const e = extras(s, written)
    const copied = shownCopyText(s.value, e.shown!, withSwaps(e.compare!, { rngd: 16 }), LOADED.value, INDEX.generated, CTX)(32)
    expect(copied.split('\n')[1]).toMatch(want)
  })
  // The text the page hands "copy all metrics": copyRowText of the pair, under the chart's basis lines.
  const batchesCopy = (s: Loadable<ExplorerScenario>, conc: number) => {
    if (s.state !== 'ready' || LOADED.state !== 'ready') throw new Error('not ready')
    const e = extras(s)
    return shownCopyText(s.value, e.shown!, e.compare!, LOADED.value, INDEX.generated, CTX)(conc)
  }
})

// Slice 4, task 2 (D56): the page reads every number at the scenario's scale.
describe('per 8-card server on the page (D56)', () => {
  const LOADED: Loadable<ReadonlyMap<string, LoadedRun>> = {
    state: 'ready',
    value: new Map(Object.entries(runsSample as unknown as Record<string, RunFile>).map(([id, f]) => [id, decodeRunFile(f)])),
  }
  const page = (settings: Record<string, string>) =>
    renderToStaticMarkup(<ExplorerView state={scenario(settings)} runs={LOADED} {...extras(scenario(settings), settings)} {...NOOP} />)
  const text = (html: string) => words(html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&'))
  it('the metrics read at the scenario’s scale: per 8-card server only on a total the address scales', () => {
    const at = (settings: Record<string, string>) => metricContext(settings, (scenario(settings) as { value: ExplorerScenario }).value).scale
    expect(at({ y: 'out', scale: '8card' })).toBe('8card')
    expect(at({ y: 'power', scale: '8card' })).toBe('8card')
    expect(at({ scale: '8card' })).toBe('measured')
    expect(at({ y: 'out' })).toBe('measured')
    expect(metricContext({ kw_rngd: '4' }, undefined)).toMatchObject({ scale: 'measured' })
    expect(metricContext({ kw_rngd: '4' }, undefined).serverPower('RNGD')).toBe(4)
  })
  it('Output TPS per 8-card server: the blob, the old page’s 0.9× at the arrow and in line 2, the scaling sentence', () => {
    const html = page({ y: 'out', scale: '8card' })
    expect(resolved(html)).toMatchObject({ y: 'out', scale: '8card', options: { yscale: 'linear', scale: '8card', rackview: 'hide', overlay: 'total' } })
    expect([...html.matchAll(/class="ui-pareto-chart-multiplier"[^>]*>([^<]*)</g)].map((m) => m[1])).toEqual(['0.9×'])
    expect(basisLine(html, 2)).toBe(
      'RNGD ×4, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2, vLLM 0.12.0 → 0.9× the output tokens per second per 8-card server at 20 tok/s per user. Output TPS, Total TPS and Power are scaled to an 8-card server (× 8 ÷ devices).',
    )
    // On the screen: the title says per 8-card server; the caption keeps the scaling sentence, the chart the 0.9×.
    expect(/<h2\b[^>]*>([^<]*)<\/h2>/.exec(html.slice(html.indexOf('side-page-main')))?.[1]).toBe('Output TPS per 8-card server')
    expect(drawn(html, 'compared')).toBe('RNGD ×4, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2, vLLM 0.12.0. Output TPS, Total TPS and Power are scaled to an 8-card server (× 8 ÷ devices).')
    // The Y axis title, as the kit writes it (upper case).
    expect(html).toContain('OUTPUT TPS PER 8-CARD SERVER')
  })
  it('Batches on Power while Y is Output TPS per 8-card server: named and valued per 8-card server', () => {
    const html = page({ y: 'out', scale: '8card', table: 'power' })
    const measured = page({ y: 'out', table: 'power' })
    expect(html).toMatch(/<table [^>]*aria-label="Batches for Power per 8-card server"/)
    expect(measured).toMatch(/<table [^>]*aria-label="Batches for Power"/)
    // The chip names the scaled total too.
    expect(html).toMatch(/role="radio"[^>]*>Power per 8-card server</)
    const cells = (h: string) => [...h.slice(h.indexOf('<table')).matchAll(/<td\b[^>]*batches-num[^>]*>(.*?)<\/td>/g)].map((m) => text(m[1] ?? ''))
    expect(cells(html)).not.toEqual(cells(measured))
    expect(cells(html).length).toBe(cells(measured).length)
    expect(cells(html).length).toBeGreaterThan(10)
  })
  it('scale=8card with Y as TPS per kW: nothing is scaled; the asked scale is kept in the blob (Codex 7)', () => {
    const html = page({ scale: '8card', table: 'power' })
    expect(resolved(html)).toMatchObject({ y: 'tps_kw', scale: 'measured', options: { scale: '8card' } })
    expect(html).toMatch(/<table [^>]*aria-label="Batches for Power"/)
    // Nowhere but in the metric list's own entries.
    const list = /<div [^>]*role="listbox"[^>]*aria-label="Metric"[\s\S]*?(?=>X axis<)|<div [^>]*aria-label="Metric"[^>]*role="listbox"[\s\S]*?(?=>X axis<)/.exec(html)?.[0] ?? ''
    expect(list).toContain('per 8-card server')
    expect(text(html.replace(list, ''))).not.toContain('per 8-card server')
  })
})

describe('CHANGES: the chart options (D52, D53)', () => {
  const s = (settings: Record<string, string>) => (scenario(settings) as { value: ExplorerScenario }).value
  it('an option replaces the address; its default removes the key; the value shown or an option that does not apply writes nothing', () => {
    expect(CHANGES.option('yscale', 'log', s({}))).toEqual({ patch: { yscale: 'log' }, history: 'replace' })
    expect(CHANGES.option('yscale', 'linear', s({}))).toBeUndefined()
    expect(CHANGES.option('overlay', 'off', s({}))).toBeUndefined()
  })
})

// The chart's options on the page (slice 4 tasks 3 and 5, D54, D55): the bar's two rows, as options.ts gives them;
// the text-only run's row, on Image + text, in Compare (chart controls placement, option A).
describe('the chart options on the page', () => {
  const s = (settings: Record<string, string>) => (scenario(settings) as { value: ExplorerScenario }).value
  it('the bar: Y scale and Rack chart, in that order', () => {
    expect(barRows(s({})).map((r) => r.key)).toEqual(['yscale', 'rackview'])
  })
  it('on Text: Y scale and the rack chart apply; no text-only run', () => {
    const [y, rack] = barRows(s({}))
    expect([y!.applies, rack!.applies, rack!.value]).toEqual([true, true, 'hide'])
    expect(barRows(s({ rackview: 'show', x: 'conc', y: 'ttft50' }))[1]).toMatchObject({ key: 'rackview', applies: true, value: 'show' })
    expect(textOnlyRow(s({ overlay: 'text' }))).toBeUndefined()
  })
  // Slice 4 task 9 (Codex 1 on the build): Image + text is built, so its text-only run row works.
  it('on Image + text the text-only run applies, its asked value shown; a choice replaces the address, its default removes the key', () => {
    expect(textOnlyRow(s({ task: 'image-text', overlay: 'text' }))).toMatchObject({ key: 'overlay', applies: true, reason: undefined, value: 'text' })
    expect(textOnlyRow(s({ task: 'image-text' }))).toMatchObject({ applies: true, value: 'total' })
    expect(CHANGES.option('overlay', 'off', s({ task: 'image-text' }))).toEqual({ patch: { overlay: 'off' }, history: 'replace' })
    expect(CHANGES.option('overlay', 'total', s({ task: 'image-text', overlay: 'text' }))).toEqual({ patch: { overlay: null }, history: 'replace' })
    // On Text and on a task not rebuilt there is no row, and a choice writes nothing.
    expect(textOnlyRow(s({ task: 'embedding', overlay: 'text' }))).toBeUndefined()
    expect(CHANGES.option('overlay', 'off', s({}))).toBeUndefined()
  })
})

describe('CHANGES: what each control writes to the address (D17)', () => {
  const s = resolveScenario(INDEX, FEATURED, readExplorer({}))
  // Slice 3 (D41): a change of task or model also removes the ticks and the reference, on and vs.
  it('Task replaces the address', () => {
    expect(CHANGES.task('image-text', s)).toEqual({ patch: { task: 'image-text', on: null, vs: null }, history: 'replace' })
  })
  it('Model and Shape add a history entry, so Back undoes them', () => {
    expect(CHANGES.model('Qwen3.6-27B-FP8', s)).toEqual({ patch: { model: 'Qwen3.6-27B-FP8', on: null, vs: null }, history: 'push' })
    expect(CHANGES.shape('128/128', s)).toEqual({ patch: { scen: '128/128' }, history: 'push' })
  })
  // A reader's pick always wins (the user's rule, 23 Dec): the model or shape shown, picked, is written until the address
  // names it, with no Back step and no tick removed.
  it('choosing the model or shape already shown writes it until the address names it, with no Back step', () => {
    expect(CHANGES.model(s.model!, s)).toEqual({ patch: { model: s.model }, history: 'replace' })
    expect(CHANGES.shape(s.shape!, s)).toEqual({ patch: { scen: s.shape }, history: 'replace' })
    const named = resolveScenario(INDEX, FEATURED, readExplorer({ model: s.model!, scen: s.shape! }))
    expect(CHANGES.model(s.model!, named)).toBeUndefined()
    expect(CHANGES.shape(s.shape!, named)).toBeUndefined()
    // An address that names a model or shape the site lacks does not name what is shown.
    const wrong = resolveScenario(INDEX, FEATURED, readExplorer({ model: 'no-such-model', scen: '9/9' }))
    expect([wrong.model, wrong.shape]).toEqual([s.model, s.shape])
    expect(CHANGES.model(s.model!, wrong)).toEqual({ patch: { model: s.model }, history: 'replace' })
    expect(CHANGES.shape(s.shape!, wrong)).toEqual({ patch: { scen: s.shape }, history: 'replace' })
  })
  it('a shape picked while it is shown stays when the model changes; one never picked is the new model\'s default', () => {
    const at = (settings: Record<string, string>) => resolveScenario(INDEX, FEATURED, readExplorer(settings))
    const from = at({ model: 'explorer-short-shapes' })
    expect(from.shape).toBe('128/128')
    const picked = CHANGES.shape('128/128', from)!.patch as Record<string, string>
    expect(at({ model: 'Qwen3.6-27B-FP8' }).shape).not.toBe('128/128')
    expect(at({ model: 'Qwen3.6-27B-FP8', ...picked }).shape).toBe('128/128')
  })
  it('SLO replaces; an emptied field or a number not above zero removes the key, so the default 20 shows', () => {
    expect(CHANGES.slo(35, s)).toEqual({ patch: { slo: 35 }, history: 'replace' })
    expect(CHANGES.slo(12.5, s)).toEqual({ patch: { slo: 12.5 }, history: 'replace' })
    for (const v of [null, 0, -3, Number.NaN]) expect(CHANGES.slo(v, s)).toEqual({ patch: { slo: null }, history: 'replace' })
  })
})

describe('CHANGES: Compare, Chart, Server power (D17; decision 8, Codex 17)', () => {
  const s = resolveScenario(INDEX, FEATURED, readExplorer({}))
  const compare = compareOf(INDEX, s, {}, undefined, CTX)!
  const shownOf = (settings: Record<string, string>) => {
    const asked = readExplorer(settings)
    const sc = resolveScenario(INDEX, FEATURED, asked)
    return resolveShown(INDEX, sc, asked, compareOf(INDEX, sc, asked, undefined, CTX))
  }
  it('a view adds a history entry; the view shown writes nothing; picking a view always writes `view` (D18), and removes on and vs (D41)', () => {
    const shown = shownOf({})
    expect(CHANGES.view('releases', shown)).toEqual({ patch: { view: 'releases', on: null, vs: null }, history: 'push' })
    expect(CHANGES.view('vs', shown)).toBeUndefined()
    const ticked = resolveScenario(INDEX, FEATURED, readExplorer({ on: compare.rngd!.id }))
    expect(ticked.view).toBe('runs')
    expect(CHANGES.view('vs', shownOf({ on: compare.rngd!.id }))).toEqual({ patch: { view: 'vs', on: null, vs: null }, history: 'push' })
  })
  it('"Pick runs…" from another view writes the runs on screen and the run read against, in one entry (D41)', () => {
    expect(CHANGES.view('runs', shownOf({}))).toEqual({
      patch: { view: 'runs', on: `${compare.rngd!.id}~${compare.rtx!.id}`, vs: compare.rtx!.id },
      history: 'push',
    })
  })
  it('a shortcut adds a history entry; clicking the active one ("" from the chip row) writes nothing', () => {
    expect(CHANGES.shortcut('best', compare)).toEqual({ patch: { counts: 'best', rn: null, gn: null }, history: 'push' })
    expect(CHANGES.shortcut('', compare)).toBeUndefined()
    expect(CHANGES.shortcut('same', compare)).toBeUndefined()
  })
  it('a count adds a history entry and writes both counts; the count drawn writes them with no Back step', () => {
    expect(CHANGES.count('rngd', '8', compare)).toEqual({ patch: { counts: 'hand', rn: 8, gn: 2 }, history: 'push' })
    expect(CHANGES.count('rngd', '4', compare)).toEqual({ patch: { counts: 'hand', rn: 4, gn: 2 }, history: 'replace' })
    const byHand = compareOf(INDEX, s, { counts: 'hand', rn: 4, gn: 2 }, undefined, CTX)!
    expect(CHANGES.count('rngd', '4', byHand)).toBeUndefined()
  })
  it('Y and X replace the address; "Cost (TCO) or custom…" is a Y like any other (task 7); the one drawn or an unknown value writes nothing', () => {
    expect(CHANGES.y('out', s)).toEqual({ patch: { y: 'out', scale: null }, history: 'replace' })
    expect(CHANGES.y('out@8card', s)).toEqual({ patch: { y: 'out', scale: '8card' }, history: 'replace' })
    expect(CHANGES.y('ttft50', s)).toEqual({ patch: { y: 'ttft50' }, history: 'replace' })
    expect(CHANGES.y('tps_kw', s)).toBeUndefined()
    expect(CHANGES.y('custom', s)).toEqual({ patch: { y: 'custom' }, history: 'replace' })
    const custom = resolveScenario(INDEX, FEATURED, readExplorer({ y: 'custom' }), { y: 'custom' })
    expect(CHANGES.y('custom', custom)).toBeUndefined()
    expect(CHANGES.y('nope', s)).toBeUndefined()
    expect(CHANGES.x('conc', s)).toEqual({ patch: { x: 'conc' }, history: 'replace' })
    expect(CHANGES.x('tps_user', s)).toBeUndefined()
    expect(CHANGES.x('nope', s)).toBeUndefined()
  })
  it('the Batches metric replaces the address as `table`; picking the one shown writes nothing once picked (D17, D26)', () => {
    expect(CHANGES.table('out', s)).toEqual({ patch: { table: 'out' }, history: 'replace' })
    // While the table follows Y, picking Y's own metric pins it (the old page's pick, common.js:453).
    expect(CHANGES.table('tps_kw', s)).toEqual({ patch: { table: 'tps_kw' }, history: 'replace' })
    const picked = resolveScenario(INDEX, FEATURED, readExplorer({ table: 'out' }))
    expect(CHANGES.table('out', picked)).toBeUndefined()
    expect(CHANGES.table('custom', s)).toBeUndefined()
    expect(CHANGES.table('nope', s)).toBeUndefined()
    // While Y is custom, the custom metric is in "More" and can be picked (explorer.js:413; Codex 6).
    const custom = resolveScenario(INDEX, FEATURED, readExplorer({ y: 'custom' }), { y: 'custom' })
    expect(CHANGES.table('custom', custom)).toEqual({ patch: { table: 'custom' }, history: 'replace' })
  })
  it('the formula panel’s fields replace the address (D53, D65): the text as typed, the default or empty removing the key; a parameter as its number', () => {
    expect(CHANGES.formula('fy', 'out * a', {})).toEqual({ patch: { fy: 'out * a' }, history: 'replace' })
    expect(CHANGES.formula('fy', 'out / n * 8 / a', { fy: 'out' })).toEqual({ patch: { fy: null }, history: 'replace' })
    expect(CHANGES.formula('fname', 'Tokens per dollar', {})).toEqual({ patch: { fname: 'Tokens per dollar' }, history: 'replace' })
    expect(CHANGES.formula('fname', 'Custom', {})).toBeUndefined()
    expect(CHANGES.param('p.a.RNGD.4', 1000, {})).toEqual({ patch: { 'p.a.RNGD.4': 1000 }, history: 'replace' })
    expect(CHANGES.param('p.a.RNGD.4', null, { 'p.a.RNGD.4': '3' })).toEqual({ patch: { 'p.a.RNGD.4': null }, history: 'replace' })
    expect(CHANGES.param('p.a.RNGD.4', 1000, { 'p.a.RNGD.4': '1e3' })).toBeUndefined()
  })
  it('server power replaces the address, as kw_<family>; emptied, the key goes', () => {
    expect(CHANGES.power('rngd', 4, {})).toEqual({ patch: { kw_rngd: 4 }, history: 'replace' })
    expect(CHANGES.power('rtx', null, { kw_rtx: '7' })).toEqual({ patch: { kw_rtx: null }, history: 'replace' })
    expect(CHANGES.power('rngd', 3, {})).toEqual({ patch: { kw_rngd: 3 }, history: 'replace' })
    expect(CHANGES.power('rngd', 3, { kw_rngd: '3' })).toBeUndefined()
  })
  it('rack power replaces the address, as rack; zero or less, or emptied, the key goes; the figure the address already holds writes nothing (D62), the default does', () => {
    expect(CHANGES.rack(20, {})).toEqual({ patch: { rack: 20 }, history: 'replace' })
    expect(CHANGES.rack(null, { rack: '20' })).toEqual({ patch: { rack: null }, history: 'replace' })
    expect(CHANGES.rack(0, { rack: '20' })).toEqual({ patch: { rack: null }, history: 'replace' })
    expect(CHANGES.rack(15, {})).toEqual({ patch: { rack: 15 }, history: 'replace' })
    expect(CHANGES.rack(15, { rack: '15' })).toBeUndefined()
  })
})

// Slice 4, task 5 (D58-D62): the rack chart on the page.
describe('the rack chart on the page (D59, D70)', () => {
  const LOADED: Loadable<ReadonlyMap<string, LoadedRun>> = {
    state: 'ready',
    value: new Map(Object.entries(runsSample as unknown as Record<string, RunFile>).map(([id, f]) => [id, decodeRunFile(f)])),
  }
  const page = (settings: Record<string, string>, runs: Loadable<ReadonlyMap<string, LoadedRun>> = LOADED) =>
    renderToStaticMarkup(<ExplorerView state={scenario(settings)} runs={runs} {...extras(scenario(settings), settings)} {...NOOP} />)
  const line3 = (html: string) => drawn(html, '3')
  const rackBlob = (html: string) => {
    const m = /data-rack="([^"]*)"/.exec(html)
    return m ? JSON.parse((m[1] ?? '').replace(/&quot;/g, '"').replace(/&amp;/g, '&')) : null
  }
  it('off: no rack column, and line 3 has no rack power', () => {
    const html = page({})
    expect(rackBlob(html)).toBeNull()
    expect(line3(html)).not.toMatch(/rack power/i)
  })
  it('on: the rack column beside the curve, its bars at the rack power the address gives, line 3 naming it', () => {
    const on = page({ rackview: 'show' })
    const b = rackBlob(on)
    expect(b).toMatchObject({ slo: 20, rackKw: 15 })
    expect(b.bars.length).toBeGreaterThan(0)
    expect(line3(on)).toMatch(/\. Rack power: 15 kW\.$/)
    const at20 = rackBlob(page({ rackview: 'show', rack: '20' }))
    expect(at20.rackKw).toBe(20)
    expect(at20.bars.map((x: { servers: number }) => x.servers)).not.toEqual(b.bars.map((x: { servers: number }) => x.servers))
    expect(line3(page({ rackview: 'show', rack: '20' }))).toMatch(/\. Rack power: 20 kW\.$/)
    // Another SLO: the bars are read there.
    expect(rackBlob(page({ rackview: 'show', slo: '30' })).slo).toBe(30)
  })
  it('the bars read at the SLO on TPS per user even with X as Concurrency', () => {
    expect(rackBlob(page({ rackview: 'show', x: 'conc' })).bars).toEqual(rackBlob(page({ rackview: 'show' })).bars)
  })
  it('while the files arrive: the heading and the rack line, no bar, and no "nothing to draw"', () => {
    const html = page({ rackview: 'show' }, { state: 'loading' })
    expect(rackBlob(html)).toMatchObject({ bars: [], rackKw: 15 })
    expect(html).toMatch(/<h3\b[^>]*>Users per rack at 20\u202Ftok\/s per user<\/h3>/)
    expect(html).not.toMatch(/data-rack-empty/)
  })
  it('Server power: the rack power field is editable (D62)', () => {
    const html = page({ rackview: 'show', rack: '20' })
    const field = /<input [^>]*id="([^"]+)"[^>]*>/g
    const id = /<label [^>]*for="([^"]+)"[^>]*>Rack power<\/label>/.exec(html)?.[1]
    const tag = [...html.matchAll(field)].find((m) => m[1] === id)?.[0] ?? ''
    expect(tag).toMatch(/value="20"/)
    expect(tag).not.toMatch(/\sdisabled=""/)
  })
})

describe('Custom Y on the page (slice 4 task 7; D63-D65)', () => {
  const LOADED: Loadable<ReadonlyMap<string, LoadedRun>> = {
    state: 'ready',
    value: new Map(Object.entries(runsSample as unknown as Record<string, RunFile>).map(([id, f]) => [id, decodeRunFile(f)])),
  }
  const facts = (html: string) => {
    const m = /data-facts="([^"]*)"/.exec(html)
    return m ? JSON.parse((m[1] ?? '').replace(/&quot;/g, '"').replace(/&amp;/g, '&')) : null
  }
  const at = (html: string, needle: string) => html.indexOf(needle)
  it('the formula panel shows only while Y is custom, between the chart and Batches', () => {
    const settings = { y: 'custom', 'p.a.RNGD.4': '3', 'p.a.RTX-PRO-6000.2': '6.5' }
    const html = draw(scenario(settings), LOADED, settings)
    const panel = at(html, '>Cost (TCO) or custom metric</h2>')
    expect(panel).toBeGreaterThan(at(html, 'data-facts='))
    expect(panel).toBeLessThan(at(html, '>Batches</h2>'))
    expect(draw(scenario({}), LOADED)).not.toContain('Cost (TCO) or custom metric')
  })
  it('one parameter row per hardware and count drawn; the chart draws each run whose parameters are all in', () => {
    const settings = { y: 'custom', 'p.a.RNGD.4': '3' }
    const html = draw(scenario(settings), LOADED, settings)
    expect([...html.matchAll(/data-params="([^"]+)"/g)].map((m) => m[1])).toEqual(['RNGD.4', 'RTX-PRO-6000.2'])
    const f = facts(html)
    const withPoints = f.series.filter((x: { points: unknown[] }) => x.points.length > 0).map((x: { run: string }) => x.run.split('_')[0])
    expect(withPoints).toEqual(['RNGD'])
  })
  it('the axis title and line 3 say what Y is: its name, the formula and its parameters (D64, D70)', () => {
    const settings = { y: 'custom', fname: 'Tokens per dollar', fy: 'out * a', 'p.a.RNGD.4': '2', 'p.a.RTX-PRO-6000.2': '1' }
    const html = draw(scenario(settings), LOADED, settings)
    expect(html).toMatch(/data-basis="3"[^>]*>[^<]*Formula: y = out \* a\. Parameter a: RNGD ×4 = 2, RTX PRO 6000 ×2 = 1\./)
    expect(html).toContain('on “Tokens per dollar”')
  })
  it('the Batches "More" menu offers the custom metric by its name while Y is custom (Codex 6)', () => {
    const settings = { y: 'custom', table: 'custom', fname: 'Cost per token', fy: 'a / out', 'p.a.RNGD.4': '30', 'p.a.RTX-PRO-6000.2': '65' }
    const html = draw(scenario(settings), LOADED, settings)
    expect(html).toMatch(/aria-label="Batches for Cost per token"/)
    // The "More" menu's button names the metric picked from it (batches-panel MetricChips).
    expect(/<button [^>]*class="[^"]*batches-more[^"]*"[^>]*>(.*?)<\/button>/.exec(html)?.[1]?.replace(/<[^>]+>/g, '')).toBe('Cost per token')
  })
})

describe('CHANGES: Pick runs… (D35, D41; Codex 3)', () => {
  const PICKS = 's3-picks'
  const R4 = 'RNGD_4_furiosa-llm_2026.4.0--baseline--text--s3-picks--202611240300'
  const H100 = 'H100-80GB-HBM3_1_vllm_0.12.0--baseline--text--s3-picks--202611250300'
  const RTX2 = 'RTX-PRO-6000_2_vllm_0.12.0--baseline--text--s3-picks--202611250300'
  const at = (settings: Record<string, string>) => {
    const asked = readExplorer(settings)
    const s = resolveScenario(R_INDEX, R_FEATURED, asked)
    return { s, shown: resolveShown(R_INDEX, s, asked, compareOf(R_INDEX, s, asked, undefined, R_CTX)) }
  }
  it('the reference shown, picked, is written with no Back step', () => {
    const { shown } = at({ model: PICKS, view: 'runs' })
    const change = CHANGES.reference(shown.pick!, shown.reference!.id)
    expect(change).toMatchObject({ patch: { view: 'runs', vs: shown.reference!.id }, history: 'replace' })
  })
  it('a tick, an untick and the reference each add a history entry, so Back undoes them one at a time', () => {
    const { shown } = at({ model: PICKS, view: 'runs', on: `${R4}~${RTX2}`, vs: RTX2 })
    expect(CHANGES.tick(shown.pick!, H100, true)).toEqual({ patch: { view: 'runs', on: `${R4}~${H100}~${RTX2}`, vs: RTX2 }, history: 'push' })
    expect(CHANGES.tick(shown.pick!, RTX2, false)).toEqual({ patch: { view: 'runs', on: R4, vs: null }, history: 'push' })
    expect(CHANGES.reference(shown.pick!, '')).toEqual({ patch: { view: 'runs', on: `${R4}~${RTX2}`, vs: null }, history: 'push' })
    expect(CHANGES.tick(shown.pick!, R4, true)).toBeUndefined()
    expect(CHANGES.reference(shown.pick!, RTX2)).toBeUndefined()
  })
  it('"Newest only" replaces the address', () => {
    const { shown } = at({ model: PICKS, view: 'runs', on: R4 })
    expect(CHANGES.newest(shown.pick!, false)).toEqual({ patch: { newest: 'off' }, history: 'replace' })
    expect(CHANGES.newest(shown.pick!, true)).toBeUndefined()
  })
  it('a model or task change in Pick runs… removes on and vs and stays in Pick runs…, also when the view was inferred', () => {
    for (const settings of [{ model: PICKS, view: 'runs', on: R4, vs: RTX2 }, { model: PICKS, on: `${R4}~${RTX2}`, vs: RTX2 }] as Record<string, string>[]) {
      const { s } = at(settings)
      expect(s.view).toBe('runs')
      expect(CHANGES.model('gemma-4-31B-it-FP8-block', s)).toEqual({ patch: { model: 'gemma-4-31B-it-FP8-block', on: null, vs: null, view: 'runs' }, history: 'push' })
      expect(CHANGES.task('image-text', s)).toEqual({ patch: { task: 'image-text', on: null, vs: null, view: 'runs' }, history: 'replace' })
    }
  })
  it('from an old link: the last untick shows "No run ticked" and survives a reload; Back returns to the old link’s tick (Codex 3)', () => {
    const start = `#explorer?model=${PICKS}&on=${encodeURIComponent(R4)}`
    const window = createFakeWindow(start)
    const store = createSettingsStore({ window })
    const first = at({ ...store.getRoute().settings })
    expect([first.s.view, ids(first.shown.runs)]).toEqual(['runs', [R4]])
    const change = CHANGES.tick(first.shown.pick!, R4, false)!
    store.set(change.patch, { history: change.history })
    const reloaded = createSettingsStore({ window })
    const after = at({ ...reloaded.getRoute().settings })
    expect(reloaded.getRoute().settings).toEqual({ model: PICKS, on: '', view: 'runs' })
    expect([after.s.view, after.shown.runs, after.shown.pick?.gone]).toEqual(['runs', [], []])
    window.back()
    const back = at({ ...createSettingsStore({ window }).getRoute().settings })
    expect([back.s.view, ids(back.shown.runs)]).toEqual(['runs', [R4]])
  })
  it('a shape change keeps the ticks, and writes view=runs so an inferred view does not switch (Codex 3)', () => {
    const { s } = at({ model: PICKS, on: R4 })
    expect(s.view).toBe('runs')
    expect(CHANGES.shape('2048/128', s)).toEqual({ patch: { scen: '2048/128', view: 'runs' }, history: 'push' })
  })
})

describe('Across releases on the page (slice 3, task 5)', () => {
  // The page's path for an Across releases address on the releases sample: the scenario, Compare's model (scored once
  // the files are in, as ExplorerPage does) and the runs drawn.
  const LOADED: Loadable<ReadonlyMap<string, LoadedRun>> = { state: 'ready', value: R_LOADED }
  const view = (settings: Record<string, string>, runs: Loadable<ReadonlyMap<string, LoadedRun>> = LOADED) => {
    const asked = readExplorer(settings)
    const s = resolveScenario(R_INDEX, R_FEATURED, asked)
    const first = compareOf(R_INDEX, s, asked, undefined, R_CTX)
    const compare = first?.pending && runs.state === 'ready' ? compareOf(R_INDEX, s, asked, runs.value, R_CTX) : first
    const shown = resolveShown(R_INDEX, s, asked, compare)
    const html = renderToStaticMarkup(
      <ExplorerView
        state={{ state: 'ready', value: s }}
        runs={runs}
        compare={compare}
        shown={shown}
        power={powerFigures(settings)}
        ctx={R_CTX}
        generated={R_INDEX.generated}
        runHref={(id, shape) => `#run?id=${id}&scen=${shape}`}
        {...NOOP}
      />,
    )
    return { html, s, shown }
  }
  const at = (part: string) => settingsOf(releasesLink(part).new)
  const factsOf = (html: string) => {
    const m = /data-facts="([^"]*)"/.exec(html)
    return m ? JSON.parse((m[1] ?? '').replace(/&quot;/g, '"').replace(/&amp;/g, '&')) : null
  }
  const line = (html: string, n: number) =>
    basisLine(html, n)
  const columns = (html: string) => [...html.slice(html.indexOf('>Batches</h2>')).matchAll(/<th\b[^>]*data-run="([^"]+)"/g)].map((m) => m[1])
  const count = (html: string, cls: string) => html.match(new RegExp(`class="${cls}"`, 'g'))?.length ?? 0
  const note = (html: string) => /<p [^>]*data-chart-note="colour"[^>]*>([^<]*)<\/p>/.exec(html)?.[1]?.replace(/&amp;/g, '&')

  it('drawn, not "not rebuilt": the chart under its basis lines, then Batches (Codex 1)', () => {
    const { html } = view(at('five releases'))
    expect(html).not.toContain('is not rebuilt yet')
    const main = html.split('side-page-main')[1] ?? ''
    expect(main).toContain('data-facts=')
    expect(main.indexOf('data-facts=')).toBeLessThan(main.indexOf('>Batches</h2>'))
  })
  it('every Across releases link: a chart, its lines the releases in order, newest first, and one Batches column per release in that order (Codex 20)', () => {
    for (const l of R_LINKS) {
      const { html } = view(settingsOf(l.new))
      const f = factsOf(html)
      expect(f, l.name).not.toBeNull()
      expect(f.series.map((x: { run: string }) => x.run), l.name).toEqual(l.expected.runs)
      expect(f.series.every((x: { brand: boolean }) => x.brand), l.name).toBe(true)
      expect(columns(html), l.name).toEqual(l.expected.runs)
      expect([f.view, f.lead, f.against], l.name).toEqual(['releases', l.expected.runs[0], undefined])
    }
  })
  it('five releases: lines named by version; the header’s figures, in the blob unrounded; the guide with no arrow and no number; the colour line', () => {
    const { html, s, shown } = view(at('five releases'))
    const f = factsOf(html)
    expect(f.series.map((x: { name: string }) => x.name)).toEqual(['2026.4.0', '2026.3.0', '2026.3.0b3', '2026.3.0b1', '2026.2.0'])
    expect(line(html, 2)).toBe(
      'RNGD ×4 across 5 furiosa-llm releases, 2026.2.0 to 2026.4.0 → 1.01× from 2026.3.0, 1.28× since 2026.2.0, in tokens per second per kW at 20 tok/s per user',
    )
    const changes = shownChanges(shown, shownPoints(shown, R_LOADED, s.shape!), s.y, s.slo, R_CTX)!
    expect(changes.fromPrevious.state === 'value' && changes.sinceFirst.state === 'value').toBe(true)
    expect(f.changes).toEqual({
      fromPrevious: changes.fromPrevious.state === 'value' ? changes.fromPrevious.value : 'none',
      sinceFirst: changes.sinceFirst.state === 'value' ? changes.sinceFirst.value : 'none',
    })
    expect([f.callout, f.hideRatio, f.multiple]).toEqual([{ at: 20 }, true, null])
    expect([count(html, 'ui-pareto-chart-guide'), count(html, 'ui-pareto-chart-arrow'), count(html, 'ui-pareto-chart-multiplier')]).toEqual([1, 0, 0])
    expect(note(html)).toBe(
      '2026.3.0, 2026.3.0b3, 2026.3.0b1 and 2026.2.0 are drawn in the same colour. The chart has two shades for each hardware. The read-out and Batches name each.',
    )
  })
  it('two releases: one figure, one colour each, so no colour line', () => {
    const { html } = view(at('two releases, both measured'))
    expect(line(html, 2)).toBe('RNGD ×4 across 2 furiosa-llm releases, 2026.3.0 and 2026.4.0 → 1.07× from 2026.3.0, in tokens per second per kW at 20 tok/s per user')
    expect(factsOf(html).changes).toMatchObject({ sinceFirst: null })
    expect(note(html)).toBeUndefined()
  })
  it('one release: said once, in line 2; the guide; no colour line', () => {
    const { html } = view(at('the count row picks ×8'))
    expect(line(html, 2)).toBe('RNGD ×8, furiosa-llm 2026.4.0, the only release with a run at ×8 for this model and shape.')
    expect(line(html, 3)).toBe('Run measured 24 Nov 2026. Data as of 13 Dec 2026. Server power: RNGD 3 kW.')
    expect(factsOf(html).changes).toEqual({ fromPrevious: null, sinceFirst: null })
    expect(count(html, 'ui-pareto-chart-guide')).toBe(1)
    expect(note(html)).toBeUndefined()
  })
  it('the newest not measured at the SLO: said in line 2; the guide still drawn on the curve that reaches it', () => {
    const { html } = view(at('one OK batch'))
    expect(line(html, 2)).toBe('RNGD ×4 across 2 furiosa-llm releases, 2026.3.0 and 2026.4.0. No change figure: 2026.4.0 was not measured at 20 tok/s per user.')
    expect(count(html, 'ui-pareto-chart-guide')).toBe(1)
  })
  it('X as Concurrency: no guide, no arrow, no number; the header keeps its figures read at 20 tok/s per user (Codex 6, 13)', () => {
    const { html } = view(at('X as Concurrency'))
    expect([count(html, 'ui-pareto-chart-guide'), count(html, 'ui-pareto-chart-arrow'), count(html, 'ui-pareto-chart-multiplier')]).toEqual([0, 0, 0])
    expect(line(html, 2)).toContain('→ 1.01× from 2026.3.0, 1.28× since 2026.2.0,')
  })
  it('"copy all metrics" writes the same basis lines as the chart', () => {
    const settings = at('five releases')
    const asked = readExplorer(settings)
    const s = resolveScenario(R_INDEX, R_FEATURED, asked)
    const compare = compareOf(R_INDEX, s, asked, undefined, R_CTX)
    const shown = resolveShown(R_INDEX, s, asked, compare)
    const copied = shownCopyText(s, shown, compare, R_LOADED, R_INDEX.generated, R_CTX)(8).split('\n')
    const { html } = view(settings)
    expect(copied[1]).toBe(line(html, 2))
    expect(copied[2]).toBe(line(html, 3))
  })
  it('the kit’s placeholder and no table while the files arrive; a failed file says so in both panels’ place', () => {
    const loading = view(at('five releases'), { state: 'loading' }).html
    expect(loading).toContain('aria-busy="true"')
    expect(loading.slice(loading.indexOf('>Batches</h2>'))).not.toContain('<table')
    const failed = view(at('five releases'), { state: 'failed', message: 'x: HTTP 503' }).html
    expect(failed).toContain('Could not load the data: x: HTTP 503')
    expect(failed).not.toContain('data-facts=')
  })
  it('Best per side: the winner’s count; once scored, drawn as Same count draws it there', () => {
    const { html } = view(at('Best per side picks ×8'))
    expect(factsOf(html).series.map((x: { run: string }) => x.run)).toEqual(releasesLink('Best per side picks ×8').expected.runs)
    expect(view(at('Best per side picks ×8'), { state: 'loading' }).html).toContain('aria-busy="true"')
  })
})

describe('Pick runs… on the page (slice 3, task 7)', () => {
  // The page's path for a Pick runs… address on the picks sample: the scenario, Compare's model, the runs drawn.
  const LOADED: Loadable<ReadonlyMap<string, LoadedRun>> = { state: 'ready', value: P_LOADED }
  const view = (settings: Record<string, string>, runs: Loadable<ReadonlyMap<string, LoadedRun>> = LOADED, extra: Record<string, unknown> = {}) => {
    const asked = readExplorer(settings)
    const s = resolveScenario(R_INDEX, R_FEATURED, asked)
    const compare = compareOf(R_INDEX, s, asked, undefined, R_CTX)
    const shown = resolveShown(R_INDEX, s, asked, compare)
    const html = renderToStaticMarkup(
      <ExplorerView
        state={{ state: 'ready', value: s }}
        runs={runs}
        compare={compare}
        shown={shown}
        power={powerFigures(settings)}
        ctx={R_CTX}
        generated={R_INDEX.generated}
        runHref={(id, shape) => `#run?id=${id}&scen=${shape}`}
        exactHref="#explorer?exact=1"
        {...NOOP}
        {...extra}
      />,
    )
    return { html, s, shown }
  }
  const at = (part: string) => settingsOf(picksLink(part).new)
  const factsOf = (html: string) => {
    const m = /data-facts="([^"]*)"/.exec(html)
    return m ? JSON.parse((m[1] ?? '').replace(/&quot;/g, '"').replace(/&amp;/g, '&')) : null
  }
  const unescape = (x: string) => words(x.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'"))
  const line = (html: string, n: number) => basisLine(html, n)
  const columns = (html: string) => [...html.slice(html.indexOf('>Batches</h2>')).matchAll(/<th\b[^>]*data-run="([^"]+)"/g)].map((m) => m[1])
  const RUNS = P_LINKS.filter((l) => resolveScenario(R_INDEX, R_FEATURED, readExplorer(settingsOf(l.new))).view === 'runs')

  it('drawn, not "not rebuilt": the list in the column under its row, the chart, then Batches (Codex 1)', () => {
    const { html } = view(at('two ticks with vs'))
    expect(html).not.toContain('is not rebuilt yet')
    const [column = '', main = ''] = html.split('side-page-main')
    expect(column).toContain('Runs for this model and shape')
    expect(main).toContain('data-facts=')
    expect(main.indexOf('data-facts=')).toBeLessThan(main.indexOf('>Batches</h2>'))
  })
  it('every Pick runs… link: the old page’s runs in its order, in the chart and in Batches; its lead, its run read against and its multiple', () => {
    let multiples = 0
    for (const l of RUNS) {
      const { html, shown } = view(settingsOf(l.new))
      const f = factsOf(html)
      const old = l.shown
      // An older measurement is drawn from its ID (D43), where the old page dropped it: the old runs come in their order.
      const drawn: string[] = f.series.map((x: { run: string }) => x.run)
      expect(drawn.filter((id) => old.includes(id)), l.name).toEqual(old)
      expect(drawn, l.name).toEqual(shown.runs.map((r) => r.id))
      expect(columns(html), l.name).toEqual(drawn)
      // Where the old page had no RNGD run (only an older measurement ticked) the new lead is that run: an accepted
      // difference (task 6), so only links with an old lead are compared.
      if (l.against !== null && l.lead !== null) {
        expect([f.lead, f.against], l.name).toEqual([l.lead, l.against])
        if (l.multiple !== null) {
          expect(f.multiple, l.name).toBeCloseTo(l.multiple, 12)
          expect(line(html, 2), l.name).toContain(l.multipleText!)
          expect(f.callout?.against, l.name).toBe(l.against)
          multiples++
        }
      }
    }
    expect(multiples).toBeGreaterThan(5)
  })
  it('ticks with no reference: no multiple, no guide, and the read-out’s multiples hidden (question 6)', () => {
    const { html } = view(at('ticks with no vs'))
    const f = factsOf(html)
    expect([f.against, f.multiple, f.callout, f.hideRatio]).toEqual([undefined, null, undefined, true])
    expect(line(html, 2)).not.toContain('×  the')
    expect(html).not.toContain('ui-pareto-chart-guide')
  })
  it('the list’s checkboxes: one per listed run, ticked as drawn, each named apart (Codex 15, 19)', () => {
    const { html, shown } = view(at('six runs across four hardware'))
    const pick = shown.pick!
    const names = rowNames(pick)
    const boxes = [...html.matchAll(/<input [^>]*type="checkbox"[^>]*>/g)].map((m) => /\schecked=""/.test(m[0]))
    expect(boxes).toEqual(pick.groups.flatMap((g) => g.runs.map((r) => r.ticked)))
    expect(new Set(names.values()).size).toBe(names.size)
  })
  it('a stale ID: the warning above the chart names it, and the rest are drawn (D43)', () => {
    const { html, shown } = view(at('one stale ID'))
    const main = html.split('side-page-main')[1] ?? ''
    const gone = shown.pick!.gone
    expect(gone.length).toBe(1)
    expect(main).toContain('data-gone-runs')
    expect(main.indexOf('data-gone-runs')).toBeLessThan(main.indexOf('data-facts='))
    expect(unescape(main)).toContain(goneTitle(shown.pick!.ticked.length + 1, 1))
    expect(main).toContain(`>${gone[0]!.id}</code>`)
    expect(factsOf(html).series.length).toBe(shown.pick!.ticked.length)
    expect(resolved(html)).toMatchObject({ drawn: shown.runs.map((r) => r.id), gone: [gone[0]!.id] })
  })
  it('nothing ticked: "No run ticked." in the header, an empty chart, no table, no warning', () => {
    const { html } = view({ model: 's3-picks', scen: '1024/1024', view: 'runs', on: '' })
    expect(line(html, 2)).toBe('No run ticked.')
    expect(factsOf(html).series).toEqual([])
    expect(html.slice(html.indexOf('>Batches</h2>'))).not.toContain('<table')
    expect(html).not.toContain('data-gone-runs')
  })
  it('while a new tick’s file loads, the curves already in stay drawn, marked busy, with no placeholder', () => {
    const settings = at('two ticks with vs')
    const { shown } = view(settings)
    const first = shown.runs[0]!.id
    const partial: Loadable<ReadonlyMap<string, LoadedRun>> = { state: 'ready', value: new Map([[first, P_LOADED.get(first)!]]) }
    const { html } = view(settings, partial, { refreshing: true })
    const f = factsOf(html)
    expect(f.series.map((x: { run: string }) => x.run)).toEqual([first])
    expect(html).toMatch(/<div [^>]*data-facts="[^"]*"[^>]*aria-busy="true"|<div [^>]*aria-busy="true"[^>]*data-facts=/)
    expect(html).not.toMatch(/data-slot="pareto-chart"[^>]*aria-busy="true"/)
  })
  it('"copy all metrics" while a new tick’s file loads names only the runs it has columns for (slice 3 task 11, Codex #3)', () => {
    // The pasted text is kept; a run named in its head lines with no column in it would read as left out by mistake.
    const settings = at('six runs across four hardware, vs H200')
    const asked = readExplorer(settings)
    const s = resolveScenario(R_INDEX, R_FEATURED, asked)
    const compare = compareOf(R_INDEX, s, asked, undefined, R_CTX)
    const shown = resolveShown(R_INDEX, s, asked, compare)
    const h100 = shown.runs.find((r) => r.hw.startsWith('H100'))!
    const partial = new Map([...P_LOADED].filter(([id]) => id !== h100.id))
    const copied = shownCopyText(s, shown, compare, partial, R_INDEX.generated, R_CTX)(8)
    expect(copied).not.toContain('H100')
    // With every file in, the copy is as before: the six runs, the multiple against H200.
    const whole = shownCopyText(s, shown, compare, P_LOADED, R_INDEX.generated, R_CTX)(8)
    expect(whole).toContain('H100')
    expect(whole.split('\n')[1]).toMatch(/against H200 ×1 → \d\.\d×/)
  })
  it('a run with a changed server option is named with it wherever it is named in full, alone or not, as the old legend (explorer.js:273; parity)', () => {
    const { html, shown } = view(at('a ticked run with a changed server option'))
    const variant = shown.runs.find((r) => r.variant)!
    expect(variant).toBeDefined()
    const f = factsOf(html)
    expect(f.series.find((x: { run: string }) => x.run === variant.id).name).toContain('max-num-seqs=64')
    expect(line(html, 2)).toContain('RNGD ×4 tp2-dp2, furiosa-llm 2026.4.0, max-num-seqs=64')
    const head = new RegExp(`<th\\b[^>]*data-run="${variant.id}"[^>]*>(.*?)</th>`).exec(html)?.[1] ?? ''
    expect(unescape(head.replace(/<[^>]+>/g, ' '))).toContain('max-num-seqs=64')
  })
  it('loads the ticked runs, and only those (D29)', () => {
    const { s, shown } = view(at('six runs across four hardware'))
    expect(runsToLoad(s, shown)).toEqual(shown.pick!.ticked.map((r) => r.id))
  })
})

// Slice 3 task 9: the run drawer on the page (D35, D45, D46). What each control writes, and which run the drawer shows.
describe('DRAWER: what the drawer writes to the address (D35, D45)', () => {
  it('a run name opens the drawer with a push carrying the mark, so Back closes it and the close can go back', () => {
    expect(DRAWER.open('r1')).toEqual({ patch: { drawer: 'r1' }, history: 'push', mark: DRAWER_MARK })
  })

  it('switching run and stepping the batch replace the address; the one shown writes nothing', () => {
    expect(DRAWER.run('r2', { drawer: 'r1', b: '32' })).toEqual({ patch: { drawer: 'r2' }, history: 'replace' })
    expect(DRAWER.run('r1', { drawer: 'r1' })).toBeUndefined()
    expect(DRAWER.batch(64, { drawer: 'r1', b: '32' })).toEqual({ patch: { b: 64 }, history: 'replace' })
    expect(DRAWER.batch(32, { drawer: 'r1', b: '32' })).toBeUndefined()
    // A drawer showing a fallback batch (b512 asked, b1 shown): stepping to b2 writes b2.
    expect(DRAWER.batch(2, { drawer: 'r1', b: '512' })).toEqual({ patch: { b: 2 }, history: 'replace' })
  })

  it('closing leaves the drawer entry and keeps the batch last stepped to, on both routes (Codex 4)', () => {
    expect(DRAWER.close({ drawer: 'r1', b: '64', model: 'm' })).toEqual({ mark: DRAWER_MARK, otherwise: { drawer: null }, keep: { b: '64' } })
    expect(DRAWER.close({ drawer: 'r1' })).toEqual({ mark: DRAWER_MARK, otherwise: { drawer: null }, keep: { b: null } })
  })

  it('a close notice with no drawer in the address does nothing: Back already closed it (Codex 17)', () => {
    expect(DRAWER.close({ model: 'm', b: '64' })).toBeUndefined()
  })

  it('a plain click opens the drawer in the page; a click with a modifier or another button is left to the browser (Q13)', () => {
    const click = (o: Partial<{ button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; defaultPrevented: boolean }>) => ({
      button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, defaultPrevented: false, ...o,
    })
    expect(isPlainClick(click({}))).toBe(true)
    for (const o of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }, { defaultPrevented: true }]) expect(isPlainClick(click(o))).toBe(false)
  })
})

// Codex #5 of the addendum's review (F30): where focus goes when a drawer with no opener closes (a pasted or reloaded
// link, Codex 17), in this order: the run's name in its Batches column head; else the page's title, found as `main h1`
// (the title's strip is in the shell's main: side-page.test.tsx). A fake root answers the two queries, so the order is
// what is tested.
describe('drawerFocusTarget: the drawer\'s focus fallback, in order (Codex 17; Codex #5 of the addendum)', () => {
  type Fake = { id: string; dataset?: { run?: string; poolRun?: string }; querySelector?: (s: string) => Fake | null }
  const link = { id: 'the run\'s link' }
  const title = { id: 'the page title' }
  const root = (heads: Fake[], h1: Fake | null) => {
    const asked: string[] = []
    return {
      asked,
      querySelectorAll: (s: string) => (asked.push(s), heads),
      querySelector: (s: string) => (asked.push(s), s === 'main h1' ? h1 : null),
    }
  }
  const head = (run: string, a: Fake | null): Fake => ({ id: `head ${run}`, dataset: { run }, querySelector: (s) => (s === 'a' ? a : null) })
  const target = (r: ReturnType<typeof root>, run: string) => drawerFocusTarget(run, r as unknown as ParentNode) as unknown as Fake | null

  it('first, the run\'s name in its Batches column head', () => {
    const r = root([head('other', { id: 'x' }), head('r1', link)], title)
    expect(target(r, 'r1')).toBe(link)
    expect(r.asked).toEqual(['th[data-run], [data-pool-run]'])
  })
  it('on Embedding and Rerank, the run\'s name in the chart\'s caption (slice 8 task 5)', () => {
    const name: Fake = { id: 'caption r1', dataset: { poolRun: 'r1' }, querySelector: (s) => (s === 'a' ? link : null) }
    expect(target(root([{ ...name, dataset: { poolRun: 'other' } }, name], title), 'r1')).toBe(link)
  })
  it('else the page\'s title in the page\'s main', () => {
    const r = root([head('other', { id: 'x' })], title)
    expect(target(r, 'r1')).toBe(title)
    expect(r.asked).toEqual(['th[data-run], [data-pool-run]', 'main h1'])
  })
  it('a head with no link falls to the title too', () => {
    expect(target(root([head('r1', null)], title), 'r1')).toBe(title)
  })
  // Task 11b: the fallback works only if the title can take focus. An h1 takes it from a script with tabindex -1, and
  // stays out of the Tab order (the browser's side: explorer-drawer.mjs, `close`'s title verdict).
  it('the title it falls to, on Explorer\'s page, can take focus from a script and is no Tab stop: tabindex -1', () => {
    const store = createSettingsStore({ window: createFakeWindow('#explorer') })
    const html = renderToStaticMarkup(
      <SettingsProvider store={store}>
        <AppShell current="explorer">
          <SidePage title="Explorer" controls={<p>c</p>}>
            <p>m</p>
          </SidePage>
        </AppShell>
      </SettingsProvider>,
    )
    const main = html.slice(html.indexOf('<main'))
    expect(/<h1\b([^>]*)>Explorer<\/h1>/.exec(main)?.[1]).toMatch(/\stabindex="-1"/)
  })
})

describe('the drawer on the page (D45, D46)', () => {
  const LOADED: Loadable<ReadonlyMap<string, LoadedRun>> = {
    state: 'ready',
    value: new Map(Object.entries(runsSample as unknown as Record<string, RunFile>).map(([id, f]) => [id, decodeRunFile(f)])),
  }
  const withDrawer = (settings: Record<string, string>, runs: Loadable<ReadonlyMap<string, LoadedRun>> = LOADED) => {
    const s = scenario(settings)
    return renderToStaticMarkup(
      <ExplorerView state={s} runs={runs} {...extras(s, settings)} drawer={settings.drawer} selected={settings.b === undefined ? undefined : Number(settings.b)} {...NOOP} />,
    )
  }
  const drawerFacts = (html: string) => {
    const m = /data-drawer="([^"]*)"/.exec(html)
    return m ? JSON.parse((m[1] ?? '').replace(/&quot;/g, '"').replace(/&amp;/g, '&')) : null
  }

  it('a drawer key naming a run on the chart: the drawer shows it at the selected batch, at the shape shown', () => {
    const s = scenario({})
    const pair = extras(s).compare!
    const html = withDrawer({ drawer: pair.rtx!.id, b: '16' })
    expect(drawerFacts(html)).toEqual({ run: pair.rtx!.id, shape: '1024/1024', batch: 16 })
    // The switcher holds the runs on the chart, in chart order.
    const dialog = html.slice(html.indexOf('<dialog'))
    expect([...dialog.matchAll(/role="option"[^>]*data-value="([^"]+)"/g)].map((m) => m[1])).toEqual([pair.rngd!.id, pair.rtx!.id])
  })

  it('a drawer key naming a run not on the chart opens nothing (D45)', () => {
    expect(drawerFacts(withDrawer({ drawer: 'RNGD_8_furiosa-llm_2026.4.0--baseline--text--gemma-4-31B-it-FP8-block--202611030300', b: '32' }))).toBeNull()
    expect(withDrawer({ drawer: 'nope' })).not.toContain('<dialog')
  })

  it('the switcher offers only runs whose file is in: a ticked run still on its way is not on the chart yet (D45; slice 3 task 11, Codex #4)', () => {
    // Choosing it would leave the drawer with nothing to show, so the sheet would close and leave its history entry.
    const s = scenario({})
    const pair = extras(s).compare!
    if (LOADED.state !== 'ready') throw new Error('not ready')
    const partial = new Map([...LOADED.value].filter(([id]) => id !== pair.rtx!.id))
    const html = withDrawer({ drawer: pair.rngd!.id, b: '32' }, { state: 'ready', value: partial })
    expect(drawerFacts(html)).toEqual({ run: pair.rngd!.id, shape: '1024/1024', batch: 32 })
    const dialog = html.slice(html.indexOf('<dialog'))
    expect(dialog).not.toContain(pair.rtx!.id)
  })

  it('no drawer while the run files are on their way', () => {
    const s = scenario({})
    const pair = extras(s).compare!
    expect(withDrawer({ drawer: pair.rngd!.id }, { state: 'loading' })).not.toContain('<dialog')
  })

  it('drawerOf: the model only for a run on the chart whose file is in', () => {
    const s = scenario({})
    if (s.state !== 'ready' || LOADED.state !== 'ready') throw new Error('not ready')
    const { shown, ctx } = extras(s)
    const pair = extras(s).compare!
    expect(drawerOf(shown, LOADED.value, pair.rngd!.id, '1024/1024', 32, ctx)?.batch).toBe(32)
    expect(drawerOf(shown, LOADED.value, 'nope', '1024/1024', 32, ctx)).toBeUndefined()
    expect(drawerOf(shown, new Map(), pair.rngd!.id, '1024/1024', 32, ctx)).toBeUndefined()
    expect(drawerOf(shown, LOADED.value, undefined, '1024/1024', 32, ctx)).toBeUndefined()
  })
})

// Slice 4, task 8 (D68, D29; Codex 1): the Text files the text-only lines are read from follow the runs the page draws.
// Under Best per side the first, unscored result draws nothing, so they are asked for from the scored result, once
// the candidates are in. Each load is driven here as the page drives it (explorerLoads, then withTextOnly), through the
// site's data source, with the winners' Text files held back on the way: the page waits for them, then draws them.
// Image + text is marked built for these tests through `built`; the page marks it built since task 9.
describe('explorerLoads: the text-only lines\' files follow the runs drawn (Codex 1)', () => {
  const BUILT = () => true
  const ready = <T,>(value: T): Loadable<T> => ({ state: 'ready', value })
  // A data source over the Image + text sample whose fetch records each file asked for and holds back the ones `slow`
  // names until `release` is called.
  const slowSource = (slow: (id: string) => boolean) => {
    const asked: string[] = []
    let release = () => {}
    const held = new Promise<void>((done) => {
      release = done
    })
    const source = createDataSource({
      fetch: (async (input: RequestInfo | URL) => {
        const id = decodeURIComponent(/data\/runs\/(.+)\.json$/.exec(String(input))?.[1] ?? '')
        asked.push(id)
        const file = imageRunFile(id)
        if (!file) return new Response('', { status: 404 })
        if (slow(id)) await held
        return new Response(JSON.stringify(file), { status: 200 })
      }) as typeof fetch,
    })
    return { source, asked, release: () => release() }
  }
  const settled = async <T,>(p: Promise<T>, ms = 30): Promise<T | 'pending'> =>
    Promise.race([p, new Promise<'pending'>((done) => setTimeout(() => done('pending'), ms))])
  const cold = async (settings: Record<string, string>) => {
    const s = imageScenario(settings)
    const asked = readExplorer(settings)
    const ctx = imageCtx(settings)
    const { source, asked: fetched, release } = slowSource((id) => imageRun(id).task === 'text')
    const first = explorerLoads(I_INDEX, s, asked, ctx, undefined, BUILT)
    const files = await source.runs(first.runs)
    const scored = explorerLoads(I_INDEX, s, asked, ctx, files, BUILT)
    const text = source.runs(scored.textOnly)
    const waiting = await settled(text)
    const whileOut = withTextOnly({ runs: ready(files), refreshing: false }, { runs: { state: 'loading' }, refreshing: false }, scored.textOnly)
    release()
    const textFiles = await text
    const merged = withTextOnly({ runs: ready(files), refreshing: false }, { runs: ready(textFiles), refreshing: false }, scored.textOnly)
    const loaded = merged.runs.state === 'ready' ? merged.runs.value : new Map()
    const drawn = shownPoints(scored.shown, loaded, s.shape as string)
    return { s, first, scored, fetched, waiting, whileOut, lines: textOnlyRuns(I_INDEX, s, drawn, loaded) }
  }

  for (const [view, settings] of [
    ['comparison', { task: 'image-text', model: 's4-image', scen: '768/1024@512x512', counts: 'best' }],
    ['Across releases', { task: 'image-text', model: 's4-image', scen: '768/1024@512x512', counts: 'best', view: 'releases' }],
  ] as const) {
    it(`Best per side, ${view}, from cold: the winners' Text files are asked for once scored; the page waits for them, then draws their lines`, async () => {
      const r = await cold(settings)
      // The first step: the candidates, no Text file, nothing drawn.
      expect(r.first.shown.pending).toBe(true)
      expect(r.first.textOnly).toEqual([])
      expect(r.first.runs.length).toBeGreaterThan(2)
      expect(r.first.runs.every((id) => imageRun(id).task === 'image-text')).toBe(true)
      // The second: the winners drawn, and their Text files.
      expect(r.scored.shown.pending).toBe(false)
      expect(r.scored.shown.runs.length).toBeGreaterThan(1)
      expect(r.scored.textOnly).toEqual(textOnlyToLoad(I_INDEX, r.s, r.scored.shown.runs))
      expect(r.scored.textOnly.length).toBeGreaterThan(0)
      for (const id of r.scored.textOnly) expect(r.fetched).toContain(id)
      // While a Text file is on its way, the page is still loading; once in, every winner with a Text run has its line.
      expect(r.waiting).toBe('pending')
      expect(r.whileOut.runs.state).toBe('loading')
      expect(r.lines.map((t) => t.run.id).sort()).toEqual([...r.scored.textOnly].sort())
      expect(r.lines.every((t) => r.scored.shown.runs.includes(t.of))).toBe(true)
    })
  }

  it('Same count: both steps known at once, from the first result; nothing asked for on Text or for a task not built', () => {
    const settings = { task: 'image-text', model: 's4-image', scen: '768/1024@512x512' }
    const s = imageScenario(settings)
    const loads = explorerLoads(I_INDEX, s, readExplorer(settings), imageCtx(settings), undefined, BUILT)
    expect(loads.shown.pending).toBe(false)
    expect(loads.runs).toEqual(loads.shown.runs.map((r) => r.id))
    expect(loads.textOnly).toEqual(textOnlyToLoad(I_INDEX, s, loads.shown.runs))
    expect(loads.textOnly).toHaveLength(2)
    // As the page stands (task 9): Image + text is built, so the page asks for both steps' files.
    expect(explorerLoads(I_INDEX, s, readExplorer(settings), imageCtx(settings), undefined)).toEqual(loads)
    // A task not rebuilt still asks for nothing.
    expect(explorerLoads(I_INDEX, s, readExplorer(settings), imageCtx(settings), undefined, () => false)).toMatchObject({ runs: [], textOnly: [] })
    // Text: its runs as before, no Text file for a text-only line.
    const text = scenario({})
    if (text.state !== 'ready') throw new Error('not ready')
    const t = explorerLoads(INDEX, text.value, readExplorer({}), CTX, undefined)
    expect(t.runs).toEqual(runsToLoad(text.value, extras(text).shown))
    expect(t.textOnly).toEqual([])
  })

  // Task 8's list for task 9: in Pick runs… a tick keeps what is on screen while the new files load, the Text files
  // too. With a Text file asked for that none was before (a tick of a run that has one, beside runs that have none), the
  // files last on screen are kept, marked refreshing, rather than the chart going back to its placeholder.
  it('withTextOnly with the files last on screen (Pick runs…): kept, refreshing, while a new Text file loads; only those the new set holds', () => {
    const a = {} as LoadedRun
    const gone = {} as LoadedRun
    const last = new Map([['a', a], ['gone', gone]])
    const kept = withTextOnly({ runs: ready(new Map([['a', a]])), refreshing: false }, { runs: { state: 'loading' }, refreshing: false }, ['t'], last)
    expect(kept.refreshing).toBe(true)
    expect(kept.runs.state === 'ready' ? [...kept.runs.value.keys()] : kept.runs.state).toEqual(['a'])
    // Nothing on screen before (a cold load): loading, as Codex 1 wants.
    expect(withTextOnly({ runs: ready(new Map([['a', a]])), refreshing: false }, { runs: { state: 'loading' }, refreshing: false }, ['t'], undefined).runs.state).toBe('loading')
    expect(withTextOnly({ runs: ready(new Map([['a', a]])), refreshing: false }, { runs: { state: 'loading' }, refreshing: false }, ['t'], new Map()).runs.state).toBe('loading')
    // Once in, the new set as it is.
    const t = {} as LoadedRun
    const both = withTextOnly({ runs: ready(new Map([['a', a]])), refreshing: false }, { runs: ready(new Map([['t', t]])), refreshing: false }, ['t'], last)
    expect([both.refreshing, both.runs.state === 'ready' ? [...both.runs.value.keys()] : []]).toEqual([false, ['a', 't']])
  })

  it('withTextOnly: the runs as they are with no Text file asked for; else loading until both are in, failed when either fails', () => {
    const files = new Map([['a', {} as LoadedRun]])
    const text = new Map([['t', {} as LoadedRun]])
    const kept = { runs: ready(files), refreshing: true }
    expect(withTextOnly(kept, { runs: { state: 'loading' }, refreshing: false }, [])).toBe(kept)
    expect(withTextOnly({ runs: { state: 'loading' }, refreshing: false }, { runs: ready(text), refreshing: false }, ['t']).runs.state).toBe('loading')
    expect(withTextOnly(kept, { runs: { state: 'failed', message: 'no' }, refreshing: false }, ['t']).runs).toEqual({ state: 'failed', message: 'no' })
    const both = withTextOnly(kept, { runs: ready(text), refreshing: false }, ['t'])
    expect(both.refreshing).toBe(true)
    expect(both.runs.state === 'ready' ? [...both.runs.value.keys()] : []).toEqual(['a', 't'])
  })

  it('the drawer never opens on a text-only line\'s Text run (D69)', () => {
    const settings = { task: 'image-text', model: 's4-image', scen: '768/1024@512x512' }
    const s = imageScenario(settings)
    const loads = explorerLoads(I_INDEX, s, readExplorer(settings), imageCtx(settings), undefined, BUILT)
    const loaded = imageLoaded()
    for (const id of loads.textOnly) expect(drawerOf(loads.shown, loaded, id, s.shape, undefined, imageCtx(settings))).toBeUndefined()
    expect(drawerOf(loads.shown, loaded, loads.shown.runs[0]?.id, s.shape, undefined, imageCtx(settings))?.run.id).toBe(loads.shown.runs[0]?.id)
  })
})

// Slice 4 task 9 (D66-D70, D80): Image + text drawn as Text is, with its text-only lines, the line about them under the
// chart, the image tokens in line 3 and the chart's blob, from task 1's old facts.
describe('Image + text on the page (task 9)', () => {
  const unescape = (x: string) => x.replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  const blob = (html: string) => JSON.parse(unescape(/data-facts="([^"]*)"/.exec(html)?.[1] ?? '{}'))
  const notes = (html: string) => [...html.matchAll(/<p [^>]*data-chart-note="([^"]*)"[^>]*>([^<]*)<\/p>/g)].map((m) => [m[1], unescape(m[2] ?? '')])
  const line3 = (html: string) => drawn(html, '3')
  const imageView = (part: string | (typeof IMAGE_LINKS)[number]) => {
    const l = typeof part === 'string' ? imageLink(part) : part
    const settings = l.settings
    const s = imageScenario(settings)
    const asked = readExplorer(settings)
    const ctx = imageCtx(settings)
    const loads = explorerLoads(I_INDEX, s, asked, ctx, imageLoaded())
    const state: Loadable<ExplorerScenario> = { state: 'ready', value: s }
    const html = renderToStaticMarkup(
      <ExplorerView state={state} runs={{ state: 'ready', value: imageLoaded() }} compare={loads.compare} shown={loads.shown} power={powerFigures(settings)} ctx={ctx} index={I_INDEX} generated={I_INDEX.generated} {...NOOP} />,
    )
    return { l, s, html, loads, ctx }
  }

  it('the runs drawn, then one text-only line per run that has one, each marked in the blob, equal to the old page\'s', () => {
    let checked = 0
    for (const l of IMAGE_LINKS) {
      const { html } = imageView(l)
      const f = blob(html)
      const runs = f.series.filter((x: { textOnly?: unknown }) => !x.textOnly)
      const lines = f.series.filter((x: { textOnly?: unknown }) => x.textOnly)
      expect(runs.map((x: { run: string }) => x.run), l.name).toEqual(l.shown)
      expect(lines.map((x: { textOnly: { of: string; textRun: string; shape: string } }) => [x.textOnly.of, x.textOnly.textRun, x.textOnly.shape]), l.name).toEqual(
        l.textOnly.filter((t) => t.points.length && l.shown.includes(t.of)).map((t) => [t.of, t.textRun, t.shape]),
      )
      checked += lines.length
    }
    expect(checked).toBeGreaterThan(10)
  })

  it('the line about the paler lines under the chart, the old sentences reworded, before any colour line', () => {
    const { html, l } = imageView("s4-image's default")
    const under = notes(html)
    expect(under[0]?.[0]).toBe('text-only')
    expect(under[0]?.[1]).toBe(l.textOnlyNote.trim().replace(/^Dotted:/, 'Paler lines:'))
    const releases = notes(imageView('every release ticked').html).map((n) => n[0])
    expect(releases).toEqual(['text-only', 'colour'])
    expect(notes(imageView('a model where no server has a Text run').html)).toEqual([['text-only', 'No text-only run of these servers to draw.']])
    expect(notes(imageView('overlay=off').html)).toEqual([])
  })

  it('line 3 names each run\'s image tokens, and the blob holds them', () => {
    const { html, l } = imageView("s4-image's default")
    expect(line3(html)).toMatch(/\. Image tokens per request: RNGD ×4: 280; RTX PRO 6000 ×4: 276\. /)
    expect(blob(html).imageTokens).toEqual(Object.fromEntries(l.imageTokens.filter((t) => t.value !== null && l.shown.includes(t.run)).map((t) => [t.run, t.value])))
  })

  it('no text-only line in Batches\' columns or "copy all metrics"; copy\'s line 3 names the image tokens too', () => {
    const { html, l, s, loads, ctx } = imageView("s4-image's default")
    const heads = [...html.slice(html.indexOf('>Batches</h2>')).matchAll(/<th\b[^>]*data-run="([^"]+)"/g)].map((m) => m[1])
    expect(heads).toEqual(l.shown)
    const copied = shownCopyText(s, loads.shown, loads.compare, imageLoaded(), I_INDEX.generated, ctx)(32).split('\n')
    expect(copied[2]).toMatch(/Image tokens per request: RNGD ×4: 280; RTX PRO 6000 ×4: 276/)
    expect(copied.join('\n')).not.toMatch(/text only/)
  })
})

// B2 task 6, from task 5's picture: the closed Power and cost line broke between "10.2" and "kW". The kit's guide
// (FieldValue) puts a narrow no-break space between a number and its unit, so on the page every figure the portal
// writes with a unit (kW, W, s, ms, tok/s, TPS) is one word. The basis lines' data (the blob, every export) keeps its
// plain spaces (L12).
describe('a number and its unit are joined on the page (B2 task 6)', () => {
  const LOADED: Loadable<ReadonlyMap<string, LoadedRun>> = {
    state: 'ready',
    value: new Map(Object.entries(runsSample as unknown as Record<string, RunFile>).map(([id, f]) => [id, decodeRunFile(f)])),
  }
  const page = (settings: Record<string, string>) =>
    renderToStaticMarkup(<ExplorerView state={scenario(settings)} runs={LOADED} {...extras(scenario(settings), settings)} {...NOOP} />)
  // The text a reader sees: tags out, the blob attributes with them. A tag is a line break here, not a space, so two
  // elements side by side ("1024/1024" over the chart's "TPS PER USER") never read as a number and its unit.
  const shown = (html: string) => html.replace(/<[^>]+>/g, '\n').replace(/&amp;/g, '&')
  const UNIT = /(\d[\d.,]*)( |&nbsp;|\u00A0)+(kW|W|ms|s|tok\/s|TPS\/kW|TPS\/W|TPS)(?![\p{L}\p{N}])/gu
  const gaps = (html: string) => [...shown(html).matchAll(UNIT)].map((m) => m[0])
  const joined = (html: string) => (shown(html).match(/\d\u202F(kW|W|ms|s|tok\/s|TPS)/gu) ?? []).length
  it('the caption’s two lines, and Batches’ SLO line', () => {
    const html = page({ kw_rngd: '10.2' })
    expect(gaps(html)).toEqual([])
    // The caption keeps line 2's figure and its words where the chart shows no number (B2 L11): X as Concurrency.
    const conc = page({ kw_rngd: '10.2', x: 'conc' })
    expect(gaps(conc)).toEqual([])
    expect(drawnHtml(conc, 'compared')).toContain('at 20\u202Ftok/s per user')
    expect(shown(html)).toContain('server power, RNGD: 10.2\u202FkW, RTX PRO 6000: 6.5\u202FkW')
    expect(shown(html)).toMatch(/SLO 20\u202Ftok\/s per user: RNGD ×4/)
  })
  it('the rack chart’s heading and lines, and line 3’s rack power', () => {
    const html = page({ rackview: 'show', rack: '20' })
    expect(gaps(html)).toEqual([])
    expect(shown(html)).toContain('Users per rack at 20\u202Ftok/s per user')
    expect(shown(html)).toContain('20\u202FkW rack, filled with whole 8-card servers')
    expect(shown(html)).toContain('Rack power: 20\u202FkW')
  })
  it('Server power on the bar, and Output TPS on X as Concurrency', () => {
    for (const settings of [{ kw_rngd: '4' }, { x: 'conc', y: 'out' }] as Record<string, string>[]) {
      const html = page(settings)
      expect(gaps(html), JSON.stringify(settings)).toEqual([])
      expect(joined(html), JSON.stringify(settings)).toBeGreaterThan(0)
    }
  })
  it('the blob keeps plain spaces: it is what every export repeats (L12)', () => {
    const blob = /data-basis-lines="([^"]*)"/.exec(page({}))?.[1] ?? ''
    expect(blob).toContain('20 tok/s per user')
    expect(blob).not.toContain('\u202F')
  })
})

// B2 task 6 (L14): every link on the page that names a run is one RunLink, the kit's default link with the quiet
// underline; none is the inline variant's red line.
describe('run links (B2 task 6)', () => {
  const LOADED: Loadable<ReadonlyMap<string, LoadedRun>> = {
    state: 'ready',
    value: new Map(Object.entries(runsSample as unknown as Record<string, RunFile>).map(([id, f]) => [id, decodeRunFile(f)])),
  }
  const html = renderToStaticMarkup(
    <ExplorerView state={scenario({})} runs={LOADED} {...extras(scenario({}))} runHref={(id) => `#explorer?drawer=${id}`} {...NOOP} />,
  )
  const anchors = [...html.matchAll(/<a\b[^>]*>/g)].map((m) => m[0]).filter((a) => a.includes('drawer='))
  it('the caption’s run names and the Batches heads: two each, all RunLinks', () => {
    const line2 = drawnHtml(html, 'compared')
    const heads = html.slice(html.indexOf('>Batches</h2>'))
    expect([...line2.matchAll(/<a\b/g)]).toHaveLength(2)
    expect([...heads.matchAll(/<th\b[^>]*data-run="[^"]+"[^>]*>.*?<a\b[^>]*data-run-link=""/g)]).toHaveLength(2)
    expect(anchors).toHaveLength(4)
    for (const a of anchors) {
      expect(a).toContain('data-run-link=""')
      expect(a).toContain('data-variant="default"')
      expect(a).toContain('class="ui-link run-link"')
    }
  })
  it('a Batches head keeps its name with the line under it (Codex #5, slice 3 task 11)', () => {
    const heads = html.slice(html.indexOf('>Batches</h2>'))
    const labels = [...heads.matchAll(/<a\b[^>]*aria-label="([^"]+)"/g)].map((m) => m[1])
    expect(labels).toEqual(['RNGD ×4, furiosa-llm 2026.4.0', 'RTX PRO 6000 ×2, vLLM 0.12.0'])
  })
  it('no link on the page uses the inline variant', () => {
    expect(html).not.toContain('data-variant="inline"')
  })
})
