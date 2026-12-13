import { describe, expect, it } from 'vitest'

// The samples are committed to a public repository, so none may carry a path of the machine that wrote it: no home
// folder and no absolute `source`. The commands a run recorded keep the paths of the benchmark host they ran on
// (/root/venv/bin/..., /home/bench/results/...): they are what the old pages show, not paths of this machine.
const FILES = import.meta.glob('./samples/*', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>

// The home folder this checkout sits in (/Users/<name>/ or /home/<name>/), read from where the test runs.
const HOME = decodeURIComponent(new URL(import.meta.url).pathname).match(/^\/(?:Users|home)\/[^/]+\//)?.[0]
const MACHINE: RegExp[] = [/\/Users\//, /[A-Za-z]:(?:\\\\|\/)Users(?:\\\\|\/)/i, /\/var\/folders\//, /\/private\/(?:var|tmp)\//, /file:\/\//]

// A path that is not under the results root: absolute, from the home folder, or climbing out with `..`.
const outside = (p: string) => /^(?:\/|~|[A-Za-z]:)/.test(p) || p.split(/[\\/]/).includes('..')

function sources(v: unknown, at: string, out: string[]): string[] {
  if (Array.isArray(v)) v.forEach((x, i) => sources(x, `${at}[${i}]`, out))
  else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) {
      if (k === 'source' && typeof x === 'string' && outside(x)) out.push(`${at}.${k} = ${x}`)
      else sources(x, `${at}.${k}`, out)
    }
  }
  return out
}

describe('the samples carry no path of the machine that wrote them', () => {
  it('there are samples to check', () => {
    expect(Object.keys(FILES).length).toBeGreaterThan(0)
  })
  for (const [name, text] of Object.entries(FILES)) {
    it(`${name}: no home folder or temporary folder of this machine`, () => {
      const found = MACHINE.filter((re) => re.test(text)).map(String)
      if (HOME && text.includes(HOME)) found.push(HOME)
      expect(found).toEqual([])
    })
    if (name.endsWith('.json')) {
      it(`${name}: every source is relative, under the results root`, () => {
        expect(sources(JSON.parse(text), name, [])).toEqual([])
      })
    }
  }
})
