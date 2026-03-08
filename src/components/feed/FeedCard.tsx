import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { FeedItem } from '@/types/feed'

interface FeedCardProps {
  item: FeedItem
  onDelete?: (id: string) => void
}

function formatDate(timestamp: number): string {
  const now = Date.now()
  const diffMs = now - timestamp
  const diffMinutes = Math.floor(diffMs / 60_000)
  const diffHours = Math.floor(diffMs / 3_600_000)
  const diffDays = Math.floor(diffMs / 86_400_000)

  if (diffMinutes < 1) return 'Just now'
  if (diffMinutes < 60) return `${diffMinutes}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`

  const date = new Date(timestamp)
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  })
}

export function FeedCard({ item, onDelete }: FeedCardProps) {
  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (window.confirm('Delete this story?')) {
      onDelete?.(item.id)
    }
  }

  return (
    <Link to={`/view/${item.id}`} className="block">
      <article
        className={cn(
          'group relative rounded-xl border border-slate-200 bg-white p-5 shadow-sm cursor-pointer',
          'transition-shadow hover:shadow-md',
        )}
      >
        {onDelete && (
          <button
            onClick={handleDelete}
            className={cn(
              'absolute right-3 top-3 rounded-md p-2 text-slate-400',
              'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100',
              'transition-opacity hover:bg-slate-100 hover:text-slate-600',
              'focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1',
              'min-w-[36px] min-h-[36px] flex items-center justify-center',
            )}
            aria-label="Delete story"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <h3 className="font-serif text-lg font-semibold text-slate-800 leading-snug pr-8">
          {item.title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-500 line-clamp-3">
          {item.excerpt}
        </p>
        <time
          dateTime={new Date(item.createdAt).toISOString()}
          className="mt-3 block text-xs text-slate-500"
        >
          {formatDate(item.createdAt)}
        </time>
      </article>
    </Link>
  )
}
