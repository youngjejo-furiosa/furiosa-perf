import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { decodeRunFile, type LoadedRun, type RunFile, type RunSummary } from '../data'
import sample from '../data/samples/index.sample.json'
import aiperfFile from '../data/samples/run-aiperf.json'
import legacyFile from '../data/samples/run-legacy.json'
import rerankFile from '../data/samples/run-rerank.sample.json'
import textFile from '../data/samples/run-text.sample.json'
import { D_LINKS, dloaded, drawerLink, drun } from '../domain/explorer-drawer.testing'
import { buildRunMethod } from '../domain/run-method'
import { RunMethod } from './run-method'

// What the Run method part puts in the page, read from server-rendered markup (no DOM in these tests). Picking a
// row from the keyboard and the address are checked in the browser (task 6 report).

const runs = sample.runs as RunSummary[]
const byId = (part: string) => runs.find((r) => r.id.includes(part))!
const draw = (run: RunSummary, file: unknown, asked: { shape?: string; batch?: string } = {}) =>
  renderToStaticMarkup(
    <RunMethod
      model={buildRunMethod(run, decodeRunFile(file as RunFile), asked)}
      surface="page"
      onBatchChange={() => {}}
      onShapeChange={() => {}}
    />,
  )
const unescape = (s: string) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const strip = (s: string) => unescape(s.replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ''))
const rows = (html: string) =>
  [...html.matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/g)].map((m) => ({
    attrs: m[1]!,
    cells: [...m[2]!.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/g)].map((c) => strip(c[1]!)),
    html: m[2]!,
  }))
const text = byId('H100-80GB-HBM3_2_vllm_0.11.0--baseline--text--Qwen3.6-27B-FP8')

