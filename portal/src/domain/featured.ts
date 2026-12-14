// The featured models: the hand-picked list the old viewer shows first, per RNGD version (featured.json).
import type { Featured } from '../data/types'

// The featured models of an RNGD version: its own list, else the default one (common.js:20). An explicit empty list is
// its own list. Explorer asks with no version (explorer.js:248), so it reads the default list; RNGD vs GPU asks with
// the RNGD version shown (summary.js:36). Lifted from Explorer's state (slice 5 task 2).
export function featuredFor(featured: Featured, version: string | null): readonly string[] {
  return featured[String(version)] ?? featured['default'] ?? []
}
