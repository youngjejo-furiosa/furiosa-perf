// The pages the app draws. An address may name others (the alias "embed", an unknown name); the old-link reader
// turns those into one of these.
export type PageId = 'summary' | 'explorer' | 'releases' | 'variants' | 'data' | 'run'

// Settings as the address holds them: text, unparsed. Each page reads the keys it uses through a Param.
export type RawSettings = Readonly<Record<string, string>>

// What is shown: the page and the settings it is drawn with.
export interface Route {
  readonly page: PageId
  readonly settings: RawSettings
}

// What an address holds, before the old-link reader: any page name, every key.
export interface Address {
  readonly page: string
  readonly settings: RawSettings
}

export type HistoryMode = 'replace' | 'push'

// null or undefined removes a key; a number is written as text.
export type Patch = Record<string, string | number | null | undefined>
