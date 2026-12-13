import { parseSync } from 'vite'
import { describe, expect, it } from 'vitest'
import { compileFormula, DEFAULT_FORMULA, DEFAULT_NAME, formulaResult, FUNCTIONS, MAX_FORMULA, POINT_VALUES, type Operand } from './formula'
import { oldViewer } from './old-viewer.testing'

const old = oldViewer()

// The old parser's outcome on a source: its parameters, or its error message.
function oldOutcome(src: string): { params: string[] } | { error: string } {
  try {
    return { params: old.compileFormula(src).params }
  } catch (e) {
    return { error: (e as Error).message }
  }
}
function newOutcome(src: string): { params: string[] } | { error: string } {
  try {
    return { params: [...compileFormula(src).params] }
  } catch (e) {
    return { error: (e as Error).message }
  }
}

// The formulas both parsers are run on: every operator and its precedence, `^` to the right, unary minus, nested
// brackets, each function, numbers in every form the old tokenizer reads, names that are properties of every JavaScript
// object, and every way the old parser fails.
const FORMULAS = [
  DEFAULT_FORMULA,
  '1 + 2 * 3',
  '(1 + 2) * 3',
  '1 - 2 - 3',
  '8 / 4 / 2',
  '2 * 3 / 4 * 5',
  '1 + 2 - 3 + 4',
  '2 ^ 3 ^ 2',
  '(2 ^ 3) ^ 2',
  '2 ^ -1',
  '-2 ^ 2',
  '- -3',
  '2 * -3',
  '-a * b',
  '1 - -1',
  '((1))',
  '(((a + b) * (c - d)) / e)',
  'min(1, 2, 3)',
  'max(a, b)',
  'min(a)',
  'max(1, min(2, 3), -4)',
  'log(10)',
  'log(10, 2)',
  'log10(1000)',
  'sqrt(16)',
  'abs(-3)',
  'exp(1)',
  'sqrt(-1)',
  '1 / 0',
  '0 / 0',
  '1e3',
  '1E3',
  '1e-3',
  '1.5e+2',
  '.5',
  '0.5',
  '5.',
  '1..2',
  '2e',
  '2a',
  'x1 + _y',
  'out',
  'power',
  'power + 1',
  '-power',
  'min(power)',
  'out * conc / n + isl - osl + ttft50 + ttft99 + tpot50 + tpot99',
  'max(out / n, tpot50) ^ 0.5 ^ 2 - -log10(conc) + sqrt(abs(b))',
  'out * a',
  'a / out',
  '0 - out',
  'a + b + a',
  'constructor',
  'toString * 2',
  'hasOwnProperty + valueOf',
  'isPrototypeOf',
  // Failures, each with the old message.
  'out / (n * 8',
  '',
  '   ',
  '1 +',
  '* 2',
  '(',
  ')',
  '()',
  '1 2',
  'a b',
  'min',
  'min 1',
  'min(1',
  'min(1,',
  'min()',
  'max(1; 2)',
  'min(1, 2',
  'sqrt(1) (2)',
  '+1',
  '1 % 2',
  '2 × 3',
  'a ^',
  'a.b',
  'a[0]',
  'other(1)',
  'constructor(1)',
  'out.constructor',
  '1 = 1',
  '"x"',
  '😀',
]

// Point values and parameters for every name in FORMULAS, as the old page sets them (explorer.js:313-320): the point
// values as recorded, the parameters as numbers.
const NAMES = ['a', 'b', 'c', 'd', 'e', 'x1', '_y', 'constructor', 'toString', 'hasOwnProperty', 'valueOf', 'isPrototypeOf']
const PLAIN: Record<string, Operand> = {
  out: 812.5, conc: 16, n: 4, isl: 1024, osl: 1024, ttft50: 0.41, ttft99: 1.9, tpot50: 18.2, tpot99: 31, power: 905.5,
  a: 3, b: -4, c: 2, d: 0.5, e: 7, x1: 11, _y: 0.25, constructor: 5, toString: 2, hasOwnProperty: 1, valueOf: 9, isPrototypeOf: -1,
}
// A point as recorded with gaps: power recorded as null, no TTFT column, numeric text, true (D14, Codex 4).
const GAPPY: Record<string, Operand> = { ...PLAIN, power: null, ttft50: undefined, ttft99: undefined, out: '812.5', conc: true, tpot99: 0 }
const ZERO: Record<string, Operand> = Object.fromEntries(Object.keys(PLAIN).map((k) => [k, 0]))

