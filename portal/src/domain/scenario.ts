// The tasks and shapes Explorer offers, as the old viewer has them.
import { parseShape, type Shape } from '../data/shapes'
import type { RunSummary } from '../data/types'

export type TaskId = 'text' | 'image-text' | 'embedding' | 'rerank'

// Every task Explorer shows, in its order: generation first, then the pooling tasks (common.js:94). Text is rebuilt in
// slice 2 (D13), Image + text in slice 4 task 9 (D66), Embedding and Rerank in slice 8 (task 2, D151).
export const TASKS: readonly { id: TaskId; label: string; built: boolean }[] = [
  { id: 'text', label: 'Text', built: true },
  { id: 'image-text', label: 'Image + text', built: true },
  { id: 'embedding', label: 'Embedding', built: true },
  { id: 'rerank', label: 'Rerank', built: true },
]

// A task's name (slice 7 D112): the portal's where it has one ("Image + text"); every other task by its raw id, as
// written ("chat", "rag-chat"), since no page has named those yet and a name made up here would be a naming call no
// one made. Matched exactly. The address, a CSV cell and a file name keep the raw id.
export function taskName(task: string): string {
  return TASKS.find((t) => t.id === task)?.label ?? task
}

// Tasks in the portal's order (slice 7 D111): its four first, in TASKS' order, then any other by raw id in code-unit
// order (as the old lists sorted, data.js:38), each once.
export function tasksInOrder(tasks: readonly string[]): string[] {
  const given = new Set(tasks)
  const known: string[] = TASKS.map((t) => t.id).filter((id) => given.has(id))
  const others = [...given].filter((t) => !known.includes(t)).sort()
  return [...known, ...others]
}

// Pixels of a shape's image, 1 when it names none ('512x512' -> 262144).
const imagePixels = (s: Shape) => s.img.split('x').reduce((a, b) => a * (Number(b) || 1), 1)

// The shapes the runs measured, by ISL, OSL, image size and request size. Once any shape names its image (the
// image-text preset), the shapes with no image are left out: older runs that cannot be compared (common.js:97-105).
export function shapeOptions(runs: readonly RunSummary[]): string[] {
  const set = new Map<string, Shape>()
  for (const r of runs) for (const s of r.shapes || []) set.set(s, parseShape(s))
  const keys = [...set.keys()]
  const withImage = keys.filter((s) => set.get(s)?.img)
  const at = (k: string) => set.get(k) as Shape
  return (withImage.length ? withImage : keys).sort(
    (a, b) =>
      at(a).isl - at(b).isl ||
      at(a).osl - at(b).osl ||
      imagePixels(at(a)) - imagePixels(at(b)) ||
      at(a).batch - at(b).batch,
  )
}

// The asked shape if offered; else 1024/1024; else, for embedding and rerank, 512/0#1 then 512/0#10; else the
// first (common.js:106-108).
export function pickShape(asked: string | undefined, options: readonly string[]): string | undefined {
  for (const s of [asked, '1024/1024', '512/0#1', '512/0#10']) if (s !== undefined && options.includes(s)) return s
  return options[0]
}
