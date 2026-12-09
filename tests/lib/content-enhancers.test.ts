import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parseHTML } from 'linkedom'

const mermaidRender = vi.fn(async (_id: string, code: string) => ({
  svg: `<svg data-kind="mermaid"><text>${code}</text></svg>`,
}))

vi.mock('mermaid', () => ({
  default: {
    initialize: vi.fn(),
    render: mermaidRender,
  },
}))

type GlobalDom = {
  window?: unknown
  document?: unknown
  Node?: unknown
  HTMLElement?: unknown
  Element?: unknown
  DocumentFragment?: unknown
  DOMParser?: unknown
  XMLSerializer?: unknown
  fetch?: unknown
}

const g = globalThis as unknown as GlobalDom
const original: GlobalDom = {
  window: g.window,
  document: g.document,
  Node: g.Node,
  HTMLElement: g.HTMLElement,
  Element: g.Element,
  DocumentFragment: g.DocumentFragment,
  DOMParser: g.DOMParser,
  XMLSerializer: g.XMLSerializer,
  fetch: g.fetch,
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
  g.DOMParser = window.DOMParser
  const XS = (window as unknown as { XMLSerializer?: unknown }).XMLSerializer
  g.XMLSerializer =
    typeof XS === 'function'
      ? XS
      : class {
          serializeToString(el: Node) {
            return (el as unknown as { outerHTML?: string }).outerHTML ?? ''
          }
        }
}

function restoreDom() {
  g.window = original.window
  g.document = original.document
  g.Node = original.Node
  g.HTMLElement = original.HTMLElement
  g.Element = original.Element
  g.DocumentFragment = original.DocumentFragment
  g.DOMParser = original.DOMParser
  g.XMLSerializer = original.XMLSerializer
  g.fetch = original.fetch
}

