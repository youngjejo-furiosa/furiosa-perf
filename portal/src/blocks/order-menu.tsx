// What a list is ranked by, as words that open the ways to rank it: "Ranked by Total" with the value underlined (layout
// plan, task 5; Releases). The line under the count keeps its height: the button is as tall as its words. The kit's radio
// items leave the menu open and report the chosen one again when it is pressed, so a pick closes the menu here, gives the
// focus back to the button, and picking what is already shown counts as a pick.
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@furiosa-ai/ui-kit/components'
import { useRef, useState } from 'react'
import type { SelectControl } from '../domain/controls'
import { useFocusHandedOn } from './focus-kept'
import './order-menu.css'

export interface OrderMenuProps {
  control: Pick<SelectControl, 'key' | 'label' | 'value' | 'options'>
  onChange(value: string): void
  // The menu goes while focus is on its button or in its list: where focus goes instead.
  onFocusLost?: (() => void) | undefined
}

export function OrderMenu({ control: c, onChange, onFocusLost }: OrderMenuProps): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const line = useRef<HTMLSpanElement>(null)
  useFocusHandedOn(line, onFocusLost)
  const shown = c.options.find((o) => o.value === c.value)?.label ?? c.value
  return (
    <span className="order-menu" ref={line}>
      {c.label}{' '}
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger caret aria-label={`${c.label} ${shown}`} className="order-menu-trigger" data-control={c.key}>
          <span className="order-menu-value">{shown}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" aria-label={c.label}>
          <DropdownMenuLabel>Rank by</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={c.value}
            onValueChange={(next: string) => {
              setOpen(false)
              line.current?.querySelector('button')?.focus({ preventScroll: true })
              onChange(next)
            }}
          >
            {c.options.map((o) => (
              <DropdownMenuRadioItem key={o.value} value={o.value}>
                {o.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  )
}
