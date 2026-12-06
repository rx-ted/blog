import { type NextRequest, NextResponse } from 'next/server'
import { getAppCloudflareEnv } from '@/server/cloudflare/env'
import { searchPostsWithStrategy } from '@/features/search/services/related-content.service'

export async function GET(req: NextRequest) {
  try {
    const query = req.nextUrl.searchParams.get('q')

    if (!query || !query.trim()) {
      return NextResponse.json({ results: [] })
    }

    const env = await getAppCloudflareEnv()

    if (!env?.DB) {
      return NextResponse.json({ results: [] })
    }

    const result = await searchPostsWithStrategy(env.DB, env, query.trim(), {
      limit: 50,
    })

    return NextResponse.json({
      strategy: result.strategy,
      source: result.source,
      results: result.results.map((p) => ({
        slug: p.slug,
        title: p.title,
        description: p.description,
        category: p.category,
        published_at: p.published_at,
        password: !!p.password,
      })),
    })
  } catch (error) {
    console.error('Search error:', error)
    return NextResponse.json({ results: [] })
  }
}
