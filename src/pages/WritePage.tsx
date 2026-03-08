import { useState, useEffect, useCallback } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { useStorage } from '@/storage/StorageContext'
import { TiptapEditor } from '@/components/write/TiptapEditor'
import { ArrowLeft, Save, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { FeedItem } from '@/types/feed'

export function WritePage() {
  const navigate = useNavigate()
  const storage = useStorage()
  const [saving, setSaving] = useState(false)

  const editor = useEditor({
    extensions: [StarterKit],
    content: '<h1>Untitled Story</h1><p>Start writing...</p>',
    editorProps: {
      attributes: {
        class: 'prose prose-slate max-w-none focus:outline-none min-h-[50vh] p-6',
      },
    },
  })

  const extractTitle = useCallback((): string => {
    if (!editor) return 'Untitled'
    const json = editor.getJSON()
    const headingNode = json.content?.find((node) => node.type === 'heading')
    const firstChild = headingNode?.content?.[0] as Record<string, unknown> | undefined
    if (firstChild && typeof firstChild.text === 'string') {
      return firstChild.text
    }
    const plainText = editor.getText()
    return plainText.slice(0, 50) || 'Untitled'
  }, [editor])

  const extractExcerpt = useCallback((): string => {
    if (!editor) return ''
    const plainText = editor.getText()
    return plainText.slice(0, 150)
  }, [editor])

  const handleSave = useCallback(async () => {
    if (!editor || saving) return

    setSaving(true)
    try {
      const now = Date.now()
      const item: FeedItem = {
        id: crypto.randomUUID(),
        title: extractTitle(),
        excerpt: extractExcerpt(),
        content: JSON.stringify(editor.getJSON()),
        createdAt: now,
        updatedAt: now,
      }

      await storage.save(item)
      navigate('/')
    } catch {
      setSaving(false)
      alert('Failed to save. Please try again.')
    }
  }, [editor, saving, extractTitle, extractExcerpt, storage, navigate])

  // Ctrl+S / Cmd+S keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault()
        handleSave()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleSave])

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 py-3">
        <Link
          to="/"
          className={cn(
            'inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 transition-colors',
            'focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 rounded-md px-2 py-1',
          )}
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
        <button
          onClick={handleSave}
          disabled={saving}
          className={cn(
            'inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2',
            'text-sm font-medium text-white hover:bg-emerald-600 transition-colors',
            'focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2',
            'disabled:opacity-50 disabled:cursor-not-allowed',
          )}
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>
      <main className="mx-auto max-w-3xl px-4 sm:px-6 py-8">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <TiptapEditor editor={editor} />
        </div>
      </main>
    </div>
  )
}
