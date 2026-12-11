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
