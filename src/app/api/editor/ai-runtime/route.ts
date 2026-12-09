import { type NextRequest, NextResponse } from 'next/server'
import { authenticateRequest } from '@/features/auth/server'
import { getAppCloudflareEnv } from '@/server/cloudflare/env'
import {
  ensureAiConfigInfrastructure,
  resolveAiConfigSecret,
  resolveAiProfileConfig,
} from '@/features/ai/config/ai-provider-profiles'
import { getAiRuntimeEnv } from '@/features/ai/services/ai-runtime'

function isLocalHost(url: string): boolean {
  try {
    const host = new URL(url).hostname
    return host === 'localhost' || host === '127.0.0.1' || host === '::1'
  } catch {
    return false
  }
}

export async function GET(req: NextRequest) {
  const env = await getAppCloudflareEnv()
  const db = env?.DB as D1Database | undefined
  if (!(await authenticateRequest(req, db))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!db) {
    return NextResponse.json({ error: 'DB unavailable' }, { status: 500 })
  }

  const secret = resolveAiConfigSecret(env)
  await ensureAiConfigInfrastructure(db, secret)

  const { searchParams } = new URL(req.url)
  const action = (searchParams.get('action') || '').trim()
  const profileIdParam = searchParams.get('profileId')
  let profileId =
    profileIdParam && Number.isFinite(Number(profileIdParam))
      ? Number(profileIdParam)
      : undefined

  let actionPrompt: string | undefined
  let actionLabel: string | undefined
  let temperature: number | undefined

  if (action && action !== 'custom') {
    const row = await db
      .prepare(
        'SELECT prompt, temperature, profile_id, label FROM ai_actions WHERE action_key = ? AND is_enabled = 1',
      )
      .bind(action)
      .first<{
        prompt: string
        temperature: number
        profile_id: number | null
        label: string
      }>()

    if (!row) {
      return NextResponse.json({ error: '不支持的 AI 操作' }, { status: 400 })
    }
    actionPrompt = row.prompt
    temperature = row.temperature
    actionLabel = row.label
    if (!profileId && Number.isFinite(row.profile_id)) {
      profileId = Number(row.profile_id)
    }
  }

  const selected = await resolveAiProfileConfig(db, secret, profileId)

  if (selected) {
    const isBrowser = selected.connection_mode === 'browser'
    return NextResponse.json({
      strategy: 'external-provider',
      connectionMode: selected.connection_mode,
      profileId: selected.id,
      provider: selected.provider,
      providerName: selected.provider_name,
      providerType: selected.provider_type,
      baseURL: selected.base_url,
      model: selected.model,
      temperature: temperature ?? selected.temperature,
      maxTokens: selected.max_tokens,
      actionPrompt,
      actionLabel,
      // Only expose key to authenticated admin for browser-direct mode.
      apiKey: isBrowser ? selected.api_key : undefined,
      isLocalHost: isLocalHost(selected.base_url),
    })
  }

  // Fallback to env/workers-ai (server-only).
  const aiEnv = getAiRuntimeEnv(env)
  const hasEnvKey = Boolean(aiEnv.AI_API_KEY)
  const hasWorkersAi = Boolean(aiEnv.WORKERS_AI)
  if (hasEnvKey) {
    return NextResponse.json({
      strategy: 'external-provider',
      connectionMode: 'server',
      provider: 'env',
      providerName: '环境变量',
      providerType: 'openai_compatible',
      baseURL: aiEnv.AI_BASE_URL || 'https://api.siliconflow.cn/v1',
      model: aiEnv.AI_MODEL || 'Qwen/Qwen2.5-7B-Instruct',
      temperature: temperature ?? 0.7,
      maxTokens: 2000,
      actionPrompt,
      actionLabel,
      isLocalHost: false,
    })
  }
  if (hasWorkersAi) {
    return NextResponse.json({
      strategy: 'workers-ai',
      connectionMode: 'server',
      model:
        aiEnv.AI_MODEL ||
        aiEnv.WORKERS_AI_MODEL ||
        '@cf/meta/llama-3.1-8b-instruct',
      temperature: temperature ?? 0.7,
      maxTokens: 2000,
      actionPrompt,
      actionLabel,
      isLocalHost: false,
    })
  }

  return NextResponse.json({
    strategy: 'disabled',
    connectionMode: 'server',
    reason: '当前部署未配置 AI 供应商。可配置外部 API Key，或开启 Workers AI。',
    actionPrompt,
    actionLabel,
  })
}
