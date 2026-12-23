// The basis blob's reader (B2 task 2, plan L13): what every check and the parity reader take from `data-basis-lines`
// on the chart's host; what the head and the caption as drawn are checked against (task 7).
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { basisDiffers, basisOf, captionWords, checksSummary, classicChromeWrapper, download, overlayChromeWrapper, downloads, kitCase, lineOneOf, tallyLines, unitGaps, tallHeight } from './harness.mjs'

/** @param {...{ kind: string, text: string, runId?: string, value?: number }[]} lines */
const blob = (...lines) => JSON.stringify(lines)
/** @typedef {import('./harness.mjs').BasisPart} BasisPart */
const T = (/** @type {string} */ text) => /** @type {BasisPart} */ ({ kind: 'text', text })
const R = (/** @type {string} */ runId, /** @type {string} */ text) => /** @type {BasisPart} */ ({ kind: 'run', runId, text })
const M = (/** @type {string} */ text, /** @type {number} */ value) => /** @type {BasisPart} */ ({ kind: 'multiple', text, value })

const PAIR = blob(
  [T('gemma, Text, 1024/1024')],
  [R('RNGD_4', 'RNGD ×4, furiosa-llm 2026.4.0'), T(' vs '), R('RTX_2', 'RTX PRO 6000 ×2, vLLM 0.12.0'), T(' → '), M('2.0×', 2.04), T(' the tokens per second per kW at 20 tok/s per user')],
  [T('Measured 24 Nov 2026. Data as of 1 Dec 2026. Server power: RNGD 3 kW, RTX PRO 6000 6.5 kW')],
)
const RELEASES = blob(
  [T('gemma, Text, 1024/1024')],
  [T('RNGD ×4 across 3 furiosa-llm releases, '), R('r1', '2026.2.0'), T(' to '), R('r3', '2026.4.0'), T(' → '), M('1.01×', 1.0089), T(' from '), R('r2', '2026.3.0'), T(', '), M('1.28×', 1.28), T(' since '), R('r1', '2026.2.0')],
  [T('Measured 3 Nov to 24 Nov 2026')],
)

describe('basisOf: the blob read as the head drew it', () => {
  it('the three lines joined, line 2’s figures in order, the first as the multiple, and line 2’s runs', () => {
    expect(basisOf(PAIR)).toEqual({
      lines: ['gemma, Text, 1024/1024', 'RNGD ×4, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2, vLLM 0.12.0 → 2.0× the tokens per second per kW at 20 tok/s per user', 'Measured 24 Nov 2026. Data as of 1 Dec 2026. Server power: RNGD 3 kW, RTX PRO 6000 6.5 kW'],
      figures: ['2.0×'],
      multiple: '2.0×',
      runs: [{ runId: 'RNGD_4', text: 'RNGD ×4, furiosa-llm 2026.4.0' }, { runId: 'RTX_2', text: 'RTX PRO 6000 ×2, vLLM 0.12.0' }],
      parts: JSON.parse(PAIR),
    })
  })
  it('Across releases: both change figures, and a release named twice is two runs', () => {
    const b = basisOf(RELEASES)
    expect(b?.figures).toEqual(['1.01×', '1.28×'])
    expect(b?.multiple).toBe('1.01×')
    expect(b?.runs.map((r) => r.runId)).toEqual(['r1', 'r3', 'r2', 'r1'])
  })
  it('no figure: the multiple is null, as a head with no figure read; an empty line is ""', () => {
    const b = basisOf(blob([T('m')], [], [T('d')]))
    expect(b).toEqual({ lines: ['m', '', 'd'], figures: [], multiple: null, runs: [], parts: [[T('m')], [], [T('d')]] })
  })
  it('a figure in line 3 is not line 2’s: the head marked only line 2’s for the readers', () => {
    expect(basisOf(blob([T('m')], [T('x')], [M('3.0×', 3)]))?.figures).toEqual([])
  })
  it('no blob, or one that is not three lines of parts: null', () => {
    expect(basisOf(null)).toBeNull()
    expect(basisOf(undefined)).toBeNull()
    expect(basisOf('')).toBeNull()
    expect(basisOf('{')).toBeNull()
    expect(basisOf(JSON.stringify([[T('a')], [T('b')]]))).toBeNull()
    expect(basisOf(JSON.stringify([[T('a')], [T('b')], [{ kind: 'run', text: 'no id' }]]))).toBeNull()
    expect(basisOf(JSON.stringify([[T('a')], [T('b')], [{ kind: 'multiple', text: '2.0×' }]]))).toBeNull()
  })
})

