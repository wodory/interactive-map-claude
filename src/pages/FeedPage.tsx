import { useEffect, useState, useMemo, useCallback } from 'react'
import { useStorage } from '@/storage/StorageContext'
import type { FeedItem, SortMode } from '@/types/feed'
import { FeedTopBar } from '@/components/feed/FeedTopBar'
import { FeedList } from '@/components/feed/FeedList'
import { Link } from 'react-router-dom'
import { PenSquare } from 'lucide-react'
import { cn } from '@/lib/utils'

export function FeedPage() {
  const storage = useStorage()
  const [items, setItems] = useState<FeedItem[]>([])
  const [sortMode, setSortMode] = useState<SortMode>('newest')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    storage
      .getAll()
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false))
  }, [storage])

  const sortedItems = useMemo(
    () =>
      [...items].sort((a, b) => {
        return b.createdAt - a.createdAt
      }),
    [items, sortMode],
  )

  const handleDelete = useCallback(
    async (id: string) => {
      await storage.delete(id)
      setItems((prev) => prev.filter((item) => item.id !== id))
    },
    [storage],
  )

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <FeedTopBar sortMode={sortMode} onSortChange={setSortMode} />
        <div className="flex items-center justify-center py-32">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-500" />
        </div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50">
        <FeedTopBar sortMode={sortMode} onSortChange={setSortMode} />
        <div className="flex flex-col items-center justify-center px-4 sm:px-6 py-32 text-center">
          <h1 className="font-serif text-2xl font-semibold text-slate-800">
            No stories yet
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-500">
            Write your first story and share your journey.
          </p>
          <Link
            to="/write"
            className={cn(
              'mt-6 inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5',
              'text-sm font-medium text-white hover:bg-emerald-600 transition-colors',
              'focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2',
            )}
          >
            <PenSquare className="h-4 w-4" />
            Write your first story
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <FeedTopBar sortMode={sortMode} onSortChange={setSortMode} />
      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
        <h1 className="sr-only">Story Feed</h1>
        <FeedList items={sortedItems} onDelete={handleDelete} />
      </main>
    </div>
  )
}
