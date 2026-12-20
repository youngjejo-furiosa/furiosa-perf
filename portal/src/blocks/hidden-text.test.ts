import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// Releases task 7, step A (strategy item 5): the hidden-text rule (words read by assistive technology only) in one home.
// It was written byte for byte in six files (view-bar, ranked-bars, command-block, run-list, batches-panel, data-page);
// each element now carries this one class. The kit hides its own status texts this way but exports no part (K83).
const css = readFileSync(new URL('./hidden-text.css', import.meta.url), 'utf8')
const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')

describe('hidden-text.css', () => {
  it('one rule, on .hidden-text: a 1 × 1 px box, placed absolutely, clipped, on one line', () => {
    const rules = [...bare.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => [m[1]?.trim(), m[2]?.trim()])
    expect(rules).toHaveLength(1)
    const [selector, body] = rules[0] ?? []
    expect(selector).toBe('.hidden-text')
    const decls = (body ?? '').split(';').map((d) => d.trim()).filter(Boolean)
    expect(decls).toEqual(['position: absolute', 'inline-size: 1px', 'block-size: 1px', 'padding: 0', 'margin: -1px', 'overflow: hidden', 'clip-path: inset(50%)', 'white-space: nowrap'])
  })
  it('carries its kit-gap marker, K83', () => {
    expect(css).toMatch(/ui-kit-gap:[^*]*K83/)
  })
  it('aims at no kit class', () => {
    expect(bare).not.toMatch(/\.ui-/)
  })
})
