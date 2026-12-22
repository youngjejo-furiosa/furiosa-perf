// The view bar (chart controls placement, option A; designer, 14 Dec): the controls of how a result is shown, as a row
// on the result's own panel, above its title, so what is exported under it stays one block. Explorer's chart card
// holds one (Y axis · metric, X axis, Y scale, Rack chart, "More", and Export at its end); RNGD vs GPU's and Releases'
// result panels take the same part for their view controls (Metric, Show, Sort by).
//
// Built on the kit's Toolbar pattern (dist/patterns/toolbar.tsx, @furiosa-ai/ui-kit 0.1.0), kept as it is:
//   - `role="toolbar"` and an `aria-label` on the row, the kit's Stack, a row that wraps;
//   - the actions (`end`) pushed to the far end with no rule before them, so when the row wraps on a narrow screen they
//     move to the next line whole;
//   - a labelled menu button gets its arrow from `caret` and its look from the Button classes, so it is one height
//     with the rest; every control is the one (default) size.
// Changes from the pattern:
//   - The controls are labelled fields, not icons, so no Tooltip. Each label sits above its control, as in the side
//     column and as the old page's top row had them: at 1440 the bar is then one row (beside, it took three).
//   - The row lines its items up on their bottom edge, so "More" and the actions, which have no label, sit level with
//     the controls.
//   - The controls are the row's own children, not a group of their own: a group would take a whole line once it
//     wrapped and leave the actions alone on the next. No separators: one would be left at a line's end.
//   - The actions are pushed to the end by their own margin, not by `justify="between"`, so they stay at the right
//     when they start a line.
// It is not sticky: it moves with its panel.
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Field,
  FieldDescription,
  FieldLabel,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Stack,
  Switch,
} from '@furiosa-ai/ui-kit/components'
import { Fragment, useId, useState, type ReactNode } from 'react'
import type { SelectControl } from '../domain/controls'
import { ChipRow, type ChipOption } from './chip-row'
import { NO_CHOICE } from './control-select'
import { EVERY_DIGIT } from './server-power-fields'
import { TypedNumberField } from './typed-number-field'
import './hidden-text.css'
import './view-bar.css'

export interface ViewBarProps {
  // The toolbar's name, read by assistive technology ("Chart controls").
  label: string
  // The view controls, in order: ViewBarControl, ViewBarSelect, ViewBarChips, ViewBarSwitch, ViewBarMenu, or any control
  // of the same height.
  children: ReactNode
  // The actions at the far end (Explorer's Export menu); none on a panel that has none.
  end?: ReactNode
}

export function ViewBar({ label, children, end }: ViewBarProps): React.JSX.Element {
  return (
    <Stack align="end" aria-label={label} direction="row" gap="lg" role="toolbar" wrap>
      {children}
      {end !== undefined && <div className="view-bar-end">{end}</div>}
    </Stack>
  )
}

export interface ViewBarChipsProps {
  label: string
  options: readonly ChipOption[]
  // The pressed chip.
  value: string
  onChange(value: string): void
  // Every chip disabled: the control does not apply here. The chosen chip still shows pressed; `reason` says why, on
  // a line under the chips that describes the group.
  disabled?: boolean
  reason?: string
  // The chips in a sideways scroll area of this name, for a row that may be wider than the bar (a narrow window, long
  // choices): it scrolls in place of widening the page. Without it the row keeps its width and the bar wraps around it.
  scrollLabel?: string
  // A marker the checks read on the item, such as data-models-switch (RNGD vs GPU's and Releases' Models, F17).
  [data: `data-${string}`]: string | undefined
}

// A few choices, one pressed: the portal's chip row (the kit's ToggleGroup), its label above it.
export function ViewBarChips({ label, options, value, onChange, disabled = false, reason, scrollLabel, ...data }: ViewBarChipsProps): React.JSX.Element {
  return (
    <div className="view-bar-item" {...data}>
      <ChipRow label={label} options={options} value={value} disabled={disabled} note={reason} scrollLabel={scrollLabel} onChange={onChange} />
    </div>
  )
}

export interface ViewBarSwitchProps {
  label: string
  checked: boolean
  onCheckedChange(checked: boolean): void
  // The switch disabled: the choice does not apply here. Its state still shows; `reason` says why, on a line under it
  // that describes it (as ViewBarChips).
  disabled?: boolean
  reason?: string
}

