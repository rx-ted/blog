'use client'

import { useSyncExternalStore } from 'react'
import {
  applyLocale,
  dispatchLocaleChange,
  getClientLocalePreference,
  LOCALE_OPTIONS,
  LOCALE_STORAGE_KEY,
  subscribeToLocaleChange,
  type Locale,
} from '@/features/appearance'

interface LanguageSwitcherProps {
  className?: string
  style?: React.CSSProperties
  buttonStyle?: React.CSSProperties
  activeButtonStyle?: React.CSSProperties
  onLocaleChange?: (locale: Locale) => void
}

export function LanguageSwitcher({
  className,
  style,
  buttonStyle,
  activeButtonStyle,
  onLocaleChange,
}: LanguageSwitcherProps = {}) {
  const locale = useSyncExternalStore(
    subscribeToLocaleChange,
    () => getClientLocalePreference('zh-CN'),
    () => 'zh-CN' as Locale,
  )

  const handleChange = (next: Locale) => {
    localStorage.setItem(LOCALE_STORAGE_KEY, next)
    applyLocale(next)
    dispatchLocaleChange(next)
    onLocaleChange?.(next)
  }

  return (
    <div
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 2,
        padding: 2,
        borderRadius: 8,
        border: '1px solid var(--editor-line)',
        background: 'var(--editor-panel)',
        ...style,
      }}
      aria-label="切换语言"
    >
      {LOCALE_OPTIONS.map((option) => {
        const active = locale === option.id
        const isComingSoon = option.id === 'en'
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => handleChange(option.id)}
            title={
              isComingSoon ? `${option.label}（翻译准备中）` : option.label
            }
            aria-pressed={active}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flex: 1,
              minWidth: 44,
              height: 30,
              padding: '0 10px',
              borderRadius: 6,
              border: 'none',
              background: active ? 'var(--editor-accent)' : 'transparent',
              color: active
                ? 'var(--editor-accent-ink)'
                : 'var(--editor-muted)',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: active ? 600 : 400,
              boxShadow: 'none',
              transition: 'all .12s',
              whiteSpace: 'nowrap',
              ...buttonStyle,
              ...(active ? activeButtonStyle : {}),
            }}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
