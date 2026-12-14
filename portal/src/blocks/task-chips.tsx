// The Task row (D28): one chip per task with runs, the shown one pressed. Lifted out of Explorer's Model and scenario
// group (slice 5 task 2) for RNGD vs GPU and Releases. It draws and reports a task, nothing more: whether a page has
// rebuilt a task is the page's own (Explorer's TASKS[].built, D13; Codex #15 on the slice 5 plan), so every task given
// can be chosen here.
import { TASKS, type TaskId } from '../domain/scenario'
import { ChipRow } from './chip-row'

export interface TaskChipsProps {
  // The tasks with runs, in the fixed order (scenario.ts's TASKS).
  tasks: readonly TaskId[]
  // The task shown; undefined presses none (a site with no runs).
  value: TaskId | undefined
  onChange(task: TaskId): void
}

const taskLabel = (task: TaskId) => TASKS.find((t) => t.id === task)?.label ?? task

export function TaskChips({ tasks, value, onChange }: TaskChipsProps): React.JSX.Element {
  return (
    <ChipRow
      label="Task"
      options={tasks.map((t) => ({ value: t, label: taskLabel(t) }))}
      value={value ?? ''}
      onChange={(next) => {
        const task = tasks.find((t) => t === next)
        if (task !== undefined) onChange(task)
      }}
    />
  )
}
