// The head of a ranked list (layout plan, task 3): the model search, the "Featured | All" switch beside it, and under them
// the line that says how many models are listed. One fixed row on RNGD vs GPU and Releases, first in the result panel and
// drawn whatever the panel holds, so it keeps its place and the field keeps its focus while the rows under it come, go
// and load. The words and the counts are domain/model-list.ts's.
//
// In the field, Enter chooses the first match where a row can be chosen, Down goes into the list, Escape clears. The
// switch isn't drawn where no featured list applies (A9); the field is as wide with it as without.
import { Button, InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@furiosa-ai/ui-kit/components'
import { MagnifyingGlass } from '@phosphor-icons/react/dist/ssr/MagnifyingGlass'
import { X } from '@phosphor-icons/react/dist/ssr/X'
import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import type { SelectControl } from '../domain/controls'
import type { ModelListView } from '../domain/model-list'
import { useFocusHandedOn } from './focus-kept'
import { OptionSwitch } from './option-switch'
import './model-search.css'

export const SEARCH_MODELS = 'Search models'
export const CLEAR_SEARCH = 'Clear search'

type ShowChoice = Pick<SelectControl, 'label' | 'value' | 'options'>

export interface ModelSearchProps {
  // The search as typed.
  q: string
  // The switch: Featured or All; none where no featured list applies.
  show: ShowChoice | undefined
  // The line under the search; none while the result loads, when its room is kept.
  view: Pick<ModelListView<unknown>, 'count' | 'inAll'> | undefined
  onSearch(q: string): void
  onShow(value: string): void
  // Under the count, what the list is ordered by, in words or as the menu that chooses it (order-menu.tsx); '' keeps the
  // line's place and says nothing; no line by default.
  order?: ReactNode
  // Enter with a text typed: the first match. None where rows are not chosen.
  onFirst?: (() => void) | undefined
  // Down: into the list.
  onEnterList(): void
  // The search goes while focus is in it: where focus goes instead (focusBeside).
  onFocusLost?: (() => void) | undefined
}

// Into a list drawn under the search: its pressed row, else its first (data-shown-row); on a narrow page the select that
// stands for the list (model-picker.tsx).
export function focusList(panel: HTMLElement | null): void {
  const row = panel?.querySelector<HTMLElement>('[data-shown-row][aria-pressed="true"]') ?? panel?.querySelector<HTMLElement>('[data-shown-row], [data-model-picker="select"] [data-control="pick"]')
  row?.focus()
}

// Where focus goes when the control that had it is gone: the search field where it is drawn, else the bar's Metric, the
// nearest control before it, which the bar always draws.
export function focusBeside(panel: HTMLElement | null): void {
  const control = panel?.querySelector<HTMLElement>('[data-model-search] [data-control="q"]') ?? panel?.querySelector<HTMLElement>('[role="toolbar"] [data-control="metric"]')
  control?.focus({ preventScroll: true })
}

const composing = (event: KeyboardEvent) => event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229

export function ModelSearch({ q, show, view, order, onSearch, onShow, onFirst, onEnterList, onFocusLost }: ModelSearchProps): React.JSX.Element {
  const field = useRef<HTMLInputElement>(null)
  const whole = useRef<HTMLDivElement>(null)
  useFocusHandedOn(whole, onFocusLost)
  const toField = () => field.current?.focus({ preventScroll: true })
  return (
    <div className="model-search" data-model-search="" ref={whole}>
      <div className="model-search-row">
        <InputGroup className="model-search-field">
          <InputGroupAddon>
            <MagnifyingGlass aria-hidden="true" size={16} weight="light" />
          </InputGroupAddon>
          <InputGroupInput
            ref={field}
            aria-label={SEARCH_MODELS}
            autoComplete="off"
            data-control="q"
            placeholder={SEARCH_MODELS}
            spellCheck={false}
            value={q}
            onChange={(event) => onSearch(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (composing(event)) return
              if (event.key === 'Enter' && q.trim() !== '') onFirst?.()
              else if (event.key === 'ArrowDown') onEnterList()
              else if (event.key === 'Escape' && q !== '') onSearch('')
              else return
              event.preventDefault()
            }}
          />
          {q !== '' && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                aria-label={CLEAR_SEARCH}
                size="icon-sm"
                variant="ghost"
                onClick={() => {
                  toField()
                  onSearch('')
                }}
              >
                <X aria-hidden="true" size={16} weight="light" />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
        {show && <OptionSwitch control={{ ...show, key: 'show' }} onChange={onShow} />}
      </div>
      <p className="model-search-count" data-model-count="" role="status">
        {view?.count}
        {view?.inAll && (
          <>
            {view.count !== '' && ', '}
            <Button
              className="model-search-more"
              variant="link"
              // The button goes once All is chosen: focus goes to the search it carries over.
              onClick={() => {
                toField()
                onShow('all')
              }}
            >
              {view.inAll.text}
            </Button>
          </>
        )}
      </p>
      {order !== undefined && (
        // A box, not a paragraph: a menu's list is drawn inside it.
        <div className="model-search-order" data-model-order="">
          {order}
        </div>
      )}
    </div>
  )
}

// The place of a search that has nothing to search (nothing is ranked): kept, so nothing under it moves when a setting
// brings the list back.
export function ModelSearchRoom({ order = false }: { order?: boolean }): React.JSX.Element {
  return (
    <div aria-hidden="true" className="model-search" data-not-drawn="q show">
      <div className="model-search-row model-search-row-room" />
      <p className="model-search-count" />
      {order && <div className="model-search-order" />}
    </div>
  )
}
