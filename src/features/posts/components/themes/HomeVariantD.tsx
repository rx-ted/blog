'use client'

// Variant D: 蓝灰素简 — MUYU brand blue-gray, calm and minimal

import { useState } from 'react'
import Link from 'next/link'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { Pagination } from '@/features/posts/client'
import type { HomeProps } from '@/features/posts/client'

function formatDate(ts: number) {
  return new Date(ts * 1000).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

export function HomeVariantD({
  initialTheme,
  posts,
  categories,
  navLinks,
  currentPage,
  totalPages,
}: HomeProps) {
  const [hoverId, setHoverId] = useState<string | null>(null)

  return (
    <div
      className="theme-home-bluegray min-h-full flex flex-col"
      style={{ background: 'var(--background)' }}
    >
      <SiteHeader
        initialTheme={initialTheme}
        navLinks={navLinks}
        categories={categories}
      />

      <main
        className="bluegray-home-main flex-1 mx-auto w-full"
        style={{ maxWidth: 860, padding: '0 32px 120px' }}
      >
        {/* Brand intro */}
        <section
          className="bluegray-hero"
          style={{
            padding: '44px 0 34px',
            borderBottom: '1px solid var(--editor-line)',
          }}
        >
          <p
            style={{
              margin: '0 0 14px',
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.18em',
              color: 'var(--editor-accent)',
              textTransform: 'uppercase',
            }}
          >
            MUYU · RXTED
          </p>
          <h1
            style={{
              margin: 0,
              fontSize: 'clamp(28px, 4.2vw, 40px)',
              lineHeight: 1.2,
              letterSpacing: '-0.02em',
              color: 'var(--editor-ink)',
              fontWeight: 700,
            }}
          >
            扎根于当下，自由向远方。
          </h1>
          <p
            style={{
              margin: '14px 0 0',
              maxWidth: 560,
              fontSize: 15,
              lineHeight: 1.9,
              color: 'var(--editor-muted)',
            }}
          >
            记录成长、探索、思考与创造。在积累中前行，在实践中沉淀。
          </p>
        </section>

        {/* Post list */}
        {posts.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '80px 0',
              color: 'var(--stone-gray)',
              fontSize: 14,
            }}
          >
            还没有文章
          </div>
        ) : (
          <div>
            {posts.map((post, index) => {
              const isHovered = hoverId === post.slug
              return (
                <article
                  key={post.slug}
                  style={{
                    borderBottom: '1px solid var(--editor-line)',
                    animation: `fadeInUp 0.4s ease-out ${index * 0.04}s both`,
                  }}
                  onMouseEnter={() => setHoverId(post.slug)}
                  onMouseLeave={() => setHoverId(null)}
                >
                  <Link
                    href={`/${post.slug}`}
                    className="bluegray-post-link"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '112px minmax(0, 1fr)',
                      gap: 24,
                      padding: '26px 0',
                      textDecoration: 'none',
                      alignItems: 'start',
                    }}
                  >
                    <div
                      style={{
                        paddingTop: 4,
                        fontSize: 12,
                        lineHeight: 1.7,
                        color: 'var(--stone-gray)',
                        fontFamily:
                          'ui-monospace, SFMono-Regular, Menlo, monospace',
                        letterSpacing: '0.01em',
                      }}
                    >
                      <div>{formatDate(post.published_at)}</div>
                      {post.category && (
                        <div
                          style={{
                            marginTop: 6,
                            color: 'var(--editor-accent)',
                            fontFamily:
                              'ui-sans-serif, system-ui, -apple-system, sans-serif',
                            fontSize: 12,
                          }}
                        >
                          {post.category}
                        </div>
                      )}
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <h2
                        style={{
                          margin: 0,
                          fontSize: 'clamp(20px, 2.4vw, 26px)',
                          lineHeight: 1.35,
                          letterSpacing: '-0.01em',
                          color: isHovered
                            ? 'var(--editor-accent)'
                            : 'var(--editor-ink)',
                          transition: 'color 0.18s ease',
                          fontWeight: 650,
                        }}
                      >
                        {post.title}
                      </h2>
                      {post.description && (
                        <p
                          style={{
                            margin: '10px 0 0',
                            fontSize: 14,
                            lineHeight: 1.85,
                            color: 'var(--editor-muted)',
                            maxWidth: 640,
                          }}
                        >
                          {post.description}
                        </p>
                      )}
                    </div>
                  </Link>
                </article>
              )
            })}
          </div>
        )}

        <div style={{ marginTop: 40 }}>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            basePath="/"
          />
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
