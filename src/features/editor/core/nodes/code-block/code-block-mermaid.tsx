'use client'

import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight'
import {
  NodeViewContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type ReactNodeViewProps,
} from '@tiptap/react'
import { common, createLowlight } from 'lowlight'
import { useEffect, useMemo, useRef, useState } from 'react'
import { isMermaidLanguage } from '@/features/posts/code-highlight'

const lowlight = createLowlight(common)

function normalizeCode(code: string) {
  return code.replace(/\n$/, '')
}

function MermaidPreview({ code }: { code: string }) {
  const [svg, setSvg] = useState<string>('')
  const [error, setError] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const seq = useRef(0)

  useEffect(() => {
    const normalized = code.trim()
    if (!normalized) {
      setSvg('')
      setError('')
      setLoading(false)
      return
    }

    const id = ++seq.current
    setLoading(true)
    const timer = window.setTimeout(async () => {
      try {
        const mermaid = (await import('mermaid')).default
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: 'default',
        })
        const result = await mermaid.render(
          `editor-mermaid-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          normalized,
        )
        if (id !== seq.current) return
        setSvg(result.svg)
        setError('')
      } catch (e) {
        if (id !== seq.current) return
        setSvg('')
        setError(e instanceof Error ? e.message : 'Mermaid 语法错误')
      } finally {
        if (id === seq.current) setLoading(false)
      }
    }, 250)

    return () => {
      window.clearTimeout(timer)
    }
  }, [code])

  if (!code.trim()) {
    return (
      <div className="codeblock-mermaid-preview codeblock-mermaid-preview-empty">
        输入 Mermaid 代码后显示预览
      </div>
    )
  }

  return (
    <div className="codeblock-mermaid-preview">
      {loading && <div className="codeblock-mermaid-status">渲染中...</div>}
      {error ? (
        <div className="codeblock-mermaid-error">
          <div className="codeblock-mermaid-error-title">Mermaid 预览失败</div>
          <pre>{error}</pre>
        </div>
      ) : (
        <div
          className="codeblock-mermaid-svg"
          // Mermaid output is SVG from mermaid renderer; used for editor preview only.
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      )}
    </div>
  )
}

function CodeBlockNodeView(props: ReactNodeViewProps) {
  const language = String(props.node.attrs.language || '')
  const isMermaid = isMermaidLanguage(language)
  const [showPreview, setShowPreview] = useState(true)
  const code = useMemo(
    () => normalizeCode(props.node.textContent || ''),
    [props.node.textContent],
  )

  return (
    <NodeViewWrapper className="codeblock-nodeview">
      <div className="codeblock-nodeview-toolbar" contentEditable={false}>
        <span className="codeblock-nodeview-lang">
          {language || 'plaintext'}
        </span>
        {isMermaid && (
          <button
            type="button"
            className="codeblock-nodeview-btn"
            onClick={() => setShowPreview((v) => !v)}
          >
            {showPreview ? '隐藏预览' : '显示预览'}
          </button>
        )}
      </div>

      {isMermaid && showPreview && <MermaidPreview code={code} />}

      <pre className="code-block-lowlight">
        {/* @ts-expect-error - NodeViewContent supports `as` at runtime; types are overly narrow */}
        <NodeViewContent as="code" />
      </pre>
    </NodeViewWrapper>
  )
}

export const CodeBlockMermaidExtension = CodeBlockLowlight.extend({
  addNodeView() {
    return ReactNodeViewRenderer(CodeBlockNodeView)
  },
}).configure({
  lowlight,
  defaultLanguage: 'plaintext',
  HTMLAttributes: { class: 'code-block-lowlight' },
})
