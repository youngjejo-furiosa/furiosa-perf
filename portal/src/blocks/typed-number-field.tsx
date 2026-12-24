// A kit NumberField that says on which address its value was typed (slice 4 task 13 for rack power; the follow-up of
// 14 Dec for the SLO and the server power fields). The kit's NumberField keeps what is typed until the field is left,
// also across a Back (as Codex 18 found for the formula's fields), so a late blur would write the typed value onto the
// entry Back reached. The address of the last keystroke goes with the value, and the page writes it only there. A
// step by the field's buttons is not typed: no address goes with it, and it is written as it is.
//
// A figure typed that equals the one shown is a figure given (Codex on layout task 5): the reader's own 6.5, not the default
// or another card's. The kit reports only a change, so that one is reported here, when the kit commits it: on Enter, and
// when the field is left.
import { NumberField, type NumberFieldProps } from '@furiosa-ai/ui-kit/components'
import { useRef } from 'react'

// Text as the kit's field reads it: the language's own decimal and group marks ("6,5" in German, "1,000" in English), a lone
// group mark not before three digits taken for a decimal one ("2,0" in English is 2), a unit dropped. NaN where it is no
// figure. ui-kit-gap: NumberField doesn't say when what was typed is the figure shown, nor export its parser
// (`createParser`); the tests hold this to the installed kit's.
export function figureOf(text: string, locale?: string, options?: Intl.NumberFormatOptions): number {
  const parts = new Intl.NumberFormat(locale, { ...options, useGrouping: true }).formatToParts(-11111.1)
  const group = parts.find((p) => p.type === 'group')?.value
  const decimal = parts.find((p) => p.type === 'decimal')?.value ?? '.'
  const plain = (part: string) => {
    const pieces = group ? part.split(group) : [part]
    const lone = pieces.length === 2 && !/\s/.test(group as string) && !part.includes(decimal) && !/^\d{3}(?!\d)/.test(pieces[1] as string)
    return pieces
      .join(lone ? decimal : '')
      .replace(/\s/g, '')
      .replaceAll(decimal, '.')
      .replace(/[^0-9.-]/g, '')
  }
  const raw = text.trim().replace(/\u2212/g, '-')
  // An "e" between digits is an exponent; two of them, or anything but digits after one, is no figure.
  const at = [...raw.matchAll(/\d[^\da-zA-Z]*[eE](?:[^\da-zA-Z]*[eE])*(?=[^\da-zA-Z]*\d)/g)].map((m) => m.index + 1)
  if (at.length > 1) return Number.NaN
  let figure = plain(raw)
  if (at.length) {
    const exponent = /^[eE]([+-]?)(\d+)(.*)$/s.exec(raw.slice(at[0]))
    if (!exponent || /[0-9.-]/.test(plain(exponent[3] as string))) return Number.NaN
    figure = `${plain(raw.slice(0, at[0]))}e${exponent[1] === '-' ? '-' : ''}${exponent[2]}`
  }
  return /^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/.test(figure) && Number.isFinite(Number(figure)) ? Number(figure) : Number.NaN
}

// Whether what was typed is the figure shown, typed again: a figure given, which the kit doesn't report.
export const typedAgain = (text: string, value: number | null, typedAt: string | undefined, locale?: string, options?: Intl.NumberFormatOptions): typedAt is string =>
  typedAt !== undefined && value !== null && figureOf(text, locale, options) === value

// Whether a key gives the figure typed: Enter, but not one an input method takes to end a word, as the kit tells it.
export const givesFigure = (event: Pick<React.KeyboardEvent, 'key' | 'defaultPrevented' | 'nativeEvent'>): boolean =>
  event.key === 'Enter' && !event.defaultPrevented && !event.nativeEvent.isComposing && event.nativeEvent.keyCode !== 229

export interface TypedNumberFieldProps extends Omit<NumberFieldProps, 'onValueChange'> {
  // The address the field is drawn on (the store's, written out).
  at: string | undefined
  value: number | null
  // null: the field was emptied. typedAt: the address of the last keystroke, when the value was typed; the value may then
  // be the one shown.
  onValueChange(value: number | null, typedAt?: string): void
}

// The keystroke is heard through the input's own `onInput` (on each keystroke or paste; a step by the buttons sets the
// value without one; `onChange` says nothing where "3" is typed over "3"), so no wrapper comes between the field and its row: a horizontal Field sizes its
// control as its own child.
export function TypedNumberField({ at, value, onValueChange, onInput, onKeyDown, onBlur, ...props }: TypedNumberFieldProps): React.JSX.Element {
  const typedAt = useRef<string | undefined>(undefined)
  const same = (input: HTMLInputElement) => {
    const typed = typedAt.current
    if (!typedAgain(input.value, value, typed, props.locale, props.formatOptions)) return
    typedAt.current = undefined
    onValueChange(value, typed)
  }
  return (
    <NumberField
      {...props}
      value={value}
      // The kit commits on Enter after this, and on leaving before `onBlur`; a figure it does report leaves none pending.
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (!givesFigure(event)) return
        same(event.currentTarget)
        // Text that is no figure is dropped by the kit and the figure shown comes back: once Enter is done nothing typed is
        // pending, so leaving the field later doesn't take that figure for a typed one.
        queueMicrotask(() => {
          typedAt.current = undefined
        })
      }}
      onInput={(event) => {
        typedAt.current = at
        onInput?.(event)
      }}
      // The kit commits what was typed when the field is left, then calls this. Text that is no figure commits without
      // `onValueChange`, so the typed address would stay and drop a later step by the buttons on another address (slice 5
      // task 10, Codex code review 1). Once left, nothing typed is pending.
      onBlur={(event) => {
        same(event.currentTarget)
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
