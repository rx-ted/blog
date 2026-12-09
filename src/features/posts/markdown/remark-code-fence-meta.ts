import { visit } from 'unist-util-visit'

type MdastNode = {
  type: string
  lang?: string | null
  meta?: string | null
  data?: { hProperties?: Record<string, string> } & Record<string, unknown>
}

/**
 * Preserve fenced code meta (e.g. `[config.ts]`, `title="config.ts"`) as
 * `data-meta` on the generated <code> element so DOM normalizers/serializers
 * can recover labels. We only set data attributes (no raw HTML).
 */
export function remarkCodeFenceMeta() {
  return (tree: unknown) => {
    visit(tree as any, 'code', (node: MdastNode) => {
      const meta = (node.meta || '').trim()
      if (!meta) return
      const data = node.data || {}
      const h = data.hProperties || {}
      h['data-meta'] = meta
      data.hProperties = h
      node.data = data
    })
  }
}

export default remarkCodeFenceMeta
