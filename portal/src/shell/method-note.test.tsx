import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MethodNote } from './method-note'
import { Panel } from './panel'

// MethodNote (feedback round 1, F13): "How this is calculated" as the kit's Popover, opened on hover and on press. Its
// behaviour (the pointer, the keys, a touch) is held by the browser checks (harness.mjs noteChecks); here, what it
// draws before anything happens. The rules are method-note-state.ts's.

const draw = () =>
  renderToStaticMarkup(
    <MethodNote>
      <span>Each model is ranked by its multiple.</span>
      <span>A bound is marked.</span>
    </MethodNote>,
  )

describe('MethodNote', () => {
  it('the trigger is a button: Phosphor\'s Info, then the words; a dialog trigger, closed at first, marked for the checks', () => {
    const html = draw()
    const trigger = /<button [^>]*>[\s\S]*?<\/button>/.exec(html)?.[0] ?? ''
    expect(trigger).toMatch(/type="button"/)
    expect(trigger).toMatch(/aria-haspopup="dialog"/)
    expect(trigger).toMatch(/aria-expanded="false"/)
    expect(trigger).toMatch(/data-method-note=""/)
    expect(trigger).toMatch(/<svg[^>]*aria-hidden="true"/)
    expect(trigger.replace(/<[^>]+>/g, '')).toBe('How this is calculated')
    expect(trigger.indexOf('<svg')).toBeLessThan(trigger.indexOf('How this is calculated'))
    // The panel is placed from the icon and the words (the kit's anchor), not from the trigger's padded box.
    expect(trigger).toMatch(/<span data-slot="popover-anchor" class="ui-popover-anchor"><svg/)
  })

  it('the panel is the kit\'s popover dialog named "How this is calculated", controlled by the trigger, after it', () => {
    const html = draw()
    const controls = /aria-controls="([^"]+)"/.exec(html)?.[1]
    const panel = /<div [^>]*role="dialog"[^>]*>/.exec(html)?.[0] ?? ''
    expect(panel).toMatch(/class="ui-popover-content method-note-panel"/)
    expect(panel).toMatch(/popover="manual"/)
    expect(panel).toMatch(/aria-label="How this is calculated"/)
    expect(panel).toMatch(/data-method-lines=""/)
    expect(panel).toMatch(/data-state="closed"/)
    expect(panel).toContain(`id="${controls}"`)
    // A keyboard reader can Tab into it once it shows (a closed popover is not drawn, so Tab skips it then).
    expect(panel).toMatch(/tabindex="0"/)
    expect(html.indexOf('<button')).toBeLessThan(html.indexOf('role="dialog"'))
  })

  it('holds the lines given, in order, each its own element in .method-note-body (what the parity readers read)', () => {
    const html = draw()
    const body = /<div class="method-note-body">([\s\S]*?)<\/div>/.exec(html)?.[1] ?? ''
    expect(body).toBe('<span>Each model is ranked by its multiple.</span><span>A bound is marked.</span>')
  })

  it('keeps no state between visits: no id, and drawn twice it is the same', () => {
    expect(draw()).toBe(draw())
  })
})

describe('Panel’s note', () => {
  it('sits in the panel’s head, after its description lines, before its content', () => {
    const html = renderToStaticMarkup(
      <Panel title="Throughput per kW" description="RNGD ×8 against RTX PRO 6000." note={<MethodNote>line</MethodNote>}>
        body
      </Panel>,
    )
    const head = html.slice(html.indexOf('data-slot="card-header"'), html.indexOf('data-slot="card-content"'))
    expect(head.indexOf('RNGD ×8 against RTX PRO 6000.')).toBeGreaterThan(-1)
    expect(head.indexOf('How this is calculated')).toBeGreaterThan(head.indexOf('RNGD ×8 against RTX PRO 6000.'))
    expect(head).toContain('data-method-lines')
  })

  it('a panel with no note draws what it drew before: no popover', () => {
    const html = renderToStaticMarkup(<Panel title="Chart" description="one">body</Panel>)
    expect(html).not.toContain('ui-popover')
    expect(html).toBe(renderToStaticMarkup(<Panel title="Chart" description="one" note={undefined}>body</Panel>))
  })
})
