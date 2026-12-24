// The Releases suite's page comparison (slice 6 task 6): the page as drawn against the old page as drawn, for one link.
// Equal pages compare equal; each listed difference is accepted only in the exact form its entry names, and a further
// change to the same fact fails; every reason a comparison writes is on the list.
import { describe, expect, it } from 'vitest'
import { addedMethod, compareReleasesPage, coverageCount, DIFFERENCES, FACT, factIdentities, REASONS } from './releases-parity.mjs'

const BOUNDS = 'A figure between two ≥ values compares the two lower bounds.'
const H = { bounds: BOUNDS, sortFixed: 'The arrows are always ordered by Total.' }
const OPTIONS = {
  dev: [['all', 'All device counts'], ['4', 'RNGD ×4']],
  task: [['text', 'Text'], ['image-text', 'Image + text']],
  scen: [['1024/1024', '1024/1024']],
  metric: [['tpkw', 'TPS per kW at SLO'], ['tps', 'Output TPS']],
  sort: [['total', 'Total'], ['latest', 'Latest release'], ['abs', 'Biggest change (±)']],
  show: [['featured', 'Featured models'], ['all', 'All models']],
}
const sel = (/** @type {string} */ key, /** @type {string} */ label, /** @type {string} */ value) => {
  const options = /** @type {string[][]} */ (OPTIONS[/** @type {keyof typeof OPTIONS} */ (key)])
  return { kind: 'select', label, key, value, selected: options.find((o) => o[0] === value)?.[1] ?? null, options: options.map(([v, l]) => ({ value: v, label: l, selected: v === value })) }
}
const HOW = 'Output tokens/s per kW. Each cell is the value on that release; the small figure is … Total = first measured → latest. The header marks … ≥: still above 20 tok/s per user at the largest batch measured.'
/** The old page's facts for the default link, as the reader gives them. @returns {any} */
function oldDefault() {
  return {
    address: '#releases',
    settings: { asked: {}, metric: 'tpkw', point: false, uses: { slo: true } },
    shown: {
      heading: 'Releases',
      status: null,
      groups: [
        { title: 'RNGD', controls: [sel('dev', 'Devices', 'all')] },
        {
          title: 'Scenario',
          controls: [
            sel('task', 'Task', 'text'),
            sel('scen', 'ISL / OSL', '1024/1024'),
            { kind: 'number', label: 'SLO · tok/s/user', key: 'slo', value: '20' },
            { kind: 'server power', title: '8-card server power · kW', line: 'RNGD 3 ✎ Edit', open: false, changed: [], fields: [{ label: 'RNGD', key: 'kw_rngd', value: '3', changed: false }] },
          ],
        },
        { title: 'View', controls: [sel('metric', 'Metric', 'tpkw'), sel('sort', 'Sort by', 'total'), sel('show', 'Show', 'featured')] },
      ],
      panel: { title: 'TPS by furiosa-llm release', caption: 'Text, 1024/1024 ISL/OSL. Every RNGD device count. ≥ = lower bound.', how: HOW, more: { text: 'Show all 13 · 8 more', value: 'all' } },
    },
    total: 13,
    shownCount: 5,
    words: {
      title: 'TPS by furiosa-llm release',
      caption: 'Text, 1024/1024 ISL/OSL. Every RNGD device count. ≥ = lower bound.',
      how: HOW,
      parts: { metricHow: 'Output tokens/s per kW.', method: ' Each cell is the value on that release; the small figure is … Total = first measured → latest. The header marks …', bound: ' ≥: still above 20 tok/s per user at the largest batch measured.' },
    },
    more: { text: 'Show all 13 · 8 more', value: 'all' },
    empty: undefined,
    // Releases task 10: one row on two releases, as the old reader gives it (rows after Show; ranked before Show).
    heads: [
      { version: '2026.2.0', short: '2.0', text: '2.0', month: '2026-07', addedLabels: [] },
      { version: '2026.4.0', short: '4.0', text: '4.0', month: '2026-11', addedLabels: ['+npu-sampling'] },
    ],
    order: { before: ['m|4'], after: ['m|4'] },
    rows: [
      {
        key: 'm|4',
        model: 'm',
        n: 4,
        nText: '×4',
        measured: ['2026.2.0', '2026.4.0'],
        cells: [
          { version: '2026.2.0', run: 'r-2.0', v: 100, ge: false, text: '100', step: null },
          { version: '2026.4.0', run: 'r-4.0', v: 150, ge: false, text: '150', step: { value: 1.5, previous: '2026.2.0', previousShort: '2.0', text: '1.50×', class: 'up' } },
        ],
        total: { value: 1.5, text: '1.50×', first: '2026.2.0', last: '2026.4.0', span: '2.0 → 4.0' },
      },
    ],
    ranked: [{ key: 'm|4', steps: [{ version: '2026.4.0', value: 1.5 }] }],
  }
}
const CAPTION_KEY = '▲ better, ▼ worse than the previous release that measured the model. furiosa-llm releases 2026.2.0, 2026.4.0.'
const TABLE_METHOD = addedMethod({ settings: { point: false } }, false)[0]
const opts = (/** @type {string} */ key) => /** @type {string[][]} */ (OPTIONS[/** @type {keyof typeof OPTIONS} */ (key)]).map(([value, label]) => ({ value, label }))
/** The new page as drawn for the default link. @returns {any} */
function newDefault() {
  const blob = {
    state: 'ready',
    body: 'table',
    view: { asked: undefined, applied: 'table', offered: true },
    controls: {
      dev: { key: 'dev', value: 'all', options: opts('dev') },
      task: { key: 'task', value: 'text', options: opts('task') },
      shape: { key: 'scen', value: '1024/1024', options: opts('scen') },
      metric: { key: 'metric', value: 'tpkw', options: opts('metric') },
      sort: { key: 'sort', value: 'total', options: opts('sort'), fixed: undefined },
      // F17: Models (chips) and Show (the counts, here All models alone, as the fixture's old select less Featured).
      models: { key: 'show', value: 'featured', options: [{ value: 'featured', label: 'Featured' }, { value: 'all', label: 'All' }] },
      show: { key: 'show', value: 'featured', options: opts('show').filter((o) => o.value !== 'featured') },
      view: { key: 'view', value: 'table', options: [{ value: 'table', label: 'Table' }, { value: 'arrows', label: 'Arrows' }] },
    },
    words: { caption: ['Text, 1024/1024 ISL/OSL. Every RNGD device count. ≥ = lower bound.', CAPTION_KEY], method: [`${HOW} ${BOUNDS}`, TABLE_METHOD] },
    // F17: no step under Featured. F18: the Featured line, counting rows.
    more: null,
    featured: '5 featured rows of 13 ranked.',
    total: 13,
    order: { sort: 'total', column: 'total', before: ['m|4'], after: ['m|4'] },
    rows: [
      {
        key: 'm|4',
        cells: [
          { version: '2026.2.0', run: 'r-2.0', v: 100, ge: false, step: null },
          { version: '2026.4.0', run: 'r-4.0', v: 150, ge: false, step: { k: 1.5, previous: '2026.2.0' } },
        ],
        total: { k: 1.5, first: '2026.2.0', last: '2026.4.0' },
      },
    ],
    arrows: { rows: [{ key: 'm|4', ticks: [] }] },
  }
  const table = {
    heads: [
      { version: '2026.2.0', seen: '2.0 Jul 2026', said: '2026.2.0' },
      { version: '2026.4.0', seen: '4.0 Nov 2026', said: '2026.4.0' },
    ],
    span: '2.0 to 4.0',
    flags: 'Flags turned on: npu-sampling in 4.0',
    counts: ['', '1 0'],
    rows: [
      {
        key: 'm|4',
        said: 'm, RNGD ×4',
        count: '×4',
        cells: [
          { version: '2026.2.0', value: '100', step: null, first: true },
          { version: '2026.4.0', value: '150', step: { change: 'up', glyph: '▲', text: '1.50×', said: '1.50×, better than 2.0' }, first: false },
        ],
        total: { change: 'up', glyph: '▲', text: '1.50×', said: '1.50×, better than 2.0', span: '2.0 to 4.0' },
        releases: null,
      },
    ],
  }
  return {
    blob,
    h1: ['Releases'],
    cards: ['RNGD', 'Scenario'],
    controls: [
      { label: 'Devices', key: 'dev', shown: 'All device counts', kind: 'select', disabled: false, described: null },
      { label: 'Task', key: null, shown: 'Text', kind: 'chips', options: ['Text', 'Image + text'] },
      { label: 'Shape · ISL / OSL', key: null, shown: '1024/1024', kind: 'select', disabled: false, described: null },
      { label: 'SLO · tok/s per user', key: null, shown: '20', kind: 'number' },
    ],
    power: { title: 'Server power', open: true, fields: [{ label: 'RNGD', value: '3' }], units: ['kW'] },
    bar: [
      { label: 'Metric', key: null, shown: 'TPS per kW at SLO', kind: 'select', disabled: false, described: null },
      { label: 'Sort by', key: null, shown: 'Total', kind: 'select', disabled: false, described: null },
      { label: 'Models', key: null, shown: 'Featured', kind: 'chips', options: ['Featured', 'All'] },
    ],
    view: { label: 'View', options: ['Table', 'Arrows'], pressed: ['Table'] },
    panel: { title: 'TPS by furiosa-llm release', description: '5 featured rows of 13 ranked.', method: [`${HOW} ${BOUNDS}`, TABLE_METHOD], caption: blob.words.caption, body: null, empty: null, view: 'table', failed: null, spinner: false, result: { kind: 'table', rows: [], text: '', table, tiles: [] } },
    more: null,
    failed: null,
  }
}
const LINK = { set: 'main', name: 'default', old: '#releases', new: '#releases', fallback: false, oldFails: false, arrows: false }
const run = (/** @type {any} */ old, /** @type {any} */ now, link = LINK) => compareReleasesPage(old, now, /** @type {any} */ (link), H)
const unexpected = (/** @type {{ found: any[] }} */ r) => r.found.filter((f) => !f.accepted)
const acceptedIds = (/** @type {{ found: any[] }} */ r) => [...new Set(r.found.filter((f) => f.accepted).map((f) => DIFFERENCES.find((d) => d.reason === f.accepted)?.id))].sort()

