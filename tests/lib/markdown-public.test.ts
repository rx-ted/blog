import { describe, expect, it } from 'vitest'
import { renderMarkdownToPublicHtml } from '@/features/posts/markdown/public'

describe('public markdown renderer (remark, baseline)', () => {
  it('renders basic markdown structures', async () => {
    const html = await renderMarkdownToPublicHtml(
      '# Title\n\nParagraph with **bold** and *italic*.\n\n- one\n- two\n\n1. first\n2. second',
    )

    expect(html).toContain('<h1>Title</h1>')
    expect(html).toContain('<strong>bold</strong>')
    expect(html).toContain('<em>italic</em>')
    expect(html).toContain('<li>one</li>')
    expect(html).toContain('<li>first</li>')
  })

  it('preserves GFM features', async () => {
    const html = await renderMarkdownToPublicHtml(
      [
        '| a | b |',
        '| - | - |',
        '| 1 | 2 |',
        '',
        '~~deleted~~',
        '',
        '- [x] done',
        '- [ ] todo',
        '',
        'https://example.com',
      ].join('\n'),
    )

    expect(html).toContain('<table>')
    expect(html).toContain('<th>a</th>')
    expect(html).toContain('<td>1</td>')
    expect(html).toContain('<del>deleted</del>')
    expect(html).toContain('type="checkbox"')
    expect(html).toContain('checked')
    expect(html).toContain('href="https://example.com"')
  })

  it('renders fenced code blocks', async () => {
    const html = await renderMarkdownToPublicHtml('```ts\nconst x = 1 < 2\n```')

    expect(html).toContain('<pre>')
    expect(html).toContain('<code')
    expect(html).toContain('const x = 1 &#x3C; 2')
  })

  it('keeps code block content literal (no math parsing)', async () => {
    const html = await renderMarkdownToPublicHtml(
      ['```text', '$E=mc^2$ \\(a+b\\)', '```'].join('\n'),
    )

    expect(html).toContain('$E=mc^2$')
    expect(html).toContain('\\(a+b\\)')
  })

  it('documents current security boundary (sanitize: false)', async () => {
    const html = await renderMarkdownToPublicHtml(
      [
        '<script>alert(1)</script>',
        '',
        '<img src=x onerror=alert(1)>',
        '',
        '[x](javascript:alert(1))',
      ].join('\n'),
    )

    // Baseline: public renderer currently passes raw HTML through (sanitize: false).
    // These assertions document the current behavior so future hardening is intentional.
    expect(html).toContain('<script>alert(1)</script>')
    expect(html).toContain('<img src=x onerror=alert(1)>')
    expect(html).toContain('href="javascript:alert(1)"')
  })
})
