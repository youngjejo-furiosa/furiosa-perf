/// <reference lib="dom" />
// Slice 5's pictures for the design review (plan task 9, section 6 "Pictures"; builder brief "Design review"): every
// state of RNGD vs GPU at 1440 and at 375 px, the old page at 1440 for the same address, and the ranked-bars
// prototype's pictures, into one folder with an INDEX.md. Run by `npm run shots` (scripts/shots.mjs) against the
// assembled site; on its own, against the Vite dev server on 5181 (harness.mjs explorerApp). Pictures only: it checks
// nothing. The 2× crops and the measurement sheets come from `npm run measure` (scripts/measure.mjs), listed in the
// index under "Crops".
//
// Each state is <state>-1440.png and <state>-375.png, the whole page (the window first scrolled to the top, so the sticky
// bar is drawn where it belongs); a state of the window only (a list open, a focus ring) is named so. The old page is
// old-<state>-1440.png, the whole page.
//
//   node scripts/summary-shots.mjs --out <dir> [--base <url>] [--old <url>] [--prototype <dir>] [--crops <dir>]
//                                  [--only default,tps]
// --crops names the folder `npm run measure -- --job s5-final/<name>` wrote (.local/review/s5-final): each job's crops,
// pages and measurements.md are copied to <out>/crops/<name>/ and listed in the index.
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { explorerApp, fullShot, launch, openNote, run } from './harness.mjs'
import { openSummary } from './summary-old.mjs'
import { NEW_READY } from './summary-page.mjs'

/** @typedef {import('playwright-core').Page} Page */
/**
 * A state: its name, the address, what it shows, what to do once drawn, and whether the old page has the same link.
 * @typedef {{ name: string, hash: string, shows: string, act?: (page: Page) => Promise<void>, route?: (page: Page) => Promise<void>, old?: string | false, window?: boolean, ready?: 'drawn' | 'blob' }} State
 */

// "How this is calculated" pressed open (pinned). It is a floating panel (feedback round 1, F13) that a scroll moving its
// trigger closes, so its states are pictured as the window, where the press left it.
const note = (/** @type {Page} */ page) => openNote(page)
// Run files of the Text task held (never answered): the panel waits with the kit's spinner.
const holdText = async (/** @type {Page} */ page) => {
  await page.route('**/data/runs/*.json', (route) => (route.request().url().includes('--text--') ? undefined : route.continue()))
}
// One run file of the default comparison answers 500: the shared failure alert.
const failOne = async (/** @type {Page} */ page) => {
  await page.route('**/data/runs/*.json', (route) =>
    route.request().url().includes('RNGD_8_furiosa-llm_2026.4.0--baseline--text--Qwen3.6-27B-FP8') ? route.fulfill({ status: 500, body: 'no' }) : route.continue(),
  )
}

