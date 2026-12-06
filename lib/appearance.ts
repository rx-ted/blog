export const THEME_STORAGE_KEY = 'qm_site_theme'
export const THEME_CHANGE_EVENT = 'qm-theme-change'

export const THEME_OPTIONS = [
  {
    id: 'default',
    label: '默认',
    description: '温暖、克制的阅读首页',
  },
  {
    id: 'refined',
    label: '精致极简',
    description: '更轻、更专注的杂志式列表',
  },
  {
    id: 'editorial',
    label: '杂志编辑',
    description: '更强视觉层次的刊物风格',
  },
  {
    id: 'terminal',
    label: 'AI 终端',
    description: '偏技术感的深色终端界面',
  },
  {
    id: 'bluegray',
    label: '蓝灰素简',
    description: '木羽品牌蓝灰色系，安静克制的阅读风格',
  },
] as const

export type Theme = (typeof THEME_OPTIONS)[number]['id']

export const COLOR_MODE_STORAGE_KEY = 'qm_color_mode'
export const COLOR_MODE_CHANGE_EVENT = 'qm-color-mode-change'

export const COLOR_MODE_OPTIONS = [
  { id: 'system', label: '跟随系统' },
  { id: 'light', label: '浅色' },
  { id: 'dark', label: '深色' },
] as const

export type ColorMode = (typeof COLOR_MODE_OPTIONS)[number]['id']

export const LOCALE_STORAGE_KEY = 'qm_locale'
export const LOCALE_CHANGE_EVENT = 'qm-locale-change'

export const LOCALE_OPTIONS = [
  { id: 'zh-CN', label: '中文' },
  { id: 'en', label: 'English' },
] as const

export type Locale = (typeof LOCALE_OPTIONS)[number]['id']

export const FONT_PRESETS = [
  {
    id: 'default',
    name: '系统默认',
    desc: '本地 Geist + 系统字体',
    family: '',
    needsLoad: false,
  },
  {
    id: 'kaiti',
    name: '楷体（tw93风格）',
    desc: '仓耳今楷02，典雅文艺，自托管分片加载',
    family: 'TsangerJinKai02, STKaiti, KaiTi, serif',
    needsLoad: true,
  },
  {
    id: 'serif',
    name: '衬线体',
    desc: 'Georgia + Noto Serif SC',
    family: 'Georgia, "Noto Serif SC", "Source Han Serif SC", serif',
    needsLoad: false,
  },
  {
    id: 'heiti',
    name: '黑体',
    desc: '苹方 / 微软雅黑',
    family: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
    needsLoad: false,
  },
] as const

export type BodyFont = (typeof FONT_PRESETS)[number]['id']

export const FONT_CONFIG: Record<string, { family: string; link?: string }> = {
  kaiti: {
    family: 'TsangerJinKai02, STKaiti, KaiTi, serif',
    link: '/fonts/jinkai/jinkai.css',
  },
  serif: { family: 'Georgia, "Noto Serif SC", "Source Han Serif SC", serif' },
  heiti: {
    family: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
  },
}

export function isTheme(value: string | null | undefined): value is Theme {
  return THEME_OPTIONS.some((option) => option.id === value)
}

export function normalizeTheme(
  value: string | null | undefined,
  fallback: Theme = 'default',
): Theme {
  return isTheme(value) ? value : fallback
}

export function getClientThemePreference(fallback: Theme): Theme {
  if (typeof window === 'undefined') return fallback

  const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
  if (isTheme(saved)) return saved

  const attr = document.documentElement.getAttribute('data-theme')
  if (isTheme(attr)) return attr

  return fallback
}

export function subscribeToThemeChange(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {}
  }

  const handler = () => onStoreChange()
  window.addEventListener(THEME_CHANGE_EVENT, handler)

  return () => window.removeEventListener(THEME_CHANGE_EVENT, handler)
}

export function isColorMode(
  value: string | null | undefined,
): value is ColorMode {
  return COLOR_MODE_OPTIONS.some((option) => option.id === value)
}

export function normalizeColorMode(
  value: string | null | undefined,
  fallback: ColorMode = 'system',
): ColorMode {
  return isColorMode(value) ? value : fallback
}

export function getClientColorModePreference(
  fallback: ColorMode = 'system',
): ColorMode {
  if (typeof window === 'undefined') return fallback
  const saved = window.localStorage.getItem(COLOR_MODE_STORAGE_KEY)
  if (isColorMode(saved)) return saved
  const attr = document.documentElement.getAttribute('data-color-mode')
  if (isColorMode(attr)) return attr
  return fallback
}

export function applyColorMode(mode: ColorMode) {
  if (typeof document === 'undefined') return
  if (mode === 'system') {
    document.documentElement.removeAttribute('data-color-mode')
  } else {
    document.documentElement.setAttribute('data-color-mode', mode)
  }
}

export function dispatchColorModeChange(mode: ColorMode) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(
    new CustomEvent(COLOR_MODE_CHANGE_EVENT, { detail: { mode } }),
  )
}

export function subscribeToColorModeChange(
  onStoreChange: () => void,
): () => void {
  if (typeof window === 'undefined') return () => {}
  const handler = () => onStoreChange()
  window.addEventListener(COLOR_MODE_CHANGE_EVENT, handler)
  return () => window.removeEventListener(COLOR_MODE_CHANGE_EVENT, handler)
}

export function isLocale(value: string | null | undefined): value is Locale {
  return LOCALE_OPTIONS.some((option) => option.id === value)
}

export function normalizeLocale(
  value: string | null | undefined,
  fallback: Locale = 'zh-CN',
): Locale {
  return isLocale(value) ? value : fallback
}

export function getClientLocalePreference(fallback: Locale = 'zh-CN'): Locale {
  if (typeof window === 'undefined') return fallback
  const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY)
  if (isLocale(saved)) return saved
  return fallback
}

export function applyLocale(locale: Locale) {
  if (typeof document === 'undefined') return
  document.documentElement.setAttribute(
    'lang',
    locale === 'zh-CN' ? 'zh-CN' : 'en',
  )
  document.documentElement.setAttribute('data-locale', locale)
}

export function dispatchLocaleChange(locale: Locale) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(
    new CustomEvent(LOCALE_CHANGE_EVENT, { detail: { locale } }),
  )
}

export function subscribeToLocaleChange(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const handler = () => onStoreChange()
  window.addEventListener(LOCALE_CHANGE_EVENT, handler)
  return () => window.removeEventListener(LOCALE_CHANGE_EVENT, handler)
}
