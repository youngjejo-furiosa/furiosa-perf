// The pure rules of the export baseline (scripts/export-baseline.mjs; Explorer layout B2, task 1). Nothing here opens a
// browser or a file.
//
// - SVG (the plan's Codex review, #11): the kit names its gradients with React's useId, and a file keeps those names, so
//   a change elsewhere in the component tree can rename an id in an unchanged picture. Ids are normalised only where a
//   definition and its references pair up in the same file; a reference with no definition, or an id defined twice,
//   fails. Every other byte must match.
// - PNG (#12): decoded here (8-bit RGB or RGBA, not interlaced: what a canvas writes) and compared pixel by pixel under
//   PNG_TOLERANCE, not by its size or its colour count.
// - CSV (#13): byte for byte, nothing normalised; its own baseline, apart from the picture's.
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inflateSync } from 'node:zlib'

// The baseline the round's gate compares with (--raw), for export-baseline.mjs and `npm run gates` alike: re-saved at
// feedback round 1 task 4, on the tree after task 3, whose only change to the files was one generated SVG id per drawing
// (the fold's two useId calls gone); and again at task 6 (explorer-exports-fr1t6), whose only change was the arrow
// gradient's generated id one place on in the 10 drawings with an arrow (the method note's Popover in the chart's head
// mounts before the chart); and again at task 7 (explorer-exports-fr1t7), whose only change was that id two places on in
// the 2 drawings on Output TPS (the Batches bar's "Copy all metrics" now mounts with the card, before the chart's arrow;
// "More" no longer mounts on the others); and again at slice 8 task 6 (explorer-exports-s8t6), which adds the 13 files of
// Embedding and Rerank (19-22) and changes none of the 59 before them; and again at the Embedding sample's correction
// (explorer-exports-emb1), which adds the 3 files of Embedding's Total TPS (23) and changes the 7 files of cases 19 and
// 22, whose Total TPS the sample had wrong; and again when Embedding opened on E2EL p50 at one text a request
// (explorer-exports-emb2), whose only change is those same 7 files, now of that metric and named by it; and again when
// the "·" between facts went (layout plan task 2; explorer-exports-layout2), which changes words alone in the 59 files
// of Text and Image + text (the text lines, the CSV heads, the names) and none of Embedding's and Rerank's 16. In cases 06
// and 15 the shorter names now fit beside their lines, so the kit writes them there and draws no legend.
// And again when a value after a name got a mark between them (explorer-exports-layout2b): "RNGD ×4 = 2", "RNGD ×4: 280;".
// Only a custom formula's parameters and the image tokens per request change, in the 13 files of cases 06, 07, 10 and 11.
export const EXPORTS_BASELINE = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), '.local', 'parity', 'explorer-exports-layout2b')

// ---- the plan (tooling task 2; the Codex review of tooling task 1b, #12) -------------------------------------------
// The count of files a full comparison reaches, and their names, written by hand in tests/exports-plan.txt, apart from
// the baseline's manifest and from CASES: a case dropped from both, the baseline saved again without it, must fail.

/** The plan's file. */
export const EXPORTS_PLAN = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'tests', 'exports-plan.txt')

/**
 * The plan read: its `count <n>` line and its file names in order ("//" lines are comments). Throws on a plan with no
 * count, a count that is not its list's length, or a name twice.
 * @param {string} text
 * @returns {{ count: number, files: string[] }}
 */
export function readExportPlan(text) {
  const lines = text.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('//'))
  const counts = lines.filter((l) => /^count\s/.test(l))
  if (counts.length !== 1 || !/^count \d+$/.test(counts[0] ?? '')) throw new Error('the exports plan needs one line "count <n>"')
  const count = Number((counts[0] ?? '').slice(6))
  const files = lines.filter((l) => !/^count\s/.test(l))
  if (files.length !== count) throw new Error(`the exports plan counts ${count} files but lists ${files.length}`)
  const twice = files.filter((f, i) => files.indexOf(f) !== i)
  if (twice.length) throw new Error(`the exports plan lists ${twice.join(', ')} twice`)
  return { count, files }
}

