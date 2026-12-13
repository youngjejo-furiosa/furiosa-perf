// For tests only: a strict reader of the XML an exported picture is, since the tests run with no DOM and the plan adds
// no package. It refuses what an XML parser refuses for the SVG the portal writes: an unclosed or crossed tag, a second
// root, an attribute twice or unquoted, a raw "<" or a bare "&" in text or an attribute, a character XML does not
// allow. It reads elements, attributes and text, with the five named entities and numeric references decoded.

export interface XmlElement {
  name: string
  attrs: Record<string, string>
  children: (XmlElement | string)[]
}

const NAME = /^[A-Za-z_:][-A-Za-z0-9_:.]*/
const ENTITY = /^&(?:amp|lt|gt|quot|apos|#[0-9]+|#x[0-9A-Fa-f]+);/
const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }
const BAD_CHAR = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/

function decode(raw: string, at: number): string {
  let out = ''
  for (let i = 0; i < raw.length; ) {
    const c = raw[i] as string
    if (c === '<') throw new Error(`a raw "<" at ${at + i}`)
    if (c !== '&') {
      out += c
      i += 1
      continue
    }
    const m = ENTITY.exec(raw.slice(i))
    if (!m) throw new Error(`a bare "&" at ${at + i}`)
    const body = m[0].slice(1, -1)
    out += body.startsWith('#x') ? String.fromCodePoint(parseInt(body.slice(2), 16)) : body.startsWith('#') ? String.fromCodePoint(Number(body.slice(1))) : NAMED[body]
    i += m[0].length
  }
  return out
}

export function parseXml(text: string): XmlElement {
  const bad = BAD_CHAR.exec(text)
  if (bad) throw new Error(`a character XML does not allow at ${bad.index}`)
  let i = 0
  const stack: XmlElement[] = []
  let root: XmlElement | undefined
  const skipSpace = () => {
    while (i < text.length && /\s/.test(text[i] as string)) i += 1
  }
  while (i < text.length) {
    if (text.startsWith('<!--', i)) {
      const end = text.indexOf('-->', i + 4)
      if (end < 0) throw new Error(`an unclosed comment at ${i}`)
      i = end + 3
      continue
    }
    if (text.startsWith('</', i)) {
      i += 2
      const m = NAME.exec(text.slice(i))
      if (!m) throw new Error(`a closing tag with no name at ${i}`)
      i += m[0].length
      skipSpace()
      if (text[i] !== '>') throw new Error(`a closing tag not ended at ${i}`)
      i += 1
      const open = stack.pop()
      if (!open || open.name !== m[0]) throw new Error(`</${m[0]}> closes ${open ? `<${open.name}>` : 'nothing'}`)
      continue
    }
    if (text[i] === '<') {
      i += 1
      const m = NAME.exec(text.slice(i))
      if (!m) throw new Error(`a tag with no name at ${i}`)
      i += m[0].length
      const el: XmlElement = { name: m[0], attrs: {}, children: [] }
      for (;;) {
        const before = i
        skipSpace()
        if (text.startsWith('/>', i) || text[i] === '>') break
        if (i === before) throw new Error(`no space before an attribute at ${i}`)
        const a = NAME.exec(text.slice(i))
        if (!a) throw new Error(`an attribute with no name at ${i}`)
        i += a[0].length
        skipSpace()
        if (text[i] !== '=') throw new Error(`attribute ${a[0]} has no value at ${i}`)
        i += 1
        skipSpace()
        const q = text[i]
        if (q !== '"' && q !== "'") throw new Error(`attribute ${a[0]} is not quoted at ${i}`)
        const end = text.indexOf(q, i + 1)
        if (end < 0) throw new Error(`attribute ${a[0]} is not closed`)
        if (Object.hasOwn(el.attrs, a[0])) throw new Error(`attribute ${a[0]} twice`)
        el.attrs[a[0]] = decode(text.slice(i + 1, end), i + 1)
        i = end + 1
      }
      const parent = stack[stack.length - 1]
      if (parent) parent.children.push(el)
      else if (root) throw new Error(`a second root <${el.name}>`)
      else root = el
      if (text.startsWith('/>', i)) i += 2
      else {
        i += 1
        stack.push(el)
      }
      continue
    }
    const next = text.indexOf('<', i)
    const raw = text.slice(i, next < 0 ? text.length : next)
    const parent = stack[stack.length - 1]
    if (!parent) {
      if (raw.trim() !== '') throw new Error(`text outside the root at ${i}`)
    } else {
      if (raw.includes(']]>')) throw new Error(`"]]>" in text at ${i}`)
      parent.children.push(decode(raw, i))
    }
    i += raw.length
  }
  if (stack.length) throw new Error(`<${(stack[stack.length - 1] as XmlElement).name}> is not closed`)
  if (!root) throw new Error('no root element')
  return root
}

// Every element under `el`, itself first, in document order.
export function allElements(el: XmlElement): XmlElement[] {
  return [el, ...el.children.flatMap((c) => (typeof c === 'string' ? [] : allElements(c)))]
}

// An element's text, as the DOM's textContent reads it.
export function textOf(el: XmlElement): string {
  return el.children.map((c) => (typeof c === 'string' ? c : textOf(c))).join('')
}
