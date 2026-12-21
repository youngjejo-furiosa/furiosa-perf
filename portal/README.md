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

### Plants

`npm run plant -- --name <n> --file <src/… or scripts/…> --find <text> --put <text> --target <text> [--bundle <text>] [--six] -- <check…>` places one fault, proves it built (a page plant: in the served bundle; a script plant: it typechecks), runs the check under `CHECKS_VERDICT_IDS=1`, and puts the original back. `--target` is required: text of the name of the verdict the plant should turn red, written down before the plant is placed. The plant is red only when a verdict whose name holds that text has its `@@verdict {"status":"FAIL",…}` line in the check's own output; another verdict failing while the target's passed, or a target that named no verdict that ran, is no verdict. Exit 0 red, 1 stayed green, 3 refused, 4 not restored, 5 no verdict (the target's verdict did not fail while another did, the target named nothing that ran, or a `@@diagnostic` line: a runner's or the machine's failure, such as "none ran", a filter that kept no link, a server that could not bind, a job killed, a unit test's time-out; find the cause and run it again).

Two checks besides the browser checks and parity give named verdicts a plant can be judged on:

- **A unit test:** `node scripts/vitest-verdicts.mjs <test file> [-t '<test name>']` prints one verdict per test that ran, named by its full name (its `describe` blocks, then its own name). A test `-t` did not select, or one marked skip or todo, is no verdict, never a FAIL. Nothing selected, a file that does not load, a test ended by its time-out, or vitest's exit disagreeing with its tests is a diagnostic. Each identity line also names the test's file. Example: `npm run plant -- --name band --file src/domain/releases/band.ts --find 'if (step > 1 + band) return' --put 'if (step > 1.021) return' --target 'changeOf 1.02 and 0.98 exactly are inside; a hair past either is not' --bundle 1.021 -- node scripts/vitest-verdicts.mjs src/domain/releases/band.test.ts -t 'a hair past either'`.
- **A record map:** `node scripts/record-rename.mjs --prove <map.json> <saved> <latest>` prints one verdict, `the saved record through the map equals the new record less its new facts, line for line (<saved file name>)`, PASS or FAIL. A map that fits no line, or a replacement that does not stand where the fact it replaces stood, fails it; a file that cannot be read is a diagnostic. As a plant's check, the parity suite writes the record with the fault in place, its own output kept in a log so that only the proof's lines reach the plant, and the latest record is removed first so that a suite that did not finish leaves no record to prove (a diagnostic, not a stale pass): `-- sh -c 'rm -f .local/parity/releases-facts.main.latest.txt; node scripts/parity.mjs --only releases > .local/plant-parity.log 2>&1; node scripts/record-rename.mjs --prove map.json .local/parity/releases-facts.main.txt .local/parity/releases-facts.main.latest.txt'`. Give the proof's verdict as `--target`.

Every server a script starts is on a fixed port (`scripts/ports.mjs`); `PORTAL_PORT_OFFSET=100` moves the whole set (`npm run gates` takes a multiple of 800: its exports run on the set 100 above, its parity lanes on the sets 200, 400 and 600 above). A site assembled by `npm run site` is served only while the source is what its build was made from (`dist/build-inputs.txt`).
