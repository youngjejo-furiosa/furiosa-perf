// The list beside a chart (layout plan, task 4). Its keys, the tooltip of a cut name and the narrow select are held in a
// browser by scripts/summary-checks.mjs.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ModelPicker, type PickerRow } from './model-picker'

const rows: PickerRow[] = [
  { id: 'gemma-4-31B', model: 'gemma-4-31B', figure: { shown: '2.31×', dimmed: false }, said: 'gemma-4-31B: 2.31×' },
  { id: 'glm|8', model: 'glm', count: '×8', figure: { shown: '0.98×', dimmed: true }, said: 'glm ×8: 0.98×' },
  { id: 'mixed', model: 'mixed', said: 'mixed: no multiple' },
]
const html = renderToStaticMarkup(<ModelPicker rows={rows} picked="glm|8" label="Ranked models" onPick={() => {}} />)
const buttons = [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map((m) => ({ attrs: m[1] ?? '', text: (m[2] ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() }))

describe('ModelPicker', () => {
  it('a named group of one button per row, in the order given: the model, its count and its multiple', () => {
    expect(html).toContain('role="group" aria-label="Ranked models"')
    expect(buttons.map((b) => b.text)).toEqual(['gemma-4-31B 2.31×', 'glm ×8 0.98×', 'mixed'])
  })
  it('the spoken name is the one given, which parts the model from its figure', () => {
    expect(buttons.map((b) => /aria-label="([^"]*)"/.exec(b.attrs)?.[1])).toEqual(rows.map((r) => r.said))
  })
  it('the row picked is pressed, and the list\'s one tab stop', () => {
    expect(buttons.map((b) => /aria-pressed="(\w+)"/.exec(b.attrs)?.[1])).toEqual(['false', 'true', 'false'])
    expect(buttons.map((b) => /tabindex="(-?\d)"/.exec(b.attrs)?.[1])).toEqual(['-1', '0', '-1'])
  })
  it('a multiple below 1× is muted; a row with none draws none', () => {
    expect([...html.matchAll(/class="(model-picker-figure[^"]*)"/g)].map((m) => m[1]?.includes('dimmed'))).toEqual([false, true])
  })
})
