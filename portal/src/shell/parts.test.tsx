import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PageHead } from './page-head'
import { PageEmpty, PageFailed, PageLoading } from './page-states'
import { Panel, PanelCaption } from './panel'

// Parts no page uses yet in this build: what they put in the page, read from the server-rendered markup.
describe('the shell parts', () => {
  it('Panel: a plain card whose title is a level-2 heading at 16 px inside the card title, then its content (B2 L4)', () => {
    const html = renderToStaticMarkup(
      <Panel title="Server" description="How the server was started." action={<span>act</span>}>
        body
      </Panel>,
    )
    expect(html).toMatch(/^<div data-slot="card" class="ui-card" [^>]*data-variant="plain"/)
    expect(html).toContain('<div data-slot="card-title" class="ui-card-title-part"><h2 data-slot="heading" class="ui-heading ui-text-subhead">Server</h2></div>')
    expect(html).toContain('>How the server was started.</div>')
    expect(html).toContain('<div data-slot="card-action" class="ui-card-action"><span>act</span></div>')
    expect(html).toContain('<div data-slot="card-content" class="ui-card-content">body</div>')
  })

  it('Panel raised: the kit’s default Card (its own surface-muted fill), with the same 16 px title (B2 L2, L4)', () => {
    const html = renderToStaticMarkup(
      <Panel title="Chart" raised>
        body
      </Panel>,
    )
    expect(html).toMatch(/^<div data-slot="card" class="ui-card" [^>]*data-variant="default"/)
    expect(html).not.toContain('data-variant="plain"')
    expect(html).toContain('<h2 data-slot="heading" class="ui-heading ui-text-subhead">Chart</h2>')
    // Raised or not, the same parts in the same order: only the variant differs.
    const plain = renderToStaticMarkup(<Panel title="Chart">body</Panel>)
    expect(html.replace('data-variant="default"', '')).toBe(plain.replace('data-variant="plain"', ''))
  })

  it('Panel with several description lines: one CardDescription each, in order, under the title', () => {
    const html = renderToStaticMarkup(<Panel title="Chart" description={['two', <b key="b">three</b>]}>body</Panel>)
    expect(html).toContain(
      '</h2></div><div data-slot="card-description" class="ui-card-description-part">two</div><div data-slot="card-description" class="ui-card-description-part"><b>three</b></div>',
    )
  })

  it('Panel with a bar: the bar first in the card, in its own box, then the head, with no rule between (B2 L4, L10)', () => {
    for (const raised of [false, true]) {
      const html = renderToStaticMarkup(
        <Panel title="Chart" bar={<div>BAR</div>} raised={raised}>
          body
        </Panel>,
      )
      expect(html).toMatch(/^<div data-slot="card" class="ui-card" [^>]*><div class="panel-bar"><div>BAR<\/div><\/div><div data-slot="card-header"/)
      expect(html).not.toContain('separator')
    }
    expect(renderToStaticMarkup(<Panel title="Chart">body</Panel>)).not.toContain('panel-bar')
  })

  it('PanelCaption: one <p> per line, in order, in one quiet box; a single node is one line (B2 L11)', () => {
    const two = renderToStaticMarkup(<PanelCaption>{['what was compared', <b key="b">the facts</b>]}</PanelCaption>)
    expect(two).toBe('<div class="panel-caption"><p>what was compared</p><p><b>the facts</b></p></div>')
    expect(renderToStaticMarkup(<PanelCaption>one</PanelCaption>)).toBe('<div class="panel-caption"><p>one</p></div>')
    // A marker the checks read (data-chart-caption, task 7) goes on the box.
    expect(renderToStaticMarkup(<PanelCaption data-chart-caption="">x</PanelCaption>)).toBe('<div class="panel-caption" data-chart-caption=""><p>x</p></div>')
  })

  it('Panel without a description or an action draws neither', () => {
    const html = renderToStaticMarkup(<Panel title="Server">body</Panel>)
    expect(html).not.toContain('card-description')
    expect(html).not.toContain('card-action')
  })

  it('PageHead: the actions at the right only when given, and no line when none is given', () => {
    const bare = renderToStaticMarkup(<PageHead title="Run details" />)
    expect(bare).not.toContain('page-head-description')
    expect(bare.match(/class="ui-stack"/g)).toHaveLength(2)
    const full = renderToStaticMarkup(<PageHead title="Run details" actions={<span>act</span>}>model</PageHead>)
    expect(full).toContain('<p class="page-head-description">model</p>')
    expect(full.match(/class="ui-stack"/g)).toHaveLength(3)
  })

  it('PageHead with data lines drops the sentence measure, and only then', () => {
    expect(renderToStaticMarkup(<PageHead title="Run details" data>id</PageHead>)).toContain(
      '<p class="page-head-description page-head-data">id</p>',
    )
    expect(renderToStaticMarkup(<PageHead title="Run details">line</PageHead>)).toContain('<p class="page-head-description">line</p>')
  })

  it('PageFailed words the failure as the old viewer does (common.js:325), as an alert', () => {
    const html = renderToStaticMarkup(<PageFailed message="HTTP 404 for data/index.json" />)
    expect(html).toContain('role="alert"')
    expect(html).toContain('data-variant="destructive"')
    expect(html.replace(/<!-- -->/g, '')).toContain('>Could not load the data: HTTP 404 for data/index.json</div>')
  })

  it('PageLoading: one status for assistive technology, the visible word hidden from it', () => {
    const html = renderToStaticMarkup(<PageLoading />)
    expect(html.match(/role="status"/g)).toHaveLength(1)
    expect(html).toContain('Loading the data')
    expect(html).toContain('<span aria-hidden="true">Loading…</span>')
  })

  it('PageEmpty: the title, and the line under it only when given', () => {
    expect(renderToStaticMarkup(<PageEmpty title="No run x in this site." />)).not.toContain('empty-description')
    const html = renderToStaticMarkup(<PageEmpty title="No run x in this site.">Pick another run.</PageEmpty>)
    expect(html).toContain('>No run x in this site.</div>')
    expect(html).toContain('>Pick another run.</div>')
  })
})
