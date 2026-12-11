import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { decodeRunFile, type RunFile, type RunSummary } from '../data'
import sample from '../data/samples/index.sample.json'
import aiperfFile from '../data/samples/run-aiperf.json'
import legacyFile from '../data/samples/run-legacy.json'
import rerankFile from '../data/samples/run-rerank.sample.json'
import textFile from '../data/samples/run-text.sample.json'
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
})

describe('RunMethod: Benchmark', () => {
  it('the client under the title, the shape picker, then the picked batch’s command with its caption and Copy', () => {
    const html = draw(text, textFile, { shape: '1024/1024', batch: '16' })
    expect(html).toMatch(/<h2 [^>]*>Benchmark<\/h2><\/div><div[^>]*class="ui-card-description-part"[^>]*>vllm-bench<\/div>/)
    expect(html).toMatch(/<label [^>]*>Shape<\/label><button [^>]*role="combobox"/)
    expect(html).toMatch(/role="option" aria-selected="true"[^>]*data-value="1024\/1024"/)
    expect(html).toContain('aria-label="Client command"')
    expect(html).toContain(
      '<span class="command-block-caption">Full command of b16 · 1024/1024 — click a batch below to switch</span>',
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
