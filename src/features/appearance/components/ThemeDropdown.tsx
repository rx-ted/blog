'use client'

import { useState, useRef, useEffect, useSyncExternalStore } from 'react'
import { ChevronDown } from 'lucide-react'
import { ColorModeSwitcher } from '@/features/appearance/components/ColorModeSwitcher'
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher'
import {
  getClientThemePreference,
  subscribeToThemeChange,
  THEME_CHANGE_EVENT,
  THEME_OPTIONS,
  THEME_STORAGE_KEY,
  type Theme,
} from '@/features/appearance'

export type { Theme }

export function dispatchThemeChange(theme: Theme) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(
    new CustomEvent(THEME_CHANGE_EVENT, { detail: { theme } }),
  )
}

interface ThemeDropdownProps {
  // Optional style overrides for themed headers (B/C custom headers)
  buttonStyle?: React.CSSProperties
  dropdownStyle?: React.CSSProperties
  itemStyle?: React.CSSProperties
  activeItemStyle?: React.CSSProperties
  inlineMenu?: boolean
  fullWidth?: boolean
  initialTheme?: Theme
  onThemeChange?: (theme: Theme) => void
}

export function ThemeDropdown({
  buttonStyle,
  dropdownStyle,
  itemStyle,
  activeItemStyle,
  inlineMenu = false,
  fullWidth = false,
  initialTheme = 'default',
  onThemeChange,
}: ThemeDropdownProps = {}) {
  const theme = useSyncExternalStore(
    subscribeToThemeChange,
    () => getClientThemePreference(initialTheme),
    () => initialTheme,
  )
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleThemeChange = (t: Theme) => {
    localStorage.setItem(THEME_STORAGE_KEY, t)
    if (t === 'default') {
      document.documentElement.removeAttribute('data-theme')
    } else {
      document.documentElement.setAttribute('data-theme', t)
    }
    dispatchThemeChange(t)
    onThemeChange?.(t)
  }

  const sectionLabelStyle: React.CSSProperties = {
    padding: '8px 10px 4px',
    fontSize: 11,
    fontWeight: 600,
    color: 'var(--editor-muted)',
    letterSpacing: '0.04em',
  }

  return (
    <div
      ref={ref}
      style={{
        position: 'relative',
        width: fullWidth ? '100%' : undefined,
      }}
    >
      <button
        onClick={() => setOpen(!open)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: fullWidth ? 'space-between' : undefined,
          gap: 3,
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          padding: 0,
          font: 'inherit',
          fontSize: 'inherit',
          color: 'inherit',
          width: fullWidth ? '100%' : undefined,
          ...buttonStyle,
        }}
      >
        外观
        <ChevronDown
          style={{
            width: 13,
            height: 13,
            transition: 'transform .15s',
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
          }}
        />
      </button>

      {open && (
        <div
          style={{
            position: inlineMenu ? 'static' : 'absolute',
            top: inlineMenu ? undefined : 'calc(100% + 8px)',
            right: inlineMenu ? undefined : 0,
            left: inlineMenu ? undefined : 'auto',
            minWidth: inlineMenu ? '100%' : 220,
            width: inlineMenu ? '100%' : undefined,
            marginTop: inlineMenu ? 8 : undefined,
            maxHeight: inlineMenu ? undefined : 'min(70vh, 420px)',
            overflowY: inlineMenu ? undefined : 'auto',
            overscrollBehavior: inlineMenu ? undefined : 'contain',
            borderRadius: inlineMenu ? 0 : 10,
            border: inlineMenu ? 'none' : '1px solid var(--editor-line)',
            background: inlineMenu ? 'transparent' : 'var(--background)',
            boxShadow: inlineMenu ? 'none' : '0 8px 24px rgba(0,0,0,0.12)',
            padding: inlineMenu ? '4px 0 0' : '6px',
            zIndex: 50,
            ...dropdownStyle,
          }}
        >
          <div style={sectionLabelStyle}>主题</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {THEME_OPTIONS.map((t) => {
              const active = theme === t.id
              return (
                <button
                  key={t.id}
                  onClick={() => handleThemeChange(t.id)}
                  style={{
                    display: 'block',
                    width: '100%',
                    textAlign: 'left',
                    padding: '7px 10px',
                    borderRadius: 6,
                    border: 'none',
                    background: active ? 'var(--editor-accent)' : 'transparent',
                    color: active
                      ? 'var(--editor-accent-ink)'
                      : 'var(--editor-ink)',
                    cursor: 'pointer',
                    font: 'inherit',
                    fontSize: 13,
                    fontWeight: active ? 600 : 400,
                    transition: 'background .12s',
                    ...itemStyle,
                    ...(active ? activeItemStyle : {}),
                  }}
                  onMouseEnter={(e) => {
                    if (!active)
                      (e.currentTarget as HTMLButtonElement).style.background =
                        'var(--editor-panel)'
                  }}
                  onMouseLeave={(e) => {
                    if (!active)
                      (e.currentTarget as HTMLButtonElement).style.background =
                        'transparent'
                  }}
                >
                  {t.label}
                </button>
              )
            })}
          </div>

          <div
            style={{
              height: 1,
              background: 'var(--editor-line)',
              margin: '8px 4px',
            }}
          />

          <div style={sectionLabelStyle}>外观模式</div>
          <div style={{ padding: '4px 4px 6px' }}>
            <ColorModeSwitcher
              style={{ width: '100%', justifyContent: 'space-between' }}
            />
          </div>

          <div style={sectionLabelStyle}>语言</div>
          <div style={{ padding: '4px 4px 4px' }}>
            <LanguageSwitcher
              style={{ width: '100%', justifyContent: 'space-between' }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