describe('RunMethod: the three panels', () => {
  it('Server, Benchmark and Environment, in that order, each a level-2 heading', () => {
    const html = draw(text, textFile)
    expect([...html.matchAll(/<h2 [^>]*>([^<]*)<\/h2>/g)].map((m) => m[1])).toEqual(['Server', 'Benchmark', 'Environment'])
  })
  it('each a plain card with a 16 px title, as every Panel (B2 L4, question 5): not raised, since the command blocks are surface-muted themselves', () => {
    const html = draw(text, textFile)
    const cards = [...html.matchAll(/data-slot="card" class="ui-card"[^>]*>/g)].map((m) => m[0])
    expect(cards).toHaveLength(3)
    for (const c of cards) expect(c).toContain('data-variant="plain"')
    expect([...html.matchAll(/<h2 data-slot="heading" class="([^"]*)">/g)].map((m) => m[1])).toEqual(Array(3).fill('ui-heading ui-text-subhead'))
  })
})

describe('RunMethod: Benchmark', () => {
  it('the client under the title, the shape picker, then the picked batch’s command with its caption and Copy', () => {
    const html = draw(text, textFile, { shape: '1024/1024', batch: '16' })
    expect(html).toMatch(/<h2 [^>]*>Benchmark<\/h2><\/div><div[^>]*class="ui-card-description-part"[^>]*>vllm-bench<\/div>/)
    expect(html).toMatch(/<label [^>]*>Shape<\/label><button [^>]*role="combobox"/)
    expect(html).toMatch(/role="option" aria-selected="true"[^>]*data-value="1024\/1024"/)
    expect(html).toContain('aria-label="Client command"')
    expect(html).toContain(
      '<span class="command-block-caption">Full command of b16 for 1024/1024. Click a batch below to switch.</span>',
    )
    expect(html).toContain('--max-concurrency 16 \\\n    --num-prompts 64 \\\n    --save-result</pre>')
  })

  it('no client name: no line under the title', () => {
    const html = draw({ ...byId('legacy'), client: null }, { ...(legacyFile as RunFile), details: { ...legacyFile.details, commands: {} } })
    expect(html).not.toMatch(/Benchmark<\/h2><\/div><div[^>]*ui-card-description/)
  })

  it('the table: Batch, the options of each batch, then the parameters in the order first seen', () => {
    const [head, ...body] = rows(draw(text, textFile, { shape: '1024/1024' }))
    expect(head!.cells).toEqual(['Batch', 'Options of this batch', 'random-input-len', 'random-output-len', 'max-concurrency', 'num-prompts'])
    expect(body.map((r) => r.cells)).toEqual([
      ['b1', '--max-concurrency 1  --num-prompts 16', '1024', '1024', '1', '16'],
      ['b16', '--max-concurrency 16  --num-prompts 64', '1024', '1024', '16', '64'],
      ['b64', '--max-concurrency 64  --num-prompts 256', '1024', '1024', '64', '256'],
      ['b256', '--max-concurrency 256  --num-prompts 1024', '1024', '1024', '256', '1024'],
    ])
  })

  it('the picked batch’s row is the kit’s selected row, and its button is pressed; the others are not', () => {
    const body = rows(draw(text, textFile, { shape: '1024/1024', batch: '64' })).slice(1)
    expect(body.map((r) => /data-state="selected"/.test(r.attrs))).toEqual([false, false, true, false])
    expect(body.map((r) => /aria-pressed="true"/.test(r.html))).toEqual([false, false, true, false])
  })

  it('a batch with a command has a button in its batch cell; one without has plain text and cannot be picked', () => {
    const body = rows(draw(byId('legacy'), legacyFile)).slice(1)
    expect(body[0]!.html).toMatch(/<button [^>]*aria-pressed="true"[^>]*>b1<\/button>/)
    expect(body[0]!.attrs).toContain('run-method-pickable')
    expect(body[1]!.html).not.toContain('<button')
    expect(body[1]!.attrs).not.toContain('run-method-pickable')
    expect(body[1]!.cells.slice(0, 2)).toEqual(['b4', 'not recorded'])
  })

  it('a failed batch is quieter by colour, and keeps its button when it has a command', () => {
    const body = rows(draw(byId('rerank'), rerankFile, { shape: '4096/0#10' })).slice(1)
    expect(body[0]!.attrs).toContain('run-method-failed')
    expect(body[0]!.html).toContain('<button')
    expect(rows(draw(byId('legacy'), legacyFile))[2]!.attrs).toContain('run-method-failed')
  })

  it('some commands missing: the warning with the count, and the table has the options column', () => {
    const html = draw(byId('legacy'), legacyFile)
    expect([...html.matchAll(/data-variant="warning"[^>]*>([\s\S]*?)<\/div><\/div>/g)].map((m) => strip(m[1]!))).toEqual([
      '1 of 2 batches have no recorded command.',
    ])
  })

  it('no client command at all: the warning, no command block, and no options column', () => {
    const html = draw(byId('legacy'), { ...(legacyFile as RunFile), details: { ...legacyFile.details, commands: {} } })
    expect(html).toContain(
      'This run did not record its client command; the table shows what the client recorded about each batch instead.',
    )
    expect(html).not.toContain('Client command')
    expect(rows(html)[0]!.cells).toEqual(['Batch', 'max_concurrency', 'num_prompts', 'duration', 'completed', 'failed'])
    expect(rows(html).slice(1).some((r) => r.html.includes('<button'))).toBe(false)
  })

  it('a real AIPerf run: no shape picker, the warning, and a Batch header with no rows', () => {
    const html = draw(byId('aiperf-real-columns'), aiperfFile)
    expect(html).not.toContain('ui-select-trigger')
    expect(html).toContain('This run did not record its client command')
    expect(rows(html).map((r) => r.cells)).toEqual([['Batch']])
  })

  it('warnings are kit warning alerts', () => {
    expect(draw(byId('legacy'), legacyFile)).toMatch(/<div data-slot="alert" data-variant="warning" role="alert" class="ui-alert"/)
  })

  // The scroll box's name (scrollLabel) is set only while the table overflows, which needs a browser.
  it('the table names itself', () => {
    expect(draw(text, textFile)).toMatch(/<table [^>]*aria-label="Batches"/)
  })
})

describe('RunMethod: Environment', () => {
  it('a kit MetadataList: text as written, nested values as formatted JSON in the gap <pre>', () => {
    const html = draw(text, textFile)
    expect(html).toContain('class="ui-metadata-list"')
    expect(html).toContain('<pre class="run-method-json">{\n  &quot;os&quot;: &quot;Ubuntu 22.04.5 LTS&quot;,')
    const legacy = draw(byId('legacy'), legacyFile)
    expect(legacy).toMatch(/<dt[^>]*>Framework Version<\/dt><dd[^>]*>furiosa-llm_2026.3.0<\/dd>/)
  })

  it('null and false are shown as text', () => {
    const html = draw(byId('legacy'), { ...(legacyFile as RunFile), details: { environment: { a: null, b: false } } })
    expect(html).toMatch(/<dt[^>]*>a<\/dt><dd[^>]*>null<\/dd>/)
    expect(html).toMatch(/<dt[^>]*>b<\/dt><dd[^>]*>false<\/dd>/)
  })

  it('none recorded: "No environment was recorded."', () => {
    const html = draw(byId('legacy'), { ...(legacyFile as RunFile), details: {} })
    expect(html).toContain('>No environment was recorded.<')
    expect(html).not.toContain('ui-metadata-list"><div')
  })
})

// The drawer surface (slice 3, plan task 8; D46): headed sections at level 3, no cards, no shape picker, no batch
// table; the server command and flags as on the page; the command of the batch shown, never another batch's (Codex 7);
// the environment as on the page, inside a closed Collapsible. Read on the drawer sample's runs (task 1's links).
const drawDrawer = (run: RunSummary, loaded: LoadedRun, shape: string, batch: string | undefined) =>
  renderToStaticMarkup(<RunMethod model={buildRunMethod(run, loaded, { shape, batch })} surface="drawer" batch={batch} />)
const drawPage = (run: RunSummary, loaded: LoadedRun, shape: string, batch: string | undefined) =>
  renderToStaticMarkup(
    <RunMethod model={buildRunMethod(run, loaded, { shape, batch })} surface="page" onBatchChange={() => {}} onShapeChange={() => {}} />,
  )
const dl = (part: string) => {
  const l = drawerLink(part)
  return { l, run: drun(l.id), loaded: dloaded(l.id) }
}
// The <pre> of each command block, by its label, as text.
const blocks = (html: string) =>
  Object.fromEntries(
    [...html.matchAll(/aria-label="([^"]+)" role="group" class="[^"]*command-block[^"]*"[^>]*>[\s\S]*?<pre class="command-block-text">([\s\S]*?)<\/pre>/g)].map((m) => [
      m[1]!,
      unescape(m[2]!),
    ]),
  )
