// Numbers as the old viewer writes them.

// The old `fmt` (common.js:258-267): a dash for nothing; whole numbers and those of 1000 or more rounded, with
// thousands commas; else fewer decimals the larger the number. The old one is only ever given numbers (it throws on
// a numeric string); anything that is not a finite number is a dash here.
export function formatNumber(value: unknown): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
  const v = value
  if (v === 0) return '0'
  const a = Math.abs(v)
  if (a >= 1000 || Number.isInteger(v)) return Math.round(v).toLocaleString('en-US')
  if (a >= 100) return v.toFixed(0)
  if (a >= 10) return v.toFixed(1)
  if (a >= 1) return v.toFixed(2)
  return v.toFixed(3)
}

// A parameter cell of the batch table (run.js:66): blank when the batch lacks it, fmt for a number that is not
// whole, else the value as String writes it, so null and false show as text.
export function paramText(value: unknown): string {
  if (value === undefined) return ''
  if (typeof value === 'number' && !Number.isInteger(value)) return formatNumber(value)
  return String(value)
}

// The kit's guide (FieldValue): "a unit goes straight after the number or after a narrow no-break space, `2048\u202Fpx`
// — a plain space shows twice as wide". So on the screen a figure and its unit are one word: the line never breaks
// between "10.2" and "kW" (the closed Power and cost line did, B2 task 5), and the gap is narrow. The units the portal
// writes after a number: kW, W, s, ms, tok/s, and TPS with its per-kW and per-W forms. Only what the page draws is
// joined; the basis lines' data, the exports and the copied text keep their plain spaces (L12: exports unchanged).
export const NARROW_NBSP = '\u202F'
// A plain space that a line never breaks at.
export const NO_BREAK = '\u00A0'
const UNIT_GAP = /(\d)[ \u00A0\u202F]+(kW|W|ms|s|tok\/s|TPS\/kW|TPS\/W|TPS)(?![\p{L}\p{N}])/gu

export function joinUnits(text: string): string {
  return text.replace(UNIT_GAP, `$1${NARROW_NBSP}$2`)
}

// A result panel's title as drawn (slice 5, portal-orch's call for task 7; lifted for Releases, slice 6 D146): numbers
// joined to their units (joinUnits), and the bound, its figure and its unit held together, so "≥ 20 tok/s" never
// breaks after "≥" (it did at 375 px). A no-break space after the mark; the figure and the unit are already joined by
// joinUnits' narrow one.
export function panelTitle(title: string): string {
  return joinUnits(title).replace(/([≥≤]) (?=\d)/g, '$1\u00A0')
}
