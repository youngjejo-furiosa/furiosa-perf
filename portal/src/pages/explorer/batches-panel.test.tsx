import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { batchesSloText, buildBatches } from '../../domain/explorer/batches'
import { swatchColor } from '../../domain/explorer/series'
import { link, points, run, type OldLink } from '../../domain/explorer-samples.testing'
import { CTX as R_CTX, releasesLink, rpoints, rrun } from '../../domain/explorer-releases.testing'
import { findMetric, type MetricDef } from '../../domain/metrics'
import { serverPower } from '../../domain/server-power'
import { BatchesPanel, BatchesStandIn } from './batches-panel'
import { joinUnits } from '../../domain/format'

// The Batches panel (plan task 9): it draws buildBatches' model, and nothing it shows is worked out here.

const CTX = { serverPower: serverPower({}), scale: 'measured' as const }
const HREF = (id: string) => `#run?id=${encodeURIComponent(id)}&scen=1024%2F1024`
const modelOf = (l: OldLink, y = l.y, slo = l.slo, follows = true) =>
  buildBatches(l.shown.map((id) => ({ run: run(id), points: points(id, l.shape) })), findMetric(y) as MetricDef, follows, slo, CTX)
const NOOP = { onSelect() {}, onMetric() {}, copyText: () => '' }
const draw = (l: OldLink, y?: string, slo?: number, o: { follows?: boolean; selected?: number } = {}) => {
  const model = modelOf(l, y, slo, o.follows ?? true)
  return { model, html: renderToStaticMarkup(<BatchesPanel model={model} runHref={HREF} selected={o.selected} {...NOOP} />) }
}
const unescape = (s: string) => s.replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
const plain = (s: string) => unescape(s.replace(/<[^>]+>/g, ''))
// Each body row as [batch, value cell texts], and whether a cell carries anything of a rule (there must be none).
const rows = (html: string) =>
  [...html.matchAll(/<tr[^>]*data-batch="(\d+)"[^>]*>(.*?)<\/tr>/g)].map((m) => ({
    conc: Number(m[1]),
    cells: [...(m[2] as string).matchAll(/<td\b([^>]*batches-num[^>]*)>(.*?)<\/td>/g)].map((c) => ({ text: plain(c[2] as string), rule: /slo-rule/.test(c[1] as string) })),
  }))