/**
 * How a list of files (a baseline's manifest, or what a comparison reached) differs from the plan: each planned file
 * missing, each unplanned file, and the count.
 * @param {{ count: number, files: readonly string[] }} plan @param {readonly string[]} files
 * @returns {string[]}
 */
export function planProblems(plan, files) {
  const have = new Set(files)
  const want = new Set(plan.files)
  return [
    ...(files.length !== plan.count ? [`${files.length} files where the plan has ${plan.count}`] : []),
    ...plan.files.filter((f) => !have.has(f)).map((f) => `${f}: planned, not there`),
    ...files.filter((f) => !want.has(f)).map((f) => `${f}: there, not planned`),
  ]
}

// A pixel differs when any channel (R, G, B or A) is more than `delta` away; at most `pixels` such pixels pass.
// Measured in task 1: one build's PNGs are byte-steady run to run; a change to the canvas code (a planted clearRect at the
// right edge) also moved 4 or 5 anti-aliased curve pixels elsewhere by up to 9, with the SVG byte-equal. A clipped tick
// label, a lost curve or a background one surface step off (11 to 23) moves hundreds of pixels or all of them.
export const PNG_TOLERANCE = Object.freeze({ delta: 2, pixels: 16 })

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

/**
 * A PNG's pixels as RGBA, row by row.
 * @param {Buffer} buf
 * @returns {{ width: number, height: number, data: Uint8Array }}
 */
export function decodePng(buf) {
  if (buf.length < 8 || !buf.subarray(0, 8).equals(SIGNATURE)) throw new Error('not a PNG: no PNG signature')
  let at = 8
  let width = 0
  let height = 0
  let channels = 0
  /** @type {Buffer[]} */
  const idat = []
  while (at + 8 <= buf.length) {
    const len = buf.readUInt32BE(at)
    const type = buf.toString('ascii', at + 4, at + 8)
    const data = buf.subarray(at + 8, at + 8 + len)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      const depth = data[8]
      const colour = data[9]
      if (depth !== 8) throw new Error(`not a PNG this reads: bit depth ${depth}`)
      if (data[12] !== 0) throw new Error('not a PNG this reads: interlaced')
      channels = colour === 6 ? 4 : colour === 2 ? 3 : colour === 0 ? 1 : colour === 4 ? 2 : 0
      if (!channels) throw new Error(`not a PNG this reads: colour type ${colour}`)
    } else if (type === 'IDAT') idat.push(data)
    else if (type === 'IEND') break
    at += 12 + len
  }
  if (!width || !height || !idat.length) throw new Error('not a PNG: no IHDR or IDAT')
  const raw = inflateSync(Buffer.concat(idat))
  const stride = width * channels
  if (raw.length < height * (stride + 1)) throw new Error('not a PNG: image data too short')
  const rows = new Uint8Array(height * stride)
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)]
    const src = y * (stride + 1) + 1
    const dst = y * stride
    for (let i = 0; i < stride; i++) {
      const a = i >= channels ? (rows[dst + i - channels] ?? 0) : 0
      const b = y > 0 ? (rows[dst - stride + i] ?? 0) : 0
      const c = i >= channels && y > 0 ? (rows[dst - stride + i - channels] ?? 0) : 0
      let p = 0
      if (f === 1) p = a
      else if (f === 2) p = b
      else if (f === 3) p = (a + b) >> 1
      else if (f === 4) {
        const q = a + b - c
        const pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c)
        p = pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      } else if (f !== 0) throw new Error(`not a PNG: filter ${f}`)
      rows[dst + i] = ((raw[src + i] ?? 0) + p) & 0xff
    }
  }
  if (channels === 4) return { width, height, data: rows }
  const data = new Uint8Array(width * height * 4)
  for (let i = 0; i < width * height; i++) {
    const g = channels <= 2
    data[i * 4] = rows[i * channels] ?? 0
    data[i * 4 + 1] = rows[i * channels + (g ? 0 : 1)] ?? 0
    data[i * 4 + 2] = rows[i * channels + (g ? 0 : 2)] ?? 0
    data[i * 4 + 3] = channels === 2 ? (rows[i * channels + 1] ?? 0) : channels === 4 ? 0 : 255
  }
  return { width, height, data }
}

