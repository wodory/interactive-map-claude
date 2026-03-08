import { Link } from 'react-router-dom'
import { PenSquare } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ViewDropdown } from './ViewDropdown'
import type { SortMode } from '@/types/feed'

interface FeedTopBarProps {
  sortMode: SortMode
  onSortChange: (mode: SortMode) => void
}

export function FeedTopBar({ sortMode, onSortChange }: FeedTopBarProps) {
  return (
    <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 py-3">
      <Link
        to="/write"
        className={cn(
          'inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2',
          'text-sm font-medium text-white hover:bg-emerald-600 transition-colors',
          'focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2',
        )}
      >
        <PenSquare className="h-4 w-4" />
        Write
      </Link>
      <ViewDropdown value={sortMode} onChange={onSortChange} />
    </div>
  )
}
