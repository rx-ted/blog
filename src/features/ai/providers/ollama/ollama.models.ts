import type { LocalAIConnectionResult } from '@/features/ai/types/local-ai'
import { clearLocalOllamaDisconnected } from '@/features/ai/client/local/local-ollama-state'
import type { OllamaModel, OllamaTagsResponse } from './ollama.types'

export const DEFAULT_OLLAMA_BASE_URL = 'http://127.0.0.1:11434'
export const OLLAMA_NATIVE_ORIGIN = 'http://127.0.0.1:11434'

export function normalizeOllamaBaseUrl(input: string): string {
  const trimmed = (input || '').trim().replace(/\/+$/, '')
  if (!trimmed) return DEFAULT_OLLAMA_BASE_URL
  return trimmed.replace(/\/v1$/i, '')
}

export function isAllowedLocalOllamaBaseUrl(input: string): boolean {
  try {
    const normalized = normalizeOllamaBaseUrl(input)
    const url = new URL(normalized)
    const pathname = url.pathname.replace(/\/+$/, '')
    return (
      url.protocol === 'http:' &&
      url.hostname === '127.0.0.1' &&
      url.port === '11434' &&
      (pathname === '' || pathname === '')
    )
  } catch {
    return false
  }
}

function buildOllamaHeaders(): Record<string, string> {
  return { Accept: 'application/json' }
}

function buildOllamaFetchInit(
  signal?: AbortSignal,
): RequestInit & { targetAddressSpace?: 'loopback' } {
  // targetAddressSpace is a Chromium hint for Local Network Access; unsupported browsers ignore unknown fields.
  return {
    method: 'GET',
    mode: 'cors',
    cache: 'no-store',
    headers: buildOllamaHeaders(),
    signal,
    targetAddressSpace: 'loopback',
  }
}

export function formatOllamaConnectionError(error: unknown): string {
  if (error instanceof Error) {
    if (error.name === 'AbortError') return '连接超时或请求已取消。'
    const message = error.message.trim()
    if (message) return message
  }
  return '无法连接本机 Ollama。'
}

export function buildOllamaDiagnosticMessage(detail?: string): string {
  const base = detail?.trim() || '无法连接本机 Ollama。'
  return `${base}
请检查：
- Ollama 是否已启动
- 当前浏览器是否允许访问本地网络
- Ollama 的 OLLAMA_ORIGINS 是否包含当前站点 Origin（例如 https://your-blog.example.com）`
}

export async function getOllamaModels(
  baseURL: string,
  signal?: AbortSignal,
): Promise<OllamaModel[]> {
  const origin = normalizeOllamaBaseUrl(baseURL)
  if (!isAllowedLocalOllamaBaseUrl(origin)) {
    throw new Error('仅支持本机 Ollama 地址：http://127.0.0.1:11434')
  }

  const response = await fetch(
    `${origin}/api/tags`,
    buildOllamaFetchInit(signal),
  )

  if (!response.ok) {
    throw new Error(`获取模型列表失败：HTTP ${response.status}`)
  }

  const data = (await response.json()) as OllamaTagsResponse
  return Array.isArray(data.models) ? data.models : []
}

export async function checkOllamaConnection(
  baseURL: string,
  options?: { timeoutMs?: number; signal?: AbortSignal },
): Promise<LocalAIConnectionResult> {
  const origin = normalizeOllamaBaseUrl(baseURL)
  if (!isAllowedLocalOllamaBaseUrl(origin)) {
    return {
      success: false,
      status: 'error',
      error: '仅支持本机 Ollama 地址：http://127.0.0.1:11434',
      message: '仅支持本机 Ollama 地址：http://127.0.0.1:11434',
    }
  }

  const timeoutMs = options?.timeoutMs ?? 8000
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)
  const onAbort = () => controller.abort()
  options?.signal?.addEventListener('abort', onAbort, { once: true })
  const startedAt = Date.now()

  try {
    const models = await getOllamaModels(origin, controller.signal)
    const latency = Date.now() - startedAt
    clearLocalOllamaDisconnected()
    if (models.length === 0) {
      return {
        success: true,
        status: 'model-unavailable',
        latency,
        models,
        message: 'Ollama 已连接，但未发现可用模型。',
      }
    }
    return {
      success: true,
      status: 'connected',
      latency,
      models,
      message: '连接成功',
    }
  } catch (error) {
    const aborted = controller.signal.aborted
    const detail = aborted
      ? options?.signal?.aborted
        ? '连接已取消。'
        : '连接超时（8 秒）。'
      : formatOllamaConnectionError(error)
    const isFetchFailure =
      error instanceof TypeError ||
      (error instanceof Error && /failed to fetch|network/i.test(error.message))

    return {
      success: false,
      status: aborted && options?.signal?.aborted ? 'disconnected' : 'error',
      latency: Date.now() - startedAt,
      error: detail,
      message: isFetchFailure ? buildOllamaDiagnosticMessage(detail) : detail,
    }
  } finally {
    clearTimeout(timeoutId)
    options?.signal?.removeEventListener('abort', onAbort)
  }
}
