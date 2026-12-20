import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { dloaded, drawerLink, drun } from '../../domain/explorer-drawer.testing'
import { buildRunDrawer, drawerRunNames } from '../../domain/explorer/run-drawer'
import { swatchColor, type SeriesIdentity } from '../../domain/explorer/series'
import type { MetricContext } from '../../domain/metrics'
import { serverPower } from '../../domain/server-power'
import { RunDrawer, type RunDrawerProps } from './run-drawer'

// The run drawer on the page (D45, D46; task 9), read from server-rendered markup (no DOM in these tests): the sheet,
// its title and description, the switcher, the stepper, the numbers, the method and the Run details link. Clicks are
// made by calling the callbacks the kit's parts were given. Opening, closing, focus and the address are checked in the
// browser (scripts/explorer-drawer.mjs).

const kit = vi.hoisted(() => ({
  sheets: [] as { open?: boolean; onOpenChange?: (open: boolean) => void }[],
  selects: [] as ((v: string) => void)[],
  buttons: new Map<string, { disabled?: boolean; onClick?: () => void }>(),
}))
vi.mock('@furiosa-ai/ui-kit/components', async (importOriginal) => {
  const real = await importOriginal<typeof import('@furiosa-ai/ui-kit/components')>()
  return {
    ...real,
    Sheet: (props: Parameters<typeof real.Sheet>[0]) => {
      kit.sheets.push({ open: props.open, onOpenChange: props.onOpenChange })
      return createElement(real.Sheet, props)
    },
    Select: (props: Parameters<typeof real.Select>[0]) => {
      if (props.onValueChange) kit.selects.push(props.onValueChange)
      return createElement(real.Select, props)
    },
    Button: (props: Parameters<typeof real.Button>[0]) => {
      const label = (props as { 'aria-label'?: string })['aria-label']
      if (label) kit.buttons.set(label, { disabled: props.disabled, onClick: props.onClick as () => void })
      return createElement(real.Button, props)
    },
  }
})

beforeEach(() => {
  kit.sheets.length = 0
  kit.selects.length = 0
  kit.buttons.clear()
})

const CTX: MetricContext = { serverPower: serverPower({}), scale: 'measured' }
const byName = (part: string) => {
  const l = drawerLink(part)
  return { link: l, run: drun(l.id), loaded: dloaded(l.id) }
}
const rngd = byName('RNGD run at b32')
const rtx = byName('no batch selected')
const failed = byName('a failed batch with a reason')
const failedNoReason = byName('a failed batch with no reason')
const commands = byName('b64 has numbers but no recorded command')
const lacks = byName('a batch the run lacks')
const model = (x: typeof rngd, selected: number | undefined) => buildRunDrawer(x.run, x.loaded, x.link.scen, selected, CTX)
const IDS: Record<string, SeriesIdentity> = { [rngd.run.id]: { brand: true, shade: 1 }, [rtx.run.id]: { brand: false, slot: 2, shade: 1 } }
const pair = [rngd.run, rtx.run]
const RUNS = pair.map((r, i) => ({ id: r.id, label: drawerRunNames(pair)[i] ?? '', identity: IDS[r.id] }))
const NOOP = { onRun() {}, onBatch() {}, onClose() {} }
const draw = (props: Partial<RunDrawerProps> & Pick<RunDrawerProps, 'model'>) =>
  renderToStaticMarkup(<RunDrawer runs={RUNS} detailsHref="#run?id=x" {...NOOP} {...props} />)