const asMap = (v: Record<string, Operand>) => new Map(Object.entries(v))

describe('compileFormula against the old parser (explorer.js:37-83)', () => {
  it('every name the formulas use has a value', () => {
    for (const src of FORMULAS) {
      const o = oldOutcome(src)
      if ('params' in o) for (const p of o.params) expect(NAMES, `${src}: ${p}`).toContain(p)
    }
  })
  for (const src of FORMULAS) {
    it(`${JSON.stringify(src)}: the same parameters, or the same error word for word, and the same value`, () => {
      const o = oldOutcome(src)
      expect(newOutcome(src)).toEqual(o)
      if (!('params' in o)) return
      const f = old.compileFormula(src).f
      const compiled = compileFormula(src)
      for (const values of [PLAIN, GAPPY, ZERO]) {
        // The old values object as the old page builds it: an ordinary object, point values first, then parameters.
        const oldValue = f({ ...values })
        const value = compiled.evaluate(asMap(values))
        expect(Object.is(value, oldValue), `${src}: ${String(value)} vs ${String(oldValue)}`).toBe(true)
      }
    })
  }
})

describe('compileFormula: the rules, as written', () => {
  const value = (src: string, v: Record<string, Operand> = PLAIN) => compileFormula(src).evaluate(asMap(v))
  it('* and / before + and -, each from the left', () => {
    expect(value('1 + 2 * 3')).toBe(7)
    expect(value('1 - 2 - 3')).toBe(-4)
    expect(value('8 / 4 / 2')).toBe(1)
  })
  it('^ binds to the right and before unary minus', () => {
    expect(value('2 ^ 3 ^ 2')).toBe(512)
    expect(value('-2 ^ 2')).toBe(-4)
    expect(value('2 ^ -1')).toBe(0.5)
  })
  it('numbers as 1e3, 1E3, .5 and 1.5e+2', () => {
    expect([value('1e3'), value('1E3'), value('.5'), value('1.5e+2'), value('1e-3')]).toEqual([1000, 1000, 0.5, 150, 0.001])
  })
  it('the old messages', () => {
    expect(() => compileFormula('out / (n * 8')).toThrow(new Error('expected ) at the end'))
    expect(() => compileFormula('min(1 2)')).toThrow(new Error('expected ) before 2'))
    expect(() => compileFormula('')).toThrow(new Error('formula ends too early'))
    expect(() => compileFormula('1 % 2')).toThrow(new Error('unexpected %'))
    expect(() => compileFormula('min 1')).toThrow(new Error('expected ( before 1'))
  })
  it('parameters in order of first use, never a point value or a function', () => {
    expect(compileFormula('b * out + a / b + max(n, c)').params).toEqual(['b', 'a', 'c'])
    expect(compileFormula(DEFAULT_FORMULA).params).toEqual(['a'])
  })
  it('the names the panel lists (explorer.js:40-45)', () => {
    expect(POINT_VALUES).toEqual(Object.keys(old.POINT_VARS))
    expect(FUNCTIONS).toEqual(Object.keys(old.FUNCS))
    expect([DEFAULT_FORMULA, DEFAULT_NAME]).toEqual(['out / n * 8 / a', 'Custom'])
  })
})