// An on/off choice (feedback round 1, F27: Explorer's "Rack chart"; designer, 16 Dec, "a toggle switch UI instead of
// text"): the kit's Switch at its default size (30 × 16 px), its label above it as every label on the bar, tied by
// htmlFor, so the label names it and a press on the words flips it. No "Off" or "On" is written: the kit's switch is
// hollow when off and filled when on, and its role says which. Space and Enter flip it (a button), and focus stays on
// it. It sits at the start of a box as tall as the bar's other controls, centred in that height (view-bar.css), so its
// label is level with theirs and its middle with theirs.
export function ViewBarSwitch({ label, checked, onCheckedChange, disabled = false, reason }: ViewBarSwitchProps): React.JSX.Element {
  const id = useId()
  const why = reason === undefined ? undefined : `${id}-why`
  return (
    <Field className="view-bar-item">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="view-bar-switch">
        <Switch
          aria-describedby={why}
          checked={checked}
          disabled={disabled || undefined}
          id={id}
          onCheckedChange={(next) => {
            if (!disabled) onCheckedChange(next)
          }}
        />
      </div>
      {why !== undefined && <FieldDescription id={why}>{reason}</FieldDescription>}
    </Field>
  )
}

export interface ViewBarSelectProps {
  label: string
  value: string
  // Called with the value chosen; the caller checks it is one of its own.
  onValueChange(value: string): void
  // The list: the kit's SelectItem, SelectGroup, SelectLabel and SelectSeparator, as the caller groups them.
  children: ReactNode
  // Written on the trigger as `data-control`, for checks that read a control by its key; none by default.
  marker?: string
  // Nothing to choose: the trigger disabled, and `placeholder` shown where no option has the value.
  disabled?: boolean
  placeholder?: string
  // Why the trigger is disabled on its value, describing it for assistive technology (Releases' Sort by in the arrows
  // view); the page says it in words a reader sees elsewhere (its method note). None by default: no description.
  reason?: string
}

// A choice among many: the kit's Select, its label above it naming the trigger and the list it opens.
export function ViewBarSelect({ label, value, onValueChange, children, marker, disabled, placeholder, reason }: ViewBarSelectProps): React.JSX.Element {
  const id = useId()
  const why = reason === undefined ? undefined : `${id}-why`
  return (
    <Field className="view-bar-item">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select disabled={disabled} value={value} onValueChange={onValueChange}>
        <SelectTrigger aria-describedby={why} className="view-bar-select" data-control={marker} id={id}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent aria-label={label}>{children}</SelectContent>
      </Select>
      {/* Words for assistive technology only (the shared hidden-text class, K83). */}
      {why !== undefined && (
        <span className="hidden-text" id={why}>
          {reason}
        </span>
      )}
    </Field>
  )
}

export interface ViewBarNumberProps {
  label: string
  // null: the field is empty, and `placeholder` shows.
  value: number | null
  step: number
  placeholder?: string
  // The address the field is drawn on, and the one a figure was typed on (TypedNumberField).
  at: string | undefined
  onValueChange(value: number | null, typedAt?: string): void
  // Written on the field as `data-control`, for the checks.
  marker?: string
}

// A figure of zero or more (slice 8, D157: Embedding and Rerank's E2EL limit): the kit's NumberField at a fixed width, its
// label above it, every digit shown as typed.
export function ViewBarNumber({ label, value, step, placeholder, at, onValueChange, marker }: ViewBarNumberProps): React.JSX.Element {
  const id = useId()
  return (
    <Field className="view-bar-item">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <TypedNumberField className="view-bar-number" data-control={marker} formatOptions={EVERY_DIGIT} id={id} min={0} step={step} placeholder={placeholder} value={value} at={at} onValueChange={onValueChange} />
    </Field>
  )
}

export interface ViewBarControlProps<K extends string> {
  control: SelectControl<K>
  onChange(key: K, value: string): void
  // The trigger carries the key in `data-control` (Data's filters, for the checks). Off by default, so RNGD vs GPU's
  // Metric and Show keep the markup they had (Codex #7 on the slice 7 plan: its reader finds them by label).
  marked?: boolean
  // The control is fixed on its value here, for this reason (Releases' Sort by in the arrows view, plan review Codex
  // #8): drawn disabled, showing the value, the reason describing it. None by default.
  fixed?: string | undefined
}

