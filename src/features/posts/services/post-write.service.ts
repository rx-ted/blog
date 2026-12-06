import { nanoid } from 'nanoid'
import type { Database } from '@/server/database/connection'
import { renderMarkdownToPublicHtml } from '@/features/posts/markdown/public'
import { getCategories } from '@/features/categories/server'
import { enqueueBackgroundJob } from '@/features/posts/services/background-jobs.service'
import {
  createPost,
  getPostById,
  getPostBySlug,
  rememberPostSlugAlias,
  type updatePost,
} from '@/features/posts/server'
import {
  buildAutoDescription,
  normalizePostSlug,
} from '@/features/posts/utils/post-utils'
import {
  localizeRemotePostImages,
  recordLocalizedRemoteAssets,
  type RemoteImageBucket,
  type RemoteImageLocalizationResult,
} from '@/features/posts/services/remote-image-localization.service'

export type PostWritePayload = Record<string, unknown>

export type PostWriteEnv = Partial<CloudflareEnv> & {
  IMAGES?: RemoteImageBucket
  NEXT_PUBLIC_SITE_URL?: string
}

export async function localizeWritePayload(
  env: PostWriteEnv,
  payload: PostWritePayload,
) {
  const localization = await localizeRemotePostImages({
    bucket: env.IMAGES,
    content: typeof payload.content === 'string' ? payload.content : undefined,
    html: typeof payload.html === 'string' ? payload.html : undefined,
    coverImage:
      typeof payload.cover_image === 'string' || payload.cover_image === null
        ? payload.cover_image
        : undefined,
    siteUrl: env.NEXT_PUBLIC_SITE_URL,
  })

  const localizedPayload: PostWritePayload = {
    ...payload,
    ...(typeof payload.content === 'string'
      ? { content: localization.content }
      : {}),
    ...(typeof payload.html === 'string' ? { html: localization.html } : {}),
    ...(typeof payload.cover_image === 'string' || payload.cover_image === null
      ? { cover_image: localization.coverImage }
      : {}),
  }

  return {
    payload: localizedPayload,
    localization,
  }
}

export async function recordRemoteImages(
  db: D1Database,
  localization: RemoteImageLocalizationResult,
  target: { postId?: number | null; slug?: string | null },
) {
  if (localization.assets.length === 0) return
  await recordLocalizedRemoteAssets(db, localization.assets, target)
}

export function normalizeTagsInput(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((tag): tag is string => typeof tag === 'string')
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 10)
}

export function normalizeBinaryFlag(value: unknown): 0 | 1 | undefined {
  if (value === 0 || value === false) return 0
  if (value === 1 || value === true) return 1
  return undefined
}

