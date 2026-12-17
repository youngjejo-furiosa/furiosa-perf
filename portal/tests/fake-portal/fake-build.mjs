// Stand-in for `vite build`: dist/index.html and dist/index-A.js (src/app.tsx's text), and the build's input list
// when the portal has scripts/build-inputs.mjs.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PORTAL } from './common.mjs'
if (existsSync(join(PORTAL, '.local', 'break-build'))) process.exit(1)
const dist = join(PORTAL, 'dist')
rmSync(dist, { recursive: true, force: true })
mkdirSync(dist)
writeFileSync(join(dist, 'index.html'), '<script src="./index-A.js"></script>')
writeFileSync(join(dist, 'index-A.js'), readFileSync(join(PORTAL, 'src', 'app.tsx'), 'utf8'))
if (existsSync(join(PORTAL, 'scripts', 'build-inputs.mjs'))) {
  const m = await import('./build-inputs.mjs')
  writeFileSync(join(dist, m.BUILD_INPUTS_FILE), m.buildInputs(PORTAL))
}
