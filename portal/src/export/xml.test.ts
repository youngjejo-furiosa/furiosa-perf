import { describe, expect, it } from 'vitest'
import { parseXml, textOf } from './xml.testing'

// The tests' XML reader refuses what an XML parser refuses, so "well-formed" in the picture's tests means something.

describe('parseXml (tests only)', () => {
  it('reads elements, attributes and text, entities decoded', () => {
    const root = parseXml('<svg a="1 &amp; 2"><g><text x=\'3\'>A&amp;B &lt;m&gt; &#215;&#xB7;</text></g><rect/></svg>')
    expect(root.name).toBe('svg')
    expect(root.attrs.a).toBe('1 & 2')
    expect(textOf(root)).toBe('A&B <m> ×·')
  })

  it.each([
    ['an unclosed tag', '<svg><g></svg>'],
    ['crossed tags', '<svg><g><text></g></text></svg>'],
    ['a second root', '<svg/><svg/>'],
    ['an attribute twice', '<svg a="1" a="2"/>'],
    ['an unquoted attribute', '<svg a=1/>'],
    ['a raw "<" in an attribute', '<svg a="<"/>'],
    ['a bare "&" in text', '<svg>A&B</svg>'],
    ['a bare "&" in an attribute', '<svg a="A&B"/>'],
    ['text outside the root', 'x<svg/>'],
    ['a control character', '<svg>\u0001</svg>'],
    ['no root', '  '],
  ])('refuses %s', (_, xml) => {
    expect(() => parseXml(xml)).toThrow()
  })
})
