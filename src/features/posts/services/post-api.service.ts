import type { PostWritePayload } from '@/features/posts/services/post-write.service'
import { invalidatePublicContentCache } from '@/server/cache/kv'
import { enqueueBackgroundJob } from '@/features/posts/services/background-jobs.service'
import {
  createPost,
  deletePost,
  getPostById,
  getPostBySlug,
  getPosts,
  rememberPostSlugAlias,
  updatePost,
  updatePostBySlug,
} from '@/features/posts/server'
import { remoteImageResponse } from '@/features/posts/services/remote-image-localization.service'
import {
  ensureAuthenticatedRequest,
  getRouteContextWithDb,
  jsonError,
  jsonOk,
  parseJsonBody,
} from '@/server/http/route-helpers'
import type { NextRequest } from 'next/server'

import {
  buildCreatedPostSlug,
  buildHtmlContent,
  buildPostUpdates,
  enqueuePostWriteJobs,
  localizeWritePayload,
  normalizeCreatePayload,
  parsePositiveInteger,
  readPostTargetFromPayload,
  recordRemoteImages,
  shouldUpsertPost,
} from '@/features/posts/services/post-write.service'

function readPostTargetFromUrl(req: NextRequest) {
  const url = new URL(req.url)
  return {
    id: parsePositiveInteger(url.searchParams.get('id')),
    slug: url.searchParams.get('slug')?.trim() || '',
  }
}

export async function POST(req: NextRequest) {
  try {
    const route = await getRouteContextWithDb('数据库未配置')
    if (!route.ok) return route.response
    const { env, db, ctx } = route

    // 2. 统一认证：Cookie OR Bearer Token
    const authError = await ensureAuthenticatedRequest(req, db)
    if (authError) return authError

    const rawPayload = await parseJsonBody<Record<string, unknown>>(req)
    const { payload, localization } = await localizeWritePayload(
      env,
      rawPayload,
    )
    const {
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
    } = await normalizeCreatePayload(db, payload)

    if (!title || !content) {
      return jsonError('标题和内容不能为空', 400)
    }

    // 2. 生成 slug（日期 + 随机）
    const slug = buildCreatedPostSlug(customSlug)

    if (shouldUpsertPost(payload) && customSlug) {
      const existing = await getPostBySlug(db, customSlug)
      if (existing) {
        const updates = await buildPostUpdates(
          db,
          {
            ...payload,
            current_slug: existing.slug,
            new_slug:
              typeof payload.new_slug === 'string'
                ? payload.new_slug
                : undefined,
          },
          {
            currentSlug: existing.slug,
            existingContent: existing.content,
            allowSlugRename: true,
          },
        )

        if (Object.keys(updates).length > 0) {
          await updatePost(db, existing.id, updates)
          await rememberPostSlugAlias(
            db,
            existing.id,
            existing.slug,
            typeof updates.slug === 'string' ? updates.slug : existing.slug,
          )
          await recordRemoteImages(db, localization, {
            postId: existing.id,
            slug:
              typeof updates.slug === 'string' ? updates.slug : existing.slug,
          })
          await invalidatePublicContentCache(env)
          await enqueuePostWriteJobs(env, ctx, existing.id)
        }

        const persistedSlug =
          typeof updates.slug === 'string' ? updates.slug : existing.slug
        return jsonOk({
          success: true,
          action: 'updated',
          slug: persistedSlug,
          id: existing.id,
          category:
            typeof updates.category === 'string'
              ? updates.category
              : existing.category,
          tags: Array.isArray(updates.tags) ? updates.tags : existing.tags,
          description:
            typeof updates.description === 'string'
              ? updates.description
              : existing.description,
          cover_image:
            updates.cover_image !== undefined
              ? updates.cover_image
              : existing.cover_image,
          ...remoteImageResponse(localization.report),
        })
      }
    }

    // 3. 优先使用编辑器直接生成的 HTML，兼容旧版 Markdown 提交
    const htmlContent = await buildHtmlContent(content, rawHtml)

    // 4. 立即保存到 D1（不等 AI）
    const postId = await createPost(db, {
      slug,
      title,
      content,
      html: htmlContent,
      description,
      category,
      tags,
      status,
      password,
      is_hidden: isHidden,
      cover_image: coverImage,
    })

    await recordRemoteImages(db, localization, { postId, slug })

    // 6. 清除缓存
    await invalidatePublicContentCache(env)

    await enqueuePostWriteJobs(env, ctx, postId)

    return jsonOk({
      success: true,
      action: 'created',
      slug,
      id: postId,
      category,
      tags,
      description,
      cover_image: coverImage,
      ...remoteImageResponse(localization.report),
    })
  } catch (error) {
    if (
      error instanceof Error &&
      /UNIQUE constraint failed: posts\.slug/i.test(error.message)
    ) {
      return jsonError('slug 已存在，请换一个', 409)
    }
    console.error('Save error:', error)
    return jsonError(`保存失败: ${(error as Error).message}`, 500)
  }
}

