import { Combobox, type ComboboxItem } from '@furiosa-ai/ui-kit/components'
import { useEffect, useRef, useState } from 'react'

export interface ModelComboboxProps {
  // The input's id, which the Field's label points at.
  id: string
  items: ComboboxItem[]
  value: string | undefined
  onValueChange(value: string): void
}

// The open list: every model while the field still shows the chosen one (or is empty), so opening it shows the whole
// list with the chosen model ticked; once the reader types, the models whose name holds the text, any case, in the
// list's order (the kit's own match).
export function modelFilter(chosenLabel: string): (items: ComboboxItem[], query: string) => ComboboxItem[] {
  return (items, query) => {
    if (query === '' || query === chosenLabel) return items
    const needle = query.toLowerCase()
    return items.filter((item) => item.label.toLowerCase().includes(needle))
  }
}

// ui-kit-gap: a combobox that shows its chosen value. The kit's Combobox keeps its text apart from its value: left to
// itself the field is empty until something is picked, and once a pick puts the name in the field, reopening the list
// shows only that one model. So the text is held here: it shows the chosen model's name, follows a value changed from
// outside (another link, Back), and goes back to the chosen name when the reader leaves the field without picking.
// The list then opens whole (modelFilter).
export function ModelCombobox({ id, items, value, onValueChange }: ModelComboboxProps): React.JSX.Element {
  const chosenLabel = items.find((i) => i.value === value)?.label ?? ''
  const [query, setQuery] = useState(chosenLabel)
  // The chosen name changed from outside: show it (React's "adjust state while rendering" pattern).
  const [shown, setShown] = useState(chosenLabel)
  if (shown !== chosenLabel) {
    setShown(chosenLabel)
    setQuery(chosenLabel)
  }
  // A pointer pressed on an option blurs the field before its click picks the option. Putting the chosen name back
  // then would redraw the list under the pointer, and the click could miss; the pick sets the name itself.
  const pressedInList = useRef(false)
  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      const list = document.getElementById(document.getElementById(id)?.getAttribute('aria-controls') ?? '')
      pressedInList.current = !!list && event.target instanceof Node && list.contains(event.target)
    }
    document.addEventListener('pointerdown', onDown, true)
    return () => document.removeEventListener('pointerdown', onDown, true)
  }, [id])
  return (
    <Combobox
      emptyMessage="No model matches"
      filter={modelFilter(chosenLabel)}
      id={id}
      inputValue={query}
      items={items}
      onBlur={() => {
        // The press is used once: forgotten here, so a later search left from the keyboard still gives way to the
        // chosen name (Codex, task 11).
        const pressed = pressedInList.current
        pressedInList.current = false
        if (!pressed) setQuery(chosenLabel)
      }}
      onInputValueChange={setQuery}
      onValueChange={onValueChange}
      value={value}
    />
  )
}
