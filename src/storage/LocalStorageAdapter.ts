import type { FeedItem } from '@/types/feed'
import type { StorageAdapter } from './StorageAdapter'

const STORAGE_KEY = 'storytelling-feed-items'

export class LocalStorageAdapter implements StorageAdapter {
  async getAll(): Promise<FeedItem[]> {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return []
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) return []
      return parsed
    } catch {
      return []
    }
  }

  async getById(id: string): Promise<FeedItem | null> {
    const items = await this.getAll()
    return items.find((item) => item.id === id) ?? null
  }

  async save(item: FeedItem): Promise<void> {
    const items = await this.getAll()
    const index = items.findIndex((existing) => existing.id === item.id)
    if (index >= 0) {
      items[index] = item
    } else {
      items.push(item)
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }

  async delete(id: string): Promise<void> {
    const items = await this.getAll()
    const filtered = items.filter((item) => item.id !== id)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered))
  }
}
