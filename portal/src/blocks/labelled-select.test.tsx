// A select with its label inside its trigger (layout plan, task 4; kit ask K108). The name and value a browser gives
// assistive technology are read in scripts/summary-checks.mjs.
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LabelledSelect } from './labelled-select'

const options = [{ value: 'a', label: 'Text' }, { value: 'b', label: 'Image + text' }]
const draw = (o: Partial<React.ComponentProps<typeof LabelledSelect>['control']> = {}, widest?: readonly string[]) =>
  renderToStaticMarkup(<LabelledSelect control={{ key: 'task', label: 'Task', value: 'a', options, ...o }} {...(widest && { widest })} onChange={() => {}} />)
const css = readFileSync(new URL('./labelled-select.css', import.meta.url), 'utf8')
const rule = (name: string) => new RegExp(`(?:^|\\n)\\.${name} \\{([^}]*)\\}`).exec(css)?.[1] ?? ''

describe('LabelledSelect', () => {
  it('the trigger is named by its label, or by more where the label is short; the drawn label is not read again', () => {
    expect(draw()).toMatch(/<button[^>]*role="combobox"[^>]*aria-label="Task"|<button[^>]*aria-label="Task"[^>]*role="combobox"/)
    expect(draw()).toContain('<span aria-hidden="true" class="labelled-select-label">Task</span>')
    expect(draw({ label: 'Shape', said: 'Shape (ISL / OSL)' })).toContain('aria-label="Shape (ISL / OSL)"')
  })
  it('only the value shrinks', () => {
    expect(rule('labelled-select-label')).toMatch(/flex: none;[\s\S]*white-space: nowrap;/)
    expect(rule('labelled-select-value')).toMatch(/min-inline-size: 0;/)
  })
  it('one width: the room of every name it can show, unseen and unread', () => {
    expect(draw({}, ['Text', 'Image + text', 'Embedding'])).toContain('<span aria-hidden="true" class="labelled-select-room">Text\nImage + text\nEmbedding</span>')
    expect(draw()).toContain('>Text\nImage + text</span>')
  })
  it('one option is drawn as any select; with none its place is kept and nothing is there to use', () => {
    expect(draw({ options: options.slice(0, 1) })).toContain('role="combobox"')
    const none = draw({ options: [], value: '' }, ['Text', 'Embedding'])
    expect(none).not.toMatch(/<button|combobox/)
    expect(none).toMatch(/^<span aria-hidden="true" [^>]*data-not-drawn="task"/)
    expect(none).toContain('Text\nEmbedding')
    expect(rule('labelled-select-none')).toContain('visibility: hidden;')
  })
})
