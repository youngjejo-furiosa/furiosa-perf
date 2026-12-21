import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CommandBlock } from './command-block'
import { serverOf } from '../domain/commands'
import { ServerPanel } from './server-panel'

// What the block and the Server panel put in the page, read from the server-rendered markup. Copying itself, the
// "Copied" label and its announcement are checked in the browser (task 5 report): these tests run with no DOM.

const SERVER =
  'furiosa-llm serve openai/gpt-oss-120b --host 0.0.0.0 --port 8000 --devices npu:0-3 --enable-overlap-scheduling --experimental-enable-npu-sampling --no-enable-prefix-caching'
const unescape = (s: string) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const preText = (html: string) => unescape(/<pre class="command-block-text">([\s\S]*?)<\/pre>/.exec(html)?.[1] ?? '')

describe('CommandBlock', () => {
  it('a group named for assistive technology, then Copy, then the command one option per line', () => {
    const html = renderToStaticMarkup(<CommandBlock command={SERVER} label="Server command" />)
    const outer = /^<div [^>]*>/.exec(html)?.[0] ?? ''
    expect(outer).toContain('role="group"')
    expect(outer).toContain('aria-label="Server command"')
    // Laid out by a kit Stack, not CSS of its own (Codex review, 11 Dec).
    expect(outer).toContain('class="ui-stack command-block"')
    expect(outer).toContain('data-gap="sm"')
    expect(preText(html)).toBe(
      'furiosa-llm serve openai/gpt-oss-120b \\\n    --host 0.0.0.0 \\\n    --port 8000 \\\n    --devices npu:0-3 \\\n    --enable-overlap-scheduling \\\n    --experimental-enable-npu-sampling \\\n    --no-enable-prefix-caching',
    )
    expect(html.indexOf('>Copy</button>')).toBeGreaterThan(0)
    expect(html.indexOf('>Copy</button>')).toBeLessThan(html.indexOf('<pre'))
  })

  it('Copy is a kit Button that submits nothing', () => {
    const html = renderToStaticMarkup(<CommandBlock command="vllm serve m" label="Server command" />)
    expect(html).toMatch(/<button [^>]*type="button"[^>]*class="ui-button[^"]*"[^>]*>Copy<\/button>|<button [^>]*class="ui-button[^"]*"[^>]*type="button"[^>]*>Copy<\/button>/)
  })

  it('one empty status for assistive technology, which says "Copied" after a copy', () => {
    const html = renderToStaticMarkup(<CommandBlock command="vllm serve m" label="Server command" />)
    expect(html.match(/role="status"/g)).toHaveLength(1)
    expect(html).toMatch(/<span role="status" class="hidden-text"><\/span>/)
  })

  it('the caption at the left of the head row only when given, and the Copy label when given', () => {
    expect(renderToStaticMarkup(<CommandBlock command="x" label="l" />)).not.toContain('command-block-caption')
    const html = renderToStaticMarkup(<CommandBlock command="x" label="l" caption="Full command of b16" copyLabel="Copy it" />)
    expect(html).toContain('<span class="command-block-caption">Full command of b16</span>')
    expect(html).toContain('>Copy it</button>')
  })

  it('a quoted value is shown as written, split where the old viewer splits it', () => {
    const html = renderToStaticMarkup(
      <CommandBlock command={`furiosa-llm serve g/m --mm-processor-kwargs '{"image": {"max_soft_tokens": 560}}'`} label="Server command" />,
    )
    expect(preText(html)).toBe(`furiosa-llm serve g/m \\\n    --mm-processor-kwargs '{"image": {"max_soft_tokens": 560}}'`)
  })
})

describe('ServerPanel (run.js:48-53)', () => {
  it('the Server title, the block for the portable command, then the feature flags as kit Code', () => {
    const html = renderToStaticMarkup(<ServerPanel server={serverOf({ server_command: `/root/venv/bin/${SERVER}` })} />)
    // 16 px on a plain card, as every Panel since layout B2 (L4, question 5).
    expect(html).toContain('<h2 data-slot="heading" class="ui-heading ui-text-subhead">Server</h2>')
    expect(html).toMatch(/^<div data-slot="card" class="ui-card" [^>]*data-variant="plain"/)
    expect(html).toContain('aria-label="Server command"')
    expect(preText(html).startsWith('furiosa-llm serve openai/gpt-oss-120b \\\n')).toBe(true)
    expect(html).not.toContain('card-action') // Copy sits on the block, not in the panel head
    expect(html).toContain('Feature flags')
    expect([...html.matchAll(/<code data-slot="code" class="ui-code">([^<]*)<\/code>/g)].map((m) => m[1])).toEqual([
      '--enable-overlap-scheduling',
      '--experimental-enable-npu-sampling',
      '--no-enable-prefix-caching',
    ])
    expect(html.indexOf('<pre')).toBeLessThan(html.indexOf('Feature flags'))
  })

  it('no feature flags: no flags line', () => {
    const html = renderToStaticMarkup(<ServerPanel server={serverOf({ server_command: 'vllm serve m --port 8000' })} />)
    expect(html).toContain('<pre')
    expect(html).not.toContain('Feature flags')
  })

  it('no server command: "The server command was not recorded." and no block, no Copy', () => {
    for (const details of [{ server_command: '' }, {}]) {
      const html = renderToStaticMarkup(<ServerPanel server={serverOf(details)} />)
      expect(html).toContain('>The server command was not recorded.<')
      expect(html).not.toContain('<pre')
      expect(html).not.toContain('<button')
      expect(html).not.toContain('Feature flags')
    }
  })
})
