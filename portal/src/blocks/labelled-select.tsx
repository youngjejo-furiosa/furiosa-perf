// A select with its label inside its trigger ("Task  Text"), as wide as the longest option it can ever hold, for a band or
// a bar of settings (layout plan, task 4). Beside each other, such selects need no line of labels above them and none
// moves another when a choice changes.
//
// ui-kit-gap: K108, a label inside a Select's trigger. The label is the kit's quiet colour and never shrinks; only the
// value does. A trigger is a combobox, which takes no name from what is in it: its name is said by `aria-label`, and the
// drawn label is hidden from assistive technology, which would else read it again as part of the value.
//
// Choosing the option shown is reported like any other choice, as the kit's Select does: a reader's pick is written.
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@furiosa-ai/ui-kit/components'
import type { SelectControl } from '../domain/controls'
import './labelled-select.css'

export interface LabelledSelectProps<K extends string> {
  // `said`: the spoken name, where it says more than the label.
  control: SelectControl<K> & { said?: string | undefined }
  // Every label its options can have here, for its width; the options at hand by default.
  widest?: readonly string[]
  onChange(key: K, value: string): void
}

export function LabelledSelect<K extends string>({ control: c, widest, onChange }: LabelledSelectProps<K>): React.JSX.Element {
  const names = (widest ?? c.options.map((o) => o.label)).join('\n')
  // With nothing to choose there is no select, and its place is kept (Codex on the plan, #16).
  if (!c.options.length)
    return (
      <span aria-hidden="true" className="ui-select-trigger labelled-select labelled-select-none" data-not-drawn={c.key} data-size="default">
        <span className="labelled-select-label">{c.label}</span>
        <span className="labelled-select-value">
          <span className="labelled-select-room">{names}</span>
        </span>
        <span className="labelled-select-caret" />
      </span>
    )
  const name = c.said ?? c.label
  return (
    <Select value={c.value} onValueChange={(value) => onChange(c.key, value)}>
      <SelectTrigger aria-label={name} className="labelled-select" data-control={c.key}>
        <span aria-hidden="true" className="labelled-select-label">
          {c.label}
        </span>
        <span className="labelled-select-value">
          <SelectValue />
          <span aria-hidden="true" className="labelled-select-room">
            {names}
          </span>
        </span>
      </SelectTrigger>
      <SelectContent aria-label={name}>
        {c.options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
