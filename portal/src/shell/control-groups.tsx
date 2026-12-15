/*
 * The control column beside a page's main view, in layout B2 (designer, 14 Dec; plan L5-L7). It began as a copy of the
 * kit's pattern `dist/patterns/panel-sections.tsx` (+ `panel-sections.css`) at @furiosa-ai/ui-kit 0.1.0. A copied
 * pattern does not update with the kit: compare it with the kit's copy when the kit is updated.
 *
 * Still the kit's pattern:
 *   - The column is a `ScrollArea` with a `label`. A side panel of sections is the thing that scrolls, and a
 *     ScrollArea gives that region a name and a keyboard stop once it overflows. It is the app layout's column region
 *     (regions.tsx `Region`, feedback round 1 F2): at 60rem and wider it fills the shell's row under the bar and
 *     scrolls by itself; below, it is simply as tall as its groups.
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
 *   - Nothing folds (feedback round 1, F11; designer, 15 Dec: "I don't understand why Power and Cost panel should be a
 *     dropdown"). The pattern folds every section in an `Accordion type="multiple"`; here every group is a plain card,
 *     always open, with nothing to fold and no caret: Explorer's Power and cost and RNGD vs GPU's and Releases' Server
 *     power too. (Layout B2 folded Power and cost alone, as the kit's `Collapsible` in its card, with a closed line; the
 *     round withdrew it, and kit asks K50 and K51 with it.) A column that fits its region and holds its length makes an
 *     open card cost only scrolling (the round plan, question 3).
 *   - Each card says which group it is (`data-group`, the group's id), for the checks and the parity readers.
 *   - A group may give its heading an id (`headingId`), for a group whose fields the title names (the Server power card
 *     of RNGD vs GPU and Releases, whose fields have no legend of their own).
 *   - The cards give up a classic scroll bar's room from their own side padding (L7; control-groups.css).
 *   - The sample sections and the "Reset / Apply" button pair are gone: no group of the portal ends in actions yet.
 */
import { Card, CardContent, CardHeader, CardTitle, FieldGroup, Heading } from '@furiosa-ai/ui-kit/components'
import type { ReactNode } from 'react'
import { Region } from './regions'
import './control-groups.css'

export interface ControlGroup {
  id: string
  title: string
  // The heading's id, for a group whose fields the title names (RNGD vs GPU's and Releases' Server power).
  headingId?: string
  children: ReactNode
}

export interface ControlGroupsProps {
  // The scroll area's name.
  label: string
  // The groups, each a card, always open, in order (F11: nothing folds).
  groups: readonly ControlGroup[]
}

// A stack inside a group (layout B2, L5): its fields at the group's own 24 px. A class given is added, for a stack that
// also sets something of its own (Compare's count rows line their labels up).
export function ControlStack({ className, children }: { className?: string; children: ReactNode }): React.JSX.Element {
  return <FieldGroup className={className ? `control-groups-fields ${className}` : 'control-groups-fields'}>{children}</FieldGroup>
}

export function ControlGroups({ label, groups }: ControlGroupsProps): React.JSX.Element {
  return (
    <Region name="column" label={label} className="control-groups" bodyClassName="control-groups-body portal-column-body">
      {groups.map((g) => (
        <Card key={g.id} className="control-groups-card" data-group={g.id}>
          <CardHeader>
            <CardTitle>
              <Heading className="control-groups-heading" id={g.headingId} level={2} size="subhead">
                {g.title}
              </Heading>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ControlStack>{g.children}</ControlStack>
          </CardContent>
        </Card>
      ))}
    </Region>
  )
}
