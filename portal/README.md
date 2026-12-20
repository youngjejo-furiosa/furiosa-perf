# Benchmark portal

The Daily Benchmark Portal rebuilt on `@furiosa-ai/ui-kit`. It sits beside the old viewer (`furiosa_perf/reporting/viewer`); `furiosa-perf report` does not ship it yet.

## Install

`@furiosa-ai/ui-kit` comes from Furiosa's internal npm registry, which the repo does not name: `package-lock.json` keeps no download addresses (`omit-lockfile-registry-resolved` in `.npmrc`), so npm finds the kit through your own `~/.npmrc`. Once, add the `@furiosa-ai:registry=…` line the kit team gives you to `~/.npmrc`. Then, whenever the registry answers 403 (the token lasts about an hour), log in and install:

```
npx google-artifactregistry-auth --repo-config ~/.npmrc
npm ci
```

`--repo-config ~/.npmrc` is needed: without it the tool reads only this folder's `.npmrc`, finds no registry there and refreshes nothing.

## Fonts

The theme's font files (ABC Favorit, licensed to Furiosa) are not in the repo; they are supplied at publish time. For local work, put the five `.otf` files in `portal/.local/theme-fonts/` (git-ignored), or point `THEME_FONTS` at a folder that holds them. `npm run site:old` assembles `.local/theme/` from `../theme/` and those fonts, and every other script (`dev`, `site`, `parity`, `checks`, `shots`) takes the theme from the site it builds. Without the fonts the pages fall back to the system font.

## Scripts

| Script | Does |
|---|---|
| `npm run site:old` | Builds the reference site `.local/site-old` with the old viewer from the fixtures, using this branch's `furiosa_perf` |
| `npm run dev` | Dev server on http://127.0.0.1:5181/, reading data and theme from `.local/site-old` |
| `npm test`, `npm run typecheck`, `npm run build`, `npm run check` | Unit tests, types, the build, the kit's check |
| `npm run parity`, `npm run checks`, `npm run shots` | Old against new on the same data; browser checks; pictures |
| `npm run gates` | The full gates of a task's end built once and run side by side: parity in lanes (`scripts/parity-lanes.mjs`), the checks in lanes and the export comparison against its plan (`tests/exports-plan.txt`), with their guards (`scripts/gates.mjs`). Opt-in beside `checks` and `parity` |
| `npm run plant -- …` | A planted fault, run only once it is proven built into the served bundle (`scripts/plant.mjs`); red only on a failed assertion, never on a runner's or the machine's failure |

Every server a script starts is on a fixed port (`scripts/ports.mjs`); `PORTAL_PORT_OFFSET=100` moves the whole set (`npm run gates` takes a multiple of 800: its exports run on the set 100 above, its parity lanes on the sets 200, 400 and 600 above). A site assembled by `npm run site` is served only while the source is what its build was made from (`dist/build-inputs.txt`).
