// Pick runs… (D40-D44): the list of this model's runs at this shape, grouped by hardware, what is ticked, the RNGD run
// the multiple is read from (the lead) and the run it is read against (the reference), what each tick, reference and
// "Newest only" writes to the address, and the link to exactly the runs drawn. Pure: the page passes the index, the
// scenario, the address and the default pair; the list and the select draw what this returns.
import type { RunSummary, SiteIndex } from '../../data/types'
import type { Patch, RawSettings } from '../../settings/types'
import { readCustomY } from '../custom-y'
import { family, famOrder } from '../platforms'
import { SEPARATOR, type Separator } from '../separator'
import { powerFigures } from '../server-power'
import { cmpVer, generationRuns, latestRuns, measurementKey } from '../versions'
import { sideOf } from './compare'
import { hardwareLabel, nameParts, runName, type NamePart } from './series'
import type { ExplorerAsked, ExplorerScenario } from './state'

export { variantShort } from './series'

// One row of the list: the run, its name within its hardware ("×4 tp2-dp2 · 2026.4.0 · max-num-seqs=64"), whether it
// is ticked and is the reference, and whether it is a measurement the site has since made again (D43): such a run is
// listed only while ticked, as the old list never had it.
export interface ListedRun {
  run: RunSummary
  label: string
  ticked: boolean
  reference: boolean
  olderMeasurement: boolean
}

// One hardware's runs: `hw` as the data has it, `name` as the page writes it (D48), `label` the trigger's words
// ("RNGD · 1 of 4 runs shown"), the rows "Newest only" leaves, how many the hardware has in all, and whether its
// group starts open: RNGD and RTX PRO 6000, and any group that holds a ticked run (D40).
export interface RunGroup {
  hw: string
  name: string
  label: string
  runs: readonly ListedRun[]
  total: number
  openAtFirst: boolean
}

// A ticked ID that is not drawn, and why (D43): never replaced by another run, named in a warning above the chart.
export interface GoneRun {
  id: string
  // Embedding and Rerank list a model's runs whatever their request and length: 'not-this-model-task' (slice 8, D152).
  why: 'not-on-site' | 'not-this-model-task-shape' | 'not-this-model-task'
}

export interface RunPick {
  groups: readonly RunGroup[]
  // Every run the list holds, in list order, before "Newest only" hides any.
  listed: readonly RunSummary[]
  // The runs drawn, in list order: the chart's and Batches' order, the lead first.
  ticked: readonly RunSummary[]
  // Ticked IDs that cannot be drawn, in the address's order.
  gone: readonly GoneRun[]
  // D42: the first ticked RNGD run in list order; the reference, a ticked run that is not the lead; the runs the
  // reference can be (none when no RNGD run is ticked: the select is then disabled).
  lead: RunSummary | undefined
  reference: RunSummary | undefined
  // The address names this reference (or asks for none) with its own ticks, so picking it again writes nothing.
  referenceNamed: boolean
  referenceChoices: readonly RunSummary[]
  // "Newest only" (D34: `newest=off` turns it off; absent means on).
  newestOnly: boolean
}

// The old list's family order (common.js:127-130): RNGD, H100, H200, RTX, then any other hardware: platforms.ts's
// famOrder (lifted there in slice 5 task 2).

// The old list's order (explorer.js:271-276): hardware family, count, newest version first; ties as the old page's
// list had them before its sort, which is stable: the task's pool first (generationRuns, the newest of each identical
// measurement, in the index's order of first sight), then the runs with server options changed (latestRuns of those),
// not the raw index order (Codex 9). A run in neither, a measurement the site has since made again (D43), takes the
// place of its newer measurement, just after it (older ones in index order), so measuring a run again moves nothing
// else: the same ticks keep their order and their lead (Codex #1, slice 3 task 11). One with no newer measurement in
// the list comes after them all, in index order.
// Embedding and Rerank (slice 8, D154) pass their own pool, `poolingRuns` (embed.js:55: the same sort over it).
export function listOrder(
  index: SiteIndex,
  pool: readonly RunSummary[] = [...generationRuns(index), ...latestRuns(index.runs.filter((r) => r.kind === 'baseline' && r.variant))],
): (a: RunSummary, b: RunSummary) => number {
  const old = pool
  const rank = new Map(old.map((r, i) => [r.id, i]))
  const newer = new Map(old.map((r) => [measurementKey(r), rank.get(r.id) as number]))
  index.runs.forEach((r, i) => {
    if (rank.has(r.id)) return
    const at = newer.get(measurementKey(r))
    rank.set(r.id, at === undefined ? old.length + i : at + (i + 1) / (index.runs.length + 1))
  })
  const at = (r: RunSummary) => rank.get(r.id) ?? Number.MAX_SAFE_INTEGER
  return (a, b) => famOrder(a.hw) - famOrder(b.hw) || a.n - b.n || cmpVer(b.ver, a.ver) || at(a) - at(b)
}