// B2 task 7 (L10, L11; the plan's Codex review #4-#9): the head draws the Y metric over line 1, and the caption under the
// chart what was compared and line 3. The check works the caption out from line 2's own parts by its own patterns (the
// app writes it from the structure, basis.ts), and line 1 from the address the page resolved, so a wrong rule in the app
// cannot pass by agreeing with itself.
describe('captionWords: the caption’s first line as the check works it out from line 2', () => {
  const two = (/** @type {string} */ raw) => /** @type {any[]} */ (JSON.parse(raw))[1]
  it('the chart shows the number: the figure and its words go; the runs and the sentences after stay', () => {
    expect(captionWords(two(PAIR), true, 'vs')).toBe('RNGD ×4, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2, vLLM 0.12.0')
    const scaled = [R('a', 'A'), T(' vs '), R('b', 'B'), T(' → '), M('0.9×', 0.9), T(' the output tokens per second per 8-card server at 20 tok/s per user'), T('. Output TPS, Total TPS and Power are scaled.')]
    expect(captionWords(scaled, true, 'vs')).toBe('A vs B. Output TPS, Total TPS and Power are scaled.')
  })
  it('more runs: the sentence names the two the chart’s multiple compares', () => {
    const many = [R('a', 'A'), T(', '), R('b', 'B'), T(', '), R('c', 'C'), T('. A against C → '), M('1.7×', 1.7), T(' the tokens per second per kW at 20 tok/s per user.'), T(' Device counts differ; Output TPS is as measured.')]
    expect(captionWords(many, true, 'runs')).toBe('A, B, C. The multiple on the chart compares A with C. Device counts differ; Output TPS is as measured.')
    expect(captionWords(many, false, 'runs')).toBe('A, B, C. A against C → 1.7× the tokens per second per kW at 20 tok/s per user. Device counts differ; Output TPS is as measured.')
  })
  it('no number on the chart: line 2 as written; Across releases: its figures, without the metric’s words', () => {
    expect(captionWords(two(PAIR), false, 'vs')).toBe(basisOf(PAIR)?.lines[1])
    const releases = [...two(RELEASES), T(', in tokens per second per kW at 20 tok/s per user')]
    expect(captionWords(releases, false, 'releases')).toBe('RNGD ×4 across 3 furiosa-llm releases, 2026.2.0 to 2026.4.0 → 1.01× from 2026.3.0, 1.28× since 2026.2.0, at 20 tok/s per user')
  })
})

describe('lineOneOf and kitCase: line 1 and the title as the check works them out', () => {
  it('model, task, shape from the address the page resolved, the image as the Shape control names it', () => {
    expect(lineOneOf({ model: 'gemma', task: 'text', shape: '1024/1024' })).toBe('gemma, Text, 1024/1024')
    expect(lineOneOf({ model: 's4-image', task: 'image-text', shape: '768/1024@512x512' })).toBe('s4-image, Image + text, 768/1024 with a 512² image')
    expect(lineOneOf({ model: 'm', task: 'image-text', shape: '768/1024@1024x768' })).toBe('m, Image + text, 768/1024 with a 1024×768 image')
    expect(lineOneOf({ model: undefined, task: 'text', shape: undefined })).toBe('Text')
  })
  it('the axis title as the kit writes it: upper case but for kW, with the log scale’s words', () => {
    expect(kitCase('Tokens per second (TPS) per kW')).toBe('TOKENS PER SECOND (TPS) PER kW')
    expect(kitCase('Tokens per second (TPS) per kW', true)).toBe('TOKENS PER SECOND (TPS) PER kW, LOG SCALE')
  })
})

