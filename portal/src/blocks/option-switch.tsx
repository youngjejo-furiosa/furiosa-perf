// One of two views of the same thing, both named and one pressed: Featured or All beside the model search, Table or Arrows
// on Releases' bar (layout plan, tasks 3 and 5). What it is for is its spoken name, not drawn.
// ui-kit-gap: a single ToggleGroup that always keeps one option chosen and whose arrows choose, as a radio group's do
// (kit ask K48; Explorer's Compare has the same stand-in). The kit sends "" when the chosen option is pressed again: it
// is reported as the option shown, since picking what is already shown counts as a pick. Of two options an arrow always
// moves to the other. A chord is left to the kit.
import { ToggleGroup, ToggleGroupItem } from '@furiosa-ai/ui-kit/components'
import type { SelectControl } from '../domain/controls'
import './option-switch.css'

const ARROWS = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft']

export interface OptionSwitchProps {
  control: Pick<SelectControl, 'key' | 'label' | 'value' | 'options'>
  onChange(value: string): void
}

export function OptionSwitch({ control: c, onChange }: OptionSwitchProps): React.JSX.Element {
  return (
    <ToggleGroup
      aria-label={c.label}
      data-control={c.key}
      type="single"
      value={c.value}
      variant="outline"
      onKeyDown={(event) => {
        if (event.ctrlKey || event.metaKey || event.altKey || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 || !ARROWS.includes(event.key)) return
        const at = (event.target as HTMLElement).closest<HTMLElement>('[data-slot="toggle-group-item"]')?.dataset.value ?? c.value
        const next = c.options.find((o) => o.value !== at)?.value
        if (next === undefined) return
        event.preventDefault()
        event.stopPropagation()
        event.currentTarget.querySelector<HTMLElement>(`[data-value="${next}"]`)?.focus()
        if (next !== c.value) onChange(next)
      }}
      onValueChange={(next: string) => onChange(next === '' ? c.value : next)}
    >
      {c.options.map((o) => (
        <ToggleGroupItem key={o.value} value={o.value}>
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

// The place of a switch that isn't drawn, as wide as the switch is: what comes after it on the bar holds still.
export function OptionSwitchRoom({ name, labels }: { name: string; labels: readonly string[] }): React.JSX.Element {
  return (
    <span aria-hidden="true" className="option-switch-none" data-not-drawn={name} inert>
      <ToggleGroup type="single" variant="outline">
        {labels.map((label) => (
          <ToggleGroupItem key={label} value={label}>
            {label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </span>
  )
}
