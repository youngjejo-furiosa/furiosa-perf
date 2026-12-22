import { describe, expect, it } from 'vitest'
import { currentNavPage, NAV_PAGES, PAGE_TITLES } from './pages'

describe('the page links', () => {
  it('are the five pages, in the old viewer\'s order and words (viewer/index.html:13-19)', () => {
    expect(NAV_PAGES).toEqual([
      { id: 'summary', label: 'RNGD vs GPU' },
      { id: 'explorer', label: 'Explorer' },
      { id: 'releases', label: 'Releases' },
      { id: 'variants', label: 'Variants' },
      { id: 'data', label: 'Data' },
    ])
  })

  it('give every page a title, Run details included', () => {
    expect(PAGE_TITLES).toEqual({
      summary: 'RNGD vs GPU',
      explorer: 'Explorer',
      releases: 'Releases',
      variants: 'Variants',
      data: 'Data',
      run: 'Run details',
    })
  })
})

describe('the current link', () => {
  it('is the page the address names, for each of the five', () => {
    for (const { id } of NAV_PAGES) expect(currentNavPage(id)).toBe(id)
  })

  it('is none on Run details, which has no link (common.js:319)', () => {
    expect(currentNavPage('run')).toBeNull()
  })

  // Slice 8 task 2 (the designer, 22 Dec): an old #embed link shows Explorer on Embedding, and marks it.
  it('is Explorer on an old #embed link, which shows Explorer under another name', () => {
    expect(currentNavPage('embed')).toBe('explorer')
  })

  it('is none for a name that is no page', () => {
    expect(currentNavPage('nowhere')).toBeNull()
    expect(currentNavPage('')).toBeNull()
    expect(currentNavPage('toString')).toBeNull()
  })
})
