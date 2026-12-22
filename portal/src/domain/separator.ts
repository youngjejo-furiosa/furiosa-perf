// What goes between two facts about one thing in the names and labels the pages share (the designer's writing rule, 22
// Dec; reports/separator-audit.md): "RNGD ×4, 2026.4.0". This is the one switch. Embedding and Rerank ask for 'comma'
// (POOL_SEPARATOR); everything else still takes the default, 'dot', "RNGD ×4 · 2026.4.0", until the model-layout and
// controls build turns 'comma' on everywhere and deletes 'dot' and this type with it.
// Read by explorer/series.ts (run names, the shared-colour sentence), explorer/run-list.ts (the list's heads and rows)
// and explorer/metric-bar.ts (the metric's label).
export type Separator = 'dot' | 'comma'
export const SEPARATOR: Readonly<Record<Separator, string>> = { dot: ' · ', comma: ', ' }
export const POOL_SEPARATOR: Separator = 'comma'
