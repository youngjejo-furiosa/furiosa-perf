/// <reference types="vitest/config" />
import { createReadStream, statSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { BUILD_INPUTS_FILE, buildInputs } from './scripts/build-inputs.mjs'
import { PORTS, shifted } from './scripts/ports.mjs'

const here = fileURLToPath(new URL('.', import.meta.url))

// The site the dev server takes its data from: `npm run site:old` builds it with the old viewer from the fixtures
// and tests/results-extra. PORTAL_SITE points the dev server at another site folder.
const SITE = resolve(here, process.env.PORTAL_SITE ?? '.local/site-old')
// What a site holds besides the app (D8): the data, the theme and the featured list.
const SITE_FILES = /^\/(data\/.+|theme\/.+|featured\.json)$/
const TYPES: Record<string, string> = {
  '.json': 'application/json',
  '.css': 'text/css',
  '.otf': 'font/otf',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
}

// In development, data/, theme/ and featured.json are read from the site folder, so the app loads them by the same
// relative paths as when it sits in a site. Nothing of the site goes into the build.
const siteFiles: Plugin = {
  name: 'portal-site-files',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const path = decodeURIComponent((req.url ?? '').split('?')[0] ?? '')
      if (!SITE_FILES.test(path)) return next()
      const file = resolve(SITE, `.${path}`)
      let found = false
      try {
        found = file.startsWith(SITE + sep) && statSync(file).isFile()
      } catch {
        found = false
      }
      if (!found) {
        res.statusCode = 404
        res.end('Not found')
        return
      }
      res.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream')
      res.setHeader('Cache-Control', 'no-cache')
      createReadStream(file).pipe(res)
    })
  },
}

// The site's theme/theme.css declares the fonts. It is linked after the built stylesheet so it comes last, and it
// is added here rather than written in index.html so that Vite never looks for it: it does not exist at build time.
const themeLast: Plugin = {
  name: 'portal-theme-last',
  transformIndexHtml: {
    order: 'post',
    handler: () => [{ tag: 'link', attrs: { rel: 'stylesheet', href: 'theme/theme.css' }, injectTo: 'head' }],
  },
}

// The build writes the list of what it was built from (every file of src/ but tests, and the files beside it, each
// with its SHA-256) into dist/, so the stale-site guard can tell a site built from this tree from one whose source
// has since been deleted, added to or replaced, whatever the files' times say (scripts/build-inputs.mjs; tooling task
// 1b, the Codex review of tooling task 1, #9). It is taken when the build starts, so an edit made during the build
// shows as a difference too.
let inputs = ''
const buildInputsList: Plugin = {
  name: 'portal-build-inputs',
  apply: 'build',
  buildStart() {
    inputs = buildInputs(here)
  },
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: BUILD_INPUTS_FILE, source: inputs })
  },
}

export default defineConfig({
  // Relative paths, so a site works from any folder of any static server.
  base: './',
  plugins: [react(), siteFiles, themeLast, buildInputsList],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // Flat: index.html, one script and one stylesheet side by side (`write_viewer` copies files, not folders).
    assetsDir: '',
    // No file is inlined or split off: fonts come from the theme, and the app has no other assets.
    assetsInlineLimit: 0,
  },
  // The fixed ports, moved by PORTAL_PORT_OFFSET for a second port set (scripts/ports.mjs; tooling task 1).
  server: { host: '127.0.0.1', port: shifted(PORTS.dev), strictPort: true },
  preview: { host: '127.0.0.1', port: shifted(PORTS.preview), strictPort: true },
  // Unit tests in at most four worker processes (tooling task 2b): a run sized to the machine started about 17 workers of
  // 1.5 to 2.4 GB each, which outlived the run that started them and pushed the machine into swap.
  test: { pool: 'forks', maxWorkers: 4 },
})