// "Newest only" (D40): for each hardware, count and layout, the newest version. Versions are compared within one
// backend: vLLM 0.12.0 says nothing about another backend's numbering.
const newestKey = (r: RunSummary) => [r.hw, r.n, r.layout, r.backend].join('|')

// A row's name within its hardware group: the run's name with the version and any changed option always, and what
// else it needs to be told apart from the group's other rows (D47; Codex 15), without the hardware the trigger names.
// A measurement made again is always named with its day (D43).
function rowLabels(rows: readonly { run: RunSummary; olderMeasurement: boolean }[], separator: Separator): string[] {
  const parts = nameParts(
    rows.map((r) => r.run),
    ['version', 'variant'],
  )
  return rows.map((row, i) => {
    const p = new Set<NamePart>(parts[i])
    if (row.olderMeasurement) p.add('date')
    const prefix = `${hardwareLabel(row.run.hw)} `
    const name = runName(row.run, p, 'run', separator)
    return name.startsWith(prefix) ? name.slice(prefix.length) : name
  })
}

const runsWord = (n: number) => `${n} ${n === 1 ? 'run' : 'runs'}`

// The list grouped by hardware (D40), for Text's Pick runs… and Embedding and Rerank's run list (slice 8, D154). listedOf:
// the runs in list order (`sorted`), grouped, the groups in the order the list first names their hardware. listGroups:
// each group of `listed`, its rows are the runs "Newest
// only" leaves (D40: the newest version of each hardware, count, layout and backend, and any run ticked), named within
// the group; `inBase` holds the runs the live list has, so any other is named with its day (D43). `referenceId`: the run
// marked "reference", if any. `separator`: what the heads and the rows' names are written with (separator.ts).
export function listedOf(sorted: readonly RunSummary[]): RunSummary[] {
  const hws = [...new Set(sorted.map((r) => r.hw))]
  return hws.flatMap((hw) => sorted.filter((r) => r.hw === hw))
}
export function listGroups(
  listed: readonly RunSummary[],
  tickedIds: ReadonlySet<string>,
  inBase: ReadonlySet<string>,
  newestOnly: boolean,
  referenceId?: string,
  separator: Separator = 'dot',
): RunGroup[] {
  const hws = [...new Set(listed.map((r) => r.hw))]
  const newest = new Map<string, string>()
  for (const r of listed) {
    const cur = newest.get(newestKey(r))
    if (cur === undefined || cmpVer(r.ver, cur) > 0) newest.set(newestKey(r), r.ver)
  }
  const groups = hws.map((hw): RunGroup => {
    const all = listed.filter((r) => r.hw === hw)
    const kept = all.filter((r) => !newestOnly || tickedIds.has(r.id) || cmpVer(r.ver, newest.get(newestKey(r)) as string) === 0)
    const rows = kept.map((run) => ({ run, olderMeasurement: !inBase.has(run.id) }))
    const labels = rowLabels(rows, separator)
    const name = hardwareLabel(hw)
    const count = kept.length < all.length ? `${kept.length} of ${runsWord(all.length)} shown` : runsWord(all.length)
    return {
      hw,
      name,
      label: `${name}${SEPARATOR[separator]}${count}`,
      runs: rows.map((row, i) => ({
        ...row,
        label: labels[i] as string,
        ticked: tickedIds.has(row.run.id),
        reference: referenceId !== undefined && row.run.id === referenceId,
      })),
      total: all.length,
      openAtFirst: family(hw) === 'rngd' || sideOf(hw) === 'rtx' || all.some((r) => tickedIds.has(r.id)),
    }
  })
  return groups
}

