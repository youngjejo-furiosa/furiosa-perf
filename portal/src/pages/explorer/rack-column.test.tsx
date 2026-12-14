import type { BarChartProps } from '@furiosa-ai/ui-kit/components'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RACK_LINKS, rackDrawn, rackLink, rackRun, type RackLink } from '../../domain/explorer-rack.testing'
import { buildRack, rackFacts, toBarSeries, type RackModel } from '../../domain/explorer/rack'
import type { ShownRuns } from '../../domain/explorer/shown'
import { serverPower } from '../../domain/server-power'
import { RackColumn } from './rack-column'
import { joinUnits } from '../../domain/format'

// The rack column (D59, D60; slice 4 task 5): a level-3 heading, the rack line and the multiple in words, the kit's
// BarChart in rows given what toBarSeries makes, the note; the sentence in place of the bars when there is none; the
// bars written on the column's own wrapper (D80).

const kit = vi.hoisted(() => ({ props: [] as BarChartProps[] }))
vi.mock('@furiosa-ai/ui-kit/components', async (importOriginal) => {
  const real = await importOriginal<typeof import('@furiosa-ai/ui-kit/components')>()
  return {
    ...real,
    BarChart: (props: BarChartProps) => {
      kit.props.push(props)
      return createElement(real.BarChart, props)
    },
  }
})
beforeEach(() => {
  kit.props = []
})

function rackOf(l: RackLink): RackModel {
  const drawn = rackDrawn(l)
  const runs = drawn.map((d) => d.run)
  const shown: ShownRuns = {
    view: runs.length === 2 ? 'vs' : 'runs',
    runs,
    lead: l.lead ? rackRun(l.lead) : undefined,
    against: l.against ? rackRun(l.against) : undefined,
    reference: undefined,
    toLoad: [],
    textOnly: [],
    pending: false,
  }
  return buildRack(shown, drawn, l.slo, l.rackKw, { serverPower: serverPower(l.settings), scale: 'measured' })
}
const unescape = (s: string) => s.replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
const plain = (s: string) => unescape(s.replace(/<[^>]+>/g, ''))
const blob = (html: string) => JSON.parse(unescape(/data-rack="([^"]*)"/.exec(html)?.[1] ?? 'null'))

describe('RackColumn', () => {
  it('the heading (level 3), the rack line, the multiple in words, the bars, the note, in that order', () => {
    const rack = rackOf(rackLink('the default pair'))
    const html = renderToStaticMarkup(<RackColumn rack={rack} />)
    const h3 = /<h3\b[^>]*>(.*?)<\/h3>/.exec(html)?.[1]
    // Each number and its unit joined on the screen (B2 task 6).
    expect(plain(h3 ?? '')).toBe('Users per rack at 20\u202Ftok/s per user')
    const lines = [...html.matchAll(/data-rack-line=""[^>]*>([^<]*)</g)].map((m) => unescape(m[1] ?? ''))
    expect(lines).toEqual(rack.lines.map(joinUnits))
    expect(lines[0]).toBe('15\u202FkW rack, filled with whole 8-card servers')
    const order = ['<h3', 'data-rack-line', 'data-slot="bar-chart"', 'data-rack-note'].map((k) => html.indexOf(k))
    expect(order.every((n, i) => n >= 0 && (i === 0 || n > (order[i - 1] as number)))).toBe(true)
    expect(plain(/data-rack-note=""[^>]*>(.*?)<\/p>/.exec(html)?.[1] ?? '')).toBe(joinUnits(rack.note))
    // The section is named by its heading.
    const id = /<h3\b[^>]*id="([^"]+)"/.exec(html)?.[1]
    expect(html).toMatch(new RegExp(`^<section [^>]*aria-labelledby="${id}"`))
  })
  it('the kit is given toBarSeries in rows, the old page\'s number format with "≥ " before a bound', () => {
    for (const l of RACK_LINKS) {
      kit.props = []
      const rack = rackOf(l)
      renderToStaticMarkup(<RackColumn rack={rack} />)
      if (rack.empty !== undefined) {
        expect(kit.props, l.name).toHaveLength(0)
        continue
      }
      const p = kit.props.at(-1) as BarChartProps
      const want = toBarSeries(rack)
      expect(p.orientation, l.name).toBe('horizontal')
      expect(p.palette).toBe('coloured')
      expect(p.series, l.name).toEqual(want.series)
      expect(p.hideValues).toBe(want.hideValues)
      expect(rack.bars.map((b) => p.formatValue?.(b.users)), l.name).toEqual(rack.bars.map((b) => want.formatValue(b.users)))
    }
    const bound = rackOf(rackLink('a "≥" bar'))
    renderToStaticMarkup(<RackColumn rack={bound} />)
    expect(kit.props.at(-1)?.formatValue?.(640)).toBe('≥ 640')
  })
  it('the blob on the column\'s wrapper is rackFacts, unrounded (D80)', () => {
    for (const part of ['the default pair', 'a "≥" bar', 'with kw_other=4']) {
      const rack = rackOf(rackLink(part))
      expect(blob(renderToStaticMarkup(<RackColumn rack={rack} />)), part).toEqual(rackFacts(rack))
    }
  })
  it('nothing to draw: the sentence in place of the bars; loading: the kit\'s placeholder, not the sentence', () => {
    const rack = rackOf(rackLink('no server power (MI300X)'))
    const none = { ...rack, bars: [], empty: 'No run here has both a server power and a result at 20 tok/s per user.' }
    const html = renderToStaticMarkup(<RackColumn rack={none} />)
    expect(kit.props).toHaveLength(0)
    expect(plain(/data-rack-empty=""[^>]*>(.*?)<\/p>/.exec(html)?.[1] ?? '')).toBe(joinUnits(none.empty))
    kit.props = []
    const loading = renderToStaticMarkup(<RackColumn rack={none} loading />)
    expect(loading).not.toMatch(/data-rack-empty/)
    expect(kit.props.at(-1)?.loading).toBe(true)
  })
  it('busy while a tick loads, with the bars already in', () => {
    const html = renderToStaticMarkup(<RackColumn rack={rackOf(rackLink('the default pair'))} refreshing />)
    expect(html).toMatch(/^<section [^>]*aria-busy="true"/)
  })
})
