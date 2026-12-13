import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Featured, Loadable, LoadedRun, SiteIndex } from '../../data/types'
import sample from '../../data/samples/explorer-scenario.sample.json'
import { compareOf, withSwaps } from '../../domain/explorer/compare'
import { readExplorer, resolveScenario, type ExplorerScenario } from '../../domain/explorer/state'
import { powerFigures, serverPower } from '../../domain/server-power'
import { decodeRunFile } from '../../data/point'
import type { RunFile } from '../../data/types'
import runsSample from '../../data/samples/explorer-runs.sample.json'
import { CHANGES, ExplorerView, GROUPS, pairCopyText, POWER, runsToLoad } from './explorer-page'

const INDEX = sample.index as unknown as SiteIndex
const FEATURED = sample.featured as Featured
const scenario = (settings: Record<string, string>): Loadable<ExplorerScenario> => ({
  state: 'ready',
  value: resolveScenario(INDEX, FEATURED, readExplorer(settings)),
})
const NOOP = {
  onTask() {}, onModel() {}, onShape() {}, onSlo() {}, onView() {}, onShortcut() {}, onCount() {}, onY() {}, onX() {}, onPower() {}, onTable() {}, onSelect() {},
}
const NO_RUNS: Loadable<ReadonlyMap<string, LoadedRun>> = { state: 'ready', value: new Map() }
const CTX = { serverPower: serverPower({}), scale: 'measured' as const }
// What ExplorerPage hands the view besides the scenario: the Compare model and the power figures of the address.
const extras = (state: Loadable<ExplorerScenario>, settings: Record<string, string> = {}) => ({
  compare: state.state === 'ready' ? compareOf(INDEX, state.value, readExplorer(settings), undefined, CTX) : undefined,
  power: powerFigures(settings),
  ctx: { serverPower: serverPower(settings), scale: 'measured' as const },
})
const draw = (state: Loadable<ExplorerScenario>, runs: Loadable<ReadonlyMap<string, LoadedRun>> = NO_RUNS, settings: Record<string, string> = {}) =>
  renderToStaticMarkup(<ExplorerView state={state} runs={runs} {...extras(state, settings)} {...NOOP} />)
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

  it('the control column holds the four groups, always, in order; Model and scenario holds its controls', () => {
    const html = draw(scenario({}))
    const column = html.slice(html.indexOf('side-page-column'), html.indexOf('side-page-main'))
    // Each title a level-2 heading; Power and cost's also holds its values while closed: its start is the title.
    const titles = [...column.matchAll(/<h2\b[^>]*>(.*?)<\/h2>/g)].map((m) => (m[1] ?? '').replace(/<[^>]+>/g, ''))
    expect(titles.slice(0, 3)).toEqual(['Model and scenario', 'Compare', 'Chart'])
    expect(titles[3]).toMatch(/^Power and cost/)
    expect(titles).toHaveLength(4)
    expect([...GROUPS.map((g) => g.title), POWER.title]).toEqual([...titles.slice(0, 3), 'Power and cost'])
    for (const label of ['>Task<', '>Model<', '>Shape · ISL / OSL<', '>SLO · tok/s per user<']) expect(column).toContain(label)
  })

  it('Compare, Chart and Power and cost hold their controls', () => {
    const html = draw(scenario({}))
    const column = html.slice(html.indexOf('side-page-column'), html.indexOf('side-page-main'))
    for (const label of ['vs RTX PRO 6000', 'Across releases', 'Pick runs…', '>Device counts<', '>RNGD<', '>RTX PRO 6000<',
      '>Y axis · metric<', '>X axis<', '>Server power · kW<', '>Rack power · kW<']) expect(column, label).toContain(label)
    const at = (s: string) => column.indexOf(s)
    expect(at('vs RTX PRO 6000')).toBeLessThan(at('>Y axis · metric<'))
    expect(at('>Y axis · metric<')).toBeLessThan(at('>Server power · kW<'))
  })

  it('closed, Power and cost shows its values under its title; open, it does not', () => {
    const settings = { kw_rngd: '4' }
    const closed = draw(scenario(settings), NO_RUNS, settings)
    const trigger = (html: string) => /<h2 class="ui-accordion-heading">(?:(?!<\/h2>).)*Power and cost(?:(?!<\/h2>).)*<\/h2>/.exec(html)?.[0] ?? ''
    expect(trigger(closed)).toContain('Server power: RNGD 4 kW · RTX PRO 6000 6.5 kW · H100 10.2 kW · H200 10.2 kW')
    expect(trigger(closed)).toContain('Rack power: 15 kW')
    const open = renderToStaticMarkup(
      <ExplorerView state={scenario(settings)} runs={NO_RUNS} {...extras(scenario(settings), settings)} powerOpen {...NOOP} />,
    )
    expect(trigger(open)).not.toContain('Server power:')
  })

  // Designer, 12 Dec: only Power and cost folds. The other three are always open, with no fold control.
  it('only Power and cost folds: closed by default, open when the page says; the other groups have no fold control', () => {
    const column = (html: string) => html.slice(html.indexOf('side-page-column'), html.indexOf('side-page-main'))
    const states = (html: string) => [...html.matchAll(/class="ui-accordion-item"[^>]*data-state="(open|closed)"/g)].map((m) => m[1])
    const closed = column(draw(scenario({})))
    expect(states(closed)).toEqual(['closed'])
    expect([...closed.matchAll(/<h2\b[^>]*>(.*?)<\/h2>/g)].filter((m) => /<button/.test(m[1] ?? '')).map((m) => (m[1] ?? '').replace(/<[^>]+>/g, '')))
      .toEqual([expect.stringMatching(/^Power and cost/)])
    const open = column(renderToStaticMarkup(<ExplorerView state={scenario({})} runs={NO_RUNS} {...extras(scenario({}))} powerOpen {...NOOP} />))
    expect(states(open)).toEqual(['open'])
  })

  it('the main column: the chart under its basis line 1 (what is shown), then Batches', () => {
    const main = draw(scenario({})).split('side-page-main')[1] ?? ''
    const titles = [...main.matchAll(/<h2 [^>]*>([^<]+)<\/h2>/g)].map((m) => m[1])
    expect(titles).toEqual(['gemma-4-31B-it-FP8-block · Text · 1024/1024', 'Batches'])
  })

  it('offers the tasks with runs as one row of chips, the shown one pressed, beside the not-rebuilt line', () => {
    const html = draw(scenario({ task: 'image-text' }))
    // The Task row: the chip group named by the "Task" label (Compare and Chart have chip rows of their own).
    const taskId = /<label [^>]*id="([^"]+)"[^>]*>Task<\/label>/.exec(html)?.[1]
    const row = new RegExp(`<div data-slot="toggle-group" role="radiogroup"[^>]*aria-labelledby="${taskId}"[^>]*>(.*?)</div>`).exec(html)?.[1] ?? ''
    expect(row.match(/role="radio"/g)?.length).toBe(4)
    expect(html).toMatch(/aria-checked="true"[^>]*>Image \+ text|>Image \+ text<\/button>/)
  })

  // Codex 21: the deferred-view message is one line in the page, not a second page head.
  it('says a task or view not rebuilt yet in one line, with no second page title', () => {
    for (const [settings, words] of [
      [{ task: 'image-text' }, 'Image + text is not rebuilt yet.'],
      [{ task: 'embedding' }, 'Embedding is not rebuilt yet.'],
      [{ view: 'releases' }, 'Across releases is not rebuilt yet.'],
      [{ view: 'runs' }, 'Pick runs… is not rebuilt yet.'],
    ] as const) {
      const html = draw(scenario(settings))
      expect(html).toContain(words)
      expect(headings(html)).toBe(1)
      // The line is in the main column, in place of the chart and Batches; the column stays.
      const [column = '', main = ''] = html.split('side-page-main')
      expect(main).toContain(words)
      expect(main).not.toMatch(/>Chart<\/h2>|>Batches<\/h2>/)
      expect(column).toContain('>Model and scenario<')
    }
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
  it('loads the pair Compare resolved, or every candidate for Best per side, and nothing for a view not rebuilt (D29)', () => {
    const s = scenario({})
    const pair = extras(s).compare!
    expect(runsToLoad(s.state === 'ready' ? s.value : undefined, pair)).toEqual([pair.rngd!.id, pair.rtx!.id])
    const best = scenario({ counts: 'best' })
    const pending = extras(best, { counts: 'best' }).compare!
    expect(runsToLoad(best.state === 'ready' ? best.value : undefined, pending)).toEqual(pending.toLoad)
    expect(pending.toLoad.length).toBeGreaterThan(2)
    const releases = scenario({ view: 'releases' })
    expect(runsToLoad(releases.state === 'ready' ? releases.value : undefined, extras(releases).compare)).toEqual([])
    // Across releases still shows the RNGD count row: under Best per side its count needs the scores, so the
    // candidates load there too; without them the row lost its count (Codex, task 11).
    const bestReleases = scenario({ view: 'releases', counts: 'best' })
    const waiting = extras(bestReleases, { view: 'releases', counts: 'best' }).compare!
    expect(waiting.pending).toBe(true)
    expect(runsToLoad(bestReleases.state === 'ready' ? bestReleases.value : undefined, waiting)).toEqual(waiting.toLoad)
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
    (new RegExp(`<span data-basis="${n}"[^>]*>(.*?)</span></div>`).exec(html)?.[1] ?? '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&')
  const hrefs = (html: string) =>
    [...(new RegExp('<span data-basis="2"[^>]*>(.*?)</span></div>').exec(html)?.[1] ?? '').matchAll(/href="([^"]*)"/g)].map((m) => (m[1] ?? '').replace(/&amp;/g, '&'))
  it('the basis lines of the pair: the runs as links through runHref, the multiple, the dates and the data’s date (D25)', () => {
    const s = scenario({})
    const pair = extras(s).compare!
    const html = renderToStaticMarkup(
      <ExplorerView state={s} runs={LOADED} {...extras(s)} generated={INDEX.generated} runHref={(id, shape) => `#run?id=${id}&scen=${shape}`} {...NOOP} />,
    )
    expect(line(html, 2)).toBe('RNGD ×4 · furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2 · vLLM 0.12.0 → 2.0× the tokens per second per kW at 20 tok/s per user')
    expect(line(html, 3)).toBe('Runs measured 3 Nov and 10 Nov 2026 · data as of 11 Dec 2026 · server power: RNGD 3 kW, RTX PRO 6000 6.5 kW')
    expect(hrefs(html)).toEqual([`#run?id=${pair.rngd!.id}&scen=1024/1024`, `#run?id=${pair.rtx!.id}&scen=1024/1024`])
  })
  it('a model with no RTX PRO 6000 run says so; Best per side names no missing side while it waits for its files', () => {
    const none = scenario({ model: 'no-client-command' })
    const html = renderToStaticMarkup(<ExplorerView state={none} runs={LOADED} {...extras(none, { model: 'no-client-command' })} generated={INDEX.generated} {...NOOP} />)
    expect(line(html, 2)).toBe('RNGD ×4 · furiosa-llm 2026.4.0. No RTX PRO 6000 run for this model and shape.')
    const settings = { model: 'explorer-best-layout', counts: 'best' }
    const best = scenario(settings)
    const waiting = renderToStaticMarkup(<ExplorerView state={best} runs={NO_RUNS} {...extras(best, settings)} {...NOOP} />)
    expect(waiting).not.toContain('data-basis="2"')
    expect(waiting).not.toMatch(/No RNGD|No RTX/)
    // Once scored: the winning runs, the layout run named with its layout (answer 6), with their multiple.
    const scored = compareOf(INDEX, (best as { value: ExplorerScenario }).value, readExplorer(settings), LOADED.state === 'ready' ? LOADED.value : undefined, CTX)
    const done = renderToStaticMarkup(<ExplorerView state={best} runs={LOADED} {...extras(best, settings)} compare={scored} {...NOOP} />)
    expect(line(done, 2)).toBe(
      'RNGD ×4 tp2-dp2 · furiosa-llm 2026.4.0 vs RTX PRO 6000 ×1 · vLLM 0.12.0 → 2.4× the tokens per second per kW at 20 tok/s per user',
    )
  })
  it('the header’s multiple is the arrow’s, on the page (Codex 23)', () => {
    const s = scenario({})
    const html = draw(s, LOADED)
    expect(/data-basis-multiple[^>]*>([^<]*)</.exec(html)?.[1]).toBe('2.0×')
    expect([...html.matchAll(/class="ui-pareto-chart-multiplier"[^>]*>([^<]*)</g)].map((m) => m[1])).toEqual(['2.0×'])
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
    expect(html).toMatch(/<table [^>]*aria-label="Batches · TPOT p99"/)
    expect(html).toMatch(/data-batches-slo[^>]*>.*SLO 20 tok\/s per user: RNGD ×4 between b\d+ and b\d+ · RTX PRO 6000 ×2 between b\d+ and b\d+</)
  })
  it('no table while the run files arrive', () => {
    expect(batches(draw(scenario({}), { state: 'loading' }))).not.toContain('<table')
  })
  it('the table follows Y while no metric is picked, and stays on a picked one when Y changes (D26)', () => {
    const table = (settings: Record<string, string>) =>
      /<table [^>]*aria-label="Batches · ([^"]+)"/.exec(batches(renderToStaticMarkup(<ExplorerView state={scenario(settings)} runs={LOADED} {...extras(scenario(settings), settings)} {...NOOP} />)))?.[1]
    expect(table({})).toBe('TPS per kW')
    expect(table({ y: 'out' })).toBe('Output TPS')
    expect(table({ y: 'out', table: 'tpot99' })).toBe('TPOT p99')
    expect(table({ y: 'ttft50', table: 'tpot99' })).toBe('TPOT p99')
  })
  it('the selected batch is the page’s: its row selected, with "copy all metrics" whose text is copyRowText', () => {
    const s = scenario({})
    const html = batches(renderToStaticMarkup(<ExplorerView state={s} runs={LOADED} {...extras(s)} selected={32} {...NOOP} />))
    expect(/<tr[^>]*data-batch="32"[^>]*>/.exec(html)?.[0]).toMatch(/aria-selected="true"/)
    expect(html).toContain('Copy all metrics')
    expect(batchesCopy(s, 32)).toMatch(/^gemma-4-31B-it-FP8-block · Text · 1024\/1024\n.*\n.*\nMetric at b32\tRNGD ×4 · furiosa-llm 2026.4.0\tRTX PRO 6000 ×2 · vLLM 0.12.0\nTPS per kW\t/)
  })
  it('a swapped count is said in line 2 and in the column; after the rewrite, from the swaps the page keeps; "copy all metrics" carries it (13 Dec)', () => {
    const asked = { model: 'gemma-4-31B-it-FP8-block', counts: 'hand', rn: '16', gn: '2' }
    const written = { ...asked, rn: '8' }
    const column = (html: string) => html.slice(html.indexOf('side-page-column'), html.indexOf('side-page-main'))
    const line = (html: string, n: number) =>
      (new RegExp(`<span data-basis="${n}"[^>]*>(.*?)</span></div>`).exec(html)?.[1] ?? '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&')
    const want = /^RNGD ×8 \(×16 not measured\) · furiosa-llm 2026\.4\.0 vs RTX PRO 6000 ×2 · vLLM 0\.12\.0/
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
    const copied = pairCopyText(s.value, withSwaps(extras(s, written).compare!, { rngd: 16 }), LOADED.value, INDEX.generated, CTX)(32)
    expect(copied.split('\n')[1]).toMatch(want)
  })
  // The text the page hands "copy all metrics": copyRowText of the pair, under the chart's basis lines.
  const batchesCopy = (s: Loadable<ExplorerScenario>, conc: number) => {
    if (s.state !== 'ready' || LOADED.state !== 'ready') throw new Error('not ready')
    return pairCopyText(s.value, extras(s).compare!, LOADED.value, INDEX.generated, CTX)(conc)
  }
})

