import type MarkdownIt from 'markdown-it'
import type StateInline from 'markdown-it/lib/rules_inline/state_inline.mjs'

/**
 * Minimal subscript/superscript support for markdown-it.
 * - `~text~` => <sub>text</sub> (single tilde, no spaces/newlines)
 * - `^text^` => <sup>text</sup>
 *
 * We intentionally keep this conservative to avoid breaking code/math and
 * to avoid conflicting with GFM strikethrough (~~) in the public remark path.
 */
export function markdownItSubscript(md: MarkdownIt) {
  md.inline.ruler.after(
    'emphasis',
    'subscript',
    (state: StateInline, silent: boolean) => {
      return parseDelimited(state, silent, '~', 'sub_open', 'sub_close')
    },
  )
  md.inline.ruler.after(
    'subscript',
    'superscript',
    (state: StateInline, silent: boolean) => {
      return parseDelimited(state, silent, '^', 'sup_open', 'sup_close')
    },
  )
}

function parseDelimited(
  state: StateInline,
  silent: boolean,
  marker: string,
  openType: string,
  closeType: string,
) {
  const start = state.pos
  const max = state.posMax
  const ch = state.src.charCodeAt(start)
  if (ch !== marker.charCodeAt(0)) return false
  // Skip double markers (~~ is strikethrough in other contexts; keep safe).
  if (state.src[start + 1] === marker) return false
  // Don't match at end
  if (start + 2 > max) return false

  // Find closing marker
  let pos = start + 1
  let found = -1
  while (pos < max) {
    if (state.src[pos] === marker) {
      // avoid double marker
      if (state.src[pos + 1] === marker) {
        pos += 2
        continue
      }
      // content must be non-empty and not whitespace-only
      const content = state.src.slice(start + 1, pos)
      if (content && !/^\s|\s$/.test(content) && !content.includes('\n')) {
        found = pos
        break
      }
    }
    // don't cross certain boundaries
    if (state.src[pos] === '\n') break
    pos += 1
  }

  if (found === -1) return false
  if (silent) return true

  const content = state.src.slice(start + 1, found)
  state.push(openType, marker === '~' ? 'sub' : 'sup', 1)
  const text = state.push('text', '', 0)
  text.content = content
  state.push(closeType, marker === '~' ? 'sub' : 'sup', -1)
  state.pos = found + 1
  return true
}

export default markdownItSubscript