describe('basisDiffers: what the head and the caption draw that is not the blob’s', () => {
  /** The page as it should draw a blob: the title, line 1 under it, the caption, its figures and links. */
  const drawnOf = (/** @type {string} */ raw, o = /** @type {{ numbers?: string[], view?: string, href?: (id: string) => string }} */ ({})) => {
    const b = /** @type {NonNullable<ReturnType<typeof basisOf>>} */ (basisOf(raw))
    const numbers = o.numbers ?? b.figures
    const view = o.view ?? 'vs'
    const shown = numbers.length > 0 && view !== 'releases'
    const href = o.href ?? ((id) => `#explorer?drawer=${encodeURIComponent(id)}`)
    return {
      title: 'Tokens per second (TPS) per kW',
      headText: `Tokens per second (TPS) per kW${b.lines[0]}`,
      headLinks: 0,
      headFigures: 0,
      lines: [b.lines[0], captionWords(b.parts[1], shown, view), b.lines[2]],
      figures: shown ? [] : [...b.figures],
      runs: b.runs.map((r) => ({ text: r.text, href: href(r.runId) })),
      numbers,
      yAxisTitle: 'TOKENS PER SECOND (TPS) PER kW',
      yLog: false,
      view,
      resolved: { model: 'gemma', task: 'text', shape: '1024/1024', scale: 'measured' },
      hidden: /** @type {string[]} */ ([]),
    }
  }
  it('nothing when the page draws the blob as the settled layout says', () => {
    expect(basisDiffers(basisOf(PAIR), drawnOf(PAIR))).toEqual([])
    expect(basisDiffers(basisOf(RELEASES), drawnOf(RELEASES, { numbers: [], view: 'releases' }))).toEqual([])
    // No number on the chart (X as Concurrency): the caption keeps the figure.
    expect(basisDiffers(basisOf(PAIR), drawnOf(PAIR, { numbers: [] }))).toEqual([])
    // A link to Run details (the default runHref) names its run by `id`.
    expect(basisDiffers(basisOf(PAIR), drawnOf(PAIR, { href: (id) => `#run?id=${encodeURIComponent(id)}&scen=1024%2F1024` }))).toEqual([])
  })
  it('the caption with the figure the chart shows, or without the one it does not show; line 3 shortened; line 1 changed', () => {
    const d = drawnOf(PAIR)
    expect(basisDiffers(basisOf(PAIR), { ...d, figures: ['2.0×'] })).toEqual(['caption figures: drawn ["2.0×"], want [] (the chart shows ["2.0×"])'])
    const conc = drawnOf(PAIR, { numbers: [] })
    expect(basisDiffers(basisOf(PAIR), { ...conc, figures: [] })[0]).toMatch(/^caption figures: drawn \[\], want \["2\.0×"\]/)
    expect(basisDiffers(basisOf(PAIR), { ...conc, lines: [conc.lines[0], d.lines[1], conc.lines[2]] })[0]).toMatch(/^caption line 1: /)
    expect(basisDiffers(basisOf(PAIR), { ...d, lines: [d.lines[0], d.lines[1], 'Measured 24 Nov 2026'] })[0]).toMatch(/^caption line 2 \(line 3\): /)
    expect(basisDiffers(basisOf(PAIR), { ...d, lines: ['other', d.lines[1], d.lines[2]] })[0]).toMatch(/^line 1 under the title: /)
  })
  // B2 task 9 (Codex code review #4): words present but not seen (display none, visibility hidden, no size) are a fault.
  it('a part of the head or the caption that is there but not seen', () => {
    const d = drawnOf(PAIR)
    expect(basisDiffers(basisOf(PAIR), { ...d, hidden: ['caption line 2 (line 3)'] })).toEqual(['not seen on the page: caption line 2 (line 3)'])
    expect(basisDiffers(basisOf(PAIR), { ...d, hidden: ['caption figure 1', 'caption run link 2'] })).toEqual(['not seen on the page: caption figure 1, caption run link 2'])
  })
  it('"The multiple on the chart compares" where the chart shows no number', () => {
    const many = blob([T('m, Text, 1024/1024')], [R('a', 'A'), T(', '), R('b', 'B'), T(', '), R('c', 'C'), T('. A against C → '), M('1.7×', 1.7), T(' the tokens per second per kW at 20 tok/s per user.')], [T('d')])
    const d = drawnOf(many, { numbers: [], view: 'runs' })
    expect(basisDiffers(basisOf(many), d).filter((x) => !x.startsWith('line 1, as'))).toEqual([])
    const wrong = { ...d, lines: [d.lines[0], 'A, B, C. The multiple on the chart compares A with C.', d.lines[2]], figures: [] }
    expect(basisDiffers(basisOf(many), wrong).some((x) => x.startsWith('caption line 1: '))).toBe(true)
  })
  it('a run name dropped from the caption, or linked to another run', () => {
    const d = drawnOf(PAIR)
    expect(basisDiffers(basisOf(PAIR), { ...d, runs: d.runs.slice(0, 1) })[0]).toMatch(/^caption run links: /)
    const swapped = [d.runs[0], { text: d.runs[1]?.text ?? '', href: '#explorer?drawer=RNGD_4' }]
    expect(basisDiffers(basisOf(PAIR), { ...d, runs: swapped })[0]).toMatch(/^caption run links: /)
  })
  it('the head: anything but the title and line 1, a link, a figure; a title that is not the chart’s Y axis', () => {
    const d = drawnOf(PAIR)
    expect(basisDiffers(basisOf(PAIR), { ...d, headText: `${d.headText}RNGD ×4 vs RTX PRO 6000 ×2` })[0]).toMatch(/^the head holds more than the title, line 1 and the method note: /)
    expect(basisDiffers(basisOf(PAIR), { ...d, headLinks: 1 })).toEqual(['the head has 1 links and 0 figures'])
    expect(basisDiffers(basisOf(PAIR), { ...d, title: 'gemma, Text, 1024/1024', headText: `gemma, Text, 1024/1024${d.lines[0]}` })[0]).toMatch(/^title: /)
    expect(basisDiffers(basisOf(PAIR), { ...d, yLog: true })[0]).toMatch(/^title: /)
    expect(basisDiffers(basisOf(PAIR), { ...d, yLog: true, yAxisTitle: 'TOKENS PER SECOND (TPS) PER kW, LOG SCALE' })).toEqual([])
    // Per 8-card server: the title must say so, and only then.
    expect(basisDiffers(basisOf(PAIR), { ...d, resolved: { ...d.resolved, scale: '8card' } })[0]).toMatch(/^title: .*per 8-card server/)
    const power = { ...d, title: 'Power per 8-card server (W)', yAxisTitle: 'POWER PER 8-CARD SERVER (W)', headText: `Power per 8-card server (W)${d.lines[0]}` }
    expect(basisDiffers(basisOf(PAIR), { ...power, resolved: { ...d.resolved, scale: '8card' } })).toEqual([])
    expect(basisDiffers(basisOf(PAIR), power)[0]).toMatch(/^title: .*no per 8-card server/)
  })
  it('line 1 as worked out from the address: a head that shows the previous scenario goes red', () => {
    const d = drawnOf(PAIR)
    expect(basisDiffers(basisOf(PAIR), { ...d, resolved: { ...d.resolved, shape: '2048/128' } })).toEqual([
      'line 1, as worked out from the address: "gemma, Text, 2048/128", the blob\'s "gemma, Text, 1024/1024"',
    ])
  })
  // B2 task 6: the page joins each number and its unit with U+202F; the blob (what every export repeats) keeps a plain
  // space. The words are the same; that the space is narrow is unitGaps' to check.
  it('a narrow no-break space drawn where the blob has a plain one is the same words; any other change is not', () => {
    const d = drawnOf(PAIR)
    const joined = d.lines.map((l) => l.replace(/(\d) (kW|tok\/s)/g, '$1\u202F$2'))
    expect(joined[2]).toContain('6.5\u202FkW')
    expect(basisDiffers(basisOf(PAIR), { ...d, lines: joined })).toEqual([])
    expect(basisDiffers(basisOf(PAIR), { ...d, lines: [d.lines[0], d.lines[1], joined[2]?.replace('6.5', '6') ?? ''] })[0]).toMatch(/^caption line 2 /)
  })
  it('a page with no blob', () => {
    expect(basisDiffers(null, drawnOf(PAIR))).toEqual(['no basis blob on the chart'])
  })
})

