// Models and Show on a result panel's bar (feedback round 1, F17): two questions, two controls. "Models" (Featured,
// All) as chips, drawn only with a featured list; then "Show" (Top 10, 20, 50, All models), drawn while Models is All,
// or alone with no featured list. Both write the address's `show`, with the values it always had. Show comes and goes
// after Models, so nothing before it on the bar moves. Shared by RNGD vs GPU and Releases.
import type { ReactNode } from 'react'
import type { SelectControl } from '../domain/controls'
import { showDrawn } from '../domain/show'
import { ViewBarChips, ViewBarControl } from './view-bar'

export interface ModelsAndShowProps<K extends string> {
  // The chips; none without a featured list.
  models: SelectControl<K> | undefined
  // The select; drawn unless Models is Featured.
  show: SelectControl<K>
  onChange(key: K, value: string): void
}

export function ModelsAndShow<K extends string>({ models, show, onChange }: ModelsAndShowProps<K>): React.JSX.Element {
  return (
    <>
      {models && (
        <ViewBarChips data-models-switch="" label={models.label} options={models.options} value={models.value} onChange={(v) => onChange(models.key, v)} />
      )}
      {showDrawn(models) && <ViewBarControl control={show} onChange={onChange} />}
    </>
  )
}

// The Featured line (F18) as a panel's description: the count once the result is in; while it loads under Featured, a
// blank line in its place, hidden from assistive technology, so the head does not move when the count comes. None
// otherwise: undefined, so the panel draws no description at all.
export function featuredLine(line: string | null, holding: boolean): ReactNode | undefined {
  if (line !== null) return <span data-featured-line="">{line}</span>
  if (holding)
    return (
      <span aria-hidden="true" data-featured-line="">
        {'\u00A0'}
      </span>
    )
  return undefined
}
