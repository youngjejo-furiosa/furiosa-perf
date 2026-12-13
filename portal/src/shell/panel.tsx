import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle, Heading } from '@furiosa-ai/ui-kit/components'
import type { ReactNode } from 'react'

export interface PanelProps {
  title: string
  // A muted line under the title; several lines, each its own CardDescription.
  description?: ReactNode | readonly ReactNode[]
  // A control at the right of the head, such as a button.
  action?: ReactNode
  children: ReactNode
}

// One titled block of a page: a plain card whose title is a level-2 heading. CardTitle is a <div>, so the heading
// goes inside it, at the card-title size.
export function Panel({ title, description, action, children }: PanelProps): React.JSX.Element {
  return (
    <Card variant="plain">
      <CardHeader>
        <CardTitle>
          <Heading level={2} size="card-title">
            {title}
          </Heading>
        </CardTitle>
        {Array.isArray(description)
          ? description.map((line, i) => <CardDescription key={i}>{line}</CardDescription>)
          : description !== undefined && <CardDescription>{description}</CardDescription>}
        {action !== undefined && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}