// Classic scroll bars made the same on every machine (B2 task 3). macOS draws overlay scroll bars in every Chrome it
// starts while "Show scroll bars" is Automatic and no mouse is attached; a per-process default, passed on Chrome's
// command line by a wrapper, sets "Always" for that Chrome only.
describe('classicChromeWrapper: the launcher that asks macOS for classic scroll bars', () => {
  it('runs the given Chrome with every argument it was given, then the per-process default', () => {
    expect(classicChromeWrapper('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')).toBe(
      "#!/bin/sh\nexec '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \"$@\" -AppleShowScrollBars Always\n",
    )
  })
  it('quotes a path holding a single quote', () => {
    expect(classicChromeWrapper("/x/it's/Chrome")).toContain(`exec '/x/it'\\''s/Chrome' "$@"`)
  })
})

// Overlay scroll bars made the same on every machine (feedback round 1, overlay and 720 report). Every saved record and
// baseline was made under overlay scroll bars; with a mouse attached macOS's Automatic gives classic ones, and the kit's
// `scrollbar-gutter: stable` then takes 11 px even under `--hide-scrollbars`. `launch` pins overlay the same way as
// classic: a per-process default, "WhenScrolling", for that Chrome only.
describe('overlayChromeWrapper: the launcher that asks macOS for overlay scroll bars', () => {
  it('runs the given Chrome with every argument it was given, then the per-process default', () => {
    expect(overlayChromeWrapper('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')).toBe(
      "#!/bin/sh\nexec '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \"$@\" -AppleShowScrollBars WhenScrolling\n",
    )
  })
  it('quotes a path holding a single quote', () => {
    expect(overlayChromeWrapper("/x/it's/Chrome")).toContain(`exec '/x/it'\\''s/Chrome' "$@"`)
  })
})

