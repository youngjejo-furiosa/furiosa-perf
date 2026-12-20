import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// F29 (feedback round 1 task 11c): the shared row figure, one class for the figure a row or tile is ranked by (RNGD vs
// GPU's multiple on its ranked rows and tiles now; Releases' Total when its table and tiles come). The kit's mono meta
// role at the md size: 16 / 20.8 px, regular, the only weight ABC Favorit Mono ships. Tokens only, no rule aimed at a
// kit class, and no colour: each block keeps its own colour rule.
const css = readFileSync(new URL('./row-figure.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

describe('row-figure.css', () => {
  it('one rule, on .row-figure: the kit meta role at the md size', () => {
    const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => [m[1]?.trim(), m[2]?.trim()])
    expect(rules).toHaveLength(1)
    const [selector, body] = rules[0] ?? []
    expect(selector).toBe('.row-figure')
    const decls = (body ?? '').split(';').map((d) => d.trim()).filter(Boolean)
    expect(decls).toEqual(['font: var(--ui-text-meta)', 'font-size: var(--ui-font-size-md)'])
  })
  it('aims at no kit class', () => {
    expect(css).not.toMatch(/\.ui-/)
  })
})