describe('BatchesPanel', () => {
  // Layout B2, L15: the metric chips and "Export CSV" on a bar first in the card, as the chart's (Chart controls);
  // the head is the title and the follow line.
  const cardOf = (h: string) => h.slice(h.indexOf('data-slot="card"'))
  const barOf = (h: string) => {
    const card = cardOf(h)
    return card.slice(0, card.indexOf('data-slot="card-header"'))
  }
  it('"Export CSV" at the end of the Batches bar (L15; D71): an outline button, disabled while the CSV cannot be written; none without onCsv; never in the head', () => {
    const model = modelOf(link('the default pair'))
    const button = (h: string) => /<button[^>]*>Export CSV<\/button>/.exec(h)?.[0]
    const on = renderToStaticMarkup(<BatchesPanel model={model} runHref={HREF} selected={undefined} {...NOOP} csvReady onCsv={() => {}} />)
    const off = renderToStaticMarkup(<BatchesPanel model={model} runHref={HREF} selected={undefined} {...NOOP} csvReady={false} onCsv={() => {}} />)
    expect(button(barOf(on))).toMatch(/data-variant="outline"/)
    expect(button(barOf(on))).not.toMatch(/disabled/)
    expect(button(barOf(off))).toMatch(/disabled=""/)
    // At the bar's end, after the chips and "More".
    expect(barOf(on)).toMatch(/<div class="view-bar-end"><button[^>]*>Export CSV<\/button><\/div>/)
    for (const h of [on, off]) expect(h).not.toContain('card-action')
    expect(button(renderToStaticMarkup(<BatchesPanel model={model} runHref={HREF} selected={undefined} {...NOOP} />))).toBeUndefined()
  })

  it('the bar is the card\'s first child, in its own box, one toolbar named "Batches controls": Metric, its chips, "More", then Export CSV (L15)', () => {
    const model = modelOf(link('the default pair'))
    for (const html of [
      renderToStaticMarkup(<BatchesPanel model={model} runHref={HREF} selected={undefined} {...NOOP} csvReady onCsv={() => {}} />),
      renderToStaticMarkup(<BatchesPanel model={buildBatches([], findMetric('tps_kw') as MetricDef, true, 20, CTX)} runHref={HREF} selected={undefined} {...NOOP} csvReady={false} onCsv={() => {}} />),
    ]) {
      const card = cardOf(html)
      expect(card).toMatch(/^data-slot="card" class="ui-card" [^>]*><div class="panel-bar"><div [^>]*role="toolbar"/)
      const bar = barOf(html)
      expect(bar.match(/role="toolbar"/g)).toHaveLength(1)
      expect(bar).toMatch(/role="toolbar"[^>]*aria-label="Batches controls"|aria-label="Batches controls"[^>]*role="toolbar"/)
      const along = [...bar.matchAll(/<label [^>]*>([^<]+)<\/label>|data-slot="toggle-group-item"[^>]*>([^<]+)<|data-slot="dropdown-menu-trigger"[^>]*>([^<]+)<|<button[^>]*>(Export CSV)<\/button>/g)].map((m) => m[1] ?? m[2] ?? m[3] ?? m[4])
      expect(along).toEqual(['Metric', 'TPS per kW', 'Output TPS', 'TTFT p50', 'TPOT p50', 'Power', 'More', 'Export CSV'])
      // No rule in the bar or the head.
      expect(card.slice(0, card.indexOf('data-slot="card-content"'))).not.toMatch(/data-slot="separator"|<hr\b/)
      // Nothing of the bar is left in the card's content.
      expect(card.slice(card.indexOf('data-slot="card-content"'))).not.toMatch(/data-slot="toggle-group-item"|Export CSV|batches-more/)
    }
  })

  it('the table fills its card; the Batch column is the narrow one and starts on the title\'s edge (L15): its head and every row\'s head carry its class', () => {
    const { model, html } = draw(link('the default pair'))
    expect(html).toMatch(/<table [^>]*class="ui-table batches-table"/)
    expect(html).toMatch(/<th [^>]*class="ui-table-head batches-batch"[^>]*>Batch<\/th>/)
    expect([...html.matchAll(/<th [^>]*class="ui-table-head batches-batch"[^>]*scope="row"|<th [^>]*scope="row"[^>]*class="ui-table-head batches-batch"/g)]).toHaveLength(model.rows.length)
  })

  it('a column head per run: a swatch in its line’s colour, its name as a link to the run, backend and version', () => {
    const l = link('the default pair')
    const { model, html } = draw(l)
    const heads = [...html.matchAll(/<th\b[^>]*data-run="([^"]+)"[^>]*>(.*?)<\/th>/g)]
    expect(heads.map((h) => h[1])).toEqual(model.columns.map((c) => c.runId))
    heads.forEach((h, i) => {
      const c = model.columns[i]!
      expect(h[2]).toContain(`background-color:${swatchColor(c.identity)}`)
      expect(unescape(h[2] as string)).toContain(`href="${HREF(c.runId)}"`)
      expect(plain(h[2] as string)).toBe(`${c.title}${c.sub}`)
    })
    // Two swatches, one per run: none is missing (Codex 23).
    expect(html.match(/class="series-swatch"/g)?.length).toBe(2)
  })

  it('each head\'s link has a name of its own: the run, then the line under it (slice 3 task 11, Codex #5)', () => {
    // Five releases are five "RNGD ×4" links; a screen reader listing links must tell them apart. The name starts with
    // the visible words, so a reader who says "RNGD ×4" still reaches it (label in name).
    const runs = releasesLink('five releases').expected.runs.map(rrun)
    const model = buildBatches(runs.map((r) => ({ run: r, points: rpoints(r.id, '1024/1024') })), findMetric('tps_kw') as MetricDef, true, 20, R_CTX)
    const html = renderToStaticMarkup(<BatchesPanel model={model} runHref={HREF} selected={undefined} {...NOOP} />)
    const names = [...html.matchAll(/<th\b[^>]*data-run="[^"]+"[^>]*>.*?<a\b([^>]*)>([^<]*)<\/a>/g)].map((m) => {
      const label = /aria-label="([^"]*)"/.exec(m[1] as string)?.[1]
      return unescape(label ?? (m[2] as string))
    })
    expect(names).toEqual(model.columns.map((c) => `${c.title} · ${c.sub}`))
    expect(new Set(names).size).toBe(5)
    names.forEach((n, i) => expect(n.startsWith(model.columns[i]!.title)).toBe(true))
  })

  it('the cells: values as the model has them, "—" where a run lacks the batch, "failed" where it failed', () => {
    const l = link('Same count where ×4 has a plain and a layout run')
    const { model, html } = draw(l)
    expect(rows(html).map((r) => [r.conc, r.cells.map((c) => c.text)])).toEqual(
      model.rows.map((r) => [r.conc, r.cells.map((c) => (c.kind === 'none' ? '—' : c.kind === 'failed' ? 'failed' : c.text))]),
    )
    const failed = draw(link('RTX ×4 has a failed batch with a reason'))
    expect(rows(failed.html).find((r) => r.conc === 64)?.cells[1]?.text).toBe('failed')
    expect(plain(failed.html)).toContain('RTX PRO 6000 ×4 failed at b64: more than 5% of requests failed.')
  })

  it('the SLO is text only under the table: no rule in any cell and no key (designer, 12 Dec), and the line names each pair', () => {
    for (const [l, slo] of [[link('SLO 81.4'), undefined], [link('the default pair'), undefined], [link('RTX ×2 has one OK batch, exactly at the SLO'), undefined], [link('the default pair'), 500]] as const) {
      const { model, html } = draw(l, undefined, slo)
      expect(rows(html).flatMap((r) => r.cells.filter((c) => c.rule))).toEqual([])
      expect(html).not.toMatch(/slo-rule|rule-key/)
      // Drawn with each number and its unit joined (B2 task 6).
      expect(plain(/<p[^>]*data-batches-slo[^>]*>(.*?)<\/p>/.exec(html)?.[1] ?? '')).toBe(joinUnits(batchesSloText(model)))
    }
    expect(batchesSloText(draw(link('SLO 81.4')).model)).toBe('SLO 81.4 tok/s per user: RNGD ×8 between b4 and b8 · RTX PRO 6000 ×2 between b1 and b2')
  })

  it('no failure line when nothing failed', () => {
    expect(draw(link('the default pair')).html).not.toContain('data-batches-failed')
  })

  it('with no run drawn, no empty table', () => {
    const model = buildBatches([], findMetric('tps_kw') as MetricDef, true, 20, CTX)
    const html = renderToStaticMarkup(<BatchesPanel model={model} runHref={HREF} selected={undefined} {...NOOP} />)
    expect(html).not.toContain('<table')
    expect(plain(html)).toContain('No run to show.')
  })

  it('the table is named for its metric, and so is the box it scrolls in', () => {
    const { html } = draw(link('the default pair'))
    expect(html).toMatch(/<table [^>]*aria-label="Batches · TPS per kW"/)
  })
})

