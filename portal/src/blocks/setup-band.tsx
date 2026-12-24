// The settings of what a page compares, as a band under its title (layout plan, task 4): groups with a small caption, each
// a row of selects with their labels inside. On a wide page every select has one place and one width, whatever is chosen.
// Below 60rem each group is one line that says what is chosen, with "Change" opening a sheet that holds the same selects,
// their labels above them.
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, Stack } from '@furiosa-ai/ui-kit/components'
import { useId } from 'react'
import type { SelectControl } from '../domain/controls'
import { useWide } from '../shell/use-wide'
import { ControlSelect } from './control-select'
import { LabelledSelect } from './labelled-select'
import './setup-band.css'

export interface BandGroup<K extends string> {
  id: string
  title: string
  // What is chosen, in one line.
  line: string
  // `widest`: every label an option can have, for the select's one width.
  controls: readonly (SelectControl<K> & { said?: string; widest?: readonly string[] })[]
}

export interface SetupBandProps<K extends string> {
  groups: readonly BandGroup<K>[]
  onSelect(key: K, value: string): void
}

export function SetupBand<K extends string>({ groups, onSelect }: SetupBandProps<K>): React.JSX.Element {
  const id = useId()
  const wide = useWide()
  return (
    <div className="setup-band" data-setup={wide ? 'band' : 'lines'}>
      {groups.map((g) => (
        <div key={g.id} role="group" aria-labelledby={`${id}-${g.id}`} className="setup-band-group" data-setup-group={g.id}>
          <p className="setup-band-title" id={`${id}-${g.id}`}>
            {g.title}
          </p>
          {wide ? (
            <div className="setup-band-row">
              {g.controls.map((c) => (
                <LabelledSelect key={c.key} control={c} {...(c.widest && { widest: c.widest })} onChange={onSelect} />
              ))}
            </div>
          ) : (
            <GroupLine group={g} onSelect={onSelect} />
          )}
        </div>
      ))}
    </div>
  )
}

function GroupLine<K extends string>({ group: g, onSelect }: { group: BandGroup<K>; onSelect(key: K, value: string): void }): React.JSX.Element {
  return (
    <div className="setup-band-line">
      <p className="setup-band-said">{g.line}</p>
      <Sheet>
        {/* The kit's SheetTrigger draws a bare button and takes its looks from the Button's classes, as the menus' do. */}
        <SheetTrigger aria-label={`Change ${g.title.toLowerCase()}`} className="ui-button setup-band-change" data-size="sm" data-variant="outline">
          Change
        </SheetTrigger>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>{g.title}</SheetTitle>
          </SheetHeader>
          <Stack gap="md">
            {g.controls.map((c) => c.options.length > 0 && <ControlSelect key={c.key} control={c} onChange={onSelect} />)}
          </Stack>
        </SheetContent>
      </Sheet>
    </div>
  )
}
