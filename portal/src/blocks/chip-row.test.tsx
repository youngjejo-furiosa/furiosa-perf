import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ChipRow, chipValue, revealLeft, type ChipOption } from './chip-row'

// ChipRow: every chip row is the kit's ToggleGroup, single, outline (decisions.md Q2, D28). What it draws is read
// from server-rendered markup; a click is made by calling the onValueChange the kit's ToggleGroup was given.

const picks = vi.hoisted(() => ({ last: undefined as ((value: string) => void) | undefined }))
vi.mock('@furiosa-ai/ui-kit/components', async (importOriginal) => {
  const kit = await importOriginal<typeof import('@furiosa-ai/ui-kit/components')>()
  return {
    ...kit,
    ToggleGroup: (props: Parameters<typeof kit.ToggleGroup>[0]) => {
      picks.last = (props as { onValueChange?: (value: string) => void }).onValueChange
      return createElement(kit.ToggleGroup, props)
    },
  }
})
beforeEach(() => {
  picks.last = undefined
})

const TASKS: ChipOption[] = [
  { value: 'text', label: 'Text' },
  { value: 'image-text', label: 'Image + text' },
  { value: 'embedding', label: 'Embedding' },
  { value: 'rerank', label: 'Rerank', disabled: true },
]

describe('chipValue: what a chip click reports', () => {
  it('a chip that can be chosen', () => {
    expect(chipValue('image-text', TASKS, false)).toBe('image-text')
  })
  it('the pressed chip pressed again sends "": refused where one must be chosen, reported where none is allowed', () => {
    expect(chipValue('', TASKS, false)).toBeUndefined()
    expect(chipValue('', TASKS, true)).toBe('')
  })
  it('a disabled chip or a value that is not a chip is never reported', () => {
    expect(chipValue('rerank', TASKS, false)).toBeUndefined()
    expect(chipValue('nope', TASKS, true)).toBeUndefined()
  })
})

describe('ChipRow, pressed again', () => {
  it('reportShown: the pressed chip pressed again reports its own value (a pick of what is shown); without it, nothing', () => {
    const at = (props: Partial<Parameters<typeof ChipRow>[0]>) => {
      const onChange = vi.fn()
      renderToStaticMarkup(<ChipRow label="Task" options={TASKS} value="text" onChange={onChange} {...props} />)
      picks.last!('')
      return onChange.mock.calls
    }
    expect(at({ reportShown: true })).toEqual([['text']])
    expect(at({})).toEqual([])
    expect(at({ reportShown: true, value: '' })).toEqual([])
    expect(at({ reportShown: true, disabled: true })).toEqual([])
  })
})

