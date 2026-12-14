// Explorer's second control group, Compare (structure doc, COMPARE; decisions Q4 and Q2; D20, D21): the three views
// as boxed radio rows, the kit's own parts (`Item as="label" variant="outline"` holding a `RadioGroupItem` and an
// `ItemContent`). The count controls sit outside the rows' labels, under the view chosen: under "vs RTX PRO 6000" the
// two count shortcuts and one count row per side; under "Across releases" the RNGD row alone, as the count carries
// over; under "Pick runs…" the run list (run-list.tsx; slice 3 task 7), which the page hands in: a sibling of the
// row's label, never inside it, so a click on its words never picks the view (Codex 19). It draws a resolved
// CompareModel and reports clicks as the kit sends them; ExplorerPage turns them into the address (compare.ts
// shortcutPatch and countPatch).
import { FieldGroup, Item, ItemContent, ItemDescription, ItemTitle, RadioGroup, RadioGroupItem } from '@furiosa-ai/ui-kit/components'
import { Fragment, useId, type ReactNode } from 'react'
import { ChipRow } from '../../blocks/chip-row'
import type { CompareModel, CountRow, Side } from '../../domain/explorer/compare'
import { VIEWS, type ViewId } from '../../domain/explorer/state'
import './compare-group.css'

// Each view's title and second line (structure doc: what it draws), short enough for one line in the 20rem column.
export const VIEW_ROWS: Readonly<Record<ViewId, { title: string; line: string }>> = {
  vs: { title: 'vs RTX PRO 6000', line: 'Newest release on each side' },
  releases: { title: 'Across releases', line: 'Every RNGD release at one count' },
  runs: { title: 'Pick runs…', line: 'Runs ticked from a list' },
}

const SHORTCUT_CHIPS = [
  { value: 'same', label: 'Same count' },
  { value: 'best', label: 'Best per side · TPS/kW' },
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
// is not the one asked, each on its own line under the row, describing it.
function CountChips({ row, onCount }: { row: CountRow; onCount: CompareGroupProps['onCount'] }) {
  const lines = [row.reason, row.note].filter((x): x is string => x !== undefined)
  return (
    <ChipRow
      label={row.label}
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
  const id = useId()
  const counts = (v: ViewId) => {
    if (v !== view) return null
    if (v === 'runs') return runList ?? null
    if (compare === undefined) return null
    const [rngd, rtx] = compare.rows
    if (v === 'vs')
      return (
        <FieldGroup className="compare-group-counts">
          <ChipRow
            allowNone
            label="Device counts"
            options={SHORTCUT_CHIPS}
            value={compare.shortcut === 'hand' ? '' : compare.shortcut}
            onChange={onShortcut}
          />
          <CountChips row={rngd} onCount={onCount} />
          <CountChips row={rtx} onCount={onCount} />
        </FieldGroup>
      )
    if (v === 'releases')
      return (
        <FieldGroup className="compare-group-counts">
          <CountChips row={rngd} onCount={onCount} />
        </FieldGroup>
      )
    return null
  }
  return (
    <>
      <RadioGroup
        aria-label="View"
        className="compare-group-views"
        value={view}
        onValueChange={(next) => {
          const v = VIEWS.find((x) => x === next)
          if (v !== undefined) onView(v)
        }}
      >
        {VIEWS.map((v) => (
          <Fragment key={v}>
            <Item as="label" selected={v === view} variant="outline">
              <RadioGroupItem aria-describedby={`${id}-${v}-line`} aria-labelledby={`${id}-${v}-title`} value={v} />
              <ItemContent>
                <ItemTitle id={`${id}-${v}-title`}>{VIEW_ROWS[v].title}</ItemTitle>
                <ItemDescription id={`${id}-${v}-line`}>{VIEW_ROWS[v].line}</ItemDescription>
              </ItemContent>
            </Item>
            {counts(v)}
          </Fragment>
        ))}
      </RadioGroup>
      {after}
    </>
  )
}