const unescape = (s: string) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const text = (html: string) => unescape(html.replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '))
const attr = (html: string, name: string) => {
  const m = new RegExp(`${name}="([^"]*)"`).exec(html)
  return m ? unescape(m[1] ?? '') : undefined
}

describe('RunDrawer: the sheet (D45)', () => {
  it('draws nothing before a run was ever shown', () => {
    expect(draw({ model: undefined })).toBe('')
    expect(kit.sheets).toHaveLength(0)
  })

  it('is the kit Sheet, open, on the right at 560 px, with the portal class that removes the dimming and sets it below the bar', () => {
    const html = draw({ model: model(rngd, 32) })
    expect(kit.sheets).toEqual([expect.objectContaining({ open: true })])
    const dialog = /<dialog\b[^>]*>/.exec(html)?.[0] ?? ''
    expect(dialog).toMatch(/class="ui-sheet-content run-drawer"/)
    expect(dialog).toContain('data-side="right"')
    expect(dialog).toContain('data-size="lg"')
  })

  it('names itself by its title and describes itself by the two head lines (SheetTitle, SheetDescription)', () => {
    const d = model(rngd, 32)
    const html = draw({ model: d })
    const dialog = /<dialog\b[^>]*>/.exec(html)?.[0] ?? ''
    const title = /<h2\b[^>]*class="ui-dialog-title"[^>]*>([\s\S]*?)<\/h2>/.exec(html)
    expect(text(title?.[1] ?? '').trim()).toBe('RNGD ×4 · furiosa-llm 2026.4.0')
    expect(text(/<p\b[^>]*class="ui-dialog-description[^"]*"[^>]*>([\s\S]*?)<\/p>/.exec(html)?.[1] ?? '').trim()).toBe(`${d.lines[0]} ${d.lines[1]}`)
    // The kit wires the ids once mounted; the parts are its own.
    expect(dialog).toContain('data-slot="sheet-content"')
  })

  it('writes the run, shape and batch shown on its own element (D51)', () => {
    const html = draw({ model: model(lacks, 512) })
    expect(JSON.parse(attr(html, 'data-drawer') ?? 'null')).toEqual({ run: lacks.run.id, shape: '1024/1024', batch: 1 })
  })

  it('a close notice from the kit (button, Esc, click outside) is passed on as onClose; an open notice is not', () => {
    const onClose = vi.fn()
    draw({ model: model(rngd, 32), onClose })
    kit.sheets[0]?.onOpenChange?.(true)
    expect(onClose).not.toHaveBeenCalled()
    kit.sheets[0]?.onOpenChange?.(false)
    kit.sheets[0]?.onOpenChange?.(false)
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})

describe('RunDrawer: the switcher (D46 item 2; Q9)', () => {
  it('a Select of the runs on the chart, each with its swatch and its name as text value, the run shown chosen', () => {
    const html = draw({ model: model(rngd, 32) })
    expect(html).toContain('>Run</label>')
    const items = [...html.matchAll(/<div\b[^>]*role="option"[^>]*>([\s\S]*?)<\/div>/g)]
    expect(items.map((m) => text(m[1] ?? '').trim())).toEqual(['RNGD ×4 · furiosa-llm 2026.4.0', 'RTX PRO 6000 ×2 · vLLM 0.12.0'])
    for (const [i, m] of items.entries()) {
      const swatch = /style="background-color:([^"]*)"/.exec(m[0])?.[1]
      expect(swatch).toBe(swatchColor(RUNS[i]!.identity!))
    }
    expect(/<div\b[^>]*role="option"[^>]*aria-selected="true"[^>]*>/.exec(html)?.[0]).toContain(`data-value="${rngd.run.id}"`)
  })

  it('choosing another run calls onRun with its ID; choosing the run shown calls nothing', () => {
    const onRun = vi.fn()
    draw({ model: model(rngd, 32), onRun })
    kit.selects[0]?.(rngd.run.id)
    expect(onRun).not.toHaveBeenCalled()
    kit.selects[0]?.(rtx.run.id)
    expect(onRun).toHaveBeenCalledWith(rtx.run.id)
  })

  it('no switcher with one run on the chart', () => {
    const html = draw({ model: model(rngd, 32), runs: RUNS.slice(0, 1) })
    expect(html).not.toContain('>Run</label>')
    expect(kit.selects).toHaveLength(0)
  })
})

describe('RunDrawer: the stepper and the numbers (D46 item 3; Q8)', () => {
  it('a ButtonGroup: previous, "b32", next, each named with the batch it goes to', () => {
    const d = model(rngd, 32)
    const html = draw({ model: d })
    const group = /<div\b[^>]*aria-label="Batch"[^>]*>[\s\S]*?<\/div>/.exec(html)?.[0] ?? ''
    expect(group).toContain('ui-button-group')
    expect(text(group).trim()).toBe('b32')
    expect(kit.buttons.get(`Previous batch, b${d.previous}`)?.disabled).toBe(false)
    expect(kit.buttons.get(`Next batch, b${d.next}`)?.disabled).toBe(false)
  })

  it('stepping calls onBatch with the next or previous batch', () => {
    const onBatch = vi.fn()
    const d = model(rngd, 32)
    draw({ model: d, onBatch })
    kit.buttons.get(`Next batch, b${d.next}`)?.onClick?.()
    kit.buttons.get(`Previous batch, b${d.previous}`)?.onClick?.()
    expect(onBatch.mock.calls).toEqual([[d.next], [d.previous]])
  })

  it('at the first batch Previous is disabled and does nothing; at the last, Next', () => {
    const onBatch = vi.fn()
    const first = model(rngd, 1)
    draw({ model: first, onBatch })
    expect(first.previous).toBeUndefined()
    expect(kit.buttons.get('Previous batch')?.disabled).toBe(true)
    kit.buttons.get('Previous batch')?.onClick?.()
    const last = model(rngd, first.batches.at(-1))
    draw({ model: last, onBatch })
    expect(kit.buttons.get('Next batch')?.disabled).toBe(true)
    kit.buttons.get('Next batch')?.onClick?.()
    expect(onBatch).not.toHaveBeenCalled()
  })

  it('the numbers as a MetadataList, label and text as buildRunDrawer gives them, in its order', () => {
    const d = model(rngd, 32)
    const html = draw({ model: d })
    const list = /<dl\b[^>]*data-drawer-numbers=""[^>]*>([\s\S]*?)<\/dl>/.exec(html)
    expect(list?.[0]).toMatch(/class="ui-metadata-list[^"]*"/)
    const pairs = [...(list?.[1] ?? '').matchAll(/<dt\b[^>]*>([\s\S]*?)<\/dt>\s*<dd\b[^>]*>([\s\S]*?)<\/dd>/g)].map((m) => ({
      label: text(m[1] ?? '').trim(),
      text: text(m[2] ?? '').trim(),
    }))
    expect(pairs).toEqual(d.numbers?.rows)
    expect(pairs.length).toBeGreaterThan(5)
  })

  it('a failed batch: "failed" and its reason, or that none was recorded; no numbers', () => {
    const d = model(failed, 64)
    const html = draw({ model: d })
    expect(html).not.toContain('data-drawer-numbers')
    expect(text(/<p\b[^>]*data-drawer-failed=""[^>]*>([\s\S]*?)<\/p>/.exec(html)?.[1] ?? '').trim()).toBe(`b64 failed: ${d.numbers?.failed?.reason}`)
    const none = draw({ model: model(failedNoReason, 64) })
    expect(text(/<p\b[^>]*data-drawer-failed=""[^>]*>([\s\S]*?)<\/p>/.exec(none)?.[1] ?? '').trim()).toBe('b64 failed; no reason was recorded.')
  })

  it('a selected batch the run lacks: the note under the stepper', () => {
    const html = draw({ model: model(lacks, 512) })
    expect(text(html)).toContain('This run has no b512; b1 is shown.')
  })
})

describe('RunDrawer: the method and the link (D46 items 4 and 5)', () => {
  it('the Run method part, drawer surface, at the batch shown: its own command, or that none was recorded', () => {
    const html = draw({ model: model(rngd, 32) })
    expect(text(html)).toMatch(/Server .* Benchmark .* Full command of b32 · 1024\/1024/)
    expect(html).toContain('--max-concurrency 32')
    const none = draw({ model: model(commands, 64) })
    expect(text(none)).toContain('No command was recorded for b64.')
  })

  it('"Open full run page" links to the address given (Run details on this run, shape and batch)', () => {
    const html = draw({ model: model(rngd, 32), detailsHref: '#run?id=abc&scen=1024%2F1024&b=32' })
    expect(/<a\b[^>]*href="([^"]*)"[^>]*>Open full run page<\/a>/.exec(html)?.[1]).toBe('#run?id=abc&amp;scen=1024%2F1024&amp;b=32')
  })

  it('"Open full run page" looks like the page\'s other run links: a RunLink, the kit\'s default link with the quiet underline (B2 L14)', () => {
    // The designer (14 Dec) found the inline variant's red underline too strong; every run link is now one RunLink.
    const html = draw({ model: model(rngd, 32) })
    const tag = /<a\b[^>]*>Open full run page<\/a>/.exec(html)?.[0] ?? ''
    expect(tag).toContain('class="ui-link run-link"')
    expect(tag).toContain('data-variant="default"')
    expect(tag).toContain('data-run-link=""')
    expect(tag).not.toContain('data-variant="inline"')
  })
})

describe('RunDrawer: one dialog for every opening (K37, fixed in the pinned kit)', () => {
  it('the sheet takes no key: the kit ignores the late close notice of a close it made, so no new dialog per opening', async () => {
    // A server render can't show a late close notice: explorer-drawer.mjs `forward` holds it in the browser.
    const { readFileSync } = await import('node:fs')
    const src = readFileSync(new URL('./run-drawer.tsx', import.meta.url), 'utf8')
    expect(src).not.toMatch(/<Sheet\b[^>]*\bkey=/)
    expect(src).not.toMatch(/openings/)
  })
})