describe('BatchesPanel: the metric chips, "more" and the follow line', () => {
  const chips = (html: string) =>
    [...html.matchAll(/<button[^>]*data-slot="toggle-group-item"[^>]*aria-checked="(true|false)"[^>]*>([^<]*)</g)].map((m) => [m[2], m[1] === 'true'])
  const more = (html: string) => /<button[^>]*data-slot="dropdown-menu-trigger"[^>]*>(.*?)<\/button>/.exec(html)
  it('five chips in a group named Metric, the table’s metric pressed; then the "more" menu’s button', () => {
    const { html } = draw(link('the default pair'))
    expect(html).toMatch(/<label[^>]*>Metric<\/label>/)
    expect(chips(html)).toEqual([['TPS per kW', true], ['Output TPS', false], ['TTFT p50', false], ['TPOT p50', false], ['Power', false]])
    expect(plain(more(html)?.[1] ?? '')).toBe('More')
    expect(more(html)?.[0]).not.toContain('data-active')
  })
  it('the "more" menu has a name of its own, whatever its button reads (Codex, task 11)', () => {
    for (const html of [draw(link('the default pair')).html, draw(link('the default pair'), 'ttft99', 20, { follows: false }).html])
      expect(html).toMatch(/<div[^>]*role="menu"[^>]*aria-label="More metrics"|<div[^>]*aria-label="More metrics"[^>]*role="menu"/)
  })
  it('a "more" metric: no chip pressed, the menu’s button names it and looks pressed', () => {
    const { html } = draw(link('the default pair'), 'ttft99', 20, { follows: false })
    expect(chips(html).filter(([, on]) => on)).toEqual([])
    expect(plain(more(html)?.[1] ?? '')).toBe('TTFT p99')
    expect(more(html)?.[0]).toContain('data-active')
  })
  it('the follow line while the table follows the chart; none once a metric is picked', () => {
    expect(plain(draw(link('the default pair')).html)).toContain('Follows the chart’s Y axis until you pick a metric.')
    expect(plain(draw(link('the default pair'), 'out', 20, { follows: false }).html)).not.toContain('Follows the chart')
  })
  it('the follow line is the card\'s description, under the title, while the table follows the chart (L15); none once a metric is picked', () => {
    const desc = (h: string) => [...h.matchAll(/data-slot="card-description"[^>]*>(.*?)<\/div>/g)].map((m) => plain(m[1] as string))
    expect(desc(draw(link('the default pair')).html)).toEqual(['Follows the chart’s Y axis until you pick a metric.'])
    expect(desc(draw(link('the default pair'), 'out', 20, { follows: false }).html)).toEqual([])
    // Said once: not also under the chips.
    expect(plain(draw(link('the default pair')).html).match(/Follows the chart/g)).toHaveLength(1)
  })
})