describe('a formula from a shared link runs nothing (Codex 3)', () => {
  const value = (src: string, v: Record<string, Operand>) => compileFormula(src).evaluate(asMap(v))
  it('names of every JavaScript object are plain parameters that read their own number', () => {
    for (const name of ['constructor', 'toString', 'valueOf', 'hasOwnProperty', '__proto__', 'prototype', '__defineGetter__']) {
      expect(compileFormula(`${name} * 2`).params).toEqual([name])
      expect(value(`${name} * 2`, { [name]: 21 })).toBe(42)
      // With no number given, a name reads nothing: not the object's own property.
      expect(value(name, {})).toBeUndefined()
    }
  })
  it('__proto__ reads its number: an intentional fix, the old evaluator kept values on an ordinary object', () => {
    expect(compileFormula('__proto__ + 1').evaluate(new Map([['__proto__', 4]]))).toBe(5)
    // The old parser lists it as a parameter, as the new one does; its value there is the object's prototype.
    expect(old.compileFormula('__proto__ + 1').params).toEqual(['__proto__'])
    const v: Record<string, unknown> = {}
    v['__proto__'] = 4
    expect(old.compileFormula('__proto__ + 1').f(v)).toBe('[object Object]1')
  })
  it('a call of anything but the seven functions, and a property or index, is refused with the old message', () => {
    expect(() => compileFormula('other(1)')).toThrow(new Error('unexpected ('))
    expect(() => compileFormula('constructor(1)')).toThrow(new Error('unexpected ('))
    expect(() => compileFormula('out.constructor')).toThrow(new Error('unexpected .'))
    expect(() => compileFormula('a[0]')).toThrow(new Error('unexpected ['))
    expect(() => compileFormula('"alert(1)"')).toThrow(new Error('unexpected "'))
  })
  // Task 13, the slice's code review (finding 1): a long formula in a shared link overflowed the stack when evaluated,
  // and the evaluation runs while the page draws. A formula is refused past MAX_FORMULA characters; within it, the
  // deepest chains and nestings it allows still evaluate.
  it('a formula longer than MAX_FORMULA characters is refused when it is read, so nothing deep is ever evaluated', () => {
    expect(MAX_FORMULA).toBe(1000)
    expect(() => compileFormula('1*'.repeat(30000) + '1')).toThrow(new Error(`the formula is longer than ${MAX_FORMULA} characters`))
    expect(() => compileFormula('a'.repeat(MAX_FORMULA + 1))).toThrow(new Error(`the formula is longer than ${MAX_FORMULA} characters`))
  })
  it('the deepest formulas within the limit evaluate: a flat chain, nested brackets, unary minus, ^ and a long max', () => {
    const fit = (s: string) => {
      expect(s.length).toBeLessThanOrEqual(MAX_FORMULA)
      return compileFormula(s).evaluate(asMap({}))
    }
    expect(fit('1*'.repeat(499) + '1')).toBe(1)
    expect(fit('('.repeat(499) + '1' + ')'.repeat(499))).toBe(1)
    expect(fit('-'.repeat(998) + '1')).toBe(1)
    expect(fit('1^'.repeat(499) + '1')).toBe(1)
    expect(fit(`max(${Array(332).fill('1').join(',')})`)).toBe(1)
  })
})

describe('formulaResult: the final value checked once (explorer.js:350; Codex 4)', () => {
  it('a bare null is no value; null in arithmetic is 0, as the old page read it', () => {
    expect(formulaResult(compileFormula('power').evaluate(asMap({ power: null })))).toBeNull()
    expect(formulaResult(compileFormula('power + 1').evaluate(asMap({ power: null })))).toBe(1)
    expect(formulaResult(compileFormula('power + 1').evaluate(asMap({ power: 0 })))).toBe(1)
    // An absent column is not a number.
    expect(formulaResult(compileFormula('power + 1').evaluate(asMap({ power: undefined })))).toBeNull()
    expect(formulaResult(compileFormula('power').evaluate(asMap({ power: undefined })))).toBeNull()
  })
  it('NaN and the infinities are no value; numeric text and true are their numbers', () => {
    expect([formulaResult(NaN), formulaResult(Infinity), formulaResult(-Infinity)]).toEqual([null, null, null])
    expect([formulaResult('12'), formulaResult(true), formulaResult(-0), formulaResult('[object Object]1')]).toEqual([12, 1, -0, null])
  })
})

// ---- the structural guard (Codex 3, portal-orch's call) ---------------------------------------------------------------
// The formula's module is read as a syntax tree, not searched for spellings. Its own tree may hold no import that runs
// code, no dynamic import, no computed property (`x[name]`: what makes `constructor` or `__proto__` reach an object's
// insides), no `new` but of Map, Set and Error, no tagged template and no `with`, and no name that runs or reaches code
// (eval, Function, the timers, the global object, Reflect, the prototype chain). Every module it imports at run time is
// walked with the same rules; it imports none today, so a new import is caught where it is added.

