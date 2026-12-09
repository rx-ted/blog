import type MarkdownIt from 'markdown-it'
import container from 'markdown-it-container'

/**
 * Generic ::: container support (non-wechat-special kinds can be added here later).
 * We intentionally DO NOT consume WeChat-specific containers (note/tip/warning/profile/...)
 * because those are normalized by the existing WeChat DOM normalizer and editor nodes.
 * No custom ::: container types are enabled currently.
 */
export function markdownItContainers(_md: MarkdownIt) {
  // Reserved for future generic containers.
  // Kept as a no-op plugin so renderer wiring is stable.
  void container
}

export default markdownItContainers
