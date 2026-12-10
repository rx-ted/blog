import {
  normalizeOllamaBaseUrl,
  isAllowedLocalOllamaBaseUrl,
} from './ollama.models'
import type {
  OllamaChatChunk,
  OllamaChatMessage,
  OllamaChatRequest,
} from './ollama.types'

export interface OllamaChatOptions {
  baseURL: string
  model: string
  messages: OllamaChatMessage[]
  signal?: AbortSignal
  temperature?: number
  maxTokens?: number
  onDelta: (text: string) => void
}

function toOllamaRequest(options: OllamaChatOptions): OllamaChatRequest {
  return {
    model: options.model,
    messages: options.messages,
    stream: true,
    options: {
      temperature: options.temperature ?? 0.7,
      num_predict: options.maxTokens ?? 2000,
    },
  }
}

function parseNdjsonLine(line: string): OllamaChatChunk | null {
  const trimmed = line.trim()
  if (!trimmed) return null
  return JSON.parse(trimmed) as OllamaChatChunk
}

export async function streamOllamaChat(
  options: OllamaChatOptions,
): Promise<string> {
  const origin = normalizeOllamaBaseUrl(options.baseURL)
  if (!isAllowedLocalOllamaBaseUrl(origin)) {
    throw new Error('仅支持本机 Ollama 地址：http://127.0.0.1:11434')
  }
  if (!options.model.trim()) {
    throw new Error('请先选择 Ollama 模型')
  }

  const response = await fetch(`${origin}/api/chat`, {
    method: 'POST',
    mode: 'cors',
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/x-ndjson, application/json',
    },
    body: JSON.stringify(toOllamaRequest(options)),
    signal: options.signal,
  })

  if (!response.ok) {
    const raw = await response.text().catch(() => '')
    let message = raw.trim()
    try {
      const parsed = JSON.parse(raw) as { error?: string; message?: string }
      message = parsed.error || parsed.message || message
    } catch {
      // keep raw
    }
    throw new Error(message || `Ollama 请求失败：HTTP ${response.status}`)
  }

  if (!response.body) {
    throw new Error('Ollama 未返回可读流')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let output = ''
  let sawDone = false

  try {
    while (true) {
      if (options.signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError')
      }
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n')

      let lineEnd = buffer.indexOf('\n')
      while (lineEnd >= 0) {
        const line = buffer.slice(0, lineEnd)
        buffer = buffer.slice(lineEnd + 1)
        const chunk = parseNdjsonLine(line)
        if (chunk) {
          if (chunk.error) {
            throw new Error(chunk.error)
          }
          const delta = chunk.message?.content || ''
          if (delta) {
            output += delta
            options.onDelta(delta)
          }
          if (chunk.done) {
            sawDone = true
          }
        }
        lineEnd = buffer.indexOf('\n')
      }
    }

    const tail = buffer.trim()
    if (tail) {
      const chunk = parseNdjsonLine(tail)
      if (chunk) {
        if (chunk.error) throw new Error(chunk.error)
        const delta = chunk.message?.content || ''
        if (delta) {
          output += delta
          options.onDelta(delta)
        }
        if (chunk.done) sawDone = true
      }
    }
  } finally {
    reader.releaseLock()
  }

  if (!output.trim() && !sawDone) {
    throw new Error('Ollama 返回为空')
  }

  return output
}
