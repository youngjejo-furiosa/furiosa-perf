// One cell's figures, as a small table in the kit's Tooltip (slice 8 task 4, D159): the point ("ISL 512, b32, 1 text /
// request"), a column for each run headed by its swatch and name, a row for each metric with the chart's in the stronger
// weight, then a sentence for each mark. Every word comes from the caller (domain/pooling/grid.ts). A Tooltip's label is
// read as one string, so the table is hidden from assistive technology and the same facts are said run by run (`said`);
// `id`, on those sentences alone, is what the cell names as its description: a closed bubble is hidden, and a hidden
// element named as a description is read whole, its aria-hidden parts too.
// ui-kit-gap: a Tooltip with a table for its label. The kit's holds words, 288 px wide at most; the columns are laid out here.
import type { SeriesIdentity } from '../domain/explorer/series'
import { SeriesSwatch } from './series-swatch'
import './cell-tip.css'
import './hidden-text.css'

export interface CellTipFacts {
  head: string
  runs: readonly { name: string; identity: SeriesIdentity | undefined }[]
  rows: readonly { id: string; label: string; values: readonly string[]; strong: boolean }[]
  notes: readonly string[]
  said: string
}

export function CellTipTable({ tip, id }: { tip: CellTipFacts; id: string }): React.JSX.Element {
  return (
    <span className="cell-tip">
      <span aria-hidden="true" className="cell-tip-seen">
        <span className="cell-tip-head">{tip.head}</span>
        <span className="cell-tip-table" data-runs={tip.runs.length}>
          <span className="cell-tip-row">
            <span />
            {tip.runs.map((r, i) => (
              <span className="cell-tip-run" key={i}>
                {r.identity && <SeriesSwatch identity={r.identity} />}
                <span>{r.name}</span>
              </span>
            ))}
          </span>
          {tip.rows.map((row) => (
            <span className="cell-tip-row" data-strong={row.strong ? '' : undefined} data-tip-row={row.id} key={row.id}>
              <span className="cell-tip-label">{row.label}</span>
              {row.values.map((v, i) => (
                <span className="cell-tip-value" key={i}>
                  {v}
                </span>
              ))}
            </span>
          ))}
        </span>
        {tip.notes.map((note) => (
          <span className="cell-tip-note" key={note}>
            {note}
          </span>
        ))}
      </span>
      <span className="hidden-text" id={id}>
        {tip.said}
      </span>
    </span>
  )
}
