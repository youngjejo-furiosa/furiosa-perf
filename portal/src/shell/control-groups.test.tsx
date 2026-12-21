import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ControlGroups, ControlStack, type ControlGroup } from './control-groups'

// ControlGroups in layout B2 (L5, L6): a raised card per group, the kit's default Card, 32 px apart; a group's fields
// 24 px apart. Nothing folds (feedback round 1, F11; designer, 15 Dec: "I don't understand why Power and Cost panel
// should be a dropdown"): Power and cost and Server power are plain cards like the others, always open. Spacing and
// fills need a browser: scripts/explorer-layout.mjs (`cards`) measures them.

const groups: ControlGroup[] = [
  { id: 'model', title: 'Model and scenario', children: <p>task and model</p> },
  { id: 'compare', title: 'Compare', children: <p>views</p> },
  { id: 'chart', title: 'Chart', children: null },
  { id: 'power', title: 'Power and cost', children: <p>server power</p> },
]
const draw = (gs: readonly ControlGroup[] = groups) => renderToStaticMarkup(<ControlGroups label="Controls" groups={gs} />)
const h2s = (html: string) => [...html.matchAll(/<h2\b[^>]*>(.*?)<\/h2>/g)].map((m) => m[0])
const text = (html: string) => html.replace(/<[^>]+>/g, '')
// Each card's own markup, in order (cards do not nest here).
const cards = (html: string) => html.split(/(?=<div data-slot="card")/).slice(1)

describe('ControlGroups (layout B2; nothing folds, F11)', () => {
  // The kit names the area (and makes it a tab stop) only once its content overflows, which needs a browser:
  // scripts/explorer-layout.mjs checks the name at a short window.
  it('a scroll area holding a card per group, in order; each title a level-2 heading at 16 px', () => {
    const html = draw()
    expect(html).toMatch(/class="ui-scroll-area[^"]*control-groups/)
    const all = cards(html)
    expect(all).toHaveLength(4)
    expect(all.map((c) => text(/<h2\b[^>]*>.*?<\/h2>/.exec(c)?.[0] ?? ''))).toEqual(['Model and scenario', 'Compare', 'Chart', 'Power and cost'])
    for (const h of h2s(html)) expect(h).toMatch(/^<h2 data-slot="heading" class="ui-heading ui-text-subhead[ "]/)
  })

  it('every card is the kit’s default Card (surface-muted) with the column’s card class and its group’s id; no Separator, no Accordion', () => {
    const html = draw()
    const tags = [...html.matchAll(/<div data-slot="card"[^>]*>/g)].map((m) => m[0])
    expect(tags).toHaveLength(4)
    for (const t of tags) {
      expect(t).toContain('data-variant="default"')
      expect(t).toMatch(/class="ui-card control-groups-card"/)
    }
    expect(tags.map((t) => /data-group="([^"]+)"/.exec(t)?.[1])).toEqual(['model', 'compare', 'chart', 'power'])
    expect(html).not.toMatch(/data-slot="separator"|role="separator"|<hr\b|ui-accordion/)
  })

  it('every group, Power and cost too: the title in the card’s head, its controls in a FieldGroup at the column’s 24 px in the card’s content', () => {
    const all = cards(draw())
    for (const c of all) expect(c).toMatch(/<div data-slot="card-header"[^>]*>(?:(?!data-slot="card-content").)*<h2 /)
    expect(all[0]).toMatch(/data-slot="card-content"[^>]*><div data-slot="field-group" class="ui-field-group control-groups-fields"[^>]*><p>task and model<\/p>/)
    expect(all[1]).toMatch(/class="ui-field-group control-groups-fields"[^>]*><p>views<\/p>/)
    expect(all[3]).toMatch(/data-slot="card-content"[^>]*><div data-slot="field-group" class="ui-field-group control-groups-fields"[^>]*><p>server power<\/p>/)
  })

  it('nothing folds: no button, caret, Collapsible, open state or closed line anywhere in the column', () => {
    const html = draw()
    expect(html).not.toMatch(/<button\b|caret|aria-expanded|aria-describedby|ui-collapsible|data-slot="collapsible|control-groups-fold|control-groups-summary/)
  })

  // RNGD vs GPU's and Releases' Server power card names its fields by its title, so the page gives the heading an id.
  it('a group may name its heading\'s id, for what the heading names; without one the heading has no id of ours', () => {
    const named = draw([{ id: 'power', title: 'Server power', headingId: 'power-title', children: <p>fields</p> }])
    expect(h2s(named)[0]).toMatch(/^<h2 [^>]*id="power-title"[^>]*>Server power<\/h2>$/)
    expect(draw()).not.toContain('power-title')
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
