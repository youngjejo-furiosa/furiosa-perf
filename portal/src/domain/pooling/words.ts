// The words of Embedding and Rerank's column and chart head (slice 8, D153, D158). Lengths are whole numbers, "8192"
// (the designer, 22 Dec; the old view wrote "8K"); a request in the old words (shapes.ts requestWords). Every new
// string keeps the "·" rule (reports/separator-audit.md): a comma between facts about one thing.
import { requestWords } from '../../data/shapes'
import { taskName } from '../scenario'
import type { PoolingScenario } from './state'

export function lengthWords(len: number): string {
  return String(len)
}
// The Input length select's option: "8192", with no unit, as Text's Shape writes "1024 / 1024": so the select is narrow
// enough to sit beside Request with neither cutting its words, and its label stays on one line ("Input length · tokens"
// wrapped in the 6rem column and moved everything under it; measured, reports/slice-8-task-2.md).
export const lengthOption = (len: number): string => lengthWords(len)
export const LENGTH_LABEL = 'Input length'
// The Request select's option: "1 text / request", "16 texts / request", "10 documents / query".
export const requestOption = (task: string, batch: number): string => requestWords(task, batch)

// The chart card's head (D158): the metric's name, then "bge-m3, Embedding, ISL 512, 1 text / request".
export function poolHead(s: PoolingScenario): { title: string; line: string } {
  const parts = [
    s.model,
    taskName(s.task),
    s.len === undefined ? undefined : `ISL ${lengthWords(s.len)}`,
    s.batch === undefined ? undefined : requestOption(s.task, s.batch),
  ].filter((x): x is string => x !== undefined)
  return { title: s.metric.label, line: parts.join(', ') }
}