describe('CHANGES: what each control writes to the address (D17)', () => {
  const s = resolveScenario(INDEX, FEATURED, readExplorer({}))
  it('Task replaces the address', () => {
    expect(CHANGES.task('image-text', s)).toEqual({ patch: { task: 'image-text' }, history: 'replace' })
  })
  it('Model and Shape add a history entry, so Back undoes them', () => {
    expect(CHANGES.model('Qwen3.6-27B-FP8', s)).toEqual({ patch: { model: 'Qwen3.6-27B-FP8' }, history: 'push' })
    expect(CHANGES.shape('128/128', s)).toEqual({ patch: { scen: '128/128' }, history: 'push' })
  })
  it('choosing the model or shape already shown writes nothing, so Back has no empty step', () => {
    expect(CHANGES.model(s.model!, s)).toBeUndefined()
    expect(CHANGES.shape(s.shape!, s)).toBeUndefined()
  })
  it('SLO replaces; an emptied field or a number not above zero removes the key, so the default 20 shows', () => {
    expect(CHANGES.slo(35, s)).toEqual({ patch: { slo: 35 }, history: 'replace' })
    expect(CHANGES.slo(12.5, s)).toEqual({ patch: { slo: 12.5 }, history: 'replace' })
    for (const v of [null, 0, -3, Number.NaN]) expect(CHANGES.slo(v, s)).toEqual({ patch: { slo: null }, history: 'replace' })
  })
})