// What is ticked: the address's `on` (D34: `~`-joined IDs; present and empty means none), else the pair "vs RTX PRO
// 6000" draws under Same count with its RTX PRO 6000 run as the reference (D41; the page passes it as `fallback`).
// Each ID is looked up in the whole index, not only among the newest measurements, so a run measured again since is
// drawn as it was (D43). An ID that is not on the site, or not a baseline run of this model and task at this shape,
// is never replaced: it is listed in `gone`. `vs` is the reference when it names a ticked run other than the lead
// (D42; question 6: no reference otherwise).
//
// Runs measured in the same minute share an ID (site.py:67-79): the index keeps one of them, so a link to that ID
// cannot tell which one it meant (Codex 12).
export function resolveRunPick(
  index: SiteIndex,
  s: ExplorerScenario,
  asked: Pick<ExplorerAsked, 'on' | 'vs' | 'newest'>,
  fallback: { runs: readonly RunSummary[]; reference: RunSummary | undefined },
): RunPick {
  const shape = s.shape
  const atShape = (r: RunSummary) => shape !== undefined && (r.shapes || []).includes(shape)
  const fromAddress = asked.on !== undefined
  const wanted = fromAddress ? [...new Set((asked.on ?? '').split('~').filter((x) => x !== ''))] : fallback.runs.map((r) => r.id)
  const byId = new Map(index.runs.map((r) => [r.id, r]))
  const base = [...s.runs, ...s.variants].filter(atShape)
  const inBase = new Set(base.map((r) => r.id))
  const tickedIds = new Set<string>()
  const gone: GoneRun[] = []
  const extra: RunSummary[] = []
  for (const id of wanted) {
    const r = byId.get(id)
    if (!r) gone.push({ id, why: 'not-on-site' })
    else if (r.kind !== 'baseline' || r.task !== s.task || r.model !== s.model || !atShape(r)) gone.push({ id, why: 'not-this-model-task-shape' })
    else {
      tickedIds.add(id)
      if (!inBase.has(id)) extra.push(r)
    }
  }

  // The list: the old page's runs (the pool and the changed-option runs at this shape), plus any older measurement
  // ticked, in the old order; then grouped by hardware, the groups in the order the list first names them, so the
  // order differs from the old page's only where two hardware of one family interleave.
  const listed = listedOf([...base, ...extra].sort(listOrder(index)))
  const ticked = listed.filter((r) => tickedIds.has(r.id))
  const lead = ticked.find((r) => family(r.hw) === 'rngd')
  const vs = fromAddress ? asked.vs : fallback.reference?.id
  const reference = lead && vs !== lead.id ? ticked.find((r) => r.id === vs) : undefined
  const newestOnly = asked.newest !== 'off'
  const groups = listGroups(listed, tickedIds, inBase, newestOnly, reference?.id)

  return {
    groups,
    listed,
    ticked,
    gone,
    lead,
    reference,
    referenceNamed: fromAddress && asked.vs === reference?.id,
    referenceChoices: lead ? ticked.filter((r) => r !== lead) : [],
    newestOnly,
  }
}

// The address after the ticks change. It always writes view=runs with the ticks, in one entry: an old link opens Pick
// runs… by inference, and the first edit must not switch the view, the last untick included ("No run ticked", not the
// defaults; Codex 3). IDs that cannot be drawn stay, after the drawn ones, so the warning keeps naming them and a shape
// they have brings them back (D41). `vs` is kept only while it is still a ticked run other than the new lead, so the
// address says what is drawn.
function ticksPatch(pick: RunPick, ids: ReadonlySet<string>, vs: string | undefined): Patch {
  const ticked = pick.listed.filter((r) => ids.has(r.id))
  const lead = ticked.find((r) => family(r.hw) === 'rngd')
  const keep = lead !== undefined && vs !== undefined && vs !== lead.id && ticked.some((r) => r.id === vs)
  return {
    view: 'runs',
    on: [...ticked.map((r) => r.id), ...pick.gone.map((g) => g.id)].join('~'),
    vs: keep ? vs : null,
  }
}

// A tick or an untick of a listed run (D35: a history entry, so Back undoes it). A tick already there, or a run the
// list does not hold, writes nothing.
export function tickPatch(pick: RunPick, runId: string, ticked: boolean): Patch | undefined {
  if (!pick.listed.some((r) => r.id === runId)) return undefined
  const ids = new Set(pick.ticked.map((r) => r.id))
  if (ids.has(runId) === ticked) return undefined
  if (ticked) ids.add(runId)
  else ids.delete(runId)
  return ticksPatch(pick, ids, pick.reference?.id)
}

// The reference chosen in the select (D42): '' is None. The lead or a run not ticked writes nothing. The reference shown
// is written until the address names it (the user's rule, 23 Dec: a reader's pick always wins). The ticks are written
// with it, so a page drawn from the default pair (no `on`) keeps its runs.
export function referencePatch(pick: RunPick, runId: string): Patch | undefined {
  if (pick.referenceNamed && runId === (pick.reference?.id ?? '')) return undefined
  if (runId !== '' && !pick.referenceChoices.some((r) => r.id === runId)) return undefined
  return ticksPatch(pick, new Set(pick.ticked.map((r) => r.id)), runId === '' ? undefined : runId)
}

// "Newest only" switched (D35: it replaces the address). The state already shown writes nothing.
export function newestPatch(pick: RunPick, on: boolean): Patch | undefined {
  if (on === pick.newestOnly) return undefined
  return { newest: on ? null : 'off' }
}

