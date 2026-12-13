import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { batchesSloText, buildBatches } from '../../domain/explorer/batches'
import { swatchColor } from '../../domain/explorer/series'
import { link, points, run, type OldLink } from '../../domain/explorer-samples.testing'
import { CTX as R_CTX, releasesLink, rpoints, rrun } from '../../domain/explorer-releases.testing'
import { findMetric, type MetricDef } from '../../domain/metrics'
import { serverPower } from '../../domain/server-power'
import { BatchesPanel } from './batches-panel'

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
  it('"Export CSV" in the head (D71; task 11): an outline button, disabled while the CSV cannot be written; none without onCsv', () => {
    const model = modelOf(link('the default pair'))
    const button = (h: string) => /<button[^>]*>Export CSV<\/button>/.exec(h)?.[0]
    const on = button(renderToStaticMarkup(<BatchesPanel model={model} runHref={HREF} selected={undefined} {...NOOP} csvReady onCsv={() => {}} />))
    const off = button(renderToStaticMarkup(<BatchesPanel model={model} runHref={HREF} selected={undefined} {...NOOP} csvReady={false} onCsv={() => {}} />))
    expect(on).toMatch(/data-variant="outline"/)
    expect(on).not.toMatch(/disabled/)
    expect(off).toMatch(/disabled=""/)
    expect(button(renderToStaticMarkup(<BatchesPanel model={model} runHref={HREF} selected={undefined} {...NOOP} />))).toBeUndefined()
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
      expect(plain(/<p[^>]*data-batches-slo[^>]*>(.*?)<\/p>/.exec(html)?.[1] ?? '')).toBe(batchesSloText(model))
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
  it('the title has no description line any more: the chips name the metric', () => {
    expect(draw(link('the default pair')).html).not.toContain('card-description')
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
