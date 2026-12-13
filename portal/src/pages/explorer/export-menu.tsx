// The Export menu in the chart panel's head (D71; slice 4 task 11): a kit DropdownMenu whose trigger reads "Export",
// takes its arrow from `caret` and its look from the button classes (the kit's toolbar pattern), and whose menu is
// named "Export". Four items: "Chart as PNG", "Chart as SVG", "Table as CSV" and "Copy link". The first three are
// disabled while they cannot run (exportReady), and one line under the items says why (exportWhy), read with each
// disabled item. A menu closes on a choice and the kit puts focus back on the trigger; what an item did is said in a
// toast by the page (D75). Pure drawing: what each item does is the page's (use-export.tsx).
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@furiosa-ai/ui-kit/components'
import { useId } from 'react'
import './export-menu.css'

export interface ExportMenuProps {
  // Which files can be written now (exportReady).
  ready: { picture: boolean; csv: boolean }
  // Why an item is disabled (exportWhy); none when every item can run.
  why?: string
  onPicture(kind: 'png' | 'svg'): void
  onCsv(): void
  onCopyLink(): void
}

export function ExportMenu({ ready, why, onPicture, onCsv, onCopyLink }: ExportMenuProps): React.JSX.Element {
  const id = useId()
  const whyId = `${id}-why`
  const off = (on: boolean) => (on ? {} : { disabled: true, 'aria-describedby': why === undefined ? undefined : whyId })
  return (
    <DropdownMenu>
      <DropdownMenuTrigger caret className="ui-button" data-variant="outline" data-size="default">
        Export
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" aria-label="Export">
        <DropdownMenuItem {...off(ready.picture)} onClick={() => onPicture('png')}>
          Chart as PNG
        </DropdownMenuItem>
        <DropdownMenuItem {...off(ready.picture)} onClick={() => onPicture('svg')}>
          Chart as SVG
        </DropdownMenuItem>
        <DropdownMenuItem {...off(ready.csv)} onClick={onCsv}>
          Table as CSV
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onCopyLink}>Copy link</DropdownMenuItem>
        {why !== undefined && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel id={whyId} className="export-menu-why" data-export-why="">
              {why}
            </DropdownMenuLabel>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
