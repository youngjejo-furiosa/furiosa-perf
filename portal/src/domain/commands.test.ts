import { describe, expect, it } from 'vitest'
import { featureFlags, optionLines, optionValue, portable, serverOf, shownCommand, splitOptions } from './commands'

// The old viewer's command rules, run.js:9-22 and 49-50. The expected strings are what the old functions give for
// the same input (checked against run.js itself over every command of the reference site: task 5 report).

describe('portable: the tool by name, without the host path and the first result directory (run.js:9-13)', () => {
  // The three cases of tests/test_site.py:157-173, as written there.
  it('the interpreter path and module become "vllm", and --result-dir=… goes', () => {
    expect(
      portable(
        '/root/b/.vllm/bin/python -m vllm.entrypoints.cli.main bench serve --max-concurrency=64 --result-dir=/root/b/x --port=8000',
      ),
    ).toBe('vllm bench serve --max-concurrency=64 --port=8000')
  })
  it('a tool started by its path is named by itself', () => {
    expect(portable('/root/venv/bin/vllm serve org/m --host 0.0.0.0')).toBe('vllm serve org/m --host 0.0.0.0')
  })
  it('a tool already named stays as it is', () => {
    expect(portable('furiosa-llm serve org/m --devices npu:0')).toBe('furiosa-llm serve org/m --devices npu:0')
  })

  // From the fixtures and the hand-made runs.
  it('a hand-made server command started by its path', () => {
    expect(portable('/root/venv/bin/furiosa-llm serve extra/no-environment --host 0.0.0.0 --port 8000')).toBe(
      'furiosa-llm serve extra/no-environment --host 0.0.0.0 --port 8000',
    )
  })
  it('--result-dir followed by a space and a path goes too', () => {
    expect(
      portable(
        'vllm bench serve --max-concurrency 64 --num-prompts 256 --save-result --result-dir /home/bench/results/baseline/x/i768-o1024-c64-img512x512',
      ),
    ).toBe('vllm bench serve --max-concurrency 64 --num-prompts 256 --save-result')
  })
  it("other path options stay: AIPerf's --artifact-dir is kept whole (Codex, aiperf.py:208)", () => {
    const aiperf =
      'aiperf profile --model openai/gpt-oss-120b --url http://127.0.0.1:8000 --endpoint-type chat --concurrency 4 --benchmark-duration 300 --artifact-dir /home/bench/results/scenario/RNGD_4_furiosa-llm_2026.4.0/chat/openai--gpt-oss-120b/u4'
    expect(portable(aiperf)).toBe(aiperf)
  })
  it('only the first --result-dir goes', () => {
    expect(portable('vllm bench serve --result-dir /a --x 1 --result-dir=/b')).toBe('vllm bench serve --x 1 --result-dir=/b')
  })
  it('only the first word loses its path; a path later in the command stays', () => {
    expect(portable('vllm serve /models/llama --download-dir /data')).toBe('vllm serve /models/llama --download-dir /data')
    expect(portable('/opt/x/bin/vllm serve /models/llama')).toBe('vllm serve /models/llama')
  })
  it('a lone path with nothing after it loses its directories', () => {
    expect(portable('/usr/bin/vllm')).toBe('vllm')
  })
  it('an empty command stays empty', () => {
    expect(portable('')).toBe('')
  })
})

describe('optionValue: what a command gives one option', () => {
  it('after a space or "="; the last of two; nothing of an option whose name only starts the same', () => {
    expect(optionValue('vllm bench serve --request-rate 32 --seed 0', '--request-rate')).toBe('32')
    expect(optionValue('vllm bench serve --seed 0 --request-rate=0.5', '--request-rate')).toBe('0.5')
    expect(optionValue('tool --request-rate 1 --request-rate=inf', '--request-rate')).toBe('inf')
    expect(optionValue('tool --request-rate-start 4', '--request-rate')).toBeUndefined()
  })
  it('an option without a value is there, and empty; one that is absent is not there', () => {
    expect(optionValue('tool --request-rate --seed 0', '--request-rate')).toBe('')
    expect(optionValue('tool --max-concurrency 32', '--request-rate')).toBeUndefined()
  })
})

