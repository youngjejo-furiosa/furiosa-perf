// The parity record's name map (Explorer layout B2 plan, section 3; its Codex review, #1 and #15). A fact whose name
// states a place on the screen that is no longer true is renamed in the task that moves it. The proof: the saved
// record with the map applied equals the new record byte for byte (`cmp`); only then is the new record saved with
// PARITY_RECORD_SAVE=1. The map renames the fact's name and nothing else: a comparison's own name, an outcome or a
// digest that changed still makes `cmp` fail.
//
// Two layouts (feedback round 1 task 1; the round's plan, Codex review #1), told apart by `layoutOf`:
//   explorer  explorer-parity.mjs's own: a head line per link (link, "# N facts, A accepted, D different"), then
//             every fact compared (link, fact, outcome, old, new). The fact is the second column.
//   record    fact-record.mjs's (RNGD vs GPU, Data, Releases, Run details): value lines (link, what, digest), a head
//             line per comparison (link, comparison, "# N facts, …"), then its facts (link, comparison, fact,
//             outcome, old, new). The fact is the third column; a value line's name is its second. RNGD vs GPU's
//             record lists only the facts that differ (its head counts the rest); Data's, Releases' and Run details'
//             list every fact.
//
// Facts that go and facts that come (round 1 task 1): `proveMap` takes the saved record and the new one with a map
// { rename, drop, new, replace, maskOld }. In the saved record each dropped fact's lines are taken out and its
// comparison's head count lowered by one per line (and its accepted or different count, by the line's outcome); then the
// renames apply. In the new record each listed new fact's lines are taken out the same way. The two must then be equal
// line for line. A drop, a new fact or a rename that matches no line is an error. A fact the record does not print
// (RNGD vs GPU's "same" facts) cannot be listed, so its going changes a count and fails: such a suite's reader must
// record the fact first.
//
// Where a task changes on purpose what a fact's old value is (B2 task 4: the closed Power and cost line, whose words
// are the decision), `--mask-old <fact>` blanks that fact's old-value digest, in both files the same way: everything
// else must still be byte-equal, and that column's change is proved on the layout before the change (the task's report).
//
//   node scripts/record-rename.mjs --map <map.json> <record> [--out <file>]     map: [["old name", "new name"], …]
//   node scripts/record-rename.mjs --mask-old <fact> [--mask-old <fact>…] <record> [--out <file>]
//   node scripts/record-rename.mjs --prove <map.json> <saved> <latest>         exit 1 and the lines that differ, or 0;
//       either way one named verdict, "PASS  the saved record through the map equals the new record less its new
//       facts, line for line (<saved file>)" or its FAIL, with its identity under CHECKS_VERDICT_IDS=1 (tooling 2b);
//       an unreadable file or a bad call is a diagnostic (exit 2)
//       map: { "rename": [[old, new], …], "drop": [fact, …], "new": [fact, …], "replace": [[old, new], …],
//              "maskOld": [fact, …] }, or a bare list of renames
// A name may hold `{n}`, which stands for a number and is kept ("run {n} link (header)"). An entry that renames no
// line, or a new name already in the record, is an error.
import { readFileSync, writeFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { diffLines } from './fact-record.mjs'
import { diagnosticLine, exitWhenFlushed, verdictIdLine } from './gate-lib.mjs'

const escape = (/** @type {string} */ s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** @param {string} name */
const pattern = (name) => new RegExp(`^${name.split('{n}').map(escape).join('(\\d+)')}$`)

/**
 * Which layout a record is in: six columns somewhere is fact-record.mjs's, otherwise Explorer's.
 * @param {string} text
 * @returns {'explorer' | 'record'}
 */
export function layoutOf(text) {
  return text.split('\n').some((l) => l.split('\t').length >= 6) ? 'record' : 'explorer'
}

const HEAD = /^# (\d+) facts, (\d+) accepted, (\d+) different$/

/**
 * One line read: a head (with the group its facts belong to), a fact or a value (with its name and the column it is
 * in), or other text.
 * @param {string} line @param {'explorer' | 'record'} layout
 * @returns {{ kind: 'head' | 'fact' | 'value' | 'other', group?: string, at?: number, name?: string, cols: string[] }}
 */
function readLine(line, layout) {
  const cols = line.split('\t')
  if (layout === 'explorer') {
    if (cols.length >= 5) return { kind: 'fact', group: cols[0], at: 1, name: cols[1], cols }
    if (cols.length === 2 && HEAD.test(cols[1] ?? '')) return { kind: 'head', group: cols[0], cols }
    return { kind: 'other', cols }
  }
  if (cols.length >= 6) return { kind: 'fact', group: `${cols[0]}\t${cols[1]}`, at: 2, name: cols[2], cols }
  if (cols.length === 3 && HEAD.test(cols[2] ?? '')) return { kind: 'head', group: `${cols[0]}\t${cols[1]}`, cols }
  if (cols.length === 3) return { kind: 'value', at: 1, name: cols[1], cols }
  return { kind: 'other', cols }
}

/**
 * The record with each fact renamed by the map, and how many lines each entry renamed.
 * @param {string} text
 * @param {readonly (readonly [string, string])[]} map
 * @returns {{ text: string, counts: number[] }}
 */
export function renameRecord(text, map) {
  const layout = layoutOf(text)
  const lines = text.split('\n')
  const read = lines.map((l) => readLine(l, layout))
  const facts = new Set(read.flatMap((r) => (r.name !== undefined ? [r.name] : [])))
  const counts = map.map(() => 0)
  const out = read.map((r, row) => {
    if (r.name === undefined || r.at === undefined) return lines[row]
    for (const [i, [from, to]] of map.entries()) {
      const m = pattern(from).exec(r.name)
      if (!m) continue
      let k = 1
      const name = to.replace(/\{n\}/g, () => m[k++] ?? '')
      if (facts.has(name)) throw new Error(`the map's new name is already a fact in the record: ${name}`)
      counts[i] = (counts[i] ?? 0) + 1
      const cols = [...r.cols]
      cols[r.at] = name
      return cols.join('\t')
    }
    return lines[row]
  })
  for (const [i, [from]] of map.entries()) if (!counts[i]) throw new Error(`the map renamed no line: ${from}`)
  return { text: out.join('\n'), counts }
}

/**
 * The record with every line of the named facts taken out, and each one's comparison's head count lowered to match.
 * `where` lists, for each name, the comparison (or the link, for a value line) of each line taken out.
 * @param {string} text @param {readonly string[]} names
 * @returns {{ text: string, counts: number[], where: string[][] }}
 */
export function takeOut(text, names) {
  const layout = layoutOf(text)
  const lines = text.split('\n')
  const read = lines.map((l) => readLine(l, layout))
  const counts = names.map(() => 0)
  /** @type {string[][]} */
  const where = names.map(() => [])
  /** @type {Map<string, number>} each group's last head row */
  const heads = new Map()
  /** @type {Set<number>} */
  const gone = new Set()
  for (const [row, r] of read.entries()) {
    if (r.kind === 'head') heads.set(/** @type {string} */ (r.group), row)
    if (r.name === undefined) continue
    const i = names.findIndex((n) => pattern(n).test(/** @type {string} */ (r.name)))
    if (i < 0) continue
    counts[i] = (counts[i] ?? 0) + 1
    where[i]?.push(r.group ?? r.cols[0] ?? '')
    gone.add(row)
    if (r.kind !== 'fact') continue
    const h = heads.get(/** @type {string} */ (r.group))
    if (h === undefined) throw new Error(`no head line before the fact: ${lines[row]}`)
    const hr = /** @type {{ cols: string[] }} */ (read[h])
    const last = hr.cols.length - 1
    const m = /** @type {RegExpExecArray} */ (HEAD.exec(hr.cols[last] ?? ''))
    const outcome = r.cols[r.at === 1 ? 2 : 3] ?? ''
    const n = Number(m[1]) - (outcome.endsWith(' (not counted)') ? 0 : 1)
    const a = Number(m[2]) - (outcome.startsWith('accepted') ? 1 : 0)
    const d = Number(m[3]) - (outcome.startsWith('DIFFERENT') ? 1 : 0)
    hr.cols[last] = `# ${n} facts, ${a} accepted, ${d} different`
    lines[h] = hr.cols.join('\t')
  }
  return { text: lines.filter((_, row) => !gone.has(row)).join('\n'), counts, where }
}

/**
 * @typedef {{ rename?: [string, string][], drop?: string[], new?: string[], replace?: [string, string][], maskOld?: string[] }} RecordMap
 */

/**
 * The proof for a task that renames, drops or adds facts: the saved record with its drops taken out and its renames
 * applied, against the new record with its new facts taken out. `diff` is empty when they are equal line for line.
 * @param {string} saved @param {string} latest @param {RecordMap | [string, string][]} map
 * @returns {{ diff: string[], counts: { rename: number[], drop: number[], new: number[] }, saved: string, latest: string }}
 */
export function proveMap(saved, latest, map) {
  const m = Array.isArray(map) ? { rename: map } : map
  const drops = [...(m.drop ?? []), ...(m.replace ?? []).map(([a]) => a)]
  const news = [...(m.new ?? []), ...(m.replace ?? []).map(([, b]) => b)]
  const a1 = takeOut(saved, drops)
  for (const [i, n] of drops.entries()) if (!a1.counts[i]) throw new Error(`the map dropped no line: ${n}`)
  const a2 = m.rename?.length ? renameRecord(a1.text, m.rename) : { text: a1.text, counts: [] }
  const b1 = takeOut(latest, news)
  for (const [i, n] of news.entries()) if (!b1.counts[i]) throw new Error(`the map's new fact took no line out of the new record: ${n}`)
  const a = m.maskOld?.length ? maskOld(a2.text, m.maskOld) : a2.text
  const b = m.maskOld?.length ? maskOld(b1.text, m.maskOld) : b1.text
  // A replacement stands where the fact it replaces stood: in the same comparisons, as many times in each (feedback
  // round 1 task 13, Codex code review #6). Taking both out lowers both records' counts alike, so without this a new
  // fact missing on one link would pass.
  /** @type {string[]} */
  const coverage = []
  for (const [k, [from, to]] of (m.replace ?? []).entries()) {
    const was = [...(a1.where[(m.drop ?? []).length + k] ?? [])].sort()
    const is = [...(b1.where[(m.new ?? []).length + k] ?? [])].sort()
    if (JSON.stringify(was) !== JSON.stringify(is))
      coverage.push(`replace coverage: "${from}" stood in ${was.length} places, "${to}" stands in ${is.length}; only before: ${JSON.stringify(was.filter((w) => !is.includes(w)).slice(0, 5))}; only after: ${JSON.stringify(is.filter((w) => !was.includes(w)).slice(0, 5))}`)
  }
  return {
    diff: [...coverage, ...(a === b ? [] : diffLines(a, b))],
    counts: { rename: a2.counts, drop: a1.counts.slice(0, (m.drop ?? []).length + (m.replace ?? []).length), new: b1.counts },
    saved: a,
    latest: b,
  }
}

/**
 * The record with the old-value digest of each fact named blanked to "*".
 * @param {string} text
 * @param {readonly string[]} names
 */
export function maskOld(text, names) {
  const layout = layoutOf(text)
  const want = new Set(names)
  return text
    .split('\n')
    .map((line) => {
      const r = readLine(line, layout)
      if (r.kind !== 'fact' || !want.has(r.name ?? '')) return line
      const cols = [...r.cols]
      cols[(r.at ?? 1) + 2] = '*'
      return cols.join('\t')
    })
    .join('\n')
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  /** @type {string | undefined} */
  let mapFile
  /** @type {string | undefined} */
  let outFile
  /** @type {string[]} */
  const masks = []
  /** @type {string[]} */
  const files = []
  /** @type {string | undefined} */
  let proveFile
  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if (a === '--prove') proveFile = args[++i]
    else if (a === '--map') mapFile = args[++i]
    else if (a === '--out') outFile = args[++i]
    else if (a === '--mask-old') masks.push(args[++i] ?? '')
    else if (a !== undefined) files.push(a)
  }
  if (proveFile) {
    // One named verdict, PASS or FAIL, with its identity under CHECKS_VERDICT_IDS=1 (as `npm run plant` runs its
    // check), so a record-map plant is judged on it (tooling task 2b; the Releases 7–11 plan review, #3). A map that
    // does not fit the records (an entry that matches no line, a new name already a fact) fails the proof too; a file
    // that cannot be read, or a bad call, is the runner's failure: a diagnostic.
    const ids = process.env['CHECKS_VERDICT_IDS'] === '1'
    const name = `the saved record through the map equals the new record less its new facts, line for line (${files[0] ? basename(files[0]) : '?'})`
    /** @param {string} why */
    const diagnostic = async (why) => {
      console.log(`FAIL  record map proof: ${why}`)
      if (ids) console.log(diagnosticLine(`record map proof: ${why.slice(0, 120)}`))
      await exitWhenFlushed(2)
    }
    if (files.length !== 2) {
      console.error('usage: record-rename.mjs --prove <map.json> <saved> <latest>')
      await diagnostic('usage: --prove <map.json> <saved> <latest>')
    }
    /** @type {[string, string, any]} */
    let read = ['', '', null]
    try {
      read = [readFileSync(/** @type {string} */ (files[0]), 'utf8'), readFileSync(/** @type {string} */ (files[1]), 'utf8'), JSON.parse(readFileSync(proveFile, 'utf8'))]
    } catch (e) {
      await diagnostic(`could not read the map or a record: ${e instanceof Error ? e.message : e}`)
    }
    /** @type {string[]} */
    let diff = []
    try {
      const r = proveMap(...read)
      console.error(`renamed ${JSON.stringify(r.counts.rename)} lines, dropped ${JSON.stringify(r.counts.drop)}, new ${JSON.stringify(r.counts.new)}`)
      diff = r.diff
    } catch (e) {
      diff = [`the map does not fit the records: ${e instanceof Error ? e.message : e}`]
    }
    if (diff.length) {
      console.log(`DIFFERENT: ${diff.length} lines differ once the map is applied`)
      for (const d of diff.slice(0, 40)) console.log(d)
      console.log(`FAIL  ${name}: ${diff.length} lines differ`)
      if (ids) console.log(verdictIdLine('FAIL', name))
      await exitWhenFlushed(1)
    }
    console.log('EQUAL: the saved record through the map equals the new record less its new facts, line for line')
    console.log(`PASS  ${name}: equal`)
    if (ids) console.log(verdictIdLine('PASS', name))
    await exitWhenFlushed(0)
  }
  if (files.length !== 1 || (!mapFile && !masks.length)) {
    console.error('usage: record-rename.mjs (--map <map.json> | --mask-old <fact>…) <record> [--out <file>]')
    process.exit(2)
  }
  let text = readFileSync(/** @type {string} */ (files[0]), 'utf8')
  if (mapFile) {
    const map = JSON.parse(readFileSync(mapFile, 'utf8'))
    const done = renameRecord(text, map)
    text = done.text
    for (const [i, [from, to]] of map.entries()) console.error(`${done.counts[i]} lines: ${from} → ${to}`)
  }
  if (masks.length) text = maskOld(text, masks)
  if (outFile) writeFileSync(outFile, text)
  else process.stdout.write(text)
}
