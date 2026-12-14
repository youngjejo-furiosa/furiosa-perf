// Best per side against the old RNGD vs GPU page (slice 2, plan task 4's gate; Codex 4 and 5).
//
// For every Text model of the reference site (.local/site-old), at the shape Explorer opens it on, it works out the
// counts Explorer's Compare rules pick under Best per side (src/domain/explorer/compare.ts, loaded through Vite with no
// server and no port, scoring each run from its file) and reads the "×n" the old RNGD vs GPU page prints for that
// model with Devices "Best per side". The old page is opened with every model shown (show=all), RTX PRO 6000 at its
// newest version per model, TPS per kW, and the same shape, SLO and server power; its RNGD platform is set to the
// model's own newest release, as Explorer's is. Counts are compared only where both pages choose from the same runs
// (Summary's candidates are worked out on the old page with its own helpers); a model whose runs differ, or which the
// old page leaves out, is listed with the reason. Every model, aligned or not, is also checked against the pair worked
// out independently on the old page from the index and the designer's answers (explorer-old.page.js `expected`).
//
//   node scripts/explorer-best.mjs           exit 1 on any difference
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createServer } from 'vite'
import { expectedPair, oldPage, PORT_OLD, readSummaryBest } from './explorer-old.mjs'
import { launch, PORTAL, run, serve, SITE_OLD } from './harness.mjs'

// The settings each model is compared at: the default SLO, one where explorer-same-count's RTX PRO 6000 changes its
// best count, and server power changed on both sides.
/** @type {{ slo: number, kw: Record<string, string> }[]} */
const CASES = [
  { slo: 20, kw: {} },
  { slo: 15, kw: {} },
  { slo: 20, kw: { kw_rngd: '6', kw_rtx: '1' } },
]
// Models whose candidates may differ between the two pages, by name, each with its reason.
// Slice 5 task 1 (D91): two hand-made models whose RNGD ×n run measured only another shape. RNGD vs GPU collects
// counts from every run of the RNGD platform, whatever its shape (summary.js:59); Explorer only from runs at the shape.
/** @type {ReadonlySet<string>} */
const POOLS_MAY_DIFFER = new Set(['s5-null-last', 's5-other-shape'])