describe('splitOptions: "--flag value" kept together (run.js:16-20)', () => {
  it('pairs a long option with the word after it, unless that word is an option or the option holds "="', () => {
    expect(splitOptions('vllm bench serve --max-concurrency=64 --num-prompts 3 --save-result --seed 0')).toEqual([
      'vllm',
      'bench',
      'serve',
      '--max-concurrency=64',
      '--num-prompts 3',
      '--save-result',
      '--seed 0',
    ])
  })
  it('does not pair with a short option or a dash word', () => {
    expect(splitOptions('tool --a -b --c -')).toEqual(['tool', '--a', '-b', '--c', '-'])
  })
  it('splits on any run of white space and drops empty words', () => {
    expect(splitOptions('  a \t --b   c\n')).toEqual(['a', '--b c'])
  })
  it('splits a quoted value at its spaces, as the old viewer does', () => {
    expect(splitOptions(`serve m --mm-processor-kwargs '{"image": {"max_soft_tokens": 560}}'`)).toEqual([
      'serve',
      'm',
      `--mm-processor-kwargs '{"image":`,
      '{"max_soft_tokens":',
      "560}}'",
    ])
  })
  it('an empty command has no options', () => {
    expect(splitOptions('')).toEqual([])
  })
})

describe('optionLines: one option per line (run.js:22)', () => {
  it('a backslash and four spaces before each word that starts with a dash, a space before the others', () => {
    expect(optionLines(['vllm', 'serve', 'org/m', '--host 0.0.0.0', '--port 8000'])).toBe(
      'vllm serve org/m \\\n    --host 0.0.0.0 \\\n    --port 8000',
    )
  })
  it('a word after an option that is not one stays on its line', () => {
    expect(optionLines(['t', '--a', 'x', '-b'])).toBe('t \\\n    --a x \\\n    -b')
  })
  it('a first word starting with a dash starts the first line', () => {
    expect(optionLines(['--a', '--b'])).toBe('--a \\\n    --b')
  })
  it('nothing gives nothing', () => {
    expect(optionLines([])).toBe('')
  })
})

describe('shownCommand: what the block shows for a command', () => {
  it('a fixture server command, option by option', () => {
    expect(
      shownCommand(
        'furiosa-llm serve google/gemma-4-31B-it-FP8-block --host 0.0.0.0 --port 8000 --devices npu:0-3 --enable-overlap-scheduling --experimental-enable-npu-sampling',
      ),
    ).toBe(
      'furiosa-llm serve google/gemma-4-31B-it-FP8-block \\\n    --host 0.0.0.0 \\\n    --port 8000 \\\n    --devices npu:0-3 \\\n    --enable-overlap-scheduling \\\n    --experimental-enable-npu-sampling',
    )
  })
  it('the image variant whose quoted value has spaces', () => {
    expect(
      shownCommand(
        `furiosa-llm serve g/m --port 8000 --experimental-enable-npu-sampling --mm-processor-kwargs '{"image": {"max_soft_tokens": 560}}'`,
      ),
    ).toBe(
      `furiosa-llm serve g/m \\\n    --port 8000 \\\n    --experimental-enable-npu-sampling \\\n    --mm-processor-kwargs '{"image": {"max_soft_tokens": 560}}'`,
    )
  })
})

describe('featureFlags: the words starting --enable, --disable, --experimental or --no-enable (run.js:50)', () => {
  it('from a fixture server command, in order', () => {
    expect(
      featureFlags(
        'furiosa-llm serve o/m --host 0.0.0.0 --devices npu:0-3 --enable-overlap-scheduling --experimental-enable-npu-sampling --no-enable-prefix-caching --max-num-seqs 64',
      ),
    ).toEqual(['--enable-overlap-scheduling', '--experimental-enable-npu-sampling', '--no-enable-prefix-caching'])
  })
  it('the whole word, value included when written with "=", and any word that merely starts so', () => {
    expect(featureFlags('s --disable-log-stats --enable-x=true --enabled --no-enabler --no-cache --x-enable')).toEqual([
      '--disable-log-stats',
      '--enable-x=true',
      '--enabled',
      '--no-enabler',
    ])
  })
  it('none', () => {
    expect(featureFlags('vllm serve m --host 0.0.0.0')).toEqual([])
    expect(featureFlags('')).toEqual([])
  })
})

describe('serverOf: the Server panel of a run (run.js:49-53)', () => {
  it('the portable command and its feature flags', () => {
    expect(serverOf({ server_command: '/root/venv/bin/furiosa-llm serve extra/x --port 8000 --enable-overlap-scheduling' })).toEqual({
      command: 'furiosa-llm serve extra/x --port 8000 --enable-overlap-scheduling',
      flags: ['--enable-overlap-scheduling'],
    })
  })
  it('none when the command is empty, as the site writes it for a run that recorded none', () => {
    expect(serverOf({ server_command: '' })).toBeNull()
  })
  it('none when the details have no server command at all', () => {
    expect(serverOf({})).toBeNull()
  })
  it('white space alone is kept, as the old viewer keeps it (its test is on the text, not on its words)', () => {
    expect(serverOf({ server_command: '  ' })).toEqual({ command: '  ', flags: [] })
  })
})
