/*
 * The control column beside a page's main view, in layout B2 (designer, 14 Dec; plan L5-L7). It began as a copy of the
 * kit's pattern `dist/patterns/panel-sections.tsx` (+ `panel-sections.css`) at @furiosa-ai/ui-kit 0.1.0. A copied
 * pattern does not update with the kit: compare it with the kit's copy when the kit is updated.
 *
 * Still the kit's pattern:
 *   - The column is a `ScrollArea` with a `label`. A side panel of sections is the thing that scrolls, and a
 *     ScrollArea gives that region a name and a keyboard stop once it overflows. It takes its height from the box it
 *     is put in (SidePage's column); give that box none and the column is simply as tall as its groups.
 *   - Each group's fields sit in a `FieldGroup`: it spaces them, so no field needs a margin.
 *   - The area's label is the `label` prop; the titles are level-2 headings (on a portal page they come straight under
 *     the page's level-1 title).
 *
 * No longer the pattern's:
 *   - Each group is a card, the kit's default `Card` (surface-muted, one step above the page, with its hairline), its
 *     title in the card's head (`Heading size="subhead"`, 16 px), its fields in the card's content. The cards are
 *     32 px apart; the area has no fill, border or padding of its own (control-groups.css). The pattern draws one
 *     panel of sections with a rule between them: here there is no `Separator` and no `Accordion`.
 *   - A group's fields are 24 px apart, not the kit's 16 (control-groups-fields; designer, 14 Dec: "more space in
 *     between items"); label to control stays the kit's 8, title to first field the card's 16. `ControlStack` is the
 *     same spacing for a stack inside a group.
 *   - Only one group folds (designer, 12 Dec: "Control column: only Power and cost folds"). The pattern folds every
 *     section in an `Accordion type="multiple"`. Here the plain groups (`groups`) are always open, with nothing to
 *     fold and no caret; the one folded group (`folded`) comes last, as the kit's `Collapsible` in its card, closed
 *     unless the page opens it (`open`, `onOpenChange`). Its trigger is the card's title row inside a level-2 heading
 *     (16 px, the normal colour, the kit's caret at the row's end), so the title stays in the page's outline (Codex
 *     #18 on the B2 plan). Two `ui-kit-gap`s (control-groups.css): the card's 24 px padding set by hand, since the
 *     `Collapsible` sits between the card and its parts; the trigger's width, type and caret place.
 *   - `summary`: while closed, one quiet line under the title (the card's description), outside the button, which
 *     describes the trigger (`aria-describedby`), so the button's name stays the title. Not drawn while open.
 *   - `folded` is optional (slice 5 task 2, D99): a page with no group that folds gives only plain groups, and no
 *     Collapsible is drawn. `open` and `onOpenChange` are then optional too; a folded group given without them starts
 *     closed. RNGD vs GPU folds its server power here (slice 5 task 7: Explorer's fold, one shared part), for the metrics
 *     that divide by it; its fields are named by the trigger, whose id it gives (`triggerId`).
 *   - The cards give up a classic scroll bar's room from their own side padding (L7; control-groups.css).
 *   - The sample sections and the "Reset / Apply" button pair are gone: no group of the portal ends in actions yet.
 */
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  FieldGroup,
  Heading,
  ScrollArea,
} from '@furiosa-ai/ui-kit/components'
import { useId, useState, type ReactNode } from 'react'
import './control-groups.css'

export interface ControlGroup {
  id: string
  title: string
  children: ReactNode
}

export interface FoldedGroup extends ControlGroup {
  // One line of values, shown under the title while the group is closed.
  summary: ReactNode
  // The trigger's id, for a group whose fields the trigger names (RNGD vs GPU's server power, slice 5 task 7). None:
  // the trigger has no id of the portal's (Explorer's Power and cost).
  triggerId?: string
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

// A stack inside a group (layout B2, L5): its fields at the group's own 24 px. A class given is added, for a stack that
// also sets something of its own (Compare's count rows line their labels up).
export function ControlStack({ className, children }: { className?: string; children: ReactNode }): React.JSX.Element {
  return <FieldGroup className={className ? `control-groups-fields ${className}` : 'control-groups-fields'}>{children}</FieldGroup>
}

export function ControlGroups({ label, groups, folded, open = false, onOpenChange }: ControlGroupsProps): React.JSX.Element {
  return (
    <ScrollArea className="control-groups" label={label}>
      <div className="control-groups-body">
        {groups.map((g) => (
          <Card key={g.id} className="control-groups-card">
            <CardHeader>
              <CardTitle>
                <Heading className="control-groups-heading" level={2} size="subhead">
                  {g.title}
                </Heading>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ControlStack>{g.children}</ControlStack>
            </CardContent>
          </Card>
        ))}
        {folded !== undefined && <Fold group={folded} open={open} onOpenChange={onOpenChange} />}
      </div>
    </ScrollArea>
  )
}

function Fold({ group, open, onOpenChange }: { group: FoldedGroup; open: boolean; onOpenChange?(open: boolean): void }) {
  const summaryId = useId()
  return (
    <Card className="control-groups-card control-groups-fold">
      <Collapsible open={open} onOpenChange={(next) => onOpenChange?.(next)}>
        <CardHeader>
          <CardTitle>
            <Heading className="control-groups-heading" level={2} size="subhead">
              <CollapsibleTrigger className="control-groups-trigger" id={group.triggerId} aria-describedby={open ? undefined : summaryId}>
                {group.title}
              </CollapsibleTrigger>
            </Heading>
          </CardTitle>
          {!open && (
            <CardDescription id={summaryId} className="control-groups-summary">
              {group.summary}
            </CardDescription>
          )}
        </CardHeader>
        <CollapsibleContent>
          <ControlStack>{group.children}</ControlStack>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  )
}
