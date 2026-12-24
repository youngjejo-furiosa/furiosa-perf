import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ModelTiles } from './model-tiles'

// RNGD vs GPU's model tiles (D96; slice 5 task 8; Codex #23): a kit Grid of kit Item buttons, one per ranked model
// shown, each with the model's name and its comparison line; the picked one drawn selected and said pressed.

// RNGD vs GPU passes the model as both the tile's id and its title (slice 6 D146).
const TILES = [
  { id: 'a', title: 'a', line: 'RNGD ×8 vs RTX PRO 6000 ×2 (×8 not measured), vLLM 0.12.0, 3.00×', pressed: false },
  { id: 'b', title: 'b', line: 'RNGD ×8 vs RTX PRO 6000 ×2, vLLM 0.12.0, 2.47× faster', pressed: true },
]
const html = renderToStaticMarkup(<ModelTiles tiles={TILES} label="Models" onPick={() => {}} />)
const buttons = [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)]

describe('ModelTiles', () => {
  it('a kit Grid of at least 210 px columns, named for assistive technology', () => {
    expect(html).toMatch(/^<div [^>]*role="group"/)
    expect(html).toMatch(/aria-label="Models"/)
    expect(html).toMatch(/class="ui-grid model-tiles"/)
    expect(html).toContain('--ui-grid-min:210px')
  })
  it('one kit Item button per tile, in order, its name and its line', () => {
    expect(buttons).toHaveLength(2)
    for (const [i, b] of buttons.entries()) {
      expect(b[1]).toMatch(/type="button"/)
      expect(b[1]).toMatch(/class="ui-item model-tiles-tile"/)
      expect(b[2]).toContain(`>${TILES[i]?.title}<`)
      expect(b[2]).toContain(`>${TILES[i]?.line}<`)
    }
  })
  it('read aloud, a tile with a figure parts it from the line, which can end in a release or a version', () => {
    const [a, b] = [
      { id: 'q|4', title: 'qwen', line: 'RNGD ×4, releases 3.0, 4.0', figure: { shown: '1.18×', dimmed: false }, pressed: false },
      { id: 'q|8', title: 'qwen', line: 'RNGD ×8, release 4.0', pressed: false },
    ] as const
    const out = renderToStaticMarkup(<ModelTiles tiles={[a, b]} label="Models" onPick={() => {}} />)
    expect([...out.matchAll(/<button\b([^>]*)>/g)].map((x) => /aria-label="([^"]*)"/.exec(x[1] ?? '')?.[1])).toEqual(['qwen RNGD ×4, releases 3.0, 4.0: 1.18×', undefined])
  })
  it('the picked tile is selected and pressed; the others are not pressed (Codex #23)', () => {
    expect(buttons.map((b) => /aria-pressed="(true|false)"/.exec(b[1] ?? '')?.[1])).toEqual(['false', 'true'])
    expect(buttons.map((b) => /data-selected="true"/.test(b[1] ?? ''))).toEqual([false, true])
  })
  it('each tile is marked with its model as a row shown, so focus can be sent to one after "more" (portal-orch, task 8)', () => {
    expect(buttons.map((b) => /data-shown-row="([^"]*)"/.exec(b[1] ?? '')?.[1])).toEqual(['a', 'b'])
  })
})

