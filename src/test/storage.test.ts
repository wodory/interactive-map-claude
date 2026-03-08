import { describe, it, expect, beforeEach, vi } from 'vitest'
import { LocalStorageAdapter } from '../storage/LocalStorageAdapter'
import type { FeedItem } from '../types/feed'

// In-memory localStorage mock
function createLocalStorageMock() {
  let store: Record<string, string> = {}
  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key]
    }),
    clear: vi.fn(() => {
      store = {}
    }),
    get length() {
      return Object.keys(store).length
    },
    key: vi.fn((index: number) => Object.keys(store)[index] ?? null),
  }
}

function makeFeedItem(overrides: Partial<FeedItem> = {}): FeedItem {
  return {
    id: 'test-1',
    title: 'Test Title',
    excerpt: 'Test excerpt',
    content: '{"type":"doc","content":[]}',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...overrides,
  }
}

describe('LocalStorageAdapter', () => {
  let adapter: LocalStorageAdapter

  beforeEach(() => {
    const mock = createLocalStorageMock()
    Object.defineProperty(globalThis, 'localStorage', {
      value: mock,
      writable: true,
      configurable: true,
    })
    adapter = new LocalStorageAdapter()
  })

  it('getAll returns empty array when no data', async () => {
    const items = await adapter.getAll()
    expect(items).toEqual([])
  })

  it('save and getAll round-trip', async () => {
    const item = makeFeedItem()
    await adapter.save(item)
    const items = await adapter.getAll()
    expect(items).toHaveLength(1)
    expect(items[0]).toEqual(item)
  })

  it('getById returns correct item', async () => {
    const item1 = makeFeedItem({ id: 'a' })
    const item2 = makeFeedItem({ id: 'b', title: 'Second' })
    await adapter.save(item1)
    await adapter.save(item2)

    const found = await adapter.getById('b')
    expect(found).toEqual(item2)
  })

  it('getById returns null for missing id', async () => {
    const found = await adapter.getById('nonexistent')
    expect(found).toBeNull()
  })

  it('save updates existing item with same id', async () => {
    const item = makeFeedItem({ id: 'update-me', title: 'Original' })
    await adapter.save(item)

    const updated = { ...item, title: 'Updated', updatedAt: Date.now() }
    await adapter.save(updated)

    const items = await adapter.getAll()
    expect(items).toHaveLength(1)
    expect(items[0].title).toBe('Updated')
  })

  it('delete removes item', async () => {
    const item1 = makeFeedItem({ id: 'keep' })
    const item2 = makeFeedItem({ id: 'remove' })
    await adapter.save(item1)
    await adapter.save(item2)

    await adapter.delete('remove')

    const items = await adapter.getAll()
    expect(items).toHaveLength(1)
    expect(items[0].id).toBe('keep')
  })
})
