import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parseHTML } from 'linkedom'

type GlobalDom = {
  window?: unknown
  document?: unknown
  Node?: unknown
  HTMLElement?: unknown
  Element?: unknown
  DocumentFragment?: unknown
}

const g = globalThis as unknown as GlobalDom
const original = {
  window: g.window,
  document: g.document,
  Node: g.Node,
  HTMLElement: g.HTMLElement,
  Element: g.Element,
  DocumentFragment: g.DocumentFragment,
}

function installDom() {
  const { window, document } = parseHTML(
    '<!doctype html><html><body></body></html>',
  )
  g.window = window
  g.document = document
  g.Node = window.Node
  g.HTMLElement = window.HTMLElement
  g.Element = window.Element
  g.DocumentFragment = window.DocumentFragment
}

describe('markdown serializer (baseline)', () => {
  beforeEach(() => {
    installDom()
    vi.resetModules()
  })

  afterEach(() => {
    g.window = original.window
    g.document = original.document
    g.Node = original.Node
    g.HTMLElement = original.HTMLElement
    g.Element = original.Element
    g.DocumentFragment = original.DocumentFragment
  })

  it('converts basic HTML to markdown body', async () => {
    const { htmlToMarkdownBody } = await import(
      '@/features/posts/markdown/serializer'
    )

    expect(htmlToMarkdownBody('<p>Hello <strong>world</strong></p>')).toBe(
      'Hello **world**',
    )
    expect(htmlToMarkdownBody('<h2>Title</h2><p>Body</p>')).toBe(
      '## Title\n\nBody',
    )
  })

  it('serializes editor math nodes back to markdown math', async () => {
    const { htmlToMarkdownBody } = await import(
      '@/features/posts/markdown/serializer'
    )

    expect(
      htmlToMarkdownBody(
        '<span data-math-latex="E=mc^2" data-display-mode="false" class="math-inline-wrapper">E=mc^2</span>',
      ),
    ).toBe('$E=mc^2$')

    expect(
      htmlToMarkdownBody(
        '<div data-math-latex="x^2 + y^2" data-display-mode="true" class="math-block-wrapper">x^2 + y^2</div>',
      ),
    ).toContain('$$\nx^2 + y^2\n$$')
  })

  it('returns empty string for empty/invalid input', async () => {
    const { htmlToMarkdownBody } = await import(
      '@/features/posts/markdown/serializer'
    )

    expect(htmlToMarkdownBody('')).toBe('')
    expect(htmlToMarkdownBody('   ')).toBe('')
  })

  it('keeps code content literal', async () => {
    const { htmlToMarkdownBody } = await import(
      '@/features/posts/markdown/serializer'
    )

    const md = htmlToMarkdownBody('<pre><code>H~2~O mc^2^ $x$</code></pre>')
    expect(md).toContain('H~2~O')
    expect(md).toContain('mc^2^')
    expect(md).toContain('$x$')
  })

  it('serializes subscript and superscript marks', async () => {
    const { htmlToMarkdownBody } = await import(
      '@/features/posts/markdown/serializer'
    )

    expect(htmlToMarkdownBody('<p>H<sub>2</sub>O</p>')).toBe('H~2~O')
    expect(htmlToMarkdownBody('<p>x<sup>2</sup> + y<sup>2</sup></p>')).toBe(
      'x^2^ + y^2^',
    )
  })

  it('serializes tables to markdown (not html) even with block cells', async () => {
    const { htmlToMarkdownBody } = await import(
      '@/features/posts/markdown/serializer'
    )

    const md = htmlToMarkdownBody(
      '<table class="tiptap-table"><tbody>' +
        '<tr><th><p>name</p></th><th><p>value</p></th></tr>' +
        '<tr><td><p>water</p></td><td><p>H2O</p></td></tr>' +
        '</tbody></table>',
    )

    expect(md).toContain('| name | value |')
    expect(md).toContain('| --- | --- |')
    expect(md).toContain('| water | H2O |')
    expect(md).not.toContain('<table')
    expect(md).not.toContain('<td')
  })
})