// A SKIP is never a pass (B2 task 3): a check that could not run says so, and `npm run checks` lists every one.
describe('tallyLines: a check script’s PASS, FAIL and SKIP lines', () => {
  it('counts each kind and keeps the SKIP lines whole', () => {
    const t = tallyLines(['PASS  a: x', 'FAIL  b: y', 'SKIP  c: no classic scroll bars', 'noise', 'PASS  d: z'])
    expect(t).toEqual({ pass: 2, fail: 1, skip: 1, skipped: ['SKIP  c: no classic scroll bars'] })
  })
  it('a line that only mentions SKIP is not one', () => {
    expect(tallyLines(['  SKIP  c', 'PASSED', 'note: SKIP']).skip).toBe(0)
    expect(tallyLines(['  SKIP  c', 'PASSED', 'note: SKIP']).pass).toBe(0)
  })
})

describe('checksSummary: the last lines of `npm run checks`', () => {
  it('ALL PASS only with nothing failed and nothing skipped', () => {
    expect(checksSummary(0, [])).toBe('ALL PASS')
  })
  it('with a skip, never the words ALL PASS, and every skipped check listed with the script it came from', () => {
    const s = checksSummary(0, [{ script: 'explorer-layout', line: 'SKIP  classic at 900: gutter 0' }, { script: 'explorer-layout', line: 'SKIP  classic at 2000: gutter 0' }])
    expect(s).not.toMatch(/ALL PASS/)
    expect(s).toBe('NO FAILURES, BUT 2 SKIPPED (not checked, not passed):\n  explorer-layout: SKIP  classic at 900: gutter 0\n  explorer-layout: SKIP  classic at 2000: gutter 0')
  })
  it('failures first, then the skips', () => {
    expect(checksSummary(3, [{ script: 'x', line: 'SKIP  y: z' }])).toBe('3 FAILED\n1 SKIPPED (not checked, not passed):\n  x: SKIP  y: z')
    expect(checksSummary(1, [])).toBe('1 FAILED')
  })
})

