import { visit } from 'unist-util-visit'

type MdNode = {
  type: string
  value?: string
  children?: MdNode[]
  data?: Record<string, unknown>
}

/**
 * Remark plugin to support:
 * - ~sub~ => subscript (single tilde)
 * - ^sup^ => superscript
 *
 * Conservative: ignores ~~ (strikethrough), skips empty/space-padded.
 */
export function remarkSubSuper() {
  return (tree: MdNode) => {
    visit(tree as never, 'text', ((
      node: MdNode,
      index: number | undefined,
      parent: MdNode | undefined,
    ) => {
      if (
        !parent ||
        typeof index !== 'number' ||
        !Array.isArray(parent.children)
      ) {
        return
      }
      const value = node.value
      if (
        typeof value !== 'string' ||
        (!value.includes('~') && !value.includes('^'))
      ) {
        return
      }

      const parts: MdNode[] = []
      let cursor = 0
      // Match ^...^ or ~...~ but not ~~...~~
      const re =
        /(\^([^\s^][^^\n]*?[^\s^]|[^\s^])\^)|(~(?!~)([^\s~][^~\n]*?[^\s~]|[^\s~])~(?!~))/g
      let changed = false
      for (const m of value.matchAll(re)) {
        const start = m.index ?? 0
        const raw = m[0]
        // skip if this is part of ~~ (handled elsewhere) - guard
        if (raw.startsWith('~') && value[start - 1] === '~') continue
        if (raw.startsWith('~') && value[start + raw.length] === '~') continue

        const isSup = raw.startsWith('^')
        const inner = isSup ? (m[2] ?? '') : (m[4] ?? '')
        if (!inner) continue

        if (start > cursor) {
          parts.push({ type: 'text', value: value.slice(cursor, start) })
        }
        parts.push({
          type: isSup ? 'superscript' : 'subscript',
          children: [{ type: 'text', value: inner }],
          data: { hName: isSup ? 'sup' : 'sub' },
        })
        cursor = start + raw.length
        changed = true
      }

      if (!changed) return
      if (cursor < value.length) {
        parts.push({ type: 'text', value: value.slice(cursor) })
      }

      parent.children.splice(index, 1, ...parts)
      return index + parts.length
    }) as never)
  }
}

export default remarkSubSuper
