import { DOMParser as PMDOMParser } from '@tiptap/pm/model'
import { TextSelection } from '@tiptap/pm/state'
import type { EditorInstance } from 'novel'
import TurndownService from 'turndown'
import { gfm } from 'turndown-plugin-gfm'
import { renderMarkdownToEditorHtml } from './renderer'

let turndownService: TurndownService | null = null

function getTurndownService() {
  if (turndownService) return turndownService

  turndownService = new TurndownService({
    headingStyle: 'atx',
    bulletListMarker: '-',
    codeBlockStyle: 'fenced',
  })
  turndownService.use(gfm)

  turndownService.addRule('editorMath', {
    filter: (node) => {
      if (!(node instanceof HTMLElement)) return false
      return node.hasAttribute('data-math-latex')
    },
    replacement: (_content, node) => {
      const element = node as HTMLElement
      const latex = element.getAttribute('data-math-latex') || ''
      const displayMode = element.getAttribute('data-display-mode') === 'true'
      if (!latex.trim()) return ''
      return displayMode ? `\n$$\n${latex}\n$$\n` : `$${latex}$`
    },
  })

  turndownService.addRule('subscript', {
    filter: ['sub'],
    replacement: (content) => (content ? `~${content}~` : ''),
  })

  turndownService.addRule('superscript', {
    filter: ['sup'],
    replacement: (content) => (content ? `^${content}^` : ''),
  })

  turndownService.addRule('taskListItem', {
    filter: (node) => {
      if (!(node instanceof HTMLElement)) return false
      if (node.nodeName.toLowerCase() !== 'li') return false
      if (node.getAttribute('data-type') === 'taskItem') return true
      const checkbox = node.querySelector('input[type="checkbox"]')
      return Boolean(checkbox)
    },
    replacement: (content, node) => {
      const el = node as HTMLElement
      const checkbox = el.querySelector(
        'input[type="checkbox"]',
      ) as HTMLInputElement | null
      const checked =
        el.getAttribute('data-checked') === 'true' ||
        (checkbox
          ? checkbox.checked || checkbox.hasAttribute('checked')
          : false)
      const prefix = checked ? '- [x] ' : '- [ ] '
      const cleaned = content
        .replace(/^\n+/, '')
        .replace(/\n+$/, '\n')
        .replace(/\n/gm, '\n  ')
      return `\n${prefix}${cleaned}${el.nextSibling ? '' : '\n'}`
    },
  })

  turndownService.addRule('tableToMarkdown', {
    filter: (node) =>
      node instanceof HTMLElement && node.nodeName.toLowerCase() === 'table',
    replacement: (_content, node) => {
      const table = node as HTMLElement
      const rows = Array.from(table.querySelectorAll('tr'))
      if (rows.length === 0) return ''

      const cellToMarkdown = (cell: Element) => {
        // Use turndown on cell contents to preserve inline formatting.
        const inner = (cell as HTMLElement).innerHTML || ''
        const md = inner
          ? turndownService!.turndown(inner)
          : cell.textContent || ''
        return md
          .replace(/\u00a0/g, ' ')
          .replace(/\n+/g, '<br>')
          .replace(/\s+/g, ' ')
          .trim()
          .replace(/\|/g, '\\|')
      }

      const grid = rows.map((row) =>
        Array.from(row.querySelectorAll('th,td')).map((cell) =>
          cellToMarkdown(cell),
        ),
      )

      // normalize column count
      const colCount = Math.max(...grid.map((r) => r.length), 0)
      if (colCount === 0) return ''
      const norm = grid.map((r) => {
        const copy = r.slice(0, colCount)
        while (copy.length < colCount) copy.push('')
        return copy
      })

      const header = norm[0]
      const body = norm.slice(1)
      const sep = Array.from({ length: colCount }, () => '---')
      const line = (cells: string[]) => `| ${cells.join(' | ')} |`
      const lines = [line(header), line(sep), ...body.map(line)]
      return `\n${lines.join('\n')}\n`
    },
  })

  return turndownService
}

function resolveRange(
  editor: EditorInstance,
  range?: { from: number; to: number } | null,
) {
  const maxPos = Math.max(1, editor.state.doc.content.size)
  const clamp = (pos: number) => Math.min(Math.max(1, pos), maxPos)

  if (range) {
    const from = clamp(range.from)
    const to = clamp(range.to)
    return from <= to ? { from, to } : { from: to, to: from }
  }

  const { from, to } = editor.state.selection
  return { from: clamp(from), to: clamp(to) }
}

function createMarkdownSlice(editor: EditorInstance, markdown: string) {
  const wrapper = document.createElement('div')
  wrapper.innerHTML = renderMarkdownToEditorHtml(markdown)
  return PMDOMParser.fromSchema(editor.state.schema).parseSlice(wrapper)
}

export function replaceEditorRangeWithMarkdown(
  editor: EditorInstance,
  markdown: string,
  range?: { from: number; to: number } | null,
) {
  const normalized = markdown.trim()
  if (!normalized) return false

  const nextRange = resolveRange(editor, range)
  const slice = createMarkdownSlice(editor, normalized)
  const selection = TextSelection.create(
    editor.view.state.doc,
    nextRange.from,
    nextRange.to,
  )

  editor.commands.focus()
  const tr = editor.view.state.tr
    .setSelection(selection)
    .replaceSelection(slice)
    .scrollIntoView()
  editor.view.dispatch(tr)
  return true
}

export function htmlToMarkdownBody(html: string) {
  const normalized = (html || '').trim()
  if (!normalized) return ''
  try {
    return getTurndownService().turndown(normalized).trim()
  } catch {
    return ''
  }
}
