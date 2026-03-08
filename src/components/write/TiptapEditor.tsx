import { EditorContent, type Editor } from '@tiptap/react'
import { Bold, Italic, Heading1, Heading2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface TiptapEditorProps {
  editor: Editor | null
}

interface ToolbarButtonProps {
  onClick: () => void
  isActive: boolean
  title: string
  children: React.ReactNode
}

function ToolbarButton({ onClick, isActive, title, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={cn(
        'rounded-md p-2.5 transition-colors',
        'focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1',
        isActive
          ? 'bg-emerald-100 text-emerald-700'
          : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700',
      )}
    >
      {children}
    </button>
  )
}

export function TiptapEditor({ editor }: TiptapEditorProps) {
  if (!editor) return null

  return (
    <div>
      <div className="flex items-center gap-1 border-b border-slate-200 px-4 py-2">
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBold().run()}
          isActive={editor.isActive('bold')}
          title="Bold"
        >
          <Bold className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleItalic().run()}
          isActive={editor.isActive('italic')}
          title="Italic"
        >
          <Italic className="h-4 w-4" />
        </ToolbarButton>
        <div className="mx-1 h-5 w-px bg-slate-200" />
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          isActive={editor.isActive('heading', { level: 1 })}
          title="Heading 1"
        >
          <Heading1 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          isActive={editor.isActive('heading', { level: 2 })}
          title="Heading 2"
        >
          <Heading2 className="h-4 w-4" />
        </ToolbarButton>
      </div>
      <EditorContent editor={editor} />
    </div>
  )
}
