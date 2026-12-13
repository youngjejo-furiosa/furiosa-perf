// Which runs Explorer draws, whatever the view (D33): one function, so the chart, the basis lines, Batches, "copy all
// metrics" and (task 9) the drawer all read the same runs in the same order, with the same run a figure is read from
// and the same run it is read against. Task 3 moves "vs RTX PRO 6000" onto it with no change in what that view
// shows; Across releases (task 4) and Pick runs… (task 6) are added here, not as second code paths. Pure: the page
// passes the index, the scenario, the address and Compare's model.
import { pointsAt } from '../../data/shapes'
import type { LoadedRun, Point, RunSummary, SiteIndex } from '../../data/types'
import type { MetricContext, MetricDef } from '../metrics'
import { multipleAtSlo, type Multiple } from '../slo'
import { generationRuns } from '../versions'
import type { Patch } from '../../settings/types'
import { candidates, resolveCompare, type CompareModel } from './compare'
import { textOnlyToLoad } from './image-text'
import { releaseChanges, releaseSet, type ReleaseChanges } from './releases'
import { resolveRunPick, type RunPick } from './run-list'
import type { ExplorerAsked, ExplorerScenario, ViewId } from './state'

export interface ShownRuns {
  view: ViewId
  // In chart order, the lead first. The kit measures from its first brand series.
  runs: readonly RunSummary[]
  // The RNGD run a multiple or change is read from.
  lead: RunSummary | undefined
  // The run it is read against. vs: the RTX PRO 6000 run; runs: the reference (D42); releases: none, so the chart
  // draws no arrow (D38).
  against: RunSummary | undefined
  // The reference "Pick runs…" starts with when it is chosen from this view (D41, Codex 8): the run the figure was
  // read against. vs: the RTX PRO 6000 run; releases: the previous release drawn; runs: the reference (task 6). None
  // while Best per side waits for its scores: nothing is drawn, so there is nothing to carry over yet.
  reference: RunSummary | undefined
  // The run files the page loads (D29).
  toLoad: readonly string[]
  // Image + text (D68): the Text files the text-only lines of the runs drawn are read from (image-text.ts
  // textOnlyToLoad), once each. None while nothing is drawn: under Best per side they follow the winners, so the page
  // asks for them from the scored result, not the first one (Codex 1, slice 4 task 8).
  textOnly: readonly string[]
  // Best per side before its scores: nothing is drawn yet.
  pending: boolean
  // Across releases only, once the count is known: the count drawn and the task's releases with no run at it for this
  // model and shape, newest first (questions 3 and 4), for the header.
  releases?: { count: number | undefined; missing: readonly string[] }
  // Pick runs… only: the list, what is ticked and what could not be drawn (run-list.ts), for the list and the warning.
  pick?: RunPick
}

const NOTHING = { runs: [], lead: undefined, against: undefined, reference: undefined, toLoad: [], textOnly: [], pending: false } as const
const union = (...lists: readonly (readonly string[])[]) => [...new Set(lists.flat())]

// The runs drawn for a resolved scenario. `asked` is what Pick runs… reads.
// - "vs RTX PRO 6000" draws Compare's pair as it is: RNGD first, read against RTX PRO 6000, a side with no run left
//   out, nothing while Best per side waits for its scores (when every candidate is still to load).
// - Across releases draws releaseSet at the RNGD count row's count (question 3), the newest release first as the lead,
//   read against nothing. Under Best per side the count is the winner's and the newest release's run is the one that
//   won, so until the scores are in nothing is drawn, and every release run at each count the newest release has is
//   loaded beside the candidates: whichever count wins, its runs are in with the scores (Codex 8, made explicit).
// - Pick runs… draws the runs ticked (run-list.ts resolveRunPick), in list order, the first RNGD run as the lead, read
//   against the reference. With no `on` in the address the ticks are the pair "vs RTX PRO 6000" draws under Same count,
//   whatever the shortcut, with its RTX PRO 6000 run as the reference (D41). It never waits for Best per side.
export function resolveShown(index: SiteIndex, s: ExplorerScenario, asked: ExplorerAsked, compare: CompareModel | undefined): ShownRuns {
  const view = s.view
  if (compare === undefined) return { view, ...NOTHING }
  if (view === 'vs') {
    if (compare.pending) return { view, ...NOTHING, toLoad: compare.toLoad, pending: true }
    const runs = [compare.rngd, compare.rtx].filter((r): r is RunSummary => r !== undefined)
    return { view, runs, lead: compare.rngd, against: compare.rtx, reference: compare.rtx, toLoad: compare.toLoad, textOnly: textOnlyToLoad(index, s, runs), pending: false }
  }
  if (view === 'releases') {
    const taskRuns = generationRuns(index).filter((r) => r.task === s.task)
    const at = (n: number | undefined) => releaseSet(taskRuns, s.model ?? '', s.shape ?? '', n)
    const best = compare.shortcut === 'best' ? compare.toLoad : []
    if (compare.pending) {
      const counts = compare.rows[0].chips.filter((c) => c.available).map((c) => c.n)
      return { view, ...NOTHING, toLoad: union(best, ...counts.map((n) => at(n).runs.map((r) => r.id))), pending: true }
    }
    const set = at(compare.rngd?.n)
    // Under Best per side the newest release draws the run that won, a layout run included, so the newest line is the
    // winner; older releases keep their plain run at that count, or their layout-only run (portal-orch, 13 Dec).
    const won = compare.shortcut === 'best' ? compare.rngd : undefined
    const runs = won && set.runs[0]?.ver === won.ver ? [won, ...set.runs.slice(1)] : set.runs
    return {
      view,
      runs,
      lead: runs[0],
      against: undefined,
      reference: runs[1],
      toLoad: union(best, runs.map((r) => r.id)),
      textOnly: textOnlyToLoad(index, s, runs),
      pending: false,
      releases: { count: set.count, missing: set.missing },
    }
  }
  const pick = resolveRunPick(index, s, asked, sameCountPair(index, s))
  return {
    view,
    runs: pick.ticked,
    lead: pick.lead,
    against: pick.reference,
    reference: pick.reference,
    toLoad: pick.ticked.map((r) => r.id),
    textOnly: textOnlyToLoad(index, s, pick.ticked),
    pending: false,
    pick,
  }
}

