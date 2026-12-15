import { describe, expect, it } from 'vitest'
import { createRegionMemory, restoreStep } from './region-memory'

// F8 (feedback round 1; Codex #9): each region's scroll is remembered per history entry (the store's entry id), and put
// back on Back and Forward once the page has drawn enough to hold it: never before, which would clamp it.

describe('createRegionMemory', () => {
  it('keeps each region of each entry apart', () => {
    const m = createRegionMemory()
    m.save('a', 'main', 300)
    m.save('a', 'column', 120)
    m.save('b', 'main', 40)
    expect(m.load('a', 'main')).toBe(300)
    expect(m.load('a', 'column')).toBe(120)
    expect(m.load('b', 'main')).toBe(40)
    expect(m.load('b', 'column')).toBeUndefined()
    expect(m.load('c', 'main')).toBeUndefined()
  })

  it('a later save of the same region replaces the earlier', () => {
    const m = createRegionMemory()
    m.save('a', 'main', 300)
    m.save('a', 'main', 0)
    expect(m.load('a', 'main')).toBe(0)
  })
})

describe('restoreStep', () => {
  it('puts the scroll back at once when the region can already hold it', () => {
    expect(restoreStep(300, 900)).toEqual({ top: 300, done: true })
    expect(restoreStep(900, 900)).toEqual({ top: 900, done: true })
  })

  it('while the page is still too short: goes as far as it can and waits', () => {
    expect(restoreStep(3200, 0)).toEqual({ top: 0, done: false })
    expect(restoreStep(3200, 1200)).toEqual({ top: 1200, done: false })
  })

  it('half a pixel short (a rounded scroll height) is close enough', () => {
    expect(restoreStep(300.4, 300)).toEqual({ top: 300, done: true })
  })
})
