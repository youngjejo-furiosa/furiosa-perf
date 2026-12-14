import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle, Heading, Separator } from '@furiosa-ai/ui-kit/components'
import type { ReactNode } from 'react'

export interface PanelProps {
  title: string
  // A muted line under the title; several lines, each its own CardDescription.
  description?: ReactNode | readonly ReactNode[]
  // A control at the right of the head, such as a button.
  action?: ReactNode
  // Under the description lines, in the head: the method note (MethodNote, D98).
  note?: ReactNode
  // Above the title, first in the card, with a rule under it: the panel's view bar (ViewBar; chart controls placement,
  // option A, 14 Dec). The title, its lines and the content under the rule stay one block, which is what is exported.
  bar?: ReactNode
  children: ReactNode
}

// One titled block of a page: a plain card whose title is a level-2 heading. CardTitle is a <div>, so the heading
// goes inside it, at the card-title size.
export function Panel({ title, description, action, note, bar, children }: PanelProps): React.JSX.Element {
  return (
    <Card variant="plain">
      {bar !== undefined && (
        <>
          {bar}
          <Separator />
        </>
      )}
      <CardHeader>
        <CardTitle>
          <Heading level={2} size="card-title">
            {title}
          </Heading>
        </CardTitle>
        {Array.isArray(description)
          ? description.map((line, i) => <CardDescription key={i}>{line}</CardDescription>)
          : description !== undefined && <CardDescription>{description}</CardDescription>}
        {note}
        {action !== undefined && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}