describe('content enhancers (baseline)', () => {
  beforeEach(() => {
    installDom()
    mermaidRender.mockClear()
  })

  afterEach(() => {
    restoreDom()
    vi.restoreAllMocks()
  })

  it('keeps Mermaid config WeChat-safe (SVG text labels, strict)', async () => {
    const { getWechatMermaidConfig } = await import(
      '@/features/posts/content-enhancers'
    )
    const config = getWechatMermaidConfig()

    expect(config.htmlLabels).toBe(false)
    expect(config.flowchart.htmlLabels).toBe(false)
    expect(config.securityLevel).toBe('strict')
  })

  it('highlights regular code blocks but skips diagram languages', async () => {
    const { highlightArticleCodeBlocks } = await import(
      '@/features/posts/content-enhancers'
    )
    const root = document.createElement('div')
    root.innerHTML = [
      '<pre><code class="language-ts">const a = 1\n</code></pre>',
      '<pre><code class="language-mermaid">flowchart TD\nA-->B\n</code></pre>',
      '<pre><code class="language-plantuml">@startuml\nA -> B\n@enduml\n</code></pre>',
      '<pre><code class="language-infographic">infographic foo\n</code></pre>',
    ].join('')

    highlightArticleCodeBlocks(root)

    const codes = Array.from(root.querySelectorAll('code'))
    expect(codes[0]?.dataset.highlighted).toBe('true')
    expect(codes[0]?.innerHTML).toContain('hljs-')
    // diagram blocks must remain untouched for later renderers
    expect(codes[1]?.dataset.highlighted).toBeUndefined()
    expect(codes[1]?.textContent).toContain('flowchart TD')
    expect(codes[2]?.dataset.highlighted).toBeUndefined()
    expect(codes[3]?.dataset.highlighted).toBeUndefined()
  })

  it('renders mermaid code blocks into SVG and marks them rendered', async () => {
    const { renderMermaidDiagrams } = await import(
      '@/features/posts/content-enhancers'
    )
    const root = document.createElement('div')
    root.innerHTML =
      '<pre><code class="language-mermaid">flowchart TD\nA-->B\n</code></pre>'

    await renderMermaidDiagrams(root)

    const diagram = root.querySelector('[data-mermaid-code]')
    expect(diagram).not.toBeNull()
    expect(diagram?.getAttribute('data-mermaid-rendered')).toBe('true')
    expect(diagram?.querySelector('svg')).not.toBeNull()
    expect(mermaidRender).toHaveBeenCalledTimes(1)
  })

  it('does not break when mermaid syntax is invalid (renders error text)', async () => {
    mermaidRender.mockRejectedValueOnce(new Error('bad syntax'))
    const { renderMermaidDiagrams } = await import(
      '@/features/posts/content-enhancers'
    )
    const root = document.createElement('div')
    root.innerHTML =
      '<pre><code class="language-mermaid">not valid !!</code></pre>'

    await expect(renderMermaidDiagrams(root)).resolves.not.toThrow()

    const diagram = root.querySelector('[data-mermaid-code]')
    expect(diagram?.getAttribute('data-mermaid-rendered')).toBe('false')
    expect(diagram?.textContent).toContain('Mermaid 渲染失败')
    expect(diagram?.textContent).toContain('bad syntax')
  })

  it('does not re-render an already rendered mermaid block', async () => {
    const { renderMermaidDiagrams } = await import(
      '@/features/posts/content-enhancers'
    )
    const root = document.createElement('div')
    root.innerHTML =
      '<pre><code class="language-mermaid">flowchart TD\nX-->Y\n</code></pre>'

    await renderMermaidDiagrams(root)
    await renderMermaidDiagrams(root)

    expect(mermaidRender).toHaveBeenCalledTimes(1)
    expect(root.querySelectorAll('[data-mermaid-code]')).toHaveLength(1)
  })

  it('sanitizes PlantUML SVG (removes scripts/on* attrs) and marks rendered', async () => {
    const maliciousSvg = [
      '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="20">',
      '<script>alert(1)</script>',
      '<text onclick="alert(1)" onload="alert(2)">ok</text>',
      '</svg>',
    ].join('')

    g.fetch = vi.fn(async () => ({
      ok: true,
      text: async () => maliciousSvg,
    })) as unknown as typeof fetch

    const { renderPlantUmlDiagrams } = await import(
      '@/features/posts/content-enhancers'
    )
    const root = document.createElement('div')
    // unique code to avoid module-level PlantUML SVG cache collisions
    root.innerHTML =
      '<pre><code class="language-plantuml">@startuml\nAlice -> Bob: sanitize\n@enduml</code></pre>'

    await renderPlantUmlDiagrams(root)

    const diagram = root.querySelector('[data-plantuml-code]')
    expect(diagram?.getAttribute('data-plantuml-rendered')).toBe('true')
    const svg = diagram?.innerHTML || ''
    expect(svg).toContain('<svg')
    expect(svg).toContain('<text')
    expect(svg).not.toContain('<script')
    expect(svg).not.toContain('onclick')
    expect(svg).not.toContain('onload')
  })

  it('falls back to image when PlantUML SVG fetch fails', async () => {
    g.fetch = vi.fn(async () => {
      throw new Error('network')
    }) as unknown as typeof fetch

    const { renderPlantUmlDiagrams } = await import(
      '@/features/posts/content-enhancers'
    )
    const root = document.createElement('div')
    // unique code to avoid module-level PlantUML SVG cache collisions
    root.innerHTML =
      '<pre><code class="language-plantuml">@startuml\nAlice -> Bob: fallback\n@enduml</code></pre>'

    await renderPlantUmlDiagrams(root)

    const diagram = root.querySelector('[data-plantuml-code]')
    expect(diagram?.getAttribute('data-plantuml-rendered')).toBe('fallback')
    const img = diagram?.querySelector('img')
    expect(img).not.toBeNull()
    expect(img?.getAttribute('alt')).toBe('PlantUML Diagram')
  })
})
