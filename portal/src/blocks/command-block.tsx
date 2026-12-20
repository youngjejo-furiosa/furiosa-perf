import { Button, Stack } from '@furiosa-ai/ui-kit/components'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { shownCommand } from '../domain/commands'
import './command-block.css'
import './hidden-text.css'
import { writeClipboard } from '../shell/clipboard'

// How long Copy reads "Copied" (run.js:93 waits 1200 ms).
export const COPIED_MS = 1200

export interface CommandBlockProps {
  // One line, already portable: shown one option per line, copied as one line.
  command: string
  // Names the block for assistive technology, e.g. "Server command".
  label: string
  // The muted line at the left of the head row.
  caption?: ReactNode
  copyLabel?: string
}

// A command with its Copy button, the same wherever it appears: Run details' Server and Benchmark panels, and the
// run drawer later. Copy keeps the old viewer's behaviour (run.js:89-94): it writes the command to the clipboard,
// and on success its label reads "Copied" for a moment; there is no toast, which could sit under the drawer's
// sheet. A visually hidden status says "Copied" too, so assistive technology announces it.
export function CommandBlock({ command, label, caption, copyLabel = 'Copy' }: CommandBlockProps): React.JSX.Element {
  // The command last written to the clipboard. "Copied" shows only while that is the command in the block: picking
  // another batch shows its command with a plain Copy, as the old page redrew it (Codex review, 11 Dec).
  const [copiedText, setCopiedText] = useState<string | null>(null)
  const copied = copiedText === command
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  function copy(): void {
    const written = command
    // As before, a clipboard that refuses leaves the label as it is.
    writeClipboard(written).then(
      () => {
        clearTimeout(timer.current)
        setCopiedText(written)
        timer.current = setTimeout(() => setCopiedText(null), COPIED_MS)
      },
      () => {},
    )
  }

  return (
    <Stack aria-label={label} className="command-block" gap="sm" role="group">
      <Stack align="center" direction="row" gap="md" justify={caption === undefined ? 'end' : 'between'}>
        {caption !== undefined && <span className="command-block-caption">{caption}</span>}
        <Button onClick={copy} size="sm" type="button" variant="outline">
          {copied ? 'Copied' : copyLabel}
        </Button>
      </Stack>
      {/* ui-kit-gap: a block of code with a copy button (kit ask K11). The kit's Code is for inline text only;
          its guide says a multi-line block is the app's own <pre>, styled from tokens (command-block.css). */}
      <pre className="command-block-text">{shownCommand(command)}</pre>
      <span role="status" className="hidden-text">
        {copied ? 'Copied' : ''}
      </span>
    </Stack>
  )
}
