'use client'

import { useSyncExternalStore } from 'react'
import { Monitor, Moon, Sun } from 'lucide-react'
import {
  applyColorMode,
  COLOR_MODE_OPTIONS,
  COLOR_MODE_STORAGE_KEY,
  dispatchColorModeChange,
  getClientColorModePreference,
  subscribeToColorModeChange,
  type ColorMode,
} from '@/features/appearance'

const ICONS: Record<ColorMode, typeof Sun> = {
  system: Monitor,
  light: Sun,
  dark: Moon,
}

interface ColorModeSwitcherProps {
  className?: string
  style?: React.CSSProperties
  buttonStyle?: React.CSSProperties
  activeButtonStyle?: React.CSSProperties
}

export function ColorModeSwitcher({
  className,
  style,
  buttonStyle,
  activeButtonStyle,
}: ColorModeSwitcherProps = {}) {
  const mode = useSyncExternalStore(
    subscribeToColorModeChange,
    () => getClientColorModePreference('system'),
    () => 'system' as ColorMode,
  )

  const handleChange = (next: ColorMode) => {
    localStorage.setItem(COLOR_MODE_STORAGE_KEY, next)
    applyColorMode(next)
    dispatchColorModeChange(next)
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
      aria-label="切换外观模式"
    >
      {COLOR_MODE_OPTIONS.map((option) => {
        const active = mode === option.id
        const Icon = ICONS[option.id]
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => handleChange(option.id)}
            title={option.label}
            aria-pressed={active}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flex: 1,
              minWidth: 30,
              height: 30,
              borderRadius: 6,
              border: 'none',
              background: active ? 'var(--editor-accent)' : 'transparent',
              color: active
                ? 'var(--editor-accent-ink)'
                : 'var(--editor-muted)',
              cursor: 'pointer',
              boxShadow: 'none',
              transition: 'all .12s',
              ...buttonStyle,
              ...(active ? activeButtonStyle : {}),
            }}
          >
            <Icon style={{ width: 14, height: 14 }} />
          </button>
        )
      })}
    </div>
  )
}
