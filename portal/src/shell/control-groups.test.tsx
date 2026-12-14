import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { ControlGroups, ControlStack, type ControlGroup, type FoldedGroup } from './control-groups'

// ControlGroups in layout B2 (L5, L6): a raised card per group, the kit's default Card, 32 px apart; a group's fields
// 24 px apart; only one group folds (designer, 12 Dec), as the kit's Collapsible in its card, its title row the
// trigger inside a level-2 heading, and while closed one quiet line under it that describes the trigger (Codex #18 on
// the B2 plan). Spacing and fills need a browser: scripts/explorer-layout.mjs (`cards`) measures them.

const groups: ControlGroup[] = [
  { id: 'model', title: 'Model and scenario', children: <p>task and model</p> },
  { id: 'compare', title: 'Compare', children: <p>views</p> },
  { id: 'chart', title: 'Chart', children: null },
]
const folded: FoldedGroup = { id: 'power', title: 'Power and cost', summary: 'RNGD 3 kW · rack 15 kW', children: <p>server power</p> }
const draw = (open: boolean) =>
  renderToStaticMarkup(<ControlGroups label="Controls" groups={groups} folded={folded} open={open} onOpenChange={vi.fn()} />)
const h2s = (html: string) => [...html.matchAll(/<h2\b[^>]*>(.*?)<\/h2>/g)].map((m) => m[0])
const text = (html: string) => html.replace(/<[^>]+>/g, '')
// Each card's own markup, in order (cards do not nest here).
const cards = (html: string) => html.split(/(?=<div data-slot="card")/).slice(1)