// GET: 外部发布工具读取单篇文章或列出文章
export async function GET(req: NextRequest) {
  try {
    const route = await getRouteContextWithDb('数据库未配置')
    if (!route.ok) return route.response
    const { db } = route

    const authError = await ensureAuthenticatedRequest(req, db)
    if (authError) return authError

    const url = new URL(req.url)
    const { id, slug } = readPostTargetFromUrl(req)

    if (id) {
      const post = await getPostById(db, id)
      if (!post) return jsonError('文章不存在', 404)
      return jsonOk({ success: true, post })
    }

    if (slug) {
      const post = await getPostBySlug(db, slug)
      if (!post) return jsonError('文章不存在', 404)
      return jsonOk({ success: true, post })
    }

    const limit = Math.min(
      Math.max(parsePositiveInteger(url.searchParams.get('limit')) ?? 50, 1),
      100,
    )
    const offset = Math.max(
      parsePositiveInteger(url.searchParams.get('offset')) ?? 0,
      0,
    )
    const posts = await getPosts(db, limit, offset, true, true, true, true)

    return jsonOk({ success: true, posts, limit, offset })
  } catch (error) {
    console.error('Read posts error:', error)
    return jsonError(`读取文章失败: ${(error as Error).message}`, 500)
  }
}

// PATCH: 自动保存（只更新变化的字段）
export async function PATCH(req: NextRequest) {
  try {
    const route = await getRouteContextWithDb('数据库未配置')
    if (!route.ok) return route.response
    const { env, db } = route

    const authError = await ensureAuthenticatedRequest(req, db)
    if (authError) return authError

    const rawPayload = await parseJsonBody<Record<string, unknown>>(req)
    const { id: currentId, slug: currentSlug } =
      readPostTargetFromPayload(rawPayload)

    if (!currentSlug && !currentId) {
      return jsonError('slug 不能为空', 400)
    }

    const existingPost = currentId
      ? await getPostById(db, currentId)
      : currentSlug
        ? await getPostBySlug(db, currentSlug)
        : null

    const { payload, localization } = await localizeWritePayload(
      env,
      rawPayload,
    )

    const updates = await buildPostUpdates(db, payload, {
      currentSlug: existingPost?.slug || currentSlug,
      existingContent: existingPost?.content || '',
      allowSlugRename: true,
    })

    if (Object.keys(updates).length === 0) {
      if (currentId) {
        if (!existingPost) return jsonError('文章不存在', 404)
        return jsonOk({
          success: true,
          id: currentId,
          slug: existingPost.slug || currentSlug,
          ...remoteImageResponse(localization.report),
        })
      }
      return jsonOk({
        success: true,
        slug: currentSlug,
        ...remoteImageResponse(localization.report),
      })
    }

    let persistedSlug =
      typeof updates.slug === 'string' ? updates.slug : currentSlug
    if (currentId) {
      if (!existingPost) return jsonError('文章不存在', 404)

      await updatePost(db, currentId, updates)
      persistedSlug =
        typeof updates.slug === 'string' ? updates.slug : existingPost.slug
      await rememberPostSlugAlias(
        db,
        currentId,
        currentSlug || null,
        persistedSlug,
      )
    } else {
      await updatePostBySlug(db, currentSlug, updates)
    }

    await recordRemoteImages(db, localization, {
      postId: currentId ?? existingPost?.id,
      slug: persistedSlug,
    })

    // 清除缓存
    await invalidatePublicContentCache(env)

    return jsonOk({
      success: true,
      id: currentId ?? undefined,
      slug: persistedSlug,
      ...remoteImageResponse(localization.report),
    })
  } catch (error) {
    if (
      error instanceof Error &&
      /UNIQUE constraint failed: posts\.slug/i.test(error.message)
    ) {
      return jsonError('slug 已存在，请换一个', 409)
    }
    if (error instanceof Error && /文章不存在/i.test(error.message)) {
      return jsonError('文章不存在', 404)
    }
    console.error('Auto-save error:', error)
    return jsonError(`自动保存失败: ${(error as Error).message}`, 500)
  }
}

// PUT: 外部发布工具显式更新文章，语义上等同于带完整 payload 的 PATCH
export async function PUT(req: NextRequest) {
  return PATCH(req)
}

// DELETE: 外部发布工具删除文章
export async function DELETE(req: NextRequest) {
  try {
    const route = await getRouteContextWithDb('数据库未配置')
    if (!route.ok) return route.response
    const { env, db, ctx } = route

    const authError = await ensureAuthenticatedRequest(req, db)
    if (authError) return authError

    const urlTarget = readPostTargetFromUrl(req)
    let target = urlTarget

    if (!target.id && !target.slug) {
      try {
        const payload = (await req.json()) as PostWritePayload
        target = readPostTargetFromPayload(payload)
      } catch {
        // DELETE without JSON body is valid; query params are handled above.
      }
    }

    if (!target.id && !target.slug) {
      return jsonError('slug 不能为空', 400)
    }

    const post = target.id
      ? await getPostById(db, target.id)
      : await getPostBySlug(db, target.slug)
    if (!post) return jsonError('文章不存在', 404)

    await deletePost(db, post.slug)
    await invalidatePublicContentCache(env)

    await enqueueBackgroundJob(
      env,
      {
        type: 'delete-post-related-index',
        postId: post.id,
      },
      {
        waitUntil: ctx?.waitUntil?.bind(ctx),
      },
    )

    return jsonOk({ success: true, id: post.id, slug: post.slug })
  } catch (error) {
    console.error('Delete post error:', error)
    return jsonError(`删除文章失败: ${(error as Error).message}`, 500)
  }
}
