// The Releases suite's page comparison (slice 6 task 6): the page as drawn against the old page as drawn, for one link.
// Equal pages compare equal; each listed difference is accepted only in the exact form its entry names, and a further
// change to the same fact fails; every reason a comparison writes is on the list.
import { describe, expect, it } from 'vitest'
import { compareReleasesPage, DIFFERENCES, REASONS } from './releases-parity.mjs'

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
  }
}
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
    words: { caption: ['Text, 1024/1024 ISL/OSL. Every RNGD device count. ≥ = lower bound.', '▲ better, ▼ worse than the previous release that measured the model.'], method: [`${HOW} ${BOUNDS}`, 'A figure within ±2% …'] },
    // F17: no step under Featured. F18: the Featured line, counting rows.
    more: null,
    featured: '5 featured rows of 13 ranked.',
    total: 13,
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
    panel: { title: 'TPS by furiosa-llm release', description: '5 featured rows of 13 ranked.', method: [`${HOW} ${BOUNDS}`, 'A figure within ±2% …'], caption: blob.words.caption, body: '13 rows ranked.', empty: null, view: 'table', failed: null, spinner: false },
    more: null,
    failed: null,
  }
}
const LINK = { set: 'main', name: 'default', old: '#releases', new: '#releases', fallback: false, oldFails: false, arrows: false }
const run = (/** @type {any} */ old, /** @type {any} */ now, link = LINK) => compareReleasesPage(old, now, /** @type {any} */ (link), H)
const unexpected = (/** @type {{ found: any[] }} */ r) => r.found.filter((f) => !f.accepted)
const acceptedIds = (/** @type {{ found: any[] }} */ r) => [...new Set(r.found.filter((f) => f.accepted).map((f) => DIFFERENCES.find((d) => d.reason === f.accepted)?.id))].sort()

describe('compareReleasesPage', () => {
  it('the default: equal but for the listed differences (B2, shared names, the view switch, new sentences, the body line)', () => {
    const r = run(oldDefault(), newDefault())
    expect(unexpected(r)).toEqual([])
    expect(r.counted).toBeGreaterThan(30)
    expect(acceptedIds(r)).toEqual(['D149 (11) names', 'D149 (12) B2', 'D149 (13) sentences', 'D149 (4) view', 'F11 always open', 'T6 body line', 'F17 Models and Show', 'F17 no step under Featured', 'F18 the Featured line'].sort())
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
    ['the body line counting the rows shown', (n) => { n.panel.body = '5 rows ranked.' }],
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
    now.panel.method = [`${parts.metricHow} Total = first measured → latest.${parts.bound} ${BOUNDS}`, 'Each arrow runs …']
    now.blob.words.method = now.panel.method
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
    now.panel.method = [old.words.how, 'Tiles follow Sort by; …']
    now.blob.words.method = now.panel.method
    now.panel.view = 'per-batch'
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
    const now = newDefault()
    now.panel.body = null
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