// A select control on a bar (slice 7 D122: RNGD vs GPU's Metric and Show, Data's filters, Releases' bar): ViewBarSelect
// with one option per choice, in order, a choice reported with the control's key as the kit reported it. As
// ControlSelect, its form in a column: an option whose value is '' is an option like any other, and a control with no
// options is disabled, reading "None".
export function ViewBarControl<K extends string>({ control: c, onChange, marked = false, fixed }: ViewBarControlProps<K>): React.JSX.Element {
  const empty = c.options.length === 0
  return (
    <ViewBarSelect
      label={c.label}
      value={c.value}
      onValueChange={(v) => onChange(c.key, v)}
      marker={marked ? c.key : undefined}
      disabled={empty || fixed !== undefined || undefined}
      placeholder={empty ? NO_CHOICE : undefined}
      reason={fixed}
    >
      {c.options.map((o) => (
        <SelectItem key={o.value} value={o.value}>
          {o.label}
        </SelectItem>
      ))}
    </ViewBarSelect>
  )
}

export interface ViewBarMenuGroup {
  // What a choice reports with its value.
  key: string
  label: string
  choices: readonly { value: string; label: string }[]
  // The checked choice.
  value: string
  // The group does not apply here: its items disabled, its value still checked, `reason` under them describing each.
  disabled?: boolean
  reason?: string
}

export interface ViewBarMenuProps {
  // The button's words ("More"), also the menu's name.
  label: string
  groups: readonly ViewBarMenuGroup[]
  // A choice: the group's key and the value. Never the value already checked, an unknown value, or a disabled group's.
  onChoose(key: string, value: string): void
}

// The controls used less often, behind a menu button: each a labelled group of radio items in the kit's menu, which
// stays open on a choice (the kit's radio items do).
export function ViewBarMenu({ label, groups, onChoose }: ViewBarMenuProps): React.JSX.Element {
  const id = useId()
  const [open, setOpen] = useState(false)
  // Ids by the group's place, never its key (a caller's key may hold a space, or match another id).
  const labelId = (i: number) => `${id}-g${i}`
  const whyId = (i: number) => `${id}-g${i}-why`
  const why = (g: ViewBarMenuGroup) => g.disabled === true && g.reason !== undefined
  // Every group disabled: the button itself is described by each group's name and reason. Up to kit 0.1.2 the menu
  // opened with focus left on the button (the kit focused only an item that can be chosen); 0.1.3 focuses the panel.
  const allOff = groups.length > 0 && groups.every((g) => g.disabled === true)
  const described = allOff ? groups.flatMap((g, i) => (why(g) ? [labelId(i), whyId(i)] : [labelId(i)])).join(' ') : undefined
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      {/* ui-kit-gap: a menu whose every item is disabled (Scale where it does not apply) keeps focus on its trigger
          when it opens, since the kit focuses the first item that can be chosen, and the kit closes a menu on Escape
          and on Tab only from inside its panel: Escape on the trigger left it open, and Tab left it open behind the
          focus. The trigger closes it on Escape (focus stays on it) and on Tab and Shift+Tab (focus moves on as
          usual). Since feedback round 1 (F15) Explorer draws "More" only where Scale applies, so no page draws a menu
          of disabled items today. Kit 0.1.3 (K47) focuses the panel when no item can take focus, and the panel closes
          on Escape and Tab itself, so this handler is not reached there; it is kept because no check can draw such a
          menu on the site to show it can go (kit 0.1.3 upgrade). */}
      <DropdownMenuTrigger
        aria-describedby={described}
        caret
        className="ui-button"
        data-size="default"
        data-variant="outline"
        onKeyDown={(event) => {
          if (!open) return
          if (event.key === 'Escape') {
            event.preventDefault()
            setOpen(false)
          } else if (event.key === 'Tab') setOpen(false)
        }}
      >
        {label}
      </DropdownMenuTrigger>
      {/* A press on what cannot be chosen in the panel (a disabled item, a group's name, a reason) keeps the menu's
          keys: the kit's panel takes the focus (kit 0.1.3, K47; explorer-options "more"). */}
      <DropdownMenuContent align="start" aria-label={label}>
        {groups.map((g, i) => {
          const reasonId = why(g) ? whyId(i) : undefined
          return (
            <Fragment key={g.key}>
              {i > 0 && <DropdownMenuSeparator />}
              <DropdownMenuLabel id={labelId(i)}>{g.label}</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                aria-labelledby={labelId(i)}
                value={g.value}
                onValueChange={(value) => {
                  if (g.disabled || value === g.value || !g.choices.some((c) => c.value === value)) return
                  onChoose(g.key, value)
                }}
              >
                {g.choices.map((c) => (
                  <DropdownMenuRadioItem key={c.value} aria-describedby={reasonId} disabled={g.disabled} value={c.value}>
                    {c.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
              {reasonId !== undefined && (
                <DropdownMenuLabel className="view-bar-why" id={reasonId}>
                  {g.reason}
                </DropdownMenuLabel>
              )}
            </Fragment>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