// B2 task 6: on the screen a number and its unit are joined by a narrow no-break space (the kit's guide), so a figure
// never breaks across two lines. The check's own reading, written apart from the app's joinUnits.
describe('unitGaps: a number and its unit not joined by U+202F, and a U+202F anywhere else', () => {
  const N = '\u202F'
  it('a plain or wide no-break space before kW, W, s, ms, tok/s or TPS is a gap, with the words around it', () => {
    expect(unitGaps('H100 10.2 kW, rack 15\u00A0kW')).toEqual([
      { what: 'plain space', seen: '10.2 kW' },
      { what: 'wide no-break space', seen: '15\u00A0kW' },
    ])
    expect(unitGaps('at 20 tok/s, 3 ms, 2 s, 700 W, 20 TPS per user, 1.6 TPS/kW').map((g) => g.seen)).toEqual(['20 tok/s', '3 ms', '2 s', '700 W', '20 TPS', '1.6 TPS/kW'])
  })
  it('a line break is no gap: in rendered text (innerText) it ends a block, it is never a wrapped line', () => {
    expect(unitGaps('b128\nTPS / kW')).toEqual([])
  })
  it('joined, or written straight after the number, is no gap', () => {
    expect(unitGaps(`RNGD 3${N}kW, rack 15${N}kW, 20${N}tok/s per user, _15kW`)).toEqual([])
  })
  it('words that only look like a unit are no gap', () => {
    expect(unitGaps('8 servers, 4 Workers, RNGD ×4 s3-picks, 3 kWh, Rack power')).toEqual([])
  })
  it('a narrow no-break space that joins no number to a unit is reported', () => {
    expect(unitGaps(`RNGD${N}×4, 3${N}kW`)).toEqual([{ what: 'narrow no-break space not before a unit', seen: `RNGD${N}×4,` }])
  })
})

// Slice 7 task 1 (the slice 7 plan's Codex review, #1, #2, #19): every file a step saves, caught by a ledger set up
// before the step, each read in full; a step that saves no file, two files, or a file the browser did not finish fails.
describe('downloads and download: the files a step saves', () => {
  /** @type {string} */
  let dir
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'harness-dl-'))
  })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  /** A stand-in for a Playwright page: `save(name, text)` fires a download as the browser would. */
  const fakePage = (/** @type {{ download: string }[] | null} */ anchors = []) => {
    /** @type {((d: any) => void)[]} */
    let handlers = []
    let n = 0
    const fakeWindow = { __saves: anchors }
    return {
      on: (/** @type {string} */ ev, /** @type {(d: any) => void} */ f) => ev === 'download' && handlers.push(f),
      off: (/** @type {string} */ ev, /** @type {(d: any) => void} */ f) => (handlers = handlers.filter((h) => h !== f)),
      waitForTimeout: (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms)),
      evaluate: async (/** @type {(a: any) => any} */ fn, /** @type {any} */ arg) => {
        const was = Reflect.get(globalThis, 'window')
        Reflect.set(globalThis, 'window', anchors === null ? {} : fakeWindow)
        try {
          return fn(arg)
        } finally {
          Reflect.set(globalThis, 'window', was)
        }
      },
      /** @param {string} name @param {string} text @param {{ failure?: string, anchor?: string | null }} [o] */
      save(name, text, o = {}) {
        const path = join(dir, `f${n++}`)
        writeFileSync(path, text)
        if (anchors && o.anchor !== null) anchors.push({ download: o.anchor ?? name })
        const d = { suggestedFilename: () => name, path: async () => path, failure: async () => o.failure ?? null }
        for (const h of handlers) h(d)
      },
      listeners: () => handlers.length,
    }
  }

  it('one file: its name, its bytes in full, and the name its anchor asked for', async () => {
    const page = fakePage()
    const f = await download(/** @type {any} */ (page), async () => page.save('a.csv', 'x,y\n1,2\n'), { settle: 20 })
    expect(f).toEqual({ name: 'a.csv', bytes: Buffer.from('x,y\n1,2\n'), anchor: 'a.csv' })
    expect(page.listeners()).toBe(0)
  })
  it('the anchor’s own name is kept apart from the name the browser gives the file (Codex #1)', async () => {
    const page = fakePage()
    const f = await download(/** @type {any} */ (page), async () => page.save('RNGD_vllm.csv', '', { anchor: 'RNGD|vllm.csv' }), { settle: 20 })
    expect([f.name, f.anchor]).toEqual(['RNGD_vllm.csv', 'RNGD|vllm.csv'])
  })
  it('a page with no recorder gives a null anchor', async () => {
    const page = fakePage(null)
    expect((await download(/** @type {any} */ (page), async () => page.save('a.csv', ''), { settle: 20 })).anchor).toBeNull()
  })
  it('a second file saved by the same step fails it, though the first is right (Codex #2)', async () => {
    const page = fakePage()
    const act = async () => {
      page.save('a.csv', 'one')
      setTimeout(() => page.save('a.csv', 'one'), 5)
    }
    await expect(download(/** @type {any} */ (page), act, { settle: 50 })).rejects.toThrow(/2 files saved, want 1: a\.csv, a\.csv/)
    expect(page.listeners()).toBe(0)
  })
  it('a step that saves nothing fails once the wait is over', async () => {
    const page = fakePage()
    await expect(download(/** @type {any} */ (page), async () => {}, { timeout: 60, settle: 10 })).rejects.toThrow(/0 files saved, want 1/)
  })
  it('a download the browser did not finish fails, with its reason', async () => {
    const page = fakePage()
    await expect(download(/** @type {any} */ (page), async () => page.save('a.csv', '', { failure: 'canceled' }), { settle: 20 })).rejects.toThrow(/a\.csv: canceled/)
  })
  it('two anchors clicked for one file fail it', async () => {
    const anchors = /** @type {{ download: string }[]} */ ([])
    const page = fakePage(anchors)
    const act = async () => {
      anchors.push({ download: 'a.csv' })
      page.save('a.csv', '')
    }
    await expect(download(/** @type {any} */ (page), act, { settle: 20 })).rejects.toThrow(/2 anchors/)
  })
  it('anchors clicked before the step are not the step’s', async () => {
    const page = fakePage([{ download: 'old.csv' }])
    expect((await download(/** @type {any} */ (page), async () => page.save('a.csv', ''), { settle: 20 })).anchor).toBe('a.csv')
  })
  it('downloads: a step that saves several, each in the order saved, the count exact', async () => {
    const page = fakePage()
    const act = async () => {
      page.save('a.csv', '1')
      page.save('b.csv', '2')
    }
    const r = await downloads(/** @type {any} */ (page), act, { count: 2, settle: 20 })
    expect(r.files.map((f) => [f.name, f.bytes.toString()])).toEqual([['a.csv', '1'], ['b.csv', '2']])
    expect(r.anchors).toEqual(['a.csv', 'b.csv'])
    await expect(downloads(/** @type {any} */ (page), act, { count: 3, timeout: 40, settle: 10 })).rejects.toThrow(/2 files saved, want 3/)
  })
  it('a step that throws leaves no listener behind', async () => {
    const page = fakePage()
    await expect(download(/** @type {any} */ (page), async () => { throw new Error('boom') }, { settle: 10 })).rejects.toThrow('boom')
    expect(page.listeners()).toBe(0)
  })
})

