// Stand-in for scripts/export-baseline.mjs --compare <dir> --raw: copies the baseline's files (all, or the scenario's
// few) into its latest folder and prints the real script's tally lines and ALL PASS (or the scenario's lines and last).
import { cpSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { called, during, scenario } from './common.mjs'

const n = called('exports')
const argv = process.argv.slice(2)
const dir = argv[argv.indexOf('--compare') + 1]
const all = scenario().exports ?? {}
const s = all.runs?.[n] ?? all
during(s.during)
const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'))
const files = manifest.cases.flatMap((c) => c.files.map((f) => f.file)).filter((f) => !s.only || s.only.includes(f))
const { exportsLatest } = await import('./run-out.mjs').catch(() => ({ exportsLatest: (/** @type {string} */ d) => `${d}.latest` }))
const to = exportsLatest(dir)
mkdirSync(to, { recursive: true })
const tally = {}
for (const f of files) {
  cpSync(join(dir, f), join(to, f))
  const kind = f.split('.').at(-1)
  tally[kind] ??= { n: 0 }
  tally[kind].n++
}
for (const [kind, t] of Object.entries(tally)) console.log(`${kind}: ${t.n} of ${t.n} pass, ${t.n} byte-equal to the baseline`)
// Tooling task 2b: a scenario's own lines (a failed assertion, a diagnostic, `repeat` copies of the first for a long
// output), and `kill`: the job ended by SIGKILL before its verdict (Codex #28 of tooling 2).
for (const [i, line] of (s.lines ?? []).entries()) console.log(i === 0 && s.repeat ? `${line}\n`.repeat(s.repeat).slice(0, -1) : line)
if (s.kill) process.kill(process.pid, 'SIGKILL')
console.log(s.last ?? '\nALL PASS')
process.exitCode = s.exit ?? 0
