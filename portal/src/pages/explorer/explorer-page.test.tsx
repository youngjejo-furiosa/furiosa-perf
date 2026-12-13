import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Featured, Loadable, LoadedRun, SiteIndex } from '../../data/types'
import sample from '../../data/samples/explorer-scenario.sample.json'
import { compareOf, withSwaps, type CompareModel } from '../../domain/explorer/compare'
import { resolveShown } from '../../domain/explorer/shown'
import { readExplorer, resolveScenario, type ExplorerScenario } from '../../domain/explorer/state'
import { powerFigures, serverPower } from '../../domain/server-power'
import { decodeRunFile } from '../../data/point'
import type { RunFile } from '../../data/types'
import runsSample from '../../data/samples/explorer-runs.sample.json'
import { createFakeWindow } from '../../settings/fake-window'
import { createSettingsStore } from '../../settings/store'
import { CHANGES, DRAWER, DRAWER_MARK, drawerOf, ExplorerView, GROUPS, isPlainClick, POWER, runsToLoad, shownCopyText, swapNoteKey } from './explorer-page'
import { R_FEATURED, R_INDEX, R_LINKS, R_LOADED, releasesLink, settingsOf, CTX as R_CTX } from '../../domain/explorer-releases.testing'
import { P_LINKS, P_LOADED, picksLink } from '../../domain/explorer-picks.testing'
import { goneTitle, rowNames } from '../../domain/explorer/run-list'
import { shownChanges, shownPoints } from '../../domain/explorer/shown'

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
// What ExplorerPage hands the view besides the scenario: the Compare model, the runs drawn (D33) and the power
// figures of the address. `compare` given: that model (Best per side once scored), with the runs it draws.
const extras = (state: Loadable<ExplorerScenario>, settings: Record<string, string> = {}, given?: CompareModel) => {
  const compare = given ?? (state.state === 'ready' ? compareOf(INDEX, state.value, readExplorer(settings), undefined, CTX) : undefined)
  return {
    compare,
    shown: state.state === 'ready' ? resolveShown(INDEX, state.value, readExplorer(settings), compare) : undefined,
    power: powerFigures(settings),
    ctx: { serverPower: serverPower(settings), scale: 'measured' as const },
  }
}
const draw = (state: Loadable<ExplorerScenario>, runs: Loadable<ReadonlyMap<string, LoadedRun>> = NO_RUNS, settings: Record<string, string> = {}) =>
  renderToStaticMarkup(<ExplorerView state={state} runs={runs} {...extras(state, settings)} {...NOOP} />)
const ids = (xs: readonly { id: string }[]) => xs.map((x) => x.id)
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
  // Pick runs… is drawn from slice 3 task 7 (Codex 1): only the tasks not rebuilt say so.
  it('says a task not rebuilt yet in one line, with no second page title; Pick runs… is drawn', () => {
    expect(draw(scenario({ view: 'runs' }))).not.toContain('is not rebuilt yet')
    for (const [settings, words] of [
      [{ task: 'image-text' }, 'Image + text is not rebuilt yet.'],
      [{ task: 'embedding' }, 'Embedding is not rebuilt yet.'],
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
    // A task not rebuilt loads nothing, whatever its runs.
    const image = scenario({ task: 'image-text' })
    expect(runsToLoad(image.state === 'ready' ? image.value : undefined, extras(image, { task: 'image-text' }).shown)).toEqual([])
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
    const done = renderToStaticMarkup(<ExplorerView state={best} runs={LOADED} {...extras(best, settings, scored)} {...NOOP} />)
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
  it('a selected batch the table lacks selects nothing (b=512 on the default pair)', () => {
    const s = scenario({ b: '512' })
    if (s.state !== 'ready') throw new Error('not ready')
    const html = batches(renderToStaticMarkup(<ExplorerView state={s} runs={LOADED} {...extras(s)} selected={readExplorer({ b: '512' }).b} {...NOOP} />))
    expect(html).not.toContain('aria-selected="true"')
    expect(html).not.toContain('Copy all metrics')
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
    (new RegExp(`<span data-basis="${n}"[^>]*>(.*?)</span></div>`).exec(html)?.[1] ?? '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&')
  const columns = (html: string) => [...html.slice(html.indexOf('>Batches</h2>')).matchAll(/<th\b[^>]*data-run="([^"]+)"/g)].map((m) => m[1])
  const count = (html: string, cls: string) => html.match(new RegExp(`class="${cls}"`, 'g'))?.length ?? 0
  const note = (html: string) => /<p [^>]*data-chart-note=""[^>]*>([^<]*)<\/p>/.exec(html)?.[1]?.replace(/&amp;/g, '&')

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
      '2026.3.0, 2026.3.0b3, 2026.3.0b1 and 2026.2.0 are drawn in the same colour; the chart has two shades for each hardware. The read-out and Batches name each.',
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
    expect(line(html, 2)).toBe('RNGD ×8 · furiosa-llm 2026.4.0, the only release with a run at ×8 for this model and shape.')
    expect(line(html, 3)).toBe('Run measured 24 Nov 2026 · data as of 13 Dec 2026 · server power: RNGD 3 kW')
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
  const unescape = (x: string) => x.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'")
  const line = (html: string, n: number) => unescape((new RegExp(`<span data-basis="${n}"[^>]*>(.*?)</span></div>`).exec(html)?.[1] ?? '').replace(/<[^>]+>/g, ''))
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
    expect(line(html, 2)).toContain('RNGD ×4 tp2-dp2 · furiosa-llm 2026.4.0 · max-num-seqs=64')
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