/** @type {State[]} */
const STATES = [
  { name: 'default', hash: '#summary', shows: 'The default: TPS per kW at SLO 20, featured models (Models on Featured, the count line, no step; F17, F18), RTX PRO 6000 newest per model, Same as RNGD; the nearest-count notes ("· GPU ×8 not measured"), "≥" on four multiples' },
  { name: 'show-all', hash: '#summary?show=all', shows: 'Every model (Show: All models): 32 rows, a dash where a row has no multiple' },
  { name: 'bounds-older-version', hash: '#summary?gpu=hw%3AH100-80GB-HBM3&show=all', shows: 'H100 newest per model, every model: "≥" (RNGD a bound), "≤" (the GPU a bound), both bounds unmarked, the older-version notes ("· vLLM 0.11.0"), a multiple below 1' },
  { name: 'no-multiple', hash: '#summary?slo=200&show=all', shows: 'SLO 200: no row has a multiple; dashes, bars at zero, values still shown' },
  { name: 'all-below-1', hash: '#summary?gpu=H100-80GB-HBM3%7Cvllm%7C0.11.0&metric=users&show=all', shows: 'Users at SLO against H100 0.11.0: every multiple below 1×, all muted' },
  { name: 'cap-88', hash: '#summary?show=10', shows: 'Top 10: two rows whose RNGD bar is capped at 88 %' },
  { name: 'show-open', hash: '#summary?show=10', shows: 'The Show list open on the bar under Models: All (the selected value marked; F17)', window: true, act: async (page) => {
    await page.getByRole('combobox', { name: 'Show', exact: true }).click()
    await page.waitForTimeout(400)
  } },
  { name: 'tps-picked', hash: '#summary?metric=tps&pick=Qwen3.6-27B-FP8', shows: 'Output TPS: the tiles with Qwen3.6-27B-FP8 picked (selected), its per-batch chart, labels "b64 · 2.47×"' },
  { name: 'tpot', hash: '#summary?metric=tpot', shows: 'TPOT p50, lower is better: labels "… faster/slower", "Lower is better." in the caption' },
  { name: 'tpot-nearest-count', hash: '#summary?metric=tpot&show=all&pick=explorer-closest', shows: 'TPOT, every model, a tile with a nearest count picked ("(×8 not measured)" in its line and heading)' },
  { name: 'embedding', hash: '#summary?task=embedding', shows: 'Embedding: Total TPS, two tiles, the chart; Show has no Featured' },
  { name: 'rerank', hash: '#summary?task=rerank', shows: 'Rerank: Pairs / s' },
  { name: 'one-batch', hash: '#summary?task=embedding&scen=128%2F0%231&pick=s5-one-batch', shows: 'A chart of one batch: the kit names the two bars by series, no legend; the per-batch line names b1 and its multiple (K54)' },
  { name: 'fold-open-changed', hash: '#summary?kw_rtx=8', shows: 'Server power open by itself: the RTX PRO 6000 figure changed to 8 kW; the caption names it' },
  { name: 'method-note-ranked', hash: '#summary', shows: '"How this is calculated" open on the ranked body: the how-line, the bound line, the hint sentence', act: note, window: true },
  { name: 'method-note-per-batch', hash: '#summary?metric=tps', shows: '"How this is calculated" open on the per-batch body: the corrected ranking sentence', act: note, window: true },
  { name: 'fold-and-note-open', hash: '#summary?kw_rtx=8&show=all', shows: 'The fold open (a changed figure) and the method note open, every model: the most the page holds at once', act: note, window: true },
  { name: 'empty-no-rngd', hash: '#summary?task=embedding&scen=256%2F0%234', shows: 'No RNGD result at the shape: "No RNGD results for this task."; the RNGD select disabled, reading "None"' },
  { name: 'empty-nothing-ranked', hash: '#summary?gpu=hw:MI300X', shows: 'MI300X: nothing ranked, "No RNGD points for this task and ISL/OSL."' },
  { name: 'empty-nothing-ranked-more', hash: '#summary?gpu=hw%3AMI300X&metric=tps', shows: 'Featured, none ranked: the empty line with "Show all models" under it (F17), the count line "0 featured models of 1 ranked."' },
  { name: 'loading', hash: '#summary', shows: 'Run files loading (Text files held): the column usable, the kit spinner in the panel', route: holdText, ready: 'blob', old: false },
  { name: 'failed', hash: '#summary', shows: 'A run file failed (500): the shared failure alert in the panel', route: failOne, ready: 'blob', old: false },
  { name: 'focus-tile', hash: '#summary?metric=tps', shows: 'Keyboard focus on a tile (its ring), reached with Tab', window: true, old: false, act: async (page) => {
    await page.locator('[data-shown-row]').nth(1).focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    await page.waitForTimeout(300)
  } },
  { name: 'focus-after-more', hash: '#summary?show=10', shows: 'After the last "more" step (Top 10 → 20 → All, by keyboard): focus on the first row not shown before', window: true, old: false, act: async (page) => {
    for (let i = 0; i < 2; i++) {
      await page.locator('.summary-more').focus()
      await page.keyboard.press('Enter')
      await page.waitForTimeout(900)
    }
  } },
]

