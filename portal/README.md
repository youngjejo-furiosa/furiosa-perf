# Benchmark portal

The Daily Benchmark Portal rebuilt on `@furiosa-ai/ui-kit`. It sits beside the old viewer (`furiosa_perf/reporting/viewer`); `furiosa-perf report` does not ship it yet.

## Fonts

The theme's font files (ABC Favorit, licensed to Furiosa) are not in the repo; they are supplied at publish time. For local work, put the five `.otf` files in `portal/.local/theme-fonts/` (git-ignored), or point `THEME_FONTS` at a folder that holds them. `npm run site:old` assembles `.local/theme/` from `../theme/` and those fonts, and every other script (`dev`, `site`, `parity`, `checks`, `shots`) takes the theme from the site it builds. Without the fonts the pages fall back to the system font.

## Scripts

| Script | Does |
|---|---|
| `npm run site:old` | Builds the reference site `.local/site-old` with the old viewer from the fixtures, using this branch's `furiosa_perf` |
| `npm run dev` | Dev server on http://127.0.0.1:5181/, reading data and theme from `.local/site-old` |
| `npm test`, `npm run typecheck`, `npm run build`, `npm run check` | Unit tests, types, the build, the kit's check |
| `npm run parity`, `npm run checks`, `npm run shots` | Old against new on the same data; browser checks; pictures |
