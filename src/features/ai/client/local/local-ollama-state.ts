import type { LocalAIConnectionState } from '@/features/ai/types/local-ai'

const DISCONNECT_KEY = 'blog:ai:local-ollama:disconnected'

export function getDefaultLocalAIConnectionState(): LocalAIConnectionState {
  return {
    status: 'disconnected',
    models: [],
  }
}

export function markLocalOllamaDisconnected(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(DISCONNECT_KEY, '1')
  } catch {
    // ignore
  }
}

export function clearLocalOllamaDisconnected(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(DISCONNECT_KEY)
  } catch {
    // ignore
  }
}

export function isLocalOllamaDisconnected(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(DISCONNECT_KEY) === '1'
  } catch {
    return false
  }
}

export class LocalOllamaRequestController {
  private controller: AbortController | null = null

  start(): AbortSignal {
    this.abort()
    this.controller = new AbortController()
    return this.controller.signal
  }

  abort(): void {
    this.controller?.abort()
    this.controller = null
  }

  clear(): void {
    this.controller = null
  }
}
