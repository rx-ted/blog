import { NextResponse } from 'next/server'
import { normalizeTheme } from '@/features/appearance/appearance'
import { getAppCloudflareEnv } from '@/server/cloudflare/env'
import { getPublicSettings } from '@/features/settings/services/public-site-cache.service'

export async function GET() {
  try {
    const env = await getAppCloudflareEnv()
    if (!env?.DB) {
      return NextResponse.json({ font: '', defaultTheme: 'default' })
    }

    const settings = await getPublicSettings(env, [
      'body_font',
      'default_theme',
    ])

    return NextResponse.json(
      {
        font: settings.body_font || '',
        defaultTheme: normalizeTheme(settings.default_theme),
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        },
      },
    )
  } catch {
    return NextResponse.json({ font: '', defaultTheme: 'default' })
  }
}
