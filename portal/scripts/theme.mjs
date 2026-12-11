// `npm run site:old` calls this first: assemble .local/theme, the theme the reference site is built with, from the
// repo's theme/ (theme.css and the logo) and the licensed font files, which the repo does not hold. The fonts are
// read from THEME_FONTS, else .local/theme-fonts (git-ignored); without them the site falls back to the system font.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const portal = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const theme = resolve(portal, '..', 'theme')
const fonts = resolve(portal, process.env.THEME_FONTS ?? '.local/theme-fonts')
const to = join(portal, '.local', 'theme')

rmSync(to, { recursive: true, force: true })
cpSync(theme, to, { recursive: true })
const files = existsSync(fonts) ? readdirSync(fonts).filter((n) => /\.(otf|ttf|woff2?)$/.test(n)) : []
if (files.length) {
  mkdirSync(join(to, 'fonts'), { recursive: true })
  for (const name of files) cpSync(join(fonts, name), join(to, 'fonts', name))
  console.log(`theme: ${theme} + ${files.length} fonts from ${fonts} -> ${to}`)
} else {
  console.warn(`theme: no font files in ${fonts}; the site will use the fallback font (see README.md)`)
}