const flagsOf = (html: string) => [...html.matchAll(/<code[^>]*>([\s\S]*?)<\/code>/g)].map((m) => unescape(m[1]!))
// Each environment label and value, as text: the <dl> after the Environment heading.
const envOf = (html: string) => {
  const at = html.indexOf('>Environment<')
  const part = html.slice(at)
  return [...part.matchAll(/<dt[^>]*>([\s\S]*?)<\/dt><dd[^>]*>([\s\S]*?)<\/dd>/g)].map((m) => ({ key: strip(m[1]!), value: strip(m[2]!) }))
}
const headings = (html: string, level: number) =>
  [...html.matchAll(new RegExp(`<h${level}\\b[^>]*>([\\s\\S]*?)</h${level}>`, 'g'))].map((m) => strip(m[1]!))

describe('RunMethod surface="drawer": its sections', () => {
  const { l, run, loaded } = dl('RNGD run at b32')
  const html = drawDrawer(run, loaded, l.scen, '32')

  it('Server, Benchmark and Environment, in that order, each a level-3 heading; no level-2 heading', () => {
    expect(headings(html, 3)).toEqual(['Server', 'Benchmark', 'Environment'])
    expect(headings(html, 2)).toEqual([])
  })

  it('no cards, no shape picker, no batch table', () => {
    expect(html).not.toContain('ui-card')
    expect(html).not.toContain('role="combobox"')
    expect(html).not.toContain('<table')
  })

  it('the client under the Benchmark heading', () => {
    expect(html).toMatch(/>Benchmark<\/h3><p class="run-method-client">vllm-bench<\/p>/)
  })
})

