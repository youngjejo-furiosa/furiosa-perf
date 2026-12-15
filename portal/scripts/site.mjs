// `npm run site`: assemble .local/site-new from the build (dist/) and the reference site's data/, theme/ and
// featured.json, the layout a published site has (D8), to prove the build works under any plain static server.
// It refuses a build that is not flat or that holds a font or data, since a site copies dist/ file by file.
//
//   node scripts/site.mjs [<folder>]     PORTAL_SITE names the site the data is copied from (default .local/site-old)
//
// The folder written is optional (slice 6, D147): by default the new site of the data's own set, .local/site-new for
// the main set and .local/site-six-new for the six set (`npm run site:six`). The set is read from the data's index,
// and one set's data is never written into the other's folder, nor into an old site (scripts/site-sets.mjs).
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { dirname, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setOfIndex, siteTarget } from './site-sets.mjs'

const portal = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(portal, 'dist')
const from = resolve(portal, process.env.PORTAL_SITE ?? '.local/site-old')

const FONTS = new Set(['.otf', '.ttf', '.woff', '.woff2', '.eot'])

/** @param {string} message */
function fail(message) {
  console.error(`site: ${message}`)
  process.exit(1)
}

if (!existsSync(join(dist, 'index.html'))) fail('no dist/index.html; run `npm run build` first')
if (!existsSync(join(from, 'data', 'index.json'))) fail(`no data/index.json in ${from}; run \`npm run site:old\` first`)
/** @type {string} */
let to = ''
try {
  to = siteTarget(portal, setOfIndex(JSON.parse(readFileSync(join(from, 'data', 'index.json'), 'utf8')).runs ?? []), process.argv[2])
} catch (e) {
  fail(e instanceof Error ? e.message : String(e))
}

// The folder written is emptied first, so the site it copies from must lie wholly outside it, and must not hold it.
const inside = (/** @type {string} */ a, /** @type {string} */ b) => a === b || a.startsWith(b + sep)
if (inside(from, to) || inside(to, from)) fail(`PORTAL_SITE (${from}) overlaps ${to}, which is emptied first; name another site`)

const built = readdirSync(dist, { withFileTypes: true })
const folders = built.filter((e) => e.isDirectory()).map((e) => e.name)
if (folders.length) fail(`dist/ is not flat: ${folders.join(', ')}`)
const unwanted = built.map((e) => e.name).filter((n) => FONTS.has(extname(n)) || extname(n) === '.json')
if (unwanted.length) fail(`dist/ holds a font or data: ${unwanted.join(', ')}`)

rmSync(to, { recursive: true, force: true })
mkdirSync(to, { recursive: true })
for (const e of built) cpSync(join(dist, e.name), join(to, e.name))
for (const name of ['data', 'theme', 'featured.json']) {
  if (existsSync(join(from, name))) cpSync(join(from, name), join(to, name), { recursive: true })
}
console.log(`site: ${built.length} built files + data/, theme/, featured.json from ${from} -> ${to}`)