describe('compareReleasesPage', () => {
  it('the default: equal but for the listed differences (B2, shared names, the view switch, new sentences)', () => {
    const r = run(oldDefault(), newDefault())
    expect(unexpected(r)).toEqual([])
    expect(r.counted).toBeGreaterThan(30)
    expect(acceptedIds(r)).toEqual(['D149 (11) names', 'D149 (12) B2', 'D149 (13) sentences', 'D149 (4) view', 'F11 always open', 'F17 Models and Show', 'F17 no step under Featured', 'F18 the Featured line', 'Table A'].sort())
  })
  // Feedback round 1 task 8: the old page's way fails, and so does any other change to the three.
  for (const [name, change] of /** @type {[string, (n: any) => void][]} */ ([
    ['the old Show select under Featured', (n) => { n.bar[2] = { label: 'Show', key: null, shown: 'Featured models', kind: 'select', disabled: false, described: null }; delete n.blob.controls.models }],
    ['Show drawn under Featured beside the chips', (n) => { n.bar.push({ label: 'Show', key: null, shown: 'All models', kind: 'select', disabled: false, described: null }) }],
    ['the chips on All at a Featured address', (n) => { n.bar[2].shown = 'All' }],
    ['the old step under Featured', (n) => { n.more = 'Show all 13 · 8 more'; n.blob.more = { text: 'Show all 13 · 8 more', value: 'all' } }],
    ['"Show all models" under a Featured list that shows rows', (n) => { n.more = 'Show all models'; n.blob.more = { text: 'Show all models', value: 'all' } }],
    ['no Featured line', (n) => { n.panel.description = null }],
    ['the Featured line counting models, not rows (Codex #16)', (n) => { n.panel.description = '4 featured models of 13 ranked.' }],
    ['a value the controls write lost', (n) => { n.blob.controls.models.options = [{ value: 'all', label: 'All' }] }],
  ])) {
    it(`fails on ${name} (F17, F18)`, () => {
      const now = newDefault()
      change(now)
      expect(unexpected(run(oldDefault(), now)).length).toBeGreaterThan(0)
    })
  }
  it('under Top N: Models on All, Show on the choice, the old step, no Featured line (F17, F18)', () => {
    const old = oldDefault()
    const view = old.shown.groups[2]
    view.controls[2] = sel('show', 'Show', 'all')
    old.shownCount = 13
    old.more = null
    old.shown.panel.more = null
    const now = newDefault()
    now.blob.controls.models.value = 'all'
    now.blob.controls.show.value = 'all'
    now.bar[2].shown = 'All'
    now.bar.push({ label: 'Show', key: null, shown: 'All models', kind: 'select', disabled: false, described: null })
    now.panel.description = null
    now.blob.featured = null
    const r = run(old, now)
    expect(unexpected(r)).toEqual([])
    expect(acceptedIds(r)).not.toContain('F18 the Featured line')
    expect(acceptedIds(r)).not.toContain('F17 no step under Featured')
    const lined = structuredClone(now)
    lined.panel.description = '13 featured rows of 13 ranked.'
    expect(unexpected(run(old, lined)).length).toBeGreaterThan(0)
  })
  for (const [name, change] of /** @type {[string, (n: any) => void][]} */ ([
    ['a select showing another value', (n) => { n.bar[2].shown = 'All models' }],
    ['an option missing from the blob', (n) => { n.blob.controls.metric.options.pop() }],
    ['a label not the shared one', (n) => { n.controls[2].label = 'ISL/OSL' }],
    ['the SLO figure', (n) => { n.controls[3].shown = '25' }],
    // Feedback round 1 task 3 (F11): the card is always open, each figure in its field followed by "kW".
    ['a field not drawn (the card closed)', (n) => { n.power.open = false }],
    ['a figure without its "kW"', (n) => { n.power.units = [''] }],
    ['a field showing another figure than the old closed line', (n) => { n.power.fields = [{ label: 'RNGD', value: '4' }] }],
    ['the title', (n) => { n.panel.title = 'TPS' }],
    ['caption line one', (n) => { n.panel.caption = ['Text.', n.panel.caption[1]] }],
    ['an old method sentence dropped', (n) => { n.panel.method = ['Output tokens/s per kW.', n.panel.method[1]] }],
    ['the bounds sentence missing on an SLO metric', (n) => { n.panel.method = [HOW, n.panel.method[1]] }],
    ['the "more" words', (n) => { n.more = 'Show all 12 · 7 more' }],
    ['the caption\'s key written without the old heads\' releases', (n) => { n.panel.caption = [n.panel.caption[0], '▲ better, ▼ worse than the previous release that measured the model.'] }],
    ['the method\'s added line in other words', (n) => { n.panel.method = [n.panel.method[0], 'A figure within ±2% …'] }],
    ['a second title', (n) => { n.h1 = ['Releases', 'Releases'] }],
    ['the view switch pressed on Arrows at a table address', (n) => { n.view.pressed = ['Arrows'] }],
    ['Sort by disabled in the table', (n) => { n.bar[1].disabled = true }],
    ['a column card renamed', (n) => { n.cards = ['Devices', 'Scenario'] }],
    ['the state', (n) => { n.blob.state = 'loading' }],
    ['a spinner left in the body', (n) => { n.panel.spinner = true }],
  ])) {
    it(`fails on ${name}`, () => {
      const now = newDefault()
      change(now)
      expect(unexpected(run(oldDefault(), now)).length).toBeGreaterThan(0)
    })
  }
  it('dev=04 (D131, D149 (7)): the select shows ×4 and the caption says ×4, where the old page said "All device counts" and ×04', () => {
    const old = oldDefault()
    old.settings.asked = { dev: '04' }
    old.words.caption = old.words.caption.replace('Every RNGD device count.', 'RNGD ×04.')
    const now = newDefault()
    now.controls[0].shown = 'RNGD ×4'
    now.blob.controls.dev.value = '4'
    now.panel.caption = [now.panel.caption[0].replace('Every RNGD device count.', 'RNGD ×4.'), now.panel.caption[1]]
    const link = { ...LINK, name: 'dev 04', old: '#releases?dev=04', new: '#releases?dev=04' }
    const r = run(old, now, link)
    expect(unexpected(r)).toEqual([])
    expect(acceptedIds(r)).toContain('D149 (7) dev=04')
    // Not at an address that asks no 04: the same drawing fails there.
    expect(unexpected(run(oldDefault(), now)).length).toBeGreaterThan(0)
  })
  it('the arrows view: Sort by fixed on Total with its reason, Arrows pressed, the arrows\' sentences in place of the table\'s', () => {
    const now = newDefault()
    now.bar[1].disabled = true
    now.bar[1].described = H.sortFixed
    now.blob.view = { asked: 'arrows', applied: 'arrows', offered: true }
    now.view.pressed = ['Arrows']
    now.panel.view = 'arrows'
    const parts = oldDefault().words.parts
    now.panel.method = [`${parts.metricHow} Total = first measured → latest.${parts.bound} ${BOUNDS}`, addedMethod({ settings: { point: false } }, true)[0]]
    now.blob.words.method = now.panel.method
    now.panel.caption = [now.panel.caption[0], 'Each arrow runs from the first release that measured the model to the newest. furiosa-llm releases 2026.2.0, 2026.4.0.']
    const link = { ...LINK, name: 'arrows {arrows}', new: '#releases?view=arrows', arrows: true }
    expect(unexpected(run(oldDefault(), now, link))).toEqual([])
    // Without its reason, or not fixed, it fails.
    const bare = structuredClone(now)
    bare.bar[1].described = null
    expect(unexpected(run(oldDefault(), bare, link)).length).toBeGreaterThan(0)
    const free = structuredClone(now)
    free.bar[1].disabled = false
    expect(unexpected(run(oldDefault(), free, link)).length).toBeGreaterThan(0)
  })
  it('a per-batch metric: no view switch, and none expected', () => {
    const old = oldDefault()
    old.settings = { ...old.settings, metric: 'tps', point: true, uses: { slo: false } }
    const scenario = old.shown.groups[1]
    if (scenario) scenario.controls = scenario.controls.filter((/** @type {any} */ c) => c.kind !== 'number' && c.kind !== 'server power')
    const view = old.shown.groups[2]?.controls[0]
    if (view) Object.assign(view, sel('metric', 'Metric', 'tps'))
    old.words.how = old.words.how.replace(/ ≥:.*$/, '')
    const now = newDefault()
    now.controls = now.controls.slice(0, 3)
    now.power = null
    now.view = null
    now.blob.controls.metric.value = 'tps'
    now.blob.view = { asked: undefined, applied: undefined, offered: false }
    now.bar[0].shown = 'Output TPS'
    now.panel.method = [old.words.how, addedMethod(old, false)[0]]
    now.blob.words.method = now.panel.method
    now.panel.view = 'per-batch'
    // No per-batch body in the old capture (no tile, no series): no caption's second line, no tile drawn.
    now.panel.caption = [now.panel.caption[0]]
    now.panel.result = { kind: 'per-batch', rows: [], text: '', table: null, tiles: [] }
    const r = run(old, now)
    expect(unexpected(r)).toEqual([])
    const switched = structuredClone(now)
    switched.view = { label: 'View', options: ['Table', 'Arrows'], pressed: ['Table'] }
    expect(unexpected(run(old, switched)).length).toBeGreaterThan(0)
  })
  it('featured hiding every ranked row (D143): the true line, accepted; the old line is not', () => {
    const old = oldDefault()
    old.shownCount = 0
    old.empty = 'No RNGD model was measured on two or more releases for this selection.'
    old.rows = []
    old.order.after = []
    const now = newDefault()
    now.panel.result = { kind: 'empty', rows: [], text: '', table: null, tiles: [] }
    now.blob.rows = []
    now.panel.empty = 'No featured model was measured on two or more releases for this selection.'
    now.panel.caption = [now.panel.caption[0]]
    now.blob.words.caption = now.panel.caption
    // F17, Codex #14: the one button "Show all models"; F18: none of the 13 rows is featured.
    now.more = 'Show all models'
    now.blob.more = { text: 'Show all models', value: 'all' }
    now.panel.description = '0 featured rows of 13 ranked.'
    const r = run(old, now)
    expect(unexpected(r)).toEqual([])
    expect(acceptedIds(r)).toContain('D149 (8) featured hides all')
    const gone = structuredClone(now)
    gone.more = null
    expect(unexpected(run(old, gone)).length).toBeGreaterThan(0)
    const same = structuredClone(now)
    same.panel.empty = 'No RNGD model was measured on two or more releases for this selection.'
    expect(unexpected(run(old, same)).length).toBeGreaterThan(0)
  })
  it('the old page failing on an inherited metric name (D149 (14)): accepted only where the new page draws TPS per kW', () => {
    const failed = { address: '#releases?metric=constructor', settings: { asked: { metric: 'constructor' } }, shown: { heading: 'Releases', status: 'Could not load the data: M.f is not a function', groups: [] }, failure: 'Could not load the data: M.f is not a function' }
    const link = { ...LINK, name: 'metric constructor {old-fails}', old: '#releases?metric=constructor', new: '#releases?metric=constructor', oldFails: true }
    const r = run(failed, newDefault(), link)
    expect(unexpected(r)).toEqual([])
    expect(acceptedIds(r)).toEqual(['D149 (14) inherited names'])
    const other = newDefault()
    other.blob.controls.metric.value = 'tps'
    expect(unexpected(run(failed, other, link)).length).toBeGreaterThan(0)
  })
  it('every reason a comparison writes is on the list, and every listed id is distinct', () => {
    const reasons = DIFFERENCES.map((d) => d.reason)
    for (const r of Object.values(REASONS)) expect(reasons).toContain(r)
    expect(new Set(DIFFERENCES.map((d) => d.id)).size).toBe(DIFFERENCES.length)
  })
})