type Node = { type: string; [key: string]: unknown }

const SOURCES = import.meta.glob(['../**/*.ts', '!../**/*.test.ts', '!../**/*.testing.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const ROOT = 'file:///portal/src/domain/'
const sourceAt = new Map(Object.entries(SOURCES).map(([k, v]) => [new URL(k, ROOT).pathname, v]))

const BANNED_NAMES = new Set([
  'eval', 'Function', 'AsyncFunction', 'GeneratorFunction', 'setTimeout', 'setInterval', 'setImmediate', 'queueMicrotask',
  'execScript', 'require', 'importScripts', 'globalThis', 'window', 'self', 'document', 'global', 'Reflect', 'Proxy',
  'WebAssembly', 'Worker', 'fetch', 'XMLHttpRequest', 'constructor', 'prototype', '__proto__', '__defineGetter__',
  '__lookupGetter__', 'defineProperty', 'getPrototypeOf', 'setPrototypeOf',
])
const NEW_ALLOWED = new Set(['Map', 'Set', 'Error'])
// The names that run text as code, or code elsewhere: what every module the custom Y reaches is held to.
const RUNNERS = new Set(['eval', 'Function', 'AsyncFunction', 'GeneratorFunction', 'setTimeout', 'setInterval', 'setImmediate', 'execScript', 'require', 'importScripts', 'Worker', 'WebAssembly'])

function children(n: Node): Node[] {
  const out: Node[] = []
  for (const v of Object.values(n)) {
    if (Array.isArray(v)) for (const x of v) if (x && typeof x === 'object' && typeof (x as Node).type === 'string') out.push(x as Node)
    if (v && typeof v === 'object' && !Array.isArray(v) && typeof (v as Node).type === 'string') out.push(v as Node)
  }
  return out
}

// What is wrong with one module's tree, and the relative modules it imports at run time.
// 'strict' is the formula module's rule set; 'runners' holds a module to no runner, no dynamic import and no run-time
// import of a package.
function audit(file: string, source: string, rules: 'strict' | 'runners' = 'strict'): { problems: string[]; imports: string[] } {
  const strict = rules === 'strict'
  const parsed = parseSync(file, source)
  const problems = parsed.errors.map((e) => `${file}: does not parse: ${e.message}`)
  const imports: string[] = []
  const at = (n: Node) => `${file}:${String(n.start)}`
  const walk = (n: Node) => {
    switch (n.type) {
      case 'ImportDeclaration': {
        const specifiers = (n.specifiers as Node[]) ?? []
        const typeOnly = n.importKind === 'type' || (specifiers.length > 0 && specifiers.every((s) => s.importKind === 'type'))
        const from = String((n.source as { value: string }).value)
        if (!typeOnly) {
          if (from.startsWith('.')) imports.push(from)
          else problems.push(`${at(n)}: imports "${from}" at run time`)
        }
        break
      }
      case 'ExportAllDeclaration':
        problems.push(`${at(n)}: re-exports a module`)
        break
      case 'ExportNamedDeclaration':
        if (n.source) problems.push(`${at(n)}: re-exports a module`)
        break
      case 'ImportExpression':
        problems.push(`${at(n)}: dynamic import()`)
        break
      case 'TSImportType':
      case 'TSImportEqualsDeclaration':
      case 'TSExternalModuleReference':
        problems.push(`${at(n)}: import by another form`)
        break
      case 'MemberExpression':
        if (strict && n.computed) problems.push(`${at(n)}: computed property x[…]`)
        break
      case 'NewExpression': {
        const callee = n.callee as Node
        if (strict && (callee.type !== 'Identifier' || !NEW_ALLOWED.has(String(callee.name)))) problems.push(`${at(n)}: new of something but Map, Set or Error`)
        break
      }
      case 'TaggedTemplateExpression':
        if (strict) problems.push(`${at(n)}: tagged template`)
        break
      case 'WithStatement':
        problems.push(`${at(n)}: with`)
        break
      case 'Identifier':
      case 'PrivateIdentifier':
        if ((strict ? BANNED_NAMES : RUNNERS).has(String(n.name))) problems.push(`${at(n)}: names ${String(n.name)}`)
        break
      case 'Literal':
        if (typeof n.value === 'string' && (strict ? BANNED_NAMES : RUNNERS).has(n.value)) problems.push(`${at(n)}: the text "${n.value}"`)
        break
    }
    for (const c of children(n)) walk(c)
  }
  walk(parsed.program as unknown as Node)
  return { problems, imports }
}

// The module and everything it imports at run time, each audited.
function auditTree(path: string, rules: 'strict' | 'runners' = 'strict'): { problems: string[]; files: string[] } {
  const seen = new Set<string>()
  const problems: string[] = []
  const visit = (p: string) => {
    if (seen.has(p)) return
    seen.add(p)
    const source = sourceAt.get(p)
    if (source === undefined) {
      problems.push(`${p}: imported, but not a source the guard can read`)
      return
    }
    const r = audit(p, source, rules)
    problems.push(...r.problems)
    for (const spec of r.imports) {
      const base = new URL(spec, `file://${p}`).pathname
      const found = [`${base}.ts`, `${base}/index.ts`, base].find((x) => sourceAt.has(x))
      visit(found ?? `${base}.ts`)
    }
  }
  visit(path)
  return { problems, files: [...seen] }
}

describe('the formula module runs no code but its own arithmetic (Codex 3): a structural guard', () => {
  const FORMULA = new URL('./formula.ts', ROOT).pathname
  it('the guard reads the module', () => {
    expect(sourceAt.get(FORMULA)).toContain('export function compileFormula')
  })
  it('no import, no dynamic import, no computed property, no runner, in the module or anything it imports at run time', () => {
    const { problems, files } = auditTree(FORMULA)
    expect(problems).toEqual([])
    expect(files).toEqual([FORMULA])
  })
  // The guard goes red on each way round it (planted here, on made-up sources, so it stays proven).
  const red: [string, string][] = [
    ['an imported expression runner', "import { evaluate } from 'mathjs'\nexport const f = (s: string) => evaluate(s)"],
    ['a run-time import of a portal module', "import { x } from './elsewhere'\nexport const f = x"],
    ['a dynamic import', "export const f = (s: string) => import(s)"],
    ['eval', 'export const f = (s: string) => eval(s)'],
    ['an indirect eval', 'export const f = (s: string) => (0, globalThis.eval)(s)'],
    ['Function', "export const f = (s: string) => Function('return ' + s)()"],
    ['new Function', "export const f = (s: string) => new Function('return ' + s)()"],
    ['a timer with a string', "export const f = (s: string) => setTimeout(s)"],
    ['a computed property', 'export const f = (o: Record<string, number>, k: string) => o[k]'],
    ['a constructor reached by name', "export const f = (o: object) => o.constructor"],
    ['a constructor reached by text', "export const f = (o: Record<string, unknown>) => o['constructor']"],
    ['a re-export', "export { evaluate } from 'mathjs'"],
    ['Reflect', "export const f = (o: object, k: string) => Reflect.get(o, k)"],
  ]
  for (const [what, source] of red) {
    it(`goes red on ${what}`, () => {
      expect(audit('planted.ts', source).problems.length + audit('planted.ts', source).imports.length).toBeGreaterThan(0)
    })
  }
  it('custom-y.ts, which reads the address and hands values to it, and every module it imports at run time: no runner', () => {
    const { problems, files } = auditTree(new URL('./custom-y.ts', ROOT).pathname, 'runners')
    expect(problems).toEqual([])
    expect(files).toContain(FORMULA)
    expect(files.length).toBeGreaterThan(3)
  })
  it('a run-time import is walked too: a runner two modules away is found', () => {
    sourceAt.set('/planted/a.ts', "import { g } from './b'\nexport const f = g")
    sourceAt.set('/planted/b.ts', 'export const g = (s: string) => eval(s)')
    try {
      expect(auditTree('/planted/a.ts').problems.some((p) => p.includes('names eval'))).toBe(true)
    } finally {
      sourceAt.delete('/planted/a.ts')
      sourceAt.delete('/planted/b.ts')
    }
  })
})
