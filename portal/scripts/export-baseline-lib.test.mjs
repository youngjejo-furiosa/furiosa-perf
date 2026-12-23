// The pure rules of the export baseline (scripts/export-baseline-lib.mjs; Explorer layout B2, task 1, with the plan's
// Codex review #11-#13): SVG ids normalised only where a definition and its references pair up, PNGs decoded and
// compared pixel by pixel under a stated tolerance, and each file kind compared on its own.
import { deflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { compareFiles, comparePixels, decodePng, EXPORTS_PLAN, firstDifference, normaliseSvgIds, planProblems, PNG_TOLERANCE, filesToClear, rawOnly, readExportPlan } from './export-baseline-lib.mjs'

// ---- a small PNG writer for the tests: RGBA or RGB, 8 bits, each row with the filter asked ----------------------------

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc = (/** @type {Buffer} */ b) => {
  let c = 0xffffffff
  for (const x of b) c = (CRC_TABLE[(c ^ x) & 0xff] ?? 0) ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (/** @type {string} */ type, /** @type {Buffer} */ data) => {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const c = Buffer.alloc(4)
  c.writeUInt32BE(crc(td))
  return Buffer.concat([len, td, c])
}
const paeth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => {
  const p = a + b - c
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
}
/**
 * @param {number} width @param {number} height @param {number[]} pixels RGBA, row by row
 * @param {{ filters?: number[], rgb?: boolean, idatSplit?: number }} [o]
 */
function png(width, height, pixels, o = {}) {
  const bpp = o.rgb ? 3 : 4
  const rows = []
  let prev = Buffer.alloc(width * bpp)
  for (let y = 0; y < height; y++) {
    const raw = Buffer.alloc(width * bpp)
    for (let x = 0; x < width; x++) for (let k = 0; k < bpp; k++) raw[x * bpp + k] = pixels[(y * width + x) * 4 + k] ?? 0
    const f = o.filters?.[y % o.filters.length] ?? 0
    const out = Buffer.alloc(width * bpp)
    for (let i = 0; i < raw.length; i++) {
      const a = i >= bpp ? (raw[i - bpp] ?? 0) : 0
      const b = prev[i] ?? 0
      const c = i >= bpp ? (prev[i - bpp] ?? 0) : 0
      const v = raw[i] ?? 0
      out[i] = (v - [0, a, b, (a + b) >> 1, paeth(a, b, c)][f]) & 0xff
    }
    rows.push(Buffer.from([f]), out)
    prev = raw
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = o.rgb ? 2 : 6
  const z = deflateSync(Buffer.concat(rows))
  const cut = o.idatSplit ?? z.length
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', z.subarray(0, cut)),
    ...(cut < z.length ? [chunk('IDAT', z.subarray(cut))] : []),
    chunk('IEND', Buffer.alloc(0)),
  ])
}
/** A width × height RGBA image with a pattern that makes every filter do work. */
const pattern = (/** @type {number} */ w, /** @type {number} */ h) =>
  Array.from({ length: w * h * 4 }, (_, i) => ((i * 37) ^ (i >> 3) * 11) & 0xff)

describe('decodePng', () => {
  it('reads back every pixel, whichever filter each row uses', () => {
    const px = pattern(7, 10)
    const got = decodePng(png(7, 10, px, { filters: [0, 1, 2, 3, 4] }))
    expect(got.width).toBe(7)
    expect(got.height).toBe(10)
    expect([...got.data]).toEqual(px)
  })
  it('reads an RGB file as opaque RGBA, and image data split over several IDAT chunks', () => {
    const px = pattern(5, 4).map((v, i) => (i % 4 === 3 ? 255 : v))
    expect([...decodePng(png(5, 4, px, { rgb: true, filters: [4, 3] })).data]).toEqual(px)
    expect([...decodePng(png(5, 4, px, { idatSplit: 9 })).data]).toEqual(px)
  })
  it('refuses what is not a PNG it can read', () => {
    expect(() => decodePng(Buffer.from('not a png at all'))).toThrow(/not a PNG/)
    const interlaced = png(2, 2, pattern(2, 2))
    // IHDR's interlace byte (8 signature + 8 chunk head + 12).
    interlaced[28] = 1
    expect(() => decodePng(interlaced)).toThrow(/interlace/)
  })
})

describe('comparePixels', () => {
  const a = { width: 4, height: 3, data: new Uint8Array(4 * 3 * 4).fill(10) }
  it('passes the same pixels', () => {
    expect(comparePixels(a, { ...a, data: a.data.slice() })).toMatchObject({ ok: true, differing: 0, maxDelta: 0, box: null })
  })
  it('fails another size, whatever the pixels', () => {
    expect(comparePixels(a, { width: 3, height: 4, data: a.data.slice() })).toMatchObject({ ok: false, sameSize: false })
  })
  it('counts one pixel off by more than the tolerance, and says where', () => {
    const b = a.data.slice()
    b[(2 * 4 + 1) * 4 + 2] = 10 + PNG_TOLERANCE.delta + 1
    expect(comparePixels(a, { ...a, data: b }, { ...PNG_TOLERANCE, pixels: 0 })).toMatchObject({ ok: false, differing: 1, maxDelta: PNG_TOLERANCE.delta + 1, box: { x0: 1, y0: 2, x1: 1, y1: 2 } })
    expect(comparePixels(a, { ...a, data: b })).toMatchObject({ ok: true, differing: 1 })
  })
  it('lets a channel move by the tolerance, and no more pixels than it allows', () => {
    const b = a.data.slice()
    b[0] = 10 + PNG_TOLERANCE.delta
    expect(comparePixels(a, { ...a, data: b })).toMatchObject({ ok: true, differing: 0, maxDelta: PNG_TOLERANCE.delta })
    const c = a.data.slice()
    c[0] = 200
    c[4] = 200
    expect(comparePixels(a, { ...a, data: c }, { delta: 0, pixels: 1 })).toMatchObject({ ok: false, differing: 2 })
    expect(comparePixels(a, { ...a, data: c }, { delta: 0, pixels: 2 })).toMatchObject({ ok: true, differing: 2 })
  })
  // Measured (task 1): on one build the PNGs are byte-steady; a change to the canvas code moved 4 or 5 anti-aliased curve
  // pixels by up to 9 with the SVG byte-equal. Up to 16 such pixels pass; a clipped label or a lost curve moves hundreds.
  it('states its default: up to 16 pixels may move by more than 2 in a channel', () => {
    expect(PNG_TOLERANCE).toEqual({ delta: 2, pixels: 16 })
  })
  it('fails a dropped 6 × 10 block of glyph, and a background one step lighter', () => {
    const w = 40, h = 20
    const base = { width: w, height: h, data: new Uint8Array(w * h * 4).fill(11) }
    const glyph = base.data.slice()
    for (let y = 5; y < 15; y++) for (let x = 30; x < 36; x++) glyph.fill(212, (y * w + x) * 4, (y * w + x) * 4 + 3)
    expect(comparePixels({ ...base, data: glyph }, base).ok).toBe(false)
    expect(comparePixels(base, { ...base, data: new Uint8Array(w * h * 4).fill(23) }).ok).toBe(false)
  })
})

describe('normaliseSvgIds', () => {
  const svg = (/** @type {string} */ id, /** @type {string} */ other = 'clip') =>
    `<svg><defs><linearGradient id="${id}-arrow-0"/><clipPath id="${other}"/></defs><path stroke="url(#${id}-arrow-0)" clip-path="url(#${other})"/><use href="#${other}"/><text>${id} is not an id here</text></svg>`
  it('names each defined id by its order, at its definition and every reference', () => {
    const n = normaliseSvgIds(svg('_r_1j_'))
    expect(n.text).toBe('<svg><defs><linearGradient id="id-1"/><clipPath id="id-2"/></defs><path stroke="url(#id-1)" clip-path="url(#id-2)"/><use href="#id-2"/><text>_r_1j_ is not an id here</text></svg>')
    expect(n.ids).toEqual(['_r_1j_-arrow-0', 'clip'])
    expect(n.dangling).toEqual([])
    expect(n.duplicate).toEqual([])
  })
  it('makes two files that differ only in a React id the same, and leaves any other byte', () => {
    // The same characters as words are words: left alone, so these two still differ.
    expect(normaliseSvgIds(svg('_r_1j_')).text).not.toBe(normaliseSvgIds(svg('_r_2k_')).text)
    const a = svg('_r_1j_').replace('<text>_r_1j_ is not an id here</text>', '')
    const b = svg('_r_2k_').replace('<text>_r_2k_ is not an id here</text>', '')
    expect(a).not.toBe(b)
    expect(normaliseSvgIds(a).text).toBe(normaliseSvgIds(b).text)
  })
  it('reports a reference with no definition, and an id defined twice', () => {
    const n = normaliseSvgIds('<svg><path fill="url(#gone)"/><g id="x"/><g id="x"/><a aria-labelledby="x lost"/></svg>')
    expect(n.dangling).toEqual(['gone', 'lost'])
    expect(n.duplicate).toEqual(['x'])
  })
  // As the copied drawing writes it (the kit's arrow): a style attribute, the url quoted and the quotes escaped.
  it('renames a reference in a style attribute, quoted in any of the ways a serialiser writes it', () => {
    const n = normaliseSvgIds('<svg><linearGradient id="_r_1g_-arrow-0"/><path style="fill-rule: nonzero; stroke: url(&quot;#_r_1g_-arrow-0&quot;); stroke-width: 1.5px;"/><path fill="url(\'#_r_1g_-arrow-0\')"/><path fill=\'url("#_r_1g_-arrow-0")\'/></svg>')
    expect(n.text).toBe('<svg><linearGradient id="id-1"/><path style="fill-rule: nonzero; stroke: url(&quot;#id-1&quot;); stroke-width: 1.5px;"/><path fill="url(\'#id-1\')"/><path fill=\'url("#id-1")\'/></svg>')
    expect(n.dangling).toEqual([])
  })
  it('leaves an id that one reference form missed in place, so the two files still differ', () => {
    const a = normaliseSvgIds('<svg><g id="_r_1_"/><use data-ref="_r_1_"/></svg>').text
    const b = normaliseSvgIds('<svg><g id="_r_2_"/><use data-ref="_r_2_"/></svg>').text
    expect(a).not.toBe(b)
  })
  it('renames idrefs in an ARIA list token by token', () => {
    expect(normaliseSvgIds('<svg><title id="t"/><desc id="d"/><g aria-labelledby="t d"/></svg>').text).toBe('<svg><title id="id-1"/><desc id="id-2"/><g aria-labelledby="id-1 id-2"/></svg>')
  })
})

describe('firstDifference', () => {
  it('gives the first offset that differs, with what is around it', () => {
    expect(firstDifference('abcdef', 'abcdef')).toBeNull()
    expect(firstDifference('abcXef', 'abcYef')).toMatchObject({ at: 3, base: 'abcXef', now: 'abcYef' })
    expect(firstDifference('abc', 'abcd')).toMatchObject({ at: 3 })
  })
})

describe('compareFiles', () => {
  const svgA = Buffer.from('<svg><g id="_r_1_"/><path fill="url(#_r_1_)"/><text>RNGD ×4</text></svg>')
  const svgB = Buffer.from('<svg><g id="_r_9_"/><path fill="url(#_r_9_)"/><text>RNGD ×4</text></svg>')
  it('passes an SVG equal but for its ids, saying so', () => {
    expect(compareFiles('svg', svgA, svgB)).toMatchObject({ ok: true, raw: false, how: 'equal once ids are normalised (1 id)' })
    expect(compareFiles('svg', svgA, svgA)).toMatchObject({ ok: true, raw: true, how: 'byte-equal' })
  })
  it('fails an SVG with another word, or with a dangling reference on either side', () => {
    expect(compareFiles('svg', svgA, Buffer.from(svgB.toString().replace('×4', '×8'))).ok).toBe(false)
    const dangling = Buffer.from('<svg><path fill="url(#_r_1_)"/><text>RNGD ×4</text></svg>')
    expect(compareFiles('svg', dangling, dangling)).toMatchObject({ ok: false })
  })
  it('compares a CSV byte for byte, nothing normalised', () => {
    expect(compareFiles('csv', Buffer.from('a,b\r\n'), Buffer.from('a,b\r\n'))).toMatchObject({ ok: true, raw: true })
    expect(compareFiles('csv', Buffer.from('a,b\r\n'), Buffer.from('a,b\n'))).toMatchObject({ ok: false })
  })
  it('compares a PNG by its pixels when its bytes differ', () => {
    const px = pattern(6, 6).map((v, i) => (i % 4 === 3 ? 255 : v))
    const a = png(6, 6, px, { filters: [0] })
    const sameDrawing = png(6, 6, px, { filters: [4] })
    expect(a.equals(sameDrawing)).toBe(false)
    expect(compareFiles('png', a, a)).toMatchObject({ ok: true, raw: true })
    expect(compareFiles('png', a, sameDrawing)).toMatchObject({ ok: true, raw: false })
    // 17 pixels moved by 40: one more than the tolerance lets pass.
    const moved = px.slice()
    for (let i = 0; i < 17; i++) moved[i * 4] = ((moved[i * 4] ?? 0) + 40) & 0xff
    expect(compareFiles('png', a, png(6, 6, moved))).toMatchObject({ ok: false })
    expect(compareFiles('png', a, png(6, 6, moved), { delta: 2, pixels: 17 })).toMatchObject({ ok: true })
  })
})

// Slice 7 (Codex #8 on its plan, portal-orch's call): where nothing may change, every file must be byte-equal to the
// baseline, with no tolerance; what the normalised comparison found is kept in the line, for diagnosis.
describe('rawOnly: byte-equal or it fails', () => {
  const svgA = Buffer.from('<svg><g id="_r_1_"/><path fill="url(#_r_1_)"/></svg>')
  const svgB = Buffer.from('<svg><g id="_r_9_"/><path fill="url(#_r_9_)"/></svg>')
  it('a byte-equal file passes as it did', () => {
    expect(rawOnly(compareFiles('svg', svgA, svgA))).toEqual({ ok: true, raw: true, how: 'byte-equal' })
  })
  it('an SVG equal only once ids are normalised fails, saying what the normalised comparison found', () => {
    expect(rawOnly(compareFiles('svg', svgA, svgB))).toMatchObject({ ok: false, raw: false, how: 'not byte-equal (--raw); equal once ids are normalised (1 id)' })
  })
  it('a PNG of the same pixels in other bytes fails', () => {
    const px = pattern(6, 6).map((v, i) => (i % 4 === 3 ? 255 : v))
    const r = rawOnly(compareFiles('png', png(6, 6, px, { filters: [0] }), png(6, 6, px, { filters: [4] })))
    expect(r).toMatchObject({ ok: false, raw: false })
    expect(r.how).toMatch(/^not byte-equal \(--raw\); same pixels/)
  })
  it('a file that already failed still fails', () => {
    expect(rawOnly(compareFiles('csv', Buffer.from('a\r\n'), Buffer.from('a\n')))).toMatchObject({ ok: false, raw: false })
  })
})

// B2 task 9 (Codex code review #5): a save or compare clears only the files a previous run of this tool wrote, as its
// manifest lists them, and refuses a folder that holds anything else.
describe('filesToClear: only this tool’s own files', () => {
  const manifest = { site: {}, cases: [{ files: [{ file: '01-default.svg' }, { file: '01-default.png' }, { file: '01-default@375.png' }] }] }
  it('nothing in a new or empty folder', () => {
    expect(filesToClear([], null)).toEqual([])
  })
  it('the files a previous manifest lists, with the manifest and hashes.txt; nothing it does not list', () => {
    expect(filesToClear(['01-default.svg', '01-default.png', '01-default@375.png', 'manifest.json', 'hashes.txt'], manifest).sort()).toEqual(['01-default.png', '01-default.svg', '01-default@375.png', 'hashes.txt', 'manifest.json'])
  })
  it('refuses a folder with files of its own and no manifest of this tool', () => {
    expect(() => filesToClear(['design.png', 'results.csv'], null)).toThrow(/not a baseline folder/)
    expect(() => filesToClear(['manifest.json'], { something: 1 })).toThrow(/not a baseline folder/)
  })
  it('refuses a folder where a file of a picture or table kind is not in the manifest', () => {
    expect(() => filesToClear(['01-default.svg', 'design.png', 'manifest.json'], manifest)).toThrow(/design\.png/)
  })
})

describe('the exports plan (tooling task 2; the Codex review of tooling task 1b, #12)', () => {
  it('the plan in tests/ counts 75 files and lists 75 names, each once', () => {
    const plan = readExportPlan(readFileSync(EXPORTS_PLAN, 'utf8'))
    expect(plan.count).toBe(75)
    expect(plan.files).toHaveLength(75)
    expect(plan.files[0]).toBe('01-default.svg')
  })
  it('refuses a plan without its count, with a count that is not its list, or with a name twice', () => {
    expect(() => readExportPlan('a.svg\n')).toThrow(/count/)
    expect(() => readExportPlan('count 2\na.svg\n')).toThrow(/counts 2 files but lists 1/)
    expect(() => readExportPlan('count 2\na.svg\na.svg\n')).toThrow(/twice/)
    expect(readExportPlan('// a note\ncount 1\na.svg\n')).toEqual({ count: 1, files: ['a.svg'] })
  })
  it("names each planned file missing, each unplanned one, and a count that is not the plan's", () => {
    const plan = { count: 3, files: ['a.svg', 'a.png', 'b.svg'] }
    expect(planProblems(plan, ['a.svg', 'a.png', 'b.svg'])).toEqual([])
    expect(planProblems(plan, ['a.svg', 'a.png'])).toEqual(['2 files where the plan has 3', 'b.svg: planned, not there'])
    expect(planProblems(plan, ['a.svg', 'a.png', 'c.svg'])).toEqual(['b.svg: planned, not there', 'c.svg: there, not planned'])
  })
})
