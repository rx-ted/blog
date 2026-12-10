import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import {
  checkOllamaConnection,
  getOllamaModels,
  isAllowedLocalOllamaBaseUrl,
  normalizeOllamaBaseUrl,
} from '@/features/ai/providers/ollama/ollama.models'

describe('ollama.models', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('normalizes /v1 suffix to native origin', () => {
    expect(normalizeOllamaBaseUrl('http://127.0.0.1:11434/v1/')).toBe(
      'http://127.0.0.1:11434',
    )
  })

  it('allows only local ollama origin', () => {
    expect(isAllowedLocalOllamaBaseUrl('http://127.0.0.1:11434')).toBe(true)
    expect(isAllowedLocalOllamaBaseUrl('http://127.0.0.1:11434/v1')).toBe(true)
    expect(isAllowedLocalOllamaBaseUrl('http://localhost:11434')).toBe(false)
    expect(isAllowedLocalOllamaBaseUrl('http://192.168.1.2:11434')).toBe(false)
    expect(isAllowedLocalOllamaBaseUrl('https://127.0.0.1:11434')).toBe(false)
  })

  it('parses models from /api/tags', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        models: [{ name: 'qwen2.5:7b', model: 'qwen2.5:7b' }],
      }),
    }) as typeof fetch

    const models = await getOllamaModels('http://127.0.0.1:11434')
    expect(models).toHaveLength(1)
    expect(models[0].name).toBe('qwen2.5:7b')
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://127.0.0.1:11434/api/tags',
      expect.objectContaining({ method: 'GET', mode: 'cors' }),
    )
  })

  it('returns model-unavailable when model list is empty', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ models: [] }),
    }) as typeof fetch

    const result = await checkOllamaConnection('http://127.0.0.1:11434')
    expect(result.success).toBe(true)
    expect(result.status).toBe('model-unavailable')
  })

  it('maps network failures to diagnostic error', async () => {
    globalThis.fetch = vi
      .fn()
      .mockRejectedValue(new TypeError('Failed to fetch')) as typeof fetch

    const result = await checkOllamaConnection('http://127.0.0.1:11434')
    expect(result.success).toBe(false)
    expect(result.status).toBe('error')
    expect(result.message).toContain('OLLAMA_ORIGINS')
  })

  it('rejects disallowed base url', async () => {
    const result = await checkOllamaConnection('http://localhost:11434')
    expect(result.success).toBe(false)
    expect(result.status).toBe('error')
  })
})
