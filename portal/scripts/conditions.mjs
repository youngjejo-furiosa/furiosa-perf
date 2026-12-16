// The test conditions line (tooling task 1; process speed plan, change 1): Chrome's version, the scroll bars and the
// window, read from the browser every check uses, so the next machine drift shows as a one-line difference instead of a
// diagnosis. `npm run gates` prints it first; parity.mjs and browser-checks.mjs print it at the start of a full run and
// keep it beside their records (harness.mjs noteConditions).
//
//   node scripts/conditions.mjs [--to <file>]     print the line (and write it to <file>)
import { writeFileSync } from 'node:fs'
import { launch, run, testConditions } from './harness.mjs'

await run(async () => {
  const args = process.argv.slice(2)
  const to = args[0] === '--to' ? args[1] : undefined
  if (args.length && !to) throw new Error('usage: node scripts/conditions.mjs [--to <file>]')
  const line = await testConditions(await launch())
  if (to) writeFileSync(to, `${line}\n`)
  console.log(line)
  return 0
})
