import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// Releases task 7, step A (strategy item 5): a table's first column flush with its card's content edge (kit ask K52) in
// one home. It was written in three files (ranked-bars, batches-panel, data-page); each first cell now carries this
// one class, and Batches' column keeps its own width rule.
const css = readFileSync(new URL('./table-flush.css', import.meta.url), 'utf8')
const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')

describe('table-flush.css', () => {
  it('one rule, on .table-flush: no start padding', () => {
    const rules = [...bare.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => [m[1]?.trim(), m[2]?.trim()])
    expect(rules).toHaveLength(1)
    const [selector, body] = rules[0] ?? []
    expect(selector).toBe('.table-flush')
    expect((body ?? '').split(';').map((d) => d.trim()).filter(Boolean)).toEqual(['padding-inline-start: 0'])
  })
  it('carries the K52 marker once', () => {
    expect(css.match(/ui-kit-gap/g)).toHaveLength(1)
    expect(css).toMatch(/ui-kit-gap:[^*]*K52/)
  })
  it('aims at no kit class', () => {
    expect(bare).not.toMatch(/\.ui-/)
  })
})
