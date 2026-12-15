// The old Data page run in Node (old-viewer.testing.ts, oldData; the slice 7 plan's Codex review, #12) is held to what
// the old page showed and saved in the browser on every reference link (task 1's reader, through data-page.sample.json)
// before any test takes it as the reference for a case no link reaches.
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { oldData } from '../old-viewer.testing'
import { LINKS, OLD_OPTIONS, OLD_WORDS, REFERENCE_FILES, RUN_INDEX, RUNS, oldRow, oldState } from './data.testing'

const sha = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex')

describe('the old Data page run in Node equals the page in the browser on every reference link', () => {
  const old = oldData()
  old.setIndex(RUNS)
  old.setFiles(REFERENCE_FILES)

  it('the sample holds 37 links, the reference list', () => {
    expect(LINKS).toHaveLength(37)
  })

  for (const link of LINKS) {
    it(`${link.name}: controls, totals, tiles, rows, words`, async () => {
      const st = oldState(link.old)
      const p = await old.page(st)
      expect(p.selects.map((s) => [s.value, s.options.find((o) => o.value === s.value)?.label ?? s.options[0]?.label])).toEqual(link.values)
      expect(Object.fromEntries(p.selects.map((s) => [s.key, s.options.map((o) => [o.value, o.label])]))).toEqual(OLD_OPTIONS)
      expect(p.selects.map((s) => s.label)).toEqual(OLD_WORDS.labels)
      expect(p.search).toBe(link.search)
      expect(p.totals.map((t) => t.label)).toEqual(OLD_WORDS.totals)
      expect(p.totals.map((t) => t.value)).toEqual(link.totals)
      expect(p.totals[3]?.color).toBe(link.failedColour)
      expect(p.panels.map((x) => ({ kind: x.tiles[0]?.kind, tiles: x.tiles.map((t) => [t.key, t.name, t.line]) }))).toEqual(link.panels)
      for (const x of p.panels) expect({ title: x.title, line: x.line }).toEqual(OLD_WORDS.panels[x.tiles[0]!.kind])
      expect(p.heads).toEqual(OLD_WORDS.heads)
      expect(p.caption).toBe(OLD_WORDS.caption)
      expect(p.rows.map((r) => r.id)).toEqual(link.sorted)
      for (const r of p.rows) {
        const want = oldRow(RUN_INDEX.get(r.id)!)
        expect([r.cells, r.failedColor, r.details, r.json]).toEqual([want.cells, `var(--${want.failedColor})`, want.details, want.json])
      }
      expect(old.filteredRuns(RUNS, st).map((r) => r.id)).toEqual(link.filtered)
    })

    it(`${link.name}: every file the old click handler saves has the name and bytes the browser saved`, async () => {
      const st = oldState(link.old)
      for (const c of link.csvs) {
        const target = c.kind === 'runs' ? { csv: true as const } : c.kind === 'model' ? { model: c.key } : { platform: c.key }
        const saved = await old.click(st, target)
        expect(saved).toHaveLength(1)
        expect(saved[0]!.name).toBe(c.file.name)
        expect(sha(saved[0]!.text)).toBe(c.file.sha256)
        expect(Buffer.byteLength(saved[0]!.text, 'utf8')).toBe(c.file.size)
      }
    })
  }

  it('a run file the old page cannot load fails the click, as in the browser (nothing saved)', async () => {
    const o = oldData()
    o.setIndex(RUNS)
    o.setFiles({})
    await expect(o.click({}, { model: RUNS[0]!.model })).rejects.toThrow(/HTTP 404/)
  })
})