// The pair "vs RTX PRO 6000" draws under Same count (D41): Pick runs…' ticks when the address has no `on`.
function sameCountPair(index: SiteIndex, s: ExplorerScenario): { runs: RunSummary[]; reference: RunSummary | undefined } {
  if (s.model === undefined || s.shape === undefined) return { runs: [], reference: undefined }
  const pair = resolveCompare(candidates(generationRuns(index).filter((r) => r.task === s.task), s.model, s.shape), { counts: 'same' })
  return { runs: [pair.rngd, pair.rtx].filter((r): r is RunSummary => r !== undefined), reference: pair.rtx }
}

// The address when another view is chosen (D41). Choosing "Pick runs…" starts from the runs on screen: the view, those
// runs as `on` and the run the figure was read against as `vs`, in one patch, so the chart keeps its curves. While
// Best per side waits for its scores nothing is drawn, so nothing is carried: the view alone, which draws the Same
// count pair (task 4's note; Codex 8, made explicit). Any other view removes `on` and `vs`. The view shown: nothing.
export function viewPatch(next: ViewId, shown: ShownRuns): Patch | undefined {
  if (next === shown.view) return undefined
  if (next !== 'runs' || shown.pending) return { view: next, on: null, vs: null }
  return { view: next, on: shown.runs.map((r) => r.id).join('~'), vs: shown.reference?.id ?? null }
}

// The runs drawn whose files are loaded, in chart order, each with its points at the shape: what the chart and
// Batches draw. A run whose file is not in yet is left out.
export function shownPoints(shown: ShownRuns, loaded: ReadonlyMap<string, LoadedRun>, shape: string): { run: RunSummary; points: Point[] }[] {
  return shown.runs.flatMap((run) => {
    const file = loaded.get(run.id)
    return file ? [{ run, points: pointsAt(file.points, shape) }] : []
  })
}

// The multiple at the SLO (slo.ts multipleAtSlo): the lead read against `against`, when both are drawn; none otherwise.
export function shownMultiple(
  shown: ShownRuns,
  drawn: readonly { run: RunSummary; points: readonly Point[] }[],
  y: MetricDef,
  slo: number,
  ctx: MetricContext,
): Multiple {
  const lead = shown.lead && drawn.find((d) => d.run.id === shown.lead?.id)
  const against = shown.against && drawn.find((d) => d.run.id === shown.against?.id)
  if (!lead || !against) return { state: 'none' }
  return multipleAtSlo(lead.points, against.points, [lead.run, against.run], y, slo, ctx)
}


// Across releases' change figures (D37) for the runs drawn, once every release's file is in: with one missing, the
// previous and first releases would be the wrong ones, so there is no figure yet. None in the other views.
export function shownChanges(
  shown: ShownRuns,
  drawn: readonly { run: RunSummary; points: readonly Point[] }[],
  y: MetricDef,
  slo: number,
  ctx: MetricContext,
): ReleaseChanges | undefined {
  if (shown.view !== 'releases' || drawn.length !== shown.runs.length) return undefined
  if (drawn.some((d, i) => d.run.id !== shown.runs[i]?.id)) return undefined
  return releaseChanges(drawn, y, slo, ctx)
}

