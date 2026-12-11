import type { Address } from './types'

// The one place that knows how settings sit in the address. Moving them from "#…" to "?…" is a change here only.
export interface AddressCodec {
  read(address: { hash: string; search: string }): { page: string; settings: Record<string, string> }
  /** What history receives, e.g. "#run?id=…&scen=…". */
  write(address: Address): string
}

// "#page?key=value" with URLSearchParams encoding, read and written as the old viewer does (common.js:297-315): the
// "?" part before the "#" is ignored, the query ends at a second "?", a repeated key keeps its last value.
export const hashCodec: AddressCodec = {
  read({ hash }) {
    const [page = '', query = ''] = hash.replace(/^#/, '').split('?')
    return { page, settings: Object.fromEntries(new URLSearchParams(query)) }
  },
  write({ page, settings }) {
    const query = new URLSearchParams(Object.entries(settings)).toString()
    return '#' + page + (query ? '?' + query : '')
  },
}
