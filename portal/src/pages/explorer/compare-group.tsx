// Explorer's second control group, Compare (structure doc, COMPARE; decisions Q4 and Q2; D20, D21; layout B2, L8): the
// three views as one vertical switch, then the chosen view's settings, always in the same place under it: under
// "vs RTX PRO 6000" the two count shortcuts and one count row per side; under "Across releases" the RNGD row alone, as
// the count carries over; under "Pick runs…" the run list (run-list.tsx; slice 3 task 7), which the page hands in. Then
// the text-only run on Image + text. The whole group is one stack at the column's 24 px.
//
// The switch is the kit's ToggleGroup, single, vertical, full width, outline (L8): joined rows, one line each (the
// views' second lines are dropped), the chosen one filled as every chip row of the column. A single ToggleGroup is a
// radio group of radios, with one tab stop. Two things it does not do as a radio group does, which the portal does
// here (Codex #2 and #3 on the B2 plan): its arrows move focus without choosing, so the switch's own key handler
// chooses the view an arrow moves to (all four, wrapping); and it sends "" when the chosen row is pressed again, which
// is refused, as is any value that is no view. The kit's RadioGroup chooses on the arrows itself, but draws either
// circles beside labels or a segmented track, not joined rows (B2 task 5's report). It draws a resolved CompareModel
// and reports clicks as the kit sends them; ExplorerPage turns them into the address (shown.ts viewPatch, compare.ts
// shortcutPatch and countPatch).
import { ToggleGroup, ToggleGroupItem } from '@furiosa-ai/ui-kit/components'
import { Fragment, type KeyboardEvent, type ReactNode } from 'react'
import { ChipRow } from '../../blocks/chip-row'
import { ControlStack } from '../../shell'
import type { CompareModel, CountRow, Side } from '../../domain/explorer/compare'
import { VIEWS, type ViewId } from '../../domain/explorer/state'
import './compare-group.css'

// Each view's words on the switch, one line each (L8: the second lines are dropped).
export const VIEW_ROWS: Readonly<Record<ViewId, { title: string }>> = {
  vs: { title: 'vs RTX PRO 6000' },
  releases: { title: 'Across releases' },
  runs: { title: 'Pick runs…' },
}

// The view an arrow key moves to from `from`: Down and Right the next, Up and Left the one before, wrapping round, as
// a radio group's arrows do. Any other key: none.
export function viewByArrow(key: string, from: ViewId): ViewId | undefined {
  const step = key === 'ArrowDown' || key === 'ArrowRight' ? 1 : key === 'ArrowUp' || key === 'ArrowLeft' ? -1 : 0
  if (step === 0) return undefined
  return VIEWS[(VIEWS.indexOf(from) + step + VIEWS.length) % VIEWS.length]
}

// ui-kit-gap: a single ToggleGroup whose arrows choose, as a radio group's do (kit ask K48). The kit's
// group moves focus on the four arrows and chooses only on a click, Enter or Space. This runs first (the kit calls a
// consumer onKeyDown before its own) and takes the key, as the kit takes the keys it acts on: it focuses the row the
// arrow moves to and reports that view. A chord, or a key mid IME composition, is left to the kit.
function chooseOnArrow(view: ViewId, onView: (view: ViewId) => void) {
  return (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return
    const at = (event.target as HTMLElement).closest?.<HTMLElement>('[data-slot="toggle-group-item"]')?.dataset.value
    const next = viewByArrow(event.key, VIEWS.find((v) => v === at) ?? view)
    if (next === undefined) return
    event.preventDefault()
    event.stopPropagation()
    event.currentTarget.querySelector<HTMLElement>(`[data-value="${next}"]`)?.focus()
    if (next !== view) onView(next)
  }
}

const SHORTCUT_CHIPS = [
  { value: 'same', label: 'Same count' },
  { value: 'best', label: 'Best count by TPS per kW' },
]

export interface CompareGroupProps {
  view: ViewId
  // Undefined where there is nothing to compare (no model or shape): the views alone.
  compare: CompareModel | undefined
  onView(view: ViewId): void
  // As the chip row sends it: "same", "best", or "" when the active shortcut is clicked again (Codex 17).
  onShortcut(clicked: string): void
  onCount(side: Side, clicked: string): void
  // Under "Pick runs…" while it is the view: the run list (D40).
  runList?: ReactNode
  // After the views, in the group: the text-only run on Image + text (text-only-run.tsx; chart controls placement,
  // option A, 14 Dec).
  after?: ReactNode
}

// One side's count row: every count of the task, those the side lacks disabled; the reason, then why the count drawn
// is not the one asked, each on its own line under the row, describing it. A press on the count shown is reported too
// (countPatch: a pick like any other).
function CountChips({ row, onCount }: { row: CountRow; onCount: CompareGroupProps['onCount'] }) {
  const lines = [row.reason, row.note].filter((x): x is string => x !== undefined)
  return (
    <ChipRow
      label={row.label}
      reportShown
      orientation="horizontal"
      options={row.chips.map((c) => ({ value: String(c.n), label: `×${c.n}`, disabled: !c.available }))}
      value={row.picked === undefined ? '' : String(row.picked)}
      note={lines.length ? lines.map((l, i) => (
        <Fragment key={l}>
          {i > 0 && <br />}
          {l}
        </Fragment>
      )) : undefined}
      onChange={(clicked) => onCount(row.side, clicked)}
    />
  )
}

export function CompareGroup({ view, compare, onView, onShortcut, onCount, runList, after }: CompareGroupProps): React.JSX.Element {
  const settings = (() => {
    if (view === 'runs') return runList ?? null
    if (compare === undefined) return null
    const [rngd, rtx] = compare.rows
    if (view === 'vs')
      return (
        <ControlStack className="compare-group-counts">
          <ChipRow
            allowNone
            label="Device counts"
            options={SHORTCUT_CHIPS}
            value={compare.shortcut === 'hand' ? '' : compare.shortcut}
            onChange={onShortcut}
          />
          <CountChips row={rngd} onCount={onCount} />
          <CountChips row={rtx} onCount={onCount} />
        </ControlStack>
      )
    return (
      <ControlStack className="compare-group-counts">
        <CountChips row={rngd} onCount={onCount} />
      </ControlStack>
    )
  })()
  return (
    <ControlStack className="compare-group">
      <ToggleGroup
        aria-label="View"
        className="compare-group-views"
        fullWidth
        orientation="vertical"
        type="single"
        value={view}
        variant="outline"
        onKeyDown={chooseOnArrow(view, onView)}
        onValueChange={(next: string) => {
          // ui-kit-gap: a single ToggleGroup that always keeps one row chosen (kit ask K48, with the arrows
          // above). The kit sends "" when the chosen row is pressed again: refused here, so the view and its settings
          // (Pick runs…' ticks and reference) stay as they are, and nothing is written.
          const v = VIEWS.find((x) => x === next)
          if (v !== undefined) onView(v)
        }}
      >
        {VIEWS.map((v) => (
          <ToggleGroupItem key={v} value={v}>
            {VIEW_ROWS[v].title}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {settings !== null && <div className="compare-group-settings">{settings}</div>}
      {after}
    </ControlStack>
  )
}
