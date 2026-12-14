/*
 * Copied from the kit's pattern `dist/patterns/panel-sections.tsx` (+ `panel-sections.css`) at @furiosa-ai/ui-kit
 * 0.1.0. A copied pattern does not update with the kit: compare it with the kit's copy when the kit is updated.
 *
 * Kept from the pattern: the `ScrollArea` with a `label`, the padding inside the area, and each section's fields in
 * one `FieldGroup`.
 *
 * Changes from the pattern, and nothing else:
 *   - The component and its classes are renamed (ControlGroups, control-groups, control-groups-body…).
 *   - Only one section folds (designer, 12 Dec: "Control column: only Power and cost folds"; the structure doc's
 *     POWER AND COST: "Folded, but its current values stay readable on the closed group"). The pattern folds every
 *     section in an `Accordion type="multiple"`. Here:
 *       - the plain sections (`groups`) are a level-2 title and their fields, always open: nothing to fold, no caret;
 *       - the one folded section (`folded`) comes last, as an `Accordion` of one item (`type="single"`,
 *         collapsible), closed unless the page opens it (`open`, `onOpenChange`). An Accordion of one rather than a
 *         `Collapsible`: the Accordion's trigger is the whole title row with its caret at the row's end, inside a
 *         heading of the level given, like the plain titles; a CollapsibleTrigger is an inline label with the caret
 *         beside it and no heading, which would need layout rules of our own on the kit's trigger.
 *   - The plain titles keep the folded row's rhythm (must-hold 8): the Accordion trigger's text (the kit's body
 *     text) and row padding, and the Accordion's strong rule above each section (`Separator tone="strong"`). An
 *     always-open title is in the foreground colour, as an open trigger is (the Heading's own colour).
 *   - The sample sections (Dimensions, Finish, Export) and their fields are now the `groups` and `folded` props:
 *     each group's id, title and fields.
 *   - The sample "Reset / Apply" button pair is gone: no group of the portal ends in actions yet.
 *   - The titles are level-2 headings: on a portal page they come straight under the page's level-1 title.
 *   - `summary`: the folded section's values, shown in its title row while it is closed, on lines under the title.
 *     The portal's own spans inside the trigger, styled by the portal's own classes.
 *   - `folded` is optional (slice 5 task 2, D99): a page with no group that folds (RNGD vs GPU) gives only plain
 *     groups, and no Accordion is drawn. `open` and `onOpenChange` are then optional too; a folded group given
 *     without them starts closed.
 *   - The area has a surface: the panel colour and a hairline (control-groups.css), as the approved chip-rows
 *     prototype draws the column, so the column reads as one block beside the main column.
 *   - The area's label is the `label` prop.
 *   - No `useId` here: this part names no field. Each field part (ChipRow, ShapePicker…) takes its own ids.
 *
 * What makes it right (the pattern's own notes):
 *   - The panel is a `ScrollArea` with a `label`. A side panel of sections is the thing that scrolls, and a
 *     ScrollArea gives that region a name and a keyboard stop. It takes its height from the box you put it in
 *     (SidePage's column); give that box none and the panel is simply as tall as its sections.
 *   - The panel's padding is INSIDE the area (`control-groups-body`), so the scrollbar sits at the panel's edge and
 *     not inside its padding. The box you put the panel in needs no padding of its own.
 *   - Each section's fields sit in a `FieldGroup`: it spaces them, so no field needs a margin.
 */
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger, FieldGroup, Heading, ScrollArea, Separator } from '@furiosa-ai/ui-kit/components'
import { useState, type ReactNode } from 'react'
import './control-groups.css'

export interface ControlGroup {
  id: string
  title: string
  children: ReactNode
}

export interface FoldedGroup extends ControlGroup {
  // Values shown in the title row while the group is closed.
  summary: ReactNode
}

export interface ControlGroupsProps {
  // The scroll area's name.
  label: string
  // The plain groups, always open, in order.
  groups: readonly ControlGroup[]
  // The one group that folds, after the others; none on a page whose groups are all plain.
  folded?: FoldedGroup
  open?: boolean
  onOpenChange?(open: boolean): void
}

// Whether the folded group is open, per page: closed at first, at every width; once the reader opens or closes it,
// that choice is kept for the visit (this module lives as long as the page is open) and not in the address (D27).
const openByPage = new Map<string, boolean>()

export function useFoldOpen(page: string): [boolean, (open: boolean) => void] {
  const [open, setOpen] = useState(() => openByPage.get(page) ?? false)
  const change = (next: boolean) => {
    openByPage.set(page, next)
    setOpen(next)
  }
  return [open, change]
}

export function ControlGroups({ label, groups, folded, open = false, onOpenChange }: ControlGroupsProps): React.JSX.Element {
  return (
    <ScrollArea className="control-groups" label={label}>
      <div className="control-groups-body">
        {groups.map((g) => (
          <section key={g.id} className="control-groups-section">
            <Separator tone="strong" />
            <Heading className="control-groups-heading" level={2} size="body">
              {g.title}
            </Heading>
            <FieldGroup>{g.children}</FieldGroup>
          </section>
        ))}
        {folded !== undefined && (
          <Accordion
            collapsible
            headingLevel={2}
            type="single"
            value={open ? folded.id : ''}
            onValueChange={(value) => onOpenChange?.(value === folded.id)}
          >
            <AccordionItem value={folded.id}>
              <AccordionTrigger>
                {open ? (
                  folded.title
                ) : (
                  <span className="control-groups-title">
                    <span>{folded.title}</span>
                    <span className="control-groups-summary">{folded.summary}</span>
                  </span>
                )}
              </AccordionTrigger>
              <AccordionContent>
                <FieldGroup>{folded.children}</FieldGroup>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        )}
      </div>
    </ScrollArea>
  )
}