// Releases task 10: the body against the old page, the fact-level identities, and the coverage facts.
describe('the body against the old page (Releases task 10)', () => {
  const failedFacts = (/** @type {any} */ now, old = oldDefault(), link = LINK) => unexpected(run(old, now, link)).map((f) => f.fact)
  it('a table drawn as the old page worked it out compares equal, and carries its coverage fact', () => {
    const r = run(oldDefault(), newDefault())
    expect(unexpected(r)).toEqual([])
    const cov = r.facts.find((f) => f.fact === FACT.coverage.table)
    expect(cov?.old).toEqual({ rows: 1, cells: 2, steps: 1, heads: 2, counts: 2 })
    expect(cov?.new).toEqual(cov?.old)
  })
  // Each fault fails the fact that names it (and the table's coverage is untouched by a fault in the page).
  for (const [name, fact, change] of /** @type {[string, string, (n: any) => void][]} */ ([
    ['a cell filled by another run', "the table: each cell's run, by exact id (a dash where the row lacks the release)", (n) => { n.blob.rows[0].cells[1].run = 'r-4.0-first' }],
    ['a value off in its last digits', "the table: each cell's unrounded value and its bound flag (12 significant digits)", (n) => { n.blob.rows[0].cells[1].v = 150.0001 }],
    ['a step taken against the column before', "the table: each step's unrounded multiple and the previous release it is taken against (12 significant digits)", (n) => { n.blob.rows[0].cells[1].step.previous = '2026.3.0' }],
    ['a step drawn inside the band (the band\'s edge moved)', 'the table: each step as drawn: its text, its class from the old step as written against 0.98 and 1.02, and its glyph', (n) => { n.panel.result.table.rows[0].cells[1].step = { change: 'inside', glyph: '', text: '1.50×', said: '1.50×, about the same as 2.0' } }],
    ['the spoken words naming another release', "the table: each step's spoken words, naming the previous release that measured the row", (n) => { n.panel.result.table.rows[0].cells[1].step.said = '1.50×, better than 3.0' }],
    ['Total against the column before the newest', 'the table: Total, unrounded, with its first and last release (12 significant digits)', (n) => { n.blob.rows[0].total = { k: 1.2, first: '2026.3.0', last: '2026.4.0' } }],
    ['a flag missing from the line', 'the table: the flags added, on one line', (n) => { n.panel.result.table.flags = '' }],
    ['a head as the old page drew it', 'the table: the heads: name, month and flags added; said as the full release', (n) => { n.panel.result.table.heads[1].seen = '4.0 2026-11 +npu-sampling' }],
    ['the counts made from the rows shown', "the table: each release's ▲ and ▼ counts, counted here from the old rows before Show", (n) => { n.panel.result.table.counts = ['', '0 0'] }],
    ['two rows swapped', 'the table: the rows before Show, in order (by key)', (n) => { n.blob.order.before = ['x|4', 'm|4'] }],
    ['a row said without its count', 'the table: each row header, said with its count', (n) => { n.panel.result.table.rows[0].said = 'm' }],
  ])) {
    it(`fails on ${name}, under that fact`, () => {
      const now = newDefault()
      change(now)
      expect(failedFacts(now)).toContain(fact)
    })
  }
  it('two different facts on one link: two identities beside the link\'s own, each named for its fact', () => {
    const now = newDefault()
    now.blob.rows[0].cells[1].run = 'r-other'
    now.panel.result.table.heads[1].seen = '4.0 2026-11'
    const ids = factIdentities('main', 'default', unexpected(run(oldDefault(), now)))
    expect(ids).toEqual([
      'Releases main: default',
      "Releases main: default: the table: each cell's run, by exact id (a dash where the row lacks the release)",
      'Releases main: default: the table: the heads: name, month and flags added; said as the full release',
    ])
    expect(factIdentities('main', 'default', [])).toEqual([])
  })
  it('coverage: each link carries one body\'s coverage fact; one with none or two is named; {old-fails} links are not counted', () => {
    expect(
      coverageCount([
        { link: 'a', covered: [FACT.coverage.table], oldFails: false },
        { link: 'b', covered: [FACT.coverage.arrows], oldFails: false },
        { link: 'c', covered: [], oldFails: false },
        { link: 'd', covered: [FACT.coverage.table, FACT.coverage['per-batch']], oldFails: false },
        { link: 'e', covered: [], oldFails: true },
      ]),
    ).toEqual({ table: 1, arrows: 1, 'per-batch': 0, twice: ['d'], none: ['c'] })
  })
  it('the arrows: the old Total order and each tick\'s multiple over the first, from the old values', () => {
    const old = oldDefault()
    old.rows[0].measured = ['2026.2.0', '2026.3.0', '2026.4.0']
    old.rows[0].cells.splice(1, 0, { version: '2026.3.0', run: 'r-3.0', v: 120, ge: false, text: '120', step: null })
    const now = newDefault()
    now.bar[1].disabled = true
    now.bar[1].described = H.sortFixed
    now.blob.view = { asked: 'arrows', applied: 'arrows', offered: true }
    now.view.pressed = ['Arrows']
    now.panel.view = 'arrows'
    const parts = oldDefault().words.parts
    now.panel.method = [`${parts.metricHow} Total = first measured → latest.${parts.bound} ${BOUNDS}`, addedMethod({ settings: { point: false } }, true)[0]]
    now.panel.caption = [now.panel.caption[0], 'Each arrow runs from the first release that measured the model to the newest. furiosa-llm releases 2026.2.0, 2026.4.0.']
    now.blob.arrows.rows[0].ticks = [{ version: '2026.3.0', k: 1.2 }]
    const link = { ...LINK, name: 'arrows {arrows}', new: '#releases?view=arrows', arrows: true }
    expect(failedFacts(now, old, link)).toEqual([])
    const shifted = structuredClone(now)
    shifted.blob.arrows.rows[0].ticks = [{ version: '2026.4.0', k: 1.5 }]
    expect(failedFacts(shifted, old, link)).toEqual(["the arrows: each tick's release and its multiple over the first release, from the old values (12 significant digits)"])
  })
})
