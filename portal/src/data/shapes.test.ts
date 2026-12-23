import { describe, expect, it } from 'vitest'
import { decodeRunFile } from './point'
import { detailsKey, parseShape, pointsAt, shapeLabel, shapePhrase } from './shapes'
import type { RunFile } from './types'
import rerank from './samples/run-rerank.sample.json'
import text from './samples/run-text.sample.json'

describe('parseShape (common.js:54-57)', () => {
  it('reads the three kinds of shape', () => {
    expect(parseShape('1024/1024')).toEqual({ isl: 1024, osl: 1024, img: '', batch: 0 })
    expect(parseShape('768/1024@512x512')).toEqual({ isl: 768, osl: 1024, img: '512x512', batch: 0 })
    expect(parseShape('512/0#10')).toEqual({ isl: 512, osl: 0, img: '', batch: 10 })
  })
  it('reads an empty shape as 0/0', () => {
    expect(parseShape('')).toEqual({ isl: 0, osl: 0, img: '', batch: 0 })
  })
})

describe('shapeLabel (common.js:59-64)', () => {
  it('labels generation shapes, with the image size as the preset names it', () => {
    expect(shapeLabel('1024/1024', 'text')).toBe('1024/1024')
    expect(shapeLabel('768/1024@512x512', 'image-text')).toBe('768/1024 with a 512² image')
    expect(shapeLabel('768/1024@640x480', 'image-text')).toBe('768/1024 with a 640×480 image')
    expect(shapeLabel('768/1024@large', 'image-text')).toBe('768/1024 with a large image')
  })
  it('labels pooling shapes by what a request carries', () => {
    expect(shapeLabel('512/0#1', 'embedding')).toBe('ISL 512, 1 text / request')
    expect(shapeLabel('512/0#16', 'embedding')).toBe('ISL 512, 16 texts / request')
    expect(shapeLabel('256/0#10', 'rerank')).toBe('ISL 256, 10 documents / query')
  })
})

describe('pointsAt (common.js:67-70)', () => {
  it('gives the points of one shape, sorted by concurrency', () => {
    const points = decodeRunFile(text as unknown as RunFile).points
    expect(pointsAt(points, '1024/1024').map((p) => p.conc)).toEqual([1, 16, 64, 256])
    expect(pointsAt(points, '128/128').map((p) => p.isl)).toEqual([128, 128, 128, 128])
    expect(pointsAt(points, '2048/128')).toEqual([])
  })
  it('tells request sizes apart for pooling shapes', () => {
    const points = decodeRunFile(rerank as unknown as RunFile).points
    expect(pointsAt(points, '256/0#10').map((p) => [p.conc, p.batch])).toEqual([
      [1, 10],
      [64, 10],
    ])
    expect(pointsAt(points, '256/0#50').map((p) => p.batch)).toEqual([50, 50])
  })
  it('tells images apart', () => {
    const points = decodeRunFile({
      cols: ['Input Tokens', 'Output Tokens', 'Concurrent', 'Image'],
      rows: [
        [768, 1024, 4, '512x512'],
        [768, 1024, 4, '1024x1024'],
        [768, 1024, 1, '512x512'],
      ],
    }).points
    expect(pointsAt(points, '768/1024@512x512').map((p) => p.conc)).toEqual([1, 4])
    expect(pointsAt(points, '768/1024')).toEqual([])
  })
})

describe('detailsKey (site.py _point_key, run.js:46)', () => {
  it('keys a batch by its shape and concurrency, as the site writes the commands', () => {
    expect(detailsKey('1024/1024', 16)).toBe('1024/1024/16')
    expect(detailsKey('768/1024@512x512', 4)).toBe('768/1024@512x512/4')
    expect(detailsKey('512/0#10', 1)).toBe('512/0#10/1')
  })
})

describe('shapePhrase: the shape in a sentence, which has no label to say what the numbers are', () => {
  it('ISL/OSL after the lengths, then the image; Embedding and Rerank say ISL already', () => {
    expect(shapePhrase('1024/1024', 'text')).toBe('1024/1024 ISL/OSL')
    expect(shapePhrase('768/1024@512x512', 'image-text')).toBe('768/1024 ISL/OSL with a 512² image')
    expect(shapePhrase('512/0#16', 'embedding')).toBe('ISL 512, 16 texts / request')
  })
})
