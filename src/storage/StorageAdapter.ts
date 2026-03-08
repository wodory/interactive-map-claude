import type { FeedItem } from '@/types/feed'

export interface StorageAdapter {
  getAll(): Promise<FeedItem[]>
  getById(id: string): Promise<FeedItem | null>
  save(item: FeedItem): Promise<void>
  delete(id: string): Promise<void>
  close?(): Promise<void>
}
