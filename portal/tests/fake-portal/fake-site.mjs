// Stand-in for scripts/site.mjs: dist/'s files and a data/ folder into the folder named.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PORTAL } from './common.mjs'
const to = join(PORTAL, process.argv[2])
rmSync(to, { recursive: true, force: true })
mkdirSync(join(to, 'data'), { recursive: true })
for (const f of readdirSync(join(PORTAL, 'dist'))) cpSync(join(PORTAL, 'dist', f), join(to, f))
writeFileSync(join(to, 'data', 'index.json'), '{"generated":"stand-in","runs":[]}')
