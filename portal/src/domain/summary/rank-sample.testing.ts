// For tests only (slice 5, plan task 5): what the old RNGD vs GPU page ranked, drew and wrote on every reference link
// (summary-rank.sample.json, written from task 1's reader by scripts/summary-samples-s5-rank.mjs), expanded back to the
// reader's own shape for oldRankFacts.
import sample from '../../data/samples/summary-rank.sample.json'
import type { Featured } from '../../data/types'
import type { RawSettings } from '../../settings/types'
import { oldRankFacts, type RankFacts } from './rank-facts.testing'
import { asOldOpened, INDEX, SITE_FEATURED, settingsOf } from './summary.testing'

const S = sample as any
const FEATURED_FILES = import.meta.glob('../../../tests/links/summary-featured/*.json', { eager: true, import: 'default' }) as Record<string, Featured>

// The sample names runs by their place in the reference index, the pick sample's list (checked here, not assumed).
if (S.generated !== INDEX.generated || S.runCount !== INDEX.runs.length)
  throw new Error('summary-rank.sample.json and summary-pick.sample.json come from different reference sites: regenerate both')
const run = (i: number) => {
  const r = INDEX.runs[i]
  if (!r) throw new Error(`no run ${i} in the reference index`)
  return r.id
}
const str = (i: number | null): string | null => (i === null ? null : (S.strings[i] as string))
const side = (a: any[], at: number) => ({ run: run(a[at]), n: a[at + 1], v: a[at + 2], ge: !!a[at + 3] })

// A case of the sample in the reader's shape (summary-old.page.js `facts()`), only the parts task 5 compares.
function expand(c: any): any {
  const pb = c.perBatch
  return {
    settings: c.settings,
    empty: c.empty,
    ranked: c.ranked.map((x: any[]) => ({ model: str(x[0]), rngd: side(x, 1), gpu: side(x, 5), perBatch: x[9], single: x[10], ratio: x[11] })),
    total: c.total,
    shownCount: c.shownCount,
    more: c.more,
    scale: c.scale && { maxRatio: c.scale[0], gpuLen: c.scale[1] },
    rows: c.rows.map((r: any[]) => ({
      model: str(r[0]),
      notes: r[1].map(([t, h]: [number, number]) => ({ text: str(t), hint: str(h) })),
      rngd: { text: str(r[2]) },
      gpu: { text: str(r[3]) },
      multiple: str(r[4]),
      bound: str(r[5]),
      accent: r[6],
      bars: { rngd: r[7], gpu: r[8] },
      tile: str(r[9]),
    })),
    words: c.words && { title: str(c.words[0]), caption: str(c.words[1]), how: str(c.words[2]), parts: { servers: str(c.words[3]) }, key: c.words[4].map(str) },
    perBatch: pb && {
      pick: str(pb.pick),
      heading: { name: str(pb.heading[0]), sub: str(pb.heading[1]) },
      series: pb.series.map(([n, r]: [number, number]) => ({ name: str(n), run: run(r) })),
      groups: pb.groups.map((g: any[]) => ({ conc: g[0], rngd: g[1], gpu: g[2], ratio: g[3], multiple: str(g[4]) })),
      legend: pb.legend.map(str),
      axis: pb.axis.map(str),
      empty: str(pb.empty),
    },
  }
}

export interface RankLink {
  name: string
  address: string
  settings: RawSettings
  featured: Featured
  old: RankFacts
}
export const RANK_LINKS: readonly RankLink[] = (S.links as any[]).map((l) => {
  const featured = l.featured ? FEATURED_FILES[`../../../tests/links/summary-featured/${l.featured}`] : SITE_FEATURED
  if (!featured) throw new Error(`no featured file ${l.featured}`)
  return { name: l.name, address: l.address, settings: asOldOpened(settingsOf(l.address)), featured, old: oldRankFacts(expand(S.cases[l.case])) }
})
