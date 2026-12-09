import MarkdownIt from 'markdown-it'
import { markdownMathPlugin } from './math'
import { markdownItContainers } from './markdown-it-containers'
import { markdownItSubscript } from './markdown-it-subscript'
import { markdownItTaskLists } from './markdown-it-task-lists'

const markdownParser = MarkdownIt({
  html: false,
  linkify: true,
})
  .use(markdownItContainers)
  .use(markdownItSubscript)
  .use(markdownItTaskLists)

const editorMarkdownParser = MarkdownIt({
  html: false,
  linkify: true,
})
  .use(markdownMathPlugin)
  .use(markdownItContainers)
  .use(markdownItSubscript)

function normalizeMarkdownInput(markdown: string) {
  return markdown.trim()
}

export function renderMarkdownToHtml(markdown: string) {
  return markdownParser.render(normalizeMarkdownInput(markdown))
}

export function renderMarkdownToEditorHtml(markdown: string) {
  return editorMarkdownParser.render(normalizeMarkdownInput(markdown))
}