describe('CHANGES: Compare, Chart, Power and cost (D17; decision 8, Codex 17)', () => {
  const s = resolveScenario(INDEX, FEATURED, readExplorer({}))
  const compare = compareOf(INDEX, s, {}, undefined, CTX)!
  it('a view adds a history entry; the view shown writes nothing; picking a view always writes `view` (D18)', () => {
    expect(CHANGES.view('releases', s)).toEqual({ patch: { view: 'releases' }, history: 'push' })
    expect(CHANGES.view('vs', s)).toBeUndefined()
    const ticked = resolveScenario(INDEX, FEATURED, readExplorer({ on: compare.rngd!.id }))
    expect(ticked.view).toBe('runs')
    expect(CHANGES.view('vs', ticked)).toEqual({ patch: { view: 'vs' }, history: 'push' })
  })
  it('a shortcut adds a history entry; clicking the active one ("" from the chip row) writes nothing', () => {
    expect(CHANGES.shortcut('best', compare)).toEqual({ patch: { counts: 'best', rn: null, gn: null }, history: 'push' })
    expect(CHANGES.shortcut('', compare)).toBeUndefined()
    expect(CHANGES.shortcut('same', compare)).toBeUndefined()
  })
  it('a count adds a history entry and writes both counts; the count drawn writes nothing', () => {
    expect(CHANGES.count('rngd', '8', compare)).toEqual({ patch: { counts: 'hand', rn: 8, gn: 2 }, history: 'push' })
    expect(CHANGES.count('rngd', '4', compare)).toBeUndefined()
  })
  it('Y and X replace the address; the one drawn, an unbuilt metric or an unknown value writes nothing', () => {
    expect(CHANGES.y('out', s)).toEqual({ patch: { y: 'out' }, history: 'replace' })
    expect(CHANGES.y('tps_kw', s)).toBeUndefined()
    expect(CHANGES.y('custom', s)).toBeUndefined()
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
  })
  it('server power replaces the address, as kw_<family>; emptied, the key goes', () => {
    expect(CHANGES.power('rngd', 4, {})).toEqual({ patch: { kw_rngd: 4 }, history: 'replace' })
    expect(CHANGES.power('rtx', null, { kw_rtx: '7' })).toEqual({ patch: { kw_rtx: null }, history: 'replace' })
    expect(CHANGES.power('rngd', 3, {})).toBeUndefined()
  })
})
