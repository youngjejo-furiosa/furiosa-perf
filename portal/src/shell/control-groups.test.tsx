import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { ControlGroups, type ControlGroup, type FoldedGroup } from './control-groups'

// ControlGroups: the copy of the kit's panel-sections pattern, changed so only one group folds (designer, 12 Dec:
// "Control column: only Power and cost folds"). The plain groups are a title and their controls; the folded group is
// last, closed unless the page opens it, and shows its values while closed.

const groups: ControlGroup[] = [
  { id: 'model', title: 'Model and scenario', children: <p>task and model</p> },
  { id: 'compare', title: 'Compare', children: <p>views</p> },
  { id: 'chart', title: 'Chart', children: null },
]
const folded: FoldedGroup = { id: 'power', title: 'Power and cost', summary: 'RNGD 3 kW', children: <p>server power</p> }
const draw = (open: boolean) =>
  renderToStaticMarkup(<ControlGroups label="Controls" groups={groups} folded={folded} open={open} onOpenChange={vi.fn()} />)
const h2s = (html: string) => [...html.matchAll(/<h2\b[^>]*>(.*?)<\/h2>/g)].map((m) => m[1] ?? '')
const text = (html: string) => html.replace(/<[^>]+>/g, '')

describe('ControlGroups', () => {
  // The kit names the area (and makes it a tab stop) only once its content overflows, which needs a browser:
  // scripts/explorer-layout.mjs checks the name at a short window.
  it('a scroll area holding every group, in order, each title a level-2 heading, the folded group last', () => {
    const html = draw(false)
    expect(html).toMatch(/class="ui-scroll-area[^"]*control-groups/)
    expect(h2s(html).map((h) => text(h))).toEqual(['Model and scenario', 'Compare', 'Chart', 'Power and cost' + 'RNGD 3 kW'])
  })

  it('a plain group is a title and its controls: no button, no caret, nothing that folds', () => {
    const html = draw(false)
    for (const h of h2s(html).slice(0, 3)) {
      expect(h).not.toMatch(/<button|chevron|caret/)
    }
    // Only one fold control in the column: the folded group's.
    expect(html.match(/<button\b/g)?.length).toBe(1)
    expect(html.match(/class="ui-accordion-item"/g)?.length).toBe(1)
    expect(html).not.toContain('ui-collapsible')
  })

  it('a group’s controls sit in a FieldGroup, open', () => {
    const html = draw(false)
    expect(html).toMatch(/data-slot="field-group"[^>]*><p>task and model<\/p>/)
    expect(html).toMatch(/data-slot="field-group"[^>]*><p>views<\/p>/)
  })

  it('the folded group is closed unless the page opens it', () => {
    const state = (html: string) => /class="ui-accordion-item"[^>]*data-state="(open|closed)"/.exec(html)?.[1]
    expect(state(draw(false))).toBe('closed')
    expect(draw(false)).toMatch(/aria-expanded="false"[^>]*>(?:(?!<\/button>).)*Power and cost/)
    expect(state(draw(true))).toBe('open')
  })

  it('closed, the folded group shows its values in its title row; open, it does not', () => {
    expect(h2s(draw(false))[3]).toContain('RNGD 3 kW')
    expect(draw(true)).not.toContain('RNGD 3 kW')
  })

  // Slice 5 task 2 (D99): `folded` is optional, so RNGD vs GPU's column is three plain groups and nothing folds.
  it('with no folded group: the plain groups alone, in order, and no fold anywhere', () => {
    const html = renderToStaticMarkup(<ControlGroups label="Controls" groups={groups} />)
    expect(html).toMatch(/class="ui-scroll-area[^"]*control-groups/)
    expect(h2s(html).map((h) => text(h))).toEqual(['Model and scenario', 'Compare', 'Chart'])
    expect(html).not.toMatch(/<button\b|ui-accordion|aria-expanded/)
    expect(html).toMatch(/data-slot="field-group"[^>]*><p>views<\/p>/)
  })

  it('a folded group with no open state given starts closed', () => {
    const html = renderToStaticMarkup(<ControlGroups label="Controls" groups={groups} folded={folded} />)
    expect(/class="ui-accordion-item"[^>]*data-state="(open|closed)"/.exec(html)?.[1]).toBe('closed')
    expect(h2s(html)[3]).toContain('RNGD 3 kW')
  })
})