// F19 (feedback round 1 task 9): the model name is the main information, so a tile's title is the kit Item's own title
// at the md size, 16 px (the Item's knob, set on the tile's own class; the kit's title is already medium).
describe('ModelTiles, the name size (F19)', () => {
  it("the tile's own class sets the kit Item's title size to the kit's md size, and nothing else of the title", async () => {
    const { readFileSync } = await import('node:fs')
    const css = readFileSync(new URL('./model-tiles.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    const rule = /\.model-tiles-tile\s*\{([^}]*)\}/.exec(css)?.[1] ?? ''
    expect(rule).toMatch(/--ui-item-title-size:\s*var\(--ui-font-size-md\)/)
    expect(css).not.toMatch(/\.ui-item-title/)
  })
})

// Slice 6 D146 (Codex #15 on its plan): a tile is picked by an id of its own, apart from its title. Releases' tiles are a
// model and a count (`model|n`), so one model can have two tiles. This fixture's ids differ from its titles.
describe('ModelTiles, picked by id', () => {
  const PICKS = [
    { id: 'qwen|4', title: 'qwen', line: 'RNGD ×4, 2026.4.0, 2026.5.0b0, 1.10×', pressed: false },
    { id: 'qwen|8', title: 'qwen', line: 'RNGD ×8, 2026.4.0, 2026.5.0b0, 1.20×', pressed: true },
  ]
  const picked: string[] = []
  const el = ModelTiles({ tiles: PICKS, label: 'Models', onPick: (id) => picked.push(id) })
  const html = renderToStaticMarkup(el)
  const tiles = [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)]
  // The kit Grid's children, as React elements: one Item per tile.
  const items = ([] as React.ReactElement<{ onClick(): void }>[]).concat((el.props as { children: React.ReactElement<{ onClick(): void }>[] }).children)
  it('each tile shows its title and its line; two tiles of one model are both drawn', () => {
    expect(tiles).toHaveLength(2)
    expect(tiles.map((b) => /data-slot="item-title"[^>]*>([^<]*)</.exec(b[2] ?? '')?.[1])).toEqual(['qwen', 'qwen'])
    expect(tiles.map((b) => b[2])).toEqual([expect.stringContaining(PICKS[0]!.line), expect.stringContaining(PICKS[1]!.line)])
  })
  it('each tile is keyed and marked as a row shown by its id, not its title', () => {
    expect(tiles.map((b) => /data-shown-row="([^"]*)"/.exec(b[1] ?? '')?.[1])).toEqual(['qwen|4', 'qwen|8'])
    expect(items.map((x) => x.key)).toEqual(['qwen|4', 'qwen|8'])
  })
  it('a click reports the tile\'s id', () => {
    for (const x of items) x.props.onClick()
    expect(picked).toEqual(['qwen|4', 'qwen|8'])
  })
  it('the picked tile is the one pressed, by id', () => {
    expect(tiles.map((b) => /aria-pressed="(true|false)"/.exec(b[1] ?? '')?.[1])).toEqual(['false', 'true'])
  })
})

// F29 (feedback round 1 task 11c): the multiple leaves the end of the line and is the tile's last line, in the shared
// row-figure class (16 px mono, regular), with the rows' colour rule from the ratio (Codex #1): the text colour from 1×,
// muted below. A tile with no figure (Releases until its task 9, Codex #9; a model with no multiple) draws none.
describe('ModelTiles, the figure (F29)', () => {
  const FIG = [
    { id: 'a', title: 'a', line: 'RNGD ×8 vs RTX PRO 6000 ×2 (×8 not measured), vLLM 0.12.0', figure: { shown: '2.47× faster', dimmed: false }, pressed: false },
    { id: 'b', title: 'b', line: 'RNGD ×8 vs RTX PRO 6000 ×8, vLLM 0.12.0', figure: { shown: '1.01× slower', dimmed: true }, pressed: true },
    { id: 'c', title: 'c', line: 'RNGD ×4, 2026.4.0, 2026.5.0b0, 1.10×', pressed: false },
  ]
  const out = renderToStaticMarkup(<ModelTiles tiles={FIG} label="Models" onPick={() => {}} />)
  const tiles = [...out.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map((m) => m[2] ?? '')
  const figureOf = (t: string) => /<div class="([^"]*\bmodel-tiles-figure\b[^"]*)">([^<]*)<\/div>/.exec(t)
  it('the figure is the tile\'s last line, after the line, in row-figure; the line holds the comparison only', () => {
    for (const [i, t] of tiles.slice(0, 2).entries()) {
      const f = figureOf(t)
      expect(f?.[2]).toBe(FIG[i]?.figure?.shown)
      expect(f?.[1].split(' ')).toContain('row-figure')
      expect(t.indexOf('model-tiles-figure')).toBeGreaterThan(t.indexOf(`>${FIG[i]?.line}<`))
      expect(t).toMatch(/<\/div><\/div>$/)
      expect(t.slice(t.indexOf('model-tiles-figure'))).not.toMatch(/data-slot="item-(title|description)"/)
    }
  })
  it('the colour rule from the flag handed on: dimmed only where the ratio is below 1', () => {
    expect(tiles.slice(0, 2).map((t) => /\bmodel-tiles-figure-dimmed\b/.test(figureOf(t)?.[1] ?? ''))).toEqual([false, true])
  })
  it('a tile with no figure draws none, its line as given', () => {
    expect(figureOf(tiles[2] ?? '')).toBeNull()
    expect(tiles[2]).toContain(`>${FIG[2]?.line}<`)
  })
  it('with `figureRoom`, a tile with no figure keeps its row, empty, with nothing in it to read out; the others as they were', () => {
    const kept = renderToStaticMarkup(<ModelTiles tiles={FIG} label="Models" figureRoom onPick={() => {}} />)
    const [a, b, c] = [...kept.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map((m) => m[2] ?? '')
    expect([a, b]).toEqual(tiles.slice(0, 2))
    expect(c).toMatch(/<div class="model-tiles-figure-room row-figure" aria-hidden="true"><\/div><\/div>$/)
    expect(c?.replace('<div class="model-tiles-figure-room row-figure" aria-hidden="true"></div>', '')).toBe(tiles[2])
  })
  it('the stylesheet: the figure\'s colours are the rows\' (text, muted below 1×), tokens only, no kit class', async () => {
    const { readFileSync } = await import('node:fs')
    const css = readFileSync(new URL('./model-tiles.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    expect(/\.model-tiles-figure\s*\{([^}]*)\}/.exec(css)?.[1]).toMatch(/color:\s*var\(--ui-color-foreground\)/)
    expect(/\.model-tiles-figure-dimmed\s*\{([^}]*)\}/.exec(css)?.[1]).toMatch(/color:\s*var\(--ui-color-foreground-muted\)/)
    expect(css).not.toMatch(/\.ui-/)
    // The figure's type is row-figure's alone.
    expect(/\.model-tiles-figure\s*\{([^}]*)\}/.exec(css)?.[1]).not.toMatch(/font/)
  })
})
