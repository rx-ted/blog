import type { OllamaModel } from '@/features/ai/types/local-ai'

export type { OllamaModel }

export interface OllamaTagsResponse {
  models?: OllamaModel[]
}

export interface OllamaChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface OllamaChatRequest {
  model: string
  messages: OllamaChatMessage[]
  stream?: boolean
  options?: {
    temperature?: number
    num_predict?: number
  }
}

export interface OllamaChatChunk {
  model?: string
  created_at?: string
  message?: {
    role?: string
    content?: string
  }
  done?: boolean
  done_reason?: string
  error?: string
}
