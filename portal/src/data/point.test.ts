import { describe, expect, it } from 'vitest'
import { decodeRunFile, toPoint } from './point'
import type { RunFile } from './types'
import aiperf from './samples/run-aiperf.json'
import legacy from './samples/run-legacy.json'
import rerank from './samples/run-rerank.sample.json'
import text from './samples/run-text.sample.json'

// Small copies of real files of the reference site (portal/.local/task-4-samples.py wrote them).
const file = (f: unknown) => f as RunFile

describe('decodeRunFile: {cols, rows, details} back into points (common.js:46-48)', () => {
  it('rebuilds each row by column position and keeps every recorded value in raw', () => {
    const run = decodeRunFile(file(text))
    expect(run.points).toHaveLength(8)
    const p = run.points[0]!
    expect(p.raw['Input Tokens']).toBe(1024)
    expect(p.raw['Concurrent']).toBe(1)
    expect(p.raw['ok']).toBe(true)
    expect(Object.keys(p.raw)).toEqual(text.cols)
    expect(p).toMatchObject({ isl: 1024, osl: 1024, conc: 1, out: 130.843, total: 261.687, reqps: 0.1278 })
    expect(p).toMatchObject({ ttft50: 0.0353, ttft99: 0.0636, tpot50: 7.643, tpot99: 9.936, e2el50: 7.861, e2el99: 11.792 })
    expect(p).toMatchObject({ power: 611.5, duration: 60.5, image: '', batch: 1, ok: true })
  })

  it('keeps the details, and gives {} when the file has none', () => {
    expect(decodeRunFile(file(text)).details.commands?.['1024/1024/16']).toContain('--max-concurrency 16')
    expect(decodeRunFile({ cols: ['Concurrent'], rows: [[1]] }).details).toEqual({})
  })

  it('keeps a null cell as null and leaves a missing column out', () => {
    const run = decodeRunFile({ cols: ['Concurrent', 'ok'], rows: [[1, null], [2, true]] })
    expect(Object.hasOwn(run.points[0]!.raw, 'ok')).toBe(true)
    expect(run.points[0]!.raw['ok']).toBeNull()
    expect(Object.hasOwn(decodeRunFile({ cols: ['Concurrent'], rows: [[1]] }).points[0]!.raw, 'ok')).toBe(false)
  })

  it('reads a real AIPerf run, which names no ISL, OSL or concurrency, without failing', () => {
    const run = decodeRunFile(file(aiperf))
    expect(run.points).toHaveLength(2)
    const p = run.points[0]!
    expect(p.isl).toBeUndefined()
    expect(p.osl).toBeUndefined()
    expect(p.conc).toBeUndefined()
    expect(p.raw['Users']).toBe(16)
    expect(p.raw['Mean ISL']).toBe(2000.4)
    // No output tokens recorded, so it is judged as a pooling point would be: by its total throughput.
    expect(p.ok).toBe(true)
    expect(p.tokText).toBeNull()
  })
})

describe('toPoint: ok as the old viewer judges it (common.js:35-37)', () => {
  const base = { 'Input Tokens': 1024, 'Output Tokens': 1024, Concurrent: 4, 'Output Throughput(tok/s)': 100 }

  it('a point with no ok column is ok when it measured throughput', () => {
    expect(toPoint(base).ok).toBe(true)
  })
  it('a null ok cell is not ok, unlike a missing ok column', () => {
    expect(toPoint({ ...base, ok: null }).ok).toBe(false)
  })
  it('ok false is not ok; ok true is ok', () => {
    expect(toPoint({ ...base, ok: false }).ok).toBe(false)
    expect(toPoint({ ...base, ok: true }).ok).toBe(true)
  })
  it('a point that completed no request is not ok, whatever ok says', () => {
    expect(toPoint({ ...base, ok: true, completed: 0 }).ok).toBe(false)
    expect(toPoint({ ...base, ok: true, completed: null }).ok).toBe(true)
  })
  it('a generating point with no output throughput is not ok', () => {
    expect(toPoint({ ...base, 'Output Throughput(tok/s)': 0 }).ok).toBe(false)
    expect(toPoint({ ...base, 'Output Throughput(tok/s)': null }).ok).toBe(false)
  })
  it('a legacy point (no ok column) with no throughput is not ok', () => {
    const points = decodeRunFile(file(legacy)).points
    expect(points.map((p) => p.ok)).toEqual([true, false])
    expect(points[0]!.power).toBe(231)
  })
})

describe('toPoint: pooling points (embedding and rerank)', () => {
  const points = decodeRunFile(file(rerank)).points

  it('reads the request size, the sequence throughput and tokens per pair', () => {
    const p = points[0]!
    expect(p).toMatchObject({ isl: 256, osl: 0, conc: 1, batch: 10, seq: 245.073, total: 0 })
    // total is 0 here, so tokens per pair cannot be worked out
    expect(p.tokText).toBeNull()
    expect(p.ok).toBe(true)
  })
  it('works out tokens per text when both throughputs are recorded', () => {
    const p = toPoint({ 'Input Tokens': 512, 'Output Tokens': 0, 'Total Throughput(tok/s)': 1000, 'Sequence Throughput(seq/s)': 4 })
    expect(p.tokText).toBe(250)
    expect(p.ok).toBe(true)
    expect(p.batch).toBe(1)
  })
  it('marks the points past the model length (completed 0, ok false) as not ok', () => {
    expect(points.slice(4).map((p) => [p.isl, p.ok])).toEqual([
      [4096, false],
      [4096, false],
    ])
  })
})

describe('toPoint: image-text points', () => {
  it('keeps the image size', () => {
    expect(toPoint({ 'Input Tokens': 768, 'Output Tokens': 1024, Concurrent: 1, Image: '512x512' }).image).toBe('512x512')
  })
})
