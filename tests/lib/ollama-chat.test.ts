import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { streamOllamaChat } from '@/features/ai/providers/ollama/ollama.chat'

function createNdjsonStream(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder()
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk))
      controller.close()
    },
  })
}

describe('streamOllamaChat', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('streams ndjson deltas and returns full output', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      body: createNdjsonStream([
        '{"message":{"content":"你"},"done":false}\n',
        '{"message":{"content":"好"},"done":false}\n',
        '{"done":true}\n',
      ]),
    }) as typeof fetch

    const deltas: string[] = []
    const output = await streamOllamaChat({
      baseURL: 'http://127.0.0.1:11434',
      model: 'qwen2.5:7b',
      messages: [{ role: 'user', content: 'hi' }],
      onDelta: (d) => deltas.push(d),
    })

    expect(output).toBe('你好')
    expect(deltas).toEqual(['你', '好'])
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://127.0.0.1:11434/api/chat',
      expect.objectContaining({ method: 'POST', mode: 'cors' }),
    )
  })

  it('handles final line without newline', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      body: createNdjsonStream([
        '{"message":{"content":"A"},"done":false}\n',
        '{"done":true}',
      ]),
    }) as typeof fetch

    const output = await streamOllamaChat({
      baseURL: 'http://127.0.0.1:11434',
      model: 'qwen2.5:7b',
      messages: [{ role: 'user', content: 'hi' }],
      onDelta: () => {},
    })

    expect(output).toBe('A')
  })

  it('throws on chunk error', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      body: createNdjsonStream(['{"error":"model not found"}\n']),
    }) as typeof fetch

    await expect(
      streamOllamaChat({
        baseURL: 'http://127.0.0.1:11434',
        model: 'missing',
        messages: [{ role: 'user', content: 'hi' }],
        onDelta: () => {},
      }),
    ).rejects.toThrow('model not found')
  })

  it('throws when response is not ok', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      text: async () => '{"error":"boom"}',
    }) as unknown as typeof fetch

    await expect(
      streamOllamaChat({
        baseURL: 'http://127.0.0.1:11434',
        model: 'qwen2.5:7b',
        messages: [{ role: 'user', content: 'hi' }],
        onDelta: () => {},
      }),
    ).rejects.toThrow('boom')
  })

  it('rejects disallowed base url', async () => {
    await expect(
      streamOllamaChat({
        baseURL: 'http://localhost:11434',
        model: 'qwen2.5:7b',
        messages: [{ role: 'user', content: 'hi' }],
        onDelta: () => {},
      }),
    ).rejects.toThrow('仅支持本机 Ollama 地址')
  })
})
