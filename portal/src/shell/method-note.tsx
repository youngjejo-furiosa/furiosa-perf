// "How this is calculated" (D98): the shared method note under a panel's caption, for RNGD vs GPU and Releases. A kit
// Collapsible, closed at first. Once the reader opens or closes it, that choice is kept for the visit (this module
// lives as long as the page is open) and not in the address: a metric change keeps it, a reload closes it. `id` names
// the note, so each page's note keeps its own state. (Task 5 of feedback round 1 makes it a panel that opens on hover
// and on press.)
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@furiosa-ai/ui-kit/components'
import { useState, type ReactNode } from 'react'
import './method-note.css'

export interface MethodNoteProps {
  id: string
  // The method, in sentences; each line its own element.
  children: ReactNode
}

const openById = new Map<string, boolean>()

export function MethodNote({ id, children }: MethodNoteProps): React.JSX.Element {
  const [open, setOpen] = useState(() => openById.get(id) ?? false)
  return (
    <Collapsible
      className="method-note"
      open={open}
      onOpenChange={(next) => {
        openById.set(id, next)
        setOpen(next)
      }}
    >
      <CollapsibleTrigger>How this is calculated</CollapsibleTrigger>
      <CollapsibleContent className="method-note-body">{children}</CollapsibleContent>
    </Collapsible>
  )
}