describe('ChipRow', () => {
  const draw = (props: Partial<Parameters<typeof ChipRow>[0]> = {}) =>
    renderToStaticMarkup(<ChipRow label="Task" options={TASKS} value="text" onChange={() => {}} {...props} />)

  it('a labelled Field holding an outline, single ToggleGroup named by the label', () => {
    const html = draw()
    expect(html).toMatch(/^<div data-slot="field" class="ui-field"[^>]*data-orientation="vertical"/)
    const id = /<label [^>]*id="([^"]+)"[^>]*>Task<\/label>/.exec(html)?.[1]
    expect(id).toBeTruthy()
    expect(html).toMatch(new RegExp(`role="radiogroup"[^>]*aria-labelledby="${id}"|aria-labelledby="${id}"[^>]*role="radiogroup"`))
    expect(html).toMatch(/data-variant="outline"/)
  })

  it('one chip per option, in order, the value pressed and a disabled option disabled', () => {
    const html = draw()
    const chips = [...html.matchAll(/<button [^>]*role="radio"[^>]*>([^<]*)<\/button>/g)].map((m) => m[0])
    expect(chips.map((c) => />([^<]*)<\/button>$/.exec(c)?.[1])).toEqual(['Text', 'Image + text', 'Embedding', 'Rerank'])
    expect(chips.map((c) => /aria-checked="true"/.test(c))).toEqual([true, false, false, false])
    expect(chips.map((c) => /\sdisabled=""/.test(c))).toEqual([false, false, false, true])
  })

  it('a note under the row describes the group', () => {
    const html = draw({ note: 'No run at ×1 for this model and shape' })
    const id = /<p [^>]*id="([^"]+)"[^>]*>No run at ×1 for this model and shape<\/p>/.exec(html)?.[1]
    expect(id).toBeTruthy()
    expect(html).toMatch(new RegExp(`role="radiogroup"[^>]*aria-describedby="${id}"|aria-describedby="${id}"[^>]*role="radiogroup"`))
    expect(draw()).not.toMatch(/aria-describedby/)
  })

  it('horizontal and full width when asked', () => {
    expect(draw({ orientation: 'horizontal' })).toMatch(/^<div [^>]*data-orientation="horizontal"/)
    expect(draw({ fullWidth: true })).toMatch(/role="radiogroup"[^>]*data-full-width|data-full-width[^>]*role="radiogroup"|ui-toggle-group[^"]*full/)
  })

  // The kit lays a horizontal Field out as one row, so a note inside it would sit beside the chips as a third column.
  // The note goes under the row, as the chip-rows prototype draws it: a Field holding the horizontal row, then the note.
  it('a horizontal row with a note: the label and chips on one row, the note under it, still describing the group', () => {
    const html = draw({ orientation: 'horizontal', note: 'No run at ×1 for this model and shape' })
    expect(html).toMatch(/^<div data-slot="field" class="ui-field" data-orientation="vertical"><div data-slot="field" class="ui-field" data-orientation="horizontal">/)
    const row = html.slice(html.indexOf('data-orientation="horizontal"'))
    const rowEnd = row.indexOf('</div></div>')
    expect(row.slice(0, rowEnd)).not.toContain('No run at')
    expect(html).toMatch(/<\/div><\/div><p [^>]*>No run at ×1 for this model and shape<\/p><\/div>$/)
    const id = /<p [^>]*id="([^"]+)"/.exec(html)?.[1]
    expect(html).toMatch(new RegExp(`aria-describedby="${id}"`))
  })

  it('with scrollLabel, the chips sit in a sideways ScrollArea of that name, so a row wider than its box scrolls (K8)', () => {
    const html = draw({ scrollLabel: 'Metric chips' })
    expect(html).toMatch(/class="ui-scroll-area[^"]*"[^>]*data-orientation="horizontal"|data-orientation="horizontal"[^>]*class="ui-scroll-area/)
    const area = html.indexOf('ui-scroll-area')
    expect(area).toBeGreaterThan(-1)
    expect(area).toBeLessThan(html.indexOf('data-slot="toggle-group"'))
    // The ring's room is inside the box that scrolls (B2 task 8): the kit's viewport clips, so the chips sit in a box
    // of the row's own within it.
    expect(html).toMatch(/data-slot="scroll-area-viewport"[^>]*><div class="chip-row-ring"><div data-slot="toggle-group"/)
    // The name is the area's only while it overflows and is a tab stop, as the kit's table box; the browser checks that.
    expect(draw()).not.toContain('ui-scroll-area')
  })
  it('reports a chosen chip, and not the empty value where one must be chosen', () => {
    const onChange = vi.fn()
    draw({ onChange })
    picks.last!('embedding')
    picks.last!('')
    picks.last!('rerank')
    expect(onChange.mock.calls).toEqual([['embedding']])
    const shortcuts = vi.fn()
    draw({ onChange: shortcuts, allowNone: true })
    picks.last!('')
    expect(shortcuts.mock.calls).toEqual([['']])
  })

  // A row that does not apply (Chart options, D55): every chip disabled, the chosen one still pressed, and the note
  // saying why describes the group.
  it('disabled: every chip disabled, the value still pressed, the note describing the group; nothing is reported', () => {
    const onChange = vi.fn()
    const html = draw({ disabled: true, value: 'image-text', note: 'Does not apply', onChange })
    const chips = [...html.matchAll(/<button [^>]*role="radio"[^>]*>([^<]*)<\/button>/g)].map((m) => m[0])
    expect(chips.map((c) => /\sdisabled=""/.test(c))).toEqual([true, true, true, true])
    expect(chips.map((c) => /aria-checked="true"/.test(c))).toEqual([false, true, false, false])
    const id = /<p [^>]*id="([^"]+)"[^>]*>Does not apply<\/p>/.exec(html)?.[1]
    expect(html).toMatch(new RegExp(`aria-describedby="${id}"`))
    picks.last!('embedding')
    expect(onChange).not.toHaveBeenCalled()
  })
})

// B2 task 8: Chrome's focus() leaves a chip that shows by a single pixel at the box's edge where it is (measured on a
// plain overflow box too), so at 375 px the arrows could land on "TPOT p50" with most of it hidden. The row brings the
// focused chip whole into view, 4 px in, so its ring shows.
describe('revealLeft: where a sideways box scrolls to show its focused chip whole', () => {
  const box = { left: 49, right: 326, scrollLeft: 0 }
  it('a chip already whole in view: no scroll', () => {
    expect(revealLeft({ left: 141, right: 234 }, box, 4)).toBe(0)
    expect(revealLeft({ left: 53, right: 322 }, box, 4)).toBe(0)
  })
  it('a chip cut at the right edge, or past it: scrolled until its right edge is 4 px in', () => {
    expect(revealLeft({ left: 314, right: 398 }, box, 4)).toBe(398 - 326 + 4)
    expect(revealLeft({ left: 400, right: 458 }, { ...box, scrollLeft: 10 }, 4)).toBe(10 + 458 - 326 + 4)
  })
  it('a chip cut at the left edge: scrolled back until its left edge is 4 px in, never below 0', () => {
    expect(revealLeft({ left: 30, right: 100 }, { ...box, scrollLeft: 100 }, 4)).toBe(100 - (49 - 30) - 4)
    expect(revealLeft({ left: 40, right: 100 }, { ...box, scrollLeft: 5 }, 4)).toBe(0)
  })
  it('a chip wider than the box: its left edge first', () => {
    expect(revealLeft({ left: 300, right: 700 }, box, 4)).toBe(300 - 49 - 4)
  })
})
