import { remark } from 'remark'
import remarkGfm from 'remark-gfm'
import remarkHtml from 'remark-html'
import { remarkCodeFenceMeta } from './remark-code-fence-meta'
import { remarkSubSuper } from './remark-sub-super'

/**
 * Server-side markdown -> HTML renderer for stored/public post content.
 * Keeps GFM behavior (tables, strikethrough, task lists, autolinks).
 * Also supports subscript (~H2O~) and superscript (^2^).
 * Intentionally separate from editor markdown rendering to avoid changing
 * public content output.
 */
export async function renderMarkdownToPublicHtml(content: string) {
  return (
    await remark()
      .use(remarkGfm, { singleTilde: false })
      .use(remarkSubSuper)
      .use(remarkCodeFenceMeta)
      .use(remarkHtml, { sanitize: false })
      .process(content)
  ).toString()
}
