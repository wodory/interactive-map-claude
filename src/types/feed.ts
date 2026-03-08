export interface FeedItem {
  id: string
  title: string
  excerpt: string
  content: string      // tiptap JSON string
  createdAt: number    // Date.now()
  updatedAt: number
}

export type SortMode = 'newest' | 'popular'
