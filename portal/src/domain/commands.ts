import type { RunDetails } from '../data'

// Commands as Run details shows them: the old viewer's rules, run.js:9-22 and 49-50, kept to the letter so the
// shown and copied text equal the old page's. The recorded command stays as is in the data.

// A command as one would type it anywhere (run.js:9-13): the tool by name rather than the measuring host's path
// ('…/python -m vllm.entrypoints.cli.main' is 'vllm', '/root/venv/bin/vllm' is 'vllm'), and without the first
// '--result-dir' option. Nothing else changes: other path options, such as AIPerf's '--artifact-dir', stay.
export function portable(command: string): string {
  return command
    .replace(/^\S*python[\d.]*\s+-m\s+vllm\.entrypoints\.cli\.main\b/, 'vllm')
    .replace(/^\S*\/(?=\S+(\s|$))/, '')
    .replace(/\s--result-dir(=|\s+)\S+/, '')
}

// The words of a command, with "--flag value" kept together (run.js:16-20). A long option takes the next word when
// that word does not start with '-' and the option holds no '='. Quotes are not read: a quoted value with spaces
// is split at them, as in the old viewer.
export function splitOptions(command: string): string[] {
  const words = command.split(/\s+/).filter(Boolean)
  const out: string[] = []
  for (let i = 0; i < words.length; i++) {
    const word = words[i]!
    const next = words[i + 1]
    if (word.startsWith('--') && next && !next.startsWith('-') && !word.includes('=')) {
      out.push(`${word} ${next}`)
      i++
    } else out.push(word)
  }
  return out
}

// The value a command gives an option, "--name value" or "--name=value"; the last where it is given twice, as the client
// reads it. '' where the option has no value; undefined where the command doesn't have it.
export function optionValue(command: string, name: string): string | undefined {
  const own = splitOptions(command).filter((o) => o === name || o.startsWith(`${name} `) || o.startsWith(`${name}=`))
  return own[own.length - 1]?.slice(name.length + 1)
}

// One option per line, for reading (run.js:22): each word after the first that starts with '-' begins a new line,
// after ' \' and four spaces; other words follow on the same line after a space.
export function optionLines(options: readonly string[]): string {
  return options.map((word, i) => (i && word.startsWith('-') ? ' \\\n    ' : i ? ' ' : '') + word).join('')
}

// What a command block shows for a command that is already portable.
export function shownCommand(command: string): string {
  return optionLines(splitOptions(command))
}

// The words of a command that switch a feature (run.js:50), whole and in order.
export function featureFlags(command: string): string[] {
  return command.split(/\s+/).filter((word) => /^--(enable|disable|experimental|no-enable)/.test(word))
}

export interface ServerCommand {
  // Portable, on one line: copied as it is.
  command: string
  flags: string[]
}

// The Server panel of a run (run.js:49-53): none when the run recorded no server command. The site writes an empty
// text for such a run.
export function serverOf(details: RunDetails): ServerCommand | null {
  const command = portable(details.server_command || '')
  return command ? { command, flags: featureFlags(command) } : null
}
