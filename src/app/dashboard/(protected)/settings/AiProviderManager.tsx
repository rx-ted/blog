'use client'

import { useEffect, useMemo, useState } from 'react'
import { useToast } from '@/components/feedback/Toast'
import { Modal } from '@/components/ui/Modal'
import {
  AI_PROVIDER_CATEGORIES,
  AI_PROVIDER_MAP,
  AI_PROVIDER_PRESETS,
} from '@/features/ai/config/ai-provider-presets'
import {
  clampMaxTokens,
  clampTemperature,
  normalizeBaseUrl,
} from '@/features/ai/config/ai-provider-profiles'
import {
  checkOllamaConnection,
  getOllamaModels,
  normalizeOllamaBaseUrl,
} from '@/features/ai/providers/ollama/ollama.models'
import { markLocalOllamaDisconnected } from '@/features/ai/client/local/local-ollama-state'
import type { LocalAIConnectionResult } from '@/features/ai/types/local-ai'
import {
  createModelOptions,
  ProviderBasicFields,
  ProviderDialog,
  ProviderListTable,
  ProviderTemplateModal,
  type BaseProviderFormState,
  type BaseProviderProfile,
  type ModelsResponse,
  type ProviderTemplateGroup,
} from '@/app/dashboard/(protected)/settings/provider-manager-shared'

const CUSTOM_PROVIDER_ID = 'custom'

interface ProviderProfile extends BaseProviderProfile {
  temperature: number
  max_tokens: number
}

interface ProviderFormState extends BaseProviderFormState {
  id?: number
  temperature: number
  max_tokens: number
}

function createEmptyForm(): ProviderFormState {
  return {
    name: '',
    provider: CUSTOM_PROVIDER_ID,
    provider_name: '自定义',
    provider_type: 'openai_compatible',
    provider_category: '',
    api_key_url: '',
    base_url: '',
    model: '',
    temperature: 0.7,
    max_tokens: 2000,
    api_key: '',
    is_default: false,
    connection_mode: 'server',
    api_key_masked: '',
  }
}

function mapProfileToForm(profile: ProviderProfile): ProviderFormState {
  return {
    id: profile.id,
    name: profile.name,
    provider: profile.provider,
    provider_name: profile.provider_name,
    provider_type: profile.provider_type,
    provider_category: profile.provider_category,
    api_key_url: profile.api_key_url,
    base_url: profile.base_url,
    model: profile.model,
    temperature: clampTemperature(Number(profile.temperature)),
    max_tokens: clampMaxTokens(Number(profile.max_tokens)),
    api_key: '',
    is_default: profile.is_default === 1,
    connection_mode:
      profile.connection_mode ||
      (profile.provider === 'ollama' ? 'browser' : 'server'),
    api_key_masked: profile.api_key_masked || '',
  }
}

