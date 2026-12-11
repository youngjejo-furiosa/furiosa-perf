// How a page reads one setting from its raw text and writes it back. A value that is absent or cannot be read is
// undefined; the page then picks its own default, which is never written to the address.
export interface Param<T> {
  read(raw: string | undefined): T | undefined
  write(value: T): string
}

// The text as it is. Run details compares b with String(concurrency) exactly, so "08" is not 8 (run.js:61).
export const textParam: Param<string> = {
  read: (raw) => raw,
  write: (value) => value,
}

// A number above zero, as the old viewer's number inputs accept (common.js:466).
export const positiveNumberParam: Param<number> = {
  read(raw) {
    if (raw === undefined || raw.trim() === '') return undefined
    const value = Number(raw)
    return Number.isFinite(value) && value > 0 ? value : undefined
  },
  write: (value) => String(value),
}
