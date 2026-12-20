import { afterEach, describe, expect, it, vi } from 'vitest'
import { writeClipboard } from './clipboard'

// Feedback round 1 task 13 (Codex code review #13): where the browser gives no clipboard (an address that is not a
// secure origin, as a report served over plain HTTP on a machine's address), a copy is a refusal the caller already
// handles (a rejected promise), never a throw out of the button's press.
afterEach(() => vi.unstubAllGlobals())

describe('writeClipboard', () => {
  it('writes the text where the browser gives a clipboard', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    await expect(writeClipboard('b32 metrics')).resolves.toBeUndefined()
    expect(writeText).toHaveBeenCalledWith('b32 metrics')
  })

  it('refuses, without throwing, where there is no clipboard', async () => {
    vi.stubGlobal('navigator', {})
    let p: Promise<void> | undefined
    expect(() => (p = writeClipboard('x'))).not.toThrow()
    await expect(p).rejects.toThrow(/no clipboard/)
  })

  it('refuses, without throwing, where the clipboard throws at once', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: () => { throw new Error('denied') } } })
    let p: Promise<void> | undefined
    expect(() => (p = writeClipboard('x'))).not.toThrow()
    await expect(p).rejects.toThrow(/denied/)
  })

  it('refuses where the clipboard refuses', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: () => Promise.reject(new Error('blocked')) } })
    await expect(writeClipboard('x')).rejects.toThrow(/blocked/)
  })
})
