// The parity record's name map (Explorer layout B2 plan, section 3; its Codex review, #1 and #15). A fact whose name
// states a place on the screen that is no longer true is renamed in the task that moves it. The proof: the saved
// record with the map applied equals the new record byte for byte (`cmp`); only then is the new record saved with
// PARITY_RECORD_SAVE=1. The map renames the fact column (the second) and nothing else: a comparison's own name, an
// outcome or a digest that changed still makes `cmp` fail.
//
// Where a task changes on purpose what a fact's old value is (B2 task 4: the closed Power and cost line, whose words
// are the decision), `--mask-old <fact>` blanks that fact's old-value digest, in both files the same way: everything
// else must still be byte-equal, and that column's change is proved on the layout before the change (the task's report).
//
//   node scripts/record-rename.mjs --map <map.json> <record> [--out <file>]     map: [["old name", "new name"], …]
//   node scripts/record-rename.mjs --mask-old <fact> [--mask-old <fact>…] <record> [--out <file>]
// A name may hold `{n}`, which stands for a number and is kept ("run {n} link (header)"). An entry that renames no
// line, or a new name already in the record, is an error.
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const escape = (/** @type {string} */ s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** @param {string} name */
const pattern = (name) => new RegExp(`^${name.split('{n}').map(escape).join('(\\d+)')}$`)

/**
 * The record with each fact renamed by the map, and how many lines each entry renamed.
 * @param {string} text
 * @param {readonly (readonly [string, string])[]} map
 * @returns {{ text: string, counts: number[] }}
 */
export function renameRecord(text, map) {
  const lines = text.split('\n')
  const facts = new Set(lines.map((l) => l.split('\t')[1]).filter((f) => f !== undefined && !f.startsWith('# ')))
  const counts = map.map(() => 0)
  const out = lines.map((line) => {
    const cols = line.split('\t')
    if (cols.length < 5) return line
    for (const [i, [from, to]] of map.entries()) {
      const m = pattern(from).exec(cols[1] ?? '')
      if (!m) continue
      let k = 1
      const name = to.replace(/\{n\}/g, () => m[k++] ?? '')
      if (facts.has(name)) throw new Error(`the map's new name is already a fact in the record: ${name}`)
      counts[i] = (counts[i] ?? 0) + 1
      return [cols[0], name, ...cols.slice(2)].join('\t')
    }
    return line
  })
  for (const [i, [from]] of map.entries()) if (!counts[i]) throw new Error(`the map renamed no line: ${from}`)
  return { text: out.join('\n'), counts }
}

/**
 * The record with the old-value digest of each fact named blanked to "*".
 * @param {string} text
 * @param {readonly string[]} names
 */
export function maskOld(text, names) {
  const want = new Set(names)
  return text
    .split('\n')
    .map((line) => {
      const cols = line.split('\t')
      return cols.length >= 5 && want.has(cols[1] ?? '') ? [cols[0], cols[1], cols[2], '*', ...cols.slice(4)].join('\t') : line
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
  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if (a === '--map') mapFile = args[++i]
    else if (a === '--out') outFile = args[++i]
    else if (a === '--mask-old') masks.push(args[++i] ?? '')
    else if (a !== undefined) files.push(a)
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
