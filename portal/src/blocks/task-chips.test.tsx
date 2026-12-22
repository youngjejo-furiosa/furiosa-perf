import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TASKS, type TaskId } from '../domain/scenario'
import { ChipRow } from './chip-row'
import { TaskChips } from './task-chips'

// TaskChips: the Task row, lifted out of Explorer's Model and scenario group (slice 5 task 2) for RNGD vs GPU and
// Releases. A click is made by calling the onValueChange the kit's ToggleGroup was given, as chip-row.test.tsx does.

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

const ALL: readonly TaskId[] = ['text', 'image-text', 'embedding', 'rerank']
const chips = (html: string) => [...html.matchAll(/<button [^>]*role="radio"[^>]*>([^<]*)<\/button>/g)]

describe('TaskChips', () => {
  it('a chip row named "Task": one chip per task given, in order, with the tasks’ labels, the shown one pressed', () => {
    const html = renderToStaticMarkup(<TaskChips tasks={ALL} value="image-text" onChange={() => {}} />)
    expect(html).toMatch(/<label [^>]*>Task<\/label>/)
    expect(chips(html).map((m) => m[1])).toEqual(['Text', 'Image + text', 'Embedding', 'Rerank'])
    expect(chips(html).map((m) => /aria-checked="true"/.test(m[0]))).toEqual([false, true, false, false])
  })

  it('only the tasks given: a site with no Image + text runs offers no such chip', () => {
    const html = renderToStaticMarkup(<TaskChips tasks={['text', 'embedding']} value="text" onChange={() => {}} />)
    expect(chips(html).map((m) => m[1])).toEqual(['Text', 'Embedding'])
  })

  it('no task shown (a site with no runs): no chip pressed', () => {
    const html = renderToStaticMarkup(<TaskChips tasks={[]} value={undefined} onChange={() => {}} />)
    expect(chips(html)).toEqual([])
  })

  // Codex #15 on the slice 5 plan: lifting the row must not turn on a task Explorer has not rebuilt. The row knows
  // nothing of `built`: every task given can be chosen, and the page says which are not rebuilt (D13).
  it('every chip can be chosen, whatever the task list’s built flags', () => {
    const html = renderToStaticMarkup(<TaskChips tasks={ALL} value="text" onChange={() => {}} />)
    expect(chips(html).some((m) => /\sdisabled=""/.test(m[0]))).toBe(false)
  })
  // Slice 8 task 2 builds Embedding and Rerank (D151): all four built. Rewritten from "Embedding and Rerank not".
  it('the task list keeps Explorer’s built flags as they are: all four built (Embedding and Rerank in slice 8 task 2)', () => {
    expect(TASKS.map((t) => [t.id, t.built])).toEqual([
      ['text', true],
      ['image-text', true],
      ['embedding', true],
      ['rerank', true],
    ])
  })

  it('reports the task picked; pressing the pressed chip again reports nothing', () => {
    const onChange = vi.fn()
    renderToStaticMarkup(<TaskChips tasks={ALL} value="text" onChange={onChange} />)
    picks.last?.('rerank')
    picks.last?.('')
    picks.last?.('no-such-task')
    expect(onChange.mock.calls).toEqual([['rerank']])
  })

  it('draws what Explorer’s Task row drew before the lift: the same ChipRow, byte for byte', () => {
    const before = renderToStaticMarkup(
      <ChipRow
        label="Task"
        options={ALL.map((t) => ({ value: t, label: TASKS.find((x) => x.id === t)?.label ?? t }))}
        value="embedding"
        onChange={() => {}}
      />,
    )
    expect(renderToStaticMarkup(<TaskChips tasks={ALL} value="embedding" onChange={() => {}} />)).toBe(before)
  })
})
