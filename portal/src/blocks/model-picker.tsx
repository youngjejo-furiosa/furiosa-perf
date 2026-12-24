// The list beside a chart (layout plan, task 4): one row per model listed, best first, its multiple at the row's end; the
// chart beside it is of the row picked. It replaces the grid of tiles where the page has the new layout.
//   - One tab stop, the row picked; Up, Down, Home and End pick the row they go to, so a reader compares models without
//     leaving the list. From the search field, Down comes here and Enter picks the first row (model-search.tsx).
//   - The list scrolls in its own box and keeps the row picked in view. The page round it never moves.
//   - A name too long for its row ends in an ellipsis and is whole in a tooltip, only then; the chart's heading beside it
//     has it whole too.
//   - The rows' spoken names part the model from its figure ("gemma-4-31B: 2.31×"), since many a name ends in a number.
//   - Below 60rem the same choice is one select above the chart.
//
// ui-kit-gap: a list that scrolls by itself and is one tab stop. The kit's ScrollArea makes its viewport a second stop
// whenever its rows overflow, though the row picked already takes the keys; so the scroll box is a plain one.
import { Item, ItemContent, ItemTitle, Tooltip } from '@furiosa-ai/ui-kit/components'
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useWide } from '../shell/use-wide'
import { LabelledSelect } from './labelled-select'
import './model-picker.css'
import './row-figure.css'

export interface PickerRow {
  // What a pick reports and what a row is found by: the model, or a model and a count.
  id: string
  model: string
  // Beside the name, where a model has a row per count (Releases): "×8".
  count?: string | undefined
  // The multiple; none where there is none. Dimmed below 1×.
  figure?: { shown: string; dimmed: boolean } | undefined
  // The row's spoken name.
  said: string
}

export interface ModelPickerProps {
  rows: readonly PickerRow[]
  picked: string
  // The list's name.
  label: string
  onPick(id: string): void
}

export function ModelPicker(props: ModelPickerProps): React.JSX.Element {
  return useWide() ? <PickerList {...props} /> : <PickerSelect {...props} />
}

function PickerSelect({ rows, picked, onPick }: ModelPickerProps): React.JSX.Element {
  const options = rows.map((r) => ({ value: r.id, label: `${r.model}${r.count ? ` ${r.count}` : ''}${r.figure ? ` (${r.figure.shown})` : ''}` }))
  return (
    <div className="model-picker-select" data-model-picker="select">
      <LabelledSelect control={{ key: 'pick', label: 'Model', value: picked, options }} onChange={(_, id) => onPick(id)} />
    </div>
  )
}

const STEP: Readonly<Record<string, (at: number, last: number) => number>> = {
  ArrowDown: (at, last) => Math.min(at + 1, last),
  ArrowUp: (at) => Math.max(at - 1, 0),
  Home: () => 0,
  End: (_, last) => last,
}

function PickerList({ rows, picked, label, onPick }: ModelPickerProps): React.JSX.Element {
  const box = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const byKey = useRef(false)
  const cut = useCutNames(list, rows)
  const at = rows.findIndex((r) => r.id === picked)
  // The row picked is in view, whoever picked it; after a key it has the focus.
  useEffect(() => {
    const row = list.current?.querySelector<HTMLElement>('[aria-pressed="true"]')
    const view = box.current
    if (!row || !view) return
    const [r, b] = [row.getBoundingClientRect(), view.getBoundingClientRect()]
    if (r.top < b.top) view.scrollTop += r.top - b.top
    else if (r.bottom > b.bottom) view.scrollTop += r.bottom - b.bottom
    if (byKey.current) row.focus({ preventScroll: true })
    byKey.current = false
  }, [picked, rows.length])
  const onKeyDown = (event: KeyboardEvent) => {
    const step = STEP[event.key]
    if (!step || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    event.preventDefault()
    const next = rows[step(at, rows.length - 1)]
    if (!next || next.id === picked) return
    byKey.current = true
    onPick(next.id)
  }
  return (
    <div ref={box} className="model-picker" data-model-picker="list">
      <div ref={list} role="group" aria-label={label} className="model-picker-rows" onKeyDown={onKeyDown}>
        {rows.map((r) => {
          const row = (
            <Item
              as="button"
              size="sm"
              aria-label={r.said}
              className="model-picker-row"
              selected={r.id === picked}
              tabIndex={r.id === picked ? 0 : -1}
              data-shown-row={r.id}
              onClick={() => onPick(r.id)}
            >
              <ItemContent className="model-picker-words">
                <ItemTitle className="model-picker-name">{r.model}</ItemTitle>
                {r.count && <span className="model-picker-count">{r.count}</span>}
                {r.figure && <span className={r.figure.dimmed ? 'model-picker-figure row-figure model-picker-figure-dimmed' : 'model-picker-figure row-figure'}>{r.figure.shown}</span>}
              </ItemContent>
            </Item>
          )
          // The kit's Tooltip is a box round its trigger: with nothing cut the same box is drawn without one, so the rows
          // keep their places.
          return cut.has(r.id) ? (
            <Tooltip key={r.id} align="start" className="model-picker-place" delay={600} label={r.model} side="top">
              {row}
            </Tooltip>
          ) : (
            <span key={r.id} className="model-picker-place">
              {row}
            </span>
          )
        })}
      </div>
    </div>
  )
}

// The rows whose name doesn't fit.
function useCutNames(list: React.RefObject<HTMLElement | null>, rows: readonly PickerRow[]): ReadonlySet<string> {
  const [cut, setCut] = useState<ReadonlySet<string>>(new Set())
  const key = rows.map((r) => r.id).join('\n')
  useLayoutEffect(() => {
    const el = list.current
    if (!el) return
    const read = () => {
      const now = [...el.querySelectorAll<HTMLElement>('[data-shown-row]')].filter((row) => {
        const name = row.querySelector<HTMLElement>('.model-picker-name')
        return name !== null && name.scrollWidth > name.clientWidth + 1
      })
      setCut(new Set(now.map((row) => row.dataset.shownRow ?? '')))
    }
    read()
    const watch = new ResizeObserver(read)
    watch.observe(el)
    return () => watch.disconnect()
  }, [list, key])
  return cut
}
