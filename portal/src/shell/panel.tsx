import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle, Heading } from '@furiosa-ai/ui-kit/components'
import type { ReactNode } from 'react'
import { useKeptHeight } from './use-kept-height'
import '../blocks/hidden-text.css'
import './panel.css'

export interface PanelProps {
  title: string
  // The title is not drawn: the bar over the content already says what the panel shows. It stays the panel's heading for
  // assistive technology. `note` then goes on the bar (ViewBar's `end`), not here.
  titleHidden?: boolean
  // The card grows to the height its page leaves it (BandPage), and its content with it.
  fill?: boolean
  // A muted line under the title; several lines, each its own CardDescription.
  description?: ReactNode | readonly ReactNode[]
  // A control at the right of the head, such as a button.
  action?: ReactNode
  // Under the description lines, in the head: the method note (MethodNote, D98).
  note?: ReactNode
  // First in the card, above the title: the panel's view bar (ViewBar; chart controls placement, 14 Dec). No rule
  // under it: it is set apart from the head by space alone, 24 px (layout B2, L10).
  bar?: ReactNode
  // The kit's default Card, its own surface-muted fill one step above the page (layout B2, L2): Explorer's panels and
  // RNGD vs GPU's. Without it the card is the kit's plain one, on the page's colour: Run details, whose command blocks
  // are surface-muted themselves and would not show on a raised card (L4).
  raised?: boolean
  // The card's view is loading (F10, feedback round 1): the card keeps the height it had when last drawn in full, so
  // nothing under it moves while the files are on their way. On a first load there is none to keep; a failure is not
  // busy, so it lets go.
  busy?: boolean
  children: ReactNode
  // A marker the checks read on the card's content, such as data-second-card (Explorer's card under the chart).
  [data: `data-${string}`]: string | undefined
}

// One titled block of a page: a card whose title is a level-2 heading at 16 px (the kit's subhead), in both looks
// (layout B2, L4). CardTitle is a <div>, so the heading goes inside it. A chart inside draws on the card's fill: the
// kit's Card hands it on as --ui-chart-surface, so its markers' rings match with no rule here (L3).
export function Panel({ title, description, action, note, bar, titleHidden = false, fill = false, raised = false, busy = false, children, ...data }: PanelProps): React.JSX.Element {
  const kept = useKeptHeight<HTMLDivElement>(busy)
  return (
    <Card ref={kept} className={fill ? 'panel-fill' : undefined} variant={raised ? 'default' : 'plain'}>
      {bar !== undefined && <div className="panel-bar">{bar}</div>}
      {titleHidden ? (
        <Heading className="hidden-text" level={2} size="subhead">
          {title}
        </Heading>
      ) : (
        <CardHeader>
          <CardTitle>
            <Heading level={2} size="subhead">
              {title}
            </Heading>
          </CardTitle>
          {Array.isArray(description)
            ? description.map((line, i) => <CardDescription key={i}>{line}</CardDescription>)
            : description !== undefined && <CardDescription>{description}</CardDescription>}
          {note}
          {action !== undefined && <CardAction>{action}</CardAction>}
        </CardHeader>
      )}
      <CardContent className={fill ? 'panel-fill-content' : undefined} {...data}>{children}</CardContent>
    </Card>
  )
}

export interface PanelCaptionProps {
  // The caption's lines: each its own <p>, in order. A single node is one line.
  children: ReactNode | readonly ReactNode[]
  // A marker the checks read, such as data-chart-caption.
  [data: `data-${string}`]: string | undefined
}

// A quiet caption under a panel's content (layout B2, L11): the caption type, muted, 12 px above, 4 px between its
// lines. Used under the chart for what was compared and the facts of the runs (task 7).
export function PanelCaption({ children, ...data }: PanelCaptionProps): React.JSX.Element {
  const lines: readonly ReactNode[] = Array.isArray(children) ? children : [children]
  return (
    <div className="panel-caption" {...data}>
      {lines.map((line, i) => (
        <p key={i}>{line}</p>
      ))}
    </div>
  )
}
