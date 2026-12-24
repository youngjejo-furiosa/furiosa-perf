/// <reference lib="dom" />
// Two rules RNGD vs GPU and Releases share, checked the same way on both (summary-checks and releases-checks, parts
// `focus` and `typed`; Codex on layout task 5).
//
//   focus   run files held, focus put on a control of the search row or on "Ranked by", then the files land and that
//           control goes: focus is on the search field where it is still drawn, else on Metric, never lost to the page.
//           Focus anywhere else, or on nothing, stays as it was, and so does focus on a control that stays
//   typed   a figure typed that equals the one shown is written, by Enter, by Tab and by a click away; a field only passed
//           through, one left with text that is no number, and one left after a Back write nothing; nor does an Enter an
//           input method takes; every + and − says what it changes

/** @typedef {import('playwright-core').Page} Page */
/** @typedef {(name: string, ok: boolean, saw: unknown) => void} Verdict */

const PLACES = {
  field: '[data-model-search] [data-control="q"]',
  switch: '[data-model-search] [data-control="show"] [role="radio"][aria-checked="true"]',
  'Ranked by': '[data-control="sort"]',
  Devices: '[data-control="dev"]',
  SLO: '[data-control="slo"]',
}

// What has focus, by its key: the field `q`, the switch `show`, a select by its own; `body` where nothing has.
const focused = () => {
  const at = document.activeElement
  return !at || at === document.body ? 'body' : (at.closest('[data-control]')?.getAttribute('data-control') ?? at.getAttribute('role') ?? at.tagName)
}

/** @param {{ browser: import('playwright-core').Browser, base: string, name: 'summary' | 'releases', ready: () => boolean, verdict: Verdict, errors: string[] }} o */
export async function focusChecks({ browser, base, name, ready, verdict, errors }) {
  /** @param {{ query: string, place: keyof typeof PLACES | 'the open menu' | 'nothing', width?: number, fail?: boolean }} c */
  const late = async ({ query, place, width = 1440, fail = false }) => {
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    page.on('pageerror', (e) => errors.push(e.message))
    /** @type {import('playwright-core').Route[]} */
    const held = []
    let holding = true
    await page.route('**/data/runs/*.json', (route) => (holding ? void held.push(route) : route.continue()))
    await page.goto(`${base}#${name}${query}`)
    await page.locator(PLACES.field).waitFor({ timeout: 10000 })
    for (let i = 0; i < 50 && !held.length; i++) await page.waitForTimeout(100)
    if (place === 'the open menu') {
      await page.locator(PLACES['Ranked by']).click()
      await page.getByRole('menuitemradio').first().waitFor({ timeout: 3000 })
      await page.keyboard.press('ArrowDown')
    } else if (place !== 'nothing') await page.locator(PLACES[place]).focus()
    const before = await page.evaluate(focused)
    holding = false
    if (fail) await held.shift()?.fulfill({ status: 404, body: 'Not found' })
    await Promise.all(held.map((r) => r.continue()))
    await page.waitForFunction(ready, null, { timeout: 20000 })
    await page.waitForTimeout(250)
    const after = await page.evaluate(focused)
    const drawn = { field: await page.locator(PLACES.field).count(), order: await page.locator(PLACES['Ranked by']).count(), menu: await page.getByRole('menu').count() }
    await page.close()
    return { query, place, width, ...(fail ? { fail } : {}), before, after, drawn }
  }
  const said = name === 'releases' ? 'on Releases' : 'on RNGD vs GPU'

  // Nothing is ranked at ×8, so the search row goes once the files are in.
  const gone = [await late({ query: '?dev=8', place: 'field' }), await late({ query: '?dev=8', place: 'switch' }), await late({ query: '?dev=8', place: 'field', width: 375 })]
  if (name === 'releases') gone.push(await late({ query: '?dev=8', place: 'Ranked by' }), await late({ query: '?dev=8', place: 'the open menu' }))
  verdict(`focus ${said} in the search row when the runs land and nothing is ranked goes to Metric, at 1440 and 375`, gone.every((x) => x.before !== 'body' && x.drawn.field === 0 && x.after === 'metric'), gone)

  const kept = [
    await late({ query: '?dev=8', place: 'SLO' }),
    await late({ query: '?dev=8', place: 'Devices' }),
    await late({ query: '?dev=8', place: 'nothing' }),
    await late({ query: '', place: 'field' }),
    await late({ query: '', place: 'switch' }),
    ...(name === 'releases' ? [await late({ query: '', place: 'Ranked by' }), await late({ query: '?task=image-text', place: 'SLO' }), await late({ query: '?task=image-text', place: 'nothing' })] : []),
  ]
  verdict(`focus ${said} anywhere else, on nothing, or on a control that stays is where it was once the runs land`, kept.every((x) => x.after === x.before && (x.place === 'nothing') === (x.before === 'body')), kept)

  if (name === 'releases') {
    // Image + text has rows only under All, so "Ranked by" goes and the search row stays; so it does when a file fails.
    const order = [
      await late({ query: '?task=image-text', place: 'Ranked by' }),
      await late({ query: '?task=image-text', place: 'the open menu' }),
      await late({ query: '', place: 'Ranked by', fail: true }),
      await late({ query: '', place: 'the open menu', fail: true }),
    ]
    verdict('focus on "Ranked by", closed or open, when no row is left or a run file fails goes to the search field', order.every((x) => x.before !== 'body' && x.drawn.order === 0 && x.drawn.menu === 0 && x.drawn.field === 1 && x.after === 'q'), order)
  }
}

