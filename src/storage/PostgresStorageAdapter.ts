import type postgres from 'postgres'
import type { FeedItem } from '@/types/feed'
import type { StorageAdapter } from './StorageAdapter'

interface FeedItemRow {
  id: string
  title: string
  excerpt: string
  content: string
  created_at: string  // BIGINT comes as string from postgres.js
  updated_at: string
}

function toFeedItem(row: FeedItemRow): FeedItem {
  return {
    id: row.id,
    title: row.title,
    excerpt: row.excerpt,
    content: row.content,
    createdAt: Number(row.created_at),
    updatedAt: Number(row.updated_at),
  }
}

export class PostgresStorageAdapter implements StorageAdapter {
  #sql: postgres.Sql

  constructor(sql: postgres.Sql) {
    this.#sql = sql
  }

  async getAll(): Promise<FeedItem[]> {
    const rows = await this.#sql<FeedItemRow[]>`
      SELECT id, title, excerpt, content, created_at, updated_at
      FROM feed_items
      ORDER BY created_at DESC
    `
    return rows.map(toFeedItem)
  }

  async getById(id: string): Promise<FeedItem | null> {
    const rows = await this.#sql<FeedItemRow[]>`
      SELECT id, title, excerpt, content, created_at, updated_at
      FROM feed_items
      WHERE id = ${id}
    `
    return rows.length > 0 ? toFeedItem(rows[0]) : null
  }

  async save(item: FeedItem): Promise<void> {
    await this.#sql`
      INSERT INTO feed_items (id, title, excerpt, content, created_at, updated_at)
      VALUES (${item.id}, ${item.title}, ${item.excerpt}, ${item.content}, ${item.createdAt}, ${item.updatedAt})
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        excerpt = EXCLUDED.excerpt,
        content = EXCLUDED.content,
        updated_at = EXCLUDED.updated_at
    `
  }

  async delete(id: string): Promise<void> {
    await this.#sql`
      DELETE FROM feed_items WHERE id = ${id}
    `
  }

  async close(): Promise<void> {
    await this.#sql.end()
  }
}
