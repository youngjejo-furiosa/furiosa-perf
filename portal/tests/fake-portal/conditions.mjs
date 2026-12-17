// Stand-in for scripts/conditions.mjs.
import { writeFileSync } from 'node:fs'
const at = process.argv.indexOf('--to')
if (at >= 0) writeFileSync(process.argv[at + 1], 'test conditions: stand-in\n')
console.log('test conditions: stand-in')