/**
 * Two decoded images pixel by pixel. `box` bounds the differing pixels (null when none).
 * @param {{ width: number, height: number, data: Uint8Array }} a the baseline
 * @param {{ width: number, height: number, data: Uint8Array }} b
 * @param {{ delta?: number, pixels?: number }} [tolerance]
 */
export function comparePixels(a, b, tolerance = PNG_TOLERANCE) {
  const delta = tolerance.delta ?? PNG_TOLERANCE.delta
  const allowed = tolerance.pixels ?? PNG_TOLERANCE.pixels
  if (a.width !== b.width || a.height !== b.height) {
    return { ok: false, sameSize: false, differing: -1, maxDelta: -1, box: null, tolerance: { delta, pixels: allowed } }
  }
  let differing = 0
  let maxDelta = 0
  /** @type {{ x0: number, y0: number, x1: number, y1: number } | null} */
  let box = null
  for (let i = 0; i < a.width * a.height; i++) {
    let d = 0
    for (let k = 0; k < 4; k++) d = Math.max(d, Math.abs((a.data[i * 4 + k] ?? 0) - (b.data[i * 4 + k] ?? 0)))
    if (d > maxDelta) maxDelta = d
    if (d > delta) {
      differing++
      const x = i % a.width
      const y = Math.floor(i / a.width)
      box = box ? { x0: Math.min(box.x0, x), y0: Math.min(box.y0, y), x1: Math.max(box.x1, x), y1: Math.max(box.y1, y) } : { x0: x, y0: y, x1: x, y1: y }
    }
  }
  return { ok: differing <= allowed, sameSize: true, differing, maxDelta, box, tolerance: { delta, pixels: allowed } }
}

// Attributes whose value is one id reference (after "#") or a list of ids.
// `url(#x)`, also quoted as a serialiser writes it inside an attribute: url("#x"), url('#x'), url(&quot;#x&quot;).
const REF = /(\b(?:xlink:)?href=")#([^"]+)"|url\((&quot;|"|'|)#([^)"'&]+)\3\)|(\baria-(?:labelledby|describedby|controls|owns|activedescendant|flowto|details|errormessage)=")([^"]*)"/g

/**
 * An SVG's ids renamed id-1, id-2, … in the order they are defined, at each definition and each reference (`url(#…)`,
 * quoted or not, `href="#…"`, ARIA id lists). A reference in another form is left as it is, so the files still differ. Words that happen to read like an id are left alone. A reference to no definition is
 * `dangling`; an id defined more than once is `duplicate`: either means the pairs cannot be trusted.
 * @param {string} svg
 */
export function normaliseSvgIds(svg) {
  /** @type {string[]} */
  const ids = []
  /** @type {string[]} */
  const duplicate = []
  for (const m of svg.matchAll(/\sid="([^"]+)"/g)) {
    const id = /** @type {string} */ (m[1])
    if (ids.includes(id)) {
      if (!duplicate.includes(id)) duplicate.push(id)
    } else ids.push(id)
  }
  const name = new Map(ids.map((id, i) => [id, `id-${i + 1}`]))
  /** @type {string[]} */
  const dangling = []
  const ref = (/** @type {string} */ id) => {
    const n = name.get(id)
    if (n) return n
    if (!dangling.includes(id)) dangling.push(id)
    return id
  }
  const text = svg
    .replace(/(\sid=")([^"]+)"/g, (_, head, id) => `${head}${name.get(id) ?? id}"`)
    .replace(REF, (all, hrefHead, hrefId, quote, urlId, ariaHead, ariaList) => {
      if (hrefHead) return `${hrefHead}#${ref(hrefId)}"`
      if (urlId) return `url(${quote}#${ref(urlId)}${quote})`
      if (ariaHead) return `${ariaHead}${String(ariaList).split(/\s+/).filter(Boolean).map(ref).join(' ')}"`
      return all
    })
  return { text, ids, dangling, duplicate }
}

/**
 * Where two texts first differ, with a little of each around it; null when they are equal.
 * @param {string} base
 * @param {string} now
 */
export function firstDifference(base, now, around = 40) {
  if (base === now) return null
  let at = 0
  while (at < base.length && at < now.length && base[at] === now[at]) at++
  const from = Math.max(0, at - around)
  return { at, base: base.slice(from, at + around), now: now.slice(from, at + around) }
}

