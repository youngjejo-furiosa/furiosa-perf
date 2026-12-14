// The closed line of a server power fold (B2 task 6's call, built in B2 task 7): "RNGD 3 kW · RTX PRO 6000 6.5 kW", its
// numbers already joined to their units. Each item is a span that does not wrap, the " · " between them plain text,
// so the line breaks only between items. Its words are the line's own, for a screen reader and the readers that compare
// them. Explorer's Power and cost and RNGD vs GPU's server power both close to it (slice 5 task 7, lifted from
// pages/explorer/power-cost-group.tsx).
import { Fragment } from 'react'
import './power-line.css'

export function PowerLine({ line }: { line: string }): React.JSX.Element {
  const items = line.split(' · ')
  return (
    <>
      {items.map((item, i) => (
        <Fragment key={i}>
          {i > 0 && ' · '}
          <span className="power-line-item">{item}</span>
        </Fragment>
      ))}
    </>
  )
}
