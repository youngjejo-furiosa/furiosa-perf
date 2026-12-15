// The portal's one CSV writer (slice 7 D118, D122): one cell rule, and the form of the file around it. Explorer's
// Batches CSV uses the sheet form; the Data page's three files use the data form, the old page's bytes.

// A cell as a page hands it over: text, a number or a boolean, nothing, or a list of words (a run's flags).
export type CsvValue = string | number | boolean | null | undefined | readonly string[]

export interface CsvForm {
  // A byte-order mark first, so a spreadsheet reads "×" and "·" as UTF-8.
  readonly bom: boolean
  // What ends every row, the last one included.
  readonly eol: '\n' | '\r\n'
}

// Explorer's Batches CSV (D74): BOM and CRLF, for a spreadsheet.
export const SHEET_CSV: CsvForm = { bom: true, eol: '\r\n' }
// The Data page's files (D118): no BOM and LF, as the old page wrote them (data.js:13-15, :24-26), so the scripts and
// people who read them today read the same bytes. A BOM would turn the first head into "﻿kind" for a reader that
// does not strip it.
export const DATA_CSV: CsvForm = { bom: false, eol: '\n' }

// A text cell a spreadsheet would read as a formula, or as a command it runs: these first (the portal's rule, 14 Dec).
const GUARDED = /^[=+\-@\t\r]/
// What a cell is quoted for (RFC 4180).
const QUOTED = /[",\r\n]/

// One cell. A list is its items joined by one space; null and undefined are empty; a number or a boolean is written
// as JavaScript prints it (1e-7, true). Text, a joined list included, gets an apostrophe first where it starts with
// =, +, -, @, a tab or a CR; a number never does (-1 stays -1, the text "-1" becomes '-1). Then the cell is quoted
// when it holds a quote, a comma, a CR or an LF, its quotes doubled.
export function csvCell(v: CsvValue): string {
  let s: string
  if (v === null || v === undefined) s = ''
  else if (typeof v === 'number' || typeof v === 'boolean') s = String(v)
  else {
    const text = typeof v === 'string' ? v : v.join(' ')
    s = GUARDED.test(text) ? `'${text}` : text
  }
  return QUOTED.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

// A whole file: every row, the head row included, through the one cell rule, joined by commas, each row ended by the
// form's line end, and the form's BOM first.
export function csvText(rows: readonly (readonly CsvValue[])[], form: CsvForm): string {
  return (form.bom ? '﻿' : '') + rows.map((r) => r.map(csvCell).join(',') + form.eol).join('')
}
