export type LocalAIStatus =
  | 'disconnected'
  | 'checking'
  | 'permission-required'
  | 'connecting'
  | 'connected'
  | 'model-unavailable'
  | 'error'

export interface OllamaModelDetails {
  format?: string
  family?: string
  parameter_size?: string
  quantization_level?: string
}

export interface OllamaModel {
  name: string
  model: string
  size?: number
  digest?: string
  modified_at?: string
  details?: OllamaModelDetails
}

export interface LocalAIConnectionState {
  status: LocalAIStatus
  message?: string
  models: OllamaModel[]
  checkedAt?: number
  latency?: number
}

export interface LocalAIConnectionResult {
  success: boolean
  status: LocalAIStatus
  message?: string
  error?: string
  models?: OllamaModel[]
  latency?: number
}
