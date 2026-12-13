// The custom Y formula (D63): arithmetic over a point's values and parameters per hardware and count, such as
// "out / n * 8 / a". The old parser ported as it is (explorer.js:37-83): its tokens, its grammar, its error messages
// word for word. It is parsed by hand and never run as code, because the formula comes from the address and a shared
// link must not run anything (Codex 3): no import, no dynamic property lookup, no runner. The operators and the seven
// functions are dispatched by name below, and names are looked up in a Map, never on an object, so `constructor` or
// `__proto__` is a plain parameter. formula.test.ts walks this module's syntax tree and its run-time imports to hold
// that.
//
// Values are kept as recorded until an operator meets them (Codex 4): the old page put each point value on its values
// object as recorded (`null` where the point lacks it, undefined where the run lacks the column) and applied
// JavaScript's own arithmetic, so `power` alone on a null cell is no value while `power + 1` is 1, and an absent column
// makes `power + 1` not a number. formulaResult checks the final value once, as the old chart did (explorer.js:350).

// The point values a formula may use (explorer.js:40-43), in the old panel's order.
export const POINT_VALUES: readonly string[] = ['out', 'conc', 'n', 'isl', 'osl', 'ttft50', 'ttft99', 'tpot50', 'tpot99', 'power']
// The functions (explorer.js:45), in the old panel's order.
export const FUNCTIONS: readonly string[] = ['min', 'max', 'log', 'log10', 'sqrt', 'abs', 'exp']
// The defaults when the address has no formula or no name (explorer.js:308).
export const DEFAULT_FORMULA = 'out / n * 8 / a'
export const DEFAULT_NAME = 'Custom'
// The longest formula read (task 13; the slice's code review, finding 1). The parser and the evaluator recurse once per
// bracket, sign or operator, and a formula comes from a shared link: a long one overflowed the stack while the page
// drew. Within this length every formula evaluates (formula.test.ts); the old page had no limit.
export const MAX_FORMULA = 1000

// A value as the formula reads it: as recorded (a point's cell may be a number, text, true or false, null, or absent),
// or a parameter's number.
export type Operand = number | string | boolean | null | undefined

export interface Compiled {
  // The names that are neither point values nor functions, in order of first use (explorer.js:65).
  params: readonly string[]
  // The formula's value on these values, as the old JavaScript worked it out: a name with no value reads undefined.
  evaluate(values: ReadonlyMap<string, Operand>): Operand
}

type Expr = (values: ReadonlyMap<string, Operand>) => Operand

// JavaScript's own operators on the values as they are. The casts only quiet the type checker: at run time each operator
// meets the recorded value, so null counts as 0, numeric text as its number, and `+` joins text, as on the old page.
const plus = (a: Operand, b: Operand): Operand => (a as number) + (b as number)
const minus = (a: Operand, b: Operand): Operand => (a as number) - (b as number)
const times = (a: Operand, b: Operand): Operand => (a as number) * (b as number)
const over = (a: Operand, b: Operand): Operand => (a as number) / (b as number)
const negate = (a: Operand): Operand => -(a as number)
const raise = (a: Operand, b: Operand): Operand => Math.pow(a as number, b as number)

// The seven functions, by name (explorer.js:45). Each receives the values as they are, as Math's own did.
function call(name: string, args: readonly Operand[]): Operand {
  const xs = args as readonly number[]
  switch (name) {
    case 'min':
      return Math.min(...xs)
    case 'max':
      return Math.max(...xs)
    case 'log':
      return Math.log(xs.at(0) as number)
    case 'log10':
      return Math.log10(xs.at(0) as number)
    case 'sqrt':
      return Math.sqrt(xs.at(0) as number)
    case 'abs':
      return Math.abs(xs.at(0) as number)
    case 'exp':
      return Math.exp(xs.at(0) as number)
  }
  throw new Error('unexpected ' + name)
}

// Returns the parameters and the formula's value, or throws an Error naming what is wrong, in the old words.
export function compileFormula(src: string): Compiled {
  if (String(src).length > MAX_FORMULA) throw new Error(`the formula is longer than ${MAX_FORMULA} characters`)
  const toks = String(src).match(/\d*\.?\d+(?:e[+-]?\d+)?|[A-Za-z_]\w*|\S/gi) ?? []
  const params: string[] = []
  let i = 0
  const peek = () => toks.at(i)
  const take = (t?: string): string | undefined => {
    const here = toks.at(i)
    if (t !== undefined && here !== t) throw new Error('expected ' + t + (here ? ' before ' + here : ' at the end'))
    i += 1
    return here
  }
  function atom(): Expr {
    const t = take()
    if (t === undefined) throw new Error('formula ends too early')
    if (t === '(') {
      const e = sum()
      take(')')
      return e
    }
    if (t === '-') {
      const e = power()
      return (v) => negate(e(v))
    }
    if (/^\d|^\./.test(t)) {
      const c = Number(t)
      return () => c
    }
    if (!/^[A-Za-z_]/.test(t)) throw new Error('unexpected ' + t)
    if (FUNCTIONS.includes(t)) {
      take('(')
      const args = [sum()]
      while (peek() === ',') {
        take(',')
        args.push(sum())
      }
      take(')')
      return (v) => call(t, args.map((a) => a(v)))
    }
    if (!POINT_VALUES.includes(t) && !params.includes(t)) params.push(t)
    return (v) => v.get(t)
  }
  function power(): Expr {
    const b = atom()
    if (peek() === '^') {
      take('^')
      const e = power()
      return (v) => raise(b(v), e(v))
    }
    return b
  }
  function product(): Expr {
    let e = power()
    while (peek() === '*' || peek() === '/') {
      const op = take()
      const l = e
      const r = power()
      e = op === '*' ? (v) => times(l(v), r(v)) : (v) => over(l(v), r(v))
    }
    return e
  }
  function sum(): Expr {
    let e = product()
    while (peek() === '+' || peek() === '-') {
      const op = take()
      const l = e
      const r = product()
      e = op === '+' ? (v) => plus(l(v), r(v)) : (v) => minus(l(v), r(v))
    }
    return e
  }
  const f = sum()
  if (i < toks.length) throw new Error('unexpected ' + String(toks.at(i)))
  return { params, evaluate: f }
}

// The formula's value as a figure (explorer.js:350): none for a bare null, and none unless it is a finite number as
// JavaScript's `isFinite` reads it (numeric text is its number, true is 1).
export function formulaResult(v: Operand): number | null {
  if (v === null) return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}
