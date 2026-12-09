import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { renderMarkdownToEditorHtml } from '@/features/posts/markdown/renderer'
import { renderMarkdownToPublicHtml } from '@/features/posts/markdown/public'

const fixture = fs.readFileSync(
  path.join(process.cwd(), 'tests/fixtures/markdown/mixed-content.md'),
  'utf8',
)

describe('mixed markdown fixture (regression)', () => {
  it('editor renderer handles mixed content without losing key structures', () => {
    const html = renderMarkdownToEditorHtml(fixture)

    expect(html).toContain('<h1>')
    expect(html).toContain('<strong>粗体</strong>')
    expect(html).toContain('<em>斜体</em>')
    expect(html).toContain('<s>删除线</s>')

    // sub/sup (single tilde / caret syntax)
    expect(html).toContain('H<sub>2</sub>O')
    expect(html).toContain('x<sup>2</sup>')

    // math
    expect(html).toContain('data-math-latex="E=mc^2"')
    expect(html).toContain('data-display-mode="true"')

    // code block keeps literal markers and supports fence title meta
    expect(html).toContain('H~2~O $x$')
    expect(html).toContain('language-ts')
    // mermaid code fence preserved for enhancer
    expect(html).toContain('language-mermaid')
    expect(html).toContain('flowchart TD')

    // table (editor renderer converts inline math to rendered nodes)
    expect(html).toContain('<table>')
    expect(html).toContain('data-math-latex="E=mc^2"')
  })

  it('public renderer handles mixed content and preserves GFM', async () => {
    const html = await renderMarkdownToPublicHtml(fixture)

    expect(html).toContain('<h1>Markdown Rendering Test</h1>')
    expect(html).toContain('<strong>粗体</strong>')
    expect(html).toContain('<del>删除线</del>')
    expect(html).toContain('<sub>2</sub>')
    expect(html).toContain('<sup>2</sup>')

    // code block keeps literal markers
    expect(html).toContain('H~2~O $x$')
    expect(html).toContain('language-mermaid')
    expect(html).toContain('<table>')
  })
})
