import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Featured, SiteIndex } from '../../data/types'
import { shapeLabel } from '../../data/shapes'
import sample from '../../data/samples/explorer-scenario.sample.json'
import { settingUse } from '../../domain/explorer/setting-use'
import { readExplorer, resolveScenario } from '../../domain/explorer/state'
import { readPooling, resolvePooling } from '../../domain/pooling/state'
import { poolRow } from './pooling-view'
import { ModelScenarioGroup } from './model-scenario-group'

// Model and scenario (structure doc, D28): Task chips, the Model combobox, Shape beside SLO. Drawn from a resolved
// scenario; it reads neither the store nor the data hooks.

const INDEX = sample.index as unknown as SiteIndex
const FEATURED = sample.featured as Featured
const UNUSED = { applies: false, reason: 'Not used here.' }
const draw = (settings: Record<string, string> = {}, use?: Parameters<typeof ModelScenarioGroup>[0]['use']) =>
  renderToStaticMarkup(
    <ModelScenarioGroup
      scenario={resolveScenario(INDEX, FEATURED, readExplorer(settings))}
      use={use ?? settingUse(resolveScenario(INDEX, FEATURED, readExplorer(settings)))}
      onTask={() => {}}
      onModel={() => {}}
      onShape={() => {}}
      onSlo={() => {}}
    />,
  )
const labelled = (html: string, label: string) => {
  const esc = label.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
  return /<label [^>]*for="([^"]+)"[^>]*>/.exec(html.slice(html.search(new RegExp(`<label [^>]*>${esc}</label>`))))?.[1]
}

describe('ModelScenarioGroup', () => {
  it('in order: Task, Model, then Shape and SLO side by side', () => {
    const html = draw()
    const at = (s: string) => html.indexOf(s)
    expect(at('>Task<')).toBeGreaterThan(-1)
    expect(at('>Task<')).toBeLessThan(at('>Model<'))
    expect(at('>Model<')).toBeLessThan(at('>Shape · ISL / OSL<'))
    expect(at('>Shape · ISL / OSL<')).toBeLessThan(at('>SLO · tok/s per user<'))
    // Shape and SLO share one two-column Grid, which starts after Model.
    expect(at('class="ui-grid"')).toBeGreaterThan(at('>Model<'))
    expect(at('class="ui-grid"')).toBeLessThan(at('>Shape · ISL / OSL<'))
    expect(html.match(/class="ui-grid"/g)?.length).toBe(1)
  })

  it('Task: one chip per task with runs, the shown one pressed, every one choosable (D13)', () => {
    const html = draw({ task: 'image-text' })
    const chips = [...html.matchAll(/<button [^>]*role="radio"[^>]*>([^<]*)<\/button>/g)]
    expect(chips.map((m) => m[1])).toEqual(['Text', 'Image + text', 'Embedding', 'Rerank'])
    expect(chips.map((m) => /aria-checked="true"/.test(m[0]))).toEqual([false, true, false, false])
    expect(chips.some((m) => /\sdisabled=""/.test(m[0]))).toBe(false)
  })

  it('Model: the combobox, labelled, showing the model shown, listing every model of the task in the decided order', () => {
    const html = draw()
    const id = labelled(html, 'Model')
    expect(html).toMatch(new RegExp(`<input [^>]*id="${id}"[^>]*value="gemma-4-31B-it-FP8-block"`))
    const scenario = resolveScenario(INDEX, FEATURED, {})
    const list = html.slice(html.indexOf('data-slot="combobox-list"'), html.indexOf('class="ui-grid"'))
    const options = [...list.matchAll(/role="option"[^>]*>([^<]+)</g)].map((m) => m[1])
    expect(options).toEqual(scenario.models.map((m) => m.label))
  })

  it('Shape: the shared ShapePicker named "Shape · ISL / OSL", the model’s shapes named by the old label helper (Codex 21)', () => {
    const html = draw({ model: 'explorer-short-shapes' })
    const scenario = resolveScenario(INDEX, FEATURED, readExplorer({ model: 'explorer-short-shapes' }))
    expect(scenario.shapes.length).toBeGreaterThan(1)
    expect(labelled(html, 'Shape · ISL / OSL')).toBeTruthy()
    expect(html).toMatch(/aria-label="Shape · ISL \/ OSL"/)
    const listed = [...html.matchAll(/role="option" aria-selected="(?:true|false)"[^>]*data-value="([^"]*)"[^>]*>([^<]*)</g)]
    expect(listed.map((m) => m[1])).toEqual(scenario.shapes)
    expect(listed.map((m) => m[2])).toEqual(scenario.shapes.map((s) => shapeLabel(s, 'text')))
  })

  it('SLO: a number field, labelled, holding the SLO (20 by default, else the asked one)', () => {
    for (const [settings, shown] of [[{}, '20'], [{ slo: '35' }, '35']] as const) {
      const html = draw(settings)
      const id = labelled(html, 'SLO · tok/s per user')
      expect(html).toMatch(new RegExp(`<input [^>]*id="${id}"[^>]*value="${shown}"|<input [^>]*value="${shown}"[^>]*id="${id}"`))
    }
  })

  // Slice 8 task 2 (D168; the designer, 22 Dec): an SLO not used by what the page draws is not drawn; one in use (Text
  // and Image + text) is. Rewritten from task 1's "marked data-unused in place".
  it('SLO not used (settingUse): not drawn, Shape alone in the row; used, drawn', () => {
    for (const settings of [{}, { task: 'image-text' }] as Record<string, string>[]) expect(draw(settings), JSON.stringify(settings)).toContain('SLO · tok/s per user')
    const html = draw({ slo: '35' }, { slo: UNUSED })
    expect(html).not.toContain('SLO · tok/s per user')
    expect(html).not.toContain('data-unused')
    expect(html).toContain('Shape · ISL / OSL')
  })
})

// Embedding and Rerank (slice 8 task 2, D153): Request and Input length in Shape's place, no SLO.
describe('ModelScenarioGroup on Embedding and Rerank', () => {
  const pooled = (settings: Record<string, string>) => {
    const s = resolvePooling(INDEX, readPooling(settings))
    if (s === undefined) throw new Error('no pooling view')
    return renderToStaticMarkup(
      <ModelScenarioGroup
        scenario={{ ...s, shapes: [], shape: undefined, slo: 20 }}
        pool={poolRow(s, () => {})}
        use={settingUse(s)}
        onTask={() => {}}
        onModel={() => {}}
        onShape={() => {}}
        onSlo={() => {}}
      />,
    )
  }
  it('in order: Task, Model, then Request and Input length side by side; no Shape, no SLO', () => {
    const html = pooled({ task: 'embedding' })
    const at = (x: string) => html.indexOf(x)
    expect(at('>Model<')).toBeLessThan(at('>Request<'))
    expect(at('>Request<')).toBeLessThan(at('>Input length<'))
    expect(html).toMatch(/class="ui-grid model-scenario-pool-row"/)
    expect(html).not.toContain('Shape · ISL / OSL')
    expect(html).not.toContain('SLO · tok/s per user')
    expect(html).toMatch(/data-control="batch"/)
    expect(html).toMatch(/data-control="len"/)
  })
  it('each select shows the one asked, in the old words; lengths as whole numbers', () => {
    const html = pooled({ task: 'embedding', len: '2048' })
    expect(html).toMatch(/data-control="batch"[^>]*>[\s\S]*?1 text \/ request/)
    expect(html).toMatch(/data-control="len"[^>]*>[\s\S]*?2048</)
  })
})