describe('ControlGroups (layout B2)', () => {
  // The kit names the area (and makes it a tab stop) only once its content overflows, which needs a browser:
  // scripts/explorer-layout.mjs checks the name at a short window.
  it('a scroll area holding a card per group, in order, the folded group last; each title a level-2 heading at 16 px', () => {
    const html = draw(false)
    expect(html).toMatch(/class="ui-scroll-area[^"]*control-groups/)
    const all = cards(html)
    expect(all).toHaveLength(4)
    expect(all.map((c) => text(/<h2\b[^>]*>.*?<\/h2>/.exec(c)?.[0] ?? ''))).toEqual(['Model and scenario', 'Compare', 'Chart', 'Power and cost'])
    for (const h of h2s(html)) expect(h).toMatch(/^<h2 class="ui-heading ui-text-subhead[ "]/)
  })

  it('every card is the kit’s default Card (surface-muted) with the column’s card class; no Separator, no Accordion', () => {
    const html = draw(false)
    const tags = [...html.matchAll(/<div data-slot="card"[^>]*>/g)].map((m) => m[0])
    expect(tags).toHaveLength(4)
    for (const t of tags) {
      expect(t).toContain('data-variant="default"')
      expect(t).toMatch(/class="ui-card control-groups-card[ "]/)
    }
    expect(html).not.toMatch(/data-slot="separator"|role="separator"|<hr\b|ui-accordion/)
  })

  it('a plain group: the title in the card’s head, its controls in a FieldGroup at the column’s 24 px in the card’s content; no button, no caret', () => {
    const [model, compare, chart] = cards(draw(false))
    for (const c of [model, compare, chart]) {
      expect(c).toMatch(/<div data-slot="card-header"[^>]*>(?:(?!data-slot="card-content").)*<h2 /)
      expect(c).not.toMatch(/<button|caret|aria-expanded/)
    }
    expect(model).toMatch(/data-slot="card-content"[^>]*><div data-slot="field-group" class="ui-field-group control-groups-fields"[^>]*><p>task and model<\/p>/)
    expect(compare).toMatch(/class="ui-field-group control-groups-fields"[^>]*><p>views<\/p>/)
  })

  it('the folded group: a Collapsible in its card; the trigger is the whole title row inside the level-2 heading, with the kit’s caret', () => {
    const fold = cards(draw(false))[3] ?? ''
    expect(fold).toMatch(/class="ui-card control-groups-card control-groups-fold"/)
    expect(fold).toMatch(/data-slot="collapsible"/)
    // The heading holds the button and nothing else; the button holds the title and the caret.
    const h2 = h2s(fold)[0] ?? ''
    expect(h2).toMatch(/^<h2 [^>]*><button [^>]*class="ui-collapsible-trigger control-groups-trigger"[^>]*>Power and cost<span aria-hidden="true" class="ui-collapsible-caret">/)
    expect(h2).toMatch(/<\/button><\/h2>$/)
    expect(fold.match(/<button\b/g)).toHaveLength(1)
    expect(fold).toMatch(/data-slot="collapsible-content"[^>]*>(?:<div[^>]*>){2}<div data-slot="field-group" class="ui-field-group control-groups-fields"[^>]*><p>server power<\/p>/)
  })

  it('closed: the trigger is collapsed, its content inert, and one line under the heading, outside the button, describes it', () => {
    const fold = cards(draw(false))[3] ?? ''
    const button = /<button [^>]*>/.exec(fold)?.[0] ?? ''
    expect(button).toContain('aria-expanded="false"')
    const described = /aria-describedby="([^"]+)"/.exec(button)?.[1]
    expect(described).toBeTruthy()
    // The summary: its own element after the heading, named by the trigger, in the card's description style.
    const summary = new RegExp(`<div data-slot="card-description" id="${described}" class="ui-card-description-part control-groups-summary">([^<]*)</div>`).exec(fold)
    expect(summary?.[1]).toBe('RNGD 3 kW · rack 15 kW')
    expect(fold.indexOf(summary?.[0] ?? '@')).toBeGreaterThan(fold.indexOf('</h2>'))
    expect(text(h2s(fold)[0] ?? '')).toBe('Power and cost')
    expect(fold).toMatch(/data-slot="collapsible-content"[^>]*data-state="closed"[^>]*inert=""/)
  })

  it('open: expanded, no summary line and nothing it would describe', () => {
    const fold = cards(draw(true))[3] ?? ''
    expect(fold).toMatch(/<button [^>]*aria-expanded="true"/)
    expect(fold).not.toContain('aria-describedby')
    expect(fold).not.toContain('RNGD 3 kW')
    expect(fold).toMatch(/data-slot="collapsible-content"[^>]*data-state="open"/)
    expect(fold).not.toMatch(/data-slot="collapsible-content"[^>]*inert/)
  })

  // Slice 5 task 2 (D99): `folded` is optional, so RNGD vs GPU's column is plain groups and nothing folds.
  it('with no folded group: the plain cards alone, in order, and no fold anywhere', () => {
    const html = renderToStaticMarkup(<ControlGroups label="Controls" groups={groups} />)
    expect(html).toMatch(/class="ui-scroll-area[^"]*control-groups/)
    expect(cards(html).map((c) => text(/<h2\b[^>]*>.*?<\/h2>/.exec(c)?.[0] ?? ''))).toEqual(['Model and scenario', 'Compare', 'Chart'])
    expect(html).not.toMatch(/<button\b|ui-accordion|ui-collapsible|aria-expanded/)
  })

  it('a folded group with no open state given starts closed, its line shown', () => {
    const html = renderToStaticMarkup(<ControlGroups label="Controls" groups={groups} folded={folded} />)
    expect(html).toMatch(/aria-expanded="false"/)
    expect(html).toContain('>RNGD 3 kW · rack 15 kW<')
  })

  // Slice 5 task 7: RNGD vs GPU's server power is this fold; its fields are named by the trigger, so the page gives the
  // trigger an id. Explorer gives none, and its markup is the same as before.
  it('a folded group may name its trigger\'s id, for what the trigger names; without one the trigger has no id of ours', () => {
    const named = renderToStaticMarkup(<ControlGroups label="Controls" groups={groups} folded={{ ...folded, triggerId: 'power-trigger' }} />)
    expect(named).toMatch(/<button [^>]*id="power-trigger"[^>]*aria-expanded="false"|<button [^>]*aria-expanded="false"[^>]*id="power-trigger"/)
    const plain = renderToStaticMarkup(<ControlGroups label="Controls" groups={groups} folded={folded} />)
    expect(plain).not.toContain('power-trigger')
  })
})

describe('ControlStack', () => {
  it('a stack inside a group, at the group’s own 24 px: the same FieldGroup class, plus any class given', () => {
    expect(renderToStaticMarkup(<ControlStack><p>a</p><p>b</p></ControlStack>)).toBe(
      '<div data-slot="field-group" class="ui-field-group control-groups-fields"><p>a</p><p>b</p></div>',
    )
    expect(renderToStaticMarkup(<ControlStack className="compare-group-counts"><p>a</p></ControlStack>)).toMatch(
      /^<div data-slot="field-group" class="ui-field-group control-groups-fields compare-group-counts">/,
    )
  })
})
