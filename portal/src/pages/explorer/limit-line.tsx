// ui-kit-gap: K12. The E2EL limit on Embedding and Rerank's chart (slice 8 task 4b; the designer, 22 Dec): a grey dotted
// line across the plot with its name beside it, as the SLO guide on Text's chart, drawn by us under the kit's lines
// because the kit's ParetoChart (0.1.3) has no horizontal reference line. domain/pooling/limit-line.ts says where; what
// it is read from, the kit's drawing, is only read here, never changed. With K12 this file goes.
// - It is a drawing of the kit's own size on the same place, before the chart, so the lines, the "b64" labels and the
//   read-out are over it, and the pointer never meets it.
// - It is placed again in the same frame whenever the kit draws again (a resize, a metric, a file landing), by watching
//   the kit's drawing.
// - Its words go while the read-out's card is over any of them, rather than show cut in two.
// - It says nothing to a screen reader: the chart's own name says the limit once (words.ts poolChartName).
import { useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { PoolLimit } from '../../domain/pooling/chart'
import { valueAt, wordsAt, type At, type Box, type Drawn } from '../../domain/pooling/limit-line'
import './limit-line.css'

interface Place {
  width: number
  height: number
  from: number
  to: number
  y: number
  // The words' start and baseline; undefined where they have no clear place.
  words: { x: number; y: number } | undefined
}

const EVERY = 4 // px between the points a line is read at

function boxOf(el: SVGGraphicsElement): Box {
  const b = el.getBBox()
  return { left: b.x, top: b.y, right: b.x + b.width, bottom: b.y + b.height }
}

const num = (el: Element, name: string) => Number(el.getAttribute(name))

// The kit's drawing as it stands; undefined while there is none (loading).
function kitDrawing(host: Element): SVGSVGElement | undefined {
  return host.querySelector<SVGSVGElement>('.ui-pareto-chart-svg') ?? undefined
}

function readDrawing(svg: SVGSVGElement): Drawn | undefined {
  const all = <E extends SVGElement>(part: string) => [...svg.querySelectorAll<E>(part)]
  // The axes: two hairlines, the upright one from the plot's top, the level one on its bottom.
  const [upright, level] = all<SVGRectElement>('.ui-pareto-chart-axis')
  if (!upright || !level) return undefined
  const left = num(level, 'x')
  return {
    plot: { left: left + 1, top: num(upright, 'y'), right: left + num(level, 'width'), bottom: num(level, 'y') },
    ticks: all('.ui-pareto-chart-tick[text-anchor="end"]').map((t) => ({ text: t.textContent ?? '', y: num(t, 'y') })),
    lines: all<SVGPathElement>('.ui-pareto-chart-curve').map((path) => {
      const length = path.getTotalLength()
      const steps = Math.ceil(length / EVERY)
      return Array.from({ length: steps + 1 }, (_, i): At => {
        const p = path.getPointAtLength(steps ? (length * i) / steps : 0)
        return [p.x, p.y]
      })
    }),
    words: [...all<SVGTextElement>('.ui-pareto-chart-setting-label'), ...all<SVGTextElement>('.ui-pareto-chart-name')].map(boxOf),
  }
}

// What the place depends on, cheap to read: a move of the pointer redraws the read-out and changes none of it.
function signature(svg: SVGSVGElement, words: SVGTextElement): string {
  const parts = [...svg.querySelectorAll('.ui-pareto-chart-axis, .ui-pareto-chart-tick, .ui-pareto-chart-curve, .ui-pareto-chart-setting-label, .ui-pareto-chart-name')]
  return [svg.getAttribute('viewBox'), words.getComputedTextLength(), ...parts.map((p) => `${p.getAttribute('d') ?? `${p.getAttribute('x')},${p.getAttribute('y')}`}${p.textContent}`)].join('|')
}

function placeOf(svg: SVGSVGElement, words: SVGTextElement, value: number): Place | undefined {
  const drawn = readDrawing(svg)
  const y = drawn && valueAt(drawn, value)
  if (!drawn || y === undefined) return undefined
  const box = words.getBBox()
  const at = wordsAt(drawn, y, box)
  return {
    width: num(svg, 'width'),
    height: num(svg, 'height'),
    from: drawn.plot.left,
    to: drawn.plot.right,
    y,
    words: at && { x: at.left, y: at.top + num(words, 'y') - box.y },
  }
}

// Whether the read-out's card lies on the words.
function isCovered(host: Element, words: SVGTextElement): boolean {
  const card = host.querySelector('.ui-pareto-chart-card[data-shown]')?.getBoundingClientRect()
  const w = words.getBoundingClientRect()
  return card !== undefined && card.left < w.right && card.right > w.left && card.top < w.bottom && card.bottom > w.top
}

export function LimitLine({ limit }: { limit: PoolLimit }): React.JSX.Element {
  const own = useRef<SVGSVGElement>(null)
  const text = useRef<SVGTextElement>(null)
  const [place, setPlace] = useState<Place>()
  const [covered, setCovered] = useState(false)
  useLayoutEffect(() => {
    const host = own.current?.parentElement
    const words = text.current
    if (!host || !words) return
    let last: string | undefined
    const read = () => {
      const svg = kitDrawing(host)
      const now = svg && signature(svg, words)
      if (now === last) return undefined
      last = now
      return { place: svg && placeOf(svg, words, limit.value) }
    }
    setPlace(read()?.place)
    const again = () => {
      const next = read()
      if (next) flushSync(() => setPlace(next.place))
      // A second look, once the words are where they now go.
      flushSync(() => setCovered(isCovered(host, words)))
    }
    const watch = new MutationObserver(again)
    watch.observe(host, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['d', 'x', 'y', 'width', 'height', 'viewBox', 'style', 'data-shown'] })
    // The words are wider or narrower once their own face is in.
    document.fonts.addEventListener('loadingdone', again)
    return () => {
      watch.disconnect()
      document.fonts.removeEventListener('loadingdone', again)
    }
  }, [limit.value, limit.name])
  return (
    <svg
      ref={own}
      aria-hidden="true"
      className="limit-line"
      data-limit-line={place ? limit.value : undefined}
      data-placed={place ? '' : undefined}
      width={place?.width ?? 0}
      height={place?.height ?? 0}
      viewBox={place && `0 0 ${place.width} ${place.height}`}
    >
      {place && <path className="limit-line-rule" d={`M ${place.from} ${place.y} L ${place.to} ${place.y}`} />}
      <text ref={text} className="limit-line-words" data-shown={place?.words && !covered ? '' : undefined} x={place?.words?.x ?? 0} y={place?.words?.y ?? 0}>
        {limit.name}
      </text>
    </svg>
  )
}
