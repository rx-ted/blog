import { streamOllamaChat } from '@/features/ai/providers/ollama/ollama.chat'
import { normalizeOllamaBaseUrl } from '@/features/ai/providers/ollama/ollama.models'
import { isLocalOllamaDisconnected } from '@/features/ai/client/local/local-ollama-state'

export type BrowserAiRuntimeConfig = {
  strategy: 'external-provider' | 'workers-ai' | 'disabled'
  connectionMode: 'server' | 'browser'
  profileId?: number
  provider?: string
  providerName?: string
  providerType?: string
  baseURL?: string
  model?: string
  temperature?: number
  maxTokens?: number
  actionPrompt?: string
  actionLabel?: string
  apiKey?: string
  isLocalHost?: boolean
  reason?: string
}

function normalizeBaseUrl(input: string): string {
  return input.trim().replace(/\/+$/, '')
}

export function isBrowserOllamaConfig(
  config:
    | Pick<BrowserAiRuntimeConfig, 'provider' | 'connectionMode'>
    | null
    | undefined,
): boolean {
  return Boolean(
    config &&
      config.connectionMode === 'browser' &&
      config.provider === 'ollama',
  )
}

function coerceText(value: unknown): string {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.map(coerceText).join('')
  if (value && typeof value === 'object') {
    const r = value as Record<string, unknown>
    const nested = r.text ?? r.content ?? r.value ?? r.output_text
    if (nested !== undefined) return coerceText(nested)
  }
  return ''
}

export async function resolveBrowserAiRuntime(options: {
  action?: string
  profileId?: number | null
  signal?: AbortSignal
}): Promise<BrowserAiRuntimeConfig> {
  const params = new URLSearchParams()
  if (options.action) params.set('action', options.action)
  if (
    typeof options.profileId === 'number' &&
    Number.isFinite(options.profileId)
  ) {
    params.set('profileId', String(options.profileId))
  }
  const res = await fetch(`/api/editor/ai-runtime?${params.toString()}`, {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
    signal: options.signal,
  })
  const data = (await res
    .json()
    .catch(() => ({}))) as BrowserAiRuntimeConfig & {
    error?: string
  }
  if (!res.ok) {
    throw new Error(data.error || '无法获取 AI 配置')
  }
  return data
}

export function isBrowserDirectConfig(
  config: BrowserAiRuntimeConfig | null | undefined,
): config is BrowserAiRuntimeConfig & {
  strategy: 'external-provider'
  connectionMode: 'browser'
  baseURL: string
  model: string
} {
  return Boolean(
    config &&
      config.strategy === 'external-provider' &&
      config.connectionMode === 'browser' &&
      config.baseURL &&
      config.model,
  )
}

export function buildBrowserConnectionHint(
  config: BrowserAiRuntimeConfig,
): string {
  const host = config.isLocalHost ? '本机模型服务' : '模型服务'
  const base = `无法连接${host}（${config.baseURL || ''}）。请确认服务已启动。`
  if (config.provider === 'ollama') {
    return `${base}
如果是本机 Ollama，请检查：
- 浏览器是否允许访问本地网络
- Ollama 的 OLLAMA_ORIGINS 是否包含当前站点 Origin（例如 https://your-blog.example.com），修改后重启 Ollama`
  }
  if (config.isLocalHost) {
    return `${base} 如果该服务需要 CORS，请允许当前站点 Origin。`
  }
  return base
}

async function* parseOpenAiSse(
  stream: ReadableStream<Uint8Array>,
  signal?: AbortSignal,
): AsyncGenerator<string> {
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  try {
    while (true) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n')
      let boundary = buffer.indexOf('\n\n')
      while (boundary >= 0) {
        const raw = buffer.slice(0, boundary)
        buffer = buffer.slice(boundary + 2)
        const data = raw
          .split('\n')
          .map((l) => l.trim())
          .filter((l) => l.startsWith('data:'))
          .map((l) => l.slice(5).trim())
          .join('\n')
        if (data && data !== '[DONE]') {
          try {
            const json = JSON.parse(data) as {
              choices?: Array<{
                delta?: {
                  content?: unknown
                  reasoning_content?: unknown
                  reasoning?: unknown
                }
                message?: { content?: unknown }
              }>
            }
            const choice = json.choices?.[0]
            const delta = choice?.delta
            const content =
              coerceText(delta?.content) ||
              (!coerceText(delta?.reasoning_content) &&
              !coerceText(delta?.reasoning)
                ? coerceText(choice?.message?.content)
                : '')
            if (content) yield content
          } catch {
            // ignore malformed chunk
          }
        }
        boundary = buffer.indexOf('\n\n')
      }
    }
  } finally {
    reader.releaseLock()
  }
}

export async function streamBrowserChatCompletion(options: {
  config: BrowserAiRuntimeConfig & { baseURL: string; model: string }
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>
  signal?: AbortSignal
  onDelta: (delta: string) => void
}): Promise<string> {
  const { config, messages, signal, onDelta } = options

  if (isBrowserOllamaConfig(config)) {
    if (isLocalOllamaDisconnected()) {
      throw new Error(
        '本机 Ollama 已断开连接。请在 AI 设置中重新测试连接后再试。',
      )
    }
    try {
      return await streamOllamaChat({
        baseURL: normalizeOllamaBaseUrl(config.baseURL),
        model: config.model,
        messages,
        signal,
        temperature: config.temperature,
        maxTokens: config.maxTokens,
        onDelta,
      })
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') throw error
      if (error instanceof TypeError) {
        throw new Error(buildBrowserConnectionHint(config))
      }
      throw error instanceof Error ? error : new Error(String(error))
    }
  }

  const baseURL = normalizeBaseUrl(config.baseURL)
  const url = `${baseURL}/chat/completions`
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  const key = (config.apiKey || '').trim()
  if (key) headers.Authorization = `Bearer ${key}`

  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: config.model,
        messages,
        temperature: config.temperature ?? 0.7,
        max_tokens: config.maxTokens ?? 2000,
        stream: true,
      }),
      signal,
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error
    throw new Error(buildBrowserConnectionHint(config))
  }

  if (!res.ok) {
    const raw = await res.text().catch(() => '')
    let msg = raw.trim()
    try {
      const j = JSON.parse(raw) as { error?: { message?: string } | string }
      if (typeof j?.error === 'string') msg = j.error
      else if (j?.error?.message) msg = j.error.message
    } catch {
      // keep raw
    }
    throw new Error(msg || `AI 请求失败：HTTP ${res.status}`)
  }

  const contentType = res.headers.get('content-type') || ''
  if (!contentType.includes('text/event-stream')) {
    const raw = await res.text().catch(() => '')
    try {
      const j = JSON.parse(raw) as {
        choices?: Array<{ message?: { content?: unknown } }>
      }
      const text = coerceText(j.choices?.[0]?.message?.content)
      if (text) {
        onDelta(text)
        return text
      }
    } catch {
      // fallthrough
    }
    if (raw.trim() && !raw.trim().startsWith('data:')) {
      onDelta(raw)
      return raw
    }
  }

  if (!res.body) throw new Error('AI 未返回可读流')
  let output = ''
  for await (const delta of parseOpenAiSse(res.body, signal)) {
    output += delta
    onDelta(delta)
  }
  return output
}
