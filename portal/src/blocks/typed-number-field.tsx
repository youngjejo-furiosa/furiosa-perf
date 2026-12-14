// A kit NumberField that says on which address its value was typed (slice 4 task 13 for rack power; the follow-up of
// 14 Dec for the SLO and the server power fields). The kit's NumberField keeps what is typed until the field is left,
// also across a Back (as Codex 18 found for the formula's fields), so a late blur would write the typed value onto the
// entry Back reached. The address of the last keystroke goes with the value, and the page writes it only there. A
// step by the field's buttons is not typed: no address goes with it, and it is written as it is.
import { NumberField, type NumberFieldProps } from '@furiosa-ai/ui-kit/components'
import { useRef } from 'react'

export interface TypedNumberFieldProps extends Omit<NumberFieldProps, 'onValueChange'> {
  // The address the field is drawn on (the store's, written out).
  at: string | undefined
  // null: the field was emptied. typedAt: the address of the last keystroke, when the value was typed.
  onValueChange(value: number | null, typedAt?: string): void
}

// The keystroke is heard through the kit's own `onChange` (the input's, on each keystroke or paste; a step by the
// buttons sets the value without one), so no wrapper comes between the field and its row: a horizontal Field sizes its
// control as its own child.
export function TypedNumberField({ at, onValueChange, onChange, onBlur, ...props }: TypedNumberFieldProps): React.JSX.Element {
  const typedAt = useRef<string | undefined>(undefined)
  return (
    <NumberField
      {...props}
      onChange={(event) => {
        typedAt.current = at
        onChange?.(event)
      }}
      // The kit commits what was typed when the field is left, then calls this. A figure retyped as it already was
      // commits without `onValueChange`, so the typed address would stay and drop a later step by the buttons on
      // another address (slice 5 task 10, Codex code review 1). Once left, nothing typed is pending.
      onBlur={(event) => {
        typedAt.current = undefined
        onBlur?.(event)
      }}
      onValueChange={(value) => {
        const typed = typedAt.current
        typedAt.current = undefined
        onValueChange(value, typed)
      }}
    />
  )
}

// The page's rule for a value from a TypedNumberField: one not typed (a step) is written; a typed one only on the
// address it was typed on.
export const typedHere = (typedAt: string | undefined, here: string): boolean => typedAt === undefined || typedAt === here