// "Copy link to these exact runs" (D43; Codex 11): the full address with every key that decides what is drawn written
// out, defaults included: task, model, shape, view, the runs drawn, the reference, both axes and the SLO. Every other
// key stays as it is; the drawer does not. The named views stay live.
//
// Slice 4, task 2:
// - Server power (portal-orch on slice 3's Codex #2): the figures in use for each known family, defaults
//   included, so a tab whose address carries another power (the store carries kw_ keys a link lacks) still draws the
//   sender's figures. Where a run of no known family is drawn and the address gives it no power, kw_other is written
//   empty, which reads as no power and is not replaced by a carried one.
// - A custom Y's formula and name (D77), defaults included; its parameters stay as the address has them.
// - The rack power and the chart options (D77): yscale, scale, rackview, rack, and overlay for Image + text, each as
//   the address asks it, the default where it asks none or something that is not a value (Codex 7: a scale that does
//   not apply to this Y stays as asked, so it works again once Y is a total). A dormant overlay on Text stays as it is.
export function exactLink(settings: RawSettings, s: ExplorerScenario, pick: RunPick): Record<string, string> {
  const out: Record<string, string> = { ...settings }
  delete out.drawer
  delete out.vs
  if (s.task !== undefined) out.task = s.task
  if (s.model !== undefined) out.model = s.model
  if (s.shape !== undefined) out.scen = s.shape
  out.view = 'runs'
  out.on = pick.ticked.map((r) => r.id).join('~')
  if (pick.reference) out.vs = pick.reference.id
  out.x = s.x
  out.y = s.y.id
  out.slo = String(s.slo)
  const power = powerFigures(settings)
  for (const f of power.server) out[`kw_${f.family}`] = String(f.kw)
  if (pick.ticked.some((r) => family(r.hw) === 'other') && !Object.hasOwn(settings, 'kw_other')) out.kw_other = ''
  out.rack = String(power.rack)
  out.yscale = s.asked.yscale
  out.scale = s.asked.scale
  out.rackview = s.asked.rackview
  if (s.task === 'image-text') out.overlay = s.asked.overlay
  // A custom Y (D77): the formula and its name, defaults included, since an absent fy means "the default formula",
  // which could change. Its parameters are already in the address.
  if (s.y.id === 'custom') {
    const custom = readCustomY(settings)
    out.fy = custom.formula
    out.fname = custom.name
  }
  return out
}

// Each listed row's name, as a checkbox is named (task 7; D47, Codex 15): its group's hardware, then the row's own
// words, "RNGD ×4 tp2-dp2 · 2026.4.0 · max-num-seqs=64". Rows are told apart within their group, and groups by their
// hardware, so no two rows of the list share a name (but runs measured in the same minute: Codex 12).
export function rowNames(pick: RunPick): ReadonlyMap<string, string> {
  return new Map(pick.groups.flatMap((g) => g.runs.map((r) => [r.run.id, `${g.name} ${r.label}`] as const)))
}

// The ticked runs as the reference select names them: each told apart from the other ticked runs, with its version and
// any changed server option always, as the chart's lines name them (series.ts buildSeries), so an option and its line
// read the same.
export function tickedNames(pick: RunPick): ReadonlyMap<string, string> {
  const parts = nameParts(pick.ticked, ['version', 'variant'])
  return new Map(pick.ticked.map((r, i) => [r.id, runName(r, parts[i] as Set<NamePart>)] as const))
}

// The line under the reference select (D42): the RNGD run the multiple is read from; with no RNGD run ticked, or no
// other run ticked to read it against, why the select is off.
export function referenceNote(pick: RunPick, names: ReadonlyMap<string, string>): { disabled: boolean; text: string } {
  const lead = pick.lead === undefined ? undefined : (names.get(pick.lead.id) ?? pick.lead.id)
  if (lead === undefined) return { disabled: true, text: 'No RNGD run is ticked, so there is no multiple.' }
  if (!pick.referenceChoices.length) return { disabled: true, text: `Tick another run to read ${lead} against it.` }
  return { disabled: false, text: `The multiple is read from ${lead}.` }
}

// The warning above the chart (D43): how many of the ticked runs are not drawn, and why each one.
export function goneTitle(asked: number, gone: number): string {
  if (asked === 1 && gone === 1) return 'The ticked run is not drawn'
  return `${gone} of ${asked} ticked runs ${gone === 1 ? 'is' : 'are'} not drawn`
}
export function goneWhy(why: GoneRun['why']): string {
  return why === 'not-on-site' ? 'not on this site' : why === 'not-this-model-task' ? 'not a run of this model and task' : 'not a run of this model, task and shape'
}
