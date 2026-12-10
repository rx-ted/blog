import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import {
  buildBrowserConnectionHint,
  isBrowserOllamaConfig,
  streamBrowserChatCompletion,
} from '@/features/ai/client/browser-ai'

function createNdjsonStream(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder()
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk))
      controller.close()
    },
  })
}

describe('browser-ai', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.restoreAllMocks()
    const g = globalThis as unknown as {
      window?: { localStorage?: { removeItem: (k: string) => void } }
    }
    try {
      g.window?.localStorage?.removeItem('blog:ai:local-ollama:disconnected')
    } catch {
      // ignore
    }
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('detects browser ollama config', () => {
    expect(
      isBrowserOllamaConfig({ provider: 'ollama', connectionMode: 'browser' }),
    ).toBe(true)
    expect(
      isBrowserOllamaConfig({ provider: 'openai', connectionMode: 'browser' }),
    ).toBe(false)
  })

  it('builds ollama-specific connection hint', () => {
    const hint = buildBrowserConnectionHint({
      strategy: 'external-provider',
      connectionMode: 'browser',
      provider: 'ollama',
      baseURL: 'http://127.0.0.1:11434',
      isLocalHost: true,
    })
    expect(hint).toContain('OLLAMA_ORIGINS')
    expect(hint).not.toContain('OLLAMA_ORIGINS="*"')
  })

  it('routes browser ollama chat to native /api/chat', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      body: createNdjsonStream(['{"message":{"content":"ok"},"done":true}\n']),
    }) as typeof fetch

    const out = await streamBrowserChatCompletion({
      config: {
        strategy: 'external-provider',
        connectionMode: 'browser',
        provider: 'ollama',
        baseURL: 'http://127.0.0.1:11434/v1',
        model: 'qwen2.5:7b',
      },
      messages: [{ role: 'user', content: 'hi' }],
      onDelta: () => {},
    })

    expect(out).toBe('ok')
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://127.0.0.1:11434/api/chat',
      expect.anything(),
    )
  })

  it('blocks local ollama when disconnected flag is set', async () => {
    const store = new Map<string, string>()
    const localStorage = {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    }
    vi.stubGlobal('window', { localStorage })
    localStorage.setItem('blog:ai:local-ollama:disconnected', '1')

    await expect(
      streamBrowserChatCompletion({
        config: {
          strategy: 'external-provider',
          connectionMode: 'browser',
          provider: 'ollama',
          baseURL: 'http://127.0.0.1:11434',
          model: 'qwen2.5:7b',
        },
        messages: [{ role: 'user', content: 'hi' }],
        onDelta: () => {},
      }),
    ).rejects.toThrow('已断开连接')
    vi.unstubAllGlobals()
  })
})
