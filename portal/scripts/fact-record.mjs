// A suite's fact record (slice 7 task 1; the slice 7 plan's Codex review, #7, as portal-orch called it): every fact a
// full run compared, one line each, in the order compared, with its outcome and a short digest of the old and the new
// value; and the digest of every value a comparison was given. A count of facts can stay the same while a value or the
// coverage changes; a record diffed line for line cannot. Explorer keeps its own record (explorer-parity.mjs, slice 5
// task 1); RNGD vs GPU's is written with this module, and so is any later suite's.
//
// The latest record is written on every full run. PARITY_RECORD_SAVE=1 makes it the saved one; once a saved record
// exists, every full run diffs the two and fails on any difference.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

/**
 * A short hash of a value's JSON text. Each masked text is read as its name first (a site's build stamp, which changes
 * with every rebuild of the reference site and is no fact of the page).
 * @param {unknown} v
 * @param {readonly (readonly [string, string])[]} [masks]
 */
export function digest(v, masks = []) {
  let text = JSON.stringify(v) ?? 'undefined'
  for (const [from, to] of masks) if (from) text = text.split(from).join(to)
  return createHash('sha1').update(text).digest('hex').slice(0, 12)
}

const oneLine = (/** @type {unknown} */ s) => String(s).replace(/[\t\n\r]+/g, ' ')

/**
 * The lines that differ, saved against latest, each with its number and both texts.
 * @param {string} saved @param {string} latest
 */
export function diffLines(saved, latest) {
  const a = saved.split('\n')
  const b = latest.split('\n')
  /** @type {string[]} */
  const out = []
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] !== b[i]) out.push(`line ${i + 1}\n     saved:  ${a[i] ?? '(none)'}\n     latest: ${b[i] ?? '(none)'}`)
  }
  return out
}

/**
 * A module whose new…Facts functions also hand their result to `note`: what the new side worked out, which a
 * comparison compares but does not report when it is equal.
 * @template {Record<string, any>} M
 * @param {M} mod @param {(name: string, value: unknown) => void} note
 * @returns {M}
 */
export function recordingModule(mod, note) {
  /** @type {Record<string, any>} */
  const out = { ...mod }
  for (const [name, f] of Object.entries(mod)) {
    if (typeof f !== 'function' || !/^new[A-Z]\w*Facts$/.test(name)) continue
    out[name] = (/** @type {any[]} */ ...args) => {
      const r = f(...args)
      note(name, r)
      return r
    }
  }
  return /** @type {M} */ (out)
}

export class FactRecord {
  /** @param {{ base: string, latest: string, masks?: readonly (readonly [string, string])[] }} paths */
  constructor(paths) {
    this.paths = paths
    /** @type {string[]} */
    this.lines = []
    /** @type {string[]} facts held until their comparison's head line is written */
    this.pending = []
  }
  /** @param {unknown} v */
  digest(v) {
    return digest(v, this.paths.masks)
  }
  /** One fact compared, held until its comparison's head. @param {string} link @param {string} where @param {string} fact @param {string} outcome @param {unknown} old @param {unknown} now */
  fact(link, where, fact, outcome, old, now) {
    this.pending.push([link, where, fact, outcome, this.digest(old), this.digest(now)].map(oneLine).join('\t'))
  }
  /** A comparison's count line, then the facts held for it. @param {string} link @param {string} where @param {string} text */
  head(link, where, text) {
    this.lines.push([link, where, text].map(oneLine).join('\t'), ...this.pending)
    this.pending = []
  }
  /**
   * Every fact of a comparison's tally (feedback round 1 task 1), each with its outcome: "same", or what `outcomeOf`
   * says of the difference found ("accepted:<id>" or "DIFFERENT…"); a fact found but not counted (a difference noted
   * beside the counted ones) ends " (not counted)". Then the head: the count, and the accepted and different found.
   * @param {string} link @param {string} where
   * @param {{ counted: number, facts: TallyFact[] }} t
   * @param {(f: Found) => string} outcomeOf
   */
  facts(link, where, t, outcomeOf) {
    let accepted = 0
    let different = 0
    for (const f of t.facts) {
      const outcome = f.found ? outcomeOf(f.found) : 'same'
      if (outcome.startsWith('accepted')) accepted++
      else if (outcome !== 'same') different++
      this.fact(link, where, f.fact, f.counted ? outcome : `${outcome} (not counted)`, f.old, f.new)
    }
    this.head(link, where, `# ${t.counted} facts, ${accepted} accepted, ${different} different`)
  }
  /** A value a comparison was given (a page's facts, a domain module's result). @param {string} link @param {string} what @param {unknown} v */
  value(link, what, v) {
    this.lines.push([link, what, this.digest(v)].map(oneLine).join('\t'))
  }
  /**
   * Writes the latest record; with `save`, also as the saved one. Otherwise diffs it with the saved one, if any.
   * @param {boolean} save
   * @returns {{ saved: boolean, base: boolean, lines: number, diff: string[] }}
   */
  write(save) {
    if (this.pending.length) this.head('(facts with no head)', '', `# ${this.pending.length} facts`)
    const text = this.lines.join('\n') + '\n'
    mkdirSync(dirname(this.paths.latest), { recursive: true })
    writeFileSync(this.paths.latest, text)
    if (save) {
      writeFileSync(this.paths.base, text)
      return { saved: true, base: true, lines: this.lines.length, diff: [] }
    }
    if (!existsSync(this.paths.base)) return { saved: false, base: false, lines: this.lines.length, diff: [] }
    return { saved: false, base: true, lines: this.lines.length, diff: diffLines(readFileSync(this.paths.base, 'utf8'), text) }
  }
}

