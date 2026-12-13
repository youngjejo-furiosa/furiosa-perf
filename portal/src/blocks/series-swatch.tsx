// A run's key: a short line in the colour the chart gives its line, beside the text that names the run (D24). It sits
// in the Batches column headers (task 9) and the run list (slice 3). Deleted with its browser check when the kit's
// series key arrives (K1).
import type { SeriesIdentity } from '../domain/explorer/series'
import { swatchColor } from '../domain/explorer/series'
import './series-swatch.css'

export function SeriesSwatch({ identity }: { identity: SeriesIdentity }): React.JSX.Element {
  // ui-kit-gap: series key (K1). The colour is a --ui-color-chart-* token, chosen by swatchColor, the kit's own rule
  // copied; it can only be set per element.
  return <span className="series-swatch" aria-hidden="true" style={{ backgroundColor: swatchColor(identity) }} />
}