/**
 * One saved file against its baseline. SVG: byte-equal, or equal once ids are normalised, with no dangling or doubled
 * id on either side. PNG: byte-equal, or the same pixels under the tolerance. CSV (and anything else): byte-equal.
 * @param {'svg' | 'png' | 'csv'} kind
 * @param {Buffer} base
 * @param {Buffer} now
 * @param {{ delta?: number, pixels?: number }} [tolerance] for PNGs
 * @returns {{ ok: boolean, raw: boolean, how: string, detail?: unknown }}
 */
export function compareFiles(kind, base, now, tolerance = PNG_TOLERANCE) {
  const raw = base.equals(now)
  if (kind === 'svg') {
    const a = normaliseSvgIds(base.toString('utf8'))
    const b = normaliseSvgIds(now.toString('utf8'))
    const broken = [...a.dangling, ...a.duplicate, ...b.dangling, ...b.duplicate]
    if (broken.length) return { ok: false, raw, how: 'ids that do not pair up', detail: { base: { dangling: a.dangling, duplicate: a.duplicate }, now: { dangling: b.dangling, duplicate: b.duplicate } } }
    if (raw) return { ok: true, raw, how: 'byte-equal' }
    if (a.text === b.text) return { ok: true, raw, how: `equal once ids are normalised (${a.ids.length} id${a.ids.length === 1 ? '' : 's'})` }
    return { ok: false, raw, how: 'differs', detail: firstDifference(a.text, b.text) }
  }
  if (raw) return { ok: true, raw, how: 'byte-equal' }
  if (kind === 'png') {
    const r = comparePixels(decodePng(base), decodePng(now), tolerance)
    return { ok: r.ok, raw, how: r.ok ? `same pixels (${r.differing} beyond ±${r.tolerance.delta}, max channel change ${r.maxDelta})` : r.sameSize ? `${r.differing} pixels differ` : 'another size', detail: r }
  }
  return { ok: false, raw, how: 'differs', detail: firstDifference(base.toString('utf8'), now.toString('utf8')) }
}

/**
 * Strict comparison (slice 7, Codex #8 on its plan): a file passes only byte-equal to the baseline. A file that the
 * kind's own comparison let pass (ids normalised, pixels under the tolerance) fails, its finding kept in `how`.
 * @param {{ ok: boolean, raw: boolean, how: string, detail?: unknown }} r compareFiles' result
 * @returns {{ ok: boolean, raw: boolean, how: string, detail?: unknown }}
 */
export function rawOnly(r) {
  return r.raw ? r : { ...r, ok: false, how: `not byte-equal (--raw); ${r.how}` }
}

const OWNED = /\.(svg|png|csv)$|^manifest\.json$|^hashes\.txt$/

/**
 * The files a save or compare may remove from its folder before writing (B2 task 9, Codex code review #5): only those a
 * previous run of this tool wrote, as its manifest lists them, with the manifest and hashes.txt. A folder holding a
 * picture, a table or a manifest that a manifest of this tool does not account for is refused, so pointing the tool at
 * a folder of other files deletes nothing. Other files are left alone.
 * @param {readonly string[]} names the folder's file names
 * @param {any} manifest the folder's manifest.json, parsed, or null when there is none
 * @returns {string[]}
 */
export function filesToClear(names, manifest) {
  const kinds = names.filter((n) => OWNED.test(n))
  if (!kinds.length) return []
  const ours = manifest !== null && typeof manifest === 'object' && manifest.site !== undefined && Array.isArray(manifest.cases)
  if (!ours) throw new Error(`not a baseline folder of this tool (no manifest of its own), and it holds ${kinds.slice(0, 3).join(', ')}: give an empty or new folder`)
  const listed = new Set(['manifest.json', 'hashes.txt', ...manifest.cases.flatMap((/** @type {any} */ c) => (c.files ?? []).map((/** @type {any} */ f) => f.file))])
  const strays = kinds.filter((n) => !listed.has(n))
  if (strays.length) throw new Error(`not this tool's files, so nothing is removed: ${strays.slice(0, 3).join(', ')}`)
  return kinds
}
