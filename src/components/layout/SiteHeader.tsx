'use client'

import Link from 'next/link'
import { useState, useRef, useEffect, useSyncExternalStore } from 'react'
import { ArrowUpRight, Menu, X, ChevronDown } from 'lucide-react'
import { SearchEntry } from '@/features/search/client'
import {
  ThemeDropdown,
  dispatchThemeChange,
} from '@/features/appearance/client'
import { AuthAvatarMenu } from '@/features/auth/client'
import { ColorModeSwitcher } from '@/features/appearance/client'
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher'
import {
  getClientThemePreference,
  subscribeToThemeChange,
  THEME_OPTIONS,
  THEME_STORAGE_KEY,
  type Theme,
} from '@/features/appearance'
import type { SiteCategoryLink, SiteNavLink } from '@/features/settings'

export type NavLink = SiteNavLink

interface SiteHeaderProps {
  navLinks?: NavLink[]
  categories?: SiteCategoryLink[]
  activeCategorySlug?: string | null
  stickyOnMobile?: boolean
  initialTheme?: Theme
}

const defaultNavLinks: NavLink[] = [
  { label: 'GitHub', url: 'https://github.com/rx-ted/', openInNewTab: true },
  { label: 'Twitter', url: 'https://x.com/', openInNewTab: true },
  { label: 'RSS', url: '/feed.xml', openInNewTab: false },
]

const PROJECT_LINKS = [
  {
    label: 'PicX',
    url: 'https://picx.19981204.xyz',
    description: '图片资源管理平台',
    openInNewTab: true,
  },
  {
    label: 'CV',
    url: 'https://cv.19981204.xyz',
    description: '简历编辑器',
    openInNewTab: true,
  },
  {
    label: 'Blog',
    url: 'https://blog.19981204.xyz',
    description: '个人博客与知识管理系统',
    openInNewTab: false,
  },
  {
    label: 'Home',
    url: 'https://19981204.xyz',
    description: '个人作品集网站（home / about）',
    openInNewTab: true,
  },
] as const

function getIssueInfo() {
  const now = new Date()
  return {
    vol: now.getFullYear() - 2023,
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  }
}

