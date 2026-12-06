'use client'

import dynamic from 'next/dynamic'
import { useEffect, useSyncExternalStore } from 'react'
import {
  getClientThemePreference,
  subscribeToThemeChange,
  type Theme,
} from '@/features/appearance'
import type { PostWithTags } from '@/server/database/types'
import type { SiteCategoryLink, SiteNavLink } from '@/features/settings'
import { HomeDefault } from '@/features/posts/components/themes/HomeDefault'

export type { Theme }

export interface HomeProps {
  initialTheme: Theme
  posts: PostWithTags[]
  categories: SiteCategoryLink[]
  navLinks: SiteNavLink[]
  currentPage: number
  totalPages: number
  categorySlugMap: Record<string, string>
}

const HomeVariantA = dynamic<HomeProps>(() =>
  import('@/features/posts/components/themes/HomeVariantA').then(
    (module) => module.HomeVariantA,
  ),
)

const HomeVariantB = dynamic<HomeProps>(() =>
  import('@/features/posts/components/themes/HomeVariantB').then(
    (module) => module.HomeVariantB,
  ),
)

const HomeVariantC = dynamic<HomeProps>(() =>
  import('@/features/posts/components/themes/HomeVariantC').then(
    (module) => module.HomeVariantC,
  ),
)

const HomeVariantD = dynamic<HomeProps>(() =>
  import('@/features/posts/components/themes/HomeVariantD').then(
    (module) => module.HomeVariantD,
  ),
)

function injectFont(id: string, href: string) {
  if (typeof document === 'undefined') return
  if (!document.getElementById(id)) {
    const link = document.createElement('link')
    link.id = id
    link.rel = 'stylesheet'
    link.href = href
    document.head.appendChild(link)
  }
}

export function HomeClient(props: HomeProps) {
  const theme = useSyncExternalStore(
    subscribeToThemeChange,
    () => getClientThemePreference(props.initialTheme),
    () => props.initialTheme,
  )

  // Inject fonts on demand
  useEffect(() => {
    if (theme === 'refined' || theme === 'terminal' || theme === 'editorial') {
      injectFont(
        'qm-jetbrains-mono',
        'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&display=swap',
      )
    }
    if (theme === 'editorial') {
      injectFont(
        'qm-noto-serif-sc',
        'https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@400;700;900&display=swap',
      )
    }
  }, [theme])

  const ThemeComponent =
    theme === 'refined'
      ? HomeVariantA
      : theme === 'editorial'
        ? HomeVariantB
        : theme === 'terminal'
          ? HomeVariantC
          : theme === 'bluegray'
            ? HomeVariantD
            : HomeDefault

  return <ThemeComponent {...props} />
}
