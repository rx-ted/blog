import type MarkdownIt from 'markdown-it'
import type StateCore from 'markdown-it/lib/rules_core/state_core.mjs'

/**
 * Minimal task list support for markdown-it:
 * - [ ] / [x] / [X] at start of list item paragraph => data-task/checked attrs.
 * Output is compatible with GFM-style task list HTML.
 */
export function markdownItTaskLists(md: MarkdownIt) {
  md.core.ruler.after('inline', 'task-lists', (state: StateCore) => {
    const tokens = state.tokens
    for (let i = 2; i < tokens.length; i++) {
      const token = tokens[i]
      if (!token || token.type !== 'inline') continue
      const prev = tokens[i - 1]
      const prev2 = tokens[i - 2]
      if (!prev || prev.type !== 'paragraph_open') continue
      // find list_item_open before paragraph_open
      if (!prev2 || prev2.type !== 'list_item_open') continue

      const m = token.content.match(/^\[( |x|X)\]\s+/)
      if (!m) continue

      const checked = m[1].toLowerCase() === 'x'
      // mark list item
      prev2.attrSet('data-type', 'taskItem')
      prev2.attrSet('data-checked', checked ? 'true' : 'false')
      // mark parent list as task list when possible
      for (let j = i - 3; j >= 0; j--) {
        const t = tokens[j]
        if (!t) break
        if (t.type === 'bullet_list_open' || t.type === 'ordered_list_open') {
          t.attrSet('data-type', 'taskList')
          break
        }
        if (t.type === 'list_item_open') {
          // keep scanning upward
        }
      }

      // strip marker from inline content
      token.content = token.content.replace(/^\[( |x|X)\]\s+/, '')
      // also strip from first child token if present
      const firstChild = token.children?.[0]
      if (firstChild && firstChild.type === 'text') {
        firstChild.content = firstChild.content.replace(/^\[( |x|X)\]\s+/, '')
      }

      // inject checkbox node tokens at start of paragraph
      const checkbox = new state.Token('html_inline', '', 0)
      checkbox.content = `<label><input type="checkbox"${checked ? ' checked' : ''} /></label>`
      token.children = token.children || []
      token.children.unshift(checkbox)
    }
  })
}

export default markdownItTaskLists