// Feedback round 1 task 1 (F25): pictures and measures use a tall window. With the app layout a full-page picture is
// one window, so the window is made as tall as the longer region plus the bar; with no regions (the page scrolls, as
// before the round and below 60rem), as tall as the document.
describe('tallHeight', () => {
  it('with regions: the bar plus the longer region, rounded up', () => {
    expect(tallHeight({ bar: 56, regions: [965.2, 1421], document: 1000 })).toBe(1477)
    expect(tallHeight({ bar: 56, regions: [1200.4], document: 900 })).toBe(1257)
  })
  // F30 A: the title's strip lies between the bar and the regions, so the regions start lower than the bar's bottom.
  it('with regions under a title strip: where the regions start plus the longer region, rounded up', () => {
    expect(tallHeight({ bar: 56, top: 121.6, regions: [965.2, 1421], document: 1000 })).toBe(1543)
    expect(tallHeight({ bar: 56, top: 56, regions: [1200.4], document: 900 })).toBe(1257)
  })
  it('with no regions: the document, rounded up', () => {
    expect(tallHeight({ bar: 56, regions: [], document: 1476.6 })).toBe(1477)
  })
  it('never more than the cap a picture can take', () => {
    expect(tallHeight({ bar: 56, regions: [], document: 40000 })).toBe(16000)
    expect(tallHeight({ bar: 56, regions: [], document: 40000 }, 9000)).toBe(9000)
  })
})
