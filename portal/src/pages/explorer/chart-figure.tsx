// The chart panel's figure (D59): the curve, and, while the rack chart is on, the rack column beside it. Two columns
// where the figure is at least 59rem wide (60rem before layout B2's 352 px column), the two columns equal (chart-figure.css says why); narrower, the rack
// column goes under the curve. The width read is the figure's own (a container query), not the window's, since
// the control column takes part of the window. Pure layout: what each column holds comes from its own part.
import type { ReactNode } from 'react'
import './chart-figure.css'

export interface ChartFigureProps {
  // The curve (the kit's ParetoChart and its blob).
  children: ReactNode
  // The rack column, while the rack chart is on.
  rack?: ReactNode
}

export function ChartFigure({ children, rack }: ChartFigureProps): React.JSX.Element {
  return (
    <div className="chart-figure">
      <div className="chart-figure-grid" data-rack-on={rack === undefined ? undefined : ''}>
        <div className="chart-figure-curve">{children}</div>
        {rack}
      </div>
    </div>
  )
}
