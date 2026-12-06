import { SiteHeader } from '@/components/layout/SiteHeader'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { getAppCloudflareEnv } from '@/server/cloudflare/env'
import { getSiteHeaderData } from '@/features/settings/services/site-header.service'
import type {
  SiteCategoryLink,
  SiteNavLink,
} from '@/features/settings/services/site-header.service'
import type { Theme } from '@/features/appearance/appearance'

export const metadata = {
  title: '隐私政策',
  description: '隐私政策（内容待定）',
}

export default async function PrivacyPage() {
  let navLinks: SiteNavLink[] = []
  let categories: SiteCategoryLink[] = []
  let defaultTheme: Theme = 'default'

  try {
    const env = await getAppCloudflareEnv()
    if (env?.DB) {
      const headerData = await getSiteHeaderData(env.DB)
      navLinks = headerData.navLinks
      categories = headerData.categories
      defaultTheme = headerData.defaultTheme
    }
  } catch (e) {
    console.error('Privacy page error:', e)
  }

  return (
    <div className="min-h-full flex flex-col bg-[var(--background)]">
      <SiteHeader
        initialTheme={defaultTheme}
        navLinks={navLinks}
        categories={categories}
      />

      <main className="page-main flex-1 mx-auto max-w-3xl w-full px-4 sm:px-6 py-10 sm:py-14">
        <h1 className="text-2xl font-bold text-[var(--editor-ink)] mb-4">
          隐私政策
        </h1>
        <p className="text-sm leading-7 text-[var(--editor-muted)]">
          内容待定。
        </p>
      </main>

      <SiteFooter />
    </div>
  )
}
