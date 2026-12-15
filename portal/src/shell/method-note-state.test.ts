import { describe, expect, it } from 'vitest'
import { CLOSE_AFTER_MS, escapeOf, nextNote, OPEN_AFTER_MS, type NoteEvent, type NoteState } from './method-note-state'

// "How this is calculated" as a hover-and-press panel (feedback round 1, F13; Codex #11). Three states: closed, open
// because the pointer rests on it (hover), and open because the reader pressed it (pinned).

const STATES: readonly NoteState[] = ['closed', 'hover', 'pinned']

describe('the timings (F13)', () => {
  it('a 150 ms rest opens it; leaving the trigger and the panel closes it after 300 ms', () => {
    expect(OPEN_AFTER_MS).toBe(150)
    expect(CLOSE_AFTER_MS).toBe(300)
  })
})

describe('nextNote', () => {
  const after = (state: NoteState, event: NoteEvent) => nextNote(state, event)

  it('a rest of the pointer opens a closed note as hover; it never changes an open one', () => {
    expect(after('closed', 'rest')).toBe('hover')
    expect(after('hover', 'rest')).toBe('hover')
    expect(after('pinned', 'rest')).toBe('pinned')
  })

  it('the pointer gone (300 ms after leaving the trigger and the panel) closes a hover note, never a pinned one', () => {
    expect(after('hover', 'left')).toBe('closed')
    expect(after('pinned', 'left')).toBe('pinned')
    expect(after('closed', 'left')).toBe('closed')
  })

  it('a press pins a closed note and a hover note (a press while hover-open never closes it); a press on a pinned one closes it', () => {
    expect(after('closed', 'press')).toBe('pinned')
    expect(after('hover', 'press')).toBe('pinned')
    expect(after('pinned', 'press')).toBe('closed')
  })

  it('focus coming into the panel pins a hover note, so the pointer leaving cannot hide what a keyboard is reading', () => {
    expect(after('hover', 'focus-panel')).toBe('pinned')
    expect(after('pinned', 'focus-panel')).toBe('pinned')
    expect(after('closed', 'focus-panel')).toBe('closed')
  })

  it('a dismissal (Esc, a press outside, a scroll that moves the trigger) closes it from every state', () => {
    for (const s of STATES) expect(after(s, 'dismiss')).toBe('closed')
  })
})

describe('escapeOf (Codex #11: Esc returns focus to the note\'s own trigger and never sends it anywhere else)', () => {
  it('a closed note leaves Esc alone', () => {
    expect(escapeOf('closed', true)).toBe('ignore')
    expect(escapeOf('closed', false)).toBe('ignore')
  })

  it('with focus on the trigger or in the panel, the kit closes it and focuses the trigger', () => {
    expect(escapeOf('hover', true)).toBe('to-trigger')
    expect(escapeOf('pinned', true)).toBe('to-trigger')
  })

  it('with focus anywhere else (a power field, say), it closes where focus is: focus does not move', () => {
    expect(escapeOf('hover', false)).toBe('close-in-place')
    expect(escapeOf('pinned', false)).toBe('close-in-place')
  })
})
