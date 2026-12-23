import type { Point, Value } from './types'

// A shape of a run: '<isl>/<osl>', '<isl>/<osl>@<WxH>' when an image is sent with every request, or, for embedding and
// rerank (no output), '<isl>/0#<texts or documents per request>' (site.py:235-247).
export interface Shape {
  isl: number
  osl: number
  img: string
  batch: number
}

// common.js:54-57. An empty shape reads as 0/0, which no point has.
export function parseShape(key: string): Shape {
  const [rest = '', batch] = String(key || '0/0').split('#')
  const [pair = '', img] = rest.split('@')
  const [isl, osl] = pair.split('/').map(Number)
  return { isl: isl as number, osl: osl as number, img: img || '', batch: Number(batch) || 0 }
}

// '512²' for a square image as the preset names it, else 'W×H', else as written (common.js:59).
function imageLabel(img: string): string {
  const m = /^(\d+)x(\d+)$/.exec(img || '')
  return !m ? img : m[1] === m[2] ? `${m[1]}²` : `${m[1]}×${m[2]}`
}

// What one request carries (common.js:62-63): '1 text / request', '16 texts / request', '10 documents / query'. Also
// Explorer's Request select on Embedding and Rerank (slice 8, D153).
export function requestWords(task: string, batch: number): string {
  return task === 'rerank' ? `${batch} documents / query` : batch === 1 ? '1 text / request' : `${batch} texts / request`
}

// '768/1024 with a 512² image', 'ISL 512, 16 texts / request', 'ISL 256, 10 documents / query' (common.js:60-64).
export function shapeLabel(key: string, task: string): string {
  const x = parseShape(key)
  if (x.batch) return `ISL ${x.isl}, ${requestWords(task, x.batch)}`
  return `${x.isl}/${x.osl}${withImage(x.img)}`
}
const withImage = (img: string) => (img ? ` with a ${imageLabel(img)} image` : '')

// The shape in a sentence, which has no label to say what the numbers are: '1024/1024 ISL/OSL', '768/1024 ISL/OSL with a
// 512² image'. Embedding and Rerank's says ISL itself.
export function shapePhrase(key: string, task: string): string {
  const x = parseShape(key)
  return x.batch ? shapeLabel(key, task) : `${x.isl}/${x.osl} ISL/OSL${withImage(x.img)}`
}

// The points of one shape, sorted by concurrency (common.js:67-70).
export function pointsAt(points: readonly Point[], shape: string): Point[] {
  const s = parseShape(shape)
  return points
    .filter((p) => p.isl === s.isl && p.osl === s.osl && (p.image || '') === s.img && (!s.batch || p.batch === s.batch))
    .sort((a, b) => Number(a.conc) - Number(b.conc))
}

// The key of a batch's command and parameters in a run's details: '<shape>/<concurrency>', the shape as the run's
// shapes name it (site.py _point_key, run.js:46).
export function detailsKey(shape: string, concurrency: Value | undefined): string {
  return `${shape}/${String(concurrency)}`
}

// The key data written before the shape was in it used: '<isl>/<osl>/<concurrency>', with no image or request size.
export function oldDetailsKey(shape: string, concurrency: Value | undefined): string {
  const { isl, osl } = parseShape(shape)
  return `${isl}/${osl}/${String(concurrency)}`
}