/** @param {{ browser: import('playwright-core').Browser, base: string, name: 'summary' | 'releases', ready: () => boolean, verdict: Verdict, errors: string[] }} o */
export async function typedChecks({ browser, base, name, ready, verdict, errors }) {
  const said = name === 'releases' ? 'on Releases' : 'on RNGD vs GPU'
  const settle = async (/** @type {Page} */ page) => {
    await page.waitForFunction(ready, null, { timeout: 20000 })
    await page.waitForTimeout(200)
  }
  /** A field reached, what is done in it, and what the address then holds of its key.
   *  @param {{ query: string, label: string, key: string, power?: boolean, typed: 'as shown' | 'x' | '2,0' | null, leave: 'Enter' | 'Tab' | 'a click away' | 'Back' | 'Back, then Enter' }} c */
  const one = async ({ query, label, key, power = false, typed, leave }) => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(`${base}#${name}${query}`)
    await settle(page)
    const start = await page.evaluate(() => location.hash)
    const back = leave.startsWith('Back')
    if (back) {
      await page.evaluate(() => (location.hash += `${location.hash.includes('?') ? '&' : '?'}show=all`))
      await settle(page)
    }
    if (power) await page.locator('[data-control="power"]').click()
    const field = page.getByRole('spinbutton', { name: label, exact: true })
    const shown = await field.inputValue()
    await field.click()
    if (typed !== null) {
      await page.keyboard.press('ControlOrMeta+a')
      await page.keyboard.type(typed === 'as shown' ? shown : typed)
    }
    if (back) {
      await page.evaluate(() => history.back())
      await page.waitForFunction((x) => location.hash === x, start, { timeout: 5000 }).catch(() => {})
      await settle(page)
    }
    if (leave === 'Back, then Enter') await field.press('Enter')
    if (leave === 'Enter' || leave === 'Tab') await page.keyboard.press(leave)
    await settle(page)
    // After Enter the field still has focus: leaving it later writes nothing more.
    if (leave !== 'Tab') await page.locator('main h1').click()
    await settle(page)
    const saw = await page.evaluate((k) => ({
      hash: location.hash,
      value: new URLSearchParams(location.hash.split('?')[1] ?? '').get(k),
      method: JSON.parse(document.querySelector('[data-facts]')?.getAttribute('data-facts') ?? '{}').words?.method ?? [],
    }), key)
    await page.close()
    return { query, label, typed, leave, start, shown, hash: saw.hash, value: saw.value, borrowed: saw.method.some((/** @type {string} */ x) => /has no server power figure of its own/.test(x)) }
  }
  const FIELDS = [
    { query: '', label: 'SLO', key: 'slo' },
    { query: '?metric=rack', label: 'Rack power', key: 'rack', power: true },
    { query: '', label: 'RNGD', key: 'kw_rngd', power: true },
    // A card with no figure of its own shows the RTX PRO 6000's.
    ...(name === 'summary' ? [{ query: '?gpu=hw%3ARTX-4090', label: 'RTX 4090', key: 'kw_rtx', power: true }] : []),
  ]
  /** @type {Awaited<ReturnType<typeof one>>[]} */
  const written = []
  /** @type {Awaited<ReturnType<typeof one>>[]} */
  const not = []
  for (const f of FIELDS) {
    for (const leave of /** @type {const} */ (['Enter', 'Tab', 'a click away'])) written.push(await one({ ...f, typed: 'as shown', leave }))
    not.push(await one({ ...f, typed: null, leave: 'Tab' }), await one({ ...f, typed: null, leave: 'a click away' }), await one({ ...f, typed: 'x', leave: 'Enter' }), await one({ ...f, typed: 'x', leave: 'a click away' }), await one({ ...f, typed: 'as shown', leave: 'Back' }))
  }
  // "2,0" is 20 with a mark in it, the figure shown: typed before a Back, it is as old as the page it was typed on.
  not.push(await one({ query: '', label: 'SLO', key: 'slo', typed: '2,0', leave: 'Back, then Enter' }))
  verdict(`typed ${said} a figure typed that equals the one shown is written, by Enter, Tab or a click away${name === 'summary' ? ', and a borrowed server power is then no longer called borrowed' : ''}`, written.every((x) => x.value === x.shown && !x.borrowed), written)
  verdict(`typed ${said} a field only passed through, left with no number in it, or left after a Back writes nothing`, not.every((x) => x.hash === x.start && x.value === null && x.borrowed === x.query.includes('4090')), not)

  // The figure shown typed again, then an Enter that only ends an input method's word, as each browser sends it.
  const composed = []
  for (const by of [{ isComposing: true }, { keyCode: 229 }]) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(`${base}#${name}`)
    await settle(page)
    const slo = async () => new URLSearchParams((await page.evaluate(() => location.hash)).split('?')[1] ?? '').get('slo')
    const field = page.getByRole('spinbutton', { name: 'SLO', exact: true })
    const shown = await field.inputValue()
    await field.click()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type(shown)
    await field.evaluate((e, x) => { e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...x })) }, by)
    await settle(page)
    const after = await slo()
    await page.keyboard.press('Enter')
    await settle(page)
    composed.push({ by, shown, after, then: await slo() })
    await page.close()
  }
  verdict(`typed ${said} an Enter that an input method takes (isComposing, or key code 229) writes nothing, and the next Enter writes the figure typed`, composed.every((x) => x.after === null && x.then === x.shown), composed)

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.goto(`${base}#${name}?metric=rack`)
  await settle(page)
  await page.locator('[data-control="power"]').click()
  const names = await page.locator('main [data-slot="number-field"], .power-control-panel [data-slot="number-field"]').evaluateAll((xs) => [...new Set(xs)].flatMap((x) => [...x.querySelectorAll('button')].map((b) => b.getAttribute('aria-label'))))
  await page.close()
  const things = ['SLO', 'RNGD server power', ...(name === 'summary' ? ['RTX PRO 6000 server power'] : []), 'rack power']
  verdict(`typed ${said} every − and + says what it changes`, JSON.stringify(names) === JSON.stringify(things.flatMap((t) => [`Decrease ${t}`, `Increase ${t}`])), names)
}
