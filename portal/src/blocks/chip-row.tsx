import { useId, type ReactNode } from 'react'
import './chip-row.css'
import { Field, FieldDescription, FieldLabel, ScrollArea, ToggleGroup, ToggleGroupItem } from '@furiosa-ai/ui-kit/components'

export interface ChipOption {
  value: string
  label: string
  // A chip that cannot be chosen; say why in the row's note.
  disabled?: boolean
}

export interface ChipRowProps {
  label: string
  options: readonly ChipOption[]
  // The pressed chip; '' presses none (only where allowNone).
  value: string
  onChange(value: string): void
  // Pressing the pressed chip again reports '' (the count shortcuts); otherwise one chip always stays pressed.
  allowNone?: boolean
  // Pressing the pressed chip again reports its own value, for a row where what is shown can be picked (Compare's count
  // rows: a reader's pick of the count already drawn is kept). Without it such a press reports nothing.
  reportShown?: boolean
  // The label above the chips (vertical) or beside them (horizontal, lined up by --ui-field-label-width).
  orientation?: 'vertical' | 'horizontal'
  // The chips share the row's width equally.
  fullWidth?: boolean
  // Every chip disabled: the row does not apply (Chart options, D55). The chosen chip still shows pressed; say why in
  // the note.
  disabled?: boolean
  // The group's spoken name, where the label alone would name two groups on one page alike: it holds the label's words.
  spoken?: string
  // One line under the row, which describes the group (why a chip is disabled).
  note?: ReactNode
  // After the last chip, inside the group: the Batches "more" menu.
  trailing?: ReactNode
  // The chips sit in a sideways ScrollArea of this name: a row the kit cannot wrap (K8) that may be wider than its box,
  // such as Batches' six at 375 px, scrolls in place of widening the page.
  scrollLabel?: string
}

// What a click reports, or undefined for nothing. A single ToggleGroup sends '' when its pressed chip is pressed
// again: refused where a value must stay chosen. A disabled chip, or a value that is no chip, is never reported.
export function chipValue(next: string, options: readonly ChipOption[], allowNone: boolean): string | undefined {
  if (next === '') return allowNone ? '' : undefined
  const option = options.find((o) => o.value === next)
  return option === undefined || option.disabled ? undefined : next
}

// Where a sideways box scrolls (its scrollLeft) to show a focused chip whole, `gap` px in from its edge so the ring
// shows (B2 task 8). Chrome's focus() scrolls only a child that is out of view altogether: one showing by a pixel at
// the edge stays cut (measured on a plain overflow box too). Rects are the page's, as getBoundingClientRect gives them.
export function revealLeft(
  chip: { left: number; right: number },
  box: { left: number; right: number; scrollLeft: number },
  gap: number,
): number {
  if (chip.left < box.left + gap || chip.right - chip.left > box.right - box.left - 2 * gap)
    return Math.max(0, box.scrollLeft - (box.left + gap - chip.left))
  if (chip.right > box.right - gap) return box.scrollLeft + chip.right - (box.right - gap)
  return box.scrollLeft
}

// A chip, or "More", taking focus inside the row's sideways box: brought whole into view (revealLeft), with the room
// the row keeps for the ring (chip-row-ring, chip-row.css) as the gap.
function revealFocused(event: React.FocusEvent<HTMLElement>) {
  const root = event.currentTarget
  const viewport = root.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]')
  const chip = event.target
  if (!viewport || chip === viewport || !viewport.contains(chip)) return
  const ring = root.querySelector('.chip-row-ring')
  const gap = ring ? Number.parseFloat(getComputedStyle(ring).paddingBlockStart) || 0 : 0
  const b = viewport.getBoundingClientRect()
  const next = revealLeft(chip.getBoundingClientRect(), { left: b.left, right: b.right, scrollLeft: viewport.scrollLeft }, gap)
  if (next !== viewport.scrollLeft) viewport.scrollLeft = next
}

// Every chip row of the portal (decisions.md Q2, D28): the kit's ToggleGroup, single, outline, in a Field whose
// label names the group. The row does not wrap: the Task row runs about 8px into the column's padding (kit ask K8,
// the decided stopgap is to leave it).
export function ChipRow({
  label,
  options,
  value,
  onChange,
  allowNone = false,
  reportShown = false,
  orientation = 'vertical',
  fullWidth = false,
  disabled = false,
  spoken,
  note,
  trailing,
  scrollLabel,
}: ChipRowProps): React.JSX.Element {
  const id = useId()
  const labelId = `${id}-label`
  const noteId = `${id}-note`
  const head = <FieldLabel id={labelId}>{label}</FieldLabel>
  const group = (
    <ToggleGroup
      aria-describedby={note === undefined ? undefined : noteId}
      aria-label={spoken}
      aria-labelledby={spoken === undefined ? labelId : undefined}
      disabled={disabled}
      fullWidth={fullWidth}
      type="single"
      value={value}
      variant="outline"
      onValueChange={(next) => {
        if (disabled) return
        const chosen = chipValue(next === '' && reportShown ? value : next, options, allowNone)
        if (chosen !== undefined) onChange(chosen)
      }}
    >
      {options.map((o) => (
        <ToggleGroupItem key={o.value} disabled={o.disabled} value={o.value}>
          {o.label}
        </ToggleGroupItem>
      ))}
      {trailing}
    </ToggleGroup>
  )
  const chips =
    scrollLabel === undefined ? (
      group
    ) : (
      // ui-kit-gap: a sideways ScrollArea that brings a focused child whole into view (revealFocused; kit ask K53).
      <ScrollArea orientation="horizontal" label={scrollLabel} className="chip-row-scroll" onFocus={revealFocused}>
        <div className="chip-row-ring">{group}</div>
      </ScrollArea>
    )
  const description = note === undefined ? null : <FieldDescription id={noteId}>{note}</FieldDescription>
  // A horizontal Field is one row, so a note in it would be a third column: it goes under the row, as the chip-rows
  // prototype draws the count rows.
  if (orientation === 'horizontal' && description !== null)
    return (
      <Field>
        <Field orientation="horizontal">
          {head}
          {chips}
        </Field>
        {description}
      </Field>
    )
  return (
    <Field orientation={orientation}>
      {head}
      {chips}
      {description}
    </Field>
  )
}
