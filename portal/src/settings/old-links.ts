import type { PageId, Patch, Route } from './types'

export const DEFAULT_PAGE: PageId = 'summary'

export type PageTranslator = (settings: Record<string, string>) => { page: PageId; settings: Record<string, string> }

const EMBED_TASKS = new Set(['embedding', 'rerank'])
const as = (page: PageId): PageTranslator => (settings) => ({ page, settings: { ...settings } })

// One entry per page name the old viewer knew (its PAGES), and the alias "embed". Every key of the address is kept:
// the old router passes the whole query to the page (common.js:302). Slice 2 adds Explorer's rules here.
export const OLD_LINKS: Readonly<Record<string, PageTranslator>> = {
  summary: as('summary'),
  explorer: as('explorer'),
  releases: as('releases'),
  variants: as('variants'),
  data: as('data'),
  run: as('run'),
  // Old links: #embed opens Explorer on a copy of every setting, with task forced to embedding unless it already
  // names one of the two embedding tasks (embed.js:6, 170).
  embed: (settings) => ({
    page: 'explorer',
    settings: { ...settings, task: settings.task !== undefined && EMBED_TASKS.has(settings.task) ? settings.task : 'embedding' },
  }),
}

const known = (page: string) => Object.hasOwn(OLD_LINKS, page)

// What an address shows. An empty or unknown page shows Summary with its settings (common.js:301). Running it again
// on its own result gives the same result.
export function readOldLink(page: string, settings: Record<string, string>): Route {
  const translate = OLD_LINKS[known(page) ? page : DEFAULT_PAGE] ?? as(DEFAULT_PAGE)
  return translate(settings)
}

// The page name that later writes put in the address. The old router keeps a known name, "embed" included, and
// writes Summary's name after an unknown one (common.js:301, 307, 314).
export function addressPageOf(page: string): string {
  return known(page) ? page : DEFAULT_PAGE
}

// The setting an alias decides for the page it opens: #embed decides the task (embed.js:170).
const ALIAS_DECIDES: Readonly<Record<string, string>> = { embed: 'task' }

// The page name the address takes after a change. An alias keeps its name, as the old router does, until a change
// names a value for the setting the alias decides: the address then becomes the page it shows, so that the choice
// is written where a reload reads it (Codex 15). An old inbound #embed link still opens Embedding.
export function addressPageAfter(page: string, patch: Patch): string {
  const decides = ALIAS_DECIDES[page]
  if (decides === undefined) return page
  const value = patch[decides]
  return value === null || value === undefined ? page : readOldLink(page, {}).page
}