export function AiProviderManager() {
  const toast = useToast()

  const [profiles, setProfiles] = useState<ProviderProfile[]>([])
  const [defaultProfileId, setDefaultProfileId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  const [editing, setEditing] = useState<ProviderFormState | null>(null)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [loadingModels, setLoadingModels] = useState(false)

  const [models, setModels] = useState<Array<{ id: string; name: string }>>([])
  const [modelsSource, setModelsSource] = useState<
    'provider' | 'preset' | null
  >(null)
  const [modelsWarning, setModelsWarning] = useState('')
  const [testResult, setTestResult] = useState<{
    success: boolean
    message: string
  } | null>(null)
  const [localConnection, setLocalConnection] =
    useState<LocalAIConnectionResult | null>(null)

  const [templateModalOpen, setTemplateModalOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<ProviderProfile | null>(null)

  const groupedPresets = useMemo(
    () =>
      AI_PROVIDER_CATEGORIES.map((category) => ({
        category,
        presets: AI_PROVIDER_PRESETS.filter((p) => p.category === category),
      })).filter(
        (group) => group.presets.length > 0,
      ) as ProviderTemplateGroup[],
    [],
  )

  const modelOptions = useMemo(() => {
    return createModelOptions(models, editing?.model || '')
  }, [editing?.model, models])

  const loadProfiles = async () => {
    try {
      const res = await fetch('/api/admin/ai-provider')
      if (!res.ok) throw new Error('加载失败')
      const data = (await res.json()) as {
        profiles: ProviderProfile[]
        default_profile_id?: number | null
      }
      setProfiles(data.profiles || [])
      setDefaultProfileId(
        typeof data.default_profile_id === 'number'
          ? data.default_profile_id
          : null,
      )
    } catch {
      toast.error('加载 AI 配置失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProfiles()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const isBrowserOllamaEditing = (form: ProviderFormState | null) =>
    Boolean(
      form &&
        form.provider === 'ollama' &&
        (form.connection_mode || 'server') === 'browser',
    )

  const openCreate = () => {
    setEditing(createEmptyForm())
    setModels([])
    setModelsSource(null)
    setModelsWarning('')
    setTestResult(null)
    setLocalConnection(null)
  }

  const openEdit = (profile: ProviderProfile) => {
    setEditing(mapProfileToForm(profile))
    setModels([])
    setModelsSource(null)
    setModelsWarning('')
    setTestResult(null)
    setLocalConnection(null)
  }

  const applyPreset = (presetId: string) => {
    if (!editing) return

    if (presetId === CUSTOM_PROVIDER_ID) {
      setEditing({
        ...editing,
        provider: CUSTOM_PROVIDER_ID,
        provider_name: '自定义',
        provider_type: 'openai_compatible',
        provider_category: '',
        api_key_url: '',
        base_url: '',
        model: '',
        connection_mode: 'server',
      })
    } else {
      const preset = AI_PROVIDER_MAP[presetId]
      if (!preset) return

      setEditing({
        ...editing,
        provider: preset.id,
        provider_name: preset.name,
        provider_type: preset.providerType,
        provider_category: preset.category,
        api_key_url: preset.apiKeyUrl || '',
        base_url: preset.baseUrl,
        model: preset.defaultModel,
        name: editing.name.trim() ? editing.name : preset.name,
        connection_mode: preset.id === 'ollama' ? 'browser' : 'server',
      })
    }

    setModels([])
    setModelsSource(null)
    setModelsWarning('')
    setTestResult(null)
    setLocalConnection(null)
    setTemplateModalOpen(false)
  }

  const handleFetchModels = async () => {
    if (!editing) return
    if (!editing.base_url.trim()) {
      toast.error('请先填写 Base URL')
      return
    }

    if (
      editing.provider !== 'ollama' &&
      !editing.api_key.trim() &&
      !editing.api_key_masked &&
      !editing.id
    ) {
      toast.error('当前平台需要填写 API Key')
      return
    }

    setLoadingModels(true)
    setModelsWarning('')
    setTestResult(null)

    try {
      if (isBrowserOllamaEditing(editing)) {
        const baseUrl = normalizeOllamaBaseUrl(editing.base_url)
        const next = await getOllamaModels(baseUrl)
        const nextModels = next.map((m) => ({
          id: m.name || m.model,
          name: m.name || m.model,
        }))
        setModels(nextModels)
        setModelsSource('provider')
        setModelsWarning('')
        setLocalConnection({
          success: true,
          status: nextModels.length > 0 ? 'connected' : 'model-unavailable',
          models: next,
          message:
            nextModels.length > 0
              ? `已从本机 Ollama 加载 ${nextModels.length} 个模型`
              : 'Ollama 已连接，但未发现可用模型。',
        })
        if (nextModels.length > 0) {
          if (!editing.model.trim()) {
            setEditing((prev) =>
              prev ? { ...prev, model: nextModels[0].id } : prev,
            )
          }
          toast.success(`已加载 ${nextModels.length} 个模型`)
        } else {
          toast.warning('Ollama 已连接，但未发现可用模型')
        }
        return
      }

      const params = new URLSearchParams({
        provider: editing.provider,
        provider_type: editing.provider_type,
        base_url: normalizeBaseUrl(editing.base_url),
      })
      if (editing.id) params.set('profile_id', String(editing.id))
      if (editing.api_key.trim()) params.set('api_key', editing.api_key.trim())

      const res = await fetch(
        `/api/admin/ai-provider/models?${params.toString()}`,
      )
      const data = (await res.json()) as ModelsResponse
      if (!res.ok) {
        throw new Error(data.error || '获取模型列表失败')
      }

      const nextModels = data.models || []
      setModels(nextModels)
      setModelsSource(data.source || null)
      setModelsWarning(data.warning || '')
      if (nextModels.length > 0) {
        if (!editing.model.trim()) {
          setEditing((prev) =>
            prev ? { ...prev, model: nextModels[0].id } : prev,
          )
        }
        if (data.source === 'preset') {
          toast.warning(
            data.warning ||
              `接口不可用，已回退 ${nextModels.length} 个预设模型`,
          )
        } else if (data.warning) {
          toast.warning(data.warning)
        } else {
          toast.success(`已加载 ${nextModels.length} 个模型`)
        }
      } else {
        toast.error('未获取到模型列表')
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : '获取模型列表失败'
      if (isBrowserOllamaEditing(editing)) {
        setLocalConnection({
          success: false,
          status: 'error',
          error: message,
          message,
        })
      }
      toast.error(message)
      setModels([])
      setModelsSource(null)
      setModelsWarning('')
    } finally {
      setLoadingModels(false)
    }
  }

  const handleTest = async () => {
    if (!editing) return

    if (isBrowserOllamaEditing(editing)) {
      if (!editing.base_url.trim()) {
        toast.error('请填写 Base URL')
        return
      }
      setTesting(true)
      setTestResult(null)
      setLocalConnection({ success: false, status: 'connecting', models: [] })
      try {
        const result = await checkOllamaConnection(editing.base_url, {
          timeoutMs: 8000,
        })
        setLocalConnection(result)
        if (result.success) {
          const models = result.models || []
          setModels(
            models.map((m) => ({
              id: m.name || m.model,
              name: m.name || m.model,
            })),
          )
          setModelsSource('provider')
          setModelsWarning('')
          if (!editing.model.trim() && models[0]) {
            setEditing((prev) =>
              prev
                ? { ...prev, model: models[0].name || models[0].model }
                : prev,
            )
          }
          const latency =
            typeof result.latency === 'number' ? ` · ${result.latency}ms` : ''
          if (models.length === 0) {
            setTestResult({
              success: true,
              message: `Ollama 已连接${latency}，但未发现可用模型`,
            })
          } else {
            setTestResult({
              success: true,
              message: `连接成功（Ollama${latency}，${models.length} 个模型）`,
            })
          }
        } else {
          setTestResult({
            success: false,
            message: result.message || result.error || '连接失败',
          })
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : '连接失败'
        setLocalConnection({
          success: false,
          status: 'error',
          message,
          error: message,
        })
        setTestResult({ success: false, message })
      } finally {
        setTesting(false)
      }
      return
    }

    if (!editing.base_url.trim() || !editing.model.trim()) {
      toast.error('请填写 Base URL 和模型')
      return
    }

    if (
      editing.provider !== 'ollama' &&
      !editing.api_key.trim() &&
      !editing.api_key_masked
    ) {
      toast.error('当前平台需要填写 API Key')
      return
    }

    setTesting(true)
    setTestResult(null)

    try {
      const payload: Record<string, unknown> = {
        base_url: normalizeBaseUrl(editing.base_url),
        model: editing.model.trim(),
        provider: editing.provider,
        provider_name: editing.provider_name,
        provider_type: editing.provider_type,
        temperature: clampTemperature(editing.temperature),
        max_tokens: Math.min(clampMaxTokens(editing.max_tokens), 256),
      }
      if (editing.id) payload.profile_id = editing.id
      if (editing.api_key.trim()) payload.api_key = editing.api_key.trim()

      const res = await fetch('/api/admin/ai-provider/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = (await res.json()) as {
        success: boolean
        latency_ms?: number
        model?: string
        error?: string
      }
      if (data.success) {
        setTestResult({
          success: true,
          message: `连接成功（${data.model} · ${data.latency_ms}ms）`,
        })
      } else {
        setTestResult({ success: false, message: data.error || '测试失败' })
      }
    } catch {
      setTestResult({ success: false, message: '网络错误' })
    } finally {
      setTesting(false)
    }
  }

  const handleSave = async () => {
    if (!editing) return

    if (
      !editing.name.trim() ||
      !editing.base_url.trim() ||
      !editing.model.trim()
    ) {
      toast.error('请填写名称、Base URL、模型')
      return
    }

    if (
      editing.provider !== 'ollama' &&
      !editing.api_key.trim() &&
      !editing.api_key_masked
    ) {
      toast.error('当前平台需要填写 API Key')
      return
    }

    setSaving(true)

    try {
      const payload: Record<string, unknown> = {
        name: editing.name.trim(),
        provider: editing.provider,
        provider_name: editing.provider_name,
        provider_type: editing.provider_type,
        provider_category: editing.provider_category,
        api_key_url: editing.api_key_url,
        base_url: normalizeBaseUrl(editing.base_url),
        model: editing.model.trim(),
        temperature: clampTemperature(editing.temperature),
        max_tokens: clampMaxTokens(editing.max_tokens),
        is_default: editing.is_default,
        connection_mode: editing.connection_mode || 'server',
      }

      if (editing.id) payload.id = editing.id
      if (editing.api_key.trim()) payload.api_key = editing.api_key.trim()

      const res = await fetch('/api/admin/ai-provider', {
        method: editing.id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) throw new Error(data.error || '保存失败')

      toast.success('配置已保存')
      setEditing(null)
      await loadProfiles()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (): Promise<boolean | undefined> => {
    if (!deleteTarget) return false

    try {
      const res = await fetch('/api/admin/ai-provider', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteTarget.id }),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) throw new Error(data.error || '删除失败')

      toast.success('配置已删除')
      setDeleteTarget(null)
      await loadProfiles()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '删除失败')
      return false
    }
    return undefined
  }

  const setAsDefault = async (profile: ProviderProfile) => {
    if (profile.is_default === 1) return

    try {
      const res = await fetch('/api/admin/ai-provider', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: profile.id,
          name: profile.name,
          provider: profile.provider,
          provider_name: profile.provider_name,
          provider_type: profile.provider_type,
          provider_category: profile.provider_category,
          api_key_url: profile.api_key_url,
          base_url: profile.base_url,
          model: profile.model,
          temperature: profile.temperature,
          max_tokens: profile.max_tokens,
          is_default: true,
        }),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) throw new Error(data.error || '设置默认失败')

      toast.success('已设置为默认配置')
      await loadProfiles()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '设置默认失败')
    }
  }

  const updateEditing = (patch: Partial<ProviderFormState>) => {
    setEditing((current) => (current ? { ...current, ...patch } : current))
  }

  if (loading)
    return (
      <div className="py-8 text-center text-sm text-[var(--editor-muted)]">
        加载中…
      </div>
    )

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-[var(--editor-ink)]">
          AI 模型配置
        </h3>
        <button
          type="button"
          onClick={openCreate}
          className="rounded-lg bg-[var(--editor-accent)] px-3 py-1.5 text-sm font-semibold text-white transition hover:brightness-105"
        >
          + 新增配置
        </button>
      </div>

      <ProviderListTable
        profiles={profiles}
        defaultProfileId={defaultProfileId}
        emptyText="暂无配置"
        onEdit={openEdit}
        onDelete={setDeleteTarget}
        onSetDefault={setAsDefault}
      />

      {editing && (
        <ProviderDialog
          title={editing.id ? '编辑配置' : '新增配置'}
          onClose={() => setEditing(null)}
          headerAction={
            <button
              type="button"
              onClick={() => setTemplateModalOpen(true)}
              className="rounded-md border border-[var(--editor-line)] px-2.5 py-1 text-xs text-[var(--editor-ink)] hover:bg-[var(--editor-soft)]"
            >
              快捷模板
            </button>
          }
        >
          <ProviderBasicFields
            editing={editing}
            modelOptions={modelOptions}
            loadingModels={loadingModels}
            models={models}
            modelsSource={modelsSource}
            modelsWarning={modelsWarning}
            onChange={updateEditing}
            onFetchModels={handleFetchModels}
          />

          {isBrowserOllamaEditing(editing) ? (
            <div className="mt-3 rounded-lg border border-[var(--editor-line)] bg-[var(--editor-soft)] px-3 py-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="font-medium text-[var(--editor-ink)]">
                  本机 Ollama 连接状态
                </div>
                <button
                  type="button"
                  onClick={() => {
                    markLocalOllamaDisconnected()
                    setLocalConnection({
                      success: false,
                      status: 'disconnected',
                      models: [],
                      message: '已断开本机连接',
                    })
                    setTestResult(null)
                  }}
                  className="rounded-md border border-[var(--editor-line)] px-2 py-1 text-xs text-[var(--editor-muted)] hover:bg-[var(--editor-panel)]"
                >
                  断开连接
                </button>
              </div>
              <div className="mt-1 text-xs text-[var(--editor-muted)]">
                {!localConnection &&
                  '尚未检测。点击“测试连接”后，浏览器会直接请求本机 Ollama。'}
                {localConnection?.status === 'connecting' &&
                  '正在连接本机 Ollama...'}
                {localConnection?.status === 'connected' &&
                  `已连接${typeof localConnection.latency === 'number' ? ` · ${localConnection.latency}ms` : ''} · ${(localConnection.models || []).length} 个模型`}
                {localConnection?.status === 'model-unavailable' &&
                  `已连接${typeof localConnection.latency === 'number' ? ` · ${localConnection.latency}ms` : ''}，但未发现可用模型`}
                {localConnection?.status === 'disconnected' &&
                  (localConnection.message || '已断开')}
                {localConnection?.status === 'error' &&
                  (localConnection.message ||
                    localConnection.error ||
                    '连接失败')}
              </div>
            </div>
          ) : null}

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--editor-ink)]">
                Temperature
              </label>
              <input
                type="number"
                min={0}
                max={2}
                step={0.1}
                value={editing.temperature}
                onChange={(e) =>
                  updateEditing({
                    temperature: clampTemperature(Number(e.target.value)),
                  })
                }
                className="w-full rounded-lg border border-[var(--editor-line)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--editor-ink)] outline-none focus:border-[var(--editor-accent)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--editor-ink)]">
                Max Tokens
              </label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="2000"
                value={editing.max_tokens > 0 ? String(editing.max_tokens) : ''}
                onChange={(e) => {
                  const digits = e.target.value.replace(/[^\d]/g, '')
                  updateEditing({
                    max_tokens: digits ? clampMaxTokens(Number(digits)) : 0,
                  })
                }}
                onBlur={() => {
                  if (editing.max_tokens <= 0) {
                    updateEditing({ max_tokens: 2000 })
                  }
                }}
                className="w-full rounded-lg border border-[var(--editor-line)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--editor-ink)] outline-none focus:border-[var(--editor-accent)]"
              />
              <div className="mt-1 text-xs text-[var(--editor-muted)]">
                留空默认 2000，支持任意正整数。
              </div>
            </div>
            <div className="flex items-end">
              <label className="inline-flex items-center gap-2 text-sm text-[var(--editor-ink)]">
                <input
                  type="checkbox"
                  checked={editing.is_default}
                  onChange={(e) =>
                    updateEditing({ is_default: e.target.checked })
                  }
                />
                默认配置
              </label>
            </div>
          </div>

          {testResult ? (
            <div
              className={`mt-3 rounded-lg border px-3 py-2 text-sm ${testResult.success ? 'border-emerald-400/40 bg-emerald-500/10 text-[var(--editor-ink)]' : 'border-rose-400/40 bg-rose-500/10 text-[var(--editor-ink)]'}`}
            >
              {testResult.success ? '✅ ' : '❌ '}
              {testResult.message}
            </div>
          ) : null}

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={handleTest}
              disabled={testing}
              className="rounded-lg border border-[var(--editor-line)] px-4 py-2 text-sm text-[var(--editor-ink)] hover:bg-[var(--editor-soft)] disabled:opacity-50"
            >
              {testing ? '测试中…' : '测试连接'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-[var(--editor-line)] px-4 py-2 text-sm text-[var(--editor-ink)] hover:bg-[var(--editor-soft)]"
            >
              取消
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="rounded-lg bg-[var(--editor-accent)] px-4 py-2 text-sm font-semibold text-white hover:brightness-105 disabled:opacity-50"
            >
              {saving ? '保存中…' : '保存'}
            </button>
          </div>
        </ProviderDialog>
      )}

      {templateModalOpen && editing && (
        <ProviderTemplateModal
          groups={groupedPresets}
          customOptionLabel="自定义"
          customOptionDescription="适用于支持 OpenAI / Gemini 兼容协议的自定义文本接口。"
          onClose={() => setTemplateModalOpen(false)}
          onSelect={applyPreset}
        />
      )}

      {deleteTarget && (
        <Modal
          isOpen={!!deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
          title="确认删除"
          description={`确定要删除配置「${deleteTarget.name}」吗？`}
          confirmText="删除"
          type="danger"
        />
      )}
    </div>
  )
}