/** @typedef {{ fact: string, old: unknown, new: unknown, accepted?: string }} Found */
/** @typedef {{ fact: string, old: unknown, new: unknown, found?: Found, counted: boolean }} TallyFact */

/**
 * A comparison's tally (feedback round 1 task 1; the round plan's Codex review, #3): every fact it compares, by name,
 * with the two values it held together and the difference it found, if any, for the suite's record; and the count and
 * the differences found, as the comparison returned them before.
 */
export function tally() {
  /** @type {Found[]} */
  const found = []
  /** @type {TallyFact[]} */
  const facts = []
  let counted = 0
  return {
    /** One fact compared: its name, the two sides compared, and the difference it found (none when equal). @param {string} fact @param {unknown} o @param {unknown} n @param {Found} [f] */
    count(fact, o, n, f) {
      counted++
      facts.push(f ? { fact, old: o, new: n, found: f, counted: true } : { fact, old: o, new: n, counted: true })
      if (f) found.push(f)
    },
    /** A difference noted beside the counted facts, not counted itself. @param {string} fact @param {unknown} o @param {unknown} n @param {Found} f */
    extra(fact, o, n, f) {
      facts.push({ fact, old: o, new: n, found: f, counted: false })
      found.push(f)
    },
    /** A fact that must be equal on both sides; a difference is accepted under `id` when one is given. @param {string} fact @param {unknown} o @param {unknown} n @param {string} [id] */
    same(fact, o, n, id) {
      const differs = JSON.stringify(o) !== JSON.stringify(n)
      this.count(fact, o, n, differs ? (id ? { fact, old: o, new: n, accepted: id } : { fact, old: o, new: n }) : undefined)
    },
    done: () => ({ counted, found, facts }),
  }
}

/**
 * Whether a run is asked to save its record as the saved one: PARITY_RECORD_SAVE=1 exactly. "0", "false" or an empty
 * value compare as usual (slice 7 task 9, Codex code review #10: any value used to save).
 * @param {Record<string, string | undefined>} env
 */
export const saveAsked = (env) => env['PARITY_RECORD_SAVE'] === '1'

/**
 * A chart's labels with each x position replaced by the number of its band, in order: what a comparison reads from the
 * positions (which labels share a band), without the positions themselves. The new RNGD vs GPU page's per-batch chart
 * can be read before it reaches its final width (seen in slice 7 task 1: the same address read twice gave x 147.7 and
 * 165 for one label), which no comparison depends on, so the record keeps the bands.
 * @param {readonly { x: string, text: string }[]} labels
 * @returns {{ band: number, text: string }[]}
 */
export function withBands(labels) {
  let band = -1
  /** @type {string | undefined} */
  let at
  return labels.map((l, i) => {
    if (i === 0 || l.x !== at) band++
    at = l.x
    return { band, text: l.text }
  })
}