await run(async () => {
  const args = process.argv.slice(2)
  const arg = (/** @type {string} */ name) => {
    const at = args.indexOf(name)
    if (at < 0) return undefined
    const v = args[at + 1]
    args.splice(at, 2)
    return v
  }
  const outArg = arg('--out')
  if (!outArg) throw new Error('--out <dir> is needed')
  const out = resolve(outArg)
  mkdirSync(out, { recursive: true })
  const oldBase = arg('--old')
  const prototype = arg('--prototype')
  const crops = arg('--crops')
  const only = arg('--only')?.split(',')
  // Task 10, Codex code review 12: every name `--only` gives must be a state, so a typo does not make no pictures.
  const unknown = (only ?? []).filter((n) => !STATES.some((s) => s.name === n))
  if (unknown.length) throw new Error(`--only takes ${STATES.map((s) => s.name).join(', ')}; got ${unknown.join(', ')}`)
  const app = await explorerApp(args)
  const browser = await launch()
  /** @type {{ state: State, files: string[] }[]} */
  const made = []
  for (const state of STATES.filter((s) => !only || only.includes(s.name))) {
    const files = []
    for (const width of [1440, 375]) {
      const page = await browser.newPage({ viewport: { width, height: width === 1440 ? 1000 : 800 } })
      if (state.route) await state.route(page)
      await page.goto(app.base + state.hash)
      if (state.ready === 'blob') {
        await page.waitForSelector('[data-summary]', { timeout: 20000 })
        await page.waitForTimeout(1500)
      } else {
        await page.waitForFunction(NEW_READY, null, { timeout: 20000 })
        await page.waitForTimeout(300)
      }
      await page.mouse.move(width - 2, 2)
      if (state.act) await state.act(page)
      if (!state.window) await page.evaluate(() => scrollTo(0, 0))
      await page.waitForTimeout(450)
      const file = `${state.name}-${width}.png`
      if (state.window) await page.screenshot({ path: join(out, file) })
      else await fullShot(page, { path: join(out, file) })
      files.push(file)
      await page.close()
    }
    if (oldBase && state.old !== false) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
      await openSummary(page, oldBase, state.old ?? state.hash)
      await page.waitForTimeout(600)
      const file = `old-${state.name}-1440.png`
      await page.screenshot({ path: join(out, file), fullPage: true })
      files.push(file)
      await page.close()
    }
    made.push({ state, files })
    console.log(`  ${files.join(', ')}`)
  }
  // The prototype's pictures (the designer's chosen ranked bars, 10 Dec), copied as they are.
  /** @type {string[]} */
  const refs = []
  if (prototype && existsSync(prototype)) {
    mkdirSync(join(out, 'prototype'), { recursive: true })
    for (const f of readdirSync(prototype).filter((x) => x.endsWith('.png'))) {
      copyFileSync(join(prototype, f), join(out, 'prototype', f))
      refs.push(`prototype/${f}`)
    }
  }
  // The 2× crops and measurement sheets of `npm run measure`, one folder per job.
  /** @type {{ job: string, files: string[] }[]} */
  const cropJobs = []
  if (crops && existsSync(crops)) {
    for (const job of readdirSync(crops, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()) {
      cpSync(join(crops, job), join(out, 'crops', job), { recursive: true })
      cropJobs.push({ job, files: readdirSync(join(crops, job)).sort() })
    }
  }
  if (!only) writeFileSync(join(out, 'INDEX.md'), indexText(made, refs, cropJobs, !!oldBase))
  console.log(`${made.reduce((n, m) => n + m.files.length, 0)} pictures, ${refs.length} prototype pictures and ${cropJobs.length} crop folders in ${out}`)
  return 0
})

/**
 * The folder's index: every state with its address, what it shows and its files; the crops; the references.
 * @param {{ state: State, files: string[] }[]} made @param {string[]} refs @param {{ job: string, files: string[] }[]} cropJobs @param {boolean} old
 */
function indexText(made, refs, cropJobs, old) {
  const lines = [
    '# RNGD vs GPU, slice 5: pictures for the design review',
    '',
    'Made by `npm run shots -- --only s5` (scripts/summary-shots.mjs) from the assembled site (`.local/site-new`) and the old viewer\'s reference site (`.local/site-old`), headless Chrome, scale 1. Each state is the whole page at 1440 and at 375 px wide (the window only where the name says a list is open or a focus ring is shown). `old-<state>-1440.png` is the old page at the same address, the whole page at 1440. The 2× crops and measurement sheets are under `crops/`, from `npm run measure`.',
    '',
    '## States',
    '',
    '| State | Address | What it shows | Pictures |',
    '|---|---|---|---|',
    ...made.map((m) => `| ${m.state.name} | \`${m.state.hash}\` | ${m.state.shows.replace(/\|/g, '\\|')} | ${m.files.map((f) => `\`${f}\``).join(', ')} |`),
    '',
    old ? 'The old page is pictured for every state but loading, failed and the two focus states, which a fresh load of its address cannot show.' : 'The old page was not given (`--old`), so it is not pictured.',
    '',
    '## Crops (2×) and measurements',
    '',
    ...(cropJobs.length
      ? cropJobs.flatMap((c) => [`- \`crops/${c.job}/\`: ${c.files.filter((f) => f.endsWith('.png')).map((f) => `\`${f}\``).join(', ')}${c.files.includes('measurements.md') ? '; `measurements.md`' : ''}`])
      : ['None: `npm run measure -- --job s5-final/<name> …` writes them; `--crops` names where.']),
    '',
    '## References',
    '',
    ...(refs.length
      ? ['The ranked-bars prototype the designer chose (10 Dec), `prototypes/ranked-bars/shots/` in the orchestration folder, copied as they are. `multiple-4-dimmed@2x.png` is the one the plan names (the multiple below 1× dimmed).', '', ...refs.map((r) => `- \`${r}\``)]
      : ['The prototype\'s pictures were not given (`PROTOTYPE_SHOTS`, `--prototype`).']),
    '',
    '## Not pictured',
    '',
    '- Hover: "How this is calculated" opens when the pointer rests on it, as on a press (feedback round 1, F13); it is pictured pressed. Nothing else needs hover (D97).',
    '- Motion: the fold\'s and the method note\'s opening, the kit\'s colour fades; not pictured.',
    '- Focus: only the two states named focus-*; every stop\'s ring is checked by computed style in `summary-checks.mjs keyboard`.',
    '',
  ]
  return lines.join('\n')
}
