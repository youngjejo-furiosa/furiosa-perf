// The Data page's filters (slice 7 task 5; D107, D109): one raised card under the page head, full width, holding a bar
// named "Filters" (the view bar: the kit's Toolbar pattern, labels above, 24 px between fields, wrapping when narrow)
// with Kind, Task and Hardware, the "Model or version" search, and "Download CSV" at the row's end, an outline button.
// The filters choose the runs for everything under them, so they are the page's card, not one panel's bar. Pure drawing:
// the controls and the words come from domain/data, and every change is reported to the page, which writes it.
import { Button, Card, CardContent, Field, FieldLabel, Input } from '@furiosa-ai/ui-kit/components'
import { useEffect, useId, useRef, useState } from 'react'
import { ViewBar, ViewBarControl } from '../../blocks/view-bar'
import type { SelectControl } from '../../domain/controls'
import type { FilterKey } from '../../domain/data/filters'
import { DATA_WORDS } from '../../domain/data/page'

export interface FilterBarProps {
  // Kind, Task and Hardware (resolveData).
  controls: readonly SelectControl<FilterKey>[]
  // The search the address asks, as written.
  search: string
  // The address the page is drawn on (the store's, written out): the search's draft belongs to it.
  at: string
  onFilter(key: FilterKey, value: string): void
  // The search committed: the field's text, and the address of its last keystroke (none if nothing was typed).
  onSearch(value: string, typedAt: string | undefined): void
  onDownload(): void
}

export function FilterBar({ controls, search, at, onFilter, onSearch, onDownload }: FilterBarProps): React.JSX.Element {
  return (
    <Card data-data-filters="">
      <CardContent>
        <ViewBar
          label={DATA_WORDS.filters}
          end={
            <Button data-data-csv="" variant="outline" onClick={onDownload}>
              {DATA_WORDS.button}
            </Button>
          }
        >
          {controls.map((c) => (
            <ViewBarControl key={c.key} control={c} marked onChange={onFilter} />
          ))}
          <SearchField label={DATA_WORDS.search.label} placeholder={DATA_WORDS.search.placeholder} value={search} at={at} onCommit={onSearch} />
        </ViewBar>
      </CardContent>
    </Card>
  )
}

interface SearchFieldProps {
  label: string
  placeholder: string
  value: string
  at: string
  onCommit(value: string, typedAt: string | undefined): void
}

// The search (D109): typing keeps a draft and writes nothing; Enter, leaving the field and the field's own clear
// button commit it, and focus stays in the field. The draft belongs to the address it was typed on: once the address
// changes (a commit, Back, Forward, any other control), the field shows the address's own search and the draft is
// dropped, and a commit that comes late carries the address it was typed on, so the page writes it nowhere else
// (searchPatch; the plan's Codex review, #9). A kit Input of type search: the kit has no search part, and the browser's
// own clear button fires `search`, which commits at once, where deleting the last character by keyboard waits for Enter.
// ui-kit-gap: a search field (kit ask candidate K57). The kit has no search part, so this is a kit Input of type search:
// the browser draws its own clear button (off the kit's palette), and its native `search` event is the clear's commit.
function SearchField({ label, placeholder, value, at, onCommit }: SearchFieldProps): React.JSX.Element {
  const id = useId()
  const field = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState<{ text: string; at: string } | undefined>(undefined)
  // The address of the last keystroke, read by a commit in the same event as the keystroke (the clear button's input
  // and search events come together, before a redraw).
  const typedAt = useRef<string | undefined>(undefined)
  if (draft !== undefined && draft.at !== at) setDraft(undefined)
  const shown = draft !== undefined && draft.at === at ? draft.text : value
  const commit = useRef(onCommit)
  commit.current = onCommit
  useEffect(() => {
    const el = field.current
    if (!el) return
    const onSearch = () => commit.current(el.value, typedAt.current)
    el.addEventListener('search', onSearch)
    return () => el.removeEventListener('search', onSearch)
  }, [])
  return (
    <Field className="view-bar-item">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        ref={field}
        autoComplete="off"
        className="data-search"
        data-control="q"
        id={id}
        placeholder={placeholder}
        spellCheck={false}
        type="search"
        value={shown}
        onBlur={(event) => onCommit(event.currentTarget.value, typedAt.current)}
        onChange={(event) => {
          typedAt.current = at
          setDraft({ text: event.currentTarget.value, at })
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229) return
          onCommit(event.currentTarget.value, typedAt.current)
        }}
      />
    </Field>
  )
}
