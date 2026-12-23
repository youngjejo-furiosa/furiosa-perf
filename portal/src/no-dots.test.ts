// No "·" in anything the portal writes (the designer, 22 Dec; layout plan task 2). Facts about one thing are joined
// with a comma, things compared with a word ("vs", "per", "at"), and a sentence takes its place where the facts hold
// commas of their own. There is no list of exceptions: every string, template, JSX text and regular expression of the
// source is read, comments aside, and every style's words. Tests, their helpers and the samples (the old site's record)
// are not the portal's text. What a reader types, or an index names, is theirs and keeps its dot; no source holds it.
// The browser check "no-dots" (scripts/browser-checks.mjs) reads the drawn pages for the same.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseSync } from 'vite'
import { expect, it } from 'vitest'

const SRC = fileURLToPath(new URL('.', import.meta.url))
// The dot itself, its escapes, and the characters that look the same.
const DOT = /[·•∙⋅‧・]|\\u\{?0*b7|\\xb7|&middot;|&#183;|&#xb7;/i

// The lines of a script whose own text holds a dot.
function dotsIn(file: string, source: string): string[] {
  const parsed = parseSync(file, source)
  if (parsed.errors.length > 0) throw new Error(`${file} does not parse: ${parsed.errors[0]?.message}`)
  const out: string[] = []
  const walk = (n: unknown): void => {
    if (Array.isArray(n)) return n.forEach(walk)
    if (typeof n !== 'object' || n === null) return
    const node = n as { type?: string; start?: number; end?: number }
    if ((node.type === 'Literal' || node.type === 'TemplateElement' || node.type === 'JSXText') && node.start !== undefined) {
      const text = source.slice(node.start, node.end)
      if (DOT.test(text)) out.push(`${file}:${source.slice(0, node.start + text.search(DOT)).split('\n').length} ${text.trim().slice(0, 80)}`)
    }
    for (const [k, v] of Object.entries(node)) if (k !== 'type') walk(v)
  }
  walk(parsed.program)
  return out
}

const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter((f) => !/\.(test|testing)\.|(^|[\\/])samples[\\/]/.test(f))

it('no string, template or JSX text in the source holds a "·"', () => {
  const scripts = files.filter((f) => /\.tsx?$/.test(f))
  expect(scripts.length).toBeGreaterThan(100)
  expect(scripts.flatMap((f) => dotsIn(f, readFileSync(join(SRC, f), 'utf8')))).toEqual([])
})

it('no style writes a "·"', () => {
  const styles = files.filter((f) => f.endsWith('.css'))
  expect(styles.length).toBeGreaterThan(10)
  expect(styles.filter((f) => /[·•∙⋅‧・]|\\0*b7/i.test(readFileSync(join(SRC, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')))).toEqual([])
})

it('the reader finds each way a dot is written, and passes a comment', () => {
  const found = (source: string) => dotsIn('x.tsx', source).length
  expect(found("const a = 'b · c'")).toBe(1)
  expect(found("const a = 'b \\u00b7 c'")).toBe(1)
  expect(found("const a = 'b \\xB7 c'")).toBe(1)
  expect(found('const a = `${b} · ${c}`')).toBe(1)
  expect(found('const a = b.split(/ · /)')).toBe(1)
  expect(found('const a = <p>b · c</p>')).toBe(1)
  expect(found('const a = <p>b &middot; c</p>')).toBe(1)
  expect(found('const a = <p title="b · c" />')).toBe(1)
  expect(found("// b · c\nconst a = 'b, c' /* b · c */")).toBe(0)
})
