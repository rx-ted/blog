'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Dog, LayoutDashboard, LogIn, LogOut, UserRound } from 'lucide-react'
import { markAdminLoggedOut, useAdminSession } from '@/lib/admin-session-client'

interface AuthAvatarMenuProps {
  align?: 'left' | 'right'
  className?: string
}

export function AuthAvatarMenu({
  align = 'right',
  className,
}: AuthAvatarMenuProps) {
  const { authenticated: isAdmin } = useAdminSession()
  const [open, setOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const closeTimerRef = useRef<number | null>(null)
  const router = useRouter()

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current)
    }
  }, [])

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }

  const handleMouseEnter = () => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(hover: hover)').matches
    ) {
      clearCloseTimer()
      setOpen(true)
    }
  }

  const handleMouseLeave = () => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(hover: hover)').matches
    ) {
      clearCloseTimer()
      closeTimerRef.current = window.setTimeout(() => setOpen(false), 120)
    }
  }

  const handleLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await fetch('/api/admin/logout', { method: 'POST' }).catch(() => {})
      markAdminLoggedOut()
      setOpen(false)
      router.refresh()
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <div
      ref={rootRef}
      className={className}
      style={{ position: 'relative', display: 'inline-flex' }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center justify-center rounded-full transition-colors duration-150 ${
          isAdmin
            ? 'text-[var(--editor-accent)] hover:text-[var(--editor-ink)]'
            : 'text-[var(--editor-muted)] hover:text-[var(--editor-ink)]'
        }`}
        aria-label={isAdmin ? '已登录：打开账户菜单' : '未登录：打开登录菜单'}
        title={isAdmin ? '已登录' : '未登录：去登录'}
        aria-haspopup="menu"
        aria-expanded={open}
        style={{ width: 32, height: 32 }}
      >
        {isAdmin ? (
          <Dog className="w-[18px] h-[18px]" />
        ) : (
          <UserRound className="w-[18px] h-[18px]" />
        )}
      </button>

      {open && (
        <div
          role="menu"
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: align === 'right' ? 0 : undefined,
            left: align === 'left' ? 0 : undefined,
            minWidth: 190,
            borderRadius: 10,
            border: '1px solid var(--editor-line)',
            background: 'var(--background)',
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
            padding: 6,
            zIndex: 60,
          }}
        >
          {isAdmin ? (
            <>
              <div
                style={{
                  padding: '10px 10px 8px',
                  textAlign: 'center',
                  borderBottom: '1px solid var(--editor-line)',
                  marginBottom: 4,
                }}
              >
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: 'var(--editor-ink)',
                    lineHeight: 1.4,
                  }}
                >
                  Admin · 木羽
                </div>
                <div
                  style={{
                    marginTop: 2,
                    fontSize: 11,
                    color: 'var(--editor-muted)',
                    lineHeight: 1.4,
                  }}
                >
                  已登录
                </div>
              </div>

              <Link
                href="/dashboard"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-[var(--editor-muted)] hover:text-[var(--editor-ink)] hover:bg-[var(--editor-panel)] transition-colors"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </Link>

              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-[var(--editor-muted)] hover:text-rose-500 hover:bg-[var(--editor-panel)] transition-colors disabled:opacity-60"
              >
                <LogOut className="w-4 h-4" />
                <span>{loggingOut ? '退出中...' : '退出登录'}</span>
              </button>
            </>
          ) : (
            <Link
              href="/dashboard/login"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-[var(--editor-muted)] hover:text-[var(--editor-ink)] hover:bg-[var(--editor-panel)] transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span>登录</span>
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