describe('RunMethod surface="drawer": Server, as on the page', () => {
  it('the server command with Copy, and its feature flags', () => {
    const { l, run, loaded } = dl('RNGD run at b32')
    const html = drawDrawer(run, loaded, l.scen, '32')
    expect(blocks(html)['Server command']).toBe(l.server)
    expect(flagsOf(html)).toEqual(l.flags)
    expect(html).toMatch(/aria-label="Server command"[\s\S]*?<button[^>]*>Copy<\/button>/)
  })

  it('none recorded: as on the page', () => {
    const { l, run, loaded } = dl('no server command recorded')
    expect(drawDrawer(run, loaded, l.scen, '1')).toContain(`>${l.serverMissing}<`)
  })
})

describe('RunMethod surface="drawer": Benchmark, the batch shown (Codex 7)', () => {
  it('a batch with a command: its own command, with Copy and the caption', () => {
    const { l, run, loaded } = dl('RNGD run at b32')
    const html = drawDrawer(run, loaded, l.scen, '32')
    expect(blocks(html)['Client command']?.replace(/ \\\n {4}/g, ' ')).toBe(l.exact?.command)
    expect(html).toContain('<span class="command-block-caption">Full command of b32 for 1024/1024</span>')
  })

  it('b64 with numbers and no command: "No command was recorded for b64.", no command block, slice 1’s count note; the page shows b1’s', () => {
    const { l, run, loaded } = dl('b64 has numbers but no recorded command')
    const drawer = drawDrawer(run, loaded, l.scen, '64')
    expect(drawer).toContain('>No command was recorded for b64.<')
    expect(blocks(drawer)['Client command']).toBeUndefined()
    expect(drawer).toContain('>1 of 7 batches have no recorded command.<')
    expect(drawer).toMatch(/data-variant="warning"[^>]*>[\s\S]*?1 of 7 batches have no recorded command\./)
    const page = drawPage(run, loaded, l.scen, '64')
    expect(blocks(page)['Client command']?.replace(/ \\\n {4}/g, ' ')).toBe(l.pickedCommand)
  })

  it('a run with no command at any batch: the line, and the note without the table', () => {
    const { l, run, loaded } = dl('a run with no recorded command at any batch')
    const html = drawDrawer(run, loaded, l.scen, '16')
    expect(html).toContain('>No command was recorded for b16.<')
    expect(html).toContain('>This run did not record its client command for any batch.<')
    expect(html).not.toContain('the table shows')
  })
})

describe('RunMethod surface="drawer": Environment, folded', () => {
  it('inside a closed kit Collapsible whose trigger is the level-3 heading', () => {
    const { l, run, loaded } = dl('RNGD run at b32')
    const html = drawDrawer(run, loaded, l.scen, '32')
    expect(html).toMatch(/<div data-slot="collapsible" class="ui-collapsible[^"]*" data-state="closed">/)
    expect(html).toMatch(/<h3[^>]*><button[^>]*aria-expanded="false"[^>]*class="ui-collapsible-trigger[^"]*"[^>]*>Environment/)
    expect(html).toMatch(/data-slot="collapsible-content"[^>]*data-state="closed"[^>]*inert=""/)
  })

  it('none recorded: as on the page', () => {
    const { l, run, loaded } = dl('no environment recorded')
    expect(drawDrawer(run, loaded, l.scen, '1')).toContain(`>${l.environmentMissing}<`)
  })
})

describe('RunMethod: both surfaces hold the same server command, flags and environment values (task 8 gate)', () => {
  for (const l of D_LINKS) {
    it(l.name, () => {
      const run = drun(l.id)
      const loaded = dloaded(l.id)
      const batch = l.asked === null ? undefined : String(l.asked)
      const page = drawPage(run, loaded, l.scen, batch)
      const drawer = drawDrawer(run, loaded, l.scen, batch)
      expect(blocks(drawer)['Server command']).toBe(blocks(page)['Server command'])
      expect(blocks(drawer)['Server command'] ?? null).toBe(l.server)
      expect(flagsOf(drawer)).toEqual(flagsOf(page))
      expect(flagsOf(drawer)).toEqual(l.flags)
      expect(envOf(drawer)).toEqual(envOf(page))
      expect(envOf(drawer)).toEqual(l.environment)
    })
  }
})
