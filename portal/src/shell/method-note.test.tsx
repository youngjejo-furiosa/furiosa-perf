import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MethodNote } from './method-note'
import { Panel } from './panel'

// MethodNote (D98): "How this is calculated", a kit Collapsible, closed at first; its open state is kept for the visit
// (this module lives as long as the page is open) and is not in the address. A click is made by calling the
// onOpenChange the kit's Collapsible was given.

const toggles = vi.hoisted(() => ({ last: undefined as ((open: boolean) => void) | undefined }))
vi.mock('@furiosa-ai/ui-kit/components', async (importOriginal) => {
  const kit = await importOriginal<typeof import('@furiosa-ai/ui-kit/components')>()
  return {
    ...kit,
    Collapsible: (props: Parameters<typeof kit.Collapsible>[0]) => {
      toggles.last = props.onOpenChange
      return createElement(kit.Collapsible, props)
    },
  }
})
beforeEach(() => {
  toggles.last = undefined
})

const state = (html: string) => /class="ui-collapsible[^"]*"[^>]*data-state="(open|closed)"/.exec(html)?.[1]
const draw = (id: string) =>
  renderToStaticMarkup(
    <MethodNote id={id}>
      <p>Each model is ranked by its multiple.</p>
      <p>A bound is marked.</p>
    </MethodNote>,
  )

describe('MethodNote', () => {
  it('a kit Collapsible named "How this is calculated", closed at first, holding the lines given in order', () => {
    const html = draw('closed-at-first')
    expect(html).toMatch(/class="ui-collapsible[^"]*method-note/)
    expect(html).toMatch(/<button [^>]*aria-expanded="false"[^>]*>How this is calculated/)
    expect(state(html)).toBe('closed')
    expect(html.indexOf('ranked by its multiple')).toBeLessThan(html.indexOf('A bound is marked'))
  })

  it('opened, it stays open for the visit: drawn again (a metric changed, the page came back) it is open', () => {
    draw('kept')
    toggles.last?.(true)
    expect(state(draw('kept'))).toBe('open')
    toggles.last?.(false)
    expect(state(draw('kept'))).toBe('closed')
  })

  it('each note keeps its own state, by id', () => {
    draw('one')
    toggles.last?.(true)
    expect(state(draw('one'))).toBe('open')
    expect(state(draw('two'))).toBe('closed')
  })
})

describe('Panel’s note', () => {
  it('sits in the panel’s head, after its description lines, before its content', () => {
    const html = renderToStaticMarkup(
      <Panel title="Throughput per kW" description="RNGD ×8 against RTX PRO 6000." note={<MethodNote id="panel">line</MethodNote>}>
        body
      </Panel>,
    )
    const head = html.slice(html.indexOf('data-slot="card-header"'), html.indexOf('data-slot="card-content"'))
    expect(head.indexOf('RNGD ×8 against RTX PRO 6000.')).toBeGreaterThan(-1)
    expect(head.indexOf('How this is calculated')).toBeGreaterThan(head.indexOf('RNGD ×8 against RTX PRO 6000.'))
  })

  it('a panel with no note draws what it drew before: no Collapsible', () => {
    const html = renderToStaticMarkup(<Panel title="Chart" description="one">body</Panel>)
    expect(html).not.toContain('ui-collapsible')
    expect(html).toBe(renderToStaticMarkup(<Panel title="Chart" description="one" note={undefined}>body</Panel>))
  })
})