export function parsePositiveInteger(value: unknown) {
  const parsed =
    typeof value === 'number'
      ? value
      : typeof value === 'string'
        ? Number.parseInt(value, 10)
        : Number.NaN
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

export function shouldUpsertPost(payload: PostWritePayload) {
  return (
    payload.upsert === true ||
    payload.mode === 'upsert' ||
    payload.on_conflict === 'update'
  )
}

export async function normalizeCategoryForWrite(db: Database, value: unknown) {
  const category =
    typeof value === 'string' && value.trim() ? value.trim() : '未分类'

  const categories = await getCategories(db)
  const matched =
    categories.find(
      (item) => item.name === category || item.slug === category,
    ) ??
    categories.find(
      (item) =>
        item.name.toLowerCase() === category.toLowerCase() ||
        item.slug.toLowerCase() === category.toLowerCase(),
    )

  return matched?.name ?? category
}

export async function buildHtmlContent(content: string, rawHtml: string) {
  return rawHtml || (await renderMarkdownToPublicHtml(content))
}

export async function normalizeCreatePayload(
  db: Database,
  payload: PostWritePayload,
) {
  const title = typeof payload.title === 'string' ? payload.title.trim() : ''
  const content =
    typeof payload.content === 'string' ? payload.content.trim() : ''
  const rawHtml = typeof payload.html === 'string' ? payload.html.trim() : ''
  const category = await normalizeCategoryForWrite(db, payload.category)
  const customSlug =
    typeof payload.slug === 'string' ? normalizePostSlug(payload.slug) : ''
  const status: 'draft' | 'published' =
    payload.status === 'draft' ? 'draft' : 'published'
  const password =
    typeof payload.password === 'string' && payload.password.trim()
      ? payload.password.trim()
      : null
  const isHidden = normalizeBinaryFlag(payload.is_hidden) ?? 0
  const description =
    typeof payload.description === 'string' && payload.description.trim()
      ? payload.description.trim()
      : buildAutoDescription(content)
  const tags = normalizeTagsInput(payload.tags)
  const coverImage =
    typeof payload.cover_image === 'string' && payload.cover_image.trim()
      ? payload.cover_image.trim()
      : null

  return {
    title,
    content,
    rawHtml,
    category,
    customSlug,
    status,
    password,
    isHidden,
    description,
    tags,
    coverImage,
  }
}

export async function buildPostUpdates(
  db: Database,
  payload: PostWritePayload,
  options: {
    currentSlug?: string
    existingContent?: string
    allowSlugRename?: boolean
  } = {},
) {
  const updates: Parameters<typeof updatePost>[2] = {}
  const nextSlug =
    typeof payload.new_slug === 'string'
      ? normalizePostSlug(payload.new_slug)
      : ''

  if (options.allowSlugRename && nextSlug && nextSlug !== options.currentSlug) {
    updates.slug = nextSlug
  }

  if (payload.title !== undefined && typeof payload.title === 'string') {
    updates.title = payload.title.trim()
  }

  const hasContent = typeof payload.content === 'string'
  const hasHtml = typeof payload.html === 'string'
  if (hasContent) updates.content = payload.content as string
  if (hasHtml) {
    updates.html = payload.html as string
  } else if (hasContent) {
    updates.html = await renderMarkdownToPublicHtml(payload.content as string)
  }

  if (payload.description !== undefined) {
    const rawDescription =
      typeof payload.description === 'string' ? payload.description.trim() : ''
    const rawContent =
      typeof payload.content === 'string'
        ? payload.content
        : options.existingContent || ''
    updates.description = rawDescription || buildAutoDescription(rawContent)
  } else if (hasContent) {
    updates.description = buildAutoDescription(payload.content as string)
  }

  if (payload.category !== undefined) {
    updates.category = await normalizeCategoryForWrite(db, payload.category)
  }
  if (payload.tags !== undefined)
    updates.tags = normalizeTagsInput(payload.tags)
  if (payload.cover_image !== undefined) {
    updates.cover_image =
      typeof payload.cover_image === 'string' && payload.cover_image.trim()
        ? payload.cover_image.trim()
        : null
  }
  if (
    payload.status === 'draft' ||
    payload.status === 'published' ||
    payload.status === 'deleted'
  ) {
    updates.status = payload.status
  }
  if (payload.password !== undefined) {
    updates.password =
      typeof payload.password === 'string' && payload.password.trim()
        ? payload.password.trim()
        : null
  }

  const isHidden = normalizeBinaryFlag(payload.is_hidden)
  if (isHidden !== undefined) updates.is_hidden = isHidden
  const isPinned = normalizeBinaryFlag(payload.is_pinned)
  if (isPinned !== undefined) updates.is_pinned = isPinned

  return updates
}

export function readPostTargetFromPayload(payload: PostWritePayload) {
  const id = parsePositiveInteger(payload.current_id ?? payload.id)
  const slug =
    typeof payload.current_slug === 'string' && payload.current_slug.trim()
      ? payload.current_slug.trim()
      : typeof payload.slug === 'string'
        ? payload.slug.trim()
        : ''
  return { id, slug }
}

export async function enqueuePostWriteJobs(
  env: Partial<CloudflareEnv>,
  ctx: { waitUntil?: (promise: Promise<unknown>) => void } | null | undefined,
  postId: number,
) {
  await enqueueBackgroundJob(
    env,
    {
      type: 'process-post-ai',
      postId,
    },
    {
      waitUntil: ctx?.waitUntil?.bind(ctx),
    },
  )

  await enqueueBackgroundJob(
    env,
    {
      type: 'sync-post-related-index',
      postId,
    },
    {
      waitUntil: ctx?.waitUntil?.bind(ctx),
    },
  )
}

export async function resolvePostByTarget(
  db: Database,
  target: { id: number | null; slug: string },
) {
  if (target.id) {
    const byId = await getPostById(db, target.id)
    if (byId) return byId
  }
  if (target.slug) return getPostBySlug(db, target.slug)
  return null
}

export function buildCreatedPostSlug(customSlug: string) {
  const date = new Date().toISOString().split('T')[0]
  return customSlug || `${date}-${nanoid(6)}`
}

export async function createPostRecord(
  db: Database,
  input: Parameters<typeof createPost>[1],
) {
  return createPost(db, input)
}

export async function rememberSlugAlias(
  db: Database,
  postId: number,
  previousSlug: string,
  nextSlug: string,
) {
  await rememberPostSlugAlias(db, postId, previousSlug, nextSlug)
}