describe('BatchesPanel: row selection and "copy all metrics"', () => {
  const batchButtons = (html: string) => [...html.matchAll(/<th[^>]*scope="row"[^>]*>\s*<button[^>]*aria-pressed="(true|false)"[^>]*>(b\d+)<\/button>/g)].map((m) => [m[2], m[1] === 'true'])
  it('a button in each batch cell, so a row can be chosen from the keyboard; none pressed and no copy with nothing selected', () => {
    const { model, html } = draw(link('the default pair'))
    expect(batchButtons(html)).toEqual(model.rows.map((r) => [`b${r.conc}`, false]))
    expect(html).not.toContain('aria-selected')
    expect(plain(html)).not.toContain('Copy all metrics')
  })
  it('the selected row is the kit’s selected row, its button pressed, and holds "copy all metrics"', () => {
    const { html } = draw(link('the default pair'), undefined, undefined, { selected: 32 })
    expect(batchButtons(html).filter(([, on]) => on)).toEqual([['b32', true]])
    const row = /<tr[^>]*data-batch="32"[^>]*>.*?<\/tr>/.exec(html)?.[0] ?? ''
    expect(row).toMatch(/aria-selected="true"/)
    expect(row).toMatch(/data-state="selected"/)
    expect(plain(row)).toContain('Copy all metrics')
    expect((html.match(/Copy all metrics/g) ?? []).length).toBe(1)
  })
  it('a selected batch the table lacks selects nothing', () => {
    const { html } = draw(link('the default pair'), undefined, undefined, { selected: 3 })
    expect(html).not.toContain('aria-selected')
    expect(plain(html)).not.toContain('Copy all metrics')
  })
})

