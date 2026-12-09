import type { ChatTransport, UIMessage, UIMessageChunk } from 'ai'
import {
  streamBrowserChatCompletion,
  type BrowserAiRuntimeConfig,
} from '@/features/ai/client/browser-ai'

type TextUiMessage = UIMessage

function getTextFromMessage(message: TextUiMessage): string {
  return (message.parts || [])
    .filter((p): p is { type: 'text'; text: string } => p.type === 'text')
    .map((p) => p.text)
    .join('')
}

function buildSystemPrompt(
  context: Record<string, unknown> | undefined,
): string {
  const ctx = (context || {}) as {
    title?: string
    documentText?: string
    sectionToc?: string
    currentSection?: string
    selectedText?: string
    description?: string
    category?: string
    tags?: string[]
    slug?: string
  }
  const lines: string[] = [
    '你是博客编辑器里的中文写作助手。请直接帮助用户写作、改写、扩写、缩写、润色、总结或续写。',
    '只输出对用户有用的结果，不要解释你的推理过程。',
    '当用户要求给出正文内容时，优先返回可直接插入文章的 Markdown。',
  ]
  if (ctx.title) lines.push(`文章标题：${ctx.title}`)
  if (ctx.slug) lines.push(`Slug：${ctx.slug}`)
  if (ctx.description) lines.push(`摘要：${ctx.description}`)
  if (ctx.category) lines.push(`分类：${ctx.category}`)
  if (Array.isArray(ctx.tags) && ctx.tags.length)
    lines.push(`标签：${ctx.tags.join('、')}`)
  if (ctx.currentSection) lines.push(`当前章节：\n${ctx.currentSection}`)
  if (ctx.selectedText) lines.push(`用户选中文本：\n${ctx.selectedText}`)
  if (ctx.sectionToc) lines.push(`目录概览：\n${ctx.sectionToc}`)
  if (ctx.documentText) {
    const doc =
      ctx.documentText.length > 12000
        ? `${ctx.documentText.slice(0, 12000)}\n\n[正文已截断]`
        : ctx.documentText
    lines.push(`正文内容：\n${doc}`)
  }
  lines.push(
    '注意：当前为浏览器直连本地模型模式，不支持自动读取/修改编辑器字段、联网搜索或生成图片。若用户要求这些操作，请直接给出可手动复制的内容。',
  )
  return lines.join('\n\n')
}

export function createBrowserChatTransport(options: {
  getConfig: () => Promise<
    BrowserAiRuntimeConfig & { baseURL: string; model: string }
  >
  getContext: () => Record<string, unknown> | undefined
}): ChatTransport<TextUiMessage> {
  return {
    async sendMessages({ messages, abortSignal }) {
      const config = await options.getConfig()
      const system = buildSystemPrompt(options.getContext())

      const mapped = messages
        .map((m) => {
          const text = getTextFromMessage(m)
          if (!text.trim()) return null
          const role = m.role === 'assistant' ? 'assistant' : 'user'
          return { role, content: text } as const
        })
        .filter(Boolean) as Array<{
        role: 'system' | 'user' | 'assistant'
        content: string
      }>

      const messageId = `m-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      const textId = `t-${messageId}`

      return new ReadableStream<UIMessageChunk>({
        async start(controller) {
          controller.enqueue({ type: 'start', messageId })
          controller.enqueue({ type: 'text-start', id: textId })
          try {
            const output = await streamBrowserChatCompletion({
              config,
              messages: [{ role: 'system', content: system }, ...mapped],
              signal: abortSignal,
              onDelta: (delta) => {
                controller.enqueue({ type: 'text-delta', id: textId, delta })
              },
            })
            if (!output.trim()) {
              throw new Error('AI 返回为空')
            }
            controller.enqueue({ type: 'text-end', id: textId })
            controller.enqueue({ type: 'finish', finishReason: 'stop' })
            controller.close()
          } catch (error) {
            const message =
              error instanceof Error ? error.message : 'AI 请求失败'
            controller.enqueue({ type: 'text-end', id: textId })
            controller.enqueue({ type: 'error', errorText: message })
            controller.enqueue({ type: 'finish', finishReason: 'error' })
            controller.close()
          }
        },
      })
    },
    async reconnectToStream() {
      return null
    },
  }
}