async function main() {
  const vite = await createServer({
    configFile: false,
    root: PORTAL,
    logLevel: 'warn',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false },
    optimizeDeps: { noDiscovery: true, include: [] },
  })
  const load = (/** @type {string} */ path) => vite.ssrLoadModule(path)
  try {
    const { candidates, resolveCompare, tpsPerKwScore } = await load('/src/domain/explorer/compare.ts')
    const { resolveScenario } = await load('/src/domain/explorer/state.ts')
    const { generationRuns } = await load('/src/domain/versions.ts')
    const { serverPower } = await load('/src/domain/server-power.ts')
    const { decodeRunFile } = await load('/src/data/point.ts')

    const index = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8'))
    const featured = JSON.parse(readFileSync(join(SITE_OLD, 'featured.json'), 'utf8'))
    /** @type {any[]} */
    const text = generationRuns(index).filter((/** @type {any} */ r) => r.task === 'text')
    const models = [...new Set(text.map((r) => r.model))].sort((a, b) => a.localeCompare(b))
    /** @type {Map<string, any>} */
    const files = new Map()
    const file = (/** @type {string} */ id) => {
      if (!files.has(id)) files.set(id, decodeRunFile(JSON.parse(readFileSync(join(SITE_OLD, 'data', 'runs', `${id}.json`), 'utf8'))))
      return files.get(id)
    }

    const base = await serve(SITE_OLD, PORT_OLD)
    const browser = await launch()
    const page = await oldPage(browser)
    /** @type {string[]} */
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))

    let compared = 0
    let failed = 0
    let independent = 0
    /** @type {string[]} */
    const listed = []
    for (const at of CASES) {
      const kwText = Object.entries(at.kw).map(([k, v]) => `${k}=${v}`).join(' ') || 'default server power'
      console.log(`\n== SLO ${at.slo}, ${kwText}`)
      const ctx = { serverPower: serverPower(at.kw), scale: 'measured' }
      /** @type {Map<string, any>} */
      const summaries = new Map()
      for (const model of models) {
        const scenario = resolveScenario(index, featured, { task: 'text', model })
        const shape = scenario.shape
        const c = candidates(text, model, shape)
        const ids = [...c.rngd, ...c.rtx].map((r) => r.id)
        const loaded = new Map(ids.map((id) => [id, file(id)]))
        const m = resolveCompare(c, { counts: 'best' }, tpsPerKwScore(loaded, shape, at.slo, ctx))
        const mine = `RNGD ×${m.rngd?.n ?? '—'}${m.rngd?.layout ? ` ${m.rngd.layout}` : ''} · RTX PRO 6000 ×${m.rtx?.n ?? '—'}`
        const line = [`${model} @ ${shape}: Explorer ${mine}`]

        // Independently, on the old page: Summary's scoring on the pool D19 names (explorer-old.page.js `expected`).
        const q = new URLSearchParams({ task: 'text', model, scen: shape, counts: 'best', slo: String(at.slo), ...at.kw })
        const want = await expectedPair(page, base, `#explorer?${q}`)
        const sameAsExpected = want.rngd === (m.rngd?.id ?? null) && want.rtx === (m.rtx?.id ?? null)
        independent++
        if (!sameAsExpected) {
          failed++
          line.push(`MISMATCH with the pair worked out on the old page: ${want.rngd ?? '—'} vs ${want.rtx ?? '—'}`)
        }

        if (!c.rngd.length) {
          line.push('not on RNGD vs GPU: no RNGD run at this shape, so no RNGD platform to set')
          listed.push(`SLO ${at.slo}, ${kwText}: ${model}: no RNGD run`)
          console.log(line.join('\n  '))
          continue
        }
        const r0 = c.rngd[0]
        const platform = `${r0.hw}|${r0.backend}|${r0.ver}`
        const key = `${shape}|${platform}`
        if (!summaries.has(key)) summaries.set(key, await readSummaryBest(page, base, { scen: shape, rngd: platform, slo: at.slo, kw: at.kw }))
        const old = summaries.get(key)
        const applied = old.settings
        if (applied.scen !== shape || applied.rngd !== platform || applied.dev !== 'best' || applied.show !== 'all' || applied.gpu !== 'hw:RTX-PRO-6000' || +applied.slo !== at.slo) {
          failed++
          line.push(`the old page did not apply the settings: ${JSON.stringify(applied)}`)
          console.log(line.join('\n  '))
          continue
        }
        const theirs = [...(old.pools[model] ?? [])].sort()
        const ours = [...ids].sort()
        const row = old.rows.find((/** @type {any} */ x) => x.model === model)
        if (theirs.join('~') !== ours.join('~')) {
          const only = (/** @type {string[]} */ a, /** @type {string[]} */ b) => a.filter((x) => !b.includes(x))
          // On the reference site both pages choose from the same runs for every model; a difference there means the
          // candidates changed. A model of real data that legitimately differs (say, measured on the task's newest
          // RNGD release only at another shape) goes in POOLS_MAY_DIFFER with its reason.
          const allowed = POOLS_MAY_DIFFER.has(model)
          if (!allowed) failed++
          line.push(`${allowed ? 'not compared' : 'UNEXPECTED'}: the runs differ (Summary only: ${only(theirs, ours).join(', ') || '—'}; Explorer only: ${only(ours, theirs).join(', ') || '—'})`)
          listed.push(`SLO ${at.slo}, ${kwText}: ${model}: runs differ`)
        } else if (!row) {
          const why = !c.rtx.length ? 'no RTX PRO 6000 run' : 'no value on a side'
          line.push(`left out by the old page (${why}); Explorer draws ${mine}`)
          listed.push(`SLO ${at.slo}, ${kwText}: ${model}: left out by RNGD vs GPU (${why})`)
        } else {
          compared++
          const same = row.rngd === (m.rngd?.n ?? null) && row.gpu === (m.rtx?.n ?? null)
          line.push(`${same ? 'same' : 'DIFFERENT'}: RNGD vs GPU prints "${row.rngdText}" and "${row.gpuText}"`)
          if (!same) failed++
        }
        console.log(line.join('\n  '))
      }
    }
    if (errors.length) {
      failed++
      console.log(`\npage errors: ${errors.join(' / ')}`)
    }
    console.log(`\nListed, not compared with RNGD vs GPU (${listed.length}):`)
    for (const l of listed) console.log(`  ${l}`)
    console.log(`\n${compared} counts compared with RNGD vs GPU; ${independent} pairs checked against the old page's worked-out pair; ${failed} failed`)
    return failed ? 1 : 0
  } finally {
    await vite.close()
  }
}

await run(main)
