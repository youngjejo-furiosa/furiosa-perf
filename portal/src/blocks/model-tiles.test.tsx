import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ModelTiles } from './model-tiles'

// RNGD vs GPU's model tiles (D96; slice 5 task 8; Codex #23): a kit Grid of kit Item buttons, one per ranked model
// shown, each with the model's name and its comparison line; the picked one drawn selected and said pressed.

const TILES = [
  { model: 'a', line: 'RNGD ×8 · RTX PRO 6000 ×2 (×8 not measured) · vLLM 0.12.0 · 3.00×', pressed: false },
  { model: 'b', line: 'RNGD ×8 · RTX PRO 6000 ×2 · vLLM 0.12.0 · 2.47× faster', pressed: true },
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
      expect(b[2]).toContain(`>${TILES[i]?.model}<`)
      expect(b[2]).toContain(`>${TILES[i]?.line}<`)
    }
  })
  it('the picked tile is selected and pressed; the others are not pressed (Codex #23)', () => {
    expect(buttons.map((b) => /aria-pressed="(true|false)"/.exec(b[1] ?? '')?.[1])).toEqual(['false', 'true'])
    expect(buttons.map((b) => /data-selected="true"/.test(b[1] ?? ''))).toEqual([false, true])
  })
  it('each tile is marked with its model as a row shown, so focus can be sent to one after "more" (portal-orch, task 8)', () => {
    expect(buttons.map((b) => /data-shown-row="([^"]*)"/.exec(b[1] ?? '')?.[1])).toEqual(['a', 'b'])
  })
})