export function SiteHeader({
  navLinks,
  categories = [],
  activeCategorySlug = null,
  stickyOnMobile = true,
  initialTheme = 'default',
}: SiteHeaderProps) {
  const links = (
    navLinks && navLinks.length > 0 ? navLinks : defaultNavLinks
  ).filter((link) => {
    const isDashboard =
      /^\/dashboard(?:\/|$)/.test(link.url) ||
      link.label.toLowerCase() === 'dashboard'
    return !isDashboard
  })
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobileSection, setMobileSection] = useState<
    'projects' | 'categories' | 'appearance' | null
  >(null)
  const [projectOpen, setProjectOpen] = useState(false)
  const [categoryOpen, setCategoryOpen] = useState(false)
  const projectRef = useRef<HTMLDivElement>(null)
  const categoryRef = useRef<HTMLDivElement>(null)
  const theme = useSyncExternalStore(
    subscribeToThemeChange,
    () => getClientThemePreference(initialTheme),
    () => initialTheme,
  )

  const toggleMobileSection = (
    section: 'projects' | 'categories' | 'appearance',
  ) => {
    setMobileSection((current) => (current === section ? null : section))
  }

  const handleMobileThemeChange = (t: Theme) => {
    localStorage.setItem(THEME_STORAGE_KEY, t)
    if (t === 'default') {
      document.documentElement.removeAttribute('data-theme')
    } else {
      document.documentElement.setAttribute('data-theme', t)
    }
    dispatchThemeChange(t)
    setMobileMenuOpen(false)
    setMobileSection(null)
  }

  // 点击外部关闭下拉菜单
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        projectRef.current &&
        !projectRef.current.contains(e.target as Node)
      ) {
        setProjectOpen(false)
      }
      if (
        categoryRef.current &&
        !categoryRef.current.contains(e.target as Node)
      ) {
        setCategoryOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])
  const activeCategory = categories.find((c) => c.slug === activeCategorySlug)

  const renderLink = (link: NavLink, onClick?: () => void) => {
    const className =
      'inline-flex items-center gap-1 text-[var(--editor-muted)] hover:text-[var(--editor-ink)] transition-colors duration-150'
    const externalIcon = link.openInNewTab ? (
      <ArrowUpRight className="h-3 w-3 opacity-70" aria-hidden="true" />
    ) : null

    if (link.openInNewTab || link.url.startsWith('http')) {
      return (
        <a
          key={link.label}
          href={link.url}
          target={link.openInNewTab ? '_blank' : undefined}
          rel={link.openInNewTab ? 'noopener noreferrer' : undefined}
          className={className}
          onClick={onClick}
        >
          <span>{link.label}</span>
          {externalIcon}
        </a>
      )
    }

    return (
      <Link
        key={link.label}
        href={link.url}
        className={className}
        onClick={onClick}
      >
        <span>{link.label}</span>
        {externalIcon}
      </Link>
    )
  }

  // 终端主题：logo 区域显示终端提示符
  const renderLogo = () => {
    if (theme === 'terminal') {
      return (
        <Link
          href="/"
          className="flex items-center gap-2 flex-shrink-0 text-[var(--editor-muted)] hover:text-[var(--editor-ink)] transition-colors duration-200"
          style={{
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            fontSize: 13,
          }}
          suppressHydrationWarning
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: '#4ade80',
              display: 'inline-block',
              boxShadow: '0 0 8px #4ade80',
              flexShrink: 0,
            }}
          />
          <span style={{ color: 'var(--editor-muted)' }}>qiaomu@blog:~$</span>
          <span style={{ color: 'var(--editor-ink)' }}>./home</span>
        </Link>
      )
    }

    if (theme === 'editorial') {
      const { vol, month, year } = getIssueInfo()
      return (
        <div
          className="flex items-baseline gap-4 flex-shrink-0"
          suppressHydrationWarning
        >
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-lg tracking-tight text-[var(--editor-ink)] hover:text-[var(--editor-accent)] transition-colors duration-200 font-bold"
            style={{
              fontFamily: 'var(--logo-font, "Noto Serif SC", Georgia, serif)',
            }}
          >
            <img
              src="/icon-192.png"
              alt=""
              width={28}
              height={28}
              className="rounded-md"
            />
            博客
          </Link>
          <span
            style={{
              fontFamily: '"JetBrains Mono", ui-monospace, monospace',
              fontSize: 11,
              letterSpacing: '0.15em',
              color: 'var(--editor-muted)',
            }}
          >
            VOL.{vol} · {year}年{month}月
          </span>
        </div>
      )
    }

    return (
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-lg tracking-tight text-[var(--editor-ink)] hover:text-[var(--editor-accent)] transition-colors duration-200 flex-shrink-0 font-bold"
        style={{
          fontFamily: 'var(--logo-font, Georgia, "Noto Serif SC", serif)',
        }}
      >
        <img
          src="/icon-192.png"
          alt=""
          width={28}
          height={28}
          className="rounded-md"
        />
        博客
      </Link>
    )
  }

  return (
    <header
      className={`site-header ${stickyOnMobile ? 'sticky' : 'sm:sticky'} top-0 z-40 border-b border-[var(--editor-line)] bg-[var(--background)]/95 backdrop-blur-sm`}
    >
      <div className="site-header-inner mx-auto max-w-3xl px-4 sm:px-6">
        <div className="h-14 flex items-center justify-between gap-4">
          {renderLogo()}

          {/* Desktop nav */}
          <nav className="hidden sm:flex items-center gap-3 text-sm flex-shrink-0">
            {/* Project / app links */}
            <div ref={projectRef} className="relative">
              <button
                onClick={() => {
                  setProjectOpen(!projectOpen)
                  setCategoryOpen(false)
                }}
                className="inline-flex items-center gap-1 text-[var(--editor-muted)] hover:text-[var(--editor-ink)] transition-colors duration-150"
              >
                项目
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${projectOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {projectOpen && (
                <div className="absolute top-full left-0 mt-2 min-w-[220px] rounded-lg border border-[var(--editor-line)] bg-[var(--background)] shadow-lg py-1 z-50">
                  {PROJECT_LINKS.map((item) => (
                    <a
                      key={item.url}
                      href={item.url}
                      target={item.openInNewTab ? '_blank' : undefined}
                      rel={
                        item.openInNewTab ? 'noopener noreferrer' : undefined
                      }
                      onClick={() => setProjectOpen(false)}
                      className="block px-3 py-2 transition-colors text-[var(--editor-muted)] hover:text-[var(--editor-ink)] hover:bg-[var(--editor-panel)]"
                    >
                      <div className="flex items-center gap-1 text-sm leading-5">
                        <span>{item.label}</span>
                        {item.openInNewTab && (
                          <ArrowUpRight
                            className="h-3 w-3 opacity-70"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <div className="text-[11px] leading-4 text-[var(--editor-muted)] opacity-80">
                        {item.description}
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>

            {/* Category dropdown */}
            {categories.length > 0 && (
              <div ref={categoryRef} className="relative">
                <button
                  onClick={() => {
                    setCategoryOpen(!categoryOpen)
                    setProjectOpen(false)
                  }}
                  className={`inline-flex items-center gap-1 transition-colors duration-150 ${
                    activeCategorySlug
                      ? 'text-[var(--editor-accent)]'
                      : 'text-[var(--editor-muted)] hover:text-[var(--editor-ink)]'
                  }`}
                >
                  {activeCategory?.name || '分类'}
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-150 ${categoryOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {categoryOpen && (
                  <div className="absolute top-full left-0 mt-2 min-w-[140px] rounded-lg border border-[var(--editor-line)] bg-[var(--background)] shadow-lg py-1 z-50">
                    <Link
                      href="/"
                      onClick={() => setCategoryOpen(false)}
                      className={`block px-3 py-2 text-sm transition-colors ${
                        activeCategorySlug === null
                          ? 'text-[var(--editor-accent)] bg-[var(--editor-accent)]/5 font-medium'
                          : 'text-[var(--editor-muted)] hover:text-[var(--editor-ink)] hover:bg-[var(--editor-panel)]'
                      }`}
                    >
                      全部文章
                    </Link>
                    {categories.map((cat) => (
                      <Link
                        key={cat.slug}
                        href={`/category/${cat.slug}`}
                        onClick={() => setCategoryOpen(false)}
                        className={`block px-3 py-2 text-sm transition-colors ${
                          activeCategorySlug === cat.slug
                            ? 'text-[var(--editor-accent)] bg-[var(--editor-accent)]/5 font-medium'
                            : 'text-[var(--editor-muted)] hover:text-[var(--editor-ink)] hover:bg-[var(--editor-panel)]'
                        }`}
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {links.map((link) => renderLink(link))}
            <ThemeDropdown initialTheme={initialTheme} />
            <AuthAvatarMenu align="right" />
            <SearchEntry />
          </nav>

          {/* Mobile: avatar + search icon + hamburger */}
          <div className="sm:hidden flex items-center gap-1">
            <AuthAvatarMenu align="right" className="p-1" />
            <SearchEntry />
            <button
              className="p-2 text-[var(--editor-muted)] hover:text-[var(--editor-ink)] transition-colors"
              onClick={() => {
                setMobileMenuOpen((v) => {
                  const next = !v
                  if (!next) setMobileSection(null)
                  return next
                })
              }}
              aria-label={mobileMenuOpen ? '关闭菜单' : '打开菜单'}
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile dropdown menu */}
      <div
        className={`
          sm:hidden transition-all duration-300 ease-in-out
          ${mobileMenuOpen ? 'max-h-[70dvh] overflow-y-auto overflow-x-hidden border-t border-[var(--editor-line)]' : 'max-h-0 overflow-hidden'}
        `}
      >
        <div className="bg-[var(--background)]">
          {/* Mobile project links (collapsible) */}
          <div className="border-b border-[var(--editor-line)]">
            <button
              type="button"
              onClick={() => toggleMobileSection('projects')}
              className="flex w-full items-center justify-between px-4 py-3 text-sm text-[var(--editor-muted)]"
              aria-expanded={mobileSection === 'projects'}
            >
              <span>项目</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-150 ${mobileSection === 'projects' ? 'rotate-180' : ''}`}
              />
            </button>
            {mobileSection === 'projects' && (
              <div className="px-4 pb-3 flex flex-col">
                {PROJECT_LINKS.map((item) => (
                  <a
                    key={item.url}
                    href={item.url}
                    target={item.openInNewTab ? '_blank' : undefined}
                    rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                    onClick={() => {
                      setMobileMenuOpen(false)
                      setMobileSection(null)
                    }}
                    className="flex items-center justify-between gap-3 py-2 text-sm text-[var(--editor-muted)] hover:text-[var(--editor-ink)] transition-colors"
                  >
                    <span className="inline-flex items-center gap-1">
                      <span>{item.label}</span>
                      {item.openInNewTab && (
                        <ArrowUpRight
                          className="h-3 w-3 opacity-70"
                          aria-hidden="true"
                        />
                      )}
                    </span>
                    <span className="text-[11px] opacity-70 text-right">
                      {item.description}
                    </span>
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Mobile categories (collapsible) */}
          {categories.length > 0 && (
            <div className="border-b border-[var(--editor-line)]">
              <button
                type="button"
                onClick={() => toggleMobileSection('categories')}
                className="flex w-full items-center justify-between px-4 py-3 text-sm text-[var(--editor-muted)]"
                aria-expanded={mobileSection === 'categories'}
              >
                <span>{activeCategory?.name || '分类'}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-150 ${mobileSection === 'categories' ? 'rotate-180' : ''}`}
                />
              </button>
              {mobileSection === 'categories' && (
                <div className="px-4 pb-3">
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href="/"
                      onClick={() => {
                        setMobileMenuOpen(false)
                        setMobileSection(null)
                      }}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                        activeCategorySlug === null
                          ? 'bg-[var(--editor-accent)] text-white'
                          : 'bg-[var(--editor-panel)] text-[var(--editor-muted)]'
                      }`}
                    >
                      全部
                    </Link>
                    {categories.map((category) => (
                      <Link
                        key={category.slug}
                        href={`/category/${category.slug}`}
                        onClick={() => {
                          setMobileMenuOpen(false)
                          setMobileSection(null)
                        }}
                        className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                          activeCategorySlug === category.slug
                            ? 'bg-[var(--editor-accent)] text-white'
                            : 'bg-[var(--editor-panel)] text-[var(--editor-muted)]'
                        }`}
                      >
                        {category.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <nav className="flex flex-col text-sm">
            {links.map((link) => (
              <div
                key={link.label}
                className="px-4 py-3 border-b border-[var(--editor-line)]"
              >
                {renderLink(link, () => {
                  setMobileMenuOpen(false)
                  setMobileSection(null)
                })}
              </div>
            ))}

            {/* Mobile appearance (collapsible, mutually exclusive) */}
            <div className="border-b border-[var(--editor-line)]">
              <button
                type="button"
                onClick={() => toggleMobileSection('appearance')}
                className="flex w-full items-center justify-between px-4 py-3 text-sm text-[var(--editor-muted)]"
                aria-expanded={mobileSection === 'appearance'}
              >
                <span>外观</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-150 ${mobileSection === 'appearance' ? 'rotate-180' : ''}`}
                />
              </button>
              {mobileSection === 'appearance' && (
                <div className="px-4 pb-4">
                  <div className="mb-2 text-[11px] font-semibold tracking-wide text-[var(--editor-muted)]">
                    主题
                  </div>
                  <div className="flex flex-col gap-1">
                    {THEME_OPTIONS.map((t) => {
                      const active = theme === t.id
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => handleMobileThemeChange(t.id)}
                          className="w-full rounded-md px-3 py-2 text-left text-[13px] transition-colors"
                          style={{
                            background: active
                              ? 'var(--editor-accent)'
                              : 'transparent',
                            color: active
                              ? 'var(--editor-accent-ink)'
                              : 'var(--editor-ink)',
                            fontWeight: active ? 600 : 400,
                          }}
                        >
                          {t.label}
                        </button>
                      )
                    })}
                  </div>

                  <div className="my-3 h-px bg-[var(--editor-line)]" />

                  <div className="mb-2 text-[11px] font-semibold tracking-wide text-[var(--editor-muted)]">
                    外观模式
                  </div>
                  <ColorModeSwitcher
                    style={{ width: '100%', justifyContent: 'space-between' }}
                  />

                  <div className="mt-3 mb-2 text-[11px] font-semibold tracking-wide text-[var(--editor-muted)]">
                    语言
                  </div>
                  <LanguageSwitcher
                    style={{ width: '100%', justifyContent: 'space-between' }}
                  />
                </div>
              )}
            </div>
          </nav>
        </div>
      </div>
    </header>
  )
}
