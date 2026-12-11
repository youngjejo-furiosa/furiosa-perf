import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { RunLoadable, RunSummary, SiteIndex } from '../data'
import sample from '../data/samples/index.sample.json'
import { RunDetailsView } from './run-details'

const runs = (sample as SiteIndex).runs
const byId = (part: string) => runs.find((r) => r.id.includes(part))!
const ready = (run: RunSummary): RunLoadable => ({ state: 'ready', value: { run, loaded: { points: [], details: {} } } })
const backHref = (run: RunSummary) => `#explorer?model=${run.model}`
const h1 = (html: string) => [...html.matchAll(/<h1\b[^>]*>([^<]*)<\/h1>/g)].map((m) => m[1])

describe('Run details: the head', () => {
  it('the back link to Explorer, the title, the model ID as written and the run line', () => {
    const run = byId('tp2-dp2')
    const html = renderToStaticMarkup(<RunDetailsView id={run.id} state={ready(run)} backHref={backHref} />)
    expect(html).toMatch(/<a [^>]*href="#explorer\?model=gemma-4-31B-it-FP8-block"[^>]*>← Explorer · gemma-4-31B-it-FP8-block<\/a>/)
    expect(h1(html)).toEqual(['Run details'])
    expect(html).toContain(
      '<p class="page-head-description page-head-data">google/gemma-4-31B-it-FP8-block<br/>FURIOSA RNGD ×4 tp2-dp2 · furiosa-llm 2026.4.0 · baseline · text · measured 2026-11-03 03:00 UTC</p>',
    )
  })

  it('a variant, written into the run line as recorded', () => {
    const run = byId('max_soft_tokens-560')
    const html = renderToStaticMarkup(<RunDetailsView id={run.id} state={ready(run)} backHref={backHref} />)
    expect(html).toContain('image-text · mm-processor-kwargs={&quot;image&quot;: {&quot;max_soft_tokens&quot;: 560}} · measured')
  })
})

describe('Run details: the other states', () => {
  it('an id the site does not have: "No run … in this site." (run.js:41), with no back link', () => {
    const html = renderToStaticMarkup(<RunDetailsView id="nope" state={{ state: 'ready', value: null }} backHref={backHref} />)
    expect(h1(html)).toEqual(['Run details'])
    expect(html).toContain('>No run nope in this site.<')
    expect(html).not.toContain('← Explorer')
  })

  it('no id at all', () => {
    const html = renderToStaticMarkup(<RunDetailsView id={undefined} state={{ state: 'ready', value: null }} backHref={backHref} />)
    expect(html).toContain('>No run  in this site.<')
  })

  it('a failed load: the failure alert', () => {
    const html = renderToStaticMarkup(
      <RunDetailsView id="x" state={{ state: 'failed', message: 'data/index.json: HTTP 404' }} backHref={backHref} />,
    )
    expect(html).toContain('role="alert"')
    // React puts a comment between the fixed words and the message in server markup.
    expect(html).toMatch(/Could not load the data: (<!-- -->)?data\/index.json: HTTP 404/)
    expect(html).not.toContain('No run')
  })

  it('loading', () => {
    const html = renderToStaticMarkup(<RunDetailsView id="x" state={{ state: 'loading' }} backHref={backHref} />)
    expect(html).toContain('Loading…')
    expect(html).not.toContain('No run')
  })
})

describe('Run details: the Server panel', () => {
  const withDetails = (run: RunSummary, server_command?: string): RunLoadable => ({
    state: 'ready',
    value: { run, loaded: { points: [], details: server_command === undefined ? {} : { server_command } } },
  })

  it('after the head: the server command with Copy on its block', () => {
    const run = byId('tp2-dp2')
    const html = renderToStaticMarkup(
      <RunDetailsView id={run.id} state={withDetails(run, 'furiosa-llm serve g/m --port 8000')} backHref={backHref} />,
    )
    expect(html.indexOf('>Server</h2>')).toBeGreaterThan(html.indexOf('page-head-data'))
    expect(html).toContain('<pre class="command-block-text">furiosa-llm serve g/m \\\n    --port 8000</pre>')
    expect(html).toContain('>Copy</button>')
  })

  it('a run that recorded no server command says so', () => {
    const run = byId('tp2-dp2')
    const html = renderToStaticMarkup(<RunDetailsView id={run.id} state={withDetails(run, '')} backHref={backHref} />)
    expect(html).toContain('>The server command was not recorded.<')
  })

  it('no Server panel while loading, after a failure or for an unknown run', () => {
    for (const state of [{ state: 'loading' }, { state: 'failed', message: 'x' }, { state: 'ready', value: null }] as RunLoadable[]) {
      expect(renderToStaticMarkup(<RunDetailsView id="x" state={state} backHref={backHref} />)).not.toContain('>Server</h2>')
    }
  })
})

describe('Run details: how the run was measured (task 6)', () => {
  it('Server, Benchmark and Environment after the head, for the shape and batch asked', async () => {
    const { decodeRunFile } = await import('../data')
    const textFile = (await import('../data/samples/run-text.sample.json')).default
    const run = byId('H100-80GB-HBM3_2_vllm_0.11.0--baseline--text--Qwen3.6-27B-FP8')
    const state: RunLoadable = { state: 'ready', value: { run, loaded: decodeRunFile(textFile as never) } }
    const html = renderToStaticMarkup(
      <RunDetailsView id={run.id} state={state} backHref={backHref} asked={{ shape: '128/128', batch: '64' }} />,
    )
    expect([...html.matchAll(/<h2 [^>]*>([^<]*)<\/h2>/g)].map((m) => m[1])).toEqual(['Server', 'Benchmark', 'Environment'])
    expect(html.indexOf('>Server</h2>')).toBeGreaterThan(html.indexOf('page-head-data'))
    expect(html).toContain('Full command of b64 · 128/128 — click a batch below to switch')
  })
})
