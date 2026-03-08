import { FeedCard } from './FeedCard'
import type { FeedItem } from '@/types/feed'

interface FeedListProps {
  items: FeedItem[]
  onDelete?: (id: string) => void
}

export function FeedList({ items, onDelete }: FeedListProps) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <FeedCard key={item.id} item={item} onDelete={onDelete} />
      ))}
    </div>
  )
}