// Codex #20 on the B2 plan: the cards shown while the run files load, and when one failed, are mounted before
// BatchesPanel exists, so they get their bar from the scenario (its table metric, whether it follows Y, its scale).
describe('BatchesStandIn: the Batches card while the files load or a file failed (L15, Codex #20)', () => {
  const ids = (h: string) => h.replace(/_r_[0-9a-z]+_/g, 'ID')
  const barOf = (h: string) => {
    const card = h.slice(h.indexOf('data-slot="card"'))
    return card.slice(0, card.indexOf('data-slot="card-header"'))
  }
  const standIn = (metric: string, follows: boolean, o: { onCsv?: () => void; metrics?: readonly MetricDef[] } = {}) =>
    renderToStaticMarkup(
      <BatchesStandIn metric={findMetric(metric) as MetricDef} follows={follows} scale="measured" metrics={o.metrics} onMetric={() => {}} onCsv={o.onCsv}>
        <p>Waiting</p>
      </BatchesStandIn>,
    )
  it('loading: the very bar the drawn card has for the same metric, Export CSV disabled; the follow line; its content as given', () => {
    for (const [metric, follows] of [['tps_kw', true], ['out', false], ['ttft99', false]] as const) {
      const drawn = renderToStaticMarkup(<BatchesPanel model={modelOf(link('the default pair'), metric, 20, follows)} runHref={HREF} selected={undefined} {...NOOP} csvReady={false} onCsv={() => {}} />)
      const html = standIn(metric, follows, { onCsv: () => {} })
      expect(ids(barOf(html)), metric).toBe(ids(barOf(drawn)))
      expect(barOf(html)).toMatch(/<button[^>]*disabled=""[^>]*>Export CSV<\/button>/)
      expect(plain(html).includes('Follows the chart’s Y axis until you pick a metric.'), metric).toBe(follows)
      expect(html).toContain('<p>Waiting</p>')
      expect(html).not.toContain('<table')
      expect(html).toMatch(/<h2[^>]*>Batches<\/h2>/)
      expect(html).toMatch(/data-variant="default"/)
    }
  })
  it('a custom Y: the "More" button names the custom metric, pressed, as the drawn card does', () => {
    const custom: MetricDef = { ...(findMetric('out') as MetricDef), id: 'custom', label: 'Cost per token', chip: false }
    const metrics = [...(['tps_kw', 'out', 'ttft50', 'tpot50', 'power', 'ttft99'] as const).map((id) => findMetric(id) as MetricDef), custom]
    const html = renderToStaticMarkup(
      <BatchesStandIn metric={custom} follows scale="measured" metrics={metrics} onMetric={() => {}} onCsv={() => {}}>
        {null}
      </BatchesStandIn>,
    )
    const more = /<button [^>]*class="[^"]*batches-more[^"]*"[^>]*>(.*?)<\/button>/.exec(html)
    expect(more?.[1]?.replace(/<[^>]+>/g, '')).toBe('Cost per token')
    expect(more?.[0]).toContain('data-active')
  })
  it('a failed file: the chips, and no Export CSV, as the chart\'s failed card keeps its bar without Export', () => {
    const html = standIn('tps_kw', true)
    expect(barOf(html)).toMatch(/aria-label="Batches controls"/)
    expect(barOf(html)).toMatch(/data-slot="toggle-group-item"[^>]*aria-checked="true"[^>]*>TPS per kW</)
    expect(html).not.toContain('Export CSV')
  })
})
