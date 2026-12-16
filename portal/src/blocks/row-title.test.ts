import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// F19 (feedback round 1 task 9): the shared row title, one class for every table row whose header names a model
// (RNGD vs GPU's ranked rows now; Releases' table when it comes). The kit's row-title look: the subhead's 16 px in the
// sans, at the kit's one emphasis weight, medium. Tokens only, and no rule aimed at a kit class.
const css = readFileSync(new URL('./row-title.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

describe('row-title.css', () => {
  it('one rule, on .row-title: the kit subhead, at the medium weight', () => {
    const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => [m[1]?.trim(), m[2]?.trim()])
    expect(rules).toHaveLength(1)
    const [selector, body] = rules[0] ?? []
    expect(selector).toBe('.row-title')
    const decls = (body ?? '').split(';').map((d) => d.trim()).filter(Boolean)
    expect(decls).toEqual(['font: var(--ui-text-subhead)', 'font-weight: var(--ui-font-weight-medium)'])
  })
  it('aims at no kit class', () => {
    expect(css).not.toMatch(/\.ui-/)
  })
})
